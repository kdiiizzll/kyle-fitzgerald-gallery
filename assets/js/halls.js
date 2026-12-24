/* =====================================================================
   Walk the Halls: a 3D walk through gallery rooms (Three.js r128).
   Each room is a long hall: paintings hang on the side walls under
   their own spotlights, a skylight runs down the ceiling, and a
   doorway at the far end leads on to the next room.
   ===================================================================== */
(function () {
  const $ = (id) => document.getElementById(id);
  const stageEl = $('stage');
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rooms = KFG.rooms;

  /* ---------- Renderer ---------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { $('nogl').hidden = false; $('titlecard').classList.add('out'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.5 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  stageEl.appendChild(renderer.domElement);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
  const raycaster = new THREE.Raycaster();

  /* ---------- Small helpers ---------- */
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Painting images (cached across rooms) ----------
     Each painting hangs at once from its light copy, then sharpens when the large one arrives. */
  const artTex = {}, sharp = {};
  let sharpening = Promise.resolve();
  const setPicture = (t, img) => { t.image = img; t.needsUpdate = true; };
  function sharpen(work) {
    if (sharp[work.id]) return; sharp[work.id] = 'waiting';
    sharpening = sharpening.then(async () => {
      if (!room || !room.art.some((a) => a.work === work)) { sharp[work.id] = ''; return; }   // the visitor has moved on
      try { const img = await KFG.fetchPicture(KFG.img3D(work, renderer.capabilities.maxTextureSize)); if (img.decode) await img.decode().catch(() => {}); setPicture(artTex[work.id], img); sharp[work.id] = 'done'; }
      catch (e) { sharp[work.id] = ''; }                                                       // the light copy stays on the wall
    });
  }
  function loadArt(work, manager) {
    if (artTex[work.id]) return artTex[work.id];
    const t = artTex[work.id] = new THREE.Texture(), url = KFG.img(work);
    t.format = THREE.RGBFormat; t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso;
    manager.itemStart(url);
    KFG.fetchPicture(url).then((img) => { if (sharp[work.id] !== 'done') setPicture(t, img); }).catch(() => { delete artTex[work.id]; }).then(() => manager.itemEnd(url));
    return t;
  }

  /* ---------- Room building (see halls-room.js) ---------- */
  let scene = null, room = null, disposables = [];
  const builder = KFG.makeRoomBuilder({ renderer, rooms, ROMAN, loadArt, keep: (o) => { disposables.push(o); return o; } });
  const buildRoom = builder.buildRoom;

  function disposeRoom() {
    // everything the room holds goes back, except the paintings, which later rooms share
    const shared = new Set(Object.values(artTex));
    if (scene) scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { ['map', 'normalMap', 'roughnessMap', 'emissiveMap'].forEach((k) => { if (m[k] && !shared.has(m[k])) m[k].dispose(); }); m.dispose(); } });
    disposables.forEach((d) => { if (d && d.dispose) d.dispose(); });
    disposables = [];
    shared.forEach((t) => t.dispose());   // frees graphics memory only; a painting uploads again if its room is revisited
    scene = null;
  }

  /* ---------- Stops: where the visitor stands ---------- */
  let stops = [], stopIndex = 0;
  const panelEl = $('panel'), hallsEl = document.querySelector('.halls');
  const isWide = () => innerWidth > 760;
  // Room the panel takes: on wide screens a column at the right, on phones a bar along the bottom
  function panelShift() { return !panelEl.hidden && isWide() ? Math.min(380, innerWidth - 28) + 28 : 0; }
  function panelLift() { if (panelEl.hidden || isWide()) return 0; const r = panelEl.getBoundingClientRect(); return Math.max(0, innerHeight - r.top - 60); }

  function viewFor(art, closer) {
    // Distance that frames the painting with breathing room, leaving space for the panel
    const vf = camera.fov * Math.PI / 180, aspect = innerWidth / innerHeight;
    const usable = Math.max(0.45, 1 - panelShift() / innerWidth);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect * usable);
    const usableV = Math.max(0.4, 1 - panelLift() / innerHeight);
    const needH = art.h + 1.7, needW = art.w + 1.5;
    let d = Math.max(needH / 2 / (Math.tan(vf / 2) * usableV), needW / 2 / Math.tan(hf / 2), 2.2);
    d = Math.min(d, art.big === 'grand' ? 12.1 : art.big ? 11 : room.W - 0.9);
    if (closer) d = Math.max(1.1, d * 0.42);
    const pos = art.pos.clone().addScaledVector(art.normal, d);
    pos.y = lerp(1.62, art.pos.y, closer ? 0.9 : 0.55);
    return { pos, look: art.pos.clone() };
  }
  function yawPitch(pos, look) {
    const dx = look.x - pos.x, dz = look.z - pos.z, dy = look.y - pos.y;
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  }
  function buildStops() {
    stops = [];
    const L = room.L;
    stops.push({ kind: 'enter', label: 'Entrance', get: () => { const pos = new THREE.Vector3(0, 1.68, 3.4), look = new THREE.Vector3(0, 2.3, -L); return { pos, look }; } });
    if (room.word) stops.push({ kind: 'word', label: 'The Word, a marble Bible', get: () => {
      const hf = Math.tan(camera.fov * Math.PI / 360) * innerWidth / innerHeight, d = Math.max(2.05, Math.min(4, 1.1 / hf));
      return { pos: new THREE.Vector3(0, 1.72 + d * 0.3, room.zWord + d), look: new THREE.Vector3(0, 0.98, room.zWord) }; } });
    room.art.forEach((a) => stops.push({ kind: 'art', art: a, label: KFG.fullTitle(a.work), get: () => viewFor(a, closer) }));
    if (!room.art.some((a) => a.big)) stops.push({ kind: 'door', label: 'The doorway', get: () => ({ pos: new THREE.Vector3(0, 1.68, -L + 6.5), look: new THREE.Vector3(0, 2.1, -L) }) });
  }

  /* ---------- Camera motion ---------- */
  const cam = { pos: new THREE.Vector3(0, 1.68, 6), yaw: 0, pitch: 0 };
  let tween = null, closer = false;
  const look = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 };        // drag-to-look offsets
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };

  function goToStop(i, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(stops.length - 1, i));
    if (!opts.keepCloser && i !== stopIndex) { closer = false; setExpanded(false); }
    stopIndex = i;
    const target = stops[i].get(), yp = yawPitch(target.pos, target.look);
    const dist = cam.pos.distanceTo(target.pos) + Math.abs(yp.yaw - cam.yaw) * 1.5;
    const dur = opts.instant ? 0 : reduced ? 0.35 : Math.min(3.2, 1.1 + dist * 0.16);
    tween = { from: { pos: cam.pos.clone(), yaw: cam.yaw, pitch: cam.pitch }, to: { pos: target.pos, yaw: yp.yaw, pitch: yp.pitch }, t: 0, dur, walking: dist > 1.5 };
    if (dur === 0) { cam.pos.copy(target.pos); cam.yaw = yp.yaw; cam.pitch = yp.pitch; tween = null; }
    look.tYaw = 0; look.tPitch = 0;
    updateUI();
  }
  function refreshStop() { if (stops[stopIndex]) goToStop(stopIndex, { keepCloser: true }); }

  /* ---------- UI ---------- */
  const prevBtn = $('prev'), nextBtn = $('next');
  function updateUI() {
    const idx = rooms.indexOf(currentRoom), st = stops[stopIndex];
    $('room-num').textContent = 'Room ' + ROMAN[idx] + ' of ' + ROMAN[rooms.length - 1];
    $('room-name').textContent = currentRoom.name;
    const prevRoom = rooms[idx - 1], nextRoom = rooms[idx + 1];
    const atEnd = stopIndex === stops.length - 1, atStart = stopIndex === 0;
    $('prev-label').textContent = atStart ? (prevRoom ? prevRoom.short : 'Back') : stops[stopIndex - 1].kind === 'enter' ? 'Entrance' : stops[stopIndex - 1].kind === 'word' ? 'The Word' : 'Previous';
    prevBtn.disabled = atStart && !prevRoom;
    $('next-label').textContent = atEnd ? (nextRoom ? 'Next: ' + nextRoom.short : 'The Rotunda') : stops[stopIndex + 1].kind === 'door' ? 'To the doorway' : atStart ? 'Walk in' : stops[stopIndex].kind === 'word' ? 'Painting' : 'Next painting';
    prevBtn.setAttribute('aria-label', atStart ? (prevRoom ? 'Back to ' + prevRoom.name : 'Back') : 'Previous: ' + stops[stopIndex - 1].label);
    nextBtn.setAttribute('aria-label', atEnd ? (nextRoom ? 'Go to ' + nextRoom.name : 'Visit the Rotunda') : 'Next: ' + stops[stopIndex + 1].label);
    const dots = $('dots');
    dots.innerHTML = stops.map((s, i) => '<li><button type="button" data-i="' + i + '" aria-label="' + KFG.esc(s.label) + '"' + (i === stopIndex ? ' aria-current="step"' : '') + '></button></li>').join('');
    $('fullview').hidden = !(st && st.kind === 'art');
    if (st && st.kind === 'art') showPanel(st.art.work); else hidePanel();
    const params = new URLSearchParams({ room: currentRoom.id });
    if (st && st.kind === 'art') params.set('work', st.art.work.id);
    history.replaceState(null, '', '?' + params.toString());
    document.title = (st && st.kind === 'art' ? KFG.fullTitle(st.art.work) + ' · ' : '') + currentRoom.name + ' · ' + KFG.config.siteName;
  }
  $('fullview').addEventListener('click', () => { const st = stops[stopIndex]; if (st && st.kind === 'art') KFG.fullView.open(st.art.work); });
  $('dots').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goToStop(+b.dataset.i); });

  let panelDismissed = false;
  function showPanel(work) {
    if (panelDismissed) return;
    const fmt = KFG.formats, sizes = KFG.sizes;
    $('panel-body').innerHTML =
      '<p class="eyebrow">' + (work.newest ? 'Newest work' : work.theme) + '</p>' +
      '<h2>' + KFG.esc(work.title) + '</h2>' +
      '<p class="by">' + (work.version ? KFG.esc(work.version) + ' · ' : '') + 'Kyle Fitzgerald, ' + work.year + '</p>' +
      '<button class="btn btn-block panel-expand" id="pexp" type="button" aria-expanded="false" data-label="The story & prints · from ' + KFG.money(KFG.fromPrice(work)) + '">The story & prints · from ' + KFG.money(KFG.fromPrice(work)) + '</button>' +
      '<div class="panel-more">' +
      (work.scripture ? '<blockquote>' + KFG.esc(work.scripture.text) + '<cite>' + KFG.esc(work.scripture.ref) + '</cite></blockquote>' : '') +
      '<p class="desc">' + KFG.esc(work.description) + '</p>' +
      '<div class="quick">' +
        '<div class="options" role="radiogroup" aria-label="Print type">' + fmt.map((f, i) => '<label class="option"><input type="radio" name="qf" value="' + f.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + f.short + '</b></span></label>').join('') + '</div>' +
        '<label for="qs" class="sr">Size</label><select id="qs">' + sizes.map((s, i) => '<option value="' + s + '"' + (i === 1 ? ' selected' : '') + '>' + KFG.dims(work, s) + '</option>').join('') + '</select>' +
        '<div class="price-line"><span class="muted">Price</span><span class="price-big" id="qp"></span></div>' +
        '<button class="btn btn-gold btn-block" id="qa" type="button">Add to cart</button>' +
        '<div class="row"><button class="btn" id="closer" type="button">' + (closer ? 'Step back' : 'Step closer') + '</button><a class="btn" href="artwork.html?id=' + work.id + '">Full details</a></div>' +
      '</div></div>';
    const priceNow = () => { const f = panelEl.querySelector('input[name=qf]:checked').value, s = +$('qs').value; $('qp').textContent = KFG.money(KFG.price(work, f, s)); };
    panelEl.querySelectorAll('input[name=qf]').forEach((r) => r.addEventListener('change', priceNow)); $('qs').addEventListener('change', priceNow); priceNow();
    $('qa').addEventListener('click', () => KFG.cart.add(work.id, panelEl.querySelector('input[name=qf]:checked').value, +$('qs').value, 1));
    $('closer').addEventListener('click', toggleCloser);
    $('pexp').addEventListener('click', () => setExpanded(!expanded));
    const wasHidden = panelEl.hidden;
    panelEl.hidden = false; hallsEl.classList.add('panel-open'); setExpanded(expanded);
    if (wasHidden) { resize(); }
  }
  function hidePanel() {
    if (panelEl.hidden) return;
    panelEl.hidden = true; hallsEl.classList.remove('panel-open'); resize();
  }
  let expanded = false;
  function setExpanded(on) {
    expanded = on; panelEl.classList.toggle('compact', !on); hallsEl.classList.toggle('panel-expanded', on);
    const b = $('pexp'); if (b) { b.setAttribute('aria-expanded', on); b.textContent = on ? 'Show less' : b.dataset.label; }
  }
  function toggleCloser() { closer = !closer; refreshStop(); }
  $('panel-close').addEventListener('click', () => { panelDismissed = true; hidePanel(); refreshStop(); });

  function next() {
    if (tween && tween.t < 0.35) return;
    if (stopIndex < stops.length - 1) return goToStop(stopIndex + 1);
    const idx = rooms.indexOf(currentRoom);
    if (rooms[idx + 1]) enterRoom(rooms[idx + 1]); else location.href = 'rotunda.html#rotunda';
  }
  function prev() {
    if (tween && tween.t < 0.35) return;
    if (closer) { closer = false; return refreshStop(); }
    if (stopIndex > 0) return goToStop(stopIndex - 1);
    const idx = rooms.indexOf(currentRoom);
    if (rooms[idx - 1]) enterRoom(rooms[idx - 1], { atEnd: true });
  }
  nextBtn.addEventListener('click', next); prevBtn.addEventListener('click', prev);

  // Map
  const mapEl = $('map');
  function openMap() {
    const idx = rooms.indexOf(currentRoom);
    $('plan').innerHTML = rooms.map((r, i) => {
      const n = r.works.length + (r.centerpiece ? 1 : 0);
      return '<button class="plan-room" type="button" data-room="' + r.id + '"' + (i === idx ? ' aria-current="true"' : '') + '>' + (i === idx ? '<span class="here">You are here</span>' : '') +
        '<small>Room ' + ROMAN[i] + '</small><b>' + r.name + '</b><span>' + n + (n === 1 ? ' painting' : ' paintings') + '</span></button>';
    }).join('') + '<div class="plan-extra"><a href="rotunda.html#rotunda"><span class="eyebrow" style="margin:0">Also</span><b>The Rotunda</b><span class="muted">The whole collection on a turning dais</span></a></div>';
    mapEl.hidden = false; $('map-close').focus();
  }
  function closeMap() { mapEl.hidden = true; $('room-chip').focus(); }
  $('room-chip').addEventListener('click', openMap);
  $('map-close').addEventListener('click', closeMap);
  mapEl.addEventListener('click', (e) => {
    if (e.target === mapEl) return closeMap();
    const b = e.target.closest('.plan-room'); if (!b) return;
    mapEl.hidden = true;
    const r = KFG.room(b.dataset.room); if (r !== currentRoom) enterRoom(r);
  });

  /* ---------- Input: keys, wheel, drag-to-look, clicks, swipes ---------- */
  addEventListener('keydown', (e) => {
    if (!mapEl.hidden) { if (e.key === 'Escape') closeMap(); return; }
    if (e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'PageDown') { e.preventDefault(); next(); hint(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'PageUp') { e.preventDefault(); prev(); hint(); }
    else if (e.key === 'Escape' && closer) toggleCloser();
    else if (e.key === 'm' || e.key === 'M') openMap();
  });
  let wheelLock = 0;
  renderer.domElement.addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = performance.now(); if (now < wheelLock || Math.abs(e.deltaY) < 8) return;
    wheelLock = now + 1100; (e.deltaY > 0 ? next : prev)(); hint();
  }, { passive: false });

  const pointer = new THREE.Vector2(); let down = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw: look.tYaw, pitch: look.tPitch, t: performance.now(), id: e.pointerId }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      look.tYaw = Math.max(-0.7, Math.min(0.7, down.yaw + dx * 0.0035));
      look.tPitch = Math.max(-0.35, Math.min(0.35, down.pitch + dy * 0.0025));
    } else if (e.pointerType === 'mouse') {
      parallax.tx = (e.clientX / innerWidth - 0.5); parallax.ty = (e.clientY / innerHeight - 0.5);
      const hit = pick(e); stageEl.classList.toggle('pointing', !!hit); hovered = hit && hit.work ? hit.work : null;
    }
  });
  el.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y, dt = performance.now() - down.t;
    const moved = Math.hypot(dx, dy);
    if (moved < 8) click(e);
    else if (e.pointerType !== 'mouse' && dt < 450 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { look.tYaw = down.yaw; look.tPitch = down.pitch; (dx < 0 ? next : prev)(); }
    down = null;
  });
  el.addEventListener('pointercancel', () => { down = null; });
  el.addEventListener('dblclick', (e) => { const h = pick(e); if (h && h.work && stops[stopIndex].art && stops[stopIndex].art.work === h.work) toggleCloser(); });
  let hovered = null;
  function pick(e) {
    if (!room) return null;
    const rect = el.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const targets = [];
    room.art.forEach((a) => a.group.traverse((o) => { if (o.isMesh && o.userData.work) targets.push(o); }));
    room.doors.forEach((d) => targets.push(d));
    if (room.word) room.word.traverse((o) => { if (o.isMesh) targets.push(o); });
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (!hit || hit.distance > 30) return null;
    return { stop: hit.object.userData.stop, work: hit.object.userData.work, door: hit.object.userData.door };
  }
  function click(e) {
    const h = pick(e); if (!h) return;
    hint();
    if (h.work) {
      const i = stops.findIndex((s) => s.art && s.art.work === h.work);
      if (i === stopIndex) { panelDismissed = false; showPanel(h.work); return; }
      panelDismissed = false; goToStop(i);
    } else if (h.stop) { goToStop(stops.findIndex((s) => s.kind === h.stop));
    } else if (h.door) {
      const idx = rooms.indexOf(currentRoom);
      if (h.door > 0) { if (rooms[idx + 1]) enterRoom(rooms[idx + 1]); else location.href = 'rotunda.html#rotunda'; }
      else if (rooms[idx - 1]) enterRoom(rooms[idx - 1], { atEnd: true }); else location.href = 'rotunda.html#rotunda';
    }
  }
  let hinted = false;
  function hint() { if (hinted) return; hinted = true; setTimeout(() => $('walk-hint').classList.add('gone'), 2500); }

  /* ---------- Rooms: title card, build, fade in ---------- */
  let currentRoom = null, busy = false, ready = false;                 // ready: every surface and painting is in, so the room may be drawn
  const tc = $('titlecard');
  function enterRoom(r, opts) {
    if (busy) return; busy = true; opts = opts || {};
    const idx = rooms.indexOf(r);
    $('tc-num').textContent = 'Room ' + ROMAN[idx];
    $('tc-name').textContent = r.name;
    $('tc-intro').textContent = r.intro;
    $('tc-bar').style.width = '0%';
    tc.classList.remove('out');
    panelDismissed = false;
    const started = performance.now();
    setTimeout(() => {
      disposeRoom();
      const manager = new THREE.LoadingManager();
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        $('tc-bar').style.width = '100%';
        room.capture(); ready = true;
        room.art.forEach((a) => sharpen(a.work));
        const wait = Math.max(0, (reduced ? 300 : 1000) - (performance.now() - started));
        setTimeout(() => {
          tc.classList.add('out'); busy = false;
          // walk in from the doorway
          if (opts.workId) { const i = stops.findIndex((s) => s.art && s.art.work.id === opts.workId); goToStop(i < 0 ? 0 : i); }
          else goToStop(opts.atEnd ? stops.length - 1 : reduced ? 0 : 0);
        }, wait);
      };
      manager.onProgress = (url, loaded, total) => { $('tc-bar').style.width = Math.round(loaded / total * 100) + '%'; };
      manager.onLoad = finish;
      currentRoom = r; ready = false;
      // The paintings start downloading and the helpers start painting (workshop.js) while the room is being built
      manager.itemStart('room');
      r.works.concat(r.centerpiece || []).forEach((id) => { const w = KFG.work(id); if (w) loadArt(w, manager); });
      const build = () => {
        room = buildRoom(r, manager);
        scene = room.scene;
        if (KFG.workshop) { manager.itemStart('surfaces'); KFG.workshop.ready(() => manager.itemEnd('surfaces')); }
        setTimeout(() => { if (!ready && scene === room.scene) renderer.compile(scene, camera); }, 0);
        buildStops();
        // start just inside the entrance, so the first move is a walk
        cam.pos.set(0, 1.68, 5.6); cam.yaw = 0; cam.pitch = 0.02; stopIndex = 0; tween = null; closer = false;
        if (opts.atEnd) { const t = stops[stops.length - 1].get(), yp = yawPitch(t.pos, t.look); cam.pos.copy(t.pos).add(new THREE.Vector3(0, 0, 2)); cam.yaw = yp.yaw; cam.pitch = yp.pitch; }
        resize();
        manager.itemEnd('room');
      };
      const begin = () => { if (KFG.workshop) KFG.workshop.open(r.id, build); else build(); };
      // Notre-Dame's gargoyle comes ready carved
      if (r.works.includes('notre-dame-de-paris')) { let gone = false; const go = () => { if (!gone) { gone = true; begin(); } }; KFG.gothicReady().then(go); setTimeout(go, 6000); } else begin();
      setTimeout(finish, 20000);
    }, tc.classList.contains('out') ? 700 : 0);
  }

  /* ---------- Resize ---------- */
  function resize() {
    const w = stageEl.clientWidth || innerWidth, h = stageEl.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 64 : w / h < 1.2 ? 56 : 50;
    const shift = panelShift();
    const lift = panelLift();
    if (shift || lift) camera.setViewOffset(w, h, shift / 2, lift / 2, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if (room && stops.length && !busy) refreshStop();
  }
  addEventListener('resize', resize);

  /* ---------- Quality: step down on devices that can't keep up ---------- */
  const fixedQuality = new URLSearchParams(location.search).get('quality') === 'high';
  let mirrorScale = innerWidth < 760 ? 0.35 : 0.5, slow = 0, seen = 0, level = 0;
  function tuneQuality(dt) {
    if (fixedQuality || busy || level > 3) return;
    seen++; if (dt > 0.034) slow++;
    if (seen < 90) return;
    if (slow > 50) {
      level++;
      if (level === 1) mirrorScale = Math.min(mirrorScale, 0.25); else if (level === 2) mirrorScale = 0; else renderer.setPixelRatio(level === 3 ? Math.min(1, renderer.getPixelRatio()) : 0.85);   // floor reflections go first, so the paintings stay sharp longest
      resize();
    }
    seen = slow = 0;
  }

  /* ---------- The room label never covers a painting ----------
     Facing a painting that reaches under it, the label folds down to its Map button, and steps aside if even that would touch. */
  const chipEl = $('room-chip'), mapWord = chipEl.querySelector('.room-map'), corner = new THREE.Vector3();
  let chipState = 0, chipTick = 0, chipW = 0, chipFor = '';
  function clearLabel(st) {
    if (tween || chipTick++ % 6) return;
    let state = 0;
    const key = innerWidth + 'x' + innerHeight + currentRoom.id;
    if (st && st.kind === 'art') {
      const a = st.art, box = chipEl.parentElement.getBoundingClientRect(), left = parseFloat(getComputedStyle(chipEl.parentElement).paddingLeft), hpic = a.mesh.geometry.parameters.height;
      if (chipState === 0 || chipFor !== key) { chipEl.classList.remove('slim', 'away'); chipState = 0; chipW = chipEl.offsetWidth; chipFor = key; }
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity; const fw = (a.w - a.mesh.geometry.parameters.width) / 2;
      [-1, 1].forEach((i) => [-1, 1].forEach((j) => {
        corner.set(i * a.w / 2, j * (hpic / 2 + fw), 0); a.group.localToWorld(corner).project(camera);
        const x = (corner.x + 1) / 2 * innerWidth, y = (1 - corner.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y);
      }));
      const touches = (w, slack) => left + w + slack > x0 && left - slack < x1 && box.top + chipEl.offsetHeight + slack > y0;
      state = !touches(chipW, chipState > 0 ? 14 : 6) ? 0 : !touches(mapWord.offsetWidth + 40, chipState > 1 ? 14 : 6) ? 1 : 2;
    }
    if (state !== chipState) { chipState = state; chipEl.classList.toggle('slim', state > 0); chipEl.classList.toggle('away', state > 1); }
  }

  /* ---------- Animation loop ---------- */
  let last = performance.now(), clock = 0, stepPhase = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!scene || !ready || document.hidden || KFG.fullView.isOpen) { last = now; return; }
    const dt = Math.min(0.25, (now - last) / 1000);   // slow devices still finish each walk on time
    last = now; clock += dt; tuneQuality(dt);
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.dur);
      const k = easeInOut(tween.t);
      cam.pos.lerpVectors(tween.from.pos, tween.to.pos, k);
      cam.yaw = lerp(tween.from.yaw, tween.to.yaw, k);
      cam.pitch = lerp(tween.from.pitch, tween.to.pitch, k);
      if (tween.walking && !reduced) stepPhase += dt * 7.5 * Math.sin(Math.PI * tween.t);
      if (tween.t >= 1) tween = null;
    }
    look.yaw += (look.tYaw - look.yaw) * Math.min(1, dt * 6);
    look.pitch += (look.tPitch - look.pitch) * Math.min(1, dt * 6);
    parallax.x += (parallax.tx - parallax.x) * Math.min(1, dt * 2);
    parallax.y += (parallax.ty - parallax.y) * Math.min(1, dt * 2);
    // walk around the marble Bible, never through it
    let aside = 0;
    if (tween && room.word && (tween.from.pos.z - room.zWord) * (tween.to.pos.z - room.zWord) < 0) aside = Math.sin(Math.PI * easeInOut(tween.t)) * 2.3 * Math.exp(-Math.pow((cam.pos.z - room.zWord) / 1.9, 2));
    const bob = tween && tween.walking && !reduced ? Math.sin(stepPhase) * 0.018 * Math.sin(Math.PI * tween.t) : 0;
    camera.position.set(cam.pos.x + aside, cam.pos.y + bob, cam.pos.z);
    const yaw = cam.yaw + look.yaw - parallax.x * 0.04, pitch = cam.pitch - look.pitch - parallax.y * 0.03;
    camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch;
    // gentle living light: the room breathes, and the painting you face brightens
    const st = stops[stopIndex];
    room.hemi.intensity = room.hemi.userData.base * (1 + Math.sin(clock * 0.35) * 0.04) * (st && st.kind === 'art' ? 0.86 : 1);
    room.spots.forEach((s) => {
      const focused = st && st.art && st.art.spot === s, hov = hovered && room.art.find((a) => a.spot === s && a.work === hovered);
      const target = s.userData.base * (focused ? s.userData.near : hov ? 1.12 : 1);
      s.intensity += (target - s.intensity) * Math.min(1, dt * 3);
    });
    camera.updateMatrixWorld();
    clearLabel(st);
    builder.reflect(room, scene, camera, mirrorScale);
    renderer.render(scene, camera);
  }

  KFG.halls = { renderer, camera, get scene() { return scene; } };   // handy for debugging in the console

  /* ---------- Start ---------- */
  const params = new URLSearchParams(location.search);
  const startWork = KFG.work(params.get('work'));
  const startRoom = KFG.room(params.get('room')) || (startWork && KFG.room(startWork.room)) || rooms[0];
  resize();
  requestAnimationFrame(frame);
  enterRoom(startRoom, { workId: startWork && startWork.room === startRoom.id ? startWork.id : null });
})();
