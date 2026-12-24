/* =====================================================================
   The Judgement Room, for rotunda.html: a candlelit apse hung with
   crimson silk between green marble columns, under a darkening sky.
   The two framed versions of Final Judgement turn on old granite.
   ===================================================================== */
KFG.makeJudgementRoom = function (scene, renderer, o) {
  const K = KFG.makeKit(scene, renderer), { T, V3, V2, TAU, add, batch, gilt, stoneTrim, breccia, slab, wood, linen, brass, heaven, painted, lat, soft } = K;
  const { mat, maps, curve, rectangle } = T;
  const RW = 6.5, CX = -0.4, S = 0.8, START = Math.PI / 2 - 0.35, LEN = Math.PI + 0.7, E = 4.31, DADO = 1.02, COLS = 7;
  const angle = (i) => START + 0.2 + (LEN - 0.4) * i / (COLS - 1);
  const room = new THREE.Group(); room.position.x = CX; scene.add(room);
  const drum = (r, h, y, m) => add(new THREE.CylinderGeometry(r, r, h, 128, 1, true, START, LEN), m, 0, y + h / 2, 0, room);
  const lathe = (P, m, y) => add(new THREE.LatheGeometry(P.map(([d, h]) => new V2(RW - d, h)), 128, START, LEN), m, 0, y, 0, room);
  const ring = (d, r, y) => { const q = add(new THREE.TorusGeometry(RW - d, r, 8, 140, LEN), gilt, 0, y, 0, room); q.rotation.set(Math.PI / 2, 0, Math.PI / 2 - START - LEN); };

  /* ---------- Silk, oak and stone ---------- */
  const silk = T.wallSurface('apse', { wall: [86, 19, 20] });
  drum(RW, E - DADO, DADO, mat(Object.assign(maps(silk, 27, (E - DADO) / 1.38), { roughness: 1, side: THREE.BackSide, envMapIntensity: 0.8 })));
  const oak = wood(false); oak.color.setScalar(0.62); oak.side = THREE.DoubleSide; ['map', 'normalMap', 'roughnessMap'].forEach((k) => oak[k].repeat.set(14, 1));
  drum(RW - 0.05, DADO, 0, oak);
  lathe([[0.05, 0], [0.17, 0], [0.17, 0.17], ...curve([[0.17, 0.18], [0.14, 0.22], [0.09, 0.25], [0.07, 0.28]], 7), [0.05, 0.28]], oak, 0);
  lathe([[0.05, -0.1], [0.08, -0.09], ...curve([[0.08, -0.08], [0.11, -0.05], [0.16, -0.02], [0.17, 0.02]], 7), [0.17, 0.05], [0, 0.07]], oak, DADO); ring(0.09, 0.011, DADO - 0.115);
  lathe([[0, 0], [0.12, 0], [0.12, 0.1], [0.15, 0.1], [0.15, 0.2], [0.18, 0.2], [0.18, 0.3], [0.1, 0.32], [0.1, 0.44], [0.16, 0.45], [0.16, 0.54], ...curve([[0.34, 0.54], [0.4, 0.57], [0.45, 0.62], [0.48, 0.68]], 7), [0.5, 0.72], [0, 0.74]], stoneTrim, E); ring(0.185, 0.016, E + 0.3); ring(0.48, 0.024, E + 0.7);
  {
    const b = batch(room, false), n = 96;
    for (let i = 0; i < n; i++) { const a = START + (i + 0.5) / n * LEN; b.put(stoneTrim, new THREE.BoxGeometry(0.12, 0.08, 0.12), Math.sin(a) * (RW - 0.21), E + 0.495, Math.cos(a) * (RW - 0.21), a); }
    // Raised oak panels below, and a gilded border framing each length of silk
    const pan = rectangle([[0, 0.002], [0.012, 0.014], [0.028, 0.03], [0.044, 0.03], [0.056, 0.014], [0.066, 0]], 0.72, 0.4), silkG = rectangle([[0, 0.004], [0.012, 0.022], [0.03, 0.03], [0.048, 0.02], [0.056, 0.004]], 2.36, 2.72);
    for (let i = 0; i < COLS - 1; i++) {
      const a = (angle(i) + angle(i + 1)) / 2;
      for (let j = -1; j <= 1; j++) { const q = a + j * 0.148, r = RW - 0.09; b.put(oak, pan, Math.sin(q) * r, 0.6, Math.cos(q) * r, q + Math.PI); }
    }
    b.done();
    for (let i = 0; i < COLS - 1; i++) { const a = (angle(i) + angle(i + 1)) / 2; const q = add(silkG, gilt, Math.sin(a) * (RW - 0.13), DADO + 1.66, Math.cos(a) * (RW - 0.13), room); q.rotation.y = a + Math.PI; }
  }

  /* ---------- Green marble columns and candlelight ---------- */
  const verde = slab(breccia('verde', [26, 46, 38], [112, 128, 108]), 1, 1.8);
  for (let i = 0; i < COLS; i++) {
    const a = angle(i), c = new THREE.Group(); c.position.set(Math.sin(a) * (RW - 0.3), 0, Math.cos(a) * (RW - 0.3)); c.rotation.y = a + Math.PI; c.scale.setScalar(S); room.add(c);
    K.column(c, verde, i * 1.7); const en = add(new THREE.BoxGeometry(0.88, 0.34, 0.5), stoneTrim, 0, E / S + 0.19, 0.06, c); void en;
    K.sconce(c, 3.35, 0, i);
  }
  K.torchere(-4.0, -3.1, 1); K.torchere(3.55, -3.1, 4);

  /* ---------- A storm-lit half dome ---------- */
  const sky = heaven(1024, 400, 31.7, 120, 0.8, false), st = T.tex(sky, 1, 1); st.wrapS = st.wrapT = THREE.ClampToEdgeWrapping;
  const dome = add(new THREE.SphereGeometry(RW, 96, 32, START + Math.PI / 2, LEN, 0.02, Math.PI / 2 - 0.02), painted(st, 0.2, { side: THREE.BackSide, color: 0xa08c86 }), 0, E + 0.72, 0, room); dome.receiveShadow = false;

  /* ---------- Floor and turning granite ---------- */
  const fs = T.marbleSurface('judgement', { cab: [92, 24, 22] });
  const floor = add(new THREE.CircleGeometry(14, 96), mat(Object.assign(maps(fs, 28 / 2.0, 28 / 2.0), { color: 0x6c6056, roughness: 1.15, normalScale: new V2(0.5, 0.5), envMapIntensity: 0.9 })), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  const shade = (() => { const q = soft(15, [[0, 0], [0.6, 0.05], [0.8, 0.3], [0.88, 0.75], [1, 0.75]], CX, 0.004, 0); return q; })(); void shade;
  const plinth = (x, r) => {
    const g = new THREE.Group(); g.position.x = x; scene.add(g); const top = o.granite(); top.roughness = 0.5; top.envMapIntensity = 0.5; top.color.setRGB(0.8, 0.75, 0.69);
    const t = add(new THREE.CircleGeometry(r - 0.05, 96), top, 0, 0.13, 0, g); t.rotation.x = -Math.PI / 2;
    const side = top.clone(); side.map = top.map.clone(); side.map.needsUpdate = true; side.map.repeat.set(7, 0.2);
    add(lat([[r + 0.07, 0], [r + 0.07, 0.035], ...curve([[r + 0.065, 0.04], [r + 0.045, 0.06], [r + 0.01, 0.075]], 5), [r, 0.08], ...curve([[r, 0.085], [r, 0.118], [r - 0.05, 0.13]], 6)], 120), side, 0, 0, 0, g).castShadow = true;
    [[r - 0.13, r - 0.1]].forEach(([a, b]) => { const q = add(new THREE.RingGeometry(a, b, 128), brass, 0, 0.1325, 0, g); q.rotation.x = -Math.PI / 2; });
    soft((r + 0.55) * 2, [[0, 0.85], [(r + 0.02) / (r + 0.55), 0.7], [(r + 0.2) / (r + 0.55), 0.25], [1, 0]], x, 0.007, 0);
    return g;
  };

  /* ---------- Frames on low walnut cradles ---------- */
  const dark = wood(false), raise = 0.34;
  function hang(group, W, H, i, art, title) {
    const fw = 0.23 * K.FR[i].k, cy = raise + fw + H / 2, edge = mat({ color: 0x2a1d10, roughness: 0.9 });
    const box = add(new THREE.BoxGeometry(W, H, 0.03), [edge, edge, edge, edge, new THREE.MeshStandardMaterial({ map: art, roughness: 0.6, envMapIntensity: 0.35 }), linen], 0, cy, 0.008, group); box.castShadow = true;
    K.frame(group, W, H, cy, i);
    const b = batch(group, true), half = Math.min(W * 0.36, 0.78);
    b.put(dark, new THREE.BoxGeometry(half * 2 + 0.36, 0.055, 0.2), 0, raise - 0.03, 0.03); b.put(dark, new THREE.BoxGeometry(half * 2 + 0.36, 0.035, 0.02), 0, raise + 0.012, 0.125);
    b.put(dark, new THREE.BoxGeometry(half * 2, 0.05, 0.05), 0, 0.1, 0.02);
    [-1, 1].forEach((s) => {
      b.put(dark, lat([[0.03, 0.05], [0.042, 0.07], [0.026, 0.1], ...curve([[0.026, 0.11], [0.044, 0.18], [0.028, 0.25]], 8), [0.042, 0.27], [0.042, 0.3]], 24), s * half, 0, 0.02);
      const foot = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.1, -0.34], [0, 0.03, -0.3], [0, 0.05, -0.16], [0, 0.085, 0], [0, 0.05, 0.2], [0, 0.03, 0.34], [0, 0.1, 0.38]].map((p) => new V3(...p))), 36, 0.024, 8); b.put(dark, foot, s * half, 0, 0);
      b.put(dark, new THREE.BoxGeometry(0.05, 0.5, 0.035), s * half, raise + 0.2, -0.062);
      b.put(brass, new THREE.SphereGeometry(0.014, 12, 8), s * (half + 0.12), raise - 0.03, 0.132);
    });
    b.done();
    const plate = add(new THREE.PlaneGeometry(0.62, 0.115), title, 0, 0.2, 0.075, group); add(new THREE.BoxGeometry(0.645, 0.14, 0.02), brass, 0, 0.2, 0.063, group); void plate;
    return box;
  }

  /* ---------- Light ---------- */
  scene.add(new THREE.HemisphereLight(0xffe9cf, 0x2a1610, 0.2));
  const spot = new THREE.SpotLight(0xffe6c4, 2.75, 22, Math.PI / 5.4, 0.8, 1.15); spot.position.set(0.6, 6.3, 5.4); spot.target.position.set(-0.3, 1.2, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5; scene.add(spot, spot.target);
  const key = new THREE.DirectionalLight(0xfff2e0, 0.28); key.position.set(0, 1.5, 6); scene.add(key);
  [[-3.9, 2.9, -2.9], [CX, 3.1, -4.9], [3.4, 2.9, -2.9]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffa65c, 0.72, 7.5, 1.5); l.position.set(x, y, z); scene.add(l); });
  scene.background = new THREE.Color(0x0c0705);
  scene.onBeforeRender = K.flicker;
  K.capture(0, 1.8, 1.6);
  return { plinth, hang };
};
