/* =====================================================================
   Builds each hall for "Walk the Halls": architecture, materials, light.
   Everything is generated here (no model or texture files needed):
   carved mouldings are real geometry, surfaces carry relief and polish
   maps, the lamps over the paintings cast shadows, and the floor shows
   a live, softened reflection of the room.
   ===================================================================== */
KFG.makeRoomBuilder = function (ctx) {
  const { renderer, rooms, ROMAN, loadArt, keep } = ctx;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Colours are written as they look on screen; the renderer works in linear light.
  const mat = (o) => { const m = keep(new THREE.MeshStandardMaterial(o)); if (o.color != null) m.color.convertSRGBToLinear(); return m; };
  const geo = (g) => keep(g);
  const V3 = THREE.Vector3;

  /* wall: silk damask or pale stone; dado: panelling below the rail; floor kind; bench velvet */
  const LOOKS = {
    entrance:  { wall: [176, 156, 126], stone: true, dado: 0x75654f, trim: 0xa39277, floor: 'marble',  cab: [82, 40, 32],  velvet: 0x64191c, fog: 0x241a12, grand: true },
    gospel:    { wall: [62, 82, 68],    dado: 0x2b3a31, trim: 0xd3d2c4, floor: 'oak',     velvet: 0x7a5524, fog: 0x1b211c },
    judgement: { wall: [122, 34, 32],   dado: 0x43201b, trim: 0xd9c8a6, floor: 'marble',  cab: [104, 38, 32], velvet: 0x33231c, fog: 0x231412 },
    salon:     { wall: [74, 94, 114],   dado: 0x36444f, trim: 0xd2d6d2, floor: 'oak',     velvet: 0x74202f, fog: 0x1a1f25 }
  };

  /* ---------- Noise ---------- */
  const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const LAT = new Float32Array(512 * 512); for (let i = 0; i < LAT.length; i++) LAT[i] = hash(i & 511, i >> 9);   // looked up, since surfaces ask millions of times
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const x0 = xi & 511, x1 = (xi + 1) & 511, y0 = (yi & 511) << 9, y1 = ((yi + 1) & 511) << 9, a = LAT[y0 + x0], b = LAT[y0 + x1], c = LAT[y1 + x0], d = LAT[y1 + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y, o) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* ---------- Surface maps: fn(x, y) fills [r, g, b, height, roughness] ---------- */
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  const cache = KFG.surfaces = KFG.surfaces || {};     // drawn once, shared by every room on the page
  // Pictures (colour, relief, polish) painted in strips: paint(data, from, to) fills those rows. The spare processor cores help when there are any (workshop.js)
  function paintMaps(key, w, h, count, paint) {
    const sent = KFG.workshop && KFG.workshop.take(key, w, h, count, paint); if (sent) return sent;
    const all = Array.from({ length: count }, () => canvas(w, h)), d = all.map(([, g]) => g.createImageData(w, h)); paint(d, 0, h); return all.map(([c, g], i) => { g.putImageData(d[i], 0, 0); return c; });
  }
  function surface(key, w, h, bump, fn) {
    if (cache[key]) return cache[key];
    const [cc, nc, rc] = paintMaps(key, w, h, 3, ([ci, ni, ri], y0, y1) => {
    const H = new Float32Array(w * (y1 - y0 + 2)), o = [0, 0, 0, 0, 0];                  // one row more on either side, for the slope at the edges
    for (let y = y0 - 1, i = 0; y <= y1; y++) for (let x = 0; x < w; x++, i++) {
      fn(x, (y + h) % h, o); if (y < y0 || y === y1) { H[i] = o[3]; continue; } const p = (i - w) * 4;
      ci.data[p] = o[0]; ci.data[p + 1] = o[1]; ci.data[p + 2] = o[2]; ci.data[p + 3] = 255;
      H[i] = o[3];
      ri.data[p] = 255; ri.data[p + 1] = Math.max(0, Math.min(255, o[4] * 255)); ri.data[p + 2] = 255; ri.data[p + 3] = 255;
    }
    for (let y = 1, i = 0; y <= y1 - y0; y++) for (let x = 0; x < w; x++, i++) {
      const l = H[y * w + (x + w - 1) % w], r = H[y * w + (x + 1) % w], u = H[(y - 1) * w + x], d = H[(y + 1) * w + x];
      const nx = (l - r) * bump, ny = (d - u) * bump, k = 1 / Math.sqrt(nx * nx + ny * ny + 1), p = i * 4;
      ni.data[p] = (nx * k * 0.5 + 0.5) * 255; ni.data[p + 1] = (ny * k * 0.5 + 0.5) * 255; ni.data[p + 2] = (k * 0.5 + 0.5) * 255; ni.data[p + 3] = 255;
    }
    });
    return (cache[key] = { color: cc, normal: nc, rough: rc });
  }
  function tex(c, rx, ry, srgb) {
    const t = keep(new THREE.CanvasTexture(c)); if (KFG.workshop) KFG.workshop.uses(c, t);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = maxAniso;
    if (srgb !== false) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  const maps = (s, rx, ry) => ({ map: tex(s.color, rx, ry), normalMap: tex(s.normal, rx, ry, false), roughnessMap: tex(s.rough, rx, ry, false) });

  /* Silk damask: a woven ogee pattern that catches the light a little differently from its ground */
  function damaskMask() {
    if (cache.damask) return cache.damask;
    const S = 512, [c, g] = canvas(S, S * 1.5), T = S * 1.5;
    g.fillStyle = '#000'; g.fillRect(0, 0, S, T); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round';
    const mirror = (cx, cy, fn) => [-1, 1].forEach((m) => { g.save(); g.translate(cx, cy); g.scale(m, 1); fn(); g.restore(); });
    const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * 0.3, w * 0.9, -l * 0.7, 0, -l); g.bezierCurveTo(-w * 0.35, -l * 0.6, -w * 0.4, -l * 0.3, 0, 0); g.fill(); g.restore(); };
    const motif = (cx, cy) => {
      mirror(cx, cy, () => {
        g.lineWidth = 11; g.beginPath(); g.moveTo(0, -192); g.bezierCurveTo(30, -150, 128, -110, 128, 0); g.bezierCurveTo(128, 110, 30, 150, 0, 192); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.moveTo(0, -166); g.bezierCurveTo(26, -128, 106, -92, 106, 0); g.bezierCurveTo(106, 92, 26, 128, 0, 166); g.stroke();
        for (let i = 0; i < 5; i++) leaf(4, 34 - i * 6, 0.12 + i * 0.36, 104 - i * 11, 20);
        leaf(6, 44, 2.35, 62, 17); leaf(4, 58, 2.85, 74, 15); leaf(8, 40, 1.85, 50, 13);
        g.lineWidth = 5; g.beginPath(); g.moveTo(14, 60); g.bezierCurveTo(60, 72, 74, 40, 52, 30); g.stroke();
        for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2, a = t * Math.PI; leaf(128 * Math.sin(a), -192 * Math.cos(a) * 0.9, 1.1 + k * 0.4, 26, 9); }
      });
      g.beginPath(); g.ellipse(cx, cy + 34, 40, 34, 0, 0, 7); g.fill(); leaf(cx, cy + 40, 0, 150, 26); leaf(cx, cy + 30, Math.PI, 118, 24);
      g.beginPath(); g.ellipse(cx, cy - 92, 7, 13, 0, 0, 7); g.fill();
    };
    for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) { motif(S / 4 + S / 2 * ox * 2, T / 4 + T * oy); motif(S * 3 / 4 + S * ox, T * 3 / 4 + T * oy); motif(S * 3 / 4 + S * ox, T / 4 + T * oy); motif(S / 4 + S * ox, T * 3 / 4 + T * oy); }
    const d = g.getImageData(0, 0, S, T).data, m = new Float32Array(S * T);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4] / 255;
    return (cache.damask = { m, S, T });
  }
  function wallSurface(id, look) {
    if (look.stone) return surface('stone' + id, 1024, 1024, 2.2, (x, y, o) => {
      // Ashlar: courses of pale limestone with fine joints. The map is 2.4 m square.
      const ch = 256, row = Math.floor(y / ch), xs = (x + (row % 2) * 256) % 1024, bx = Math.floor(xs / 512), fx = xs % 512, fy = y % ch;
      const e = Math.min(fx, 512 - fx, fy, ch - fy), t = hash(bx + 3, row + 5), n = fbm(x / 90 + t * 40, y / 60 + t * 9, 4), pit = noise(x / 3.1, y / 3.3);
      const j = smooth(0.5, 3, e), v = (0.9 + t * 0.07 + (n - 0.47) * 0.2 + (pit - 0.5) * 0.03) * (0.8 + 0.2 * j);
      o[0] = look.wall[0] * v; o[1] = look.wall[1] * v; o[2] = look.wall[2] * v; o[3] = j * 1.2 + n * 0.7 + (pit > 0.82 ? -0.25 : 0); o[4] = 0.78;
    });
    const D = damaskMask();
    return surface('silk' + id, D.S, D.T, 0.9, (x, y, o) => {
      const m = D.m[y * D.S + x], thread = ((x + (m > 0.5 ? y : 0)) % 3) / 3, slub = noise(x / 2, y / 40) - 0.5;
      const v = (m > 0.5 ? 1.0 : 0.86) + (thread - 0.4) * 0.05 + slub * 0.05;
      o[0] = look.wall[0] * v; o[1] = look.wall[1] * v; o[2] = look.wall[2] * v; o[3] = m * 0.8 + thread * 0.35; o[4] = m > 0.5 ? 0.52 : 0.82;
    });
  }
  /* Oak laid in chevrons, waxed. The map is 2.6 m square. */
  function oakSurface() {
    const N = 1536, CW = 384, P = 96;
    return surface('oak', N, N, 1.4, (x, y, o) => {
      const col = Math.floor(x / CW), u = x % CW, s = col % 2 ? 1 : -1, v = ((y + s * u) % N + N) % N, pl = Math.floor(v / P), f = v % P;
      const t = hash(col * 7 + 1, pl * 13 + 2), t2 = hash(pl + 40, col + 9), al = u * 1.414, off = t * 900;
      const wave = fbm(al / 210 + off, f / 46 + off, 3), ring = Math.sin((f / 9 + wave * 13 + off) * 1.6) * 0.5 + 0.5, fine = noise(al / 34 + off, f * 0.9 + off), pore = noise(al / 11 + off, f * 1.7);
      const e = Math.min(f, P - f, u * 0.9, (CW - u) * 0.9), g = smooth(0.2, 2.4, e);
      let k = 0.78 + t * 0.3 + (ring - 0.5) * 0.13 + (fine - 0.5) * 0.17 - (pore > 0.8 ? 0.1 : 0); k *= 0.45 + 0.55 * g;
      o[0] = (124 + t2 * 14) * k; o[1] = (86 + t2 * 6) * k; o[2] = (54 - t2 * 5) * k;
      o[3] = g * 1.6 + fine * 0.16 + (t - 0.5) * 0.1; o[4] = 0.4 + (1 - g) * 0.4 + (fine - 0.5) * 0.12;
    });
  }
  /* Veined marble slabs with small dark cabochons at the corners. The map is 2.6 m square. */
  function marbleSurface(id, look) {
    const N = 1536, C = 768;
    return surface('marble' + id, N, N, 1.1, (x, y, o) => {
      const cx = Math.floor(x / C), cy = Math.floor(y / C), fx = x % C, fy = y % C, dx = Math.min(fx, C - fx), dy = Math.min(fy, C - fy), dia = dx + dy;
      const cab = dia < 150, near = Math.abs(dia - 150) / 1.414, joint = Math.min(near, cab ? 99 : Math.min(dx, dy)), g = smooth(0.4, 2.2, joint);
      const s = cab ? 77 : hash(cx + 2, cy + 6) * 60, px = x / 230 + s, py = y / 230 + s * 1.7;
      const wx = fbm(px * 1.3, py * 1.3, 4), wy = fbm(px * 1.3 + 31, py * 1.3 + 12, 4);
      const n = fbm(px + wx * 2.6, py + wy * 2.6, 5), vein = Math.pow(1 - Math.min(1, Math.abs(n - 0.48) * 13), 3), v2 = Math.pow(1 - Math.min(1, Math.abs(fbm(px * 2.4 + wy * 2, py * 2.4 + 7, 4) - 0.47) * 18), 3);
      const k = 0.55 + 0.45 * g;
      if (cab) { const t = 0.75 + n * 0.55, a = vein * 0.35; o[0] = (look.cab[0] * t + 150 * a) * k; o[1] = (look.cab[1] * t + 140 * a) * k; o[2] = (look.cab[2] * t + 125 * a) * k; }
      else { const t = 0.86 + (n - 0.45) * 0.34 + (hash(cx, cy) - 0.5) * 0.05, a = vein * 0.3 + v2 * 0.12; o[0] = (208 * t * (1 - a) + 118 * a) * k; o[1] = (198 * t * (1 - a) + 104 * a) * k; o[2] = (180 * t * (1 - a) + 88 * a) * k; }
      o[3] = g; o[4] = 0.24 + (1 - g) * 0.5;
    });
  }
  /* Worn gilding over red clay, with a run of carved leaves and beads. u runs along the rail, v across it. */
  function giltSurface(kind) {
    const tone = { gilt: [222, 182, 108], walnut: [70, 42, 24], black: [30, 27, 25], silver: [176, 170, 156] }[kind], W = 512, H = 256;
    return surface('gilt' + kind, W, H, kind === 'walnut' || kind === 'black' ? 2.2 : 4.5, (x, y, o) => {
      const v = y / H, carved = kind === 'gilt' || kind === 'silver'; let h = 0;
      if (carved && v > 0.44 && v < 0.84) {                       // overlapping leaves on the main curve
        const c = (v - 0.44) / 0.4, k = ((x / 64) % 1) - 0.5, edge = 0.46 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, c * 0.86 + 0.12)))), q = Math.abs(k) / Math.max(0.01, edge);
        if (q < 1) h = Math.sqrt(1 - q * q) * 2.1 - (Math.abs(k) < 0.035 ? 0.7 : 0) + Math.sin(q * 9 + c * 5) * 0.16;
      }
      if (carved && v > 0.1 && v < 0.24) { const a = ((x / 32) % 1) - 0.5, b = ((v - 0.17) / 0.14), r = a * a * 4.6 + b * b * 4; if (r < 1) h = Math.sqrt(1 - r) * 1.7; }
      const wear = fbm(x / 60, y / 40, 4), scr = noise(x / 2.3, y / 2.1), line = !carved && ((v > 0.05 && v < 0.2) || (v > 0.88 && v < 0.95));
      let r = tone[0], g = tone[1], b = tone[2], ro = carved ? 0.34 : 0.42;
      if (line) { r = 208; g = 162; b = 84; ro = 0.34; }
      else if (kind === 'walnut') { const gr = noise(x / 70, y / 3.2) - 0.5; r *= 1 + gr * 0.55; g *= 1 + gr * 0.55; b *= 1 + gr * 0.5; }
      const dirt = (carved ? smooth(1.0, 0, h) * 0.34 : 0.05) + (wear - 0.45) * 0.4, k = 1 - Math.max(0, dirt);
      if (carved && kind === 'gilt' && wear > 0.62) { const a = smooth(0.62, 0.72, wear) * 0.5; r = r * (1 - a) + 120 * a; g = g * (1 - a) + 52 * a; b = b * (1 - a) + 34 * a; }
      o[0] = r * k; o[1] = g * k; o[2] = b * k; o[3] = h + scr * 0.05; o[4] = ro + (wear - 0.45) * 0.4;
    });
  }

  /* ---------- Mouldings: a profile curve swept along a line or around a rectangle ---------- */
  // Profile points are [out, up]; sharp corners are made by repeating a point.
  function profileNormals(P) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      out.push([dy / l, -dx / l]);
    }
    return out;
  }
  function curve(P, n) {                                           // smooth curve through the points
    const c = new THREE.CatmullRomCurve3(P.map((p) => new V3(p[0], p[1], 0)), false, 'centripetal'), r = [];
    for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n); r.push([q.x, q.y]); }
    return r;
  }
  function sweep(P, sides) {
    // sides: [{ at(point) -> [start V3, end V3], n(normal2) -> V3, len }]
    const pos = [], nor = [], uv = [], segN = profileNormals(P), run = [0];
    for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const T = run[run.length - 1], vn = P.map((p, i) => {
      const a = segN[Math.max(0, i - 1)], b = segN[Math.min(segN.length - 1, i)], d = a[0] * b[0] + a[1] * b[1];
      if (d < 0.35) return null; const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    });
    sides.forEach((s) => {
      for (let i = 0; i < P.length - 1; i++) {
        const [a0, a1] = s.at(P[i]), [b0, b1] = s.at(P[i + 1]), na = s.n(vn[i] || segN[i]), nb = s.n(vn[i + 1] || segN[i]);
        const va = run[i] / T, vb = run[i + 1] / T, ua0 = s.u(a0), ua1 = s.u(a1), ub0 = s.u(b0), ub1 = s.u(b1);
        [[a0, na, ua0, va], [a1, na, ua1, va], [b1, nb, ub1, vb], [a0, na, ua0, va], [b1, nb, ub1, vb], [b0, nb, ub0, vb]].forEach(([p, n, u, v]) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); });
      }
    });
    // Make every triangle face the way its normals point.
    for (let t = 0; t < pos.length; t += 9) {
      const e1 = [pos[t + 3] - pos[t], pos[t + 4] - pos[t + 1], pos[t + 5] - pos[t + 2]], e2 = [pos[t + 6] - pos[t], pos[t + 7] - pos[t + 1], pos[t + 8] - pos[t + 2]];
      const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (c[0] * nor[t] + c[1] * nor[t + 1] + c[2] * nor[t + 2] < 0) {
        for (let k = 0; k < 3; k++) { [pos[t + 3 + k], pos[t + 6 + k]] = [pos[t + 6 + k], pos[t + 3 + k]]; [nor[t + 3 + k], nor[t + 6 + k]] = [nor[t + 6 + k], nor[t + 3 + k]]; }
        const i = t / 3 * 2; for (let k = 0; k < 2; k++) [uv[i + 2 + k], uv[i + 4 + k]] = [uv[i + 4 + k], uv[i + 2 + k]];
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return geo(g);
  }
  /* Straight run, centred: x along the wall, y up, z out from the wall. */
  const straight = (P, len) => sweep(P, [{ at: (p) => [new V3(-len / 2, p[1], p[0]), new V3(len / 2, p[1], p[0])], n: (n) => new V3(0, n[1], n[0]), u: (p) => p.x }]);
  /* Mitred rectangle: the opening is w x h; the profile runs outward from its edge. [out, up] = [away from edge, away from wall] */
  function rectangle(P, w, h, scale) {
    const k = scale || 1, W = w / 2, H = h / 2;
    return sweep(P.map((p) => [p[0], p[1]]), [
      { at: (p) => [new V3(-W - p[0], H + p[0], p[1]), new V3(W + p[0], H + p[0], p[1])], n: (n) => new V3(0, -n[0], -n[1]), u: (p) => p.x * k },
      { at: (p) => [new V3(-W - p[0], -H - p[0], p[1]), new V3(W + p[0], -H - p[0], p[1])], n: (n) => new V3(0, n[0], -n[1]), u: (p) => p.x * k },
      { at: (p) => [new V3(-W - p[0], -H - p[0], p[1]), new V3(-W - p[0], H + p[0], p[1])], n: (n) => new V3(n[0], 0, -n[1]), u: (p) => p.y * k },
      { at: (p) => [new V3(W + p[0], -H - p[0], p[1]), new V3(W + p[0], H + p[0], p[1])], n: (n) => new V3(-n[0], 0, -n[1]), u: (p) => p.y * k }
    ]);
  }
  /* Copies of a shape side by side, as one mesh. */
  function repeatX(g, xs) {
    const out = new THREE.BufferGeometry();
    ['position', 'normal', 'uv'].forEach((k) => {
      const a = g.attributes[k], src = a.array, dst = new Float32Array(src.length * xs.length);
      xs.forEach((x, i) => { dst.set(src, i * src.length); if (k === 'position') for (let j = i * src.length; j < (i + 1) * src.length; j += 3) dst[j] += x; });
      out.setAttribute(k, new THREE.BufferAttribute(dst, a.itemSize));
    });
    return geo(out);
  }
  const FRAME_P = [...curve([[0, 0.028], [0.012, 0.05], [0.032, 0.056], [0.048, 0.044]], 8), ...curve([[0.056, 0.036], [0.08, 0.05], [0.115, 0.094], [0.155, 0.12], [0.185, 0.112]], 14), ...curve([[0.195, 0.1], [0.212, 0.108], [0.226, 0.09], [0.23, 0.05], [0.23, 0]], 8)];
  const PANEL_P = [...curve([[0, 0.002], [0.014, 0.012], [0.026, 0.026], [0.04, 0.026]], 7), [0.052, 0.014], [0.06, 0]];

  /* ---------- Layout ---------- */
  function layout(r) {
    const center = !!r.centerpiece, pairs = Math.ceil(r.works.length / 2);
    const star = center && KFG.work(r.centerpiece), wide = !!star && star.w > star.h && r.works.length > 0;   // a broad star needs a broader wall, and a nearer one
    return { wide, W: r.id === 'entrance' || wide ? 13 : center ? 12 : 10, H: r.id !== 'entrance' && KFG.dressVersailles ? 8.2 : 7.4, L: center && !r.works.length ? 15 : 7 + pairs * 8 + (wide ? -2 : 5), center };
  }
  function sizeFor(work, big) {
    const ratio = work.w / work.h, area = big === 'grand' ? 20.5 : big ? 10.5 : 5.6, maxH = big ? 3.7 : 3.3;
    const h = Math.min(Math.sqrt(area / ratio), maxH);
    return { w: h * ratio, h };
  }

  /* ---------- Small drawn things ---------- */
  function gradientTex(stops, vertical) {
    const [c, g] = canvas(vertical ? 4 : 128, vertical ? 128 : 4), gr = vertical ? g.createLinearGradient(0, 0, 0, 128) : g.createLinearGradient(0, 0, 128, 0);
    stops.forEach(([p, a]) => gr.addColorStop(p, 'rgba(8,5,3,' + a + ')')); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = keep(new THREE.CanvasTexture(c)); return t;
  }
  function blobTex() {
    const [c, g] = canvas(128, 128), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(6,4,2,0.85)'); gr.addColorStop(0.55, 'rgba(6,4,2,0.45)'); gr.addColorStop(1, 'rgba(6,4,2,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return keep(new THREE.CanvasTexture(c));
  }
  function plate(lines, w, h) {
    const [c, g] = canvas(w, h), gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#b08d4c'); gr.addColorStop(0.35, '#dcc186'); gr.addColorStop(0.65, '#b8954f'); gr.addColorStop(1, '#cfae6c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,48,14,0.75)'; g.lineWidth = 4; g.strokeRect(9, 9, w - 18, h - 18);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l) => {
      g.font = l.font; let k = Math.min(1, (w - 50) / g.measureText(l.text).width);
      g.save(); g.translate(w / 2, l.y); g.scale(k, k); g.fillStyle = 'rgba(255,240,200,0.6)'; g.fillText(l.text, 0, 2); g.fillStyle = l.color || '#2a1d0c'; g.fillText(l.text, 0, 0); g.restore();
    });
    return c;
  }
  function wrap(g, text, maxW) {
    const out = []; let line = '';
    text.split(' ').forEach((w) => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
    if (line) out.push(line); return out;
  }
  function skyCanvas() {
    if (cache.sky) return cache.sky;
    const [c, g] = canvas(256, 512), im = g.createImageData(256, 512);
    for (let y = 0, p = 0; y < 512; y++) for (let x = 0; x < 256; x++, p += 4) { const n = smooth(0.32, 0.68, fbm(x / 80, y / 90, 5)); im.data[p] = 206 + 49 * n; im.data[p + 1] = 220 + 32 * n; im.data[p + 2] = 234 + 12 * n; im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0); return (cache.sky = c);
  }
  /* The softly lit view through a doorway into the next room */
  function vistaCanvas(look) {
    const [c, g] = canvas(256, 420), w = look.wall, rgb = (k) => 'rgb(' + w.map((v) => Math.min(255, v * k * 0.8 + 12) | 0).join(',') + ')';
    const [b, q] = canvas(256, 420);
    q.fillStyle = rgb(1.15); q.fillRect(0, 0, 256, 420);
    q.fillStyle = '#d9ceb6'; q.beginPath(); q.moveTo(0, 0); q.lineTo(256, 0); q.lineTo(186, 110); q.lineTo(70, 110); q.fill();
    q.fillStyle = '#fffaf0'; q.beginPath(); q.moveTo(70, 0); q.lineTo(186, 0); q.lineTo(150, 110); q.lineTo(106, 110); q.fill();
    q.fillStyle = look.floor === 'oak' ? '#5f4c3a' : '#a89c88'; q.beginPath(); q.moveTo(0, 420); q.lineTo(256, 420); q.lineTo(186, 286); q.lineTo(70, 286); q.fill();
    q.fillStyle = rgb(0.95); q.fillRect(70, 110, 116, 176); q.fillStyle = '#b98f48'; q.fillRect(98, 158, 60, 66); q.fillStyle = '#4c3d30'; q.fillRect(104, 164, 48, 54);
    g.filter = 'blur(7px)'; g.drawImage(b, -8, -8, 272, 436); return c;
  }

  /* ---------- Floor reflection ---------- */
  const mirrorCam = new THREE.PerspectiveCamera();
  let mirrorRT = null;
  const mirrorU = { tMirror: { value: null }, mMirror: { value: new THREE.Matrix4() }, uMirror: { value: 1 } };
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  function polish(m, strength, blur) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, mirrorU, { uStrength: { value: strength }, uBlur: { value: blur } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mMirror; varying vec4 vMirror;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvMirror = mMirror * modelMatrix * vec4(transformed, 1.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMirror; uniform float uMirror, uStrength, uBlur; varying vec4 vMirror;')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
          vec2 mUv = vMirror.xy / vMirror.w + (normal - geometryNormalFlat).xy * 0.035;
          vec3 mc = vec3(0.0); float r = 0.004 * uBlur;
          mc += texture2D(tMirror, mUv, uBlur).rgb * 2.0;
          mc += texture2D(tMirror, mUv + vec2(r, r * 2.0), uBlur).rgb + texture2D(tMirror, mUv + vec2(-r, r * 2.0), uBlur).rgb;
          mc += texture2D(tMirror, mUv + vec2(r, -r * 2.0), uBlur).rgb + texture2D(tMirror, mUv + vec2(-r, -r * 2.0), uBlur).rgb;
          mc = pow(mc / 6.0, vec3(2.2)) * 1.25;
          float fr = clamp(uStrength * (0.16 + 0.84 * pow(1.0 - clamp(dot(normalize(vViewPosition), geometryNormalFlat), 0.0, 1.0), 3.0)), 0.0, 0.8) * uMirror;
          fr *= 1.0 - smoothstep(0.35, 0.8, roughnessFactor) * 0.7;
          outgoingLight = mix(outgoingLight, mc, fr);
          gl_FragColor = vec4( outgoingLight, diffuseColor.a );`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nvec3 geometryNormalFlat = normal;');
    };
  }
  function reflect(room, scene, camera, scale) {
    if (!scale) { mirrorU.uMirror.value = 0; return; }
    const size = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(64, Math.round(size.x * scale)), h = Math.max(64, Math.round(size.y * scale));
    if (!mirrorRT || mirrorRT.width !== w || mirrorRT.height !== h) {
      if (mirrorRT) mirrorRT.dispose();
      mirrorRT = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, encoding: THREE.sRGBEncoding });
      mirrorU.tMirror.value = mirrorRT.texture;
    }
    mirrorCam.fov = Math.min(100, camera.fov + 8); mirrorCam.aspect = camera.aspect; mirrorCam.near = 0.1; mirrorCam.far = 120; mirrorCam.updateProjectionMatrix();
    mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    mirrorCam.rotation.set(-camera.rotation.x, camera.rotation.y, 0, 'YXZ'); mirrorCam.updateMatrixWorld();
    mirrorU.mMirror.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    mirrorU.uMirror.value = 1;
    room.underfoot.forEach((m) => { m.visible = false; });
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
    room.underfoot.forEach((m) => { m.visible = true; });
  }

  /* ---------- The room ---------- */
  function buildRoom(r, manager) {
    const look = LOOKS[r.id] || LOOKS.entrance, { W, H, L, center, wide } = layout(r);
    const grand = !!look.grand && !!KFG.dressEntrance, royal = !grand && KFG.dressVersailles && KFG.ROYAL[r.id];   // royal rooms are finished in versailles-hall.js
    const s = new THREE.Scene(); s.background = new THREE.Color(look.fog); s.fog = new THREE.Fog(look.fog, 26, 95);
    const info = { scene: s, W, H, L, art: [], doors: [], spots: [], hemi: null, underfoot: [] };
    const zF = 5, len = L + zF, zMid = zF - len / 2, DADO = 1.05, COVE = 0.95, yC = H - COVE, SKY = 1.75;
    const add = (g, m, x, y, z, ry, shadow) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); if (ry) o.rotation.y = ry; if (shadow !== false) o.receiveShadow = true; s.add(o); return o; };

    // Walls above the panelling
    // Old stone, stained and softened by time, without the block pattern
    const aged = (grand || royal) && surface('agedStone', 768, 768, 1.4, (x, y, o) => {
      const wr = (fn) => { const t = smooth(0.8, 1, x / 768), u = smooth(0.8, 1, y / 768), at = (q) => fn(x, q) * (1 - t) + fn(x - 768, q) * t; return at(y) * (1 - u) + at(y - 768) * u; };
      const n = wr((a, b) => fbm(a / 120 + 20, b / 130 + 20, 5)), m = wr((a, b) => fbm(a / 34 + 60, b / 34 + 60, 3)), pit = noise(x / 2.3, y / 2.3), k = 0.74 + n * 0.42 + (m - 0.45) * 0.16 + (pit - 0.5) * 0.05;
      o[0] = 150 * k; o[1] = 134 * k; o[2] = 112 * k; o[3] = n * 1.3 + m * 0.6 + (pit > 0.8 ? -0.4 : 0); o[4] = 0.82;
    });
    const ws = aged || wallSurface(r.id, look), tw = look.stone ? 2.4 : 0.92, th = look.stone ? 2.4 : 1.38;
    const wallMat = (w, h) => mat(Object.assign(maps(ws, w / tw, h / th), { roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.8, 0.8), envMapIntensity: 0.9 }));
    const sideMat = wallMat(len, yC + 0.2);
    [-1, 1].forEach((k) => add(geo(new THREE.PlaneGeometry(len, yC + 0.2)), sideMat, k * W / 2, (yC + 0.2) / 2, zMid, -k * Math.PI / 2));
    add(geo(new THREE.PlaneGeometry(W, H)), wallMat(W, H), 0, H / 2, zF, Math.PI);

    // End wall with arched openings
    const doors = center ? [{ x: -W / 2 + 1.45, w: 1.7, h: 3.3, dir: -1 }, { x: W / 2 - 1.45, w: 1.7, h: 3.3, dir: 1 }] : [{ x: 0, w: 2.6, h: 4.3, dir: 1 }];
    const arch = (path, x, w, h) => { const sp = h - w / 2; path.moveTo(x - w / 2, 0); path.lineTo(x - w / 2, sp); path.absarc(x, sp, w / 2, Math.PI, 0, true); path.lineTo(x + w / 2, 0); path.lineTo(x - w / 2, 0); return path; };
    const es = new THREE.Shape(); es.moveTo(-W / 2, 0); es.lineTo(W / 2, 0); es.lineTo(W / 2, H); es.lineTo(-W / 2, H); es.lineTo(-W / 2, 0);
    doors.forEach((d) => es.holes.push(arch(new THREE.Path(), d.x, d.w, d.h)));
    add(geo(new THREE.ShapeGeometry(es, 32)), wallMat(1, 1), 0, 0, -L);

    // Panelling: painted wood with real raised mouldings, rail and skirting
    const wood = mat({ color: look.dado, roughness: 0.46, metalness: 0, envMapIntensity: 0.9 }), trim = mat(Object.assign({ color: royal ? 0xe0d2ba : look.trim, roughness: royal ? 1 : 0.55, metalness: 0, envMapIntensity: royal ? 0.6 : 0.9 }, royal ? maps(aged, 0.6, 0.6) : {}));
    const gild = mat({ color: royal ? 0xb08a4c : 0xe8c88c, roughness: royal ? 0.44 : 0.36, metalness: 0.95, envMapIntensity: 1.25 });
    const railP = [[0.02, -0.09], [0.026, -0.06], ...curve([[0.03, -0.05], [0.05, -0.03], [0.068, 0], [0.066, 0.02]], 6), [0.066, 0.032], [0, 0.036]];
    const skirtP = [[0.045, 0], [0.045, 0.17], ...curve([[0.045, 0.175], [0.03, 0.2], [0.018, 0.215], [0.014, 0.235]], 5), [0, 0.24]];
    const run = (length, x, z, ry) => {                             // one wall's worth of panelling
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
      const put = (ge, m, y, zz) => { const o = new THREE.Mesh(ge, m); o.position.set(0, y, zz || 0); o.receiveShadow = true; g.add(o); };
      put(geo(new THREE.PlaneGeometry(length, DADO)), wood, DADO / 2, 0.012);
      put(straight(railP, length), wood, DADO); put(straight(skirtP, length), wood, 0, 0.012);
      put(geo(new THREE.BoxGeometry(length, 0.018, 0.012)), gild, DADO - 0.105, 0.02);
      const n = Math.max(1, Math.round(length / 1.35)), step = length / n, pg = rectangle(PANEL_P, step - 0.3, DADO - 0.62), at = [];
      for (let i = 0; i < n; i++) at.push(-length / 2 + (i + 0.5) * step);
      put(repeatX(pg, at), wood, 0.565, 0.012); s.add(g);
    };
    const archi = 0.2;                                              // width of a door surround
    let skyMat = null;
    const both = [[-W / 2, zMid, Math.PI / 2, len], [W / 2, zMid, -Math.PI / 2, len], [0, -L, 0, W], [0, zF, Math.PI, W]], ends = both.slice(0, 2);
    if (!royal) {
    run(len, -W / 2, zMid, Math.PI / 2); run(len, W / 2, zMid, -Math.PI / 2); run(W, 0, zF, Math.PI);
    if (center) { const inner = W - 2 * (1.45 + 0.85 + archi); run(inner, 0, -L, 0); const o = 0.6 - archi; if (o > 0.2) { run(o, -W / 2 + o / 2, -L, 0); run(o, W / 2 - o / 2, -L, 0); } }
    else { const o = W / 2 - 1.3 - archi; run(o, -W / 2 + o / 2, -L, 0); run(o, W / 2 - o / 2, -L, 0); }

    // Cornice, cove and ceiling
    const cornP = [[0.02, -0.34], [0.03, -0.3], ...curve([[0.03, -0.29], [0.06, -0.24], [0.1, -0.21], [0.11, -0.17]], 7), [0.17, -0.17], [0.17, -0.11], ...curve([[0.18, -0.1], [0.21, -0.07], [0.27, -0.03], [0.28, 0]], 7), [0.28, 0.03], [0, 0.04]];
    const coveP = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; coveP.push([COVE * (1 - Math.cos(a)), COVE * Math.sin(a)]); }
    const cream = mat({ color: grand ? 0x9c8d76 : look.floor === 'oak' ? 0xd3e0e8 : 0xe8e2d6, roughness: 0.85, metalness: 0, envMapIntensity: 0.75 });
    both.forEach(([x, z, ry, l]) => { add(straight(cornP, l), trim, x, yC, z, ry); const b = add(geo(new THREE.BoxGeometry(l, 0.028, 0.03)), gild, x, yC - 0.15, z, ry); b.translateZ(0.12); });
    ends.forEach(([x, z, ry, l]) => add(straight(coveP, l), cream, x, yC, z, ry));
    const cw = W / 2 - COVE - SKY, xs = SKY + cw / 2;
    const n = Math.max(3, Math.round(len / 3)), cs = len / n, pan = rectangle([...curve([[0, 0.004], [0.02, 0.03], [0.05, 0.045], [0.08, 0.03]], 8), [0.1, 0]], cs - 0.75, cw - 0.75), inner = rectangle([[0, 0], [0.004, 0.014], [0.022, 0.014], [0.026, 0]], cs - 1.0, cw - 1.0);
    [-1, 1].forEach((k) => {
      const c = add(geo(new THREE.PlaneGeometry(cw, len)), cream, k * xs, H, zMid); c.rotation.x = Math.PI / 2;
      for (let i = 0; i < n; i++) [[pan, trim], [inner, gild]].forEach(([g, m]) => { const o = add(g, m, k * xs, H - 0.002, zF - (i + 0.5) * cs); o.rotation.set(Math.PI / 2, 0, Math.PI / 2); });
    });
    // Plain plaster above the cornice at each end
    [[-L + 0.012, 0], [zF - 0.012, Math.PI]].forEach(([z, ry]) => add(geo(new THREE.PlaneGeometry(W, COVE + 0.02)), cream, 0, yC + COVE / 2, z, ry));
    // Lantern: a deep well with glazing bars under the open sky
    const wellH = 0.75, bar = mat({ color: 0xd8cfbd, roughness: 0.6 });
    [-1, 1].forEach((k) => { const o = add(geo(new THREE.PlaneGeometry(len, wellH)), cream, k * SKY, H + wellH / 2, zMid, -k * Math.PI / 2, false); add(geo(new THREE.BoxGeometry(0.16, 0.16, len)), trim, k * (SKY + 0.03), H - 0.03, zMid); add(geo(new THREE.BoxGeometry(0.03, 0.03, len)), gild, k * (SKY - 0.055), H - 0.06, zMid); });
    [zF, -L].forEach((z, i) => add(geo(new THREE.PlaneGeometry(SKY * 2, wellH)), cream, 0, H + wellH / 2, z, i ? 0 : Math.PI, false));
    skyMat = keep(new THREE.MeshBasicMaterial({ map: tex(skyCanvas(), 1, len / 9), fog: false, toneMapped: false }));
    const sky = add(geo(new THREE.PlaneGeometry(SKY * 2, len)), skyMat, 0, H + wellH, zMid, 0, false); sky.rotation.x = Math.PI / 2;
    [-0.6, 0.6].forEach((x) => add(geo(new THREE.BoxGeometry(0.05, 0.09, len)), bar, x, H + wellH - 0.06, zMid, 0, false));
    for (let i = 0, k = Math.round(len / 1.25); i <= k; i++) add(geo(new THREE.BoxGeometry(SKY * 2, 0.07, i % 4 ? 0.04 : 0.1)), bar, 0, H + wellH - 0.05, zF - i * len / k, 0, false);

    }

    // Doorways
    const idx = rooms.indexOf(r);
    doors.forEach((d) => {
      const target = d.dir > 0 ? rooms[idx + 1] : rooms[idx - 1], depth = 0.75, sp = d.h - d.w / 2;
      if (!grand && !royal) { const vista = add(geo(new THREE.PlaneGeometry(d.w + 1.2, d.h + 0.6)), keep(new THREE.MeshBasicMaterial({ map: tex(vistaCanvas(LOOKS[target ? target.id : 'entrance'] || LOOKS.entrance)), color: 0xd8d0c4, fog: false })), d.x, (d.h + 0.6) / 2 - 0.1, -L - depth - 0.9, 0, false); vista.userData.vista = true; }
      const revealP = [], N = 24; revealP.push([-d.w / 2, 0]); for (let i = 0; i <= N; i++) { const a = Math.PI - i / N * Math.PI; revealP.push([Math.cos(a) * d.w / 2, sp + Math.sin(a) * d.w / 2]); } revealP.push([d.w / 2, 0]);
      const rg = sweep(revealP, [{ at: (p) => [new V3(p[0], p[1], 0), new V3(p[0], p[1], -depth)], n: (v) => new V3(-v[0], -v[1], 0), u: (p) => p.z }]);
      const rm = trim; if (royal) rm.side = THREE.DoubleSide; add(rg, rm, d.x, 0, -L);
      const surround = (w1, dep, m, bev) => {
        const sh = arch(new THREE.Shape(), 0, d.w + w1 * 2, d.h + w1); sh.holes.push(arch(new THREE.Path(), 0, d.w, d.h));
        const o = add(geo(new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 40 })), m, d.x, 0, -L + 0.002); o.castShadow = true;
      };
      surround(archi, 0.05, trim, 0.018); surround(archi * 0.32, 0.085, gild, 0.012);
      const key = add(geo(new THREE.CylinderGeometry(0.15, 0.09, 0.42, 4, 1)), trim, d.x, d.h + 0.13, -L + 0.1); key.rotation.y = Math.PI / 4; key.scale.z = 0.7; key.castShadow = true;
      const hit = add(geo(new THREE.PlaneGeometry(d.w, d.h)), keep(new THREE.MeshBasicMaterial({ visible: false })), d.x, d.h / 2, -L + 0.12, 0, false); hit.userData.door = d.dir; info.doors.push(hit);
      const pc = plate([{ text: d.dir > 0 ? 'ONWARD TO' : 'BACK TO', font: '500 32px Jost, sans-serif', y: 50, color: '#5a3f12' }, { text: target ? target.name : 'The Rotunda', font: 'italic 500 68px "Cormorant Garamond", Georgia, serif', y: 116 }], 900, 170);
      add(geo(new THREE.BoxGeometry(1.5, 0.283, 0.02)), mat({ map: tex(pc), metalness: 0.55, roughness: 0.42 }), d.x, d.h + 0.62, -L + 0.03);
    });

    // Floor
    const oak = look.floor === 'oak', fs = royal ? KFG.royalFloor(royal.floor, tools) : oak ? oakSurface() : marbleSurface(r.id, look), back = 3;
    const fm = mat(Object.assign(maps(fs, royal ? Math.round(W / 2.6) : W / 2.6, royal ? Math.round((len + back) / 2.6) : (len + back) / 2.6), { roughness: 1, metalness: 0, normalScale: new THREE.Vector2(oak ? 0.7 : 0.35, oak ? 0.7 : 0.35), envMapIntensity: 0.55 }));
    if (grand) fm.color.setHex(0xb3a591).convertSRGBToLinear();
    polish(fm, oak ? 0.62 : grand ? 0.6 : 0.85, oak ? 2.6 : 1.5);
    const floor = add(geo(new THREE.PlaneGeometry(W, len + back)), fm, 0, 0, zMid - back / 2); floor.rotation.x = -Math.PI / 2; info.floor = floor; info.underfoot.push(floor);

    // Soft darkening where surfaces meet, as real rooms have
    const veil = (t, o) => keep(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: o, toneMapped: false }));
    const down = gradientTex([[0, 0.62], [0.35, 0.22], [1, 0]], true), up = gradientTex([[0, 0], [0.7, 0.18], [1, 0.5]], true), left = gradientTex([[0, 0.5], [0.4, 0.16], [1, 0]], false);
    both.forEach(([x, z, ry, l]) => {
      if (!royal) {
      const a = add(geo(new THREE.PlaneGeometry(l, 1.5)), veil(down, 0.6), x, yC - 1.05, z, ry, false); a.translateZ(0.006);
      const b = add(geo(new THREE.PlaneGeometry(l, 0.5)), veil(up, 0.45), x, DADO + 0.28, z, ry, false); b.translateZ(0.006);
      }
      const f = add(geo(new THREE.PlaneGeometry(l, 1.3)), veil(up, 0.95), x, 0.004, z, 0, false); f.rotation.set(-Math.PI / 2, 0, ry + Math.PI); f.translateY(-0.65 + 0.0); info.underfoot.push(f);
    });
    if (!royal) [[-W / 2, -L, 0], [W / 2, -L, 0], [-W / 2, zF, 1], [W / 2, zF, 1]].forEach(([x, z]) => {
      const kx = x < 0 ? 1 : -1, kz = z < 0 ? 1 : -1;
      const a = add(geo(new THREE.PlaneGeometry(1.1, yC)), veil(left, 0.6), x + kx * 0.55, yC / 2, z + kz * 0.007, kz < 0 ? Math.PI : 0, false); if (kx * kz < 0) a.rotation.z = Math.PI;
      const b = add(geo(new THREE.PlaneGeometry(1.1, yC)), veil(left, 0.6), x + kx * 0.007, yC / 2, z + kz * 0.55, kx * Math.PI / 2, false); if (kx * kz > 0) b.rotation.z = Math.PI;
    });

    // Light: daylight from the lantern, and a lamp over every painting
    const hemi = new THREE.HemisphereLight(0xf4f1ea, look.floor === 'oak' ? 0x59534b : 0x68645c, grand ? 0.2 : royal ? 0.24 : 0.42); hemi.userData.base = hemi.intensity; if (grand || royal) { hemi.color.setHex(0xfff0dc); hemi.groundColor.setHex(0x4a3524); } s.add(hemi); info.hemi = hemi;
    const day = new THREE.DirectionalLight(grand || royal ? 0xffdcb0 : 0xeaf1ff, grand || royal ? 0.12 : 0.3), dusk = grand ? [0.42, 0.37, 0.33] : [1, 1, 1], skyAt = (k) => (royal ? info.royal && info.royal.skyAt(k) : skyMat.color.setRGB(dusk[0] * k, dusk[1] * k, dusk[2] * k)); skyAt(1); day.position.set(0, H + 6, -L / 2); day.target.position.set(0, 0, -L / 2); s.add(day, day.target);

    // Printed introduction on a pale board near the entrance
    if (!grand) {
      const [c, g] = canvas(1100, 700); g.fillStyle = '#efe8d9'; g.fillRect(0, 0, 1100, 700);
      g.fillStyle = '#8f6c2c'; g.font = '500 30px Jost, sans-serif'; g.fillText('ROOM ' + ROMAN[idx], 80, 120);
      g.fillStyle = '#231c15'; g.font = '500 96px "Cormorant Garamond", Georgia, serif'; g.fillText(r.name, 76, 232);
      g.fillStyle = '#b08a42'; g.fillRect(80, 272, 100, 4);
      g.fillStyle = '#4b4136'; g.font = 'italic 500 48px "Cormorant Garamond", Georgia, serif'; wrap(g, r.intro, 930).forEach((l, i) => g.fillText(l, 80, 362 + i * 62));
      const o = add(geo(new THREE.BoxGeometry(1.75, 1.114, 0.03)), mat(royal ? { map: tex(c), color: 0xc9b48e, roughness: 0.85 } : { map: tex(c), roughness: 0.85 }), -W / 2 + (royal ? 0.07 : 0.03), 2.35, royal ? -3 : r.works.length ? -2.4 : -4, Math.PI / 2); o.castShadow = true;
    }

    // Paintings
    function hang(work, pos, rotY, big) {
      const { w, h } = sizeFor(work, big), k = big ? 1.3 : 1, grp = new THREE.Group(); grp.position.copy(pos); grp.rotation.y = rotY;
      const cm = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), mat({ map: loadArt(work, manager), roughness: 0.55, metalness: 0, envMapIntensity: 0.45 }));
      if (work.light) cm.material.color.setScalar(work.light); cm.position.z = 0.03; cm.userData.work = work; cm.receiveShadow = true; grp.add(cm);
      const style = work.hallFrame || work.frame || 'gilt', build = { gothic: KFG.gothicFrame, shrine: KFG.shrineFrame, sea: KFG.seaFrame, meadow: KFG.meadowFrame }[style], special = build ? build(tools, grp, work, w, h, aged || wallSurface(r.id, look)) : null;   // frames with a file of their own
      if (!special) {
      const LOOK = { gilt: { tone: [206, 158, 82], pat: 'acanthus', metal: 1 }, silver: { tone: [140, 137, 129], pat: 'laurel', metal: 1 }, walnut: { tone: [60, 35, 21], pat: 'reed', line: 1 }, black: { tone: [34, 30, 27], pat: 'ripple', line: 1 } }, kind = LOOK[style] ? style : 'gilt';
      KFG.carving(tools).moulding('hall-' + kind, LOOK[kind], w, h, k, 1024).forEach(([g, m]) => { const fr = new THREE.Mesh(geo(g), m); fr.castShadow = true; fr.receiveShadow = true; fr.userData.work = work; grp.add(fr); });
      }
      KFG.patina(renderer, tools, grp, big === 'grand' ? 2048 : 1280);
      const fw = special ? special.fw : 0.23 * k;
      const pc = plate([{ text: work.title, font: 'italic 600 62px "Cormorant Garamond", Georgia, serif', y: work.version ? 62 : 80 }].concat(work.version ? [{ text: work.version.toUpperCase(), font: '500 24px Jost, sans-serif', y: 116, color: '#5a3f12' }] : []), 640, 160);
      const pl = new THREE.Mesh(geo(new THREE.BoxGeometry(0.68, 0.17, 0.012)), mat({ map: tex(pc), metalness: 0.5, roughness: 0.42 }));
      pl.position.set(0, special ? special.plate : -h / 2 - fw - 0.2, 0.012); pl.userData.work = work; pl.castShadow = true; grp.add(pl);
      // Brass picture light on a slender arm (frames with a gable or crest go without)
      if (!special) {
      const ph = h / 2 + fw, bw = Math.min(1.1, w * 0.4);
      const tube = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.03, 0.03, bw, 16)), gild); tube.rotation.z = Math.PI / 2; tube.position.set(0, ph + 0.13, 0.36); grp.add(tube);
      const glow = new THREE.Mesh(geo(new THREE.BoxGeometry(bw * 0.92, 0.012, 0.035)), keep(new THREE.MeshBasicMaterial({ color: 0xffe9bf, toneMapped: false }))); glow.position.set(0, ph + 0.102, 0.352); grp.add(glow);
      const armC = new THREE.QuadraticBezierCurve3(new V3(0, ph - 0.03, 0.05), new V3(0, ph + 0.24, 0.12), new V3(0, ph + 0.13, 0.36)); grp.add(new THREE.Mesh(geo(new THREE.TubeGeometry(armC, 14, 0.011, 8)), gild));
      }
      s.add(grp);
      const normal = new V3(0, 0, 1).applyAxisAngle(new V3(0, 1, 0), rotY);
      const spot = new THREE.SpotLight(0xffe3bd, big === 'grand' ? 2.7 : (big ? (wide ? 3.1 : 1.75) : wide ? 0.8 : 1.5) * (royal ? 1.3 : 1), 18, big === 'grand' ? 0.86 : big ? (wide ? 0.5 : 0.62) : 0.66, 1, 1);
      spot.position.copy(pos).addScaledVector(normal, big ? (wide ? 6 : 3.9) : 3.0); spot.position.y = H - 0.35; spot.target.position.copy(pos); spot.target.position.y -= big && wide ? 0.35 : 0.2;
      spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 1; spot.shadow.camera.far = 14; spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5;
      s.add(spot, spot.target); spot.userData.base = spot.intensity; spot.userData.near = big && wide ? 1 : 1.25; info.spots.push(spot);
      info.art.push({ work, group: grp, mesh: cm, w: w + fw * 2, h: h + (special ? special.rise : fw * 2), pos: pos.clone(), normal, spot, big });
    }
    const artY = (work, big) => Math.max(DADO + 0.62 + sizeFor(work, big).h / 2 + (big ? 0.12 : 0) + (royal ? (big ? 0.1 : 0.2) : 0), 2.6);
    r.works.forEach((id, i) => {
      const work = KFG.work(id); if (!work) return; const k = i % 2 ? 1 : -1;
      hang(work, new V3(k * (W / 2 - 0.02), artY(work), -7 - Math.floor(i / 2) * 8), -k * Math.PI / 2, false);
    });
    if (center) { const w = KFG.work(r.centerpiece); if (w) hang(w, new V3(0, artY(w, grand ? 'grand' : true) + (grand ? 0.3 : 0), -L + 0.02), 0, grand ? 'grand' : true); }
    if (r.carved && KFG.carvedStone) KFG.carvedStone(tools, s, r.carved, aged || wallSurface(r.id, look), 0, H - 2.98, -L + 0.02);

    // Velvet benches with turned legs
    const velvet = mat({ color: look.velvet, roughness: 0.92, envMapIntensity: 0.7 }), blob = blobTex(), dark = mat({ color: 0x2c1a0f, roughness: 0.4, envMapIntensity: 1 });
    const legG = geo(new THREE.LatheGeometry([[0.018, 0], [0.024, 0.02], [0.018, 0.05], [0.03, 0.16], [0.038, 0.24], [0.022, 0.27], [0.036, 0.29], [0.036, 0.36]].map((p) => new THREE.Vector2(p[0], p[1])), 16));
    const cushion = (() => { const sh = new THREE.Shape(), a = 1.08, b = 0.27; sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a, b); sh.lineTo(-a, -b); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.05, bevelSegments: 8 }); g.rotateX(-Math.PI / 2); return geo(g); })();
    const contact = (x, z, w, d, o) => { const m = add(geo(new THREE.PlaneGeometry(w, d)), veil(blob, o), x, 0.006, z, 0, false); m.rotation.x = -Math.PI / 2; info.underfoot.push(m); };
    const bench = (z, x) => {
      const b = new THREE.Group(), put = (g, m, x, y, zz) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, zz); o.castShadow = o.receiveShadow = true; b.add(o); };
      put(cushion, velvet, 0, 0.475, 0); put(geo(new THREE.BoxGeometry(2.24, 0.075, 0.62)), dark, 0, 0.385, 0); put(geo(new THREE.BoxGeometry(2.26, 0.014, 0.64)), gild, 0, 0.425, 0);
      [-1.04, 0, 1.04].forEach((x) => [-0.25, 0.25].forEach((q) => put(legG, dark, x, 0, q)));
      b.position.set(x || 0, 0, z); b.rotation.y = Math.PI / 2; s.add(b); contact(x || 0, z, 1.5, 3.1, 0.8);
    };
    if (wide) [-1.5, 1.5].forEach((x) => bench(-11, x));             // an aisle toward the star, clear of every place a visitor stands
    else for (let p = 0; p < Math.ceil(r.works.length / 2); p++) bench(-7 - p * 8);
    if (center && !r.works.length && !grand) bench(-L / 2 + 0.5);
    if (grand) KFG.dressEntrance({ scene: s, renderer, info, W, L, yC, zB: (info.zWord = -1.2), aged, silk: wallSurface('judgement', LOOKS.judgement), doors, manager });
    if (royal) info.royal = KFG.dressVersailles(Object.assign({ scene: s, renderer, info, id: r.id, W, H, L, len, zF, zMid, yC, COVE, DADO, look: royal, aged, giltSurface, doors, center, wide, works: r.works }));
    if (center && !grand) {
      const zR = -L + 1.9, px = wide ? [-2.7, 0, 2.7] : [-2.3, 0, 2.3], rope = mat({ color: 0x6d1420, roughness: 0.85 });
      const post = geo(new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.17, 0.018], [0.13, 0.035], [0.05, 0.05], [0.022, 0.08], [0.02, 0.84], [0.034, 0.86], [0.034, 0.9], [0.02, 0.915], [0.038, 0.94], [0.044, 0.965], [0.03, 0.995], [0, 1.005]].map((p) => new THREE.Vector2(p[0], p[1])), 28));
      px.forEach((x) => { const o = add(post, gild, x, 0, zR); o.castShadow = true; contact(x, zR, 0.6, 0.6, 0.7); });
      for (let i = 0; i < 2; i++) { const pts = []; for (let j = 0; j <= 16; j++) { const t = j / 16; pts.push(new V3(px[i] + (px[i + 1] - px[i]) * t, 0.88 - 0.3 * 4 * t * (1 - t), zR)); } const o = add(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.024, 10)), rope); o.castShadow = true; }
    }

    // A plain stand-in until the room has been captured, so every material is prepared only once
    { const p = pmrem.fromScene(new THREE.Scene()); keep(p); s.environment = p.texture; }

    // Once the pictures are in: settle the shadows, then let the room light its own gilding and polish
    info.capture = () => {
      renderer.shadowMap.needsUpdate = true;
      try {
        const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding, generateMipmaps: false }), cc = new THREE.CubeCamera(0.1, 80, rt);
        cc.position.set(0, 2.4, -L / 2 + 1.5); s.add(cc); mirrorU.uMirror.value = 0; skyAt(2.6); hemi.intensity = grand || royal ? 0.6 : 0.95;
        cc.update(renderer, s); skyAt(1); hemi.intensity = hemi.userData.base; s.remove(cc);
        const p = pmrem.fromCubemap(rt.texture); keep(p); rt.dispose(); s.environment = p.texture;
      } catch (e) { hemi.intensity = hemi.userData.base = 0.9; }
    };
    return info;
  }
  // The Rotunda (rotunda-room.js) shares these materials and mouldings.
  const tools = { mat, geo, keep, canvas, paintMaps, surface, tex, maps, curve, sweep, straight, rectangle, noise, fbm, smooth, hash, marbleSurface, wallSurface, blobTex, pmrem, FRAME_P };
  return { buildRoom, layout, sizeFor, reflect, tools };
};
