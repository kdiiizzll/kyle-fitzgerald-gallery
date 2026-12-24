/* =====================================================================
   Carving and ageing, shared by every picture frame.
   KFG.carving(T) gives:
     skin     colour, relief and polish drawn from one height function
     rail     a mitred moulding with that same carving truly raised
     corner   a carved acanthus leaf to cover each mitre
   KFG.patina ages a finished frame by its own shape: grime gathers in the
   hollows, and the edges that hands and dusters reach are rubbed.
   ===================================================================== */
window.KFG = window.KFG || {};
(function () {
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = THREE.Vector3;
  const small = () => KFG.isPhone ? KFG.isPhone() : innerWidth < 760;

  KFG.carving = function (T) {
    const { canvas, geo, fbm, noise, smooth } = T, cache = KFG.surfaces = KFG.surfaces || {};

    /* height(t, v) in metres: t runs 0..1 along one repeat, v 0..1 across the moulding.
       paint(o, t, v, h, hollow, wear, x, y) fills o = [r, g, b, roughness, metal]; hollow is above 0 in recesses, below 0 on crests. */
    function skin(key, W, H, len, wide, height, paint) {
      if (cache[key]) return cache[key];
      const h = new Float32Array(W * H), soft = new Float32Array(W * H), tmp = new Float32Array(W * H);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) h[i] = height((x + 0.5) / W, 1 - (y + 0.5) / H);
      const rx = Math.max(1, Math.round(0.011 / len * W)), ry = Math.max(1, Math.round(0.011 / wide * H));
      for (let y = 0; y < H; y++) { let s = 0; const r = y * W; for (let k = -rx; k <= rx; k++) s += h[r + (k + W * 4) % W]; for (let x = 0; x < W; x++) { tmp[r + x] = s / (2 * rx + 1); s += h[r + (x + rx + 1) % W] - h[r + (x - rx + W * 4) % W]; } }
      for (let x = 0; x < W; x++) { let s = 0; const g = (y) => tmp[clamp(y, 0, H - 1) * W + x]; for (let k = -ry; k <= ry; k++) s += g(k); for (let y = 0; y < H; y++) { soft[y * W + x] = s / (2 * ry + 1); s += g(y + ry + 1) - g(y - ry); } }
      const make = () => { const [c, g] = canvas(W, H); return [c, g, g.createImageData(W, H)]; }, [cc, cg, ci] = make(), [nc, ng, ni] = make(), [rc, rg, ri] = make();
      const gx = W / len / 2, gy = H / wide / 2, o = [0, 0, 0, 0, 1];
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const p = i * 4, e = smooth(0.85, 1, x / W), wear = fbm(x / 60, y / 44, 4) * (1 - e) + fbm((x - W) / 60, y / 44, 4) * e;
        const nx = (h[y * W + (x + W - 1) % W] - h[y * W + (x + 1) % W]) * gx, ny = (h[Math.min(H - 1, y + 1) * W + x] - h[Math.max(0, y - 1) * W + x]) * gy, k = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        ni.data[p] = (nx * k * 0.5 + 0.5) * 255; ni.data[p + 1] = (ny * k * 0.5 + 0.5) * 255; ni.data[p + 2] = (k * 0.5 + 0.5) * 255; ni.data[p + 3] = 255;
        paint(o, (x + 0.5) / W, 1 - (y + 0.5) / H, h[i], (soft[i] - h[i]) / 0.004, wear, x, y);
        ci.data[p] = o[0]; ci.data[p + 1] = o[1]; ci.data[p + 2] = o[2]; ci.data[p + 3] = 255;
        ri.data[p] = 255; ri.data[p + 1] = clamp(o[3], 0, 1) * 255; ri.data[p + 2] = clamp(o[4], 0, 1) * 255; ri.data[p + 3] = 255;
      }
      cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0); rg.putImageData(ri, 0, 0);
      return (cache[key] = { color: cc, normal: nc, rough: rc });
    }

    /* The moulding around a w x h picture. P is the profile [out, up]; a whole number of repeats fits every side. */
    function rail(P, w, h, len, height, step) {
      const pos = [], nor = [], uv = [], idx = [], res = (step || 0.0065) * (small() ? 1.8 : 1), seg = [], run = [0];
      for (let i = 0; i < P.length - 1; i++) { const a = P[i + 1][0] - P[i][0], b = P[i + 1][1] - P[i][1], l = Math.hypot(a, b) || 1e-6; seg.push([b / l, -a / l]); run.push(run[i] + l); }
      const all = run[run.length - 1], out = seg.map((s) => [-s[0], -s[1]]);           // out: the way each face looks, [away from the picture, away from the wall]
      const at = P.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i)]; if (a[0] * b[0] + a[1] * b[1] < 0.35) return null; const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; });
      const rows = [];                                                                   // [out, up, normal out, normal up, v, starts a new face]
      for (let i = 0; i < P.length - 1; i++) {
        const l = run[i + 1] - run[i], n = height ? Math.max(1, Math.round(l / res)) : 1, na = at[i] || out[i], nb = at[i + 1] || out[i];
        for (let k = (i && at[i]) ? 1 : 0; k <= n; k++) { const f = k / n, x = na[0] + (nb[0] - na[0]) * f, y = na[1] + (nb[1] - na[1]) * f, m = Math.hypot(x, y) || 1; rows.push([P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, x / m, y / m, (run[i] + l * f) / all, k === 0]); }
      }
      const mid = P[P.length - 1][0] / 2;
      [[w / 2, h / 2, 1, 0, 0, 1], [w / 2, h / 2, 1, 0, 0, -1], [h / 2, w / 2, 0, 1, 1, 0], [h / 2, w / 2, 0, 1, -1, 0]].forEach(([half, off, ax, ay, bx, by]) => {
        const full = 2 * (half + mid), n = Math.max(1, Math.round(full / len)), cell = full / n, N = height ? Math.max(8, Math.round(full / res)) : 1, base = pos.length / 3;
        rows.forEach(([o, u, no, nu, v]) => {
          for (let j = 0; j <= N; j++) {
            const e = half + o, s = -e + 2 * e * j / N, t = s / cell + (n % 2 ? 0.5 : 0), d = height ? height(((t % 1) + 1) % 1, v) * smooth(0, 0.02, e - Math.abs(s)) : 0, q = off + o + no * d;
            pos.push(ax * s + bx * q, ay * s + by * q, u + nu * d); nor.push(bx * no, by * no, nu); uv.push(t, v);
          }
        });
        const flip = ax * by - ay * bx > 0;
        for (let r = 0; r < rows.length - 1; r++) { if (rows[r + 1][5]) continue; for (let j = 0; j < N; j++) { const a = base + r * (N + 1) + j, b = a + N + 1; if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
    }

    /* An acanthus leaf one unit long, growing up from the origin: lobed, veined and curling over at the tip */
    let leafG = null;
    function acanthus() {
      if (leafG) return leafG;
      const N = small() ? 22 : 36, M = small() ? 30 : 52, pos = [], uv = [], idx = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
        const u = i / N * 2 - 1, v = j / M, a = Math.abs(u), lobe = Math.abs(Math.sin(v * PI * 4.5 + 0.35)), wd = 0.4 * Math.pow(Math.sin(PI * clamp(0.1 + v * 0.89, 0, 1)), 0.62) * (0.66 + 0.34 * Math.sqrt(lobe));
        const y = v + a * a * 0.1 * lobe * (1 - v), ray = Math.cos((v * 4.5 - a * 0.85) * TAU), rib = Math.exp(-a * a * 130);
        const z = 0.05 + 0.24 * Math.sin(v * PI * 0.86) * (1 - 0.55 * a * a) + ray * 0.026 * a * (1 - a * 0.4) + rib * 0.036 - 0.03 * Math.exp(-Math.pow(a - 0.17, 2) * 420) - 0.07 * Math.pow(a, 6);
        const c = clamp((v - 0.8) / 0.2, 0, 1); pos.push(u * wd, y - c * c * 0.13, z + Math.sin(c * PI * 0.8) * 0.085); uv.push(i / N, v);
        if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return (leafG = g);
    }
    /* Leaves over all four mitres: one pointing out, two running along the rails, and a small boss where they meet.
       at: distance of the mitre's middle from the picture; z: how far off the wall; s: length of the leaves */
    function corners(w, h, at, z, s) {
      const list = [], add = (g, x, y, zz, r, k) => { const c = g.toNonIndexed(); c.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, r)), Array.isArray(k) ? new V3(...k) : new V3(k, k, k))); list.push(c); }, boss = new THREE.SphereGeometry(1, 18, 12);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => {
        const x = a * (w / 2 + at), y = b * (h / 2 + at), out = Math.atan2(-a, b), dx = -a * Math.SQRT1_2, dy = -b * Math.SQRT1_2, q = at * 0.72;
        [PI * 0.75, -PI * 0.75].forEach((r) => add(acanthus(), x, y, z - s * 0.03, out + r, [s * 0.9, s * 1.12, s * 0.62]));
        add(acanthus(), x + dx * q, y + dy * q, z, out, [s * 0.92, s * 0.98, s * 0.72]); add(boss, x + dx * q, y + dy * q, z + s * 0.03, 0, [s * 0.1, s * 0.1, s * 0.08]);
      });
      return merge(list);
    }
    const merge = (list) => {
      const g = new THREE.BufferGeometry(); [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, n]) => { const all = new Float32Array(list.reduce((a, q) => a + q.attributes[k].array.length, 0)); let i = 0; list.forEach((q) => { all.set(q.attributes[k].array, i); i += q.attributes[k].array.length; }); g.setAttribute(k, new THREE.BufferAttribute(all, n)); }); return g;
    };

    /* ---------- Patterns: height 0..1, x counts single motifs along the rail, c runs 0..1 across the band ---------- */
    const dome = (a, b) => { const q = a * a + b * b; return q < 1 ? Math.sqrt(1 - q) : 0; }, cell = (x) => ((x % 1) + 1) % 1 - 0.5;
    const leaf = (a, c) => {                                          // one upright leaf with lobes, a rib and veins
      const lobe = Math.abs(Math.sin(c * PI * 3.5 + 0.5)), w = 0.5 * Math.pow(Math.sin(PI * clamp(c * 0.86 + 0.13, 0, 1)), 0.55) * (0.74 + 0.26 * Math.sqrt(lobe)), q = Math.abs(a) / w; if (q >= 1) return 0;
      return clamp(Math.pow(1 - Math.pow(q, 3), 0.5) * (0.52 + 0.34 * Math.sin(PI * c)) + 0.1 * Math.cos((c * 3.5 - q * 0.75) * TAU) * q + 0.2 * Math.exp(-q * q * 60) - 0.12 * Math.exp(-Math.pow(q - 0.24, 2) * 160), 0.04, 1);
    };
    const PAT = {
      acanthus: (x, c) => Math.max(leaf(cell(x), c), leaf(cell(x + 0.5), c * 1.12 + 0.02) * 0.4),
      rope: (x, c) => { const f = cell(x + c * 0.9) * 2; return Math.sqrt(Math.max(0, 1 - f * f)) * Math.sqrt(Math.sin(c * PI)) * (0.93 + 0.07 * Math.cos(f * 14)); },
      egg: (x, c) => {
        const a = cell(x), b = c - 0.5, e = dome(a / 0.27, b / 0.4), r = Math.hypot(a / 0.27, (b - 0.03) / 0.4), shell = Math.exp(-Math.pow((r - 1.28) * 7, 2)) * (c < 0.93 ? 0.62 : 0.2), d = 0.5 - Math.abs(a), dart = d < 0.05 * (1.2 - c) ? 0.75 * (1 - d / (0.05 * (1.2 - c))) : 0; return Math.max(e, shell, dart);
      },
      gadroon: (x, c) => { const f = cell(x + c * 0.4) * 2, e = Math.sqrt(Math.sin(c * PI)); return Math.pow(Math.max(0, 1 - f * f), 0.42) * e * (0.7 + 0.3 * c); },
      ribbon: (x, c) => {                                              // two ribbons winding round each other, a small flower in each eye
        const s = Math.sin(x * TAU), k = Math.cos(x * TAU), w = 0.17, band = (y) => { const q = Math.abs(c - 0.5 - y) / w; return q < 1 ? 0.62 + 0.2 * Math.sqrt(1 - q * q) - (q > 0.7 && q < 0.8 ? 0.16 : 0) : 0; }, A = band(s * 0.27), B = band(-s * 0.27);
        const f = cell(x * 2 + 0.0), r = Math.hypot(f * 0.62, c - 0.5), th = Math.atan2(c - 0.5, f * 0.62), eye = r < 0.13 ? (r < 0.035 ? 0.85 : 0.35 + 0.3 * Math.abs(Math.cos(th * 2.5))) : 0; return Math.max(A && B ? (k > 0 ? A : B) : A || B, eye);
      },
      lancet: (x, c) => { const a = Math.abs(cell(x)), t = c < 0.5 ? 0.38 : 0.38 * Math.sqrt(Math.max(0, 1 - Math.pow((c - 0.5) / 0.44, 1.5))), d = a - t; return c > 0.08 && d < -0.09 ? (a < 0.035 && c < 0.62 ? 0.62 : 0.06) : d < 0 ? 1 : 0.5; },
      vine: (x, c) => (KFG.vineRelief ? KFG.vineRelief(((x % 1) + 1) % 1, c) / 2.6 : 0),
      reed: (x, c) => { const f = ((c * 5) % 1) * 2 - 1; return Math.sqrt(1 - f * f); },
      laurel: (x, c) => {                                              // paired leaves with berries
        let h = 0; [[0.27, 1], [0.73, -1]].forEach(([y, s]) => { [0, 0.5].forEach((o) => { const e = (c - y) / 0.25, a = cell(x + o) + e * s * 0.2, w = 0.3 * (1 - Math.pow(Math.abs(e), 2)); if (w > 0) { const q = Math.abs(a) / w; if (q < 1) h = Math.max(h, Math.sqrt(1 - q * q) * (o ? 0.62 : 0.9) + (q < 0.12 ? 0.1 : 0)); } }); }); return Math.max(h, dome(cell(x) / 0.13, (c - 0.5) / 0.09) * 0.8);
      },
      scallop: (x, c) => { const a = cell(x), r = Math.hypot(a, (1 - c) * 0.62), th = Math.atan2(a, (1 - c) * 0.62 + 0.001); return r < 0.49 ? (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(th * 5.5)), 0.7)) * Math.sqrt(Math.max(0, 1 - Math.pow(r / 0.49, 5))) * (0.45 + r * 1.1) : 0.05; },
      ripple: (x, c) => (0.5 + 0.5 * Math.cos(x * TAU + Math.sin(c * PI) * 0.4)) * Math.pow(Math.sin(PI * c), 0.3),
      wood: () => 0, plain: () => 0
    };
    const beads = (x, v, y, r) => { const q = dome(cell(x) / 0.44, (v - y) / r); return q; };
    const dress = (s, more) => { const m = T.maps(s, 1, 1); return T.mat(Object.assign(m, { metalnessMap: m.roughnessMap, roughness: 1, metalness: 1 }, more)); };

    /* ---------- The classic moulding: a carved sight edge, a broad ogee, and a beaded outer edge ---------- */
    const { curve } = T, PARTS = [curve([[0, 0.028], [0.004, 0.044], [0.018, 0.057], [0.034, 0.05]], 10), [[0.037, 0.037], [0.047, 0.037]], curve([[0.049, 0.042], [0.08, 0.052], [0.115, 0.09], [0.15, 0.118], [0.178, 0.116]], 18), [[0.18, 0.1], [0.188, 0.1]], curve([[0.19, 0.105], [0.2, 0.119], [0.214, 0.117], [0.224, 0.098]], 9), [[0.23, 0.05], [0.23, 0]]];
    const PROFILE = [].concat(...PARTS), RUN = [0]; for (let i = 1; i < PROFILE.length; i++) RUN.push(RUN[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
    const ALL = RUN[RUN.length - 1], zone = (i) => { const a = PARTS.slice(0, i).reduce((n, p) => n + p.length, 0); return [RUN[a] / ALL, RUN[a + PARTS[i].length - 1] / ALL]; }, [Z0, , Z1, , Z2] = [0, 1, 2, 3, 4].map(zone);
    // [length of one repeat, motifs in it, depth of the carving]
    const CUT = { acanthus: [0.36, 3, 0.024], rope: [0.32, 4, 0.017], egg: [0.34, 4, 0.021], gadroon: [0.33, 6, 0.014], ribbon: [0.34, 1, 0.017], lancet: [0.32, 4, 0.013], vine: [0.32, 1, 0.022], reed: [0.36, 1, 0.009], laurel: [0.36, 3, 0.021], scallop: [0.34, 2, 0.022], ripple: [0.3, 20, 0.0042], wood: [0.6, 1, 0], plain: [0.6, 1, 0] };
    /* st: { tone, pat, metal, line, velvet, ground, k }. detail: pixels along one repeat. Returns the meshes' geometries and materials. */
    function moulding(key, st, w, h, k, detail) {
      const [len, many, deep] = CUT[st.pat], W = small() ? Math.min(512, detail) : detail, H = Math.round(W * 0.75), across = (z, v) => (v - z[0]) / (z[1] - z[0]), wood = !st.metal, few = Math.round(len / 0.0165), tips = Math.round(len / 0.03);
      const height = (t, v) => {
        if (v < Z0[1]) { const c = across(Z0, v); return c > 0.15 && c < 0.95 ? leaf(cell(t * tips), (c - 0.15) / 0.8) * 0.0055 : 0; }
        if (v > Z1[0] && v < Z1[1]) { const c = across(Z1, v); return c > 0.03 && c < 0.97 ? PAT[st.pat](t * many, (c - 0.03) / 0.94) * deep : 0; }
        if (v > Z2[0] && v < Z2[1]) { const c = across(Z2, v); return wood && st.pat !== 'reed' ? 0 : dome(cell(t * few) / 0.46, (c - 0.45) / 0.36) * 0.0058; }
        return 0;
      };
      const gold = wood ? [204, 158, 84] : st.tone;
      const paint = (o, t, v, d, hollow, wear, x, y) => {
        const main = v > Z0[1] && v < Z2[0], side = v > Z2[1], gilded = !wood || v < Z0[1] || (st.line && v > Z2[0] && !side), rim = clamp(-hollow, 0, 1), pit = clamp(hollow, 0, 1); let [r, g, b] = gilded ? gold : st.tone, m = gilded ? 0.95 : 0.08, q = gilded ? 0.33 : 0.36;
        if (!gilded) { const e = smooth(0.85, 1, t), f = (a) => noise(a / 95 + 7, y / 3.1) * 0.6 + noise(a / 30, y / 1.5) * 0.4, n = f(x) * (1 - e) + f(x - W) * e - 0.5, s = st.pat === 'plain' || st.pat === 'ripple' ? 0.25 : 0.75; r *= 1 + n * s; g *= 1 + n * s; b *= 1 + n * s * 0.9; }
        if (gilded && main && (st.ground || st.velvet)) { const c = st.ground || [56, 8, 14], low = clamp(1 - d / (deep * 0.3), 0, 1) * (1 - smooth(0.58, 0.64, wear)); r += (c[0] - r) * low; g += (c[1] - g) * low; b += (c[2] - b) * low; m *= 1 - low; q += low * 0.35; }
        const under = st.tone[0] - st.tone[2] < 30 ? [58, 52, 46] : [124, 56, 36], clay = gilded ? smooth(0.6, 0.68, wear + rim * 0.05) * 0.55 : 0; r += (under[0] - r) * clay; g += (under[1] - g) * clay; b += (under[2] - b) * clay; m *= 1 - clay * 0.5;
        const deepest = gilded && main && !st.ground && !st.velvet ? smooth(deep * 0.42, deep * 0.05, d) * 0.62 : 0, s = (1 - deepest) * (1 - pit * 0.6) * (1 + rim * 0.16) * (1 - (wear - 0.45) * 0.55) * (side ? 0.55 : 1); o[0] = r * s; o[1] = g * s; o[2] = b * s; o[3] = q + pit * 0.3 + (wear - 0.45) * 0.4 + (side ? 0.3 : 0) - rim * 0.05; o[4] = m;
      };
      const m = dress(skin(key, W, H, len * k, ALL * k, (t, v) => height(t, v) * k + noise(t * W / 2.6, v * H / 2.4) * 0.00006, paint), { envMapIntensity: st.metal ? 1.45 : 1.15 }); m.userData.age = st.metal ? (st.tone[0] - st.tone[2] < 30 ? 'silver' : 'gold') : 'wood';
      const parts = [[rail(PROFILE.map((p) => [p[0] * k, p[1] * k]), w, h, len * k, (t, v) => height(t, v) * k), m]];
      if (st.metal) {
        const c = T.mat({ color: (st.tone[0] << 16) | (st.tone[1] << 8) | st.tone[2], roughness: 0.38, metalness: 0.94, envMapIntensity: 1.4, side: THREE.DoubleSide }); c.userData.age = m.userData.age;
        parts.push([corners(w, h, 0.118 * k, 0.098 * k, 0.2 * k), c]);
      }
      return parts;
    }
    return { skin, rail, acanthus, corners, merge, dress, moulding, PAT, beads, dome, cell, leaf };
  };

  /* ---------- Ageing ---------- */
  let grain = null;                                                    // broad stains, fine grain and hairline cracks, tiling without a seam
  function grainMap(T) {
    if (grain) return grain; const S = 512, [c, g] = T.canvas(S, S), im = g.createImageData(S, S), L = (x, y, n, s) => T.hash(((x % n) + n) % n + s * 977, ((y % n) + n) % n + s * 131);
    const N = (x, y, n, s) => { const px = x / S * n, py = y / S * n, a = Math.floor(px), b = Math.floor(py), u = T.smooth(0, 1, px - a), v = T.smooth(0, 1, py - b); return (L(a, b, n, s) * (1 - u) + L(a + 1, b, n, s) * u) * (1 - v) + (L(a, b + 1, n, s) * (1 - u) + L(a + 1, b + 1, n, s) * u) * v; };
    const F = (x, y, n, s, o) => { let q = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { q += a * N(x, y, n, s + i); t += a; a *= 0.55; n *= 2; } return q / t; };
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) {
      const px = x / S * 14, py = y / S * 14, a = Math.floor(px), b = Math.floor(py); let d1 = 9, d2 = 9; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const d = Math.hypot(a + k + L(a + k, b + j, 14, 40) - px, b + j + L(a + k, b + j, 14, 41) - py); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      im.data[i] = clamp((F(x, y, 5, 1, 5) - 0.5) * 1.9 + 0.5, 0, 1) * 255; im.data[i + 1] = F(x, y, 64, 12, 3) * 255; im.data[i + 2] = T.smooth(0.0, 0.05, d2 - d1 + (N(x, y, 32, 30) - 0.5) * 0.05) * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); const t = grain = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const lin = (r, g, b) => new THREE.Color(r / 255, g / 255, b / 255).convertSRGBToLinear();
  /* soot: what gathers in hollows; rub: what shows where the surface has worn; amt: [grime, wear, staining, surface texture]; crest: brightening on edges */
  const KINDS = {
    gold: { soot: lin(38, 22, 12), rub: lin(116, 48, 30), amt: [0.86, 0.6, 0.6, 0.35], crest: 0.55 },
    silver: { soot: lin(24, 22, 20), rub: lin(70, 64, 58), amt: [0.9, 0.4, 0.7, 0.35], crest: 0.55 },
    stone: { soot: lin(17, 16, 16), rub: lin(176, 162, 138), amt: [0.9, 0.42, 0.95, 1.5], crest: 0.4 },
    wood: { soot: lin(8, 5, 3), rub: lin(96, 60, 34), amt: [0.8, 0.2, 0.5, 0.2], crest: 0.3 },
    paint: { soot: lin(34, 14, 12), rub: lin(168, 120, 62), amt: [0.55, 0.22, 0.35, 0.4], crest: 0.15 },
    velvet: { soot: lin(12, 1, 3), rub: lin(120, 26, 34), amt: [0.3, 0.1, 0.35, 0.6], crest: 0 }
  };
  const VS = 'varying float z; void main() { vec4 p = modelMatrix * vec4(position, 1.0); z = p.z; gl_Position = projectionMatrix * viewMatrix * p; }';
  let kit = null;
  function depthKit() {
    if (kit) return kit;
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(); scene.add(quad); quad.frustumCulled = false;
    const pass = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: fs, depthTest: false, depthWrite: false });
    return (kit = {
      quad, scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), height: new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying float z; void main() { gl_FragColor = vec4(max(z, 0.0)); }', side: THREE.DoubleSide }),
      // Each channel holds the height of the surroundings, averaged over a wider and wider circle
      blur: pass('varying vec2 q; uniform sampler2D t; uniform vec2 d; uniform vec3 r; void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -10; i <= 10; i++) { float f = float(i) / 10.0, k = exp(-f * f * 3.0); s += k * vec3(texture2D(t, q + d * f * r.x).r, texture2D(t, q + d * f * r.y).g, texture2D(t, q + d * f * r.z).b); w += k; } gl_FragColor = vec4(s / w, 1.0); }', { t: { value: null }, d: { value: new THREE.Vector2() }, r: { value: new THREE.Vector3(0.012, 0.038, 0.11) } })
    });
  }

  KFG.patina = function (renderer, T, grp, size) {
    const K = depthKit(), meshes = []; const box = new THREE.Box3();
    grp.children.forEach((m) => { if (m.isMesh) meshes.push(m); });
    const flat = new THREE.Scene(), seen = new Set();
    meshes.forEach((m) => {
      m.updateMatrix(); const c = new THREE.Mesh(m.geometry, K.height); c.matrixAutoUpdate = false; c.matrix.copy(m.matrix); c.frustumCulled = false; flat.add(c);
      m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix));
    });
    const pad = 0.06, x0 = box.min.x - pad, y0 = box.min.y - pad, W = box.max.x - box.min.x + pad * 2, H = box.max.y - box.min.y + pad * 2, px = Math.min(size || 1024, small() ? 512 : 2048) / Math.max(W, H), rw = Math.round(W * px), rh = Math.round(H * px);
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, A = new THREE.WebGLRenderTarget(rw, rh, o), B = new THREE.WebGLRenderTarget(rw, rh, Object.assign({ depthBuffer: false }, o));
    const cam = new THREE.OrthographicCamera(x0, x0 + W, y0 + H, y0, 0, 10); cam.position.z = 5; cam.updateMatrixWorld();
    const old = renderer.getRenderTarget(), col = new THREE.Color(), al = renderer.getClearAlpha(), auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate; renderer.getClearColor(col);
    renderer.autoClear = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(A); renderer.render(flat, cam);
    K.quad.material = K.blur; const u = K.blur.uniforms; u.t.value = A.texture; u.d.value.set(1 / W, 0); renderer.setRenderTarget(B); renderer.render(K.scene, K.cam); u.t.value = B.texture; u.d.value.set(0, 1 / H); renderer.setRenderTarget(A); renderer.render(K.scene, K.cam);
    renderer.setRenderTarget(old); renderer.setClearColor(col, al); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh; renderer.shadowMap.needsUpdate = need; B.dispose(); T.keep(A);

    const field = { value: A.texture }, area = { value: new THREE.Vector4(x0, y0, 1 / W, 1 / H) }, dust = { value: grainMap(T) };
    meshes.forEach((m) => {
      const k = KINDS[m.material.userData.age]; if (!k) return;
      const g = m.geometry = T.geo(m.geometry.clone()), p = g.attributes.position, at = new Float32Array(p.count * 3), v = new V3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); at[i * 3] = v.x; at[i * 3 + 1] = v.y; at[i * 3 + 2] = v.z; }
      g.setAttribute('place', new THREE.BufferAttribute(at, 3));
      if (seen.has(m.material)) return; seen.add(m.material);
      const own = { pField: field, pArea: area, pDust: dust, pSoot: { value: k.soot }, pRub: { value: m.material.userData.rub || k.rub }, pAmt: { value: new THREE.Vector4(...k.amt) }, pCrest: { value: k.crest }, pPile: { value: m.material.userData.age === 'velvet' ? 1 : 0 } };
      m.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 place; varying vec3 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = place;'); s.fragmentShader = AGE(s.fragmentShader); };
      m.material.customProgramCacheKey = () => 'kfg-patina'; m.material.needsUpdate = true;
    });
  };
  const AGE = (f) => f
    .replace('#include <common>', `#include <common>
      varying vec3 vPlace; uniform sampler2D pField, pDust; uniform vec4 pArea, pAmt; uniform vec3 pSoot, pRub; uniform float pCrest, pPile;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pH = texture2D(pField, (vPlace.xy - pArea.xy) * pArea.zw).rgb; vec2 pAt = vPlace.xy + vPlace.z * vec2(0.71, 0.53);
      vec4 pG = texture2D(pDust, pAt * 0.83 + pArea.xy), pF = texture2D(pDust, pAt * 4.1);
      vec3 pO = clamp((pH - vPlace.z) / vec3(0.011, 0.028, 0.085), 0.0, 1.0); float pStain = pG.r * 0.6 + pF.r * 0.4;
      float pHollow = 1.0 - (1.0 - 0.5 * pO.x) * (1.0 - 0.6 * pO.y) * (1.0 - 0.5 * pO.z), pEdge = clamp((vPlace.z - pH.r) / 0.007, 0.0, 1.0);
      float pWorn = smoothstep(0.66, 0.82, pStain * 0.8 + pEdge * 0.3 + (pF.g - 0.5) * 0.3) * pAmt.y;
      diffuseColor.rgb *= (1.0 + (pStain - 0.5) * pAmt.z) * (1.0 + pCrest * pEdge) * mix(0.8, 1.0, pF.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, pRub * (0.7 + 0.6 * pF.g), pWorn);
      diffuseColor.rgb = mix(diffuseColor.rgb, pSoot, clamp(pHollow * pAmt.x * (0.8 + 0.4 * pG.r), 0.0, 0.96));`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + pHollow * 0.34 + (pStain - 0.5) * 0.34 + pWorn * 0.22 - pEdge * 0.05, 0.16, 1.0);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - 0.6 * pHollow - 0.5 * pWorn;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float b = (pF.g * 0.0016 + pF.r * 0.002 + pF.b * 0.0008) * pAmt.w; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), pA1 = cross(sy, normal), pA2 = cross(normal, sx); float dt = dot(sx, pA1);
        vec3 gr = sign(dt) * (dFdx(b) * pA1 + dFdy(b) * pA2); normal = normalize(abs(dt) * normal - gr); }
      if (pPile > 0.5) diffuseColor.rgb *= 0.75 + 2.6 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 1.6);`);

  /* A polished stone with light gathered inside it: dark at the shoulder, glowing low on the side away from the lamp */
  KFG.gemstone = (T, color, pearl) => {
    const m = T.mat({ color, roughness: pearl ? 0.3 : 0.09, metalness: 0, envMapIntensity: pearl ? 1 : 1.9 });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 e = normalize(vViewPosition); float f = clamp(dot(normal, e), 0.0, 1.0), low = clamp(dot(normal, normalize(e + vec3(0.25, -0.75, 0.0))), 0.0, 1.0); ' + (pearl ? 'diffuseColor.rgb *= 0.55 + 0.45 * f;' : 'totalEmissiveRadiance += diffuseColor.rgb * (1.15 * pow(low, 14.0) + 0.03); diffuseColor.rgb *= 0.12 + 0.5 * f * f;') + ' }'); };
    m.customProgramCacheKey = () => 'kfg-gem' + (pearl ? 1 : 0); return m;
  };
})();
