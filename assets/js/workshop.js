/* =====================================================================
   The workshop: paints stone, gilding, silk and carving on the
   computer's spare processor cores while the page builds the room, so
   rooms open sooner. The painting itself is the same code either way.
   This one file runs twice: on the page, and inside each helper.
   A browser that can't run helpers simply paints everything itself.
   ===================================================================== */
(function () {
  const drawn = /^(carved:|silk)/;                          // surfaces that start from a drawing (lettering, the damask pattern): always painted by the page
  if (typeof document === 'undefined') return helper();
  const KFG = window.KFG = window.KFG || {}, cores = navigator.hardwareConcurrency || 2, touch = matchMedia('(pointer: coarse)').matches;
  if (!window.Worker || cores < 3 || !/^http/.test(location.protocol)) return;
  const me = document.currentScript.src, asked = new Map(), early = new Map(), users = new WeakMap();
  const strips = Math.min(touch ? 4 : 6, cores - 1);          // each surface is cut into as many strips as there are helpers, so all of them finish together
  let crew = [], left = 0, calls = [], here = 0, begin = null, all = false;
  const rows = (h, i) => [Math.round(h * i / strips), Math.round(h * (i + 1) / strips)];
  const arrived = () => { if (begin && here >= crew.length && !(all && crew.some((w) => !w.built))) { const f = begin; begin = null; f(); } };
  const settle = () => { if (!asked.size) calls.splice(0).forEach((f) => f()); };
  const lay = (key, i, d) => {
    const j = asked.get(key); if (!j || j.got[i]) return; const y0 = rows(j.h, i)[0];
    j.all.forEach((c, k) => c.getContext('2d').putImageData(d[k], 0, y0)); j.got[i] = true; if (--j.missing) return;
    asked.delete(key); j.all.forEach((c) => { users.get(c).forEach((t) => { t.needsUpdate = true; }); users.delete(c); }); settle();
  };
  const paint = (key, i) => { const j = asked.get(key), [y0, y1] = rows(j.h, i), d = j.all.map(() => new ImageData(j.w, y1 - y0)); j.paint(d, y0, y1); lay(key, i, d); };
  const drop = (w) => { if (!crew.includes(w)) return; crew = crew.filter((q) => q !== w); w.terminate(); left -= w.jobs; if (w.here) here--; arrived(); setTimeout(lend, 0); };
  // The page lends a hand while it waits, taking strips from the far end of the list; so it also finishes whatever a helper failed to bring
  const lend = () => { const key = [...asked.keys()].pop(); if (key === undefined) return; paint(key, asked.get(key).got.lastIndexOf(false)); setTimeout(lend, 0); };
  try {
    for (let i = 0; i < strips; i++) {
      const w = new Worker(me); w.jobs = 0; w.i = i; crew.push(w); w.onerror = (e) => { e.preventDefault(); drop(w); };
      w.onmessage = (e) => {
        const m = e.data; if (m.here) { w.here = true; here++; arrived(); return; } if (m.trouble) { console.warn('workshop', m.trouble); drop(w); return; } if (m.built) { w.built = true; arrived(); return; } if (m.end) { w.jobs--; left--; return; }
        const d = m.data.map((b) => new ImageData(new Uint8ClampedArray(b), m.w)); if (asked.has(m.key)) lay(m.key, i, d); else if (!KFG.surfaces || !KFG.surfaces[m.key]) early.set(m.key + '|' + i, d);
      };
      w.postMessage({ me: i, crew: strips });
    }
  } catch (e) { crew.forEach((w) => w.terminate()); return; }
  KFG.workshop = {
    /* Start painting for a room (its id, or a room of rotunda.html), then build it with f. A busy page can't let helpers in, so f waits for them, but never long.
       whole: f waits until everything is painted, for rooms that copy or photograph their surfaces while being built */
    open(what, f, whole) { const phone = KFG.isPhone && KFG.isPhone(); crew.forEach((w) => { w.jobs++; left++; w.built = false; w.postMessage({ go: what, phone, wide: innerWidth }); }); begin = f; all = !!whole;
      setTimeout(() => { if (begin === f) { if (all) crew.slice().forEach(drop); begin = null; f(); } }, whole ? 6000 : 900); arrived(); },
    /* The page asks for a surface: gets its canvases at once, filled strip by strip. null: paint it yourself */
    take(key, w, h, count, how) {
      if ((!left && !early.has(key + '|0')) || drawn.test(key)) return null;
      const all = Array.from({ length: count }, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; users.set(c, []); return c; });
      asked.set(key, { all, w, h, paint: how, got: new Array(strips).fill(false), missing: strips });
      for (let i = 0; i < strips; i++) { const id = key + '|' + i, d = early.get(id); if (d) { early.delete(id); lay(key, i, d); } }
      if (asked.has(key)) asked.get(key).got.forEach((got, i) => { if (!got && !crew.some((w) => w.i === i && w.jobs)) paint(key, i); });    // that helper won't bring it any more
      return all;
    },
    uses(c, t) { const u = users.get(c); if (u) u.push(t); },
    /* Once the room is built: calls back when every surface is in */
    ready(f) { calls.push(f); setTimeout(() => { settle(); lend(); }, 0); }
  };

  /* ---------- Inside a helper: walk through the same room-building code, but paint only its own strip of each surface ---------- */
  function helper() {
    const nothing = () => {}, W = self; W.window = W;
    const blank = () => ({ style: {}, addEventListener: nothing, removeEventListener: nothing, setAttribute: nothing, appendChild: nothing });
    // Drawing is the page's business too: a helper that draws would have to wait for the graphics chip, so its canvases do nothing
    const pen = new Proxy({ measureText: () => ({ width: 10 }), createImageData: (w, h) => new ImageData(w, h), getImageData: (x, y, w, h) => new ImageData(w, h), createLinearGradient: () => ({ addColorStop: nothing }), createRadialGradient: () => ({ addColorStop: nothing }) }, { get: (o, k) => (k in o ? o[k] : nothing), set: () => true });
    const make = () => Object.assign(blank(), { width: 1, height: 1, getContext: () => pen });
    W.document = { createElement: make, createElementNS: make, addEventListener: nothing }; W.matchMedia = () => ({ matches: false }); W.Image = function () { return blank(); };
    const KFG = W.KFG = {}; let mine = 0, crew = 1;
    KFG.helper = true;
    KFG.workshop = {
      take(key, w, h, count, paint) {
        if (!drawn.test(key)) {
          const y0 = Math.round(h * mine / crew), y1 = Math.round(h * (mine + 1) / crew), d = Array.from({ length: count }, () => new ImageData(w, y1 - y0));
          paint(d, y0, y1); const data = d.map((q) => q.data.buffer); postMessage({ key, w, data }, data);
        }
        return Array.from({ length: count }, make);
      },
      uses: nothing
    };
    let set = false;
    const setUp = () => {
      if (set) return; set = true; const v = location.search;
      importScripts('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', ...['data', 'halls-room', 'carving', 'room-kit', 'entrance-hall', 'gothic-frame', 'shrine-frame', 'sea-frame', 'meadow-frame', 'versailles-hall', 'rotunda-room', 'royal-room', 'judgement-room'].map((f) => f + '.js' + v));
      // Shapes are the page's business: here every one is a single small triangle, and turning or copying it costs nothing
      class Scrap extends THREE.BufferGeometry { constructor() { super(); this.parameters = {}; [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, n]) => this.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n))); } }
      ['Box', 'Plane', 'Circle', 'Ring', 'Shape', 'Extrude', 'Tube', 'Lathe', 'Sphere', 'Torus', 'Cylinder', 'Cone', 'Icosahedron', 'Dodecahedron', 'Octahedron'].forEach((k) => { THREE[k + 'Geometry'] = THREE[k + 'BufferGeometry'] = Scrap; });
      const G = THREE.BufferGeometry.prototype; ['applyMatrix4', 'rotateX', 'rotateY', 'rotateZ', 'translate', 'scale', 'toNonIndexed', 'computeBoundingBox', 'computeBoundingSphere'].forEach((k) => { G[k] = function () { return this; }; });
      G.computeVertexNormals = function () { if (!this.attributes.normal) this.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.attributes.position.array.length), 3)); };
      THREE.PMREMGenerator = function () { this.fromScene = this.fromCubemap = this.fromEquirectangular = () => ({ texture: new THREE.Texture(), dispose: nothing }); this.dispose = nothing; };
      KFG.fetchPicture = () => new Promise(nothing); KFG.loadTexture = nothing;
    };
    const renderer = new Proxy({ capabilities: { getMaxAnisotropy: () => 1, maxTextureSize: 4096 }, shadowMap: {}, domElement: blank(), getDrawingBufferSize: (v) => v.set(1, 1), getPixelRatio: () => 1 }, { get: (o, k) => (k in o ? o[k] : nothing) });
    onmessage = (e) => {
      const m = e.data; if (m.crew) { mine = m.me; crew = m.crew; setUp(); postMessage({ here: true }); return; }
      W.innerWidth = m.wide; if (m.phone === undefined) delete KFG.isPhone; else KFG.isPhone = () => m.phone;
      try {
        const art = new THREE.Texture(), granite = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
        if (m.go === 'rotunda') {
          const hall = KFG.makeRotunda(new THREE.Scene(), renderer, { R: 6.9, granite, angel: '' });
          postMessage({ built: true });                                                                             // the frames are hung a moment later
          for (let i = 0; i < 15; i++) if (i !== 11) hall.frame(new THREE.Group(), 1, 1, 0, i);                       // 11 hangs in the Royal Hall
        } else if (m.go === 'royal-hall') KFG.makeRoyalHall(new THREE.Scene(), renderer).showpiece(art, art);
        else if (m.go === 'judgement-room') { const hall = KFG.makeJudgementRoom(new THREE.Scene(), renderer, { granite: () => granite }); [5, 8].forEach((i) => hall.hang(new THREE.Group(), 1, 1, i, art, granite)); }
        else KFG.makeRoomBuilder({ renderer, rooms: KFG.rooms, ROMAN: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], loadArt: () => new THREE.Texture(), keep: (o) => o }).buildRoom(KFG.room(m.go), new THREE.LoadingManager());
      } catch (err) { postMessage({ trouble: String(err && err.stack || err) }); }
      postMessage({ built: true }); postMessage({ end: true });
    };
  }
})();
