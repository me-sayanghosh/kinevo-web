// Six raymarched worlds that stand in for a creator's footage. Each renders linear HDR colour.
// uT is the world's own clock (seconds), uV picks a stretch of its camera path.

export const HEAD = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uT; uniform float uV;
#define PI 3.14159265
const mat2 m2 = mat2(.8, -.6, .6, .8);
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
vec3 vnd(vec2 x) { vec2 i = floor(x), f = fract(x);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
  float a = h21(i), b = h21(i + vec2(1, 0)), c = h21(i + vec2(0, 1)), d = h21(i + vec2(1, 1));
  float k1 = b - a, k2 = c - a, k4 = a - b - c + d;
  return vec3(a + k1 * u.x + k2 * u.y + k4 * u.x * u.y, du * vec2(k1 + k4 * u.y, k2 + k4 * u.x)); }
float fbm(vec2 p) { float a = 0., b = .5; for (int i = 0; i < 5; i++) { a += b * vn(p); b *= .5; p = m2 * p * 2.03; } return a; }
mat3 cam(vec3 ro, vec3 ta, float roll) { vec3 f = normalize(ta - ro); vec3 r = normalize(cross(f, vec3(sin(roll), cos(roll), 0.))); return mat3(r, cross(r, f), f); }
vec3 ray(float fl) { vec2 p = (2. * gl_FragCoord.xy - uRes) / uRes.y; return normalize(vec3(p, fl)); }
float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float sdCap(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
`;

// 0 · golden-hour mountains, a slow aerial
const MOUNT = `
vec3 SUN = normalize(vec3(-.88, .1, -.46));
float terr(vec2 p, int oct) { float a = 0., b = 1.; vec2 d = vec2(0); for (int i = 0; i < 11; i++) { if (i >= oct) break; vec3 n = vnd(p); d += n.yz; a += b * n.x / (1. + dot(d, d)); b *= .5; p = m2 * p * 2.; } return a; }
float H(vec2 x, int oct) { return 52. * terr(x / 62., oct) - 14.; }
vec3 sky(vec3 rd) {
  float y = max(rd.y, 0.), s = max(dot(rd, SUN), 0.);
  vec3 c = mix(vec3(1.15, .5, .24), vec3(.07, .13, .32), pow(y, .38));
  c += vec3(1., .5, .2) * (pow(s, 8.) * .5 + pow(s, 64.) * 1.2) + vec3(1., .85, .6) * pow(s, 4000.) * 120.;
  vec2 cp = rd.xz / (rd.y + .07) * 1.3 + vec2(uT * .012, 0);
  float cl = smoothstep(.5, .85, fbm(cp * vec2(.5, 1.8)));
  c = mix(c, vec3(1.1, .62, .42) * (.55 + 1.1 * pow(s, 3.)), cl * .6 * smoothstep(0., .18, rd.y));
  return c;
}
float shadow(vec3 p) { float r = 1., t = 1.; for (int i = 0; i < 40; i++) { vec3 q = p + SUN * t; float h = q.y - H(q.xz, 6); r = min(r, 10. * h / t); t += clamp(h, .6, 9.); if (r < .002 || t > 260.) break; } return clamp(r, 0., 1.); }
void main() {
  float z = -uT * 15. - uV * 520.;
  float px = 55. * sin(z / 140.);
  vec3 ro = vec3(px, 0., z);
  float g = max(max(H(ro.xz, 7), H(ro.xz + vec2(0, -25), 7)), H(ro.xz + vec2(0, -55), 7));
  ro.y = g + 15.;
  vec3 ta = vec3(55. * sin((z - 40.) / 140.), ro.y - 2.2, z - 40.);
  vec3 rd = cam(ro, ta, .05 * sin(uT * .4)) * ray(1.7);
  float t = 2., tmax = 700.;
  for (int i = 0; i < 260; i++) { vec3 p = ro + rd * t; float h = p.y - H(p.xz, 7); if (abs(h) < .0012 * t || t > tmax) break; t += .42 * h; }
  vec3 col;
  if (t < tmax) {
    vec3 p = ro + rd * t; float e = .0012 * t;
    vec3 n = normalize(vec3(H(p.xz - vec2(e, 0), 11) - H(p.xz + vec2(e, 0), 11), 2. * e, H(p.xz - vec2(0, e), 11) - H(p.xz + vec2(0, e), 11)));
    float sn = smoothstep(.62, .86, n.y + (p.y - 30.) / 22. + .14 * (fbm(p.xz * .3) - .5));
    float gr = smoothstep(.72, .92, n.y) * (1. - sn) * smoothstep(18., 0., p.y);
    vec3 alb = mix(vec3(.17, .12, .095), vec3(.1, .1, .055), gr);
    alb *= .8 + .4 * fbm(p.xz * .9);
    alb = mix(alb, vec3(.86, .88, .95), sn);
    float dif = max(dot(n, SUN), 0.) * shadow(p + n * .3);
    float amb = .5 + .5 * n.y;
    float bou = max(dot(n, normalize(vec3(-SUN.x, 0., -SUN.z))), 0.);
    col = alb * (vec3(1., .55, .28) * 8. * dif + vec3(.2, .3, .55) * .5 * amb + vec3(.35, .2, .12) * .25 * bou);
    vec3 fc = mix(vec3(.2, .27, .45), vec3(1.15, .58, .32), pow(max(dot(rd, SUN), 0.), 4.));
    float fo = 1. - exp(-pow(.0024 * t, 1.4));
    float hf = exp(-max(p.y + 2., 0.) * .09) * (1. - exp(-t * .012));
    col = mix(col, fc, clamp(fo + hf * .6, 0., 1.));
  } else col = sky(rd);
  o = vec4(col * .8, 1.);
}`;

// 1 · neon city in the rain, a dolly down the street
const CITY = `
vec3 NE[4] = vec3[4](vec3(1., .06, .12), vec3(.08, .85, 1.), vec3(1., .18, .75), vec3(1., .62, .12));
float sid(float x) { return x < 0. ? -1. : 1.; }
vec4 map(vec3 p) {
  float s = sid(p.x); vec3 q = p; q.x = abs(p.x);
  float d = p.y - .15 * smoothstep(7.4, 7.6, q.x); vec4 r = vec4(d, 0., 0., 0.);
  for (int k = -1; k <= 1; k++) {
    float cell = floor(q.z / 8.) + float(k);
    float a = h11(cell * 1.7 + s * 13.1), hh = 9. + 34. * h11(cell * 3.1 + s * 7.7);
    vec3 c = vec3(10.2 + a * 1.6 + 4., hh, (cell + .5) * 8.);
    float b = sdBox(q - c, vec3(4., hh, 3.7 + .2 * a));
    if (b < r.x) r = vec4(b, 1., cell, s);
    if (h11(cell * 5.3 + s * 3.3) > .45) {
      float sy = 4.5 + 3. * h11(cell * 9.1 + s);
      float sg = sdBox(q - vec3(9.55, sy + 2.2, (cell + .5) * 8. - 2.2), vec3(.5, 2.2, .09));
      if (sg < r.x) r = vec4(sg, 2., cell, s);
    }
    float st = sdBox(q - vec3(10.05 + a * 1.6, 3.4, (cell + .5) * 8.), vec3(.04, .05, 3.));
    if (st < r.x) r = vec4(st, 3., cell, s);
  }
  return r;
}
vec3 neon(vec4 h) { return NE[int(mod(h.z * 3. + (h.w + 1.) * 2., 4.))]; }
vec3 trace(vec3 ro, vec3 rd, float tmax, out float tt, out vec4 hit, out vec3 glow) {
  float t = .05; glow = vec3(0); hit = vec4(0);
  for (int i = 0; i < 150; i++) {
    vec3 p = ro + rd * t; vec4 h = map(p);
    if (h.y >= 2.) glow += neon(h) * exp(-h.x * 2.2) * .03 * min(h.x + .3, 1.5);
    if (h.x < .002 * t) { hit = h; break; }
    t += h.x * .75; if (t > tmax) break;
  }
  tt = t; return ro + rd * t;
}
vec3 nrm(vec3 p) { vec2 e = vec2(.01, 0); return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)); }
vec3 FOG = vec3(.018, .022, .045);
vec3 shade(vec3 ro, vec3 rd, vec3 p, float t, vec4 h, vec3 glow) {
  if (t > 160.) return mix(vec3(.01, .012, .025), vec3(.09, .05, .08), pow(1. - max(rd.y, 0.), 6.)) + glow;
  vec3 n = nrm(p), col = vec3(0);
  if (h.y == 1.) {
    vec3 alb = vec3(.03, .031, .038);
    col = alb * (FOG * 5. + glow * 6.);
    col += vec3(.012, .013, .02) * step(.92, fract(p.y / 3.4));
    if (abs(n.x) > .9) {
      vec2 w = vec2(p.z / .72, p.y / 1.05); vec2 id = floor(w), f = fract(w);
      float lit = step(.74, h21(id + h.z * 7.));
      float fr = smoothstep(.1, .16, f.x) * smoothstep(.9, .84, f.x) * smoothstep(.18, .24, f.y) * smoothstep(.86, .8, f.y);
      vec3 wc = mix(vec3(1., .6, .3), vec3(.6, .78, 1.), step(.8, h21(id * 1.3)));
      col += wc * fr * (lit * (.35 + 1.1 * h21(id + 3.)) + .015) * step(4.2, p.y) * (.75 + .25 * f.y);
      col += vec3(1., .75, .5) * .8 * fr * step(p.y, 3.) * step(.4, h21(vec2(h.z, 2.)));
    }
  } else if (h.y >= 2.) {
    col = neon(h) * 8.;
    if (h.y == 2.) {
      vec3 q = vec3(abs(p.x), p.y, p.z) - vec3(9.55, 4.5 + 3. * h11(h.z * 9.1 + h.w) + 2.2, (h.z + .5) * 8. - 2.2);
      float edge = min(.5 - abs(q.x), 2.2 - abs(q.y));
      float tube = smoothstep(.09, .04, edge);
      float glyph = step(.5, fract(q.y * 1.15 + .2)) * step(abs(q.x), .26) * step(abs(q.y), 1.9);
      col = neon(h) * (tube * 9. + glyph * 2.2) + vec3(.01);
    }
  } else col = vec3(.02);
  col = mix(col, FOG, 1. - exp(-t * .034)) + glow;
  return col;
}
void main() {
  float z = -uT * 4.2 - uV * 160.;
  vec3 ro = vec3(-1.4 + .4 * sin(uT * .5), 1.65 + .05 * sin(uT * 2.1), z);
  vec3 ta = ro + vec3(.9, .55, -10.);
  vec3 rd = cam(ro, ta, -.03) * ray(1.45);
  float t; vec4 h; vec3 glow;
  vec3 p = trace(ro, rd, 170., t, h, glow);
  vec3 col;
  if (t < 170. && h.y == 0.) {
    vec2 g = p.xz * vec2(1.6, .9);
    float pud = smoothstep(.45, .62, fbm(p.xz * .22)) ;
    vec3 n = normalize(vec3((vn(vec2(p.x * 7., p.z * .35 + uT * .5)) - .5) * .1, 1., (vn(vec2(p.x * 3., p.z * 4. - uT * 3.)) - .5) * .012));
    float fre = .05 + .95 * pow(1. - max(dot(n, -rd), 0.), 5.);
    float wet = mix(.35, 1., pud);
    float t2; vec4 h2; vec3 g2;
    vec3 rd2 = reflect(rd, n);
    vec3 p2 = trace(p + n * .02, rd2, 120., t2, h2, g2);
    vec3 rc = shade(p, rd2, p2, t2, h2, g2);
    float lane = step(abs(p.x), .08) * step(.5, fract(p.z / 5.)) + step(abs(abs(p.x) - 7.45), .06);
    vec3 base = vec3(.006, .006, .008) + lane * vec3(.06);
    col = base + rc * fre * wet * 1.1 + rc * .08 * wet;
    col = mix(col, FOG, 1. - exp(-t * .034)) + glow;
  } else col = shade(ro, rd, p, t, h, glow);
  vec2 uv = gl_FragCoord.xy / uRes.y;
  for (int l = 0; l < 2; l++) {
    vec2 q = uv * vec2(70. + float(l) * 50., 2.6) + vec2(uT * .3, uT * (7. + float(l) * 3.));
    q.x += q.y * .06;
    vec2 id = floor(q), f = fract(q);
    float hh = h21(id + float(l) * 9.);
    float ln = smoothstep(.05, 0., abs(f.x - hh)) * step(.78, h21(id + 4.)) * smoothstep(0., .3, f.y) * smoothstep(1., .5, f.y);
    col += ln * (glow * .6 + vec3(.02, .024, .035));
  }
  o = vec4(col, 1.);
}`;

// 2 · ocean at sunset, skimming low towards the sun
const OCEAN = `
vec3 SUN = normalize(vec3(.05, .045, -1.));
float wave(vec2 p, int oct) {
  float h = 0., a = .26, f = .24; vec2 d = vec2(.3, 1.);
  for (int i = 0; i < 7; i++) { if (i >= oct) break;
    vec2 dn = normalize(d); float x = dot(dn, p) * f + uT * (.9 + float(i) * .35) + vn(p * f * .35 + float(i) * 7.) * 3.4;
    float w = 1. - abs(sin(x)); h += a * pow(w, 1.7) * (.6 + .8 * vn(p * f * .2 + 3.));
    a *= .44; f *= 1.93; d = m2 * m2 * d; }
  return h - .2;
}
vec3 sky(vec3 rd) {
  float y = max(rd.y, 0.), s = max(dot(rd, SUN), 0.);
  vec3 c = mix(vec3(1.25, .45, .22), vec3(.22, .16, .36), smoothstep(0., .14, y));
  c = mix(c, vec3(.03, .045, .14), smoothstep(.1, .55, y));
  c += vec3(1., .5, .22) * (pow(s, 4.) * .7 + pow(s, 40.) * 1.6) + vec3(1., .82, .55) * pow(s, 2500.) * 90.;
  vec2 cp = rd.xz / (rd.y + .05) * .8 + vec2(uT * .01, 0);
  float cl = smoothstep(.45, .9, fbm(cp * vec2(.4, 2.2)));
  c = mix(c, mix(vec3(1.3, .5, .35), vec3(.35, .2, .35), smoothstep(.0, .3, y)) * (.5 + 1.5 * pow(s, 2.)), cl * .7 * smoothstep(.01, .08, rd.y));
  return c;
}
void main() {
  float z = -uT * 6.5 - uV * 120.;
  vec3 ro = vec3(sin(uT * .3) * 1.5, 1.5 + .15 * sin(uT * .9), z);
  vec3 ta = ro + vec3(0., -.35, -10.);
  vec3 rd = cam(ro, ta, .04 * sin(uT * .7)) * ray(1.6);
  vec3 col;
  if (rd.y < -.002) {
    float t0 = max((1.1 - ro.y) / rd.y, 0.), t1 = min((-.6 - ro.y) / rd.y, 900.);
    float t = t0, dt = (t1 - t0) / 110., prev = 1., tp = t0;
    for (int i = 0; i < 110; i++) { vec3 p = ro + rd * t; float d = p.y - wave(p.xz, 5); if (d < 0.) { float a = tp, b = t; for (int j = 0; j < 7; j++) { float m = .5 * (a + b); vec3 q = ro + rd * m; if (q.y - wave(q.xz, 5) < 0.) b = m; else a = m; } t = .5 * (a + b); break; } tp = t; prev = d; t += dt * (.4 + float(i) / 80.); }
    vec3 p = ro + rd * t; float e = .01 + t * .001; int oc = t < 60. ? 7 : 5;
    vec3 n = normalize(vec3(wave(p.xz - vec2(e, 0), oc) - wave(p.xz + vec2(e, 0), oc), 2. * e, wave(p.xz - vec2(0, e), oc) - wave(p.xz + vec2(0, e), oc)));
    n = normalize(mix(n, vec3(0, 1, 0), smoothstep(80., 500., t)));
    float fre = .02 + .98 * pow(1. - max(dot(n, -rd), 0.), 5.);
    vec3 r = reflect(rd, n); r.y = abs(r.y);
    vec3 refl = sky(r) * mix(1., .55, smoothstep(.02, .25, r.y));
    float hgt = wave(p.xz, 3) + .35;
    vec3 sss = vec3(.02, .12, .14) * pow(max(hgt, 0.), 2.) * (.4 + 1.6 * pow(max(dot(rd, SUN), 0.), 3.));
    vec3 base = vec3(.002, .01, .02);
    col = mix(base + sss, refl, fre);
    col += vec3(1., .7, .4) * pow(max(dot(r, SUN), 0.), 700.) * 45.;
    col += vec3(1., .6, .3) * pow(max(dot(r, SUN), 0.), 60.) * .6;
    col = mix(col, sky(vec3(rd.x, .005, rd.z)), 1. - exp(-t * .0045));
  } else col = sky(rd);
  o = vec4(col, 1.);
}`;

// 3 · a desert road at dusk, driving
const ROAD = `
vec3 SUN = normalize(vec3(.35, -.03, -1.));
float dune(vec2 p) {
  float b = 3.2 * fbm(p / 34.);
  float r = 1. - abs(sin(dot(p, vec2(.6, .8)) / 7. + 2.5 * fbm(p / 25.)));
  return b + 1.6 * r * r;
}
float H(vec2 p) { float k = smoothstep(4.5, 11., abs(p.x)); return mix(.05, dune(p) - .6, k); }
float poles(vec3 p) { vec3 q = p; q.z = mod(q.z, 32.) - 16.; q.x -= 6.2; float a = sdCap(q, vec3(0), vec3(0, 7.5, 0), .1); float b = sdCap(q, vec3(-.9, 7., 0), vec3(.9, 7., 0), .06); return min(a, b); }
vec3 sky(vec3 rd) {
  float y = max(rd.y, 0.);
  vec3 c = mix(vec3(1.25, .5, .26), vec3(.6, .26, .42), smoothstep(0., .12, y));
  c = mix(c, vec3(.06, .07, .2), smoothstep(.08, .55, y));
  c += vec3(1., .45, .2) * pow(max(dot(rd, SUN), 0.), 6.) * .9;
  vec2 sp = vec2(atan(rd.x, -rd.z), asin(clamp(rd.y, -1., 1.))) * 160.;
  vec2 id = floor(sp); float hs = h21(id);
  c += vec3(.9, .9, 1.) * step(.992, hs) * smoothstep(.15, 0., length(fract(sp) - .5)) * smoothstep(.2, .6, y) * 3.;
  c += vec3(1., .95, .85) * smoothstep(.004, 0., length(rd - normalize(vec3(-.4, .2, -1.)))) * 8.;
  float a = atan(rd.x, -rd.z);
  float m = .045 * smoothstep(.48, .52, vn(vec2(a * 5., 1.))) + .012 * vn(vec2(a * 40., 2.)) + .006;
  if (rd.y < m) c = mix(vec3(.09, .06, .12), vec3(1.1, .45, .3), .35);
  return c;
}
void main() {
  float z = -uT * 15. - uV * 400.;
  vec3 ro = vec3(-1.55 + .06 * sin(uT * 1.3), 1.3 + .02 * sin(uT * 9.), z);
  vec3 ta = ro + vec3(.15, -.18, -10.);
  vec3 rd = cam(ro, ta, .01 * sin(uT * .8)) * ray(1.5);
  float t = .5, tmax = 600.; float hm = 0.;
  for (int i = 0; i < 200; i++) { vec3 p = ro + rd * t; float d = min((p.y - H(p.xz)) * .6, poles(p)); hm = d; if (abs(d) < .001 * t || t > tmax) break; t += d; }
  vec3 col;
  if (t < tmax) {
    vec3 p = ro + rd * t; float e = .003 * t;
    bool pole = poles(p) < (p.y - H(p.xz)) * .6;
    vec3 n;
    if (pole) { vec2 k = vec2(.01, 0); n = normalize(vec3(poles(p + k.xyy) - poles(p - k.xyy), poles(p + k.yxy) - poles(p - k.yxy), poles(p + k.yyx) - poles(p - k.yyx))); }
    else n = normalize(vec3(H(p.xz - vec2(e, 0)) - H(p.xz + vec2(e, 0)), 2. * e, H(p.xz - vec2(0, e)) - H(p.xz + vec2(0, e))));
    vec3 alb = vec3(.5, .32, .21) * (.85 + .3 * vn(p.xz * 3.));
    float road = 1. - smoothstep(3.7, 4.2, abs(p.x));
    if (!pole && road > 0.) {
      vec3 asp = vec3(.045, .045, .05) * (.8 + .4 * vn(p.xz * 9.));
      float cl = step(abs(abs(p.x) - .12), .06) * step(.45, fract(p.z / 6.));
      float el = step(abs(abs(p.x) - 3.4), .07);
      asp = mix(asp, vec3(.8, .6, .12), cl); asp = mix(asp, vec3(.75), el);
      alb = mix(alb, asp, road);
    }
    if (pole) alb = vec3(.06, .05, .045);
    vec3 skyL = vec3(.13, .11, .26) * (.45 + .55 * n.y);
    vec3 warm = vec3(1.25, .5, .24) * max(dot(n, normalize(vec3(.8, .22, -.6))), 0.) * 1.5;
    vec3 hl = ro + vec3(0, -.6, 0); vec3 L = p - hl; float dl = length(L);
    float spot = pow(max(dot(L / dl, normalize(vec3(.04, -.07, -1.))), 0.), 40.) * 14. / (1. + dl * dl * .02);
    col = alb * (skyL + warm + vec3(1., .9, .75) * spot * max(dot(n, -L / dl), 0.));
    col += vec3(1., .85, .6) * spot * .08 * road * pow(max(dot(reflect(rd, n), -normalize(L)), 0.), 8.);
    col = mix(col, mix(vec3(1.05, .42, .25), vec3(.5, .22, .36), .45) * .75, 1. - exp(-pow(t * .0065, 1.3)));
  } else col = sky(rd);
  o = vec4(col, 1.);
}`;

// 4 · aurora over snow peaks and a still lake, tilting up
const AURORA = `
float ridged(vec2 p) { float a = 0., b = .55; for (int i = 0; i < 7; i++) { float n = 1. - abs(vn(p) * 2. - 1.); a += b * n * n; b *= .5; p = m2 * p * 2.07; } return a; }
float H(vec2 p) { float m = smoothstep(-90., -170., p.y); return m * (62. * ridged(p / 70.) - 14.) - (1. - m) * 1.; }
vec3 aurora(vec3 ro, vec3 rd) {
  vec3 acc = vec3(0); if (rd.y < .01) return acc;
  for (int i = 0; i < 42; i++) {
    float y = 90. + float(i) * 4.2; float t = (y - ro.y) / rd.y; vec3 p = ro + rd * t;
    float line = p.z * .006 + .65 * sin(p.x * .0055 + uT * .05) + .35 * fbm(vec2(p.x * .004, uT * .03));
    float c = exp(-abs(line + .9) * 9.) + .6 * exp(-abs(line + 1.6) * 7.);
    float rays = .45 + .75 * fbm(vec2((p.x + p.z * .55) * .05, uT * .35));
    float fall = exp(-float(i) * .055);
    vec3 col = mix(vec3(.08, 1., .5), vec3(.55, .2, 1.), smoothstep(8., 40., float(i)));
    col = mix(col, vec3(1., .25, .55), smoothstep(28., 41., float(i)) * .7);
    acc += col * c * rays * fall * .06;
  }
  return acc * smoothstep(.01, .12, rd.y);
}
vec3 sky(vec3 ro, vec3 rd) {
  float y = max(rd.y, 0.);
  vec3 c = mix(vec3(.015, .03, .055), vec3(.002, .004, .012), pow(y, .5));
  vec2 sp = vec2(atan(rd.x, -rd.z), asin(clamp(rd.y, -1., 1.))) * 190.;
  vec2 id = floor(sp); float hs = h21(id);
  c += vec3(.85, .9, 1.) * step(.988, hs) * smoothstep(.2, 0., length(fract(sp) - .5 - (h22(id) - .5) * .5)) * (2. + 2. * sin(uT * 3. + hs * 50.)) * smoothstep(.0, .2, y);
  return c + aurora(ro, rd);
}
float march(vec3 ro, vec3 rd) { float t = 1.; for (int i = 0; i < 180; i++) { vec3 p = ro + rd * t; float h = p.y - H(p.xz); if (h < .002 * t || t > 800.) break; t += .5 * h; } return t; }
vec3 land(vec3 ro, vec3 rd, float t) {
  vec3 p = ro + rd * t; float e = .003 * t;
  vec3 n = normalize(vec3(H(p.xz - vec2(e, 0)) - H(p.xz + vec2(e, 0)), 2. * e, H(p.xz - vec2(0, e)) - H(p.xz + vec2(0, e))));
  float sn = smoothstep(.45, .75, n.y + .1 * vn(p.xz * .4));
  vec3 alb = mix(vec3(.04, .045, .06), vec3(.7, .78, .9), sn);
  vec3 moon = normalize(vec3(.5, .45, .3));
  vec3 col = alb * (vec3(.12, .16, .3) * max(dot(n, moon), 0.) * .9 + vec3(.06, .5, .28) * .28 * (.5 + .5 * n.y) + vec3(.02, .03, .06));
  return mix(col, vec3(.03, .07, .1), 1. - exp(-t * .004));
}
void main() {
  vec3 ro = vec3(-8. + uV * 30. + uT * .9, 3.2, 60.);
  float pitch = mix(.02, .24, smoothstep(0., 6., uT));
  vec3 ta = ro + vec3(.15 * sin(uT * .2), pitch * 10., -10.);
  vec3 rd = cam(ro, ta, 0.) * ray(1.4);
  vec3 col;
  float t = march(ro, rd);
  if (rd.y < 0. && (-ro.y / rd.y) < t && (-ro.y / rd.y) > 0.) {
    float tw = -ro.y / rd.y; vec3 p = ro + rd * tw;
    vec3 n = normalize(vec3((vn(p.xz * .6 + uT * .3) - .5) * .02, 1., (vn(p.xz * .7 - uT * .2) - .5) * .02));
    vec3 r = reflect(rd, n);
    float t2 = march(p + vec3(0, .01, 0), r);
    vec3 rc = t2 < 800. ? land(p, r, t2) : sky(p, r);
    float fre = .02 + .98 * pow(1. - max(dot(n, -rd), 0.), 5.);
    col = mix(vec3(.004, .01, .02), rc, .35 + .6 * fre);
  } else if (t < 800.) col = land(ro, rd, t);
  else col = sky(ro, rd);
  o = vec4(col * .95, 1.);
}`;

// 5 · a floodlit running track at night, a low tracking shot down lane 4
const TRACK = `
const float R = 36.5, L = 84.4, LW = 1.22;
vec3 TW[4] = vec3[4](vec3(64., 38., -58.), vec3(-64., 38., -58.), vec3(64., 38., 58.), vec3(-64., 38., 58.));
float dOval(vec2 p) { return length(vec2(p.x, max(abs(p.y) - L * .5, 0.))); }
float hurdles(vec3 p) {
  if (p.x < R || p.x > R + 8. * LW || abs(p.z) > L * .5) return 1e3;
  vec3 q = p; q.x = mod(p.x - R, LW) - LW * .5; q.z = mod(p.z + 6., 10.) - 5.;
  float bar = sdBox(q - vec3(0., .8, 0.), vec3(.5, .05, .012));
  float legs = min(sdBox(q - vec3(.5, .4, 0.), vec3(.018, .4, .018)), sdBox(q - vec3(-.5, .4, 0.), vec3(.018, .4, .018)));
  float feet = min(sdBox(q - vec3(.5, .01, .2), vec3(.02, .01, .22)), sdBox(q - vec3(-.5, .01, .2), vec3(.02, .01, .22)));
  return min(bar, min(legs, feet));
}
float stands(vec2 p) { float d = dOval(p) - (R + 8. * LW + 7.); return d < 0. ? -1. : floor(d / 1.6) * .75 + .8; }
vec3 haze(vec3 ro, vec3 rd, float T) {
  vec3 acc = vec3(0);
  for (int i = 0; i < 4; i++) { vec3 c = TW[i]; float t0 = dot(c - ro, rd); float h = length(ro + rd * t0 - c) + .5;
    float v = (atan((T - t0) / h) + atan(t0 / h)) / h; acc += vec3(1., .93, .82) * v * 2.2;
    float lamp = 0.;
    for (int k = 0; k < 12; k++) { vec3 lp = c + vec3(float(k % 4) * 2.2 - 3.3, float(k / 4) * 1.9, 0.); float tl = dot(lp - ro, rd); if (tl > 0. && tl < T) { float dd = length(ro + rd * tl - lp); lamp += exp(-dd * dd * 18.) * 40. + .4 / (1. + dd * dd * 4.); } }
    acc += vec3(1., .96, .9) * lamp;
  }
  return acc;
}
void main() {
  float sz = -L * .5 + 6. + mod(uT * 8.5 + uV * 30., 48.);
  vec3 ro = vec3(R + 3.5 * LW, .42 + .02 * sin(uT * 11.), sz);
  vec3 ta = ro + vec3(-1.4, .25, 10.);
  vec3 rd = cam(ro, ta, -.04) * ray(1.3);
  vec3 col = mix(vec3(.003, .004, .01), vec3(.02, .02, .03), pow(1. - max(rd.y, 0.), 4.));
  float T = 400.;
  float t = .1;
  bool hit = false;
  bool hur = false;
  for (int i = 0; i < 200; i++) { vec3 p = ro + rd * t; float s = stands(p.xz); float hd = hurdles(p); float d = min(p.y - max(s, 0.), hd); if (d < .0015 * t) { hit = true; hur = hd < .01 + .0015 * t; break; } t += max(min(d * .5, hd), .02); if (t > 300.) break; }
  if (hit) {
    T = t; vec3 p = ro + rd * t;
    float s = stands(p.xz);
    vec3 alb; float spec = 0.;
    float d = dOval(p.xz);
    if (s > .5) alb = vec3(.03, .03, .036) * (.75 + .25 * step(.5, fract(dOval(p.xz) / 1.6))) * (.85 + .3 * h21(floor(p.xz * 3.)));
    else if (d < R) { alb = vec3(.025, .07, .03) * (.85 + .3 * step(.5, fract(p.z / 9.))); }
    else if (d < R + 8. * LW) {
      float k = (d - R) / LW; float ln = smoothstep(.035, .0, abs(fract(k + .5) - .5) * LW);
      alb = mix(vec3(.38, .085, .05) * (.85 + .3 * vn(p.xz * 14.)), vec3(.85), ln); spec = .35;
    } else alb = vec3(.16, .16, .17);
    vec3 n = vec3(0, 1, 0);
    vec3 lc = vec3(0);
    for (int i = 0; i < 4; i++) { vec3 Lv = TW[i] - p; float dl = length(Lv); vec3 l = Lv / dl;
      lc += vec3(1., .94, .85) * 2400. * max(dot(n, l), 0.) / (dl * dl);
      vec3 rr = reflect(rd, n); vec2 dd = vec2(rr.x - l.x, (rr.y - l.y) * .25); lc += vec3(1., .94, .85) * spec * 30. * exp(-dot(dd, dd) * 9000.) ; }
    if (hur) { vec3 q = p; q.z = mod(p.z + 6., 10.) - 5.; float stripe = step(.5, fract((mod(p.x - R, LW) - LW * .5 + .5) * 2.5)); alb = p.y > .74 ? mix(vec3(.02), vec3(.9), stripe) : vec3(.5, .5, .52); n = vec3(0, 0, -1); spec = 0.; lc = vec3(0);
      for (int i = 0; i < 4; i++) { vec3 Lv = TW[i] - p; float dl = length(Lv); lc += vec3(1., .94, .85) * 2400. * (.35 + .65 * max(dot(vec3(0, 0, -1), Lv / dl), 0.)) / (dl * dl); } }
    col = alb * lc;
  }
  col += haze(ro, rd, T) * .06;
  o = vec4(col, 1.);
}`;

export const WORLDS = [MOUNT, CITY, OCEAN, ROAD, AURORA, TRACK].map((s) => HEAD + s);
export const WORLD_NAMES = ['mountains', 'city', 'ocean', 'road', 'aurora', 'track'];
