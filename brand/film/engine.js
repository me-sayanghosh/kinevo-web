// The film's renderer. A scene description per moment becomes a frame:
// worlds -> opaque (tiles, solids) -> glass (frosted panels, orbs) -> depth of field -> overlay (type, light) -> motion-blur accumulation -> bloom and grade.
import { W, H, program, texture, target, msaaTarget, bind, geometry, M, sub, norm, dot } from './gl.js';
import { WORLDS } from './worlds.js';

const VS_FS = `#version 300 es
in vec2 aPos; out vec2 vUV; void main(){ vUV = aPos * .5 + .5; gl_Position = vec4(aPos, 0, 1); }`;
const VS_WORLD = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0, 1); }`;

const VS_OBJ = `#version 300 es
in vec3 aPos; in vec2 aUV;
uniform mat4 uM, uVP; uniform vec3 uEye;
out vec2 vUV; out vec3 vWP; out float vFac;
void main(){
  vec4 wp = uM * vec4(aPos, 1.);
  vUV = aUV; vWP = wp.xyz;
  vec3 n = normalize(mat3(uM) * vec3(0, 0, 1));
  vFac = abs(dot(n, normalize(uEye - wp.xyz)));
  gl_Position = uVP * wp;
}`;

const SDF = `
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 gRR(vec2 p, vec2 b, float r){ float e = .002; return normalize(vec2(sdRR(p + vec2(e, 0), b, r) - sdRR(p - vec2(e, 0), b, r), sdRR(p + vec2(0, e), b, r) - sdRR(p - vec2(0, e), b, r)) + 1e-6); }
`;

// A clip tile: a world seen through a thick glass bezel.
const FS_TILE = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vWP; in float vFac; out vec4 o;
uniform sampler2D uTex; uniform vec2 uSize; uniform vec4 uSub; uniform float uRad, uBez, uAlpha, uEmit, uSweep, uGrade, uHi, uCut, uCutGlow, uTime;
uniform vec4 uRim; uniform vec4 uImg;
${SDF}
void main(){
  vec2 fu = mix(uSub.xy, uSub.zw, vUV);
  vec2 p = (fu - .5) * uSize;
  float d = sdRR(p, uSize * .5, uRad);
  float aa = fwidth(d) * .9;
  float cov = smoothstep(aa, -aa, d);
  if (cov <= .001) discard;
  vec2 inner = uSize * .5 - uBez;
  float di = sdRR(p, inner, max(uRad - uBez, .001));
  vec2 iu = (p + inner) / (2. * inner);
  iu = mix(uImg.xy, uImg.zw, iu);
  vec3 img = texture(uTex, iu).rgb * uEmit;
  float lum = dot(img, vec3(.299, .587, .114));
  img = mix(img, mix(vec3(lum), img * vec3(1.18, .98, .78), 1.25) * vec3(1.05, .95, .82), uGrade);
  vec2 g = gRR(p, uSize * .5, uRad);
  float lit = .5 + .5 * dot(g, normalize(vec2(-.55, .83)));
  float fres = pow(1. - vFac, 3.);
  vec3 glass = vec3(.008, .008, .011) + vec3(.9, .92, 1.) * (.02 + .05 * lit) * (.4 + fres);
  float e1 = smoothstep(aa * 2.5, 0., abs(d + aa)) ;
  float e2 = smoothstep(aa * 2., 0., abs(di));
  glass += vec3(1.) * e1 * (.15 + .6 * lit) + vec3(1.) * e2 * .12 * (1. - lit);
  vec3 col = di < 0. ? img : glass;
  float ins = smoothstep(.0, -aa * 3., di);
  col = mix(glass, img, ins);
  col += vec3(1.) * .05 * smoothstep(.3, 1., 1. - fu.y + fu.x * .2) * ins;
  float sw = exp(-pow((fu.x + fu.y * .6 - uSweep) * 7., 2.));
  col += vec3(1., .97, .92) * sw * .55 * (.4 + ins * .6);
  col += uRim.rgb * uRim.a * pow(lit, 4.) * (e1 * 1.5 + .08 * (1. - ins));
  col += vec3(1., .3, .2) * uHi * (e1 * 6. + .6 * smoothstep(-.25, 0., d));
  if (uCut > -1.) { float c = abs(fu.x - uCut) * uSize.x; col += vec3(1., .35, .18) * uCutGlow * (exp(-c * 60.) * 8. + exp(-c * 9.) * .6); }
  o = vec4(col, cov * uAlpha);
}`;

