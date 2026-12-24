/* =====================================================================
   A treasury-shrine frame for one painting: worn gold carved with a vine,
   a slim band of crimson velvet, dulled stones at the corners and a low
   crest of fleurs-de-lis. Everything stays outside the edge of the picture.
   Used by halls-room.js for any work with frame: 'shrine'.
   ===================================================================== */
window.KFG = window.KFG || {};
(function () {
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* The carved vine: a wandering stem with a five-lobed flower in every bend.
     t runs 0..1 along one bend and back, c runs 0..1 across the band. */
  KFG.vineRelief = (t, c) => {
    if (c <= 0 || c >= 1) return 0;
    const px = t * 0.3, py = c * 0.15, dome = (q) => (q < 1 ? Math.sqrt(1 - q * q) : 0); let h = 0;
    const s = 0.075 + 0.05 * Math.sin(t * TAU), slope = 0.05 * TAU / 0.3 * Math.cos(t * TAU);
    h = dome(Math.abs(py - s) / Math.sqrt(1 + slope * slope) / 0.0115) * 1.5;
    [[0.075, 0.046, 1], [0.225, 0.104, -1]].forEach(([x, y, k]) => {
      const dx = px - x, dy = (py - y) * k, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy), lobe = 0.042 * (0.68 + 0.32 * Math.cos(a * 5));
      h = Math.max(h, dome(r / lobe) * 1.9 - (r > 0.012 && Math.abs(Math.sin(a * 2.5)) < 0.12 ? 0.45 : 0), dome(r / 0.0115) * 2.6);
    });
    [[0.0, 0.118, 0.7], [0.15, 0.032, -0.7], [0.3, 0.118, 0.7]].forEach(([x, y, k]) => {   // a pointed leaf where the stem crosses
      const dx = px - x, dy = py - y, u = dx * Math.cos(k) + dy * Math.sin(k), v = -dx * Math.sin(k) + dy * Math.cos(k), w = 0.016 * (1 - Math.pow(Math.abs(u) / 0.036, 1.6));
      if (w > 0) h = Math.max(h, dome(Math.abs(v) / w) * 1.6 - (Math.abs(v) < 0.0022 ? 0.5 : 0));
    });
    return h;
  };

  /* ---------- The frame: the picture is w x h, centred on the group ---------- */
  KFG.shrineFrame = function (T, grp, work, w, h) {
    const { mat, geo, maps, curve, rectangle, surface, fbm, noise, smooth } = T, X = w / 2, Y = h / 2, IN = 0.084, OUT = 0.254, C = KFG.carving(T);
    const nap = surface('shrine-velvet', 256, 256, 0.7, (x, y, o) => { const n = noise(x / 1.7, y / 1.7), k = (0.7 + 0.6 * n) * (0.8 + 0.4 * noise(x / 21, y / 40)); o[0] = 84 * k; o[1] = 11 * k; o[2] = 18 * k; o[3] = n; o[4] = 0.95; });
    const RAIL = [[IN, 0.026], ...curve([[IN + 0.002, 0.05], [IN + 0.012, 0.064], [IN + 0.024, 0.056]], 7), [IN + 0.027, 0.046], ...curve([[IN + 0.029, 0.05], [IN + 0.06, 0.074], [IN + 0.1, 0.106], [IN + 0.13, 0.114]], 14), [IN + 0.133, 0.1], ...curve([[IN + 0.136, 0.118], [IN + 0.15, 0.137], [IN + 0.166, 0.12]], 8), [OUT, 0.09], [OUT, 0]], LEN = 0.3;
    const run = RAIL.reduce((r, p, i) => { r.push(i ? r[i - 1] + Math.hypot(p[0] - RAIL[i - 1][0], p[1] - RAIL[i - 1][1]) : 0); return r; }, []), WIDE = run[run.length - 1], part = (a, b) => [run[a] / WIDE, run[b] / WIDE], A = part(1, 8), B = part(10, 24), E = part(26, 34), pos = (z, v) => (v - z[0]) / (z[1] - z[0]);
    const cut = (t, v) => {                                             // the vine stands well clear of a stippled ground; pearls of gold on both edges
      if (v > A[0] && v < A[1]) { const c = pos(A, v), a = C.cell(t * 20); return C.dome(a / 0.47, (c - 0.5) / 0.34) * 0.0062; }
      if (v > B[0] && v < B[1]) { const c = pos(B, v); return KFG.vineRelief(t, c) * 0.0098 + (c < 0.05 || c > 0.95 ? 0.003 : 0); }
      if (v > E[0] && v < E[1]) { const c = pos(E, v), a = C.cell(t * 12 + c * 0.7) * 2; return Math.sqrt(1 - a * a) * Math.sin(PI * clamp(c, 0, 1)) * 0.0056; }
      return 0;
    };
    const fine = KFG.isPhone && KFG.isPhone() ? 512 : 1024, stipple = (t, v) => { const x = t * 75, y = v * WIDE / 0.004, d = Math.hypot(C.cell(x + (Math.floor(y) % 2) * 0.5), C.cell(y + 0.5)); return d < 0.32 ? -0.0005 : 0; };
    const gilded = C.skin('shrine-carved', fine, fine * 0.875, LEN, WIDE, (t, v) => { const h = cut(t, v); return h + (h < 0.0006 && v > B[0] && v < B[1] ? stipple(t, v) : 0) + noise(t * 330, v * 300) * 0.00007; }, (o, t, v, h, hollow, wear) => {
      const pit = clamp(hollow, 0, 1), rim = clamp(-hollow, 0, 1), low = v > B[0] && v < B[1] ? smooth(0.0085, 0.001, h) : 0, clay = smooth(0.62, 0.7, wear) * 0.5, k = (1 - low * 0.62) * (1 - pit * 0.62) * (1 + rim * 0.16) * (1 - (wear - 0.45) * 0.5) * (v > E[1] ? 0.6 : 1);
      o[0] = (222 * (1 - clay) + 124 * clay) * k; o[1] = (174 * (1 - clay) + 54 * clay) * k; o[2] = (94 * (1 - clay) + 34 * clay) * k; o[3] = 0.3 + low * 0.3 + pit * 0.32 + (wear - 0.45) * 0.4 - rim * 0.05; o[4] = 0.95 - clay * 0.4;
    });
    const carvedM = C.dress(gilded, { envMapIntensity: 1.45 }); carvedM.userData.age = 'gold';
    const velvetM = mat(Object.assign(maps(nap, 6, 1), { roughness: 1, metalness: 0, envMapIntensity: 0.6 })); velvetM.userData.age = 'velvet';
    const goldM = mat({ color: 0xc99c54, roughness: 0.34, metalness: 0.95, vertexColors: true, envMapIntensity: 1.45 }); goldM.userData.age = 'gold';
    const gem = {}; [['garnet', 0x8e0f1c], ['emerald', 0x0f6b48], ['amethyst', 0x5a2f86], ['pearl', 0xd6cbb2]].forEach(([k, c]) => { gem[k] = KFG.gemstone(T, c, k === 'pearl'); });

    const piles = new Map();
    const show = (g, m) => { const o = new THREE.Mesh(geo(g), m); o.castShadow = o.receiveShadow = true; o.userData.work = work; grp.add(o); return o; };
    const put = (m, g, x, y, z, rz, s) => {                            // collect small parts; gold is darkened in its recesses
      const c = g.index ? g.toNonIndexed() : g.clone(), S = s ? (s.length ? s : [s, s, s]) : [1, 1, 1];
      c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz || 0)), new THREE.Vector3(...S)));
      const p = c.attributes.position, n = c.attributes.normal, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const q = (0.72 + 0.28 * Math.sqrt(clamp(p.getZ(i) / 0.15, 0, 1))) * (0.84 + 0.16 * n.getY(i)) * (0.6 + 0.76 * fbm(p.getX(i) * 5 + 40, p.getY(i) * 5 + 40, 3)); col[i * 3] = q; col[i * 3 + 1] = q; col[i * 3 + 2] = q; }
      c.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!piles.has(m)) piles.set(m, []); piles.get(m).push(c);
    };
    const puffy = (s, d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 4, curveSegments: 14 });

    // Mouldings: gold lip, velvet, then the carved rail
    put(goldM, rectangle([[0, 0.028], ...curve([[0.002, 0.04], [0.014, 0.054], [0.028, 0.042]], 7), [0.031, 0.022]], w, h));
    show(rectangle([[0.03, 0.024], [0.044, 0.032], [0.072, 0.032], [0.088, 0.024]], w, h, 1), velvetM);
    show(C.rail(RAIL, w, h, LEN, cut, 0.0055), carvedM);

    // Stones set in quatrefoil mounts at the corners, and smaller ones half way along the sides and foot
    const foil = (a) => { const s = new THREE.Shape(); s.moveTo(a, -a); s.absarc(a, 0, a, -PI / 2, PI / 2, false); s.absarc(0, a, a, 0, PI, false); s.absarc(-a, 0, a, PI / 2, PI * 1.5, false); s.absarc(0, -a, a, PI, TAU, false); return s; };
    const ball = new THREE.SphereGeometry(1, 28, 18), bead = new THREE.SphereGeometry(1, 10, 7), hoop = (r, t) => new THREE.TorusGeometry(r, t, 8, 36);
    const mount = (x, y, size, stone, turn) => {
      const a = 0.056 * size; put(goldM, puffy(foil(a), 0.03, 0.012), x, y, 0.12, turn);
      put(goldM, hoop(0.05 * size, 0.0085 * size), x, y, 0.166, 0, [1, 1.18, 1]); put(gem[stone], ball, x, y, 0.158, 0, [0.046 * size, 0.055 * size, 0.03 * size]);
      for (let i = 0; i < 4; i++) { const q = turn + i * PI / 2, r = a * 1.52; put(gem.pearl, bead, x + Math.cos(q) * r, y + Math.sin(q) * r, 0.168, 0, 0.0135 * size); }
      for (let i = 0; i < 28; i++) { const q = i / 28 * TAU; put(goldM, bead, x + Math.cos(q) * 0.0625 * size, y + Math.sin(q) * 0.0725 * size, 0.166, 0, 0.0052 * size); }
    };
    const mid = (IN + OUT) / 2 + 0.005;
    [[-1, 1, 'garnet'], [1, 1, 'garnet'], [-1, -1, 'emerald'], [1, -1, 'emerald']].forEach(([a, b, s]) => mount(a * (X + mid), b * (Y + mid), 1, s, PI / 4));
    [[-1, 0], [1, 0], [0, -1]].forEach(([a, b]) => mount(a * (X + mid), b * (Y + mid), 0.74, 'amethyst', 0));

    // The crest, like the rim of a crown: a jewelled band carrying fleurs-de-lis joined by small arches
    const petal = new THREE.Shape(); petal.moveTo(0, 0.3); petal.bezierCurveTo(0.07, 0.42, 0.17, 0.55, 0.13, 0.7); petal.bezierCurveTo(0.1, 0.82, 0.03, 0.9, 0, 1); petal.bezierCurveTo(-0.03, 0.9, -0.1, 0.82, -0.13, 0.7); petal.bezierCurveTo(-0.17, 0.55, -0.07, 0.42, 0, 0.3);
    const curl = (k) => { const s = new THREE.Shape(); s.moveTo(k * 0.035, 0.3); s.bezierCurveTo(k * 0.08, 0.5, k * 0.18, 0.72, k * 0.34, 0.7); s.bezierCurveTo(k * 0.47, 0.68, k * 0.5, 0.52, k * 0.42, 0.43); s.bezierCurveTo(k * 0.38, 0.39, k * 0.31, 0.41, k * 0.32, 0.47); s.bezierCurveTo(k * 0.33, 0.51, k * 0.37, 0.5, k * 0.35, 0.54); s.bezierCurveTo(k * 0.27, 0.6, k * 0.17, 0.46, k * 0.13, 0.3); s.lineTo(k * 0.035, 0.3); return s; };
    const foot = new THREE.Shape(); foot.moveTo(-0.045, 0.3); foot.bezierCurveTo(-0.06, 0.15, -0.13, 0.06, -0.2, 0); foot.lineTo(0.2, 0); foot.bezierCurveTo(0.13, 0.06, 0.06, 0.15, 0.045, 0.3); foot.lineTo(-0.045, 0.3);
    const petalG = puffy(petal, 0.02, 0.05), curls = [puffy(curl(1), 0.02, 0.035), puffy(curl(-1), 0.02, 0.035)], footG = puffy(foot, 0.02, 0.03), tie = new THREE.CylinderGeometry(0.045, 0.045, 0.34, 12).rotateZ(PI / 2);
    const base = Y + OUT, half = X + OUT - 0.17, top = base + 0.075;
    const lily = (x, s, stone) => {
      const z = 0.07; put(goldM, petalG, x, top, z + 0.012, 0, s); curls.forEach((g) => put(goldM, g, x, top, z, 0, s)); put(goldM, footG, x, top, z, 0, s); put(goldM, tie, x, top + 0.31 * s, z + 0.012 * s, 0, [s, s, s * 1.3]);
      put(goldM, hoop(0.06 * s, 0.014 * s), x, top + 0.66 * s, z + 0.012 + 0.072 * s, 0, [1, 1.3, 1]); put(gem[stone], ball, x, top + 0.66 * s, z + 0.012 + 0.064 * s, 0, [0.055 * s, 0.075 * s, 0.035 * s]);
    };
    const band = new THREE.Shape(); band.moveTo(-half, 0); band.lineTo(half, 0); band.lineTo(half, 0.062); band.lineTo(-half, 0.062); band.lineTo(-half, 0);
    put(goldM, puffy(band, 0.08, 0.008), 0, base, 0.02); [0.004, 0.066].forEach((y) => put(goldM, new THREE.CylinderGeometry(0.0085, 0.0085, half * 2 + 0.03, 10).rotateZ(PI / 2), 0, base + y, 0.108));
    const n = Math.round(half * 2 / 0.085); for (let i = 0; i <= n; i++) { const x = -half + 0.03 + i / n * (half * 2 - 0.06), big = i % 2 === 0; put(big ? gem[i % 4 ? 'emerald' : 'garnet'] : gem.pearl, bead, x, base + 0.035, 0.106, 0, big ? [0.018, 0.014, 0.01] : [0.009, 0.009, 0.009]); if (big) put(goldM, hoop(0.017, 0.0035), x, base + 0.035, 0.109, 0, [1.12, 0.92, 1]); }
    const gap = half * 0.455, at = [-2, -1, 0, 1, 2].map((i) => i * gap), size = [0.27, 0.33, 0.44, 0.33, 0.27]; at.forEach((x, i) => lily(x, size[i], i === 2 ? 'garnet' : 'emerald'));
    for (let i = 0; i < 4; i++) {
      const x = (at[i] + at[i + 1]) / 2, r = gap * 0.2; put(goldM, new THREE.TorusGeometry(r, 0.0085, 8, 24, PI), x, top, 0.082); put(goldM, new THREE.TorusGeometry(r * 0.55, 0.006, 8, 20, PI), x, top, 0.082);
      put(goldM, new THREE.CylinderGeometry(0.006, 0.01, 0.05, 8), x, top + r + 0.025, 0.082); [[0, 0.075], [-0.02, 0.055], [0.02, 0.055]].forEach(([a, b]) => put(goldM, bead, x + a, top + r + b, 0.082, 0, 0.0155));
    }

    piles.forEach((list, m) => {
      const total = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
      [['position', 3], ['normal', 3], ['color', 3]].forEach(([k, z]) => { const all = new Float32Array(total * z); let i = 0; list.forEach((g) => { all.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); out.setAttribute(k, new THREE.BufferAttribute(all, z)); }); show(out, m);
    });
    return { fw: OUT, plate: -Y - OUT - 0.2, rise: OUT * 2 + 0.55 };
  };
})();
