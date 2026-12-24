/* =====================================================================
   A frame for a painting of the sea: dark old walnut, a band of rolling
   waves and a twisted rope in worn gold, and a scallop shell at each
   corner. Everything stays outside the edge of the picture.
   Used by halls-room.js for any work with hallFrame: 'sea'.
   Also here: words cut into a slab of old stone, to hang above it.
   ===================================================================== */
window.KFG = window.KFG || {};
(function () {
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = THREE.Vector3;

  /* A round bar that swells and thins along a flat path of [x, y, radius, height] */
  function taper(path, sides) {
    const n = path.length, pos = [], nor = [], idx = [];
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
      for (let k = 0; k <= sides; k++) { const q = k / sides * PI, c = Math.cos(q), s = Math.sin(q); pos.push(p[0] - ty * c * p[2], p[1] + tx * c * p[2], p[3] + s * p[2] * 1.25); nor.push(-ty * c, tx * c, s); }
    });
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }
  /* One wave, one unit long and about one high: it swells, breaks and curls into itself */
  function wave() {
    const smoothed = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'centripetal'), r = []; for (let i = 0; i <= n; i++) r.push(c.getPoint(i / n)); return r; };
    const spine = (lead, cx, cy, r0, r1, turns, n, w, z) => {
      const pts = lead.map((p) => [p[0], p[1], 0]); for (let i = 0; i <= 18; i++) { const f = i / 18, a = PI * 0.9 - f * turns * TAU, r = r0 + (r1 - r0) * Math.pow(f, 0.8); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]); }
      return taper(smoothed(pts, n).map((p, i) => { const f = i / n; return [p.x, p.y, w * (0.22 + 0.78 * Math.pow(Math.sin(PI * clamp(f * 0.8 + 0.1, 0, 1)), 0.8)), z]; }), 5);
    };
    return [
      spine([[-0.42, 0.04], [-0.12, 0.13], [0.1, 0.32]], 0.52, 0.56, 0.36, 0.07, 1.35, 32, 0.075, 0),
      spine([[-0.2, 0.0], [0.08, 0.08], [0.2, 0.22]], 0.52, 0.5, 0.25, 0.2, 0.12, 12, 0.05, 0),
      taper([[0.02, 0.0], [0.2, 0.06], [0.36, 0.11], [0.54, 0.12], [0.72, 0.09], [0.9, 0.03]].map((p, i) => [p[0], p[1], 0.05 * Math.sin(PI * (i + 0.6) / 6.2), 0]), 6),
      new THREE.SphereGeometry(0.085, 8, 5).translate(0.53, 0.55, 0.03)
    ];
  }
  /* A scallop shell fanning upward from its hinge, one unit tall */
  function shell() {
    const N = 88, M = 16, pos = [], idx = [], ribs = 9;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const u = i / N * 2 - 1, v = j / M, a = u * 1.28, r = v * (1 - 0.1 * u * u) * (1 + 0.045 * Math.cos(u * ribs * PI) * v), rib = 0.5 + 0.5 * Math.cos(u * ribs * PI);
      const dome = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v * 1.16 - 0.5) / 0.68, 2.4))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 5)));
      pos.push(Math.sin(a) * r, Math.cos(a) * r, 0.05 + dome * 0.25 + rib * 0.085 * Math.sqrt(v) * (1 - Math.pow(Math.abs(u), 6)));
      if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const p = g.attributes.normal; if (p.getZ((N / 2) * (M + 1) + 8) < 0) { for (let i = 0; i < p.array.length; i++) p.array[i] *= -1; for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); }
    return g;
  }
  /* A laid rope of three strands from a to b, turning as it goes */
  function rope(a, b, r, pitch) {
    const d = b.clone().sub(a), L = d.length(), n = Math.round(L / pitch * 6), S = 12, ax = d.normalize(), out = new V3(0, 0, 1), side = new V3().crossVectors(ax, out), pos = [], nor = [], idx = [];
    const R = (q) => r * (0.7 + 0.3 * Math.pow(Math.abs(Math.cos(q * 1.5)), 0.75));
    for (let i = 0; i <= n; i++) { const s = i / n * L, tw = s / pitch * TAU / 3; for (let k = 0; k <= S; k++) {
      const q = k / S * TAU, c = Math.cos(q), e = Math.sin(q), h = 0.09, m = R(q - tw), dr = (R(q - tw + h) - R(q - tw - h)) / (2 * h), nx = c * m + e * dr, ny = e * m - c * dr, nz = dr * TAU / 3 / pitch * m;
      const p = a.clone().addScaledVector(ax, s).addScaledVector(side, c * m).addScaledVector(out, e * m), v = side.clone().multiplyScalar(nx).addScaledVector(out, ny).addScaledVector(ax, nz).normalize();
      pos.push(p.x, p.y, p.z); nor.push(v.x, v.y, v.z);
      if (i < n && k < S) { const o = i * (S + 1) + k; idx.push(o, o + S + 1, o + 1, o + 1, o + S + 1, o + S + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }

  /* ---------- The frame: the picture is w x h, centred on the group ---------- */
  KFG.seaFrame = function (T, grp, work, w, h) {
    const { mat, geo, maps, curve, rectangle, surface, fbm, noise } = T, X = w / 2, Y = h / 2, OUT = 0.36, B0 = 0.075, B1 = 0.235, RX = 0.272;
    const grain = surface('sea-walnut', 512, 256, 1.6, (x, y, o) => {
      const e = clamp((x - 412) / 100, 0, 1), f = (a) => noise(a / 80, y / 2.6) * 0.6 + noise(a / 26, y / 1.4) * 0.4, g = f(x) * (1 - e) + f(x - 512) * e, wear = fbm(x / 60 + 9, y / 50 + 4, 4) * (1 - e) + fbm((x - 512) / 60 + 9, y / 50 + 4, 4) * e, k = 0.62 + g * 0.55 + (wear - 0.45) * 0.7;
      o[0] = 50 * k; o[1] = 30 * k; o[2] = 19 * k; o[3] = g * 0.7; o[4] = 0.4 + (0.5 - wear) * 0.35;
    });
    const walnut = mat(Object.assign(maps(grain, 1, 1), { roughness: 1, metalness: 0.05, envMapIntensity: 1.1 })); walnut.userData.age = 'wood';
    const gold = mat({ color: 0xc79a52, roughness: 0.36, metalness: 0.95, vertexColors: true, envMapIntensity: 1.45 }); gold.userData.age = 'gold';
    const show = (g, m) => { const o = new THREE.Mesh(geo(g), m); o.castShadow = o.receiveShadow = true; o.userData.work = work; grp.add(o); }, pile = [];
    const put = (g, m4) => {                                          // gold parts are gathered into one, darker in their recesses
      const c = g.index ? g.toNonIndexed() : g.clone(); if (m4) c.applyMatrix4(m4); const p = c.attributes.position, n = c.attributes.normal, col = new Float32Array(p.count * 3);
      if (m4 && m4.determinant() < 0) for (let i = 0; i < p.count; i += 3) [p, n].forEach((a) => { const q = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...q); });
      for (let i = 0; i < p.count; i++) { const q = (0.74 + 0.26 * clamp((p.getZ(i) - 0.045) / 0.085, 0, 1)) * (0.55 + 0.86 * fbm(p.getX(i) * 5 + 40, p.getY(i) * 5 + 40, 3)); col[i * 3] = q; col[i * 3 + 1] = q * 0.97; col[i * 3 + 2] = q * 0.92; }
      c.setAttribute('color', new THREE.BufferAttribute(col, 3)); pile.push(c);
    };

    // Mouldings: a gold lip beside the picture, then walnut hollowed for the waves and rounded off outside the rope
    put(rectangle([[0, 0.028], ...curve([[0.002, 0.044], [0.014, 0.058], [0.028, 0.046]], 7), [0.031, 0.03]], w, h));
    show(rectangle([[0.03, 0.03], ...curve([[0.034, 0.05], [0.05, 0.075], [0.066, 0.078]], 7), [0.071, 0.06], ...curve([[0.075, 0.056], [0.15, 0.052], [0.238, 0.066]], 10), [0.244, 0.092], [0.3, 0.1], ...curve([[0.302, 0.112], [0.322, 0.136], [0.345, 0.124], [0.358, 0.09]], 10), [OUT, 0.03], [OUT, 0]], w, h, 1 / 0.7), walnut);
    put(rectangle([[0.236, 0.066], [0.237, 0.094], [0.243, 0.1], [0.249, 0.094]], w, h));

    // Rope, laid in its groove on all four sides
    const rx = X + RX, ry = Y + RX, rz = 0.112, P = (a, b) => new V3(a * rx, b * ry, rz);
    [[P(-1, 1), P(1, 1)], [P(1, 1), P(1, -1)], [P(1, -1), P(-1, -1)], [P(-1, -1), P(-1, 1)]].forEach(([a, b]) => put(rope(a, b, 0.025, 0.062)));

    // Waves roll in from both ends of every side and meet in the middle
    const parts = wave(), H = B1 - B0 - 0.012, mid = (B0 + B1) / 2, basis = (ax, up, o, s) => new THREE.Matrix4().makeBasis(ax.clone().multiplyScalar(s), up.clone().multiplyScalar(H), new V3(0, 0, H)).setPosition(o);
    [[new V3(0, 1, 0), X, Y + B0 + 0.006, new V3(1, 0, 0)], [new V3(0, 1, 0), X, -Y - B1 + 0.006, new V3(1, 0, 0)], [new V3(1, 0, 0), Y, X + B0 + 0.006, new V3(0, 1, 0)], [new V3(-1, 0, 0), Y, X + B0 + 0.006, new V3(0, 1, 0)]].forEach(([up, half, base, along]) => {
      const run = half + mid - 0.13, n = Math.max(2, Math.round(run / 0.158)), step = run / n;
      [-1, 1].forEach((k) => { for (let i = 0; i < n; i++) { const m = basis(along.clone().multiplyScalar(-k), up, along.clone().multiplyScalar(k * (i + 1) * step).addScaledVector(up, base).setZ(0.058), step * 0.98); parts.forEach((g) => put(g, m)); } });
    });

    // A scallop at each corner, over the joins
    const sc = shell(), knob = new THREE.SphereGeometry(1, 14, 10);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => {
      const r = Math.atan2(-a, b), s = 0.27, dx = a * Math.SQRT1_2, dy = b * Math.SQRT1_2, cx = a * (X + 0.075), cy = b * (Y + 0.075);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, r)); put(sc, new THREE.Matrix4().compose(new V3(cx, cy, 0.075), q, new V3(s, s, s)));
      [[0, 0.03, 0.022], [-0.034, 0.012, 0.015], [0.034, 0.012, 0.015]].forEach(([u, v, z]) => put(knob, new THREE.Matrix4().compose(new V3(cx + dx * v - dy * u, cy + dy * v + dx * u, 0.115), q, new V3(z, z, z))));
    });

    const total = pile.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    ['position', 'normal', 'color'].forEach((k) => { const all = new Float32Array(total * 3); let i = 0; pile.forEach((g) => { all.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); out.setAttribute(k, new THREE.BufferAttribute(all, 3)); });
    show(out, gold);
    return { fw: OUT, plate: -Y - OUT - 0.16, rise: OUT * 2 };
  };

  /* ---------- Words cut into a slab of old stone ---------- */
  KFG.carvedStone = function (T, scene, words, stone, x, y, z) {
    const { mat, geo, maps, rectangle, surface, curve, canvas, fbm, noise } = T, w = 2.6, h = 0.44, PW = 1536, PH = 260;
    const [c, g] = canvas(PW, PH); g.fillStyle = '#000'; g.fillRect(0, 0, PW, PH); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '600 150px "Cormorant Garamond", Georgia, serif';
    const gap = 17, chars = [...words], full = chars.reduce((a, q) => a + g.measureText(q).width + gap, -gap), k = Math.min(1, (PW - 170) / full);
    const draw = (blur) => { g.save(); g.filter = 'blur(' + blur + 'px)'; g.translate(PW / 2, PH / 2 + 8); g.scale(k, k); let p = -full / 2; chars.forEach((q) => { g.fillText(q, p, 0); p += g.measureText(q).width + gap; }); g.restore(); return g.getImageData(0, 0, PW, PH).data; };
    const cut = draw(3), line = (() => { g.fillStyle = '#000'; g.fillRect(0, 0, PW, PH); g.fillStyle = '#fff'; return draw(0.7); })();
    const face = surface('carved:' + words, PW, PH, 1.5, (px, py, o) => {
      const d = cut[(py * PW + px) * 4] / 255, ink = line[(py * PW + px) * 4] / 255, crack = Math.abs(fbm(px / 210 + 3, py / 170 + 50, 5) - 0.47), n = fbm(px / 150 + 5, py / 130 + 8, 5), m = fbm(px / 38 + 60, py / 38 + 60, 3), pit = noise(px / 2.3, py / 2.3), q = (0.74 + n * 0.44 + (m - 0.45) * 0.18 + (pit - 0.5) * 0.06) * (1 - ink * (0.45 + 0.3 * d)) * (0.7 + 0.3 * Math.min(1, Math.min(px, PW - px, (py + 20) * 1.4, (PH - py) * 1.4) / 150)) * (1 - 0.3 * clamp((fbm(px / 130 + 30, py / 120 + 2, 5) - 0.45) * 5, 0, 1)) * (crack < 0.005 ? 0.72 : 1);
      o[0] = 134 * q; o[1] = 123 * q; o[2] = 106 * q; o[3] = n * 1.1 + m * 0.6 - d * 5 + (pit > 0.8 ? -0.35 : 0); o[4] = 0.84;
    });
    const add = (ge, m, dz) => { const o = new THREE.Mesh(geo(ge), m); o.position.set(x, y, z + dz); o.castShadow = o.receiveShadow = true; scene.add(o); };
    const edge = mat(Object.assign(maps(stone, 1, 1), { color: 0xb4ab9a, roughness: 1, envMapIntensity: 0.6 }));
    add(new THREE.PlaneGeometry(w, h), mat(Object.assign(maps(face, 1, 1), { roughness: 1, metalness: 0, envMapIntensity: 0.6 })), 0.05);
    add(rectangle([[0, 0.05], [0.008, 0.066], ...curve([[0.02, 0.07], [0.045, 0.082], [0.065, 0.074]], 7), [0.072, 0.058], [0.088, 0.058], [0.09, 0]], w, h, 0.62), edge, 0);
  };
})();
