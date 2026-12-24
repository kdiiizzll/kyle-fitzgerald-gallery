/* =====================================================================
   One painting, whole, on the full screen: opened from the bar at the
   bottom of the halls. Never cropped: it starts fitted to the screen, and
   the visitor may zoom in. The controls fade away so nothing covers it.
   ===================================================================== */
window.KFG = window.KFG || {};
KFG.fullView = (function () {
  const root = document.documentElement, box = document.createElement('div');
  box.className = 'fullview'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = '<div class="fv-stage"><img alt="" draggable="false"></div>' +
    '<button class="fv-close" type="button" aria-label="Close full screen">×</button>' +
    '<div class="fv-tools" role="group" aria-label="Zoom"><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="fit">Fit</button><button type="button" data-z="in" aria-label="Zoom in">+</button></div>';
  document.body.appendChild(box);
  const stage = box.querySelector('.fv-stage'), img = box.querySelector('img'), closeBtn = box.querySelector('.fv-close');
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  let work = null, back = null, owns = false, z = 1, x = 0, y = 0, w = 0, h = 0, idle = 0;

  function wake() { box.classList.remove('quiet'); clearTimeout(idle); idle = setTimeout(() => box.classList.add('quiet'), 2600); }
  function apply() {                                                 // the picture stays centred, and never drifts off the screen
    const mx = Math.max(0, (w * z - innerWidth) / 2), my = Math.max(0, (h * z - innerHeight) / 2);
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
    img.style.transform = 'translate(-50%, -50%) translate(' + x + 'px,' + y + 'px) scale(' + z + ')'; stage.classList.toggle('zoomed', z > 1.001);
  }
  function fit() { if (!work) return; const k = Math.min(innerWidth / work.w, innerHeight / work.h); w = work.w * k; h = work.h * k; img.style.width = w + 'px'; img.style.height = h + 'px'; z = 1; x = y = 0; apply(); }
  function zoom(to, px, py) {                                        // about a point, which keeps still
    const cx = (px === undefined ? innerWidth / 2 : px) - innerWidth / 2, cy = (py === undefined ? innerHeight / 2 : py) - innerHeight / 2;
    to = Math.max(1, Math.min(6, to)); x = cx - (cx - x) * to / z; y = cy - (cy - y) * to / z; z = to; apply();
  }

  function open(item) {
    work = item; back = document.activeElement; box.setAttribute('aria-label', KFG.fullTitle(item) + ', full screen'); img.alt = KFG.fullTitle(item) + ' by Kyle Fitzgerald';
    img.src = KFG.img(item);                                         // the light copy at once, then the sharp one
    KFG.fetchPicture(KFG.isPhone() ? 'images/md/' + item.file : KFG.imgHD(item)).then((s) => (s.decode ? s.decode().catch(() => {}) : 0, s)).then((s) => { if (work === item) img.src = s.src; }).catch(() => {});
    box.hidden = false; fit(); wake(); closeBtn.focus({ preventScroll: true });
    const ask = root.requestFullscreen || root.webkitRequestFullscreen;   // iPhones have none: there it fills the page instead
    if (ask && !fsEl()) { owns = true; try { const p = ask.call(root); if (p && p.catch) p.catch(() => { owns = false; }); } catch (e) { owns = false; } }
  }
  function close() {
    if (box.hidden) return; box.hidden = true; work = null; pts.clear(); clearTimeout(idle);
    if (owns && fsEl()) { try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    owns = false; if (back && back.focus) back.focus({ preventScroll: true });
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { if (!box.hidden && owns && !fsEl()) close(); }));
  addEventListener('resize', fit);

  closeBtn.addEventListener('click', close);
  box.querySelector('.fv-tools').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.z === 'fit') fit(); else zoom(b.dataset.z === 'in' ? z * 1.5 : z / 1.5); });
  box.addEventListener('pointermove', wake); box.addEventListener('pointerdown', wake); box.addEventListener('focusin', wake);
  stage.addEventListener('wheel', (e) => { e.preventDefault(); wake(); zoom(z * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018)), e.clientX, e.clientY); }, { passive: false });
  stage.addEventListener('dblclick', (e) => { if (z > 1.05) fit(); else zoom(2.5, e.clientX, e.clientY); });

  // One finger or the mouse moves the picture; two fingers zoom it
  const pts = new Map(); let gap = 0, z0 = 1;
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  stage.addEventListener('pointerdown', (e) => { try { stage.setPointerCapture(e.pointerId); } catch (err) {} pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { gap = spread(); z0 = z; } });
  stage.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { x += dx; y += dy; apply(); } else if (pts.size === 2 && gap > 0) { const [a, b] = [...pts.values()]; zoom(z0 * spread() / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  });
  ['pointerup', 'pointercancel'].forEach((ev) => stage.addEventListener(ev, (e) => { pts.delete(e.pointerId); gap = 0; }));

  // While it is open the keys belong to it, so the hall behind stays still
  addEventListener('keydown', (e) => {
    if (box.hidden) return; e.stopPropagation(); wake();
    if (e.key === 'Escape') close(); else if (e.key === '+' || e.key === '=') zoom(z * 1.5); else if (e.key === '-') zoom(z / 1.5); else if (e.key === '0') fit();
    else if (e.key === 'Tab') { const b = [...box.querySelectorAll('button')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
  }, true);
  return { open, close, get isOpen() { return !box.hidden; } };
})();
