/* =====================================================================
   Versailles dressing for the Gospel Gallery, the Hall of Judgement and
   the Paris Salon: parquet de Versailles or inlaid marble underfoot,
   silk in carved gilt panels between marble pilasters, a full
   entablature, coffers with gilt roses, painted evening skies overhead
   and candlelit chandeliers. Called by halls-room.js as it builds a room.
   ===================================================================== */
window.KFG = window.KFG || {};

/* Each room keeps its own colour of silk and has one marble to set it off. */
KFG.ROYAL = {
  gospel:    { silk: [52, 74, 58],  marble: ['royalRouge', [70, 38, 31], [118, 90, 74]], floor: 'parquet' },
  judgement: { silk: [104, 27, 25], marble: ['royalVert', [32, 46, 39], [92, 102, 88]],  floor: 'inlay' },
  salon:     { silk: [50, 68, 90],  marble: ['royalViolette', [66, 48, 47], [122, 104, 95]], floor: 'parquet' }
};

/* ---------- Floors ---------- */
KFG.royalFloor = function (kind, T) {
  const { surface, noise, fbm, smooth, hash } = T, N = 1536;
  // Parquet de Versailles: framed squares of old oak, with diagonal boards woven over and under. The map holds four squares.
  if (kind === 'parquet') return surface('royalParquet', N, N, 1.5, (x, y, o) => {
    const S = 768, px = Math.floor(x / S), py = Math.floor(y / S), u = x % S, v = y % S, B = 74, dx = Math.min(u, S - u), dy = Math.min(v, S - v);
    let along, across, id, e;
    if (dx < B || dy < B) {                                        // the border, mitred at its corners
      const vert = dx < dy; along = vert ? v : u; across = vert ? dx : dy; id = vert ? (u < S / 2 ? 1 : 2) : (v < S / 2 ? 3 : 4); e = Math.min(across, B - across, Math.abs(dx - dy) * 0.707);
    } else {
      const P = (S - 2 * B) * 0.7071 / 2, s = 62, a = (u + v - S) * 0.7071 + P * 4 + s / 2, b = (u - v) * 0.7071 + P * 4 + s / 2;
      const ia = Math.floor(a / P), ib = Math.floor(b / P), fa = a - ia * P, fb = b - ib * P, inA = fa < s, inB = fb < s, over = (ia + ib) % 2 === 0, eA = Math.min(fa, s - fa), eB = Math.min(fb, s - fb);
      if (inA && (!inB || over)) { along = b; across = fa; id = 20 + ia; e = inB ? eA : Math.min(eA, (ia + ib) % 2 && fb - s < P / 2 ? fb - s : 99, (ia + ib + 1) % 2 ? P - fb : 99); }
      else if (inB) { along = a; across = fb; id = 40 + ib; e = inA ? eB : Math.min(eB, (ia + ib) % 2 === 0 ? fa - s : 99, (ia + 1 + ib) % 2 === 0 ? P - fa : 99); }
      else {                                                       // infill of three short boards, turned square by square
        const t = (ia + ib) % 2, q = t ? fb - s : fa - s, w = (P - s) / 3, k = Math.min(2, Math.floor(q / w)); along = t ? a : b; across = q - k * w; id = 60 + ia * 31 + ib * 7 + k * 3; e = Math.min(across, w - across, fa - s, P - fa, fb - s, P - fb);
      }
      e = Math.min(e, Math.min(dx, dy) - B);
    }
    const t = hash(id + px * 97, py * 53 + 7), t2 = hash(id * 3 + 5, px + py * 11), off = t * 700, w = fbm(along / 170 + off, across / 24 + off, 3), ring = Math.sin((across / 8 + w * 12 + off) * 1.5) * 0.5 + 0.5;
    const fine = noise(along / 30 + off, across * 0.8 + off), pore = noise(along / 10 + off, across * 1.6), g = smooth(0.2, 2.6, e), rub = smooth(1, 9, e);
    const k = (0.7 + t * 0.32 + (ring - 0.5) * 0.15 + (fine - 0.5) * 0.2 - (pore > 0.8 ? 0.11 : 0)) * (0.34 + 0.66 * g) * (0.86 + 0.14 * rub);
    o[0] = (94 + t2 * 18) * k; o[1] = (66 + t2 * 12) * k; o[2] = (42 + t2 * 7) * k;
    o[3] = g * 1.7 + rub * 0.5 + fine * 0.18 + (t - 0.5) * 0.16; o[4] = 0.36 + (1 - g) * 0.45 + (fine - 0.5) * 0.12 + (1 - rub) * 0.1;
  });
  // Inlaid marble: a red star in a green ring, set in cream, with banded borders. The map is one motif.
  return surface('royalInlay', N, N, 0.9, (x, y, o) => {
    const u = Math.abs(x / N - 0.5) * 2, v = Math.abs(y / N - 0.5) * 2, m = Math.max(u, v), d = u + v, r = Math.hypot(u, v), star = Math.min(Math.max(d / 1.0, 0), Math.max(m / 0.7, 0));
    let c, e = 9; const line = (q) => { e = Math.min(e, Math.abs(q) * N / 2); };
    if (m > 0.93) { c = u > 0.93 && v > 0.93 ? 1 : 2; line(m - 0.93); if (Math.min(u, v) > 0.86) line(Math.min(u, v) - 0.93); }
    else if (m > 0.885) { c = 0; line(m - 0.93); line(m - 0.885); }
    else if (r < 0.2) { c = 2; line(r - 0.2); }
    else if (r < 0.245) { c = 0; line(r - 0.2); line(r - 0.245); }
    else if (star < 0.68) { c = 1; line((star - 0.68) * 0.7); line(r - 0.245); if (Math.min(u, v) * N / 2 < 60 || Math.abs(u - v) * N / 2 < 60) { line(Math.min(u, v)); line((u - v) * 0.707); } }
    else if (star < 0.75) { c = 0; line((star - 0.68) * 0.7); line((star - 0.75) * 0.7); }
    else if (r > 0.79 && r < 0.84) { c = 2; line(r - 0.79); line(r - 0.84); }
    else { c = r >= 0.84 ? 3 : 0; line((star - 0.75) * 0.7); line(r - 0.79); line(r - 0.84); line(m - 0.885); }
    const g = smooth(0.3, 2.2, e), sd = c * 17 + (x < N / 2 ? 3 : 0) + (y < N / 2 ? 7 : 0) + (c === 1 ? (u > v ? 23 : 0) : 0), px = x / 210 + sd, py = y / 210 + sd * 1.7;
    const wx = fbm(px * 1.3, py * 1.3, 3), n = fbm(px + wx * 2.5, py + wx * 2.1, 5), vein = Math.pow(1 - Math.min(1, Math.abs(n - 0.48) * 12), 3);
    const base = [[126, 113, 92], [72, 34, 28], [36, 48, 40], [98, 84, 66]][c], pale = [[84, 69, 53], [118, 88, 74], [88, 96, 82], [66, 53, 41]][c], t = 0.76 + (n - 0.45) * 0.62 + 0.14, a = vein * 0.42, k = 0.42 + 0.58 * g;
    for (let q = 0; q < 3; q++) o[q] = (base[q] * t * (1 - a) + pale[q] * a) * k;
    const wear = fbm(x / 90 + 3, y / 90 + 8, 4); o[3] = g; o[4] = 0.24 + (1 - g) * 0.5 + n * 0.16 + smooth(0.4, 0.75, wear) * 0.3;
  });
};

