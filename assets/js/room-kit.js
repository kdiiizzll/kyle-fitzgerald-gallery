/* =====================================================================
   Shared kit for the three 3D exhibits in rotunda.html: stone, marble,
   gilding, wood, painted skies, columns, candles and picture frames.
   ===================================================================== */
window.KFG = window.KFG || {};
/* Fetch a picture and never give up at the first stumble: a failed or stalled download is tried again. */
KFG.fetchPicture = (url) => new Promise((done, fail) => {
  let settled = false, tries = 0, failed = 0; const MAX = 5;
  const go = () => {
    if (settled || tries >= MAX) return; const n = tries++, img = new Image();
    const stalled = setTimeout(go, 25000);
    img.onload = () => { clearTimeout(stalled); if (!settled) { settled = true; done(img); } };
    img.onerror = () => { clearTimeout(stalled); failed++; if (settled) return; if (failed >= MAX) { settled = true; fail(new Error('Picture did not load: ' + url)); } else setTimeout(go, 500 * Math.pow(2, n)); };
    img.src = url + (n ? (url.includes('?') ? '&' : '?') + 'try=' + n : '');
  };
  go();
});
KFG.loadTexture = (url, onLoad, _, onError) => { KFG.fetchPicture(url).then((img) => { const t = new THREE.Texture(img); t.format = THREE.RGBFormat; t.needsUpdate = true; onLoad(t); }).catch((e) => { if (onError) onError(e); }); };
KFG.makeKit = function (scene, renderer) {
  const T = KFG.makeRoomBuilder({ renderer, rooms: [], ROMAN: [], loadArt: null, keep: (x) => x }).tools;
  const { mat, canvas, surface, tex, maps, curve, rectangle, noise, fbm, smooth } = T;
  const V3 = THREE.Vector3, V2 = THREE.Vector2, TAU = Math.PI * 2;
  const add = (g, m, x, y, z, parent) => { const q = new THREE.Mesh(g, m); q.position.set(x || 0, y || 0, z || 0); q.receiveShadow = true; (parent || scene).add(q); return q; };
  function merge(list) {
    const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
    ['position', 'normal', 'uv'].forEach((k) => {
      const size = k === 'uv' ? 2 : 3, all = new Float32Array(parts.reduce((n, g) => n + g.attributes[k].array.length, 0)); let at = 0;
      parts.forEach((g) => { all.set(g.attributes[k].array, at); at += g.attributes[k].array.length; });
      out.setAttribute(k, new THREE.BufferAttribute(all, size));
    });
    return out;
  }
  // Collects many small parts into one mesh per material, so detail stays cheap to draw.
  function batch(parent, shadow) {
    const m = new Map();
    return {
      put(material, g, x, y, z, ry, s) { const c = g.clone(); if (s) c.scale(s[0], s[1], s[2]); if (ry) c.rotateY(ry); c.translate(x || 0, y || 0, z || 0); if (!m.has(material)) m.set(material, []); m.get(material).push(c); },
      done() { m.forEach((list, material) => { const q = add(merge(list), material, 0, 0, 0, parent); q.castShadow = !!shadow; }); }
    };
  }

  /* ---------- Materials ---------- */
  const gilt = mat({ color: 0xdcb571, roughness: 0.4, metalness: 0.92, envMapIntensity: 1.3, side: THREE.DoubleSide });
  const stoneTrim = mat({ color: 0xb59c78, roughness: 0.72, envMapIntensity: 0.65, side: THREE.DoubleSide });
  // Breccia marble: a ground colour broken by pale veins
  const breccia = (key, base, pale) => surface(key, 768, 768, 0.6, (x, y, c) => {
    const px = x / 96, py = y / 96, wrap = (f) => { const t = smooth(0.8, 1, x / 768), s = smooth(0.8, 1, y / 768); if (!t && !s) return f(px, py); return (f(px, py) * (1 - t) + f(px - 8, py) * t) * (1 - s) + (f(px, py - 8) * (1 - t) + f(px - 8, py - 8) * t) * s; };
    const n = wrap((a, b) => fbm(a + fbm(a, b, 2) * 2.4 + 20, b + fbm(a + 9, b + 4, 2) * 2.4 + 20, 4)), v = wrap((a, b) => fbm(a * 1.6 + 60, b * 1.6 + 40, 3));
    const vein = Math.pow(1 - Math.min(1, Math.abs(n - 0.47) * 11), 2.2), dark = Math.pow(1 - Math.min(1, Math.abs(v - 0.45) * 15), 3), k = 0.72 + n * 0.62;
    for (let q = 0; q < 3; q++) c[q] = base[q] * k * (1 - vein * 0.6) + pale[q] * vein * 0.6 - dark * [50, 32, 26][q] * (base[0] / 112);
    c[3] = 0; c[4] = 0.24 + n * 0.14;
  });
  const slab = (s, rx, ry, extra) => mat(Object.assign(maps(s, rx, ry), { roughness: 1, envMapIntensity: 1.1 }, extra));
  const rosso = () => breccia('rosso', [112, 52, 40], [205, 172, 148]);   // like the columns in Joseph's First Message
  const marble = (rx, ry, extra) => slab(rosso(), rx, ry, extra);
  const walnut = surface('walnut', 512, 512, 1.1, (x, y, c) => {
    const g = fbm(x / 150 + 3, y / 14, 4), r = Math.sin((y / 21 + g * 7) * 1.7) * 0.5 + 0.5, f = noise(x / 40, y * 0.9), k = 0.62 + r * 0.24 + g * 0.42 - (f > 0.8 ? 0.16 : 0);
    c[0] = 96 * k; c[1] = 58 * k; c[2] = 34 * k; c[3] = f * 0.35; c[4] = 0.36 + f * 0.14;
  });
  const wood = (along) => { const s = maps(walnut, along ? 3 : 1.5, along ? 0.4 : 1); if (along) Object.values(s).forEach((t) => { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }); return mat(Object.assign(s, { roughness: 1, envMapIntensity: 1.1 })); };
  const linenS = surface('linen', 256, 256, 1.6, (x, y, c) => { const w = Math.sin(x * Math.PI / 2) * 0.5 + Math.sin(y * Math.PI / 2) * 0.5, n = noise(x / 3, y / 3), b = fbm(x / 60, y / 60, 3), k = 0.8 + w * 0.06 + n * 0.12 + b * 0.16; c[0] = 158 * k; c[1] = 138 * k; c[2] = 108 * k; c[3] = w * 0.5; c[4] = 0.95; });
  const linen = mat(Object.assign(maps(linenS, 5, 4), { roughness: 1, envMapIntensity: 0.7 }));
  const raw = mat({ color: 0x4f3a26, roughness: 0.8, envMapIntensity: 0.7 });
  const brass = mat({ color: 0xdcb878, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.2 });

  /* ---------- Painted heavens ---------- */
  const mix = (a, b, t) => a + (b - a) * t;
  // Old-master sky: deep blue above, amber at the horizon, sunlit cloud banks. wrapX makes the two sides meet.
  function heaven(w, h, seed, unit, horizon, wrapX) {
    const [c, g] = canvas(w, h), im = g.createImageData(w, h), d = im.data;
    const dens = (x, y) => { const q = fbm(x * 0.8 + seed, y * 1.1 + seed * 1.7, 3); return fbm(x + q * 1.5 + seed * 3, y * 1.45 + q * 1.1 + seed, 5); };
    const at = (x, y) => { if (!wrapX) return dens(x / unit, y / unit); const t = smooth(0.85, 1, x / w), a = dens(x / unit, y / unit); return t ? a * (1 - t) + dens((x - w) / unit, y / unit) * t : a; };
    for (let y = 0, p = 0; y < h; y++) {
      const v = y / h, warm = smooth(0.35, 1, v) * horizon, low = smooth(0.1, 0.95, v);
      for (let x = 0; x < w; x++, p += 4) {
        const n = at(x, y), m = smooth(0.5 - low * 0.09, 0.66 - low * 0.05, n), lit = Math.max(0, Math.min(1, 0.55 + (n - at(x + unit * 0.05, y - unit * 0.09)) * 5.5));
        const sr = mix(mix(58, 122, v), 206, warm), sg = mix(mix(88, 142, v), 168, warm), sb = mix(mix(128, 152, v), 112, warm);
        const cr = mix(126, 246, lit), cg = mix(116, 226, lit), cb = mix(112, 190, lit), age = 0.94 + (noise(x / 2.2, y / 2.2) - 0.5) * 0.07;
        d[p] = mix(sr, cr, m) * age; d[p + 1] = mix(sg, cg, m) * age * 0.98; d[p + 2] = mix(sb, cb, m) * age * 0.9; d[p + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); return c;
  }
  const painted = (t, glow, extra) => new THREE.MeshStandardMaterial(Object.assign({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: 0.85, envMapIntensity: 0.6 }, extra));
  const archPath = (S, w, h) => { const s = new S(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.absarc(0, h, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return s; };

  /* ---------- Columns with gilded Corinthian capitals ---------- */
  function leaf(w, h, out, r0, nx, ny) {
    const g = new THREE.PlaneGeometry(1, 1, nx || 8, ny || 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, t = p.getY(i) + 0.5, lobes = 1 - 0.24 * Math.abs(Math.sin(t * Math.PI * 4)), half = w / 2 * Math.pow(Math.sin(Math.PI * (0.2 + t * 0.74)), 0.7) * lobes, curl = smooth(0.62, 1, t);
      p.setXYZ(i, u * half, h * (t - curl * curl * 0.24), r0 + 0.02 + out * (0.25 * t + curl * 0.75) - Math.abs(u) * half * 0.35 + (Math.abs(u) < 0.1 ? 0.012 : 0));
    }
    g.computeVertexNormals(); return g;
  }
  const capital = (() => {
    const parts = [new THREE.LatheGeometry([[0.3, 0], [0.33, 0.015], [0.33, 0.045], [0.285, 0.06], [0.28, 0.3], [0.31, 0.45], [0.38, 0.54], [0.38, 0.56]].map((p) => new V2(p[0], p[1])), 32)];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; parts.push(leaf(0.27, 0.31, 0.12, 0.28).translate(0, 0.05, 0).rotateY(a), leaf(0.25, 0.5, 0.16, 0.27).translate(0, 0.05, 0).rotateY(a + Math.PI / 8)); }
    for (let i = 0; i < 4; i++) { const pts = []; for (let k = 0; k <= 36; k++) { const f = k / 36, a = -0.6 + f * 9.5, r = 0.1 * (1 - f * 0.85); pts.push(new V3(0, 0.5 + Math.sin(a) * r, 0.43 + Math.cos(a) * r)); } parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.021, 7).rotateY(i / 4 * TAU + Math.PI / 4)); }
    return merge(parts);
  })();
  const lat = (P, n) => new THREE.LatheGeometry(P.map((p) => new V2(p[0], p[1])), n || 40);
  const shaftG = lat([[0.34, 0], [0.34, 0.03], [0.315, 0.07], [0.315, 0.8], [0.312, 1.6], [0.3, 2.6], [0.28, 3.5], [0.28, 3.53], [0.31, 3.55], [0.31, 3.59]], 48);
  const baseG = lat([[0.42, 0], ...curve([[0.42, 0.005], [0.47, 0.05], [0.42, 0.1]], 8), [0.38, 0.11], ...curve([[0.38, 0.115], [0.355, 0.15], [0.375, 0.185]], 6), ...curve([[0.38, 0.19], [0.41, 0.22], [0.375, 0.25]], 7), [0.33, 0.26]]);
  const dadoH = 1.2, panelG = rectangle([[0, 0.002], [0.01, 0.014], [0.028, 0.014], [0.034, 0.002]], 0.66, 0.6);
  function column(col, shaftM, turn) {
    add(new THREE.BoxGeometry(1.02, dadoH + 0.1, 0.96), stoneTrim, 0, (dadoH + 0.1) / 2, -0.02, col); add(new THREE.BoxGeometry(1.1, 0.07, 1.04), stoneTrim, 0, dadoH + 0.1, -0.02, col); add(new THREE.BoxGeometry(1.12, 0.22, 1.06), stoneTrim, 0, 0.11, -0.02, col);
    add(panelG, gilt, 0, 0.72, 0.46, col);
    add(baseG, stoneTrim, 0, dadoH + 0.135, 0, col); add(shaftG, shaftM, 0, dadoH + 0.39, 0, col).rotation.y = turn;
    add(capital, gilt, 0, 4.7, 0, col); add(new THREE.BoxGeometry(0.86, 0.08, 0.86), stoneTrim, 0, 5.32, 0, col);
  }

  /* ---------- Candles ---------- */
  const candles = [];
  const waxM = mat({ color: 0xe9dcc0, roughness: 0.6, emissive: 0x6b3a12, emissiveIntensity: 0.5 }), flameM = new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false });
  const haloT = (() => { const [c, g] = canvas(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,205,120,0.9)'); r.addColorStop(0.18, 'rgba(255,170,80,0.34)'); r.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const flameG = lat([[0, 0], [0.011, 0.012], [0.014, 0.028], [0.009, 0.055], [0, 0.085]], 12), waxG = new THREE.CylinderGeometry(0.02, 0.022, 0.2, 14), cupG = lat([[0, 0], [0.02, 0.01], [0.028, 0.03], [0.058, 0.045], [0.06, 0.055], [0.024, 0.05]], 20);
  const armG = [-1, 1].map((k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0.31], [k * 0.05, -0.12, 0.42], [k * 0.17, -0.12, 0.47], [k * 0.21, 0, 0.47]].map((p) => new V3(...p))), 24, 0.012, 8));
  const roseG = new THREE.SphereGeometry(0.075, 20, 12).scale(1, 1.7, 0.5);
  const halo = (size, opacity) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity })); h.scale.setScalar(size); return h; };
  // Two candles on a gilded bracket
  function sconce(parent, y, z, seed) {
    const s = new THREE.Group(); s.position.set(0, y, z); parent.add(s); add(roseG, gilt, 0, 0, 0.31, s);
    [-1, 1].forEach((k, j) => {
      add(armG[j], gilt, 0, 0, 0, s); add(cupG, gilt, k * 0.21, 0, 0.47, s); add(waxG, waxM, k * 0.21, 0.14, 0.47, s);
      const f = add(flameG, flameM, k * 0.21, 0.24, 0.47, s), h = halo(0.85, 0.75); h.position.set(k * 0.21, 0.275, 0.5); s.add(h); candles.push({ f, h, o: 0.7, p: seed * 2.1 + j * 1.7 });
    });
  }
  // A ring of curling candle arms, added to a batch: used by the chandeliers and the standing candelabra
  function branches(b, n, r, y, drop, x, z, turn) {
    const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, drop * 0.2, 0.02], [0, -drop * 0.55, r * 0.35], [0, -drop, r * 0.7], [0, -drop * 0.6, r * 0.98], [0, 0, r]].map((p) => new V3(...p))), 22, 0.014, 7);
    const curl = (() => { const pts = []; for (let k = 0; k <= 20; k++) { const f = k / 20, a = 1 + f * 7, q = 0.085 * (1 - f * 0.8); pts.push(new V3(0, -drop * 0.45 + Math.sin(a) * q, r * 0.42 + Math.cos(a) * q)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.009, 6); })();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + (turn || 0), sx = Math.sin(a) * r + x, sz = Math.cos(a) * r + z;
      b.put(gilt, arm, x, y, z, a); b.put(gilt, curl, x, y, z, a); b.put(gilt, cupG, sx, y, sz); b.put(waxM, waxG, sx, y + 0.13, sz); b.put(flameM, flameG, sx, y + 0.23, sz);
    }
  }
  // Standing gilded candelabrum
  function torchere(x, z, seed) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const b = batch(g, true);
    b.put(gilt, lat([[0, 0.34], [0.05, 0.34], ...curve([[0.09, 0.36], [0.13, 0.44], [0.09, 0.56], [0.045, 0.62]], 12), [0.07, 0.64], [0.07, 0.67], [0.04, 0.69], ...curve([[0.045, 0.72], [0.062, 0.95], [0.04, 1.2]], 8), [0.075, 1.22], [0.075, 1.25], ...curve([[0.04, 1.28], [0.1, 1.38], [0.11, 1.44], [0.05, 1.5]], 10), [0.03, 1.54], [0.03, 1.85], [0.06, 1.87], [0, 1.9]], 32), 0, 0, 0);
    for (let i = 0; i < 3; i++) { const pts = [[0, 0.5, 0.05], [0, 0.34, 0.16], [0, 0.16, 0.2], [0, 0.05, 0.32], [0, 0.05, 0.41], [0, 0.11, 0.42], [0, 0.12, 0.37]].map((p) => new V3(...p)); b.put(gilt, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.026, 8), 0, 0, 0, i / 3 * TAU); }
    for (let i = 0; i < 6; i++) b.put(gilt, leaf(0.09, 0.2, 0.05, 0.04), 0, 1.24, 0, i / 6 * TAU);
    branches(b, 5, 0.3, 1.72, 0.16, 0, 0, 0.3); b.put(waxM, waxG, 0, 1.99, 0); b.put(flameM, flameG, 0, 2.09, 0); b.done();
    const h = halo(1.7, 0.6); h.position.set(0, 1.98, 0.1); g.add(h); candles.push({ h, o: 0.55, p: seed });
    soft(1.3, [[0, 0.8], [0.45, 0.4], [1, 0]], x, 0.008, z);
  }
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Keep the turning smooth: if this device falls behind, draw a little less finely until it keeps up.
  const base = renderer.getPixelRatio(), floor = Math.min(base, Math.max(0.8, base * 0.5)); let last = 0, sum = 0, count = 0, ratio = base;
  function pace() {
    if (renderer.getRenderTarget()) return; const now = performance.now(), dt = now - last; last = now; if (dt < 4 || dt > 250) { sum = count = 0; return; }
    sum += dt; if (++count < 45) return; const mean = sum / count; sum = count = 0; if (mean < 36 || ratio <= floor) return;
    ratio = Math.max(floor, ratio * Math.max(0.7, Math.sqrt(30 / mean))); setTimeout(() => { renderer.setPixelRatio(ratio); }, 0);
  }
  const flicker = () => { pace(); if (still) return; const t = performance.now() / 1000; candles.forEach(({ f, h, p, o }) => { const k = Math.sin(t * 7 + p) * 0.06 + Math.sin(t * 12.7 + p * 2) * 0.04; if (f) f.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); h.material.opacity = o + k; }); };
  const soft = (size, stops, x, y, z) => { const [c, g] = canvas(512, 512), r = g.createRadialGradient(256, 256, 0, 256, 256, 256); stops.forEach(([p, a]) => r.addColorStop(p, 'rgba(8,5,3,' + a + ')')); g.fillStyle = r; g.fillRect(0, 0, 512, 512); const q = add(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), x || 0, y || 0.006, z || 0); q.rotation.x = -Math.PI / 2; return q; };

  /* ---------- Frames: fifteen different mouldings ---------- */
  const FR = [
    { tone: [34, 30, 27], pat: 'plain', line: 1, k: 0.86 },          // La Dame de Fer: ebony with gold lines
    { tone: [224, 182, 104], pat: 'acanthus', metal: 1, k: 0.9 },    // Joseph's First Message: carved gold leaf
    { tone: [172, 172, 166], pat: 'rope', metal: 1, k: 0.8 },        // Peace, Be Still: weathered silver, twisted rope
    { tone: [204, 158, 82], pat: 'egg', metal: 1, k: 0.84 },         // The Sermon on the Mount: old gold, egg and dart
    { tone: [84, 48, 26], pat: 'wood', line: 1, k: 0.84 },           // The Savior: walnut and gold
    { tone: [146, 108, 64], pat: 'gadroon', metal: 1, k: 0.78 },     // Final Judgement (portrait): dark bronze
    { tone: [96, 26, 22], pat: 'plain', line: 1, k: 0.8 },           // Every Knee (landscape): oxblood lacquer
    { tone: [226, 178, 140], pat: 'ribbon', metal: 1, k: 0.72 },     // Le Cadenas de l'Amour: rose gold ribbon
    { tone: [54, 38, 26], pat: 'reed', line: 1, k: 0.82 },           // Final Judgement (landscape): reeded dark oak
    { tone: [196, 186, 160], pat: 'laurel', metal: 1, k: 0.78 },     // Every Knee (portrait): champagne laurel
    { tone: [236, 190, 96], pat: 'scallop', metal: 1, k: 0.9 },       // Grand Entrance: bright carved gold
    { tone: [92, 62, 38], pat: 'wood', line: 1, k: 0.95 },           // The Royal Hall showpiece: old weathered oak
    { tone: [150, 122, 78], pat: 'lancet', metal: 1, k: 0.9 },        // Notre-Dame de Paris: dark old gold, a row of pointed arches
    { tone: [204, 156, 80], pat: 'vine', metal: 1, velvet: 1, k: 0.95 },  // La Sainte Couronne: worn gold vine and a band of crimson
    { tone: [210, 164, 92], pat: 'vine', metal: 1, ground: [150, 78, 74], k: 0.95 }   // Good Shepherd: a gold flowering vine on old dusty rose
  ];
  function relief(pat, x, v) {                                     // carving height on the main curve, x along the rail 0..512
    const c = (v - 0.42) / 0.44; if (c <= 0 || c >= 1) return 0;
    const cell = (n) => ((x / n) % 1) - 0.5, dome2 = (a, b) => { const q = a * a + b * b; return q < 1 ? Math.sqrt(1 - q) : 0; };
    if (pat === 'acanthus') { const w = 0.48 * Math.sqrt(Math.sin(Math.PI * Math.min(1, c * 0.86 + 0.12))), a = cell(64), q = Math.abs(a) / w; return q < 1 ? Math.sqrt(1 - q * q) * 2.1 - (Math.abs(a) < 0.035 ? 0.7 : 0) + Math.sin(q * 9 + c * 5) * 0.18 : 0; }
    if (pat === 'rope') return Math.abs(Math.sin((x / 64 + c * 0.9) * Math.PI)) * 2.2 * Math.sqrt(Math.sin(c * Math.PI));
    if (pat === 'egg') { const a = cell(64); return Math.max(dome2(a / 0.34, (c - 0.5) / 0.46) * 2.4, Math.abs(a) > 0.44 ? (1 - c) * 1.4 : 0); }
    if (pat === 'gadroon') return Math.sqrt(Math.abs(Math.sin((x / 42.667 + c * 0.35) * Math.PI))) * 1.8 * Math.sqrt(Math.sin(c * Math.PI));
    if (pat === 'ribbon') { const s = Math.sin(x / 128 * TAU), a = (c - 0.5 - s * 0.26) / 0.2, b = (c - 0.5 + s * 0.26) / 0.2; return Math.max(dome2(a, 0), dome2(b, 0) * 0.8) * 1.9; }
    if (pat === 'lancet') { const a = Math.abs(cell(64)), t = c < 0.5 ? 0.38 : 0.38 * Math.sqrt(Math.max(0, 1 - Math.pow((c - 0.5) / 0.44, 1.5))), d = a - t; return c > 0.08 && d < -0.09 ? (a < 0.035 && c < 0.62 ? 1.3 : 0.1) : d < 0 ? 2.3 : 1.1; }   // pointed window arches
    if (pat === 'vine' && KFG.vineRelief) return KFG.vineRelief((x / 256) % 1, c);
    if (pat === 'reed') return Math.abs(Math.sin(c * Math.PI * 5)) * 1.4;
    if (pat === 'laurel') { const s = c < 0.5 ? 1 : -1, a = cell(42.667), e = (c - (s > 0 ? 0.27 : 0.73)) / 0.27; return dome2((a + e * s * 0.24) / 0.36, e) * 2 - (Math.abs(a + e * s * 0.24) < 0.03 ? 0.4 : 0); }
    if (pat === 'scallop') { const a = cell(85.333), rr = Math.hypot(a, (1 - c) * 0.62), th = Math.atan2(a, (1 - c) * 0.62 + 0.001); return rr < 0.5 ? (0.7 + Math.abs(Math.cos(th * 7)) * 1.4) * Math.sqrt(1 - rr * 1.8 > 0 ? 1 - rr * 1.8 : 0) + 0.3 : 0; }
    return 0;
  }
  function frameMaterial(i) {
    const st = FR[i % FR.length], sf = surface('frame' + i, 512, 256, st.metal ? 4 : 1.8, (x, y, c) => {
      const v = 1 - y / 256, bead = st.metal && v > 0.1 && v < 0.24 ? (() => { const a = ((x / 32) % 1) - 0.5, b = (v - 0.17) / 0.14, q = a * a * 4.6 + b * b * 4; return q < 1 ? Math.sqrt(1 - q) * 1.6 : 0; })() : 0;
      const ex = smooth(0.85, 1, x / 512), wr = fbm(x / 60 + i * 7, y / 40, 4) * (1 - ex) + fbm((x - 512) / 60 + i * 7, y / 40, 4) * ex, h = relief(st.pat, x, v) + bead, line = st.line && v > 0.04 && v < 0.2, side = smooth(0.77, 0.86, v);
      let [r, g, b] = line ? [212, 168, 92] : st.tone; if (!st.metal && !line && st.pat !== 'plain') { const gr = noise(x / 64 + i, y / 3.2) - 0.5; r *= 1 + gr * 0.5; g *= 1 + gr * 0.5; b *= 1 + gr * 0.45; }
      const cloth = st.velvet ? smooth(0.25, 0.27, v) * smooth(0.42, 0.4, v) : 0; r += (64 - r) * cloth; g += (9 - g) * cloth; b += (14 - b) * cloth;
      if (st.ground) { const q = smooth(0.9, 0.3, h) * smooth(0.25, 0.28, v) * (1 - smooth(0.56, 0.62, wr)); r += (st.ground[0] - r) * q; g += (st.ground[1] - g) * q; b += (st.ground[2] - b) * q; }   // old paint left between the carving
      const k = (1 - side * 0.68) * (1 - Math.max(0, (st.metal ? smooth(0.9, 0, h) * 0.36 : 0.04) + (wr - 0.45) * 0.4));
      c[0] = r * k; c[1] = g * k; c[2] = b * k; c[3] = h + noise(x / 2.3, y / 2.1) * 0.05; c[4] = (st.metal ? 0.36 : line ? 0.34 : i === 11 ? 0.62 : 0.3) + (wr - 0.45) * 0.36 + side * 0.4;
    });
    return mat(Object.assign(maps(sf, 1, 1), { roughness: 1, metalness: st.metal ? 0.9 : 0.2, envMapIntensity: st.metal ? 1.5 : 1.1 }));
  }
  const blob = T.blobTex();
  function frame(g, W, H, cy, i) {
    const k = FR[i % FR.length].k, w = 0.23 * k, back = new THREE.Group(); g.add(back);
    const f = add(rectangle(T.FRAME_P.map((p) => [p[0] * k, p[1] * k]), W, H, 1 / (0.62 * k)), frameMaterial(i), 0, cy, 0, g); f.castShadow = true;
    const ring = (o1, o2, d) => { const s = new THREE.Shape(); s.moveTo(-W / 2 - o1, -H / 2 - o1); s.lineTo(W / 2 + o1, -H / 2 - o1); s.lineTo(W / 2 + o1, H / 2 + o1); s.lineTo(-W / 2 - o1, H / 2 + o1); s.lineTo(-W / 2 - o1, -H / 2 - o1); const q = new THREE.Path(); q.moveTo(-W / 2 - o2, -H / 2 - o2); q.lineTo(-W / 2 - o2, H / 2 + o2); q.lineTo(W / 2 + o2, H / 2 + o2); q.lineTo(W / 2 + o2, -H / 2 - o2); q.lineTo(-W / 2 - o2, -H / 2 - o2); s.holes.push(q); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
    const b1 = add(ring(w - 0.004, 0.004, 0.034), raw, 0, cy, -0.034, back); b1.castShadow = true;     // back of the frame
    add(ring(0, -0.075, 0.014), raw, 0, cy, -0.042, back);                                           // stretcher
    add(new THREE.BoxGeometry(W > H ? 0.06 : W, W > H ? H : 0.06, 0.014), raw, 0, cy, -0.034, back);
    const s = add(new THREE.PlaneGeometry(W * 0.95, 1.7), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.55 }), 0, 0.005, -0.5, g); s.rotation.x = -Math.PI / 2;
  }

  /* ---------- Walnut double doors for an arched opening: d is { x, w, h }, L the depth of the room ---------- */
  let doorWood = null;
  function door(d, L) {
    const oak = doorWood || (doorWood = (() => { const w = wood(true); w.color.setRGB(0.62, 0.55, 0.5); return w; })()), bead = [[0, 0.002], [0.007, 0.016], [0.02, 0.022], [0.032, 0.016], [0.038, 0.002]];
    const g = new THREE.Group(); g.position.set(d.x, 0, -L - 0.3); scene.add(g); const sp = d.h - d.w / 2, top = sp - 0.19 - 0.98, cast = (q) => { q.castShadow = true; return q; };
    const leafS = add(new THREE.ShapeGeometry(archPath(THREE.Shape, d.w, sp), 36), oak, 0, 0, 0, g), u = leafS.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / d.w, u.getY(i) / 1.6);
    add(new THREE.BoxGeometry(0.05, d.h, 0.05), gilt, 0, d.h / 2, 0.01, g); cast(add(new THREE.BoxGeometry(d.w, 0.09, 0.07), stoneTrim, 0, sp, 0.03, g));
    [-1, 1].forEach((k) => {
      [[0.5, 0.62], [0.98 + top / 2, top]].forEach(([y, h]) => { add(rectangle(bead, d.w / 2 - 0.3, h), gilt, k * d.w / 4, y, 0.004, g); add(rectangle(bead.map((p) => [p[0] * 0.5, p[1] * 0.6]), d.w / 2 - 0.46, h - 0.16), gilt, k * d.w / 4, y, 0.004, g); });
      add(new THREE.SphereGeometry(0.036, 16, 10), gilt, k * 0.1, 1.05, 0.05, g); add(new THREE.TorusGeometry(0.058, 0.01, 8, 28), gilt, k * 0.1, 0.99, 0.07, g);
    });
  }

  // Light the gilding and polish with the room itself
  function capture(x, y, z) {
    try {
      const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding }), cc = new THREE.CubeCamera(0.1, 60, rt);
      scene.environment = T.pmrem.fromScene(new THREE.Scene()).texture; cc.position.set(x, y, z); scene.add(cc);
      const fog = scene.fog, near = fog && fog.near, far = fog && fog.far; if (fog) { fog.near = 500; fog.far = 900; } cc.update(renderer, scene); if (fog) { fog.near = near; fog.far = far; } scene.remove(cc);
      scene.environment = T.pmrem.fromCubemap(rt.texture).texture; rt.dispose();
    } catch (e) { /* plain lighting still works */ }
  }
  return { T, V3, V2, TAU, add, merge, batch, gilt, stoneTrim, breccia, slab, marble, wood, linen, raw, brass, heaven, painted, archPath, leaf, capital, lat, baseG, column, sconce, torchere, branches, halo, waxM, flameM, flicker, soft, FR, frameMaterial, frame, door, capture };
};
