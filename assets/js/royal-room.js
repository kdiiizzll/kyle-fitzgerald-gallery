/* =====================================================================
   The Royal Hall, for rotunda.html: a hall of mirrors after Versailles.
   Arched mirrors of old silvered glass that really reflect the room and
   the back of the showpiece, tall windows opposite, crystal chandeliers,
   oak parquet and a carved, crowned gilt stand for the old wood frame.
   ===================================================================== */
KFG.makeRoyalHall = function (scene, renderer) {
  const K = KFG.makeKit(scene, renderer), { T, V3, V2, TAU, add, batch, gilt, stoneTrim, breccia, slab, marble, heaven, painted, archPath, leaf, capital, lat, branches, halo, waxM, flameM, soft } = K;
  const { mat, canvas, surface, tex, maps, curve, straight, rectangle, noise, fbm, smooth, hash } = T;
  const HX = 30, HZ = 16, WZ = -HZ / 2, BAY = 3.4, BAYS = 9, MW = 2.2, MS = 3.0, SILL = 1.08, E = 5.3, TOP_Y = 6.08;
  const back = new THREE.Group(), front = new THREE.Group(); scene.add(back, front);   // the front wall is only ever seen in the mirrors
  back.position.z = WZ; front.position.z = -WZ; front.rotation.y = Math.PI;

  /* ---------- Stone and floor ---------- */
  const creme = surface('creme', 512, 512, 0.8, (x0, y0, c) => {
    const x = x0 * 2, y = y0 * 2;
    const e = Math.min(x, 1024 - x, y, 1024 - y), t = smooth(0.8, 1, x / 1024), f = (a) => fbm(a / 170 + fbm(a / 200, y / 200, 3) * 2.2, y / 170, 4), n = f(x) * (1 - t) + f(x - 1024) * t;
    const vein = Math.pow(1 - Math.min(1, Math.abs(n - 0.48) * 12), 3), k = (0.9 + (n - 0.45) * 0.3) * (0.8 + 0.2 * smooth(0, 3, e)), a = vein * 0.28;
    c[0] = (206 * (1 - a) + 128 * a) * k; c[1] = (190 * (1 - a) + 102 * a) * k; c[2] = (162 * (1 - a) + 74 * a) * k; c[3] = smooth(0, 3, e); c[4] = 0.42 + n * 0.12;
  });
  // Parquet de Versailles: framed panels of interlaced diagonal boards
  const parquet = surface('versailles', 1024, 1024, 1.5, (x, y, c) => {
    const S = 512, px = Math.floor(x / S), py = Math.floor(y / S), u = x % S, v = y % S, B = 50, dx = Math.min(u, S - u), dy = Math.min(v, S - v);
    let along, across, id, e;
    if (dx < B || dy < B) { const vert = dx < dy; along = vert ? v : u; across = vert ? dx : dy; id = (vert ? 1 : 2) + (vert ? (u < S / 2 ? 0 : 5) : (v < S / 2 ? 0 : 5)); e = Math.min(across, B - across, Math.abs(dx - dy) * 0.7); }
    else {
      const a = (u + v) * 0.7071, b = (u - v) * 0.7071 + 400, P = 97, s = 40, ia = Math.floor(a / P), ib = Math.floor(b / P), fa = a - ia * P, fb = b - ib * P, inA = fa < s, inB = fb < s, edge = Math.min(dx, dy) - B;
      const over = (ia + ib) % 2 === 0;
      if (inA && (!inB || over)) { along = b; across = fa; id = 20 + ia; e = Math.min(fa, s - fa); if (!inB) e = Math.min(e, 99); }
      else if (inB) { along = a; across = fb; id = 40 + ib; e = Math.min(fb, s - fb); }
      else { along = a; across = fb; id = 60 + ia * 13 + ib; e = Math.min(fa - s, P - fa, fb - s, P - fb); }
      e = Math.min(e, edge);
    }
    const t = hash(id + px * 97, py * 53 + 7), off = t * 700, w = fbm(along / 120 + off, across / 15 + off, 3), ring = Math.sin((across / 6 + w * 11 + off) * 1.5) * 0.5 + 0.5, fine = noise(along / 20 + off, across * 0.9 + off), g = smooth(0.2, 2.2, e), wear = fbm(x / 128, y / 128, 3);
    const k = (0.72 + t * 0.34 + (ring - 0.5) * 0.14 + (fine - 0.5) * 0.18) * (0.42 + 0.58 * g);
    c[0] = 132 * k; c[1] = 86 * k; c[2] = 48 * k; c[3] = g * 1.5 + fine * 0.15 + (t - 0.5) * 0.14; c[4] = 0.34 + (1 - g) * 0.4 + (fine - 0.5) * 0.1 + (wear - 0.45) * 0.3;
  });
  const floor = add(new THREE.PlaneGeometry(HX, HZ + 16), slab(parquet, HX / 2.2, (HZ + 16) / 2.2, { envMapIntensity: 0.85 }), 0, 0, 8); floor.rotation.x = -Math.PI / 2;

  /* ---------- The two long walls ---------- */
  const cremeM = slab(creme, 1, 1, { envMapIntensity: 0.8 }), rossoM = marble(1, 1), stepM = marble(0.42, 0.42, { color: 0xb0a096, envMapIntensity: 0.6 }), wallM = slab(creme, HX / 1.7, 6.1 / 1.7, { envMapIntensity: 0.8 });
  const ex = (o1, o2, d, bev) => { const s = archPath(THREE.Shape, MW + o1 * 2, MS); s.holes.push(archPath(THREE.Path, MW + o2 * 2, MS)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 36 }); };
  const surroundG = ex(0.2, 0.02, 0.09, 0.02), beadG = ex(0.075, 0, 0.12, 0.02), bars = [];
  for (let i = -1; i <= 1; i += 2) { const x = i * MW / 6, h = MS + Math.sqrt(MW * MW / 4 - x * x); bars.push(new THREE.BoxGeometry(0.028, h, 0.03).translate(x, h / 2, 0.03)); }
  const PH = 0.6; for (let j = 1; j * PH < MS + MW / 2; j++) { const y = j * PH, w = y <= MS ? MW : 2 * Math.sqrt(Math.max(0, MW * MW / 4 - (y - MS) * (y - MS))); if (w > 0.3) bars.push(new THREE.BoxGeometry(w, 0.028, 0.03).translate(0, y, 0.03)); }
  const barsG = K.merge(bars), capG = capital.clone().scale(0.95, 0.95, 0.42), flat = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const fan = (() => { const p = []; for (let i = -2; i <= 2; i++) p.push(leaf(0.16, 0.42 - Math.abs(i) * 0.06, 0.1, 0.02).rotateZ(-i * 0.5)); p.push(new THREE.SphereGeometry(0.08, 18, 12).translate(0, 0, 0.09)); for (const s of [-1, 1]) p.push(new THREE.TorusGeometry(0.075, 0.026, 8, 24, 5).rotateZ(s > 0 ? -1 : 1.2).translate(s * 0.2, -0.03, 0.05)); return K.merge(p); })();
  const inset = rectangle([[0, 0.002], [0.012, 0.016], [0.03, 0.016], [0.038, 0.002]], BAY - 1.15, 0.42), pilInset = rectangle([[0, 0.002], [0.008, 0.012], [0.02, 0.012], [0.026, 0.002]], 0.34, 3.1);
  const run = (P) => straight(P, HX), wide = (g, su, sv) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * su, a.getY(i) * sv); return g; };
  const baseP = [[0.2, 0], [0.2, 0.2], ...curve([[0.2, 0.21], [0.17, 0.26], [0.13, 0.29], [0.12, 0.33]], 7), [0, 0.33]], railP = [[0.1, -0.08], ...curve([[0.11, -0.07], [0.14, -0.04], [0.2, -0.01], [0.21, 0.03]], 7), [0.21, 0.07], [0, 0.08]];
  const entP = [[0, 0], [0.16, 0], [0.16, 0.1], [0.19, 0.1], [0.19, 0.2], [0.22, 0.2], [0.22, 0.3], [0.13, 0.32], [0.13, 0.46], [0.2, 0.47], [0.2, 0.57], ...curve([[0.4, 0.57], [0.46, 0.6], [0.51, 0.65], [0.54, 0.71]], 7), [0.56, 0.76], [0, 0.78]];
  const bay = (i) => (i - (BAYS - 1) / 2) * BAY;
  const pane = new THREE.ShapeGeometry(archPath(THREE.Shape, MW, MS), 36);
  let built = null;
  function longWall(g, glassMat) {
    if (built) { built.children.forEach((o) => { const q = o.clone(); if (q.userData.glass) q.material = glassMat; g.add(q); }); return; }
    built = g; add(new THREE.PlaneGeometry(HX, 6.1), wallM, 0, 3.05, 0, g);
    const b = batch(g, false), glass = [];
    b.put(cremeM, run(baseP), 0, 0, 0); b.put(rossoM, wide(flat(HX, 0.62, 0.1), 16, 0.33), 0, 0.64, 0.06); b.put(cremeM, run(railP), 0, SILL - 0.08, 0); b.put(cremeM, run(entP), 0, E, 0);
    b.put(gilt, flat(HX, 0.035, 0.035), 0, E + 0.3, 0.225); b.put(gilt, flat(HX, 0.05, 0.04), 0, E + 0.735, 0.55); b.put(gilt, flat(HX, 0.03, 0.03), 0, SILL - 0.03, 0.215);
    for (let i = 0; i < HX / 0.24; i++) b.put(cremeM, flat(0.13, 0.09, 0.14), -HX / 2 + (i + 0.5) * 0.24, E + 0.52, 0.27);
    for (let i = 0; i < BAYS; i++) {
      const x = bay(i); glass.push(pane.clone().translate(x, SILL, 0.02));
      b.put(cremeM, surroundG, x, SILL, 0); b.put(gilt, beadG, x, SILL, 0); b.put(gilt, barsG, x, SILL, 0); b.put(gilt, fan, x, SILL + MS + MW / 2 + 0.05, 0.12); b.put(gilt, inset, x, 0.66, 0.115);
    }
    for (let i = 0; i <= BAYS; i++) {
      const x = bay(i) - BAY / 2; if (Math.abs(x) > HX / 2 - 0.3) continue;
      b.put(cremeM, flat(0.8, 1.0, 0.3), x, 0.5, 0.1); b.put(cremeM, flat(0.72, 0.16, 0.26), x, SILL + 0.08, 0.1); b.put(gilt, flat(0.68, 0.05, 0.24), x, SILL + 0.185, 0.1);
      b.put(rossoM, wide(flat(0.6, 3.52, 0.2), 0.33, 1.9), x, SILL + 0.21 + 1.76, 0.08); b.put(gilt, pilInset, x, SILL + 0.21 + 1.76, 0.182); b.put(gilt, capG, x, 4.78, 0.09); b.put(cremeM, flat(0.84, 0.3, 0.2), x, E + 0.15, 0.17);
    }
    b.done(); const m = new THREE.Mesh(K.merge(glass), glassMat); m.userData.glass = true; g.add(m);
  }

  // Old mirror glass: each small pane sits at its own slight angle, with foxing along the edges
  const M = { tMirror: { value: null }, mMirror: { value: new THREE.Matrix4() } };
  const glassMat = new THREE.ShaderMaterial({
    uniforms: M, side: THREE.FrontSide,
    vertexShader: 'uniform mat4 mMirror; varying vec4 vM; varying vec2 vU; varying float vX; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vM = mMirror * w; vU = uv; vX = w.x; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tMirror; varying vec4 vM; varying vec2 vU; varying float vX;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 size = vec2(${(MW / 3).toFixed(4)}, ${PH.toFixed(2)}), q = vec2(vU.x + ${(MW / 2).toFixed(2)}, vU.y) / size, cell = floor(q) + floor(vX / 3.4 + 0.5) * 7.0, f = fract(q);
        vec2 uv = vM.xy / vM.w + (vec2(h(cell), h(cell + 31.0)) - 0.5) * 0.014 + (vec2(n(vU * 5.0), n(vU * 5.0 + 9.0)) - 0.5) * 0.004;
        vec3 c = texture2D(tMirror, uv).rgb * 0.4; float r = 0.0014;
        c += (texture2D(tMirror, uv + vec2(r, r)).rgb + texture2D(tMirror, uv + vec2(-r, r)).rgb + texture2D(tMirror, uv + vec2(r, -r)).rgb + texture2D(tMirror, uv - vec2(r, r)).rgb) * 0.15;
        vec2 e = min(f, 1.0 - f) * size; float edge = 1.0 - smoothstep(0.0, 0.11, min(e.x, e.y)), age = n(vU * 9.0 + cell) * 0.6 + n(vU * 31.0) * 0.4;
        float fox = clamp(smoothstep(0.42, 0.85, edge * 0.55 + age * 0.62) * 0.6 + edge * 0.12, 0.0, 1.0);
        c = c * vec3(0.82, 0.79, 0.70) + vec3(0.022, 0.02, 0.014);
        gl_FragColor = vec4(mix(c, vec3(0.13, 0.105, 0.07), fox), 1.0);
      }`
  });
  longWall(back, glassMat);
  // Windows onto a late-afternoon garden
  const garden = (() => {
    const [c, g] = canvas(512, 960); g.drawImage(heaven(192, 360, 12.4, 112, 1), 0, 0, 512, 960);
    for (let r = 0; r < 3; r++) { g.fillStyle = ['#6f7a62', '#4d5a3f', '#2f3b28'][r]; g.beginPath(); g.moveTo(0, 960); for (let x = 0; x <= 512; x += 6) g.lineTo(x, 700 + r * 50 - fbm(x / 60 + r * 9, r * 5 + 3, 4) * 130); g.lineTo(512, 960); g.fill(); }
    const t = tex(c, 1 / MW, 1 / (MS + MW / 2)); t.offset.x = 0.5; return t;
  })();
  longWall(front, new THREE.MeshBasicMaterial({ map: garden, color: 0xfff3dc }));
  // Short end walls
  [-1, 1].forEach((s) => { const w = add(new THREE.PlaneGeometry(HZ, 6.1), wallM, s * HX / 2, 3.05, 0); w.rotation.y = -s * Math.PI / 2; const e = add(straight(entP, HZ), cremeM, s * HX / 2, E, 0); e.rotation.y = -s * Math.PI / 2; });

  /* ---------- Painted barrel vault with gilded ribs ---------- */
  const vaultT = tex(heaven(640, 400, 21.3, 94, 0.55, true), 2, 1);
  const vaultT2 = vaultT; vaultT2.center.set(0.5, 0.5); vaultT2.rotation = Math.PI / 2; vaultT2.repeat.set(1, 3);
  const vault = add(new THREE.CylinderGeometry(HZ / 2, HZ / 2, HX, 64, 1, true, 0, Math.PI), painted(vaultT2, 0.3, { side: THREE.BackSide }), 0, TOP_Y, 0); vault.rotation.z = Math.PI / 2; vault.receiveShadow = false;
  { const b = batch(scene, false); for (let i = 0; i <= BAYS; i++) { const x = bay(i) - BAY / 2; b.put(gilt, new THREE.TorusGeometry(HZ / 2 - 0.03, 0.09, 8, 56, Math.PI).rotateY(Math.PI / 2), x, TOP_Y, 0); b.put(cremeM, new THREE.TorusGeometry(HZ / 2 + 0.05, 0.22, 8, 56, Math.PI).rotateY(Math.PI / 2), x, TOP_Y, 0); } b.done(); }

  /* ---------- Crystal chandeliers ---------- */
  const crystal = mat({ color: 0xf4efe4, roughness: 0.06, metalness: 0.35, envMapIntensity: 2.4, emissive: 0x6b5636, emissiveIntensity: 0.55 });
  const bead = new THREE.OctahedronGeometry(0.026), drop = new THREE.OctahedronGeometry(0.034).scale(0.8, 1.9, 0.8);
  const lamp = (() => {                                              // built once, then hung eight times
    const g = new THREE.Group(), b = batch(g, false), R1 = 0.68, R2 = 0.4;
    b.put(gilt, lat([[0, -0.42], [0.05, -0.38], [0.03, -0.33], ...curve([[0.05, -0.3], [0.13, -0.18], [0.05, -0.04]], 9), [0.07, 0], [0.04, 0.04], ...curve([[0.04, 0.1], [0.09, 0.28], [0.035, 0.44]], 9), [0.06, 0.48], [0.03, 0.52], [0.02, 0.8], [0.13, 0.83], [0.13, 0.86], [0.015, 0.9], [0.015, 2.6]], 24), 0, 0, 0);
    branches(b, 10, R1, 0, 0.17, 0, 0, 0); branches(b, 6, R2, 0.42, 0.13, 0, 0, 0.26);
    const string = (a, r0, y0, r1, y1, sag, n) => { for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t; b.put(crystal, bead, Math.sin(a) * r, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), Math.cos(a) * r, a); } };
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, a2 = (i + 1) / 10 * TAU; string(a, 0.12, 0.82, R1, 0.05, 0.12, 12); string(a, R1, -0.03, 0.04, -0.42, 0.06, 9);
      for (let k = 1; k < 7; k++) { const t = k / 7, q = a + (a2 - a) * t; b.put(crystal, bead, Math.sin(q) * R1, -0.02 - 0.1 * 4 * t * (1 - t), Math.cos(q) * R1, q); }
      b.put(crystal, drop, Math.sin(a) * R1, -0.09, Math.cos(a) * R1, a); if (i < 6) b.put(crystal, drop, Math.sin(i / 6 * TAU + 0.26) * R2, 0.34, Math.cos(i / 6 * TAU + 0.26) * R2);
    }
    b.put(crystal, new THREE.OctahedronGeometry(0.075, 1).scale(1, 1.3, 1), 0, -0.53, 0); b.done();
    [[0, 0.2, 2.6, 0.42], [-0.55, 0.28, 0.9, 0.35], [0.55, 0.28, 0.9, 0.35]].forEach(([hx, hy, s, o]) => { const h = halo(s, o); h.position.set(hx, hy, 0.4); g.add(h); });
    return g;
  })();
  const chandelier = (x, y, z) => { const g = lamp.clone(); g.position.set(x, y, z); scene.add(g); };
  [-10.2, -3.4, 3.4, 10.2].forEach((x) => { chandelier(x, 4.5, -4.2); chandelier(x, 4.5, 4.6); });
  [[-5.1, -4.0], [5.1, -4.0]].forEach(([x, z]) => { const l = new THREE.PointLight(0xffd29a, 0.8, 13, 1.5); l.position.set(x, 4.2, z); scene.add(l); });
  [-1.7 * 3, 1.7 * 3].forEach((x, i) => K.torchere(x, WZ + 1.0, i * 3 + 1));

  /* ---------- Light on the showpiece ---------- */
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a2f1a, 0.34));
  [5.2, -5.2].forEach((z) => { const s = new THREE.SpotLight(0xfff0d6, 1.75, 22, Math.PI / 7.5, 0.7, 1.1); s.position.set(1.0, 6.9, z); s.target.position.set(0, 1.7, 0); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.radius = 4; scene.add(s, s.target); });

  /* ---------- Marble steps, runner and velvet ropes ---------- */
  const tread = (r, h, m, parent, y) => {
    const top = add(new THREE.CircleGeometry(r - 0.06, 96), m, 0, y + h, 0, parent); top.rotation.x = -Math.PI / 2; const uv = top.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 1.1, uv.getY(i) * r * 1.1);
    const g = lat([[r - 0.02, 0], [r - 0.02, h - 0.075], ...curve([[r - 0.015, h - 0.07], [r + 0.02, h - 0.05], [r + 0.02, h - 0.02], [r - 0.02, h], [r - 0.06, h]], 10)], 120), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * 10, q.getY(i) * 0.3); add(g, m, 0, y, 0, parent).castShadow = true;
  };
  tread(2.55, 0.17, cremeM, scene, 0);
  const turntable = new THREE.Group(); turntable.position.y = 0.32; scene.add(turntable);
  tread(2.08, 0.15, stepM, turntable, -0.15);                    // the red marble turns with the paintings
  [[1.93, 1.965], [1.87, 1.885]].forEach(([a, c]) => { const q = add(new THREE.RingGeometry(a, c, 128), K.brass, 0, 0.003, 0, turntable); q.rotation.x = -Math.PI / 2; });
  soft(6.6, [[0, 0.9], [0.76, 0.75], [0.86, 0.3], [1, 0]], 0, 0.006, 0);
  const rug = surface('runner', 256, 512, 0.9, (x0, y0, c) => { const x = x0 * 2, y = y0 * 2;
    const d = Math.min(x, 512 - x), weave = ((x + y) % 4) / 4, n = fbm(x / 50, y / 50, 3), v = ((y / 128) % 1) - 0.5, u = (x - 256) / 128, lozenge = Math.abs(Math.abs(u) + Math.abs(v) * 1.5 - 0.62) < 0.05 || (Math.abs(u) * 1.6 + Math.abs(v) * 2.2 < 0.42), gold = (d > 22 && d < 34) || (d > 78 && d < 84) || (d > 40 && d < 72 && Math.hypot((d - 56) / 14, (((y / 32) % 1) - 0.5) * 2.4) < 1) || lozenge;
    const k = 0.78 + n * 0.34 + weave * 0.08, t = gold ? [176, 132, 66] : d < 80 ? [70, 12, 16] : [106, 18, 22]; c[0] = t[0] * k; c[1] = t[1] * k; c[2] = t[2] * k; c[3] = weave * 0.5 + (gold ? 0.6 : 0); c[4] = 0.95;
  });
  const carpet = add(new THREE.PlaneGeometry(1.7, 7), slab(rug, 1, 2.06, { envMapIntensity: 0.5 }), 0, 0.012, 6.02); carpet.rotation.x = -Math.PI / 2;
  const velvet = mat({ color: 0x7a1420, roughness: 0.9, envMapIntensity: 0.6 });
  {
    const RR = 3.0, b = batch(scene, true), at = []; for (let i = 0; i < 9; i++) at.push(Math.PI * 0.16 + i * (Math.PI * 1.68 / 8));
    const post = lat([[0, 0], [0.17, 0], [0.17, 0.018], [0.13, 0.035], [0.05, 0.05], [0.022, 0.08], [0.02, 0.82], [0.034, 0.84], [0.034, 0.88], [0.02, 0.895], [0.038, 0.92], [0.044, 0.945], [0.03, 0.975], [0, 0.985]], 28);
    at.forEach((a) => { b.put(gilt, post, Math.sin(a) * RR, 0, Math.cos(a) * RR); soft(0.6, [[0, 0.75], [0.5, 0.35], [1, 0]], Math.sin(a) * RR, 0.009, Math.cos(a) * RR); });
    for (let i = 0; i < 8; i++) { const pts = []; for (let j = 0; j <= 14; j++) { const t = j / 14, a = at[i], c = at[i + 1]; pts.push(new V3((Math.sin(a) * (1 - t) + Math.sin(c) * t) * RR, 0.86 - 0.3 * 4 * t * (1 - t), (Math.cos(a) * (1 - t) + Math.cos(c) * t) * RR)); } b.put(velvet, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.025, 10), 0, 0, 0); }
    b.done();
  }

  /* ---------- The showpiece ---------- */
  const H = 1.6, W = H * 1792 / 1008, FK = 0.95, F = 0.23 * FK, LIFT = 0.76, TOP = LIFT + H + F + 0.42, POST_X = W / 2 + F + 0.1, cy = LIFT + H / 2;
  const plate = (title) => {
    const [c, g] = canvas(1024, 200), l = g.createLinearGradient(0, 0, 1024, 200); [[0, '#a8803c'], [0.35, '#dcc186'], [0.65, '#b08a45'], [1, '#c9a660']].forEach(([p, s]) => l.addColorStop(p, s)); g.fillStyle = l; g.fillRect(0, 0, 1024, 200);
    g.strokeStyle = 'rgba(70,48,14,0.8)'; g.lineWidth = 5; g.strokeRect(12, 12, 1000, 176); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 122px "Cormorant Garamond", Georgia, serif'; g.fillStyle = 'rgba(255,240,200,0.6)'; g.fillText(title, 512, 107); g.fillStyle = '#2a1d0c'; g.fillText(title, 512, 104);
    return mat({ map: tex(c), roughness: 0.75, envMapIntensity: 0.4 });
  };
  function showpiece(frontTex, backTex) {
    const side = mat({ color: 0x2a1d10, roughness: 0.9 }), art = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, envMapIntensity: 0.35 });
    const painting = add(new THREE.BoxGeometry(W, H, 0.044), [side, side, side, side, art(frontTex), art(backTex)], 0, cy, 0, turntable); painting.castShadow = true;
    // The old wood frame, moulded and finished on both faces
    const face = K.framed(11, W, H, FK, 1024), back = new THREE.Group(); face.children.forEach((m) => { m.material.envMapIntensity = 0.8; const q = new THREE.Mesh(m.geometry, m.material); q.castShadow = q.receiveShadow = true; back.add(q); });
    [face, back].forEach((g, i) => { g.position.y = cy; g.rotation.y = i * Math.PI; turntable.add(g); });

    const b = batch(turntable, true);
    // Fluted uprights with leaf collars and pine-cone finials
    const post = lat([[0.075, 0.14], [0.085, 0.17], [0.075, 0.2], [0.05, 0.22], ...curve([[0.05, 0.24], [0.078, 0.36], [0.046, 0.5]], 10), [0.062, 0.52], [0.062, 0.55], [0.044, 0.57], [0.044, 0.8], [0.044, 1.2], [0.042, 1.7], [0.04, 2.1], [0.04, TOP - 0.42], [0.058, TOP - 0.4], [0.058, TOP - 0.37], [0.04, TOP - 0.35], ...curve([[0.04, TOP - 0.33], [0.066, TOP - 0.2], [0.045, TOP - 0.1]], 8), [0.075, TOP - 0.08], [0.075, TOP - 0.04], [0.03, TOP - 0.02], ...curve([[0.03, TOP], [0.068, TOP + 0.07], [0.05, TOP + 0.15], [0, TOP + 0.22]], 10)], 48);
    { const p = post.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.565 && y < TOP - 0.41) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 - 0.13 * (0.5 + 0.5 * Math.cos(a * 12)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } post.computeVertexNormals(); }
    const foot = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.34, 0.03], [0, 0.3, 0.16], [0, 0.17, 0.24], [0, 0.06, 0.36], [0, 0.035, 0.48], [0, 0.07, 0.56], [0, 0.12, 0.54], [0, 0.11, 0.49]].map((p) => new V3(...p))), 44, 0.03, 10);
    const spiral = (r, turns, thick, dir) => { const pts = []; for (let k = 0; k <= 40; k++) { const f = k / 40, a = f * turns * TAU, q = r * (1 - f * 0.82); pts.push(new V3(dir * Math.cos(a) * q, Math.sin(a) * q, 0)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, thick, 8); };
    [-1, 1].forEach((s) => {
      const x = s * POST_X; b.put(gilt, post, x, 0, 0); [0, Math.PI].forEach((r) => b.put(gilt, foot, x, 0, 0, r));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.put(gilt, leaf(0.05, 0.16, 0.035, 0.035), x, 0.56, 0, a); b.put(gilt, leaf(0.05, 0.14, 0.045, 0.03), x, TOP - 0.24, 0, a); }
      [cy - 0.5, cy + 0.5].forEach((y) => { b.put(gilt, flat(0.12, 0.05, 0.06), s * (POST_X - 0.06), y, 0); b.put(gilt, new THREE.TorusGeometry(0.052, 0.016, 8, 28).rotateX(Math.PI / 2), x, y, 0); });
    });
    // Turned rail below, with a nameplate for each side
    b.put(gilt, lat([...[-1, 1].flatMap((s) => { const e = [[0.022, POST_X], [0.022, 0.95], [0.04, 0.93], [0.04, 0.89], [0.02, 0.86], ...curve([[0.022, 0.84], [0.04, 0.7], [0.026, 0.56]], 6), [0.026, 0.5]]; return s < 0 ? e.map(([r, y]) => [r, -y]) : e.reverse(); })], 24).rotateZ(Math.PI / 2), 0, 0.33, 0);
    b.put(gilt, flat(0.9, 0.19, 0.066), 0, 0.33, 0); [-1, 1].forEach((s) => b.put(gilt, spiral(0.08, 1.4, 0.013, s), s * 0.53, 0.33, 0));
    [['The Savior', 0], ['Grand Entrance', Math.PI]].forEach(([t, r]) => { const p = add(new THREE.PlaneGeometry(0.86, 0.156), plate(t), 0, 0.33, r ? -0.0345 : 0.0345, turntable); p.rotation.y = r; });
    // Carved cresting along the top rail
    b.put(gilt, lat([[0, -POST_X], [0.026, -POST_X], [0.026, -0.42], [0.036, -0.4], [0.036, 0.4], [0.026, 0.42], [0.026, POST_X], [0, POST_X]], 20).rotateZ(Math.PI / 2), 0, TOP - 0.14, 0);
    [-1, 1].forEach((s) => {
      // One flowing scroll from the crown out to the upright, with leaves rising behind it
      const line = (pts, r) => b.put(gilt, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(s * p[0], TOP - 0.12 + p[1], 0))), 70, r, 8), 0, 0, 0);
      const curlTo = (cx, cyy, r, a0, turns, dir) => { const o = []; for (let k = 0; k <= 26; k++) { const f = k / 26, a = a0 + dir * f * turns * TAU, q = r * (1 - f * 0.8); o.push([cx + Math.cos(a) * q, cyy + Math.sin(a) * q]); } return o; };
      line([[0.24, 0.07], [0.36, 0.17], [0.52, 0.17], [0.68, 0.08], ...curlTo(0.86, 0.105, 0.085, -2.2, 1.45, 1)], 0.017);
      line([[0.72, 0.05], [0.9, 0.012], [1.08, 0.05], [1.2, 0.11], ...curlTo(1.36, 0.085, 0.068, 2.2, 1.4, -1)], 0.014);
      [[0.33, 0.2, 0.09], [0.47, 0.25, 0.1], [0.62, 0.2, 0.085], [1.04, 0.17, 0.075], [1.17, 0.15, 0.065]].forEach(([x, h, w]) => [0, Math.PI].forEach((q) => b.put(gilt, leaf(w, h, 0.03, -0.015), s * x, TOP - 0.12, 0, q)));
      b.put(gilt, lat([[0.02, 0], [0.034, 0.02], [0.02, 0.05], [0.026, 0.14], [0.018, 0.2], [0.03, 0.22]], 16), s * 0.5, LIFT + H + F - 0.01, 0);
    });

    // The crown
    const c = new THREE.Group(); c.position.y = TOP - 0.02; c.scale.setScalar(1.25); turntable.add(c); const q = batch(c, true), r0 = 0.165;
    q.put(gilt, lat([[r0 - 0.012, 0.0], [r0 + 0.012, -0.004], ...curve([[r0 + 0.016, 0.004], [r0 + 0.024, 0.014], [r0 + 0.012, 0.024]], 5), [r0, 0.028], [r0, 0.072], ...curve([[r0 + 0.012, 0.076], [r0 + 0.02, 0.084], [r0 + 0.012, 0.094]], 5), [r0 - 0.012, 0.096], [r0 - 0.012, 0]], 64), 0, 0, 0);
    q.put(velvet, new THREE.SphereGeometry(r0 - 0.012, 28, 14, 0, TAU, 0, Math.PI / 2).scale(1, 0.98, 1), 0, 0.05, 0);
    q.put(velvet, new THREE.CylinderGeometry(r0 * 0.9, r0 * 0.7, 0.05, 32), 0, -0.02, 0);
    const pearl = mat({ color: 0xf3ead8, roughness: 0.25, envMapIntensity: 1.2 }), gem = (h, e) => mat({ color: h, roughness: 0.08, metalness: 0.1, envMapIntensity: 2.2, emissive: e, emissiveIntensity: 0.6 }), ruby = gem(0x9c0f22, 0x300008), sapphire = gem(0x173a8c, 0x040c30), stone = new THREE.OctahedronGeometry(0.02, 1).scale(1, 1, 0.6), ball = new THREE.SphereGeometry(0.011, 12, 8);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, big = i % 2 === 0, sx = Math.sin(a), sz = Math.cos(a);
      q.put(gilt, leaf(big ? 0.075 : 0.05, big ? 0.13 : 0.085, 0.02, r0 - 0.02), 0, 0.085, 0, a);
      if (big) { [-1, 1].forEach((s) => q.put(gilt, leaf(0.04, 0.075, 0.012, 0).rotateZ(-s * 1.05), sx * (r0 - 0.004), 0.115, sz * (r0 - 0.004), a)); }
      q.put(big ? ruby : sapphire, stone, sx * (r0 + 0.004), 0.05, sz * (r0 + 0.004), a); q.put(pearl, ball, Math.sin(a + 0.39) * (r0 + 0.004), 0.05, Math.cos(a + 0.39) * (r0 + 0.004)); q.put(pearl, ball, sx * (r0 + 0.004), big ? 0.225 : 0.18, sz * (r0 + 0.004));
      if (big) {
        const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12 * Math.PI / 2; pts.push(new V3(0, 0.1 + Math.sin(t) * 0.17 + Math.sin(t * 2) * 0.03, Math.cos(t) * (r0 - 0.004))); }
        const cv = new THREE.CatmullRomCurve3(pts); q.put(gilt, new THREE.TubeGeometry(cv, 24, 0.011, 8), 0, 0, 0, a); for (let k = 2; k < 11; k++) { const p = cv.getPoint(k / 11).applyAxisAngle(new V3(0, 1, 0), a), o = p.clone().sub(new V3(0, 0.1, 0)).normalize().multiplyScalar(0.012); q.put(pearl, new THREE.SphereGeometry(0.0075, 10, 7), p.x + o.x, p.y + o.y, p.z + o.z); }
      }
    }
    q.put(gilt, new THREE.SphereGeometry(0.032, 20, 14), 0, 0.3, 0); q.put(gilt, new THREE.TorusGeometry(0.033, 0.005, 6, 24).rotateX(Math.PI / 2), 0, 0.3, 0);
    q.put(gilt, flat(0.016, 0.085, 0.014), 0, 0.37, 0); q.put(gilt, flat(0.06, 0.016, 0.014), 0, 0.38, 0); q.done(); b.done();
    return painting;
  }

  /* ---------- Reflections: the room seen from behind the glass ---------- */
  const cam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), size = new V2(), dir = new V3(), mz = WZ + 0.02; let rt = null, busy = false;
  front.visible = false;
  scene.onBeforeRender = (r, s, camera) => {
    if (busy || !camera.isPerspectiveCamera || camera.position.y < 0) return; K.flicker(); if (r.getRenderTarget()) return;
    r.getDrawingBufferSize(size); const w = Math.max(64, Math.round(size.x * 0.6)), h = Math.max(64, Math.round(size.y * 0.6));
    if (!rt || rt.width !== w || rt.height !== h) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { encoding: THREE.sRGBEncoding }); M.tMirror.value = rt.texture; }
    cam.fov = camera.fov; cam.aspect = camera.aspect; cam.near = 0.5; cam.far = 80; cam.updateProjectionMatrix();
    camera.getWorldDirection(dir); cam.position.set(camera.position.x, camera.position.y, 2 * mz - camera.position.z); cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z - dir.z); cam.updateMatrixWorld();
    M.mMirror.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    busy = true; back.visible = false; front.visible = true; const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.setRenderTarget(null);
    r.shadowMap.autoUpdate = auto; back.visible = true; front.visible = false; busy = false;
  };

  front.visible = true; K.capture(0, 2.4, 3.2); front.visible = false;
  return { turntable, showpiece, TOP: TOP, POST_X };
};