KFG.dressVersailles = function (o) {
  const { scene, renderer, info, W, H, L, len, zF, zMid, yC, COVE, DADO, look, aged, doors, center, wide, works } = o, PX = wide ? 3.35 : 2.8, BAY = wide ? 5.6 : 4.5;
  const K = KFG.makeKit(scene, renderer), { T, V3, TAU, gilt, stoneTrim: stone, lat, leaf, halo } = K;
  const { mat, canvas, tex, maps, curve, straight, rectangle, noise, fbm, smooth, FRAME_P } = T, cache = KFG.surfaces;

  /* ---------- Materials: aged stone, one marble, old gold ---------- */
  Object.assign(stone, maps(aged, 1, 1), { roughness: 1, envMapIntensity: 0.6 }); stone.color.setHex(0xe9dcc4).convertSRGBToLinear();
  gilt.color.setHex(0xa8803f).convertSRGBToLinear(); gilt.roughness = 0.46; gilt.envMapIntensity = 1.15;
  const shade = stone.clone(); shade.color.setHex(0x9a876c).convertSRGBToLinear();
  const marble = K.slab(K.breccia(...look.marble), 1, 1, { envMapIntensity: 0.95 });
  const carved = mat(Object.assign(maps(o.giltSurface('gilt'), 1, 1), { color: 0xc4a77c, roughness: 1, metalness: 0.9, envMapIntensity: 1.25 }));
  const silk = mat(Object.assign(maps(T.wallSurface('royal' + o.id, { wall: look.silk }), 1, 1), { roughness: 1, envMapIntensity: 0.7 }));
  const metres = new Map([[stone, 0.62], [shade, 0.62], [marble, 0.8]]);     // these are laid in real sizes, so no part shows a stretch

  /* ---------- Everything is gathered by material and drawn in a handful of calls ---------- */
  const heap = new Map(), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const lay = (m, g) => { if (!heap.has(m)) heap.set(m, []); heap.get(m).push(g); };
  const at = (m, g, x, y, z, ry) => { const c = g.clone(); if (ry) c.rotateY(ry); lay(m, c.translate(x, y, z)); };
  const down = (m, g, x, y, z) => lay(m, g.clone().rotateX(Math.PI / 2).translate(x, y, z));   // turned to face the floor
  function finish() {
    scene.children.forEach((q) => { if (q.isMesh && !q.material.transparent && q !== info.floor) q.renderOrder = 8; }); info.floor.renderOrder = 7;
    heap.forEach((list, m) => {
      const g = K.merge(list), k = metres.get(m);
      if (k) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b >= a && b >= c) u.setXY(i, p.getX(i) * k, p.getZ(i) * k); else if (a > c) u.setXY(i, p.getZ(i) * k, p.getY(i) * k); else u.setXY(i, p.getX(i) * k, p.getY(i) * k); } }
      const q = K.add(g, m, 0, 0, 0); q.castShadow = m !== silk && m !== patina && m !== faint;
      q.renderOrder = [gilt, carved, marble, stone, silk, shade, sky].indexOf(m);     // nearest first, so nothing hidden is painted twice
    });
  }
  // A wall's own frame: x along it, y up, z out into the room
  const wall = (ry, tx, tz) => (m, g, x, y, z) => lay(m, g.clone().translate(x, y, z || 0).rotateY(ry).translate(tx, 0, tz));

  /* ---------- Age: soft stains and darkened edges, different on every panel ---------- */
  const [ac, ag] = canvas(256, 256); { const im = ag.createImageData(256, 256); for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { const e = Math.min(x, 255 - x) / 256, up = y / 256, n = fbm(x / 44 + 7, y / 60 + 3, 4), run = noise(x / 5, y / 90 + 4); im.data[i] = 14; im.data[i + 1] = 9; im.data[i + 2] = 5; im.data[i + 3] = 255 * Math.min(0.8, 0.34 * smooth(0.3, 0, up) + 0.26 * smooth(0.12, 0, e) + 0.2 * smooth(0.86, 1, up) + 0.62 * smooth(0.45, 0.8, n) + 0.1 * smooth(0.55, 0.9, run) * (1 - up)); } ag.putImageData(im, 0, 0); }
  const patina = new THREE.MeshBasicMaterial({ map: tex(ac), transparent: true, depthWrite: false, toneMapped: false }), faint = patina.clone(); faint.opacity = 0.42;

  /* ---------- Shared parts ---------- */
  const E = yC - 1.02;                                             // underside of the entablature
  const swept = (k) => FRAME_P.map((p) => [p[1] * k, p[0] * k]), framed = (k) => FRAME_P.map((p) => [p[0] * k, p[1] * k]);
  const bead = [[0, 0.002], [0.008, 0.014], [0.022, 0.014], [0.03, 0.002]];
  const skirtP = [[0.13, 0], [0.13, 0.17], ...curve([[0.13, 0.175], [0.115, 0.21], [0.085, 0.225], [0.075, 0.26]], 6), [0, 0.27]];
  const railP = [[0.06, -0.12], ...curve([[0.065, -0.11], [0.08, -0.07], [0.13, -0.045], [0.14, -0.01]], 7), [0.15, -0.01], [0.15, 0.035], [0, 0.05]];
  const entP = [[0, 0], [0.15, 0], [0.15, 0.1], [0.175, 0.1], [0.175, 0.2], ...curve([[0.18, 0.205], [0.21, 0.225], [0.215, 0.25]], 5), [0.12, 0.255], [0.12, 0.62], ...curve([[0.125, 0.625], [0.17, 0.65], [0.18, 0.69]], 5), [0.18, 0.72], [0, 0.72]];
  const cornP = [[0.18, -0.32], [0.24, -0.32], [0.24, -0.2], [0.3, -0.19], ...curve([[0.31, -0.185], [0.42, -0.15], [0.45, -0.12]], 5), [0.47, -0.12], [0.47, -0.05], ...curve([[0.48, -0.045], [0.52, -0.02], [0.57, 0.03], [0.58, 0.07]], 7), [0.58, 0.1], [0, 0.12]];
  // A flat Corinthian capital: two rows of leaves, corner scrolls and a stone slab
  const capital = (() => {
    const p = [box(0.52, 0.5, 0.1).translate(0, 0.27, 0.05), box(0.6, 0.035, 0.16).translate(0, 0.02, 0.07)];
    [-0.2, 0, 0.2].forEach((x) => p.push(leaf(0.23, 0.3, 0.1, 0.09, 4, 9).translate(x, 0.04, 0))); [-0.29, -0.1, 0.1, 0.29].forEach((x) => p.push(leaf(0.22, 0.47, 0.13, 0.07, 4, 9).translate(x, 0.04, 0)));
    [-1, 1].forEach((s) => { const c = []; for (let k = 0; k <= 26; k++) { const f = k / 26, a = Math.PI * 0.5 - f * 8.5, r = 0.085 * (1 - f * 0.82); c.push(new V3(s * (0.26 + Math.cos(a) * r), 0.49 + Math.sin(a) * r, 0.2)); } p.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 26, 0.02, 5)); });
    return K.merge(p);
  })();
  const rose = (r) => { const g = lat([[0, 0.34], [0.16, 0.36], [0.22, 0.2], [0.36, 0.3], [0.62, 0.34], [0.86, 0.2], [1, 0]].reverse(), 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z), a = Math.atan2(x, z), k = q > 0.3 ? 1 - 0.2 * Math.pow(Math.abs(Math.sin(a * 4)), 3) : 1; p.setXYZ(i, x * k * r, p.getY(i) * r * (q > 0.3 ? 0.8 + 0.3 * Math.abs(Math.cos(a * 4)) : 1), z * k * r); } g.computeVertexNormals(); return g.rotateX(Math.PI / 2); };
  const roseS = rose(0.2), roseL = rose(0.34);

  function pilaster(put, x) {
    const y0 = DADO + 0.05, y1 = E - 0.6, h = y1 - y0 - 0.24;
    put(stone, box(0.8, DADO, 0.24), x, DADO / 2, 0.12); put(stone, box(0.88, 0.2, 0.3), x, 0.1, 0.15); put(stone, box(0.86, 0.07, 0.3), x, DADO + 0.01, 0.15);
    put(marble, box(0.46, 0.46, 0.02), x, 0.61, 0.24); put(gilt, rectangle(bead, 0.46, 0.46), x, 0.61, 0.242);
    put(stone, box(0.7, 0.1, 0.24), x, y0 + 0.05, 0.12); put(gilt, box(0.65, 0.035, 0.215), x, y0 + 0.118, 0.108); put(stone, box(0.62, 0.09, 0.21), x, y0 + 0.18, 0.105);
    put(marble, box(0.54, h, 0.16), x, y0 + 0.22 + h / 2, 0.08); put(gilt, rectangle(bead, 0.32, h - 0.3), x, y0 + 0.22 + h / 2, 0.161);
    put(gilt, capital, x, y1, 0.02); put(stone, box(0.78, 0.075, 0.27), x, E - 0.037, 0.135);
    put(stone, box(0.72, 0.25, 0.25), x, E + 0.125, 0.125); put(stone, box(0.7, 0.365, 0.18), x, E + 0.437, 0.09); put(gilt, roseS, x, E + 0.44, 0.18);
  }
  function silkBay(put, x, w) {
    const y0 = DADO + 0.2, y1 = E - 0.16, h = y1 - y0, y = (y0 + y1) / 2, g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - 0.5) * w / 1.26 + 0.5, (u.getY(i) - 0.5) * h / 1.89 + 0.5);
    put(silk, g, x, y, 0.012); const a = new THREE.PlaneGeometry(w, h), v = a.attributes.uv, f = Math.round(x * 7) % 2; if (f) for (let i = 0; i < 4; i++) v.setX(i, 1 - v.getX(i)); put(patina, a, x, y, 0.018);
    put(carved, rectangle(framed(0.52), w, h, 1.6), x, y, 0.005);
  }
  function stoneBay(put, x, w) {
    const y0 = DADO + 0.24, y1 = E - 0.2, m = y1 - 1.1;
    [[y0, m - 0.14], [m + 0.14, y1]].forEach(([a, b]) => { put(stone, box(w, b - a, 0.02), x, (a + b) / 2, 0.01); put(gilt, rectangle(bead.map((p) => [p[0] * 1.5, p[1] * 1.8]), w, b - a), x, (a + b) / 2, 0.018); put(gilt, rectangle(bead.map((p) => [p[0] * 0.6, p[1] * 0.7]), w - 0.17, b - a - 0.17), x, (a + b) / 2, 0.018);
      const q = new THREE.PlaneGeometry(w, b - a); put(faint, q, x, (a + b) / 2, 0.024); });
    put(gilt, roseL, x, (m + 0.14 + y1) / 2, 0.02);
  }
  // Panelled marble below the rail
  function dado(put, a, b) {
    const w = b - a, x = (a + b) / 2; if (w < 0.12) return;
    put(stone, box(w, DADO, 0.06), x, DADO / 2, 0.03); put(stone, straight(skirtP, w), x, 0); put(stone, straight(railP, w), x, DADO); put(gilt, box(w, 0.022, 0.02), x, DADO - 0.135, 0.066);
  }
  function inlay(put, a, b) { const w = b - a - 0.3, x = (a + b) / 2; if (w < 0.3) return; const n = Math.max(1, Math.round(w / 1.7)), s = w / n; for (let i = 0; i < n; i++) { const c = x - w / 2 + (i + 0.5) * s; put(marble, box(s - 0.14, 0.42, 0.012), c, 0.585, 0.062); put(gilt, rectangle(bead, s - 0.14, 0.42), c, 0.585, 0.064); } }
  function crown(put, w, x) {                                      // entablature, carved band, teeth and cornice
    put(stone, straight(entP, w), x, E); put(carved, straight(swept(1.35), w), x, E + 0.285, 0.115); put(stone, straight(cornP, w), x, yC);
    put(gilt, box(w, 0.026, 0.03), x, E + 0.1, 0.17); put(gilt, box(w, 0.03, 0.03), x, yC - 0.085, 0.475);
    const n = Math.round(w / 0.19), s = w / n, t = box(0.105, 0.105, 0.09), all = []; for (let i = 0; i < n; i++) all.push(t.clone().translate(-w / 2 + (i + 0.5) * s, 0, 0)); put(stone, K.merge(all), x, yC - 0.26, 0.28);
  }
  const glows = [];
  function sconce(put, wx, y, wz, ry) {                            // two candles on a gilded bracket
    put(gilt, new THREE.SphereGeometry(0.075, 18, 10).scale(1, 1.9, 0.5), 0, y, 0.05); put(gilt, leaf(0.16, 0.24, 0.05, 0.02), 0, y - 0.2, 0.02); put(gilt, new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8).rotateX(Math.PI / 2), 0, y, 0.12);
    const p = new V3(0, 0, 0.2).applyAxisAngle(new V3(0, 1, 0), ry).add(new V3(wx, 0, wz));
    K.branches({ put: (m, g, x, yy, z, r) => at(m, g, x, yy, z, r) }, 2, 0.2, y, 0.12, p.x, p.z, ry + Math.PI / 2);
    glows.push([p.x, y + 0.24, p.z, 1.25, 0.6]);
  }

  /* ---------- Side walls: a painting bay, then a narrow stone bay with candles ---------- */
  const pil = []; for (let c = 1; c > -L; c -= 8) [c + 2.6, c - 2.6].forEach((z) => { if (z > -L + 1 && z < zF - 0.9) pil.push(z); });
  const hung = new Set(works.map((_, i) => (i % 2 ? 1 : -1) + ':' + (-7 - Math.floor(i / 2) * 8)));
  [-1, 1].forEach((s) => {
    const ry = -s * Math.PI / 2, put = wall(ry, s * W / 2, 0), edge = [zF, ...pil, -L];     // along the wall, x is s times the room's z
    dado(put, Math.min(s * zF, -s * L), Math.max(s * zF, -s * L)); crown(put, len, s * zMid); pil.forEach((z) => pilaster(put, s * z));
    for (let i = 0; i < edge.length - 1; i++) {
      const a = edge[i] - (i ? 0.4 : 0.12), b = edge[i + 1] + (i < edge.length - 2 ? 0.4 : 0.12), w = a - b, z = (a + b) / 2; if (w < 0.5) continue;
      inlay(put, Math.min(s * a, s * b), Math.max(s * a, s * b));
      if (w > 3.4) { silkBay(put, s * z, w - 0.3); if (!hung.has(s + ':' + Math.round(z)) && z < -2) console_(s, z); }
      else { stoneBay(put, s * z, w - 0.36); if (w > 1.5 && !(s < 0 && Math.abs(z + 3) < 0.6)) sconce(wall(ry, s * W / 2, z), s * W / 2, 2.95, z, ry); }
    }
  });

  /* ---------- End walls ---------- */
  [[0, -L, true], [Math.PI, zF, false]].forEach(([ry, z, far]) => {
    const put = wall(ry, 0, z), X = center ? [-PX, PX] : [-W / 2 + 0.44, -1.98, 1.98, W / 2 - 0.44]; crown(put, W, 0); X.forEach((x) => pilaster(put, x));
    if (far && center) { dado(put, -W / 2 + 2.5, W / 2 - 2.5); dado(put, -W / 2, -W / 2 + 0.4); dado(put, W / 2 - 0.4, W / 2); inlay(put, 0.4 - PX, PX - 0.4); silkBay(put, 0, BAY); }
    else if (far) [-1, 1].forEach((s) => { const a = Math.min(s * 1.5, s * W / 2), b = Math.max(s * 1.5, s * W / 2); dado(put, a, b); inlay(put, Math.min(s * 2.38, s * (W / 2 - 0.84)), Math.max(s * 2.38, s * (W / 2 - 0.84))); silkBay(put, s * (W / 2 + 1.54) / 2, W / 2 - 3.5); });
    else { dado(put, -W / 2, W / 2); if (center) { silkBay(put, 0, BAY); [-1, 1].forEach((s) => silkBay(put, s * (W / 2 + PX + 0.3) / 2, W / 2 - PX - 1)); } else { silkBay(put, 0, 2.8); [-1, 1].forEach((s) => silkBay(put, s * (W / 2 + 1.54) / 2, W / 2 - 3.5)); } }
  });
  doors.forEach((d) => K.door(d, L));

  /* ---------- Marble-topped console tables where no painting hangs ---------- */
  function console_(s, z) {
    const ry = -s * Math.PI / 2, put = wall(ry, s * W / 2, z), tw = 1.7, td = 0.46;
    put(marble, box(tw, 0.045, td), 0, 0.93, td / 2 + 0.07); put(gilt, box(tw - 0.06, 0.02, td - 0.03), 0, 0.895, td / 2 + 0.07); put(carved, straight(swept(0.62), tw - 0.16), 0, 0.745, td + 0.01); put(gilt, box(tw - 0.16, 0.14, td - 0.1), 0, 0.815, td / 2 + 0.05);
    [-1, 1].forEach((k) => { [[td, 1], [0.16, 0.8]].forEach(([dz, q]) => put(gilt, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.78, 0], [k * 0.05, 0.62, 0.05 * q], [k * 0.02, 0.4, -0.04], [-k * 0.05, 0.2, -0.05], [-k * 0.01, 0.06, 0.02], [k * 0.05, 0.03, 0.05]].map((p) => new V3(...p))), 26, 0.032, 8), k * (tw / 2 - 0.16), 0, dz)); });
    put(gilt, lat([[0.11, 0], [0.11, 0.02], [0.05, 0.05], ...curve([[0.03, 0.08], [0.055, 0.16], [0.025, 0.26]], 8), [0.045, 0.28], [0.02, 0.3], [0.02, 0.44], [0, 0.45]], 24), 0, 0.952, 0.3);
    const x = s * (W / 2 - 0.3); K.branches({ put: (m, g, a, y, c, r) => at(m, g, a, y, c, r) }, 5, 0.19, 1.36, 0.1, x, z, 0.3); glows.push([x, 1.6, z, 1.5, 0.55]);
    info.underfoot.push(K.soft(1.9, [[0, 0.85], [0.5, 0.45], [1, 0]], s * (W / 2 - 0.35), 0.006, z));
  }

  /* ---------- Ceiling: cove, coffers and painted skies ---------- */
  const coveP = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; coveP.push([COVE * (1 - Math.cos(a)), COVE * Math.sin(a)]); }
  const rib = new THREE.TorusGeometry(COVE - 0.01, 0.045, 6, 14, Math.PI / 2).rotateZ(Math.PI / 2).rotateY(-Math.PI / 2);
  [-1, 1].forEach((s) => { const put = wall(-s * Math.PI / 2, s * W / 2, 0); put(shade, straight(coveP, len), s * zMid, yC); pil.forEach((z) => { [-0.3, 0.3].forEach((d) => put(gilt, rib, s * z + d, yC, COVE)); put(stone, rib.clone().scale(5.5, 1, 1), s * z, yC, COVE + 0.035); }); });
  [[-L + 0.012, 0], [zF - 0.012, Math.PI]].forEach(([z, ry]) => at(shade, new THREE.PlaneGeometry(W, COVE + 0.45), 0, yC + COVE / 2 + 0.22, z, ry));
  const SK = W * 0.24, xe = W / 2 - COVE, cw = xe - SK, up = 0.26, nC = Math.round(len / cw), cs = len / nC, cx = SK + cw / 2;
  const cell = rectangle(framed(0.5), cs - 0.5, cw - 0.52, 1.6), fine = rectangle(bead, cs - 0.72, cw - 0.74), turn = (g) => g.rotateZ(Math.PI / 2); turn(cell); turn(fine);
  [-1, 1].forEach((k) => {
    down(shade, new THREE.PlaneGeometry(cw, len), k * cx, H + up, zMid); [SK + 0.07, xe - 0.07].forEach((x) => at(stone, box(0.14, up, len), k * x, H + up / 2, zMid)); at(gilt, box(0.035, 0.035, len), k * (xe - 0.1), H - 0.005, zMid);
    for (let i = 0; i <= nC; i++) at(stone, box(cw, up, 0.2), k * cx, H + up / 2, zF - i * cs);
    for (let i = 0; i < nC; i++) { const z = zF - (i + 0.5) * cs; down(carved, cell, k * cx, H + up, z); down(gilt, fine, k * cx, H + up, z); down(gilt, roseL, k * cx, H + up, z); }
  });
  const nP = Math.max(2, Math.round(len / 8.2)), pl = len / nP, oW = 2 * SK - 0.86, oL = pl - 0.98, skyKey = 'royalSky';
  if (!cache[skyKey]) cache[skyKey] = K.heaven(448, 832, 31.7, 210, 0.85);
  const st = tex(cache[skyKey]); st.wrapS = st.wrapT = THREE.ClampToEdgeWrapping; const sky = K.painted(st, 0.34, { color: 0x9a9088 });
  [-1, 1].forEach((k) => at(stone, box(0.44, 0.5, len), k * (SK - 0.21), H + 0.25, zMid));
  for (let i = 0; i <= nP; i++) { const z = zF - i * pl; at(stone, box(2 * SK, 0.5, 0.98), 0, H + 0.25, z); if (i && i < nP) down(gilt, rose(0.42), 0, H, z); }
  const big = turn(rectangle(framed(1.55), oL, oW, 0.62)), thin = turn(rectangle(bead.map((p) => [p[0] * 1.4, p[1] * 1.6]), oL + 0.76, oW + 0.7)), skyG = new THREE.PlaneGeometry(oW, oL);
  for (let i = 0; i < nP; i++) { const z = zF - (i + 0.5) * pl; down(carved, big, 0, H + 0.005, z); down(gilt, thin, 0, H, z); const g = skyG.clone(), u = g.attributes.uv; if (i % 2) for (let j = 0; j < 4; j++) u.setXY(j, 1 - u.getX(j), 1 - u.getY(j)); down(sky, g, 0, H + 0.4, z); }

  /* ---------- Chandeliers, hung from the ribs between the painted skies ---------- */
  const crystal = mat({ color: 0xe9dfcc, roughness: 0.1, metalness: 0.3, envMapIntensity: 2, emissive: 0x5a4326, emissiveIntensity: 0.5 }), drop = new THREE.OctahedronGeometry(0.03).scale(0.8, 1.9, 0.8), tiny = new THREE.OctahedronGeometry(0.02), HY = 5.5;
  const lamp = new THREE.Group(), lb = K.batch(lamp, false), R = 0.66;
  lb.put(gilt, lat([[0, -0.42], [0.05, -0.38], [0.03, -0.33], ...curve([[0.05, -0.3], [0.13, -0.18], [0.05, -0.04]], 9), [0.07, 0], [0.04, 0.04], ...curve([[0.04, 0.1], [0.09, 0.28], [0.035, 0.44]], 9), [0.06, 0.48], [0.03, 0.52], [0.018, 0.8], [0.11, 0.83], [0.11, 0.86], [0.013, 0.9], [0.013, H - HY]], 20), 0, 0, 0);
  K.branches(lb, 8, R, 0, 0.17, 0, 0, 0); K.branches(lb, 4, 0.36, 0.4, 0.13, 0, 0, 0.39);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; lb.put(crystal, drop, Math.sin(a) * R, -0.09, Math.cos(a) * R, a); for (let j = 0; j <= 10; j++) { const t = j / 10, r = 0.1 + (R - 0.1) * t; lb.put(crystal, tiny, Math.sin(a) * r, 0.82 - 0.77 * t - 0.48 * t * (1 - t), Math.cos(a) * r, a); } for (let j = 1; j < 7; j++) { const t = j / 7, q = a + TAU / 8 * t; lb.put(crystal, tiny, Math.sin(q) * R, -0.02 - 0.4 * t * (1 - t), Math.cos(q) * R, q); } }
  lb.done(); const h0 = halo(2.3, 0.4); h0.position.y = 0.2; lamp.add(h0);
  for (let i = 1; i < nP; i++) {
    const z = zF - i * pl, g = lamp.clone(); g.position.set(0, HY, z); scene.add(g);
    if (nP > 2 && i % 2 === 0) continue;                           // every other one gives real light: the eye can't tell, and phones can
    const p = new THREE.PointLight(0xffb978, nP > 2 ? 0.85 : 0.62, nP > 2 ? 16 : 12, 1.4); p.position.set(0, HY - 0.7, z); scene.add(p);
  }
  if (!center) { const p = new THREE.PointLight(0xffb978, 0.7, 9, 1.3); p.position.set(0, 4.4, -L + 2.6); scene.add(p); }
  // The glow is measured a little nearer than it is, so the wall behind never cuts it off
  const nearer = (sh) => { sh.vertexShader = sh.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition; vec4 nr = projectionMatrix * vec4(mvPosition.xy, min(mvPosition.z + 0.9, -0.2), 1.0); gl_Position.z = nr.z / nr.w * gl_Position.w;'); };
  finish(); glows.forEach(([x, y, z, s, a]) => { const h = halo(s, a); h.position.set(x, y, z); h.material.onBeforeCompile = nearer; scene.add(h); });

  /* ---------- Footfall: wax worn thin and dirt gathered, never repeating down the room ---------- */
  const fw = 256, fh = Math.round(256 * Math.min(4, len / W)), [fc, fg] = canvas(fw, fh), fi = fg.createImageData(fw, fh);
  for (let y = 0, i = 0; y < fh; y++) for (let x = 0; x < fw; x++, i += 4) { const e = Math.min(x, fw - x) / fw, n = fbm(x / 52 + 40, y / 52 + 11, 5), a = 0.75 * smooth(0.42, 0.78, n) + 0.3 * smooth(0.22, 0, e); fi.data[i] = 16; fi.data[i + 1] = 9; fi.data[i + 2] = 4; fi.data[i + 3] = 255 * Math.min(0.7, a); }
  fg.putImageData(fi, 0, 0); const worn = K.add(new THREE.PlaneGeometry(W, len), new THREE.MeshBasicMaterial({ map: tex(fc), transparent: true, depthWrite: false, toneMapped: false }), 0, 0.004, zMid); worn.rotation.x = -Math.PI / 2; info.underfoot.push(worn);

  return { skyAt: (k) => { sky.emissiveIntensity = 0.34 * k; } };
};
