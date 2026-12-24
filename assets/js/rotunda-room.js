/* =====================================================================
   The Rotunda's architecture, frames and light, for rotunda.html.
   A round hall of old limestone with red marble columns, gilded
   capitals, painted heavens in the arches and dome, and candlelight.
   The angel is the artist's own, from "Joseph's First Message".
   Page behaviour (turning, buttons, viewer) stays in rotunda.html.
   ===================================================================== */
window.KFG = window.KFG || {};
KFG.makeRotunda = function (scene, renderer, o) {
  const K = KFG.makeKit(scene, renderer), { T, V3, V2, TAU, add, gilt, stoneTrim, marble, wood, linen, brass, heaven, painted, archPath, column, sconce, soft, FR, frame } = K;
  const { mat, canvas, tex, maps, curve } = T;
  const R = o.R, RW = 10.5, HW = 6, BAYS = 12, GAP = 1.0;
  // The visitor looks in from the front, so nothing is built in the slice of wall behind them.
  const nearViewer = (a) => Math.cos(a) > Math.cos(GAP);
  const lathe = (P, m, y, full) => add(new THREE.LatheGeometry(P.map((p) => new V2(p[0], p[1])), full ? 160 : 128, full ? 0 : GAP, full ? TAU : TAU - 2 * GAP), m, 0, y, 0);

  const limestone = mat(Object.assign(maps(T.wallSurface('rotunda', { stone: true, wall: [178, 148, 110] }), 28, HW / 2.4), { roughness: 1, side: THREE.BackSide, envMapIntensity: 0.6 }));

  const AW = 2.5, AH = 2.35;                                      // arch: width, and height to the springing
  const skies = [0, 1, 2, 3].map((k) => heaven(400, 576, 3.7 + k * 5.3, 210, 0.75 + (k % 2) * 0.2));
  const angelArches = [];
  function archMaterial(i) {
    const [c, g] = canvas(800, 1152); g.imageSmoothingQuality = 'high'; const flip = i % 4 < 2;
    g.save(); if (flip) { g.translate(800, 0); g.scale(-1, 1); } g.drawImage(skies[i % 4], 0, 0, 800, 1152); g.restore();
    const t = tex(c, 1 / AW, 1 / (AH + AW / 2)); t.offset.set(0.5, 0); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (i % 2 === 0) angelArches.push({ g, t, flip });
    return painted(t, 0.32);
  }

  /* ---------- Walls ---------- */
  const wall = add(new THREE.CylinderGeometry(RW, RW, HW, 160, 1, true), limestone, 0, HW / 2, 0);
  wall.receiveShadow = true;
  const dadoH = 1.2, dado = add(new THREE.CylinderGeometry(RW - 0.07, RW - 0.07, dadoH, 160, 1, true), marble(26, 0.5, { side: THREE.BackSide }), 0, dadoH / 2, 0); dado.receiveShadow = true;
  const inward = (P) => P.map(([d, y]) => [RW - d, y]);           // profile as [distance from wall, height]
  lathe(inward([[0.07, 0], [0.2, 0], [0.2, 0.2], ...curve([[0.2, 0.21], [0.17, 0.26], [0.11, 0.29], [0.09, 0.33]], 7), [0.07, 0.33]]), stoneTrim, 0);
  lathe(inward([[0.07, -0.1], [0.1, -0.09], ...curve([[0.1, -0.08], [0.13, -0.05], [0.19, -0.02], [0.2, 0.02]], 7), [0.2, 0.06], [0, 0.08]]), stoneTrim, dadoH);
  // Entablature: three stepped bands, a gilded bead, dentils and a deep cornice
  const E = 5.3;
  lathe(inward([[0, 0], [0.12, 0], [0.12, 0.1], [0.15, 0.1], [0.15, 0.2], [0.18, 0.2], [0.18, 0.3], [0.1, 0.32], [0.1, 0.46], [0.16, 0.47], [0.16, 0.57], ...curve([[0.36, 0.57], [0.42, 0.6], [0.47, 0.65], [0.5, 0.71]], 7), [0.52, 0.76], [0, 0.78]]), stoneTrim, E);
  [[0.185, 0.3, 0.02], [0.5, 0.735, 0.028]].forEach(([d, y, r]) => { const t = add(new THREE.TorusGeometry(RW - d, r, 10, 200, TAU - 2 * GAP), gilt, 0, E + y, 0); t.rotation.set(Math.PI / 2, 0, 0); t.rotation.z = Math.PI / 2 + GAP; });
  {
    const n = 230, g = new THREE.BoxGeometry(0.13, 0.09, 0.12), im = new THREE.InstancedMesh(g, stoneTrim, n), q = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) { const a = GAP + (i + 0.5) / n * (TAU - 2 * GAP); q.position.set(Math.sin(a) * (RW - 0.22), E + 0.52, Math.cos(a) * (RW - 0.22)); q.rotation.y = a; q.updateMatrix(); im.setMatrixAt(k++, q.matrix); }
    im.frustumCulled = false; scene.add(im);
  }

  const shaftM = marble(1, 1.8);
  for (let i = 0; i < BAYS; i++) {
    const a = (i + 0.5) / BAYS * TAU; if (nearViewer(a)) continue;
    const col = new THREE.Group(); col.position.set(Math.sin(a) * (RW - 0.36), 0, Math.cos(a) * (RW - 0.36)); col.rotation.y = a + Math.PI; scene.add(col);
    column(col, shaftM, i * 1.3);
    const en = add(new THREE.BoxGeometry(0.88, 0.32, 0.5), stoneTrim, 0, E + 0.17, 0.06, col); en.scale.y = 0.92;
    if (i % 2 === 0) continue;
    sconce(col, 2.75, 0, i);
  }
  // Painted arches between the columns
  const surroundG = (() => { const s = archPath(THREE.Shape, AW + 0.5, AH); s.holes.push(archPath(THREE.Path, AW, AH)); return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 40 }); })();
  const beadG = (() => { const s = archPath(THREE.Shape, AW + 0.12, AH); s.holes.push(archPath(THREE.Path, AW - 0.02, AH)); return new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4, curveSegments: 40 }); })();
  const pictureG = new THREE.ShapeGeometry(archPath(THREE.Shape, AW, AH), 40), veil = (() => { const [c, g] = canvas(256, 368); g.filter = 'blur(16px)'; g.strokeStyle = 'rgba(12,7,3,0.95)'; g.lineWidth = 34; g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 128); g.arc(128, 128, 128, Math.PI, 0); g.lineTo(256, 380); g.stroke(); const t = new THREE.CanvasTexture(c); t.repeat.set(1 / AW, 1 / (AH + AW / 2)); t.offset.set(0.5, 0); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); })();
  for (let i = 0; i < BAYS; i++) {
    const a = i / BAYS * TAU; if (nearViewer(a)) continue;
    const g = new THREE.Group(), r = RW - 0.12; g.position.set(Math.sin(a) * r, 1.36, Math.cos(a) * r); g.rotation.y = a + Math.PI; scene.add(g);
    add(surroundG, stoneTrim, 0, 0, 0, g); add(beadG, gilt, 0, 0, 0, g); add(pictureG, archMaterial(i), 0, 0, 0.015, g); add(pictureG, veil, 0, 0, 0.03, g);
    const key = add(new THREE.CylinderGeometry(0.2, 0.13, 0.5, 4, 1), stoneTrim, 0, AH + AW / 2 + 0.14, 0.12, g); key.rotation.y = Math.PI / 4; key.scale.z = 0.7;
    add(new THREE.BoxGeometry(AW + 0.7, 0.1, 0.26), stoneTrim, 0, -0.03, 0.08, g);
  }

  /* ---------- Dome ---------- */
  const domeT = tex(heaven(1280, 432, 8.3, 125, 0.3, true), 1, 1); domeT.wrapT = THREE.ClampToEdgeWrapping;
  const dome = add(new THREE.SphereGeometry(RW, 128, 40, 0, TAU, 0.11, Math.PI / 2 - 0.11), painted(domeT, 0.46, { side: THREE.BackSide }), 0, HW, 0); dome.receiveShadow = false;
  const crown = add(new THREE.CircleGeometry(1.15, 48), new THREE.MeshBasicMaterial({ color: 0xf3ead2 }), 0, HW + RW * Math.cos(0.11) - 0.02, 0); crown.rotation.x = Math.PI / 2;
  const ribP = [[-0.17, 0], [-0.17, 0.05], [-0.12, 0.05], [-0.1, 0.09], [0.1, 0.09], [0.12, 0.05], [0.17, 0.05], [0.17, 0]];
  const ribG = (() => { const g = new THREE.PlaneGeometry(1, 1, ribP.length - 1, 48).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = ribP[Math.round((p.getX(i) + 0.5) * (ribP.length - 1))], t = (0.5 - p.getY(i)) * (Math.PI / 2 - 0.12) + 0.12, r = RW - 0.02 - q[1], k = 0.35 + 0.65 * Math.sin(t); p.setXYZ(i, q[0] * k, Math.cos(t) * r, Math.sin(t) * r); } g.computeVertexNormals(); return g; })();
  for (let i = 0; i < BAYS; i++) { const a = (i + 0.5) / BAYS * TAU; if (!nearViewer(a)) add(ribG, gilt, 0, HW, 0).rotation.y = a; }

  /* ---------- The angel, lifted from the artist's own painting ---------- */
  const EDGE = [[338, 0], [346, 62], [392, 128], [418, 178], [424, 246], [336, 246], [368, 300], [404, 306], [396, 332], [432, 352], [474, 332], [470, 372], [408, 412], [406, 466], [452, 484], [452, 548], [500, 556], [500, 598], [532, 612], [534, 648], [566, 652], [582, 598], [650, 574], [694, 534], [700, 466], [782, 460], [782, 404], [748, 384], [746, 306], [790, 312], [830, 332], [826, 288], [772, 274], [770, 178], [700, 160], [744, 112], [782, 40], [790, 0]];
  const art = new Image();
  art.onload = () => {
    try {
      const X = 320, Y = 0, w = 530, h = 662, [mc, mg] = canvas(w, h), [ac, ag] = canvas(w, h);
      mg.filter = 'blur(5px)'; mg.beginPath(); EDGE.forEach(([x, y], i) => (i ? mg.lineTo(x - X, y - Y) : mg.moveTo(x - X, y - Y))); mg.closePath(); mg.fillStyle = '#fff'; mg.fill(); mg.filter = 'none';
      mg.globalCompositeOperation = 'destination-in'; const top = mg.createLinearGradient(0, 0, 0, 60); top.addColorStop(0, 'rgba(0,0,0,0)'); top.addColorStop(1, '#000'); mg.fillStyle = top; mg.fillRect(0, 0, w, h);
      ag.drawImage(art, X, Y, w, h, 0, 0, w, h); ag.globalCompositeOperation = 'destination-in'; ag.drawImage(mc, 0, 0);
      angelArches.forEach(({ g, t }, k) => {
        const s = 1.32, dw = w * s, dh = h * s, x = (800 - dw) / 2, y = 168; g.save(); if (k % 2) { g.translate(800, 0); g.scale(-1, 1); }
        const gl = g.createRadialGradient(400, 330, 20, 400, 330, 430); gl.addColorStop(0, 'rgba(255,232,180,0.75)'); gl.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gl; g.fillRect(0, 0, 800, 1152);
        g.drawImage(ac, x, y, dw, dh); g.restore(); t.needsUpdate = true;
      });
      const [dc, dg] = canvas(1024, 1024); dg.drawImage(ac, 102, 0, 820, 1024); const at = tex(dc);
      for (let i = 0; i < BAYS; i++) {
        const a = i / BAYS * TAU; if (nearViewer(a) || i % 2 === 0) continue;
        const span = 0.23, m = painted(at, 0.3, { side: THREE.BackSide, transparent: true, depthWrite: false }); if (i % 4 === 1) { m.map = m.emissiveMap = at.clone(); m.map.needsUpdate = true; m.map.repeat.x = -1; }
        // Three.js spheres start at -x, so turn the patch until its middle faces the bay.
        add(new THREE.SphereGeometry(RW - 0.06, 24, 24, -span / 2, span, Math.PI / 2 - 0.015 - span, span), m, 0, HW, 0).rotation.y = a + Math.PI / 2;
      }
    } catch (e) { /* the skies stand on their own */ }
  };
  art.src = o.angel;

  /* ---------- Floor and turning granite ---------- */
  const fs = T.marbleSurface('rotunda', { cab: [92, 40, 32] });
  const floor = add(new THREE.CircleGeometry(16, 96), mat(Object.assign(maps(fs, 32 / 2.6, 32 / 2.6), { color: 0xb79f7e, roughness: 1.25, normalScale: new V2(0.5, 0.5), envMapIntensity: 0.8 })), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  const granite = o.granite; granite.roughness = 0.5; granite.envMapIntensity = 0.5; granite.color.setRGB(0.72, 0.68, 0.63);
  const dais = new THREE.Group(); scene.add(dais);
  const topM = add(new THREE.CircleGeometry(R + 1.0, 128), granite, 0, 0.14, 0, dais); topM.rotation.x = -Math.PI / 2;
  const edge = add(new THREE.LatheGeometry([[R + 1.16, 0], [R + 1.16, 0.035], ...curve([[R + 1.15, 0.04], [R + 1.12, 0.07], [R + 1.08, 0.09]], 5), ...curve([[R + 1.07, 0.1], [R + 1.06, 0.128], [R + 1.0, 0.14]], 6)].map((p) => new V2(p[0], p[1])), 160), granite, 0, 0, 0, dais);
  edge.material = granite.clone(); edge.material.map = granite.map.clone(); edge.material.map.needsUpdate = true; edge.material.map.repeat.set(26, 0.2);
  [[0.82, 0.86], [0.9, 0.915]].forEach(([a, b]) => { const q = add(new THREE.RingGeometry(R + a, R + b, 160), brass, 0, 0.1425, 0, dais); q.rotation.x = -Math.PI / 2; });
  soft(21, [[0, 0], [(R + 1.0) / 10.5, 0.75], [(R + 1.6) / 10.5, 0.28], [0.86, 0.06], [0.93, 0.2], [1, 0.7]]);
  { // shade gathering under the cornice and above the dado
    const [c, g] = canvas(4, 256), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, 'rgba(10,6,3,0.75)'); l.addColorStop(0.22, 'rgba(10,6,3,0.2)'); l.addColorStop(0.7, 'rgba(10,6,3,0)'); l.addColorStop(1, 'rgba(10,6,3,0.4)'); g.fillStyle = l; g.fillRect(0, 0, 4, 256);
    add(new THREE.CylinderGeometry(RW - 0.02, RW - 0.02, E - dadoH, 96, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.BackSide }), 0, (E + dadoH) / 2, 0);
  }

  /* ---------- Candlelight on the walls ---------- */
  const glow = [Math.PI, 1.95, -1.95].map((a) => { const l = new THREE.PointLight(0xffb56a, 0.95, 9.5, 1.4); l.position.set(Math.sin(a) * 8.3, 3.2, Math.cos(a) * 8.3); scene.add(l); return l; });
  const day = new THREE.DirectionalLight(0xfff0d6, 0.3); day.position.set(0, 14, 0); scene.add(day);
  scene.onBeforeRender = K.flicker;

  K.capture(0, 2.6, 2);
  return { dais, frame, frameWidth: (i) => 0.23 * FR[i % FR.length].k, ledge: wood(false), leg: wood(true), brass, linen };
};