// A solid rounded rectangle: fills, rails, markers, the playhead, chips.
const FS_SOLID = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vWP; in float vFac; out vec4 o;
uniform vec2 uSize; uniform float uRad, uAlpha; uniform vec4 uCol, uCol2, uBorder; uniform float uGlowEdge;
${SDF}
void main(){
  vec2 p = (vUV - .5) * uSize;
  float d = sdRR(p, uSize * .5, uRad);
  float aa = fwidth(d) * .9;
  float cov = smoothstep(aa, -aa, d);
  if (cov <= .001) discard;
  vec3 col = mix(uCol.rgb, uCol2.rgb, vUV.y);
  col += uBorder.rgb * uBorder.a * smoothstep(aa * 2.5, 0., abs(d + aa * 1.2));
  col += uCol.rgb * uGlowEdge * smoothstep(-.4, 0., d);
  o = vec4(col, cov * uAlpha * uCol.a);
}`;

// Frosted glass: blurs and bends what is behind it, with a bright bevel and content on top.
const FS_GLASS = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vWP; in float vFac; out vec4 o;
uniform sampler2D uBlur, uSharp, uContent; uniform vec2 uRes, uSize; uniform float uRad, uAlpha, uSweep, uHas, uFrost, uDark;
uniform vec4 uTint, uRim;
${SDF}
float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = (vUV - .5) * uSize;
  float d = sdRR(p, uSize * .5, uRad);
  float aa = fwidth(d) * .9;
  float cov = smoothstep(aa, -aa, d);
  if (cov <= .001) discard;
  vec2 g = gRR(p, uSize * .5, uRad);
  float bev = smoothstep(-.28, 0., d);
  vec2 suv = gl_FragCoord.xy / uRes - g * bev * bev * .02 * vec2(uRes.y / uRes.x, 1.);
  vec3 bg = mix(texture(uSharp, suv).rgb, texture(uBlur, suv).rgb, uFrost);
  vec3 col = bg * uDark + uTint.rgb * uTint.a;
  col += (hsh(gl_FragCoord.xy) - .5) * .012;
  float lit = .5 + .5 * dot(g, normalize(vec2(-.5, .86)));
  float fres = pow(1. - vFac, 2.5);
  col += vec3(1.) * .035 * (1. - vUV.y) ;
  col += vec3(1., .98, .95) * smoothstep(aa * 2.2, 0., abs(d + aa)) * (.18 + .85 * lit) * (.7 + fres);
  col += vec3(1.) * bev * .05 * lit;
  col += uRim.rgb * uRim.a * bev * pow(lit, 3.);
  float sw = exp(-pow((vUV.x + (1. - vUV.y) * .35 - uSweep) * 6., 2.));
  col += vec3(1., .97, .92) * sw * .22;
  if (uHas > .5) { vec4 c = texture(uContent, vec2(vUV.x, 1. - vUV.y)); col = col * (1. - c.a) + c.rgb; }
  o = vec4(col * cov * uAlpha, cov * uAlpha);
}`;

