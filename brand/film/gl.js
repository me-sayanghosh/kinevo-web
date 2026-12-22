// A small WebGL2 core for the film: programs, targets, matrices and the post chain.
export const W = 1920, H = 1080;

export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  gl.getExtension('OES_texture_float_linear');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return gl;
}

export function program(gl, vs, fs, name = '') {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      const lines = src.split('\n').map((l, i) => `${i + 1}: ${l}`);
      const m = /0:(\d+)/.exec(log);
      const at = m ? lines.slice(Math.max(0, m[1] - 4), +m[1] + 2).join('\n') : '';
      throw new Error(`${name} shader: ${log}\n${at}`);
    }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.bindAttribLocation(p, 1, 'aUV');
  gl.bindAttribLocation(p, 2, 'aI0');
  gl.bindAttribLocation(p, 3, 'aI1');
  gl.bindAttribLocation(p, 4, 'aI2');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name} link: ${gl.getProgramInfoLog(p)}`);
  const loc = new Map();
  let unit = 0;
  const api = {
    use() { gl.useProgram(p); unit = 0; return api; },
    u(n) { if (!loc.has(n)) loc.set(n, gl.getUniformLocation(p, n)); return loc.get(n); },
    f(n, ...v) { const l = api.u(n); if (l === null) return api; [gl.uniform1f, gl.uniform2f, gl.uniform3f, gl.uniform4f][v.length - 1].call(gl, l, ...v); return api; },
    i(n, v) { const l = api.u(n); if (l !== null) gl.uniform1i(l, v); return api; },
    m4(n, m) { const l = api.u(n); if (l !== null) gl.uniformMatrix4fv(l, false, m); return api; },
    v(n, arr) { const l = api.u(n); if (l !== null) gl.uniform4fv(l, arr); return api; },
    t(n, tex) { const l = api.u(n); if (l === null) return api; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(l, unit); unit++; return api; },
  };
  return api;
}

export function texture(gl, w, h, { fmt = 'rgba16f', filter = 'linear', wrap = 'clamp', mip = false } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  const F = {
    rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
    rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
    depth: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT],
  }[fmt];
  gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], null);
  const lin = filter === 'linear' && fmt !== 'depth';
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
  const wr = wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
  t.w = w; t.h = h;
  return t;
}

export function target(gl, w, h, opts = {}) {
  const tex = texture(gl, w, h, opts);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let depth = null;
  if (opts.depth) {
    depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, tex, w, h };
}

// A multisampled HDR target with a resolved colour texture and a resolved depth texture.
export function msaaTarget(gl, w, h, samples = 4) {
  const fb = gl.createFramebuffer();
  const col = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, col);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA16F, w, h);
  const dep = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, dep);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
  const tex = texture(gl, w, h);
  const dtex = texture(gl, w, h, { fmt: 'depth', filter: 'nearest' });
  const rfb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, rfb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dtex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return {
    fb, tex, dtex, w, h,
    resolve() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rfb);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    },
  };
}

export function bind(gl, t) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
  gl.viewport(0, 0, t ? t.w : W, t ? t.h : H);
}

// Geometry: a full-screen triangle, a unit quad (-.5..+.5) and an instanced quad.
export function geometry(gl) {
  const tri = gl.createVertexArray();
  gl.bindVertexArray(tri);
  const b0 = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b0);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const quadData = new Float32Array([-.5, -.5, 0, 0, 0, .5, -.5, 0, 1, 0, .5, .5, 0, 1, 1, -.5, -.5, 0, 0, 0, .5, .5, 0, 1, 1, -.5, .5, 0, 0, 1]);
  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  const b1 = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b1);
  gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

  // Instanced billboards: per instance aI0 = pos.xyz + size, aI1 = rgba, aI2 = stretch dir.xyz + angle
  const inst = gl.createVertexArray();
  gl.bindVertexArray(inst);
  gl.bindBuffer(gl.ARRAY_BUFFER, b1);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ib);
  for (let k = 0; k < 3; k++) {
    gl.enableVertexAttribArray(2 + k);
    gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 48, k * 16);
    gl.vertexAttribDivisor(2 + k, 1);
  }

  // Ribbons: a dynamic triangle strip, per vertex pos.xyz, u, v, rgba.
  const rib = gl.createVertexArray();
  gl.bindVertexArray(rib);
  const rb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rb);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
  gl.bindVertexArray(null);

  return {
    tri() { gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    quad() { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6); },
    inst(data, n) {
      gl.bindVertexArray(inst);
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
    },
    strip(data, n) {
      gl.bindVertexArray(rib);
      gl.bindBuffer(gl.ARRAY_BUFFER, rb);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, n);
    },
  };
}

// ---- matrices (column-major) ----
export const M = {
  id() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  },
  persp(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f);
    return m;
  },
  look(e, c, up = [0, 1, 0]) {
    let z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x);
    const m = M.id();
    m[0] = x[0]; m[4] = x[1]; m[8] = x[2];
    m[1] = y[0]; m[5] = y[1]; m[9] = y[2];
    m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -dot(x, e); m[13] = -dot(y, e); m[14] = -dot(z, e);
    return m;
  },
  // Model from translate, euler (x, y, z radians, applied z then x then y) and scale.
  trs(p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const [cx, sx] = [Math.cos(r[0]), Math.sin(r[0])], [cy, sy] = [Math.cos(r[1]), Math.sin(r[1])], [cz, sz] = [Math.cos(r[2]), Math.sin(r[2])];
    // R = Ry * Rx * Rz
    const Rz = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
    const Rx = [1, 0, 0, 0, cx, sx, 0, -sx, cx];
    const Ry = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
    const m3 = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r2 = 0; r2 < 3; r2++) { let s2 = 0; for (let k = 0; k < 3; k++) s2 += a[k * 3 + r2] * b[c * 3 + k]; o[c * 3 + r2] = s2; } return o; };
    const R = m3(Ry, m3(Rx, Rz));
    const m = M.id();
    for (let c = 0; c < 3; c++) for (let r2 = 0; r2 < 3; r2++) m[c * 4 + r2] = R[c * 3 + r2] * s[c];
    m[12] = p[0]; m[13] = p[1]; m[14] = p[2];
    return m;
  },
  apply(m, v) {
    const x = v[0], y = v[1], z = v[2], w = v[3] ?? 1;
    return [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w];
  },
};
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
