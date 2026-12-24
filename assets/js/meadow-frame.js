/* =====================================================================
   A meadow frame for one painting: old dusty rose worn through to gold,
   a carved garland of wild flowers winding round it, and an open rose at
   each corner. Everything stays outside the edge of the picture.
   Used by halls-room.js for any work with frame: 'meadow'.
   ===================================================================== */
window.KFG = window.KFG || {};
(function () {
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = THREE.Vector3;

  /* A petal or leaf one unit long, growing up from the origin and facing out of the wall */
  function blade(wide, cup, arch, notch, N, M, vein) {
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const u = i / N * 2 - 1, v = j / M, wd = wide * Math.pow(Math.sin(PI * (notch ? 0.1 + 0.72 * v : clamp(v, 0.02, 0.98))), 0.75);
      pos.push(u * wd, v * (1 - (notch ? 0.16 * u * u * v + notch * Math.pow(1 - Math.abs(u), 3) * v * v : 0)), arch * Math.sin(v * PI * 0.72) + cup * u * u * wd - (vein ? 0.05 * Math.pow(1 - Math.abs(u), 8) : 0));
      if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed();
  }

  /* ---------- The frame: the picture is w x h, centred on the group ---------- */
  KFG.meadowFrame = function (T, grp, work, w, h) {
    const { mat, geo, maps, curve, rectangle, surface, fbm, noise, smooth } = T, X = w / 2, Y = h / 2, MID = 0.137, OUT = 0.325;
    const paint = surface('meadow-rose', 1024, 256, 2.2, (x, y, o) => {      // rose paint over red clay and gold, rubbed by three centuries of dusting
      const ex = smooth(0.85, 1, x / 1024), F = (s, t, q) => fbm(x / s + q, y / t + q, 4) * (1 - ex) + fbm((x - 1024) / s + q, y / t + q, 4) * ex;
      const wear = F(70, 44, 9), stain = F(150, 90, 31), fine = noise(x / 2.4, y / 2.2), gold = smooth(0.6, 0.67, wear + (fine - 0.5) * 0.07), clay = smooth(0.56, 0.61, wear + (fine - 0.5) * 0.07) * (1 - gold), k = 0.52 + stain * 0.95 + (fine - 0.5) * 0.08;
      const c = [184, 116, 110].map((v, i) => (v * (1 - gold - clay) + [92, 38, 26][i] * clay + [158, 112, 54][i] * gold) * k); o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
      o[3] = (1 - gold - clay * 0.6) * 0.8 + fine * 0.1; o[4] = 0.62 - gold * 0.2 + (stain - 0.45) * 0.3;
    });
    const roseM = mat(Object.assign(maps(paint, 1, 1), { roughness: 1, metalness: 0.12, envMapIntensity: 0.8 })); roseM.userData.age = 'paint';
    const goldM = mat({ color: 0xb48a48, roughness: 0.42, metalness: 0.94, vertexColors: true, envMapIntensity: 1.45, side: THREE.DoubleSide }); goldM.userData.age = 'gold';
    const petalM = mat({ color: 0xffffff, roughness: 0.58, metalness: 0.1, vertexColors: true, envMapIntensity: 0.7, side: THREE.DoubleSide }); petalM.userData.age = 'paint';
    const piles = new Map(), show = (g, m) => { const o = new THREE.Mesh(geo(g), m); o.castShadow = o.receiveShadow = true; o.userData.work = work; grp.add(o); };
    const M4 = (x, y, z, rz, s, tilt) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt || 0, 0, rz || 0, 'ZYX')), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
    const put = (m, g, m4) => {                                              // small parts are gathered by material and darkened in their recesses
      const c = g.index ? g.toNonIndexed() : g.clone(), local = g.attributes.position; if (m4) c.applyMatrix4(m4); const p = c.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const age = fbm(p.getX(i) * 5 + 40, p.getY(i) * 5 + 40, 3), deep = clamp((p.getZ(i) - 0.05) / 0.07, 0, 1), q = ((m === goldM ? 0.9 : 0.78) + (m === goldM ? 0.3 : 0.32) * deep) * (0.6 + 0.8 * age);
        if (m === goldM) { col[i * 3] = q; col[i * 3 + 1] = q * 0.97; col[i * 3 + 2] = q * 0.92; }
        else { const tip = local.getY(i % local.count), e = 0.42 + 0.58 * clamp(tip, 0, 1), rub = clamp((tip - 0.86) * 5, 0, 1) * 0.55; [[0.44, 0.4], [0.235, 0.24], [0.2, 0.085]].forEach(([a, b], j) => { col[i * 3 + j] = (a * (1 - rub) + b * rub) * e * q * 1.25; }); }
      }
      c.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!piles.has(m)) piles.set(m, []); piles.get(m).push(c);
    };

    // Mouldings: a gold lip beside the picture, a hollow of rose paint for the garland, then a gold bead and a rose shoulder
    put(goldM, rectangle([[0, 0.028], ...curve([[0.002, 0.044], [0.014, 0.058], [0.028, 0.046]], 7), [0.031, 0.034]], w, h));
    show(rectangle([[0.03, 0.036], ...curve([[0.034, 0.054], [0.06, 0.05], [0.137, 0.046], [0.215, 0.054], [0.238, 0.08]], 14)], w, h, 1 / 0.9), roseM);
    put(goldM, rectangle([[0.236, 0.07], ...curve([[0.238, 0.094], [0.25, 0.108], [0.262, 0.096]], 7), [0.264, 0.08]], w, h));
    show(rectangle([[0.263, 0.084], ...curve([[0.268, 0.1], [0.288, 0.116], [0.31, 0.1], [0.32, 0.066]], 10), [OUT, 0.03], [OUT, 0]], w, h, 1 / 0.9), roseM);

    // The garland: a gold stem swings from side to side, with a flower in every bend and leaves where it crosses
    const petal = blade(0.46, 0.35, 0.2, 0.2, 6, 5), leaf = blade(0.24, 0.5, 0.2, 0, 4, 7, true), knob = new THREE.SphereGeometry(1, 10, 6), dot = new THREE.SphereGeometry(1, 6, 4);
    [[0, Y, X], [-PI / 2, X, Y], [PI, Y, X], [PI / 2, X, Y]].forEach(([turn, off, half]) => {
      const side = M4(0, 0, 0, turn, 1), at = (m) => side.clone().multiply(m), B = off + MID, run = half + MID - 0.215, n = Math.max(2, Math.round(run / 0.168)), st = run / n, sway = (s) => 0.05 * Math.cos(PI * s / st);
      const pts = []; for (let i = -n * 6 - 4; i <= n * 6 + 4; i++) { const s = i / 6 * st; pts.push(new V3(s, B + sway(s), 0.062)); }
      put(goldM, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.0085, 6), side);
      for (let i = -n; i <= n; i++) {
        const s = i * st, k = i % 2 ? 1 : -1, y = B + k * 0.026, big = i % 2 ? 0.047 : 0.055;
        for (let q = 0; q < 5; q++) put(petalM, petal, at(M4(s, y, 0.066, q / 5 * TAU + i * 1.3, big, 0.32)));
        put(goldM, knob, at(M4(s, y, 0.079, 0, [0.0125, 0.0125, 0.009]))); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; put(goldM, dot, at(M4(s + Math.cos(a) * 0.019, y + Math.sin(a) * 0.019, 0.083, 0, 0.0038))); }
        if (i < n) { const m = s + st / 2, d = (s + st / 2 < 0 ? 1 : -1); [[0.8, 0.078], [-0.8, 0.068]].forEach(([a, l]) => put(goldM, leaf, at(M4(m, B, 0.064, d * PI / 2 + a * k, l, 0.22)))); }
      }
    });

    // An open rose over each corner, laid on gold leaves that follow both sides
    const wide = blade(0.62, 0.4, 0.16, 0.1, 9, 8), bigLeaf = blade(0.25, 0.5, 0.18, 0, 6, 10, true);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => {
      const cx = a * (X + MID), cy = b * (Y + MID), out = Math.atan2(-a, b);
      [[PI * 0.75, 0.2], [-PI * 0.75, 0.2]].forEach(([q, l]) => put(goldM, bigLeaf, M4(cx, cy, 0.07, out + q, l, 0.2)));
      [[6, 0.118, 0.1, 0.074, 0], [5, 0.092, 0.42, 0.084, 0.5], [5, 0.068, 0.78, 0.09, 0.2], [3, 0.046, 1.12, 0.094, 0.7]].forEach(([m, l, tilt, z, r]) => { for (let q = 0; q < m; q++) put(petalM, wide, M4(cx, cy, z, out + q / m * TAU + r, l, tilt)); });
      put(goldM, knob, M4(cx, cy, 0.112, 0, [0.013, 0.013, 0.012]));
    });

    piles.forEach((list, m) => {
      const total = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
      ['position', 'normal', 'color'].forEach((k) => { const all = new Float32Array(total * 3); let i = 0; list.forEach((g) => { all.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); out.setAttribute(k, new THREE.BufferAttribute(all, 3)); });
      show(out, m);
    });
    return { fw: OUT, plate: -Y - OUT - 0.16, rise: OUT * 2 };
  };
})();
