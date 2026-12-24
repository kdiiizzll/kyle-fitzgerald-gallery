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
  const oak = K.wood(true); oak.color.setRGB(0.62, 0.55, 0.5); const bead = [[0, 0.002], [0.007, 0.016], [0.02, 0.022], [0.032, 0.016], [0.038, 0.002]];
  o.doors.forEach((d) => {
    const g = new THREE.Group(); g.position.set(d.x, 0, -L - 0.3); scene.add(g); const sp = d.h - d.w / 2;
    const leafS = add(new THREE.ShapeGeometry(archPath(THREE.Shape, d.w, sp), 36), oak, 0, 0, 0, g), u = leafS.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / d.w, u.getY(i) / 1.6);
    box(0.05, d.h, 0.05, gilt, 0, d.h / 2, 0.01, g).castShadow = false; box(d.w, 0.09, 0.07, stoneTrim, 0, sp, 0.03, g);
    [-1, 1].forEach((k) => {
      [[0.5, 0.62], [1.62, 1.28]].forEach(([y, h]) => { add(rectangle(bead, d.w / 2 - 0.3, h), gilt, k * d.w / 4, y, 0.004, g); add(rectangle(bead.map((p) => [p[0] * 0.5, p[1] * 0.6]), d.w / 2 - 0.46, h - 0.16), gilt, k * d.w / 4, y, 0.004, g); });
      add(new THREE.SphereGeometry(0.036, 16, 10), gilt, k * 0.1, 1.05, 0.05, g); add(new THREE.TorusGeometry(0.058, 0.01, 8, 28), gilt, k * 0.1, 0.99, 0.07, g);
    });
  });

  /* ---------- The Word: an open Bible in marble ---------- */
  const word = new THREE.Group(); word.position.set(0, 0, zB); word.scale.setScalar(0.88); scene.add(word);
  const pale = surface('bibleMarble', 1024, 640, 0.5, (x, y, c) => {
    const px = x / 150 + 5, py = y / 150 + 2, w = fbm(px, py, 3), n = fbm(px + w * 2.2, py + w * 1.8, 5), v = Math.pow(1 - Math.min(1, Math.abs(n - 0.47) * 15), 3), pit = noise(x / 2.2, y / 2.2), age = fbm(x / 60 + 30, y / 60, 3);
    const k = 0.94 + (n - 0.45) * 0.22 - (age > 0.5 ? (age - 0.5) * 0.65 : 0) + (pit - 0.5) * 0.03; c[0] = 196 * k - v * 46; c[1] = 184 * k - v * 46; c[2] = 164 * k - v * 44; c[3] = n * 0.5 + pit * 0.25; c[4] = 0.5 + (pit - 0.5) * 0.1;
  });
  const paleM = (rx, ry, extra) => mat(Object.assign(maps(pale, rx, ry), { roughness: 1, envMapIntensity: 0.8, side: THREE.DoubleSide }, extra));
  const BWd = 2.1, BD = 1.3, TW = 2048, TH = 1268;                 // the spread, in metres and in drawing dots
  const [cc, cg] = canvas(TW, TH), [nc, ng] = canvas(TW, TH), ct = tex(cc), nt = tex(nc, 1, 1, false);
  function carve() {
    const [mc, m] = canvas(TW, TH); m.fillStyle = '#fff'; m.strokeStyle = '#fff'; m.textAlign = 'center'; m.textBaseline = 'alphabetic';
    const line = (s, x, y, size, style) => { m.font = (style || '600') + ' ' + size + 'px "Cormorant Garamond", Georgia, serif'; m.fillText(s, x, y); };
    const LX = 520, RX = 1528, rule = (x, y) => { m.fillRect(x - 170, y, 130, 4); m.fillRect(x + 40, y, 130, 4); m.save(); m.translate(x, y + 2); m.rotate(Math.PI / 4); m.fillRect(-11, -11, 22, 22); m.restore(); };
    m.lineWidth = 4; [LX, RX].forEach((x) => m.strokeRect(x - 408, 92, 816, TH - 184));
    line('S. JOHN', LX, 214, 74); rule(LX, 256);
    line('And the Word', LX, 432, 120); line('was made flesh,', LX, 570, 114); line('and dwelt', LX, 770, 106); line('among us,', LX, 886, 106); rule(LX, 1010);
    line('CHAPTER I', RX, 214, 74); rule(RX, 256);
    ['(and we beheld his glory,', 'the glory as of the', 'only begotten', 'of the Father,)'].forEach((s, i) => line(s, RX, 392 + i * 98, 78));
    line('full of grace', RX, 836, 118); line('and truth.', RX, 956, 118); line('JOHN 1:14', RX, 1086, 60);
    cg.globalCompositeOperation = 'source-over'; cg.drawImage(pale.color, 0, 0, TW, TH);
    // Old gilding left in the cuts: dark edge above, light caught below
    const tint = (col, dx, dy) => { const [a, b] = canvas(TW, TH); b.drawImage(mc, dx, dy); b.globalCompositeOperation = 'source-in'; b.fillStyle = col; b.fillRect(0, 0, TW, TH); cg.drawImage(a, 0, 0); };
    tint('rgba(255,248,230,0.75)', 2, 3); tint('rgba(50,28,12,0.9)', -1, -2);
    const gold = cg.createLinearGradient(0, 0, TW, TH); gold.addColorStop(0, '#5e3c12'); gold.addColorStop(0.5, '#74501d'); gold.addColorStop(1, '#573610'); tint(gold, 0, 0);
    const shade = cg.createLinearGradient(TW / 2 - 190, 0, TW / 2 + 190, 0); shade.addColorStop(0, 'rgba(40,24,12,0)'); shade.addColorStop(0.5, 'rgba(40,24,12,0.72)'); shade.addColorStop(1, 'rgba(40,24,12,0)'); cg.fillStyle = shade; cg.fillRect(TW / 2 - 190, 0, 380, TH);
    // The cuts themselves, as relief
    const [bc, b] = canvas(TW, TH); b.fillStyle = '#000'; b.fillRect(0, 0, TW, TH); b.filter = 'blur(2px)'; b.drawImage(mc, 0, 0);
    const d = b.getImageData(0, 0, TW, TH).data, im = ng.createImageData(TW, TH);
    for (let y = 0, i = 0; y < TH; y++) for (let x = 0; x < TW; x++, i += 4) {
      const l = d[i - (x ? 4 : 0)], r = d[i + (x < TW - 1 ? 4 : 0)], up = y ? d[i - TW * 4] : 0, dn = y < TH - 1 ? d[i + TW * 4] : 0, nx = (r - l) / 90, ny = (up - dn) / 90, k = 127.5 / Math.sqrt(nx * nx + ny * ny + 1);
      im.data[i] = nx * k + 127.5; im.data[i + 1] = ny * k + 127.5; im.data[i + 2] = k + 127.5; im.data[i + 3] = 255;
    }
    ng.putImageData(im, 0, 0); ct.needsUpdate = nt.needsUpdate = true;
  }
  carve();
  if (document.fonts && document.fonts.load && !document.fonts.check('600 100px "Cormorant Garamond"')) document.fonts.load('600 100px "Cormorant Garamond"', 'Word').then(carve, () => {});
  // The swell of the open pages: a deep gutter, a full crest, then easing down to the edge
  const swell = (x) => { const u = Math.min(1, Math.abs(x) / (BWd / 2)); return 0.05 + 0.155 * smooth(0, 0.2, u) - 0.085 * smooth(0.2, 1, u) + 0.02 * Math.sin(u * Math.PI); };
  const lift = (x, v) => swell(x) + 0.008 * Math.sin(x * 5 + 1) * (v * v) + (x > 0 ? 0.03 * Math.pow(Math.max(0, x / (BWd / 2) - 0.72) / 0.28, 2) * smooth(0.35, 1, v) : 0);  // one corner has lifted a little
  const book = new THREE.Group(), tilt = 0.57; book.position.set(0, 1.12, 0.02); book.rotation.x = tilt; word.add(book);
  const pg = new THREE.PlaneGeometry(BWd, BD, 120, 24); pg.rotateX(-Math.PI / 2); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i), p.getZ(i) / BD + 0.5)); pg.computeVertexNormals(); }
  const page = add(pg, mat({ map: ct, normalMap: nt, roughness: 0.52, envMapIntensity: 0.8, normalScale: new V2(0.9, 0.9) }), 0, 0, 0, book); page.castShadow = true;
  // The leaves seen at the edges, cut as fine lines
  const leaves = surface('bibleLeaves', 256, 128, 2.4, (x, y, c) => { const w = noise(x / 40, y / 3) * 1.6, s = Math.sin((y + w) * 0.95) * 0.5 + 0.5, k = 0.66 + s * 0.3 + noise(x / 9, y) * 0.08; c[0] = 214 * k; c[1] = 199 * k; c[2] = 172 * k; c[3] = s; c[4] = 0.7; });
  const leafM = mat(Object.assign(maps(leaves, 1, 1), { roughness: 1, side: THREE.DoubleSide }));
  const skirt = (pts, len) => { const pos = [], uvs = [], ix = []; pts.forEach(([x, y, z], i) => { pos.push(x, 0, z, x, y, z); const u = i / (pts.length - 1) * len; uvs.push(u, 0, u, 1); if (i) { const a = i * 2; ix.push(a - 2, a, a - 1, a, a + 1, a - 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(ix); g.computeVertexNormals(); const q = add(g, leafM, 0, 0, 0, book); q.castShadow = true; };
  [1, 0].forEach((v) => { const p = []; for (let i = 0; i <= 120; i++) { const x = -BWd / 2 + BWd * i / 120; p.push([x, lift(x, v), (v - 0.5) * BD]); } skirt(p, 3); });
  [-1, 1].forEach((s) => { const p = []; for (let i = 0; i <= 24; i++) { const v = i / 24; p.push([s * BWd / 2, lift(s * BWd / 2, v), (v - 0.5) * BD]); } skirt(p, 2); });
  // Its boards, a little larger than the leaves, with gilded corners
  const board = new THREE.Shape(), bx = BWd / 2 + 0.06, bz = BD / 2 + 0.06; board.moveTo(-bx, -bz); board.lineTo(bx, -bz); board.lineTo(bx, bz); board.lineTo(-bx, bz); board.lineTo(-bx, -bz);
  const bg = new THREE.ExtrudeGeometry(board, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 }); bg.rotateX(-Math.PI / 2);
  add(bg, paleM(0.6, 0.6, { color: 0xc9b496 }), 0, -0.055, 0, book).castShadow = true;
  // A crimson marker laid down the gutter and over the edge
  { const pts = [[0.03, 0.075, -0.6], [0.045, 0.08, 0], [0.03, 0.078, 0.5], [0.035, 0.07, 0.66], [0.04, -0.06, 0.72], [0.05, -0.2, 0.64], [0.04, -0.34, 0.6]], c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), pos = [], ix = []; for (let i = 0; i <= 60; i++) { const p = c.getPoint(i / 60); pos.push(p.x - 0.022, p.y, p.z, p.x + 0.022, p.y, p.z); if (i) { const a = i * 2; ix.push(a - 2, a, a - 1, a, a + 1, a - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); add(g, mat({ color: 0x4a0d10, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, book).castShadow = true; }

  // Pedestal: stone mouldings, a red marble die, and a carved rest under the book
  const square = (P, sx, sz) => { const g = new THREE.LatheGeometry(P.map((p) => new V2(p[0] * Math.SQRT2, p[1])), 4).rotateY(Math.PI / 4).toNonIndexed(); g.scale(sx, 1, sz); g.computeVertexNormals(); return g; };
  const put = (g, m, x, y, z) => { const q = add(g, m, x || 0, y || 0, z || 0, word); q.castShadow = true; return q; };
  { const g = lat([[0, 0.14], [1.4, 0.14], ...curve([[1.4, 0.14], [1.43, 0.125], [1.43, 0.1]], 4), [1.4, 0.09], [1.4, 0.085], [1.46, 0.07], [1.46, 0]].reverse(), 72), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.6, (p.getZ(i) + p.getY(i) * 2) / 1.6); put(g, stoneTrim); }   // laid flat, so the stone shows no seam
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
  const s = new THREE.SpotLight(0xffe6c6, 1.25, 14, 0.36, 0.85, 1); s.position.set(-1.9, 6.7, zB + 0.2); s.target.position.set(0, 1.0, zB);
  s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 2; s.shadow.camera.far = 10; s.shadow.bias = -0.0005; s.shadow.normalBias = 0.015; s.shadow.radius = 4; scene.add(s, s.target); s.userData.base = s.intensity; info.spots.push(s);
};