// A glass orb: an agent. Refracts the scene, glows from inside.
const FS_ORB = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vWP; in float vFac; out vec4 o;
uniform sampler2D uBlur, uSharp; uniform vec2 uRes; uniform float uAlpha, uTime, uR; uniform vec3 uCol;
void main(){
  vec2 q = vUV * 2. - 1.; float r2 = dot(q, q);
  if (r2 > 1.) discard;
  float aa = fwidth(r2);
  float cov = smoothstep(1., 1. - aa * 2., r2);
  vec3 n = vec3(q, sqrt(1. - r2));
  vec2 suv = gl_FragCoord.xy / uRes - q * (1. - n.z) * .06 * uR;
  vec3 bg = texture(uSharp, suv).rgb;
  float fres = pow(1. - n.z, 2.5);
  float a = atan(q.y, q.x);
  float swirl = .5 + .5 * sin(a * 3. + uTime * 3. + r2 * 6.);
  vec3 core = uCol * (exp(-r2 * 3.2) * 3.2 + swirl * .5 * exp(-r2 * 1.5));
  vec3 col = bg * .55 + core + vec3(1.) * fres * .7;
  col += vec3(1.) * pow(max(dot(n, normalize(vec3(-.5, .6, .62))), 0.), 60.) * 3.;
  col += uCol * fres * 1.2;
  o = vec4(col * cov * uAlpha, cov * uAlpha);
}`;

// Glyphs from the atlas. Premultiplied, with a per-glyph blur (mip bias) and a mask.
const FS_GLYPH = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vWP; in float vFac; out vec4 o;
uniform sampler2D uAtlas; uniform vec4 uRect, uCol; uniform float uBlur, uMask, uMaskTop;
void main(){
  if (vUV.y < uMask || vUV.y > uMaskTop) discard;
  vec2 uv = mix(uRect.xy, uRect.zw, vec2(vUV.x, 1. - vUV.y));
  float a = texture(uAtlas, uv, uBlur).a;
  o = vec4(uCol.rgb * a * uCol.a, a * uCol.a);
}`;

// A textured decal (premultiplied): the cursor.
const FS_DECAL = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vWP; in float vFac; out vec4 o;
uniform sampler2D uTex; uniform float uAlpha;
void main(){ vec4 c = texture(uTex, vec2(vUV.x, 1. - vUV.y)); o = c * uAlpha; }`;

// Instanced billboards: sparks, dust, glows. Additive.
const VS_BILL = `#version 300 es
in vec3 aPos; in vec2 aUV; in vec4 aI0; in vec4 aI1; in vec4 aI2;
uniform mat4 uVP; uniform vec3 uRight, uUp;
out vec2 vUV; out vec4 vCol;
void main(){
  vec3 c = aI0.xyz; float s = aI0.w;
  vec3 st = aI2.xyz;
  vec3 r = uRight, u = uUp;
  vec3 wp = c + r * aPos.x * s + u * aPos.y * s;
  if (dot(st, st) > 0.) { vec3 sd = st; wp = c + r * aPos.x * s + sd * aPos.y + u * aPos.y * s * .0; }
  vUV = aUV; vCol = aI1;
  gl_Position = uVP * vec4(wp, 1.);
}`;
const FS_BILL = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vCol; out vec4 o;
void main(){ vec2 q = vUV * 2. - 1.; float r = dot(q, q); float a = exp(-r * 4.) ; o = vec4(vCol.rgb * a * vCol.a, 0.); }`;

