// Interface artwork drawn into canvases and used as textures on glass: the prompt, the agents panel, the cursor.
const CREAM = '#fff4e2', RED = '#D7192F', YEL = '#FBDD04';

export function makeUI(gl) {
  const cache = new Map();
  function tex(name, w, h, key, draw) {
    let e = cache.get(name);
    if (!e) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const t = gl.createTexture();
      e = { cv, g: cv.getContext('2d'), t, key: null };
      cache.set(name, e);
    }
    if (e.key !== key) {
      e.g.clearRect(0, 0, w, h);
      draw(e.g, w, h);
      gl.bindTexture(gl.TEXTURE_2D, e.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, e.cv);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      e.key = key;
    }
    return e.t;
  }

  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const dots = (g, x, y, r, gap, a = 1) => {
    [RED, CREAM, YEL].forEach((c, i) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x + i * gap, y, r, 0, Math.PI * 2); g.fill(); });
    g.globalAlpha = 1;
  };

  // The prompt slab: 12 x 2.1 units at 200 px a unit.
  function prompt({ text, caret, ready, press, dotsA }) {
    const key = `${text}|${caret}|${ready}|${press.toFixed(2)}|${dotsA.toFixed(2)}`;
    return tex('prompt', 2400, 420, key, (g, w, h) => {
      g.font = '500 30px "JetBrains Mono"';
      g.fillStyle = 'rgba(255,244,226,.48)';
      g.letterSpacing = '4px';
      g.fillText('KINEVO  ·  AGENTS', 70, 86);
      g.letterSpacing = '0px';
      if (dotsA > 0) dots(g, 92, 262, 15, 42, dotsA);
      g.font = '500 100px "Hanken Grotesk"';
      g.fillStyle = CREAM;
      const x0 = 240;
      g.fillText(text, x0, 292);
      if (caret) { const cw = g.measureText(text).width; g.fillStyle = '#fff'; g.fillRect(x0 + cw + 8, 214, 6, 96); }
      const cx = w - 150, cy = 236, r = 76 * (1 - press * .1);
      g.fillStyle = ready ? RED : 'rgba(255,255,255,.09)';
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      if (ready) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.stroke(); }
      g.strokeStyle = ready ? '#fff' : 'rgba(255,244,226,.45)';
      g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(cx, cy + 30 * (1 - press * .1)); g.lineTo(cx, cy - 30); g.moveTo(cx - 24, cy - 8); g.lineTo(cx, cy - 32); g.lineTo(cx + 24, cy - 8); g.stroke();
    });
  }

  // The agents panel in the window: 6 x 6.4 units at 200 px a unit.
  const ROWS = ['8 cuts on the beat', 'kept your move of clip 3', 'a whoosh on every cut', 'a warm look on every clip', 'captions in your words'];
  function agents({ shown, ticks }) {
    const key = `${shown.map((v) => v.toFixed(2)).join(',')}|${ticks.join('')}`;
    return tex('agents', 1200, 1280, key, (g, w, h) => {
      g.font = '700 46px "Hanken Grotesk"'; g.fillStyle = CREAM; g.fillText('Agents', 64, 104);
      dots(g, w - 160, 88, 12, 34);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(48, 150, w - 96, 3);
      // the user's ask
      g.font = '500 40px "Hanken Grotesk"';
      const ask = 'turn this into a reel, on the beat';
      const aw = Math.min(g.measureText(ask).width, w - 220);
      g.fillStyle = 'rgba(255,255,255,.09)'; rr(g, w - 64 - aw - 56, 196, aw + 56, 96, 30); g.fill();
      g.fillStyle = '#efe7da'; g.fillText(ask, w - 64 - aw - 28, 258, w - 220);
      // the agents' rows
      ROWS.forEach((row, i) => {
        const a = shown[i] ?? 0; if (a <= 0) return;
        const y = 380 + i * 150;
        g.globalAlpha = a;
        g.save(); g.translate(0, (1 - a) * 24);
        const done = ticks[i];
        g.fillStyle = done ? YEL : 'rgba(255,255,255,.12)';
        g.beginPath(); g.arc(100, y, 30, 0, Math.PI * 2); g.fill();
        if (done) { g.strokeStyle = '#1a1405'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(86, y + 1); g.lineTo(97, y + 12); g.lineTo(116, y - 11); g.stroke(); }
        else { g.strokeStyle = 'rgba(255,244,226,.6)'; g.lineWidth = 6; g.beginPath(); g.arc(100, y, 16, -1, 2.6); g.stroke(); }
        g.font = '500 54px "Hanken Grotesk"'; g.fillStyle = CREAM; g.fillText(row, 160, y + 18, w - 200);
        g.restore();
        g.globalAlpha = 1;
      });
    });
  }

  // A pointer.
  function cursor(press) {
    return tex('cursor', 160, 160, press.toFixed(2), (g) => {
      g.save(); g.translate(30, 18); g.scale(1 - press * .08, 1 - press * .08);
      const path = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 104); g.lineTo(26, 80); g.lineTo(44, 120); g.lineTo(62, 112); g.lineTo(44, 72); g.lineTo(78, 72); g.closePath(); };
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
      path(); g.fillStyle = '#fff'; g.fill();
      g.shadowColor = 'transparent';
      g.lineWidth = 6; g.strokeStyle = '#111'; g.lineJoin = 'round'; path(); g.stroke();
      g.restore();
    });
  }

  // The logo, drawn from the site's SVG.
  let logoT = null;
  async function logo() {
    const img = new Image();
    img.src = './logo.svg';
    await img.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    cv.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
    logoT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, logoT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return logoT;
  }

  return { prompt, agents, cursor, logo, logoTex: () => logoT };
}
