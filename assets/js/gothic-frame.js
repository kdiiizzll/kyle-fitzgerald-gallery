/* =====================================================================
   A Gothic frame for one painting: dark carved stone and worn gold, a
   gable with a small rose window, and gargoyles perched at the corners.
   Everything stays outside the edge of the picture.
   Used by halls-room.js for any work with frame: 'gothic'.
   ===================================================================== */
window.KFG = window.KFG || {};
(function () {
  /* ---------- Sculpting: soft solid forms joined like clay, then turned into a surface ---------- */
  const len = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  const cut = (a, b, k) => { const h = Math.max(k - Math.abs(a + b), 0) / k; return Math.max(a, -b) + h * h * k / 4; };
  const ball = (x, y, z, c, r) => len(x - c[0], y - c[1], z - c[2]) - r;
  const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = len(a, b, d), q = len(a / r[0], b / r[1], d / r[2]); return q < 1e-6 ? -Math.min(...r) : k * (k - 1) / q; };
  const limb = (x, y, z, a, b, ra, rb) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
  };
  // A thin sheet of skin stretched over three points
  const sheet = (() => {
    const s = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return (a, b, c, t) => {
      const n = X(s(b, a), s(c, a)), l = len(...n), u = n.map((v) => v / l), sides = [[a, b], [b, c], [c, a]].map(([p, q]) => { const m = X(s(q, p), n), k = len(...m); return [p, m.map((v) => v / k), q]; });
      return (x, y, z) => {
        const p = [x, y, z]; let inside = true;
        for (const [o, m] of sides) if (dot(s(p, o), m) > 0) { inside = false; break; }
        return inside ? Math.abs(dot(s(p, a), u)) - t : Math.min(...sides.map(([o, , q]) => limb(x, y, z, o, q, t, t)));
      };
    };
  })();

  /* The beast's head; mirrored left and right, so q is the distance from the middle */
  function head(q, y, z) {
    let d = egg(q, y, z, [0, 0.8, 0.31], [0.125, 0.108, 0.15]);
    d = join(d, limb(q, y, z, [0, 0.8, 0.4], [0, 0.765, 0.57], 0.088, 0.062), 0.05);         // muzzle
    d = join(d, ball(q, y, z, [0.03, 0.785, 0.6], 0.034), 0.03);                              // nose
    d = join(d, limb(q, y, z, [0.05, 0.74, 0.44], [0.045, 0.725, 0.58], 0.034, 0.03), 0.03);  // lip
    d = join(d, limb(q, y, z, [0.075, 0.72, 0.31], [0.03, 0.605, 0.51], 0.055, 0.034), 0.05); // jaw, hanging open
    d = join(d, limb(q, y, z, [0, 0.61, 0.5], [0, 0.565, 0.53], 0.034, 0.012), 0.03);         // chin tuft
    d = join(d, ball(q, y, z, [0.095, 0.765, 0.37], 0.05), 0.04);                             // cheek
    d = cut(d, egg(q, y, z, [0, 0.683, 0.53], [0.052, 0.05, 0.16]), 0.02);                    // mouth
    d = join(d, limb(q, y, z, [0, 0.655, 0.4], [0, 0.65, 0.555], 0.03, 0.018), 0.015);        // tongue
    d = Math.min(d, limb(q, y, z, [0.046, 0.725, 0.575], [0.043, 0.665, 0.583], 0.016, 0.004), limb(q, y, z, [0.04, 0.63, 0.52], [0.045, 0.685, 0.535], 0.015, 0.004));
    d = cut(d, ball(q, y, z, [0.03, 0.8, 0.632], 0.015), 0.012);                              // nostril
    d = cut(d, ball(q, y, z, [0.074, 0.825, 0.462], 0.036), 0.02);                            // eye socket
    d = Math.min(d, ball(q, y, z, [0.066, 0.822, 0.437], 0.026));
    d = join(d, limb(q, y, z, [0.018, 0.85, 0.475], [0.125, 0.895, 0.385], 0.026, 0.024), 0.025); // brow
    [0.47, 0.51, 0.55].forEach((w) => { d = cut(d, limb(q, y, z, [0, 0.856 - (w - 0.47) * 0.35, w], [0.05, 0.842 - (w - 0.47) * 0.35, w - 0.01], 0.006, 0.004), 0.012); });
    let e = limb(q, y, z, [0.11, 0.84, 0.27], [0.25, 0.95, 0.17], 0.05, 0.008); e = cut(e, limb(q, y, z, [0.13, 0.85, 0.315], [0.235, 0.935, 0.2], 0.034, 0.006), 0.015); d = join(d, e, 0.03); // ear
    d = join(d, limb(q, y, z, [0.06, 0.88, 0.32], [0.092, 0.985, 0.24], 0.034, 0.026), 0.02);  // horn
    return Math.min(d, limb(q, y, z, [0.092, 0.985, 0.24], [0.085, 1.075, 0.12], 0.026, 0.007));
  }
  const W0 = [0.13, 0.62, -0.08], W1 = [0.3, 1.02, -0.2], TIPS = [[0.52, 0.72, -0.26], [0.46, 0.47, -0.25], [0.33, 0.27, -0.22], [0.15, 0.2, -0.2]];
  const skins = TIPS.slice(0, 3).map((t, i) => sheet(W1, t, TIPS[i + 1], 0.0165)).concat(sheet(W0, W1, TIPS[3], 0.0165));
  function beast(x, y, z) {
    const q = Math.abs(x); let d = egg(q, y, z, [0, 0.23, -0.08], [0.19, 0.2, 0.2]);
    let r = egg(q, y, z, [0, 0.47, 0.03], [0.175, 0.23, 0.17]); if (r < 0.05) r += Math.sin((y - q * 0.7) * 78) * 0.006 * clamp((q - 0.03) * 20, 0, 1);  // ribs
    d = join(d, r, 0.08); d = join(d, egg(q, y, z, [0.07, 0.61, 0.04], [0.13, 0.115, 0.13]), 0.06);
    d = join(d, limb(q, y, z, [0, 0.62, 0.08], [0, 0.76, 0.26], 0.115, 0.095), 0.06);          // neck
    d = join(d, limb(q, y, z, [0.15, 0.17, -0.08], [0.255, 0.31, 0.15], 0.12, 0.075), 0.04);   // haunch
    d = join(d, limb(q, y, z, [0.255, 0.3, 0.155], [0.235, 0.075, 0.07], 0.062, 0.04), 0.03); d = join(d, limb(q, y, z, [0.235, 0.05, 0.06], [0.255, 0.04, 0.2], 0.045, 0.038), 0.03);
    d = join(d, limb(q, y, z, [0.17, 0.59, 0.09], [0.21, 0.37, 0.17], 0.075, 0.05), 0.04);     // foreleg
    d = join(d, limb(q, y, z, [0.21, 0.37, 0.17], [0.105, 0.085, 0.31], 0.05, 0.036), 0.03); d = join(d, ball(q, y, z, [0.105, 0.055, 0.33], 0.045), 0.03);
    [-1, 0, 1].forEach((k) => {
      const c = 0.105 + k * 0.035, f = 0.255 + k * 0.036;                                      // toes and claws, gripping the ledge
      d = join(d, limb(q, y, z, [c, 0.055, 0.34], [c + k * 0.008, 0.035, 0.405], 0.021, 0.017), 0.01); d = Math.min(d, limb(q, y, z, [c + k * 0.008, 0.032, 0.405], [c + k * 0.01, -0.035, 0.428], 0.014, 0.004));
      d = join(d, limb(q, y, z, [f, 0.04, 0.2], [f + k * 0.012, 0.028, 0.27], 0.021, 0.017), 0.01); d = Math.min(d, limb(q, y, z, [f + k * 0.012, 0.028, 0.27], [f + k * 0.015, 0.0, 0.305], 0.014, 0.005));
    });
    let w = limb(q, y, z, W0, W1, 0.045, 0.026); w = Math.min(w, limb(q, y, z, W1, [0.315, 1.1, -0.2], 0.022, 0.005));   // folded wings
    TIPS.forEach((t, i) => { if (i < 3) w = join(w, limb(q, y, z, W1, t, 0.022, 0.008), 0.015); }); skins.forEach((s) => { w = join(w, s(q, y, z), 0.02); });
    d = join(d, w, 0.03); return join(d, head(q, y, z), 0.05);
  }
  // A curling leaf bud, for the edges of the gable
  const bud = (x, y, z) => {
    const q = Math.abs(x); let d = limb(q, y, z, [0, -0.02, 0], [0, 0.05, 0.02], 0.022, 0.018); d = join(d, limb(q, y, z, [0, 0.05, 0.02], [0, 0.082, 0.062], 0.02, 0.026), 0.02);
    d = join(d, egg(q, y, z, [0.034, 0.06, 0.045], [0.026, 0.017, 0.03]), 0.012); return join(d, ball(q, y, z, [0, 0.07, 0.088], 0.02), 0.012);
  };

  // Surface of a form: a grid is sampled only near the surface, one point per crossed cell. Hollows are darkened as real carving is.
  function sculpt(f, lo, hi, s) {
    const nx = 2 * Math.ceil(hi[0] / s) + 1, ny = Math.ceil((hi[1] - lo[1]) / s) + 1, nz = Math.ceil((hi[2] - lo[2]) / s) + 1, hx = (nx - 1) / 2, B = 4, at = (i, j, k) => i + nx * (j + ny * k);
    const v = new Float32Array(nx * ny * nz), X = (i) => (i - hx) * s, Y = (j) => lo[1] + j * s, Z = (k) => lo[2] + k * s;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = hx; i < nx; i += B) {
      const c = f(X(i + 1.5), Y(j + 1.5), Z(k + 1.5)), far = Math.abs(c) > s * 7;
      for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) { const d = far ? c : f(X(a), Y(b), Z(c3)); v[at(a, b, c3)] = d; v[at(2 * hx - a, b, c3)] = d; }
    }
    const id = new Int32Array(v.length).fill(-1), P = [], N = [], C = [], U = [], I = [], e = s * 0.7;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let n = 0, x = 0, y = 0, z = 0; const g = (a, b, c) => v[at(i + a, j + b, k + c)], neg = g(0, 0, 0) < 0; let mixed = false;
      for (let c = 1; c < 8; c++) if ((g(c & 1, c >> 1 & 1, c >> 2) < 0) !== neg) { mixed = true; break; } if (!mixed) continue;
      for (let c = 0; c < 8; c++) for (let q = 0; q < 3; q++) { if (c >> q & 1) continue; const o = c | 1 << q, a = g(c & 1, c >> 1 & 1, c >> 2), b = g(o & 1, o >> 1 & 1, o >> 2); if ((a < 0) === (b < 0)) continue; const t = a / (a - b); x += (c & 1) + (q === 0 ? t : 0); y += (c >> 1 & 1) + (q === 1 ? t : 0); z += (c >> 2) + (q === 2 ? t : 0); n++; }
      x = X(i + x / n); y = Y(j + y / n); z = Z(k + z / n);
      let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = len(a, b, c) || 1; a /= l; b /= l; c /= l;
      const ao = clamp(0.5 * f(x + a * 0.04, y + b * 0.04, z + c * 0.04) / 0.04 + 0.5 * f(x + a * 0.11, y + b * 0.11, z + c * 0.11) / 0.11, 0, 1), m = (0.12 + 1.12 * ao * ao) * (0.84 + 0.24 * b);
      id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(a, b, c); C.push(m, m * (0.97 + 0.03 * ao), m * (0.92 + 0.08 * ao)); U.push(x * 1.0 + z * 0.75, y * 1.0 + z * 0.5);
    }
    const quad = (a, b, c, d, flip) => { if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = v[at(i, j, k)] < 0;
      if (o !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
      if (o !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
      if (o !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
    }
    return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), U: new Float32Array(U), I: new Uint32Array(I) };
  }
  const carved = {};
  KFG.carveGargoyle = () => sculpt(beast, [-0.56, -0.05, -0.31], [0.56, 1.13, 0.67], 0.0165);
  // The gargoyle takes a second to carve, so it was carved once and kept (see tools/gargoyle.js). Without that file it is carved here.
  let fetching = null;
  KFG.gothicReady = () => (carved.beast ? Promise.resolve() : fetching || (fetching = Promise.resolve().then(() => fetch('images/carved/gargoyle.bin')).then((r) => {
    if (!r.ok) throw 0; return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }).then((b) => {
    const [n, m] = new Uint32Array(b, 0, 2), q = new Int16Array(b, 8); let at = 0;
    const run = (count, step) => { const o = new Int32Array(count); for (let i = 0; i < count; i++) o[i] = q[at++] + (i < step ? 0 : o[i - step]); return o; };
    const p = run(n * 3, 3), nn = run(n * 3, 3), sh = run(n, 1), ao = run(n, 1), I = new Uint32Array(run(m, 1)), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2);
    for (let i = 0; i < n * 3; i++) { P[i] = p[i] / 20000; N[i] = nn[i] / 10000; }
    for (let i = 0; i < n; i++) { const k = sh[i] / 20000, a = ao[i] / 20000, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; C[i * 3] = k; C[i * 3 + 1] = k * (0.97 + 0.03 * a); C[i * 3 + 2] = k * (0.92 + 0.08 * a); U[i * 2] = x + z * 0.75; U[i * 2 + 1] = y + z * 0.5; }
    carved.beast = { P, N, C, U, I };
  }).catch(() => { fetching = null; })));
  const form = (key, make) => {
    if (KFG.helper) return new THREE.BoxGeometry(1, 1, 1);
    const d = carved[key] || (carved[key] = make()), g = new THREE.BufferGeometry();
    [['position', d.P, 3], ['normal', d.N, 3], ['color', d.C, 3], ['uv', d.U, 2]].forEach(([k, a, n]) => g.setAttribute(k, new THREE.BufferAttribute(a, n))); g.setIndex(new THREE.BufferAttribute(d.I, 1)); return g;
  };

  /* ---------- The frame: the picture is w x h, centred on the group ---------- */
  KFG.gothicFrame = function (T, grp, work, w, h, aged) {
    const { mat, geo, maps, curve, rectangle } = T, X = w / 2, Y = h / 2, RAIL = 0.2, top = Y + RAIL, low = -Y - RAIL, SILL = 0.17, bx = X + RAIL + 0.135, PI = Math.PI;
    // Old Paris limestone: tooled by the mason's chisel, then pitted and streaked by eight centuries of rain
    const SZ = KFG.isPhone && KFG.isPhone() ? 512 : 1024, { surface, noise, fbm, smooth } = T;
    const lime = surface('cathedral', SZ, SZ, SZ / 640, (x, y, o) => {
      const S = 1024 / SZ; x *= S; y *= S; const e = smooth(0.8, 1, x / 1024), d = smooth(0.8, 1, y / 1024), W = (f) => { const a = f(x, y); if (!e && !d) return a; return (a * (1 - e) + (e ? f(x - 1024, y) * e : 0)) * (1 - d) + (d ? (f(x, y - 1024) * (1 - e) + (e ? f(x - 1024, y - 1024) * e : 0)) * d : 0); };
      const broad = W((a, b) => fbm(a / 170 + 9, b / 210 + 4, 5)), rain = W((a, b) => fbm(a / 34 + 50, b / 300 + 20, 4)), tool = W((a, b) => noise((a + b * 0.42) / 7.5 + 80, (b - a * 0.42) / 58 + 80)), pit = W((a, b) => noise(a / 7 + 30, b / 7 + 30)), fine = W((a, b) => noise(a / 2.4, b / 2.4)), worn = smooth(0.42, 0.62, broad);
      const hole = smooth(0.8, 0.9, pit) * smooth(0.5, 0.35, tool * 0.3 + broad * 0.7 + 0.05), k = 0.56 + broad * 0.62 + (rain - 0.45) * 0.5 + (fine - 0.5) * 0.16 + (tool - 0.5) * 0.12 * worn - hole * 0.34, warm = smooth(0.4, 0.66, rain);
      o[0] = (150 + warm * 16) * k; o[1] = (143 + warm * 6) * k; o[2] = (133 - warm * 10) * k; o[3] = (tool * 1.5 * worn + fine * 0.35 + broad * 5 - hole * 2.6) * (SZ / 1024); o[4] = 0.86 + (fine - 0.5) * 0.12;
    });
    const stoneM = mat(Object.assign(maps(lime, 0.7, 0.7), { color: 0xc4bfb6, roughness: 1, metalness: 0, vertexColors: true, envMapIntensity: 0.85 })); stoneM.userData.age = 'stone';
    const goldM = mat({ color: 0xc79a52, roughness: 0.36, metalness: 0.95, vertexColors: true, envMapIntensity: 1.45 }); goldM.userData.age = 'gold';
    const glassM = mat({ color: 0x0b0e14, roughness: 0.28, metalness: 0.1, envMapIntensity: 0.7 });
    const piles = new Map(), v = new THREE.Vector3();
    // Collect parts; colour them by depth (soot in the recesses) and lay the stone texture flat on each face
    const put = (m, g, x, y, z, rz, s, ry) => {
      const c = g.index ? g.toNonIndexed() : g.clone(), M = new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, rz || 0, 'ZYX')), new THREE.Vector3(...(s ? (s.length ? s : [s, s, s]) : [1, 1, 1]))); c.applyMatrix4(M);
      const p = c.attributes.position, n = c.attributes.normal, own = c.attributes.color, col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i += 3) {
        v.set(0, 0, 0); for (let k = 0; k < 3; k++) { v.x += Math.abs(n.getX(i + k)); v.y += Math.abs(n.getY(i + k)); v.z += Math.abs(n.getZ(i + k)); }
        for (let k = i; k < i + 3; k++) {
          const px = p.getX(k), py = p.getY(k), pz = p.getZ(k), a = v.z >= v.x && v.z >= v.y ? [px, py] : v.x > v.y ? [pz + 0.4, py] : [px, pz + 0.7]; uv[k * 2] = a[0] / 0.62; uv[k * 2 + 1] = a[1] / 0.62;
          const deep = clamp((pz - 0.01) / 0.16, 0, 1), q = (own ? own.getX(k) : 1) * (0.74 + 0.26 * Math.sqrt(deep)) * (0.84 + 0.16 * n.getY(k)) * (0.62 + 0.72 * T.fbm(px * 2.6 + 40, py * 1.5 + pz * 3 + 40, 3)); col[k * 3] = q; col[k * 3 + 1] = q; col[k * 3 + 2] = q;
        }
      }
      c.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); c.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!piles.has(m)) piles.set(m, []); piles.get(m).push(c);
    };
    const show = (g, m, shadow) => { const o = new THREE.Mesh(geo(g), m); o.castShadow = shadow !== false; o.receiveShadow = true; o.userData.work = work; grp.add(o); return o; };
    const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), slab = (s, d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!b, bevelThickness: b || 0, bevelSize: b || 0, bevelOffset: -(b || 0), bevelSegments: 2, curveSegments: 10 });
    const block = (x0, x1, y0, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0); return s; };
    const lancet = (x, y, a, up) => { const p = new THREE.Path(); p.moveTo(x - a / 2, y); p.lineTo(x - a / 2, y + up); p.absarc(x + a / 2, y + up, a, PI, PI * 2 / 3, true); p.absarc(x - a / 2, y + up, a, PI / 3, 0, true); p.lineTo(x + a / 2, y); p.lineTo(x - a / 2, y); return p; };
    const quatrefoil = (x, y, a) => { const p = new THREE.Path(); p.moveTo(x + a, y - a); p.absarc(x + a, y, a, -PI / 2, PI / 2, false); p.absarc(x, y + a, a, 0, PI, false); p.absarc(x - a, y, a, PI / 2, PI * 1.5, false); p.absarc(x, y - a, a, PI, PI * 2, false); return p; };
    const round = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, PI * 2, true); return p; };

    // Moulding: a slim gold bead by the picture, then a deep stone hollow set with small gold flowers
    put(goldM, rectangle([[0, 0.028], ...curve([[0.002, 0.036], [0.013, 0.05], [0.026, 0.04]], 6), [0.028, 0.026]], w, h));
    put(stoneM, rectangle([[0.026, 0.026], ...curve([[0.03, 0.05], [0.042, 0.062], [0.054, 0.052]], 6), ...curve([[0.056, 0.04], [0.082, 0.026], [0.112, 0.05], [0.128, 0.11]], 12), ...curve([[0.13, 0.12], [0.15, 0.148], [0.174, 0.138]], 7), [0.18, 0.12], [RAIL, 0.115], [RAIL, 0]], w, h));
    const petal = new THREE.SphereGeometry(0.021, 12, 8).scale(1, 0.7, 0.55), heart = new THREE.SphereGeometry(0.011, 10, 8), sepal = new THREE.SphereGeometry(0.021, 10, 6).scale(1, 0.3, 0.4);
    const flower = (x, y) => { for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; put(goldM, petal, x + Math.cos(a) * 0.0195, y + Math.sin(a) * 0.0195, 0.054, a, [1, 1, 1]); put(goldM, sepal, x + Math.cos(a + PI / 4) * 0.022, y + Math.sin(a + PI / 4) * 0.022, 0.046, a + PI / 4); } put(goldM, heart, x, y, 0.066); };
    const off = 0.086, across = Math.round(w / 0.145), upright = Math.round(h / 0.145);
    for (let i = 0; i < across; i++) [-1, 1].forEach((k) => flower(-X + (i + 0.5) * w / across, k * (Y + off))); for (let i = 0; i < upright; i++) [-1, 1].forEach((k) => flower(k * (X + off), -Y + (i + 0.5) * h / upright));

    // Buttresses with sunk lancets, stepping in as they rise to a ledge for the gargoyles
    const foot = low - SILL, mid = -Y * 0.1, head_ = top - 0.13;
    [-1, 1].forEach((k) => {
      const x = k * bx, stage = (y0, y1, a, d) => { put(stoneM, box(a - 0.02, y1 - y0, d - 0.04), x, (y0 + y1) / 2, (d - 0.04) / 2); const s = block(-a / 2, a / 2, y0, y1), n = 2, u = (y1 - y0) / n; for (let i = 0; i < n; i++) s.holes.push(lancet(0, y0 + i * u + 0.06, a - 0.12, u - 0.12 - (a - 0.12) * 0.87)); put(stoneM, slab(s, 0.034, 0.007), x, 0, d - 0.04);
        for (let i = 0; i < n; i++) { const A = a - 0.12, yb = y0 + i * u + 0.06, up = u - 0.12 - A * 0.87, q = A / 2, f = new THREE.TorusGeometry(q * 0.5, 0.0058, 6, 14, PI);      // two slender lights under a small rose
          put(stoneM, new THREE.CylinderGeometry(0.0062, 0.0062, up - 0.01, 8), x, yb + up / 2, d - 0.028); [-1, 1].forEach((j) => { put(stoneM, f, x + j * q * 0.5, yb + up - 0.012, d - 0.028); put(stoneM, new THREE.CylinderGeometry(0.0062, 0.0062, up - 0.01, 8), x + j * (q - 0.003), yb + up / 2, d - 0.026); });
          put(stoneM, new THREE.TorusGeometry(q * 0.36, 0.0062, 6, 20), x, yb + up + q * 0.62, d - 0.027); for (let j = 0; j < 4; j++) put(stoneM, new THREE.SphereGeometry(0.0062, 8, 6), x + Math.cos(j * PI / 2 + PI / 4) * q * 0.27, yb + up + q * 0.62 + Math.sin(j * PI / 2 + PI / 4) * q * 0.27, d - 0.027); put(goldM, new THREE.SphereGeometry(0.0062, 8, 6), x, yb + up + q * 0.62, d - 0.026); }
        [-1, 1].forEach((j) => { const r = 0.0135, sx = x + j * (a / 2 - 0.002), top_ = y1 - 0.05; put(stoneM, new THREE.CylinderGeometry(r, r, top_ - y0 - 0.05, 14), sx, (y0 + 0.05 + top_) / 2, d - 0.008); put(stoneM, new THREE.LatheGeometry([[r * 0.9, 0], [r * 1.5, 0.006], [r * 1.1, 0.013], [r * 1.5, 0.028], [r * 2.1, 0.044], [r * 2.1, 0.054], [0, 0.054]].map((p) => new THREE.Vector2(...p)), 14), sx, top_ - 0.004, d - 0.008); put(stoneM, new THREE.LatheGeometry([[r * 2, 0], [r * 2, 0.014], [r * 1.4, 0.022], [r * 1.7, 0.034], [r, 0.05]].map((p) => new THREE.Vector2(...p)), 14), sx, y0, d - 0.008); });
      };
      stage(foot, mid - 0.05, 0.27, 0.2); stage(mid + 0.05, head_, 0.23, 0.165);
      const slope = new THREE.CylinderGeometry(0.1626, 0.195, 0.1, 4, 1).rotateY(PI / 4); put(stoneM, slope, x, mid, 0.1, 0, [1, 1, 0.8]); put(stoneM, box(0.3, 0.025, 0.225), x, mid - 0.055, 0.112);
      [[0.25, 0.2, 0.045], [0.31, 0.29, 0.04], [0.37, 0.4, 0.05]].reduce((y, [a, d, t]) => { put(stoneM, slab(block(-a / 2, a / 2, 0, t), d, 0.01), x, y, 0); return y + t; }, head_); put(goldM, box(0.374, 0.01, 0.404), x, head_ + 0.09, 0.202);
      put(stoneM, slab(block(-0.16, 0.16, 0, 0.045), 0.23, 0.01), x, foot - 0.04, 0); put(stoneM, new THREE.CylinderGeometry(0.17, 0.045, 0.11, 4, 1).rotateY(PI / 4), x, foot - 0.095, 0.07, 0, [1, 1, 0.9]); put(goldM, new THREE.SphereGeometry(0.02, 10, 8), x, foot - 0.155, 0.07);
    });

    // Sill with a row of quatrefoils
    const sw = 2 * (X + RAIL), sill = block(-sw / 2, sw / 2, low - SILL, low), nq = Math.round(sw / 0.185); for (let i = 0; i < nq; i++) sill.holes.push(quatrefoil(-sw / 2 + (i + 0.5) * sw / nq, low - SILL / 2, 0.028));
    for (let i = 0; i < nq; i++) { const qx = -sw / 2 + (i + 0.5) * sw / nq, qy = low - SILL / 2; for (let j = 0; j < 4; j++) put(goldM, petal, qx + Math.cos(j * PI / 2) * 0.021, qy + Math.sin(j * PI / 2) * 0.021, 0.084, j * PI / 2, 1.05); put(goldM, heart, qx, qy, 0.094, 0, 1.2); }
    put(stoneM, box(sw, SILL, 0.08), 0, low - SILL / 2, 0.04); put(stoneM, slab(sill, 0.035, 0.006), 0, 0, 0.08); put(stoneM, box(sw, 0.022, 0.15), 0, low - SILL - 0.008, 0.075); put(goldM, box(sw, 0.009, 0.128), 0, low - 0.012, 0.064);

    // Gable with a rose window
    const GB = 0.72, GH = 0.86, side = len(GB, GH), rin = GB * 2 * GH / (GB * 2 + side * 2), cy = top + 0.03 + rin, R = rin - 0.085, tilt = Math.atan2(GH, GB), tri = (z) => { const s = new THREE.Shape(); s.moveTo(-GB - z, top); s.lineTo(GB + z, top); s.lineTo(0, top + GH + z); s.lineTo(-GB - z, top); return s; };
    const gable = tri(0); gable.holes.push(round(0, cy, R), round(-0.47, top + 0.1, 0.052), round(0.47, top + 0.1, 0.052), round(0, top + GH * 0.8, 0.036)); put(stoneM, slab(gable, 0.06, 0.008), 0, 0, 0.03);
    show(new THREE.ShapeGeometry(tri(-0.03)), glassM, false).position.z = 0.022;
    // Old glass in the rose: deep blue and ruby, only just catching the light
    { const [gc, q] = T.canvas(512, 512), cols = [['#16264f', '#5c1420'], ['#1c3566', '#7a1c22'], ['#122042', '#8a6420']]; q.fillStyle = '#0a0c12'; q.fillRect(0, 0, 512, 512); q.translate(256, 256);
      [[250, 24, 176], [172, 12, 92], [88, 12, 40]].forEach(([r1, n, r0], ring) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2; q.beginPath(); q.arc(0, 0, r1, a + 0.012, b - 0.012); q.arc(0, 0, r0 + 4, b - 0.012, a + 0.012, true); q.fillStyle = cols[ring][i % 2]; q.fill(); for (let j = 0; j < 7; j++) { const r = r0 + (r1 - r0) * T.hash(i * 9 + j, ring), t = a + (b - a) * T.hash(j, i + ring * 40), z = 5 + 9 * T.hash(i, j + 7); q.beginPath(); q.moveTo(Math.cos(t) * r, Math.sin(t) * r); q.lineTo(Math.cos(t + 0.05) * (r + z), Math.sin(t + 0.05) * (r + z)); q.lineTo(Math.cos(t - 0.05) * (r + z * 0.6), Math.sin(t - 0.05) * (r + z * 0.6)); q.fillStyle = ['rgba(120,160,220,0.3)', 'rgba(230,150,60,0.28)', 'rgba(0,0,0,0.35)'][j % 3]; q.fill(); } } });
      const t = T.tex(gc), rose = show(new THREE.CircleGeometry(R + 0.01, 48), mat({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.16, color: 0x8a8a8a, roughness: 0.2, envMapIntensity: 0.9 }), false); rose.position.set(0, cy, 0.034); }
    const hoop = (r, t, n) => new THREE.TorusGeometry(r, t, 12, n || 72); put(stoneM, hoop(R, 0.024), 0, cy, 0.092); put(goldM, hoop(R + 0.034, 0.008), 0, cy, 0.096); put(stoneM, hoop(0.07, 0.014, 28), 0, cy, 0.075); put(goldM, new THREE.SphereGeometry(0.026, 14, 8), 0, cy, 0.075, 0, [1, 1, 0.6]);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * PI * 2, r = R - 0.034; put(stoneM, new THREE.TorusGeometry(0.0145, 0.005, 6, 14), Math.cos(a) * r, cy + Math.sin(a) * r, 0.076); }   // a ring of small foils
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, r = (R - 0.05) * 0.58; put(stoneM, new THREE.TorusGeometry(r * Math.tan(PI / 12), 0.006, 6, 12, PI), Math.cos(a + PI / 12) * r, cy + Math.sin(a + PI / 12) * r, 0.068, a + PI / 12 - PI / 2); put(goldM, new THREE.SphereGeometry(0.0085, 8, 6), Math.cos(a) * r, cy + Math.sin(a) * r, 0.08); }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI * 2, r0 = 0.08, r1 = R - 0.05, am = a + PI / 12, half = r1 * Math.tan(PI / 12); put(stoneM, new THREE.CylinderGeometry(0.0085, 0.0085, r1 - r0, 7), Math.cos(a) * (r0 + r1) / 2, cy + Math.sin(a) * (r0 + r1) / 2, 0.07, a - PI / 2);
      put(stoneM, new THREE.TorusGeometry(half, 0.0085, 6, 12, PI), Math.cos(am) * r1 * 0.97, cy + Math.sin(am) * r1 * 0.97, 0.07, am - PI / 2);
    }
    const leafBud = form('bud', () => sculpt(bud, [-0.08, -0.05, -0.035], [0.08, 0.12, 0.13], 0.0085));
    [-1, 1].forEach((k) => {                                            // sloping coping, a gold line and leaf buds along it
      const ux = -k * Math.cos(tilt), uy = Math.sin(tilt), nx = k * Math.sin(tilt), ny = Math.cos(tilt), rz = k > 0 ? -tilt : tilt, mx = k * GB / 2, my = top + GH / 2;
      put(stoneM, box(side + 0.05, 0.05, 0.15), mx + nx * 0.02, my + ny * 0.02, 0.075, rz); put(goldM, box(side, 0.009, 0.012), mx - nx * 0.022, my - ny * 0.022, 0.1, rz);
      for (let i = 0; i < 7; i++) { const t = (i + 0.7) / 7.4 * side; put(stoneM, leafBud, k * GB + ux * t + nx * 0.045, top + uy * t + ny * 0.045, 0.07, rz, [1.05, 1.05, 1.05]); }
      // Pinnacles and a pierced parapet between gable and gargoyle
      const px = k * (GB + 0.09), spire = (y, r, q) => put(stoneM, new THREE.CylinderGeometry(0.004, r, q, 4, 1).rotateY(PI / 4), px, y + q / 2, 0.07);
      put(stoneM, box(0.1, 0.42, 0.1), px, top + 0.21, 0.07); put(stoneM, box(0.13, 0.022, 0.13), px, top + 0.43, 0.07); put(stoneM, box(0.13, 0.022, 0.13), px, top + 0.2, 0.07); spire(top + 0.44, 0.075, 0.36); put(goldM, new THREE.SphereGeometry(0.017, 10, 8), px, top + 0.81, 0.07);
      for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j += 2) put(stoneM, leafBud, px + j * (0.045 - i * 0.013), top + 0.5 + i * 0.09, 0.07, -j * 1.15, 0.42);
      const a0 = GB + 0.14, a1 = bx - 0.17, s = block(a0, a1, top, top + 0.24), n = Math.max(1, Math.round((a1 - a0) / 0.095)), u = (a1 - a0) / n; for (let i = 0; i < n; i++) s.holes.push(lancet(a0 + (i + 0.5) * u, top + 0.03, u * 0.62, 0.09));
      put(stoneM, slab(s, 0.045, 0.005), 0, 0, 0.045, 0, [k, 1, 1]); put(stoneM, box(a1 - a0, 0.025, 0.09), k * (a0 + a1) / 2, top + 0.25, 0.066);
    });
    // Finial
    const tip = top + GH + 0.02; put(stoneM, new THREE.CylinderGeometry(0.022, 0.034, 0.16, 8), 0, tip + 0.05, 0.075); for (let i = 0; i < 4; i++) put(stoneM, leafBud, 0, tip + 0.09, 0.075, 0, 0.95, i * PI / 2 + PI / 4); put(goldM, new THREE.SphereGeometry(0.03, 12, 10), 0, tip + 0.18, 0.075, 0, [1, 1.35, 1]);

    piles.forEach((list, m) => {
      const n = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
      [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]].forEach(([k, z]) => { const all = new Float32Array(n * z); let at = 0; list.forEach((g) => { all.set(g.attributes[k].array, at); at += g.attributes[k].array.length; }); out.setAttribute(k, new THREE.BufferAttribute(all, z)); }); show(out, m);
    });

    // Gargoyles at the top corners, looking out and away from the picture
    const beastM = stoneM.clone(); beastM.side = THREE.DoubleSide; T.keep && T.keep(beastM);
    const gar = form('beast', KFG.carveGargoyle);
    [-1, 1].forEach((k) => {
      const g = show(gar, beastM); g.position.set(k * (bx + 0.01), head_ + 0.135, 0.2); g.rotation.set(0.06, k * 0.5, 0); g.scale.set(k * 0.58, 0.58, 0.58);
    });
    return { fw: RAIL, plate: low - SILL - 0.13, rise: 1.8 };
  };
})();