// Ribbons: light trails and the waveform.
const VS_RIB = `#version 300 es
in vec3 aPos; in vec2 aUV; in vec4 aI0;
uniform mat4 uVP; out vec2 vUV; out vec4 vCol;
void main(){ vUV = aUV; vCol = aI0; gl_Position = uVP * vec4(aPos, 1.); }`;
const FS_RIB = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vCol; out vec4 o;
uniform float uSoft;
void main(){ float a = uSoft > .5 ? exp(-pow(vUV.y * 2. - 1., 2.) * 3.) : 1.; o = vec4(vCol.rgb * a * vCol.a, uSoft > .5 ? 0. : vCol.a * a); }`;

// ---- post ----
const FS_DOWN = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uThr;
void main(){
  vec3 c = texture(uT, vUV).rgb * 4.;
  c += texture(uT, vUV + vec2(-uPx.x, -uPx.y)).rgb + texture(uT, vUV + vec2(uPx.x, -uPx.y)).rgb + texture(uT, vUV + vec2(-uPx.x, uPx.y)).rgb + texture(uT, vUV + vec2(uPx.x, uPx.y)).rgb;
  c /= 8.;
  if (uThr > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThr, uThr * 2.2, l); }
  o = vec4(c, 1.);
}`;
const FS_UP = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK;
void main(){
  vec3 c = texture(uT, vUV + vec2(-uPx.x * 2., 0)).rgb + texture(uT, vUV + vec2(uPx.x * 2., 0)).rgb + texture(uT, vUV + vec2(0, -uPx.y * 2.)).rgb + texture(uT, vUV + vec2(0, uPx.y * 2.)).rgb;
  c += (texture(uT, vUV + vec2(-uPx.x, uPx.y)).rgb + texture(uT, vUV + vec2(uPx.x, uPx.y)).rgb + texture(uT, vUV + vec2(-uPx.x, -uPx.y)).rgb + texture(uT, vUV + vec2(uPx.x, -uPx.y)).rgb) * 2.;
  o = vec4(c / 12. * uK, 1.);
}`;
const FS_DOF = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uT, uD; uniform vec2 uRes; uniform float uFocus, uAp, uMax, uN, uF;
float lin(float d){ float z = d * 2. - 1.; return 2. * uN * uF / (uF + uN - z * (uF - uN)); }
float coc(float z){ return clamp(uAp * abs(z - uFocus) / z, 0., uMax); }
void main(){
  float z0 = lin(texture(uD, vUV).r); float c0 = coc(z0);
  vec3 col = texture(uT, vUV).rgb; float tot = 1.;
  if (uAp <= 0.) { o = vec4(col, 1.); return; }
  float rad = .6;
  for (int i = 0; i < 96; i++) {
    if (rad >= uMax) break;
    float ang = float(i) * 2.39996;
    vec2 tc = vUV + vec2(cos(ang), sin(ang)) * rad / uRes;
    vec3 sc = texture(uT, tc).rgb; float zs = lin(texture(uD, tc).r); float cs = coc(zs);
    if (zs > z0) cs = clamp(cs, 0., c0 * 2.);
    float m = smoothstep(rad - .5, rad + .5, cs);
    col += mix(col / tot, sc, m); tot += 1.;
    rad += .9 / rad;
  }
  o = vec4(col / tot, 1.);
}`;
const FS_COPY = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uT; uniform float uK;
void main(){ o = vec4(texture(uT, vUV).rgb * uK, 1.); }`;
const FS_FINAL = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uT, uB; uniform float uExp, uBloom, uFrame, uFade, uCA, uVig;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float hsh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 d = vUV - .5;
  float r2 = dot(d, d);
  vec2 off = d * r2 * uCA;
  vec3 c;
  c.r = texture(uT, vUV - off).r; c.g = texture(uT, vUV).g; c.b = texture(uT, vUV + off).b;
  c += texture(uB, vUV).rgb * uBloom;
  c *= uExp;
  c = aces(c);
  c = pow(c, vec3(1. / 2.2));
  c = mix(c, c * c * (3. - 2. * c), .18);
  c *= vec3(1.01, .995, .985);
  c *= 1. - uVig * smoothstep(.2, .9, r2 * 2.2);
  float g = hsh(vUV * vec2(1920., 1080.) + uFrame * 17.31) - .5;
  c += g * .035 * (1. - c * .6);
  c *= uFade;
  o = vec4(c + (hsh(vUV * 999. + uFrame) - .5) / 255., 1.);
}`;

