// Type as real 3D glyphs: an atlas drawn from the web fonts, a layout that keeps the fonts' kerning,
// and per-letter transforms (flip, rise out of a mask, scatter, slam) that the motion blur can catch.
import { M } from './gl.js';

export const FONTS = {
  D: { css: '900 220px "Sofia Sans Extra Condensed"', px: 220 },
  U: { css: '500 110px "Hanken Grotesk"', px: 110 },
  B: { css: '800 110px "Hanken Grotesk"', px: 110 },
  S: { css: '600 110px "Hanken Grotesk"', px: 110 },
  C: { css: '500 72px "JetBrains Mono"', px: 72 },
};

export async function loadFonts() {
  await Promise.all(Object.values(FONTS).map((f) => document.fonts.load(f.css, 'kinevo Aa')));
  await document.fonts.ready;
}

export function buildAtlas(gl, strings) {
  const size = 4096;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  const glyphs = new Map();
  const metrics = {};
  let x = 2, y = 2, rowH = 0;
  for (const [key, f] of Object.entries(FONTS)) {
    g.font = f.css;
    const m = g.measureText('Hgjy');
    metrics[key] = { asc: m.fontBoundingBoxAscent, desc: m.fontBoundingBoxDescent, px: f.px };
    const chars = new Set();
    for (const s of strings[key] || []) for (const ch of s) chars.add(ch);
    for (const ch of chars) {
      const mm = g.measureText(ch);
      const pad = Math.ceil(f.px * .06);
      const left = Math.ceil(mm.actualBoundingBoxLeft), right = Math.ceil(mm.actualBoundingBoxRight);
      const asc = Math.ceil(Math.max(mm.actualBoundingBoxAscent, 0)), desc = Math.ceil(Math.max(mm.actualBoundingBoxDescent, 0));
      const w = left + right + pad * 2, h = asc + desc + pad * 2;
      if (x + w > size) { x = 2; y += rowH + 2; rowH = 0; }
      if (ch.trim()) g.fillText(ch, x + pad + left, y + pad + asc);
      glyphs.set(key + ch, {
        rect: [x / size, y / size, (x + w) / size, (y + h) / size],
        w, h, adv: mm.width,
        ox: -left - pad, // cell left relative to pen
        oy: -desc - pad, // cell bottom relative to baseline (y up)
      });
      x += w + 2; rowH = Math.max(rowH, h);
    }
  }
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);

  const mc = document.createElement('canvas').getContext('2d');
  // Lay a string out in world units: size is the font's em in units.
  function layout(str, key, size, track = 0) {
    const f = FONTS[key];
    mc.font = f.css;
    const k = size / f.px;
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const pen = mc.measureText(str.slice(0, i)).width + track * f.px * i;
      const gl2 = glyphs.get(key + ch);
      if (!gl2) throw new Error(`glyph ${key}${ch} missing`);
      out.push({ ch, i, x: (pen + gl2.ox) * k, y: gl2.oy * k, w: gl2.w * k, h: gl2.h * k, rect: gl2.rect, adv: gl2.adv * k, space: !ch.trim() });
    }
    const width = (mc.measureText(str).width + track * f.px * (str.length - 1)) * k;
    return { glyphs: out, width, asc: metrics[key].asc * k, desc: metrics[key].desc * k, size };
  }
  return { tex, layout, metrics };
}

// Turn a laid-out line into glyph draw items.
// base: text-space -> world matrix. anim(g, idx) returns per-glyph {dx, dy, dz, rx, ry, rz, s, sx, sy, a, blur, mask, pivotY, color}.
export function glyphItems(line, base, color, anim, opts = {}) {
  const items = [];
  const align = opts.align ?? 'center';
  const x0 = align === 'center' ? -line.width / 2 : align === 'right' ? -line.width : 0;
  let n = 0;
  for (const g of line.glyphs) {
    if (g.space) continue;
    const A = anim ? anim(g, n++) : {};
    if ((A.a ?? 1) <= .002) continue;
    const cx = x0 + g.x + g.w / 2, cy = g.y + g.h / 2;
    const pivotY = A.pivotY ?? cy; // rotate about this text-space height
    let m = M.trs([cx + (A.dx || 0), pivotY + (A.dy || 0), A.dz || 0], [A.rx || 0, A.ry || 0, A.rz || 0], [(A.s ?? 1) * (A.sx ?? 1), (A.s ?? 1) * (A.sy ?? 1), 1]);
    m = M.mul(m, M.trs([0, cy - pivotY, 0], [0, 0, 0], [g.w, g.h, 1]));
    const c = A.color || color;
    let mask = -1;
    if (A.maskY !== undefined) mask = (A.maskY - (g.y + (A.dy || 0))) / g.h; // hide below a text-space line
    let maskTop = 2;
    if (A.maskTopY !== undefined) maskTop = (A.maskTopY - (g.y + (A.dy || 0))) / g.h; // and above one
    items.push({ kind: 'glyph', layer: 2, M: M.mul(base, m), rect: g.rect, color: [c[0], c[1], c[2], (c[3] ?? 1) * (A.a ?? 1)], blur: A.blur || 0, mask, maskTop, z: opts.z ?? 0 });
  }
  return items;
}
