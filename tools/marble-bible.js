/* =====================================================================
   The open pages of "The Word": old veined marble with John 1:14 (King
   James Version) cut into it. The letters are true V-shaped cuts with a
   ridge of shadow down the middle, and a little worn gold left inside.
   Not loaded by the site: it was run once, and its three pictures (color,
   relief, shine) are kept in images/marble, where entrance-hall.js finds them.
   ===================================================================== */
window.KFG = window.KFG || {};
KFG.marblePages = function (T, TW, plain) {                        // plain: the same marble with nothing cut in it
  const { canvas, noise, fbm, smooth } = T, k = TW / 2048, TH = Math.round(1268 * k), N = TW * TH, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- What is cut ---------- */
  const [mc, m] = canvas(TW, TH); m.fillStyle = m.strokeStyle = '#fff'; m.scale(k, k); m.textAlign = 'center'; m.textBaseline = 'alphabetic';
  const line = (s, x, y, size, face) => { m.font = '600 ' + size + 'px ' + (face || '"Cormorant Garamond", Georgia, serif'); m.fillText(s, x, y); };
  const LX = 520, RX = 1528, rule = (x, y) => { m.fillRect(x - 170, y - 1, 130, 6); m.fillRect(x + 40, y - 1, 130, 6); m.save(); m.translate(x, y + 2); m.rotate(Math.PI / 4); m.fillRect(-12, -12, 24, 24); m.restore(); };
  if (!plain) {
  [LX, RX].forEach((x) => { m.lineWidth = 7; m.strokeRect(x - 408, 92, 816, 1084); m.lineWidth = 3; m.strokeRect(x - 394, 106, 788, 1056); });
  line('S. JOHN', LX, 214, 74); rule(LX, 256);
  line('And the Word', LX, 432, 120); line('was made flesh,', LX, 570, 114); line('and dwelt', LX, 770, 106); line('among us,', LX, 886, 106); rule(LX, 1010);
  line('CHAPTER I', RX, 214, 74); rule(RX, 256);
  ['(and we beheld his glory,', 'the glory as of the', 'only begotten', 'of the Father,)'].forEach((s, i) => line(s, RX, 392 + i * 98, 78));
  line('full of grace', RX, 836, 118); line('and truth.', RX, 956, 118); line("JOHN", RX - 56, 1090, 62); line("1:14", RX + 104, 1090, 54, '"Times New Roman", Times, serif');
  }

  /* ---------- How deep: the distance in from the edge of each stroke ---------- */
  const a = m.getImageData(0, 0, TW, TH).data; let d = new Float32Array(N);
  for (let i = 0; i < N; i++) { const q = a[i * 4 + 3]; d[i] = q > 250 ? 1e3 : q / 255; }
  const D = Math.SQRT2;
  for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) if (d[i] > 1) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - TW] + 1, d[i - TW - 1] + D, d[i - TW + 1] + D);
  for (let y = TH - 2; y > 0; y--) for (let x = TW - 2, i = y * TW + x; x > 0; x--, i--) if (d[i] > 1) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + TW] + 1, d[i + TW + 1] + D, d[i + TW - 1] + D);
  for (let pass = 0; pass < 2; pass++) { const e = new Float32Array(N); for (let y = 1; y < TH - 1; y++) for (let x = 1, i = y * TW + 1; x < TW - 1; x++, i++) e[i] = (d[i] * 4 + (d[i - 1] + d[i + 1] + d[i - TW] + d[i + TW]) * 2 + d[i - TW - 1] + d[i - TW + 1] + d[i + TW - 1] + d[i + TW + 1]) / 16; d = e; }

  /* ---------- The stone: slow things on a coarse grid, crisp things at every dot ---------- */
  const G = 4, gw = Math.ceil(TW / G) + 2, gh = Math.ceil(TH / G) + 2, F = 6, grid = new Float32Array(gw * gh * F);
  for (let y = 0, j = 0; y < gh; y++) for (let x = 0; x < gw; x++, j += F) {
    const u = x * G / k / 330, v = y * G / k / 330, w = fbm(u * 1.1 + 3, v * 1.1 + 8, 4), r = fbm(u * 5 + 40, v * 5 + 12, 4);
    grid[j] = u * 0.62 + v * 0.36 + w * 2.3 + r * 0.24;               // long veins running across the slab
    grid[j + 1] = u * 0.75 - v * 1.35 + w * 2.6 + r * 0.34 + 7.3;      // finer ones crossing them
    grid[j + 2] = smooth(0.36, 0.62, fbm(u * 1.6 + 70, v * 1.6 + 31, 3));   // where the veins come and go
    grid[j + 3] = fbm(u * 0.9 + 21, v * 0.9 + 55, 5);                 // clouds
    grid[j + 4] = fbm(u * 2.3 + 90, v * 2.3 + 17, 5);                 // stains of age
    grid[j + 5] = fbm(u * 7 + 9, v * 7 + 77, 3);                      // where the gold has held
  }
  const g = new Float32Array(F), H = new Float32Array(N), [cc, cg] = canvas(TW, TH), [nc, ng] = canvas(TW, TH), [oc, og] = canvas(TW, TH), ci = cg.createImageData(TW, TH), ni = ng.createImageData(TW, TH), oi = og.createImageData(TW, TH);
  const vein = (p, sharp) => { const t = p - Math.floor(p), q = 1 - Math.min(t, 1 - t) * sharp; return q > 0 ? q * q : 0; };
  for (let y = 0, i = 0; y < TH; y++) {
    const gy = y / G, y0 = gy | 0, fy = gy - y0, vy = y / TH, edgeY = Math.min(vy, 1 - vy) * 0.62;
    for (let x = 0; x < TW; x++, i++) {
      const gx = x / G, x0 = gx | 0, fx = gx - x0, j = (y0 * gw + x0) * F, jd = j + gw * F, vx = x / TW, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      for (let q = 0; q < F; q++) g[q] = grid[j + q] * w00 + grid[j + F + q] * w10 + grid[jd + q] * w01 + grid[jd + F + q] * w11;
      const X = x / k, Y = y / k, fine = noise(X / 1.7, Y / 1.7), grain = noise(X / 5.2 + 9, Y / 5.2);
      const v1 = vein(g[0], 34) * g[2], halo = vein(g[0], 6) * g[2], v2 = vein(g[1], 60) * (1 - g[2] * 0.6), hair = vein(g[1] * 2.3 + g[0], 95) * 0.5;
      const calm = plain ? 1 : 1 - 0.55 * smooth(0.2, 0.15, Math.abs(Math.abs(vx - 0.5) - 0.246)) * smooth(0.43, 0.36, Math.abs(vy - 0.5));   // quieter stone behind the words
      const dark = clamp((v1 * 0.62 + halo * 0.4 + v2 * 0.42 + hair * 0.26) * calm, 0, 0.8), stain = smooth(0.52, 0.8, g[4]) * 0.6, edge = plain ? 0 : smooth(0.035, 0, Math.min(edgeY, Math.min(vx, 1 - vx))), gut = plain ? 0 : Math.exp(-Math.pow((vx - 0.5) / 0.05, 2));
      let s = (0.88 + (g[3] - 0.45) * 0.5 + (fine - 0.5) * 0.07 + (grain - 0.5) * 0.06) * (1 - stain * 0.2) * (1 - edge * 0.26) * (1 - gut * 0.62), R = 176 * s, Gn = 167 * s, B = 151 * s;
      R += (74 * s - R) * dark; Gn += (74 * s - Gn) * dark; B += (77 * s - B) * dark;                 // cool grey veins
      R += stain * 7 * s; B -= stain * 13 * s;                                                        // warm where hands and candles have been
      const dep = d[i] / k, cut = clamp(dep * 1.2, 0, 1), held = cut * (0.35 + 0.65 * smooth(0.28, 0.42, g[5] + (grain - 0.5) * 0.2)), deep = clamp(dep / 9, 0, 1), dirt = 1 - cut * (0.36 + 0.3 * deep);
      R = (R * (1 - held) + 206 * held) * dirt; Gn = (Gn * (1 - held) + 146 * held) * dirt * (1 - cut * 0.05); B = (B * (1 - held) + 66 * held) * dirt * (1 - cut * 0.12);
      const pit = fine > 0.86 && g[4] > 0.44 ? (fine - 0.86) * 5 : 0;
      H[i] = -Math.min(dep, 15) * k * 1.05 + (grain * 0.16 + fine * 0.1 - pit * 0.55 - v1 * 0.5) * k; if (pit) { const q = 1 - pit * 0.4; R *= q; Gn *= q; B *= q; }
      const p = i * 4; ci.data[p] = R; ci.data[p + 1] = Gn; ci.data[p + 2] = B; ci.data[p + 3] = 255;
      oi.data[p] = 255; oi.data[p + 1] = 255 * clamp(0.46 + stain * 0.2 + (grain - 0.5) * 0.14 + dark * 0.12 + (1 - held) * cut * 0.3, 0, 1); oi.data[p + 2] = 190 * held; oi.data[p + 3] = 255;
    }
  }
  for (let y = 0, i = 0; y < TH; y++) for (let x = 0; x < TW; x++, i++) {
    const nx = H[x ? i - 1 : i] - H[x < TW - 1 ? i + 1 : i], ny = H[y < TH - 1 ? i + TW : i] - H[y ? i - TW : i], q = 127.5 / Math.sqrt(nx * nx * 0.36 + ny * ny * 0.36 + 1), p = i * 4;
    ni.data[p] = nx * 0.6 * q + 127.5; ni.data[p + 1] = ny * 0.6 * q + 127.5; ni.data[p + 2] = q + 127.5; ni.data[p + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0); og.putImageData(oi, 0, 0);
  return { color: cc, normal: nc, rough: oc };
};