export function createEngine(gl, atlas) {
  const G = geometry(gl);
  const P = {
    tile: program(gl, VS_OBJ, FS_TILE, 'tile'),
    solid: program(gl, VS_OBJ, FS_SOLID, 'solid'),
    glass: program(gl, VS_OBJ, FS_GLASS, 'glass'),
    orb: program(gl, VS_OBJ, FS_ORB, 'orb'),
    glyph: program(gl, VS_OBJ, FS_GLYPH, 'glyph'),
    decal: program(gl, VS_OBJ, FS_DECAL, 'decal'),
    bill: program(gl, VS_BILL, FS_BILL, 'bill'),
    rib: program(gl, VS_RIB, FS_RIB, 'rib'),
    down: program(gl, VS_FS, FS_DOWN, 'down'),
    up: program(gl, VS_FS, FS_UP, 'up'),
    dof: program(gl, VS_FS, FS_DOF, 'dof'),
    copy: program(gl, VS_FS, FS_COPY, 'copy'),
    final: program(gl, VS_FS, FS_FINAL, 'final'),
  };
  const worldP = WORLDS.map((s, i) => program(gl, VS_WORLD, s, 'world' + i));

  const ms = msaaTarget(gl, W, H, 4);
  const dofT = target(gl, W, H);
  const accum = target(gl, W, H);
  // blur chain for glass (from the resolved opaque pass) and bloom chain
  const chain = (n) => { const a = []; let w = W, h = H; for (let i = 0; i < n; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); a.push(target(gl, w, h)); } return a; };
  const gch = chain(5), gup = gch.map((t) => target(gl, t.w, t.h));
  const bch = chain(6), bup = bch.map((t) => target(gl, t.w, t.h));
  const worldPool = new Map();
  const worldTarget = (key, w, h) => {
    if (!worldPool.has(key)) worldPool.set(key, target(gl, w, h));
    return worldPool.get(key);
  };

  function blurChain(src, down, up, thr = 0, soft = false) {
    let s = src;
    gl.disable(gl.BLEND);
    down.forEach((t, i) => { bind(gl, t); P.down.use().t('uT', s.tex || s).f('uPx', 1 / (s.w || W), 1 / (s.h || H)).f('uThr', i === 0 ? thr : 0); G.tri(); s = t; });
    if (soft) {
      for (let i = down.length - 1; i > 0; i--) {
        const from = i === down.length - 1 ? down[i] : up[i];
        bind(gl, up[i - 1]);
        P.up.use().t('uT', from.tex).f('uPx', 1 / from.w, 1 / from.h).f('uK', 1); G.tri();
      }
      return up[0];
    }
    // upsample, adding each level
    for (let i = down.length - 1; i > 0; i--) {
      bind(gl, up[i - 1]);
      gl.disable(gl.BLEND);
      P.copy.use().t('uT', down[i - 1].tex).f('uK', 1); G.tri();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const from = i === down.length - 1 ? down[i] : up[i];
      P.up.use().t('uT', from.tex).f('uPx', 1 / from.w, 1 / from.h).f('uK', 1); G.tri();
      gl.disable(gl.BLEND);
    }
    return up[0];
  }

  // The camera's matrices for one moment.
  function camera(c) {
    const proj = M.persp(c.fov * Math.PI / 180, W / H, c.near || .1, c.far || 400);
    const view = M.look(c.pos, c.target, c.up || [0, 1, 0]);
    const vp = M.mul(proj, view);
    const fwd = norm(sub(c.target, c.pos));
    const right = norm([view[0], view[4], view[8]]);
    const up = norm([view[1], view[5], view[9]]);
    return { vp, view, proj, fwd, right, up, pos: c.pos, near: c.near || .1, far: c.far || 400 };
  }
  const depthOf = (cam, p) => dot(sub(p, cam.pos), cam.fwd);

  function renderWorlds(desc) {
    const tex = new Map();
    for (const w of desc.worlds || []) {
      const key = `${w.id}|${w.t.toFixed(4)}|${w.v}|${w.w}x${w.h}`;
      if (tex.has(key)) continue;
      const slot = `${w.slot ?? w.id}-${w.w}x${w.h}`;
      const t = worldTarget(slot, w.w, w.h);
      bind(gl, t);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      worldP[w.id].use().f('uRes', w.w, w.h).f('uT', w.t).f('uV', w.v); G.tri();
      tex.set(key, t.tex);
      w.tex = t.tex;
    }
    return (w) => tex.get(`${w.id}|${w.t.toFixed(4)}|${w.v}|${w.w}x${w.h}`);
  }

  const setObj = (p, cam, Mm) => p.m4('uM', Mm).m4('uVP', cam.vp).f('uEye', ...cam.pos);

  function drawTile(cam, it, worldTex) {
    const p = P.tile.use();
    setObj(p, cam, it.M).t('uTex', it.tex || worldTex(it.world)).f('uSize', ...it.size).v('uSub', it.sub || [0, 0, 1, 1]).v('uImg', it.img || [0, 0, 1, 1])
      .f('uRad', it.radius ?? .14).f('uBez', it.bezel ?? .07).f('uAlpha', it.alpha ?? 1).f('uEmit', it.emit ?? 1).f('uSweep', it.sweep ?? -3)
      .f('uGrade', it.grade || 0).f('uHi', it.hi || 0).f('uCut', it.cut ?? -2).f('uCutGlow', it.cutGlow || 0).f('uTime', it.time || 0).v('uRim', it.rim || [1, .1, .15, 0]);
    G.quad();
  }
  function drawSolid(cam, it) {
    const p = P.solid.use();
    setObj(p, cam, it.M).f('uSize', ...it.size).f('uRad', it.radius ?? 0).f('uAlpha', it.alpha ?? 1).v('uCol', it.color).v('uCol2', it.color2 || it.color)
      .v('uBorder', it.border || [0, 0, 0, 0]).f('uGlowEdge', it.glowEdge || 0);
    G.quad();
  }

  let frameNo = 0;
  function renderScene(desc, sharpTex) {
    const cam = camera(desc.cam);
    const worldTex = renderWorlds(desc);

    // opaque
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms.fb); gl.viewport(0, 0, W, H);
    const bg = desc.bg || [0, 0, 0];
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    const items = desc.items || [];
    const opaque = items.filter((i) => (i.layer || 0) === 0);
    for (const it of opaque) {
      if (it.kind === 'tile') drawTile(cam, it, worldTex);
      else if (it.kind === 'solid') drawSolid(cam, it);
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);

    // glass and anything blended in the scene, back to front
    const glassy = items.filter((i) => i.layer === 1);
    if (glassy.length) {
      ms.resolve();
      const blur = blurChain({ tex: ms.tex, w: W, h: H }, gch, gup, 0, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms.fb); gl.viewport(0, 0, W, H);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(true);
      const ctr = (i) => i.pos || [i.M[12], i.M[13], i.M[14]];
      glassy.sort((a, b) => depthOf(cam, ctr(b)) - depthOf(cam, ctr(a)));
      for (const it of glassy) {
        if (it.kind === 'glass') {
          const p = P.glass.use();
          setObj(p, cam, it.M).t('uBlur', blur.tex).t('uSharp', ms.tex).f('uRes', W, H).f('uSize', ...it.size).f('uRad', it.radius ?? .3).f('uAlpha', it.alpha ?? 1)
            .f('uSweep', it.sweep ?? -3).f('uHas', it.content ? 1 : 0).f('uFrost', it.frost ?? 1).f('uDark', it.dark ?? .62).v('uTint', it.tint || [1, 1, 1, .035]).v('uRim', it.rim || [1, .1, .15, 0]);
          if (it.content) p.t('uContent', it.content);
          G.quad();
        } else if (it.kind === 'orb') {
          const s = it.r * 2;
          const Mo = new Float32Array([cam.right[0] * s, cam.right[1] * s, cam.right[2] * s, 0, cam.up[0] * s, cam.up[1] * s, cam.up[2] * s, 0, -cam.fwd[0], -cam.fwd[1], -cam.fwd[2], 0, it.pos[0], it.pos[1], it.pos[2], 1]);
          const p = P.orb.use();
          setObj(p, cam, Mo).t('uBlur', blur.tex).t('uSharp', ms.tex).f('uRes', W, H).f('uAlpha', it.alpha ?? 1).f('uTime', it.time || 0).f('uR', 1).f('uCol', ...it.color);
          G.quad();
        } else if (it.kind === 'tile') { drawTile(cam, it, worldTex); }
        else if (it.kind === 'solid') { drawSolid(cam, it); }
        else if (it.kind === 'decal') { P.decal.use(); setObj(P.decal, cam, it.M).t('uTex', it.tex).f('uAlpha', it.alpha ?? 1); G.quad(); }
      }
      gl.disable(gl.BLEND);
    }
    ms.resolve();

    // depth of field
    bind(gl, dofT);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const f = desc.cam;
    P.dof.use().t('uT', ms.tex).t('uD', ms.dtex).f('uRes', W, H).f('uFocus', f.focus || 10).f('uAp', f.ap || 0).f('uMax', f.maxBlur || 22).f('uN', cam.near).f('uF', cam.far);
    G.tri();

    // overlay: type, light, trails
    gl.enable(gl.BLEND);
    const over = items.filter((i) => i.layer === 2);
    over.sort((a, b) => (b.z ?? 0) - (a.z ?? 0));
    for (const it of over) {
      if (it.kind === 'glyph') {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const p = P.glyph.use();
        setObj(p, cam, it.M).t('uAtlas', atlas.tex).v('uRect', it.rect).v('uCol', it.color).f('uBlur', it.blur || 0).f('uMask', it.mask ?? -1).f('uMaskTop', it.maskTop ?? 2);
        G.quad();
      } else if (it.kind === 'bills') {
        gl.blendFunc(gl.ONE, gl.ONE);
        P.bill.use().m4('uVP', cam.vp).f('uRight', ...cam.right).f('uUp', ...cam.up);
        G.inst(it.data, it.n);
      } else if (it.kind === 'ribbon') {
        if (it.soft) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        P.rib.use().m4('uVP', cam.vp).f('uSoft', it.soft ? 1 : 0);
        G.strip(it.data, it.n);
      } else if (it.kind === 'solid') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        drawSolid(cam, it);
      } else if (it.kind === 'tile') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        drawTile(cam, it, worldTex);
      } else if (it.kind === 'decal') {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        P.decal.use(); setObj(P.decal, cam, it.M).t('uTex', it.tex).f('uAlpha', it.alpha ?? 1); G.quad();
      }
    }
    gl.disable(gl.BLEND);
    return cam;
  }

  // One output frame: S sub-frames across the shutter, then bloom and grade.
  function frame(sceneAt, t, frameIndex, opts = {}) {
    const S = opts.samples || 8;
    bind(gl, accum);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    let flash = 0, fade = 0, shutter = null;
    const probe = sceneAt(t);
    shutter = probe.shutter ?? .5;
    const n = probe.still ? 1 : (probe.samples || S);
    for (let s = 0; s < n; s++) {
      const ts = n === 1 ? t : t + ((s + .5) / n - .5) * shutter / 60;
      const desc = s === 0 && n === 1 ? probe : sceneAt(ts);
      renderScene(desc);
      flash += (desc.flash || 0) / n;
      fade += (desc.fade ?? 1) / n;
      bind(gl, accum);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      P.copy.use().t('uT', dofT.tex).f('uK', 1 / n); G.tri();
      gl.disable(gl.BLEND);
    }
    const bloom = blurChain(accum, bch, bup, .9);
    bind(gl, null);
    P.final.use().t('uT', accum.tex).t('uB', bloom.tex).f('uExp', (probe.exposure ?? 1) * (1 + flash)).f('uBloom', probe.bloom ?? .16).f('uFrame', frameIndex)
      .f('uFade', fade).f('uCA', probe.ca ?? .012).f('uVig', probe.vig ?? .55);
    G.tri();
    gl.finish();
  }

  return { frame, camera, depthOf };
}
