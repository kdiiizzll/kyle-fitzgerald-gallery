/* =====================================================================
   Packs the gargoyle of Notre-Dame's frame (carved in gothic-frame.js)
   into images/carved/gargoyle.bin, so visitors' browsers need not carve
   it again. Not loaded by the site: run it on gallery.html after any
   change to the beast, and save what it returns.
   ===================================================================== */
KFG.packGargoyle = async () => {
  const { P, N, C, I } = KFG.carveGargoyle(), n = P.length / 3, out = [];
  const run = (list, step) => { let q = list.map(Math.round); q.forEach((v, i) => { const d = v - (i < step ? 0 : q[i - step]); if (d < -32768 || d > 32767) throw new Error('too far'); out.push(d); }); };
  run([...P].map((v) => v * 20000), 3); run([...N].map((v) => v * 10000), 3);
  const shade = [], open = []; for (let i = 0; i < n; i++) { shade.push(C[i * 3] * 20000); open.push((C[i * 3 + 2] / C[i * 3] - 0.92) / 0.08 * 20000); }
  run(shade, 1); run(open, 1); run([...I], 1);
  const b = new Uint8Array(8 + out.length * 2); new Uint32Array(b.buffer, 0, 2).set([n, I.length]); new Int16Array(b.buffer, 8).set(out);
  return new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
};
