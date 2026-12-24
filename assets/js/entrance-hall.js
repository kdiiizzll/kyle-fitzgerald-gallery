/* =====================================================================
   The Entrance Hall's own dressing: red marble columns with gilded
   capitals, painted skies in arched bays, a crimson hanging behind the
   great painting, walnut doors, and "The Word": an open Bible carved in
   marble, with John 1:14 (King James Version) cut into it.
   Called by halls-room.js while it builds the room.
   ===================================================================== */
window.KFG = window.KFG || {};
KFG.dressEntrance = function (o) {
  const { scene, renderer, info, W, L, yC, zB, silk } = o;
  const K = KFG.makeKit(scene, renderer), { T, V3, V2, add, gilt, stoneTrim, lat, column, sconce, archPath } = K;
  const { mat, canvas, tex, maps, curve, straight, rectangle, noise, fbm, smooth, surface } = T;
  const aged = o.aged;
  Object.assign(stoneTrim, maps(aged, 0.7, 0.7), { roughness: 1 }); stoneTrim.color.setHex(0xe6ddd0).convertSRGBToLinear();
  gilt.color.setHex(0xa98348).convertSRGBToLinear(); gilt.roughness = 0.5; gilt.envMapIntensity = 1;   // old gold, long past its shine
  const shaftM = K.slab(K.breccia('hallRosso', [82, 44, 36], [146, 116, 98]), 1, 1.8, { envMapIntensity: 0.9 });
  const box = (w, h, d, m, x, y, z, p) => { const q = add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p); q.castShadow = true; return q; };

  /* ---------- Columns along both walls, carrying a frieze ---------- */
  const CZ = [3.0, -1.0, -5.0, -9.0, -13.0], top = 5.36;
  [-1, 1].forEach((s) => {
    CZ.forEach((z, i) => {
      const c = new THREE.Group(); c.position.set(s * (W / 2 - 0.34), 0, z); c.rotation.y = -s * Math.PI / 2; scene.add(c);
      column(c, shaftM, i * 1.7 + s); c.traverse((q) => { if (q.isMesh) q.castShadow = true; });
      sconce(c, 3.05, 0, i * 2 + s);
    });
    const len = L + 5, zm = 5 - len / 2, ry = -s * Math.PI / 2, x = s * W / 2, fh = yC - 0.32 - top;
    const f = add(new THREE.BoxGeometry(len, fh, 0.78), stoneTrim, x - s * 0.39, top + fh / 2, zm); f.rotation.y = ry; f.castShadow = true;
    const P = [[0, 0], [0.03, 0.01], [0.03, 0.1], [0.055, 0.11], [0.055, 0.2], ...curve([[0.06, 0.205], [0.09, 0.225], [0.095, 0.25]], 5), [0, 0.255]];
    const a = add(straight(P, len), stoneTrim, x - s * 0.78, top, zm); a.rotation.y = ry;
    const g = add(new THREE.BoxGeometry(len, 0.02, 0.02), gilt, x - s * 0.845, top + 0.105, zm); g.rotation.y = ry;
  });

  /* ---------- Arched bays of painted sky between the columns ---------- */
  const skies = [0, 1].map((k) => { const t = tex(K.heaven(360, 520, 4.3 + k * 9.1, 190, 0.85)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return K.painted(t, 0.2, { color: 0x8a8078 }); });
  const BW = 1.9, BH = 2.2, ring = (w, h, t, d, b) => { const s = archPath(THREE.Shape, w + t * 2, h); s.holes.push(archPath(THREE.Path, w, h)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 3, curveSegments: 40 }); };
  const bayG = new THREE.ShapeGeometry(archPath(THREE.Shape, BW, BH), 36), uv = bayG.attributes.uv, bp = bayG.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, bp.getX(i) / BW + 0.5, bp.getY(i) / (BH + BW / 2));
  const r1 = ring(BW, BH, 0.17, 0.12, 0.025), r2 = ring(BW - 0.02, BH, 0.03, 0.05, 0.012);
  [-1, 1].forEach((s) => CZ.slice(0, -1).forEach((z, i) => {
    const b = new THREE.Group(); b.position.set(s * (W / 2 - 0.012), 1.42, z - 2); b.rotation.y = -s * Math.PI / 2; scene.add(b);
    const p = add(bayG, skies[(i + (s > 0 ? 1 : 0)) % 2], 0, 0, 0, b); p.receiveShadow = false; if (i % 4 > 1) p.scale.x = -1, p.material.side = THREE.DoubleSide;
    add(r1, stoneTrim, 0, 0, 0, b); add(r2, gilt, 0, 0, 0.02, b); box(BW + 0.6, 0.1, 0.2, stoneTrim, 0, -0.05, 0.08, b);
  }));

  /* ---------- Crimson hanging behind the painting ---------- */
  const HW = 7.3, HH = 4.42, hy = 3.86;
  add(new THREE.PlaneGeometry(HW, HH), mat(Object.assign(maps(silk, HW / 0.92, HH / 1.38), { color: 0xb8a4a0, roughness: 1, envMapIntensity: 0.7 })), 0, hy, -L + 0.008);
  add(rectangle([[0, 0.004], [0.012, 0.03], [0.04, 0.045], [0.07, 0.03], [0.08, 0.004]], HW, HH), gilt, 0, hy, -L + 0.006);

  /* ---------- Walnut doors in the arches ---------- */
  o.doors.forEach((d) => K.door(d, L));

  /* ---------- The Word: an open Bible in marble ---------- */
  const word = new THREE.Group(); word.position.set(0, 0, zB); word.scale.setScalar(0.88); scene.add(word);
  const BWd = 2.1, BD = 1.3, size = KFG.isPhone() || renderer.capabilities.maxTextureSize < 4096 ? '-small' : '';   // the spread, in metres
  // The stone was drawn and carved once, by tools/marble-bible.js, and kept as pictures so nobody waits for it
  const carvedMaps = (name, end) => {
    const t = (part, srgb) => { const q = T.keep(new THREE.Texture()), url = 'images/marble/' + name + part + end + '.webp'; if (srgb) q.encoding = THREE.sRGBEncoding; q.anisotropy = renderer.capabilities.getMaxAnisotropy(); o.manager.itemStart(url); KFG.fetchPicture(url).then((img) => { q.image = img; q.needsUpdate = true; }).catch(() => {}).then(() => o.manager.itemEnd(url)); return q; };
    const shine = t('-shine'); return { map: t('', true), normalMap: t('-relief'), roughnessMap: shine, metalnessMap: shine, metalness: 1, roughness: 1 };
  };
  // The swell of the open pages: a deep gutter, a full crest, then easing down to the edge
  const swell = (x) => { const u = Math.min(1, Math.abs(x) / (BWd / 2)); return 0.05 + 0.155 * smooth(0, 0.2, u) - 0.085 * smooth(0.2, 1, u) + 0.02 * Math.sin(u * Math.PI); };
  const lift = (x, v) => swell(x) + 0.008 * Math.sin(x * 5 + 1) * (v * v) + (x > 0 ? 0.03 * Math.pow(Math.max(0, x / (BWd / 2) - 0.72) / 0.28, 2) * smooth(0.35, 1, v) : 0);  // one corner has lifted a little
  const book = new THREE.Group(), tilt = 0.57; book.position.set(0, 1.12, 0.02); book.rotation.x = tilt; word.add(book);
  const pg = new THREE.PlaneGeometry(BWd, BD, 200, 32); pg.rotateX(-Math.PI / 2); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i), p.getZ(i) / BD + 0.5)); pg.computeVertexNormals(); }
  const page = add(pg, mat(Object.assign(carvedMaps('word', size), { envMapIntensity: 0.75 })), 0, 0, 0, book); page.castShadow = true;
  // The leaves at the edges: a few loose ones standing proud, then the rest of the block fanning out to the boards
  const leaves = surface('bibleLeaves', 1024, 256, 1.5, (x, y, c) => {
    const e = smooth(0.86, 1, x / 1024), at = (f) => f(x) * (1 - e) + f(x - 1024) * e, w = at((q) => noise(q / 150 + 3, y / 26)) * 7 + at((q) => noise(q / 34, y / 7)) * 1.6, s = (y + w) / 6.4, f = s - Math.floor(s), id = noise(Math.floor(s) * 7.3, 3), line = smooth(0.3, 0, Math.min(f, 1 - f)), age = at((q) => fbm(q / 70 + 8, y / 60, 4));
    const k = (0.72 + id * 0.26) * (1 - line * 0.5) * (1 - smooth(0.42, 0.72, age) * 0.35) * (0.96 + noise(x / 1.9, y / 1.9) * 0.08); c[0] = 178 * k; c[1] = 163 * k; c[2] = 138 * k; c[3] = id * 1.1 - line * 2.2 + noise(x / 2.4, y / 2.4) * 0.3; c[4] = 0.72; });
  const leafM = mat(Object.assign(maps(leaves, 1, 1), { roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.7 }));
  const FAN = 0.034, STEP = [[0, 0], [0.0035, -0.0012], [0.006, -0.005], [0.006, -0.011], [0.002, -0.0125], [0.002, -0.014], [0.0095, -0.0155], [0.0115, -0.019], [0.0115, -0.025], [0.006, -0.027], [0.006, -0.029], [0.015, -0.031]];   // [out, down] from the top leaf
  const skirt = (pts, len) => {                                   // pts: [x, y, z, outward x, outward z]
    const pos = [], uvs = [], ix = [], rows = STEP.length + 1;
    pts.forEach(([x, y, z, ox, oz], i) => { const u = i / (pts.length - 1) * len; for (let r = 0; r < rows; r++) { const [o, dn] = r < rows - 1 ? STEP[r] : [FAN, -y]; pos.push(x + ox * o, Math.max(0, y + dn), z + oz * o); uvs.push(u, 1 + dn / 0.17); if (i && r) { const a = i * rows + r; ix.push(a - rows - 1, a - rows, a - 1, a - 1, a - rows, a); } } });
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); const q = add(g, leafM, 0, 0, 0, book); q.castShadow = true;
  };
  [1, 0].forEach((v) => { const p = []; for (let i = 0; i <= 200; i++) { const x = -BWd / 2 + BWd * i / 200; p.push([x, lift(x, v), (v - 0.5) * BD, i === 0 ? -1 : i === 200 ? 1 : 0, v ? 1 : -1]); } skirt(p, 2.2); });
  [-1, 1].forEach((s) => { const p = []; for (let i = 0; i <= 32; i++) { const v = i / 32; p.push([s * BWd / 2, lift(s * BWd / 2, v), (v - 0.5) * BD, s, i === 0 ? -1 : i === 32 ? 1 : 0]); } skirt(p, 1.4); });
  // Its boards, a little larger than the leaves, with gilded corners
  const board = new THREE.Shape(), bx = BWd / 2 + 0.075, bz = BD / 2 + 0.075; board.moveTo(-bx, -bz); board.lineTo(bx, -bz); board.lineTo(bx, bz); board.lineTo(-bx, bz); board.lineTo(-bx, -bz);
  const bg = new THREE.ExtrudeGeometry(board, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 5 }); bg.rotateX(-Math.PI / 2);
  add(bg, shaftM, 0, -0.055, 0, book).castShadow = true;

  const slabM = mat(Object.assign(carvedMaps('slab', ''), { color: 0xc8b9a2, envMapIntensity: 0.7 }));
  // Pedestal: stone mouldings, a red marble die, and a carved rest under the book
  const square = (P, sx, sz) => { const g = new THREE.LatheGeometry(P.map((p) => new V2(p[0] * Math.SQRT2, p[1])), 4).rotateY(Math.PI / 4).toNonIndexed(); g.scale(sx, 1, sz); g.computeVertexNormals(); return g; };
  const put = (g, m, x, y, z) => { const q = add(g, m, x || 0, y || 0, z || 0, word); q.castShadow = true; return q; };
  { const g = lat([[0, 0.14], [1.4, 0.14], ...curve([[1.4, 0.14], [1.43, 0.125], [1.43, 0.1]], 4), [1.4, 0.09], [1.4, 0.085], [1.46, 0.07], [1.46, 0]].reverse(), 72), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 3.4 + 0.5, (p.getZ(i) + p.getY(i) * 2) / 3.4 * 1.615 * 0.62 + 0.5); put(g, slabM); }   // laid flat, so the stone shows no seam
  put(square([[0.5, 0], [0.5, 0.13], ...curve([[0.49, 0.14], [0.45, 0.17], [0.43, 0.22]], 6), [0.42, 0.23]].concat([[0.41, 0.23]]), 1.35, 1), stoneTrim, 0, 0.14);
  put(new THREE.BoxGeometry(1.06, 0.3, 0.78), shaftM, 0, 0.5);
  put(square([[0.4, 0], [0.42, 0.005], ...curve([[0.42, 0.01], [0.45, 0.05], [0.5, 0.08]], 6), [0.52, 0.085], [0.52, 0.135], [0, 0.136]], 1.35, 1), stoneTrim, 0, 0.64);
  [0.375, 0.635].forEach((y) => put(new THREE.BoxGeometry(1.1, 0.018, 0.82), gilt, 0, y));
  put(rectangle([[0, 0.002], [0.008, 0.014], [0.022, 0.014], [0.028, 0.002]], 0.82, 0.13), gilt, 0, 0.505, 0.39);
  { const h = Math.tan(tilt), s = new THREE.Shape(), f = 0.44, y0 = 0.77, at = (z) => 1.065 - z * h; s.moveTo(-f, y0); s.lineTo(f, y0); s.lineTo(f, Math.max(y0 + 0.01, at(f))); s.lineTo(-f, at(-f)); s.bezierCurveTo(-f + 0.12, at(-f) - 0.12, -f - 0.04, y0 + 0.16, -f, y0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.16, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -0.58); g.rotateY(-Math.PI / 2); put(g, stoneTrim); }
  info.underfoot.push(K.soft(4.2, [[0, 0.85], [0.66, 0.7], [1, 0]], 0, 0.007, zB));
  word.traverse((q) => { if (q.isMesh) q.userData.stop = 'word'; });
  info.word = word; 

  /* ---------- Candlelight ---------- */
  [[-4.6, -3], [4.6, -3], [-4.6, -10.5], [4.6, -10.5]].forEach(([x, z]) => { const p = new THREE.PointLight(0xffb978, 0.42, 9, 1.4); p.position.set(x, 3.6, z); scene.add(p); });
  const s = new THREE.SpotLight(0xffe0ba, 2.1, 14, 0.4, 0.85, 1); s.position.set(-4, 4.7, zB - 0.5); s.target.position.set(0, 1.0, zB);
  s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 2; s.shadow.camera.far = 10; s.shadow.bias = -0.0005; s.shadow.normalBias = 0.015; s.shadow.radius = 4; scene.add(s, s.target); s.userData.base = s.intensity; info.spots.push(s);
};
