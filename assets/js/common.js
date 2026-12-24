/* =====================================================================
   Shared site code: header, footer, cart, toast, page transitions,
   ambient sound. Every page loads data.js, then this file.
   ===================================================================== */
(function () {
  const C = KFG.config;
  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  /* ---------- Money ---------- */
  KFG.money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: C.currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  KFG.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  KFG.img = (w) => 'images/' + w.file;
  /* Sharper copies of the same paintings: images/md is 2560 px on the long edge, images/hd is 4096.
     Small cards keep the light originals; the zoom viewer uses hd; the 3D halls use hd, or md on phones. */
  KFG.imgHD = (w) => 'images/hd/' + w.file;
  KFG.isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 760;
  KFG.img3D = (w, maxTexture) => 'images/' + (KFG.isPhone() || maxTexture < 4096 ? 'md/' : 'hd/') + w.file;
  KFG.frameHTML = (w, extra) => '<span class="frame frame--' + (w.frame || 'gilt') + '"' + (extra || '') + ' style="--r:' + (w.w / w.h).toFixed(4) + '"><img src="' + KFG.img(w) + '" alt="' + KFG.esc(KFG.fullTitle(w) + ' by ' + C.artist) + '" width="' + w.w + '" height="' + w.h + '" loading="lazy" decoding="async"></span>';

  /* ---------- A picture that fails to load is tried again ---------- */
  document.addEventListener('error', (e) => {
    const i = e.target; if (!i || i.tagName !== 'IMG') return; const n = +(i.dataset.tries || 0) + 1; if (n > 4) return;
    i.dataset.tries = n; const url = i.src.replace(/[?&]try=\d+/, ''); setTimeout(() => { i.src = url + '?try=' + n; }, 400 * Math.pow(2, n));
  }, true);

  /* ---------- Cart (saved in this browser) ---------- */
  const KEY = 'kfg-cart-v1';
  const cart = {
    items() { try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter((i) => KFG.work(i.id) && KFG.format(i.format) && KFG.sizes.includes(i.size)); } catch (e) { return []; } },
    save(items) { localStorage.setItem(KEY, JSON.stringify(items)); this.render(); document.dispatchEvent(new CustomEvent('cart:change')); },
    add(id, format, size, qty) {
      const items = this.items(), key = id + '|' + format + '|' + size;
      const found = items.find((i) => i.key === key);
      if (found) found.qty = Math.min(20, found.qty + (qty || 1)); else items.push({ key, id, format, size, qty: qty || 1 });
      this.save(items);
      const w = KFG.work(id), f = KFG.format(format);
      toast('<img src="' + KFG.img(w) + '" alt=""><div><p><b class="serif" style="font-size:1.1rem;font-weight:500">' + KFG.esc(KFG.fullTitle(w)) + '</b><br>' + f.name + ', ' + KFG.dims(w, size) + ' was added.</p><a href="cart.html">View cart →</a></div>');
      const n = document.querySelector('.cart-count'); if (n) { n.classList.add('bump'); setTimeout(() => n.classList.remove('bump'), 300); }
    },
    setQty(key, qty) { const items = this.items(); const i = items.find((x) => x.key === key); if (!i) return; i.qty = Math.max(1, Math.min(20, qty | 0 || 1)); this.save(items); },
    remove(key) { this.save(this.items().filter((i) => i.key !== key)); },
    clear() { this.save([]); },
    count() { return this.items().reduce((s, i) => s + i.qty, 0); },
    lineTotal(i) { return KFG.price(KFG.work(i.id), i.format, i.size) * i.qty; },
    subtotal() { return this.items().reduce((s, i) => s + this.lineTotal(i), 0); },
    shipping() { const s = this.subtotal(); return s === 0 || s >= C.freeShippingOver ? 0 : C.shippingFlat; },
    render() { document.querySelectorAll('.cart-count').forEach((n) => { n.textContent = this.count(); }); }
  };
  KFG.cart = cart;
  window.addEventListener('storage', (e) => { if (e.key === KEY) { cart.render(); document.dispatchEvent(new CustomEvent('cart:change')); } });

  /* ---------- Toast ---------- */
  let toastEl, toastTimer;
  function toast(html) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = html; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4200);
  }
  KFG.toast = toast;

  /* ---------- Header & footer ---------- */
  const links = [
    ['index.html', 'Home'], ['gallery.html', 'Walk the Halls'], ['rotunda.html#rotunda', 'The Rotunda'],
    ['collection.html', 'Collection'], ['artist.html', 'The Artist'], ['about.html', 'About'], ['contact.html', 'Contact']
  ];
  function header() {
    const h = document.createElement('header');
    h.className = 'site-header';
    h.innerHTML =
      '<a class="brand" href="index.html" aria-label="' + C.siteName + ', home"><span class="brand-mark" aria-hidden="true">KF</span><span class="brand-name">The Gallery of <em>Kyle Fitzgerald</em></span></a>' +
      '<nav class="nav" id="site-nav" aria-label="Main">' + links.map(([href, label]) => '<a href="' + href + '"' + (here === href.split('#')[0] ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') + '</nav>' +
      '<div class="tools">' +
        '<button class="icon-btn sound-btn" type="button" aria-pressed="false" title="Soft ambient sound">Sound off</button>' +
        '<a class="cart-link" href="cart.html" aria-label="Cart"><span>Cart</span><span class="cart-count">0</span></a>' +
        '<button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>' +
      '</div>';
    document.body.prepend(h);
    const skip = document.createElement('a'); skip.href = '#main'; skip.className = 'sr'; skip.textContent = 'Skip to content';
    skip.addEventListener('focus', () => skip.classList.remove('sr')); skip.addEventListener('blur', () => skip.classList.add('sr'));
    document.body.prepend(skip);
    const menu = h.querySelector('.menu-btn'), nav = h.querySelector('.nav');
    menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; });
    const onScroll = () => h.classList.toggle('scrolled', scrollY > 40);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    sound.bind(h.querySelector('.sound-btn'));
  }
  function footer() {
    if (document.body.dataset.noFooter !== undefined) return;
    const f = document.createElement('footer');
    f.className = 'site-footer';
    f.innerHTML =
      '<div class="wrap">' +
        '<div><div class="foot-title">The Gallery of Kyle Fitzgerald</div><p>' + C.tagline + '.</p><p><a class="link" style="display:inline-block;color:var(--gold-light)" href="gallery.html">Begin the walk</a></p></div>' +
        '<div><h4>Visit</h4><a href="gallery.html">Walk the Halls</a><a href="rotunda.html#rotunda">The Rotunda</a><a href="collection.html">The Collection</a><a href="artist.html">The Artist</a></div>' +
        '<div><h4>Collect</h4><a href="collection.html">Shop prints</a><a href="cart.html">Your cart</a><a href="about.html#care">Prints & shipping</a><a href="contact.html">Commissions & contact</a></div>' +
        '<div class="legal">© ' + new Date().getFullYear() + ' Kyle Fitzgerald. All paintings and images are the property of the artist and may not be reproduced without permission.</div>' +
      '</div>';
    document.body.appendChild(f);
  }

  /* ---------- Ambient sound: a soft room tone made in the browser (no audio files) ---------- */
  const sound = {
    ctx: null, master: null, on: false, btn: null,
    bind(btn) {
      this.btn = btn;
      btn.addEventListener('click', () => this.toggle());
      if (localStorage.getItem('kfg-sound') === 'on') {
        const start = () => { this.start(); removeEventListener('pointerdown', start); removeEventListener('keydown', start); };
        addEventListener('pointerdown', start); addEventListener('keydown', start);   // browsers allow audio only after a tap or key
        this.label(true);
      }
    },
    label(on) { this.btn.setAttribute('aria-pressed', on); this.btn.textContent = on ? 'Sound on' : 'Sound off'; },
    build() {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      const ctx = this.ctx = new AC();
      const master = this.master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      // Hall reverb tail made from decaying noise
      const len = ctx.sampleRate * 4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      const verb = ctx.createConvolver(); verb.buffer = ir; verb.connect(master);
      // Distant air: filtered noise
      const nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), nd = nb.getChannelData(0);
      let last = 0; for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
      const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      const ng = ctx.createGain(); ng.gain.value = 0.32;
      noise.connect(lp).connect(ng).connect(master); ng.connect(verb); noise.start();
      // A slow, quiet organ-like chord (D major, open voicing) that breathes
      [146.83, 220, 293.66, 369.99, 440].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = (i - 2) * 3;
        const g = ctx.createGain(); g.gain.value = 0.0;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.04 + i * 0.013;
        const lg = ctx.createGain(); lg.gain.value = 0.018; lfo.connect(lg).connect(g.gain); lfo.start();
        g.gain.setValueAtTime(0.022, ctx.currentTime);
        o.connect(g); g.connect(verb); g.connect(master); o.start();
      });
      return true;
    },
    start() {
      if (!this.ctx && !this.build()) return;
      this.ctx.resume(); this.on = true; this.label(true); localStorage.setItem('kfg-sound', 'on');
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.16, this.ctx.currentTime, 1.2);
    },
    stop() {
      this.on = false; this.label(false); localStorage.setItem('kfg-sound', 'off');
      if (this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    },
    toggle() { this.on ? this.stop() : this.start(); }
  };
  KFG.sound = sound;

  /* ---------- Page transitions ---------- */
  function transitions() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || a.hasAttribute('download')) return;
      e.preventDefault(); document.body.classList.add('leaving');
      setTimeout(() => { location.href = url.href; }, 280);
    });
    addEventListener('pageshow', () => document.body.classList.remove('leaving'));
  }

  /* ---------- Boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    header(); footer(); cart.render(); transitions();
    requestAnimationFrame(() => document.body.classList.add('ready'));
  });
})();
