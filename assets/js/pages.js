/* =====================================================================
   Page code for Home, Collection, Artwork, Cart, Checkout, Contact.
   Each page's <body data-page="..."> picks which part runs.
   ===================================================================== */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = KFG.esc, money = KFG.money, ROMAN = ['I', 'II', 'III', 'IV', 'V'];

  function card(w) {
    return '<a class="card" href="artwork.html?id=' + w.id + '">' +
      '<div class="card-art">' + KFG.frameHTML(w) + '</div>' +
      '<div class="card-body"><div><div class="card-title">' + esc(w.title) + (w.newest ? '<span class="badge">New</span>' : '') + '</div>' +
      '<div class="card-meta">' + (w.version ? esc(w.version) + ' · ' : '') + esc(KFG.room(w.room).name) + '</div></div>' +
      '<div class="card-price">from ' + money(KFG.fromPrice(w)) + '</div></div></a>';
  }

  /* ---------- Home ---------- */
  function home() {
    $('#rooms-grid').innerHTML = KFG.rooms.map((r, i) => {
      const cover = KFG.work(r.cover), n = r.works.length + (r.centerpiece ? 1 : 0);
      return '<a class="room-card" href="gallery.html?room=' + r.id + '"><img src="' + KFG.img(cover) + '" alt="" loading="lazy">' +
        '<div><small>Room ' + ROMAN[i] + ' · ' + n + (n === 1 ? ' work' : ' works') + '</small><h3>' + r.name + '</h3><p>' + esc(r.intro) + '</p></div></a>';
    }).join('') +
      '<a class="room-card rotunda" href="rotunda.html#rotunda"><img src="images/the-savior-back.jpg" alt="" loading="lazy" style="opacity:.35">' +
      '<div><small>The Rotunda · ' + KFG.works.length + ' works</small><h3>The Rotunda</h3><p>The whole collection on a slowly turning dais beneath a painted dome.</p></div></a>';

    const f = KFG.works.find((w) => w.newest) || KFG.works[0];
    $('#feature').innerHTML =
      '<a href="artwork.html?id=' + f.id + '" aria-label="' + esc(f.title) + '">' + KFG.frameHTML(f) + '</a>' +
      '<div><p class="eyebrow" style="color:var(--gold-light)">The newest work</p><h2 id="feature-title">' + esc(f.title) + '</h2>' +
      '<p>' + esc(f.description) + '</p>' +
      (f.scripture ? '<blockquote style="color:var(--ivory)">' + esc(f.scripture.text) + '<cite style="color:#a99f8f">' + esc(f.scripture.ref) + '</cite></blockquote>' : '') +
      '<div class="actions"><a class="btn btn-light" href="artwork.html?id=' + f.id + '">Collect this work</a><a class="link" style="color:var(--gold-light)" href="gallery.html?room=' + f.room + '&work=' + f.id + '">See it in the hall</a></div></div>';

    const picks = KFG.works.filter((w) => w.featured && !w.newest).concat(KFG.works.filter((w) => !w.featured)).slice(0, 6);
    $('#featured-grid').innerHTML = picks.map(card).join('');
    $('#work-count').textContent = KFG.works.length;
    $('#format-list').innerHTML = KFG.formats.map((x) => '<dt>' + x.name + '</dt><dd>' + esc(x.detail) + ' <span class="muted">From ' + money(Math.min(...Object.values(x.prices))) + '.</span></dd>').join('');
    const pw = KFG.work('the-sermon-on-the-mount');
    $('#prints-art').innerHTML = '<div class="viewer-stage" style="padding:clamp(28px,6vw,72px)">' + KFG.frameHTML(pw) + '</div>';
  }

  /* ---------- Collection ---------- */
  function collection() {
    const q = $('#q'), room = $('#room'), theme = $('#theme'), sort = $('#sort');
    room.innerHTML += KFG.rooms.map((r) => '<option value="' + r.id + '">' + r.name + '</option>').join('');
    [...new Set(KFG.works.map((w) => w.theme))].forEach((t) => { theme.innerHTML += '<option>' + t + '</option>'; });
    const params = new URLSearchParams(location.search);
    q.value = params.get('q') || ''; room.value = params.get('room') || ''; theme.value = params.get('theme') || '';
    const order = KFG.rooms.flatMap((r) => (r.centerpiece ? [r.centerpiece] : []).concat(r.works));
    function render() {
      const term = q.value.trim().toLowerCase();
      let list = KFG.works.filter((w) => (!room.value || w.room === room.value) && (!theme.value || w.theme === theme.value) &&
        (!term || [w.title, w.version, w.description, w.theme, w.scripture && w.scripture.ref, w.scripture && w.scripture.text].join(' ').toLowerCase().includes(term)));
      if (sort.value === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
      else if (sort.value === 'land') list.sort((a, b) => b.w / b.h - a.w / a.h);
      else if (sort.value === 'tall') list.sort((a, b) => a.w / a.h - b.w / b.h);
      else list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      $('#grid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty" style="grid-column:1/-1"><h3>No paintings match</h3><p>Try a different word, or clear the filters.</p></div>';
      $('#count').textContent = list.length + (list.length === 1 ? ' work' : ' works') + (term || room.value || theme.value ? ' found' : ' in the collection');
      const p = new URLSearchParams(); if (q.value) p.set('q', q.value); if (room.value) p.set('room', room.value); if (theme.value) p.set('theme', theme.value);
      history.replaceState(null, '', p.toString() ? '?' + p : location.pathname);
    }
    [q, room, theme, sort].forEach((el) => el.addEventListener('input', render));
    render();
  }

  /* ---------- Artwork ---------- */
  function artwork() {
    const w = KFG.work(new URLSearchParams(location.search).get('id'));
    if (!w) {
      $('#art').innerHTML = '<div class="empty" style="grid-column:1/-1"><h1>Painting not found</h1><p>It may have moved. <a href="collection.html">Browse the collection</a>.</p></div>';
      return;
    }
    const room = KFG.room(w.room), title = KFG.fullTitle(w);
    document.title = title + ' · ' + KFG.config.siteName;
    const meta = (n, v, prop) => { let m = document.querySelector('meta[' + (prop ? 'property' : 'name') + '="' + n + '"]'); if (!m) { m = document.createElement('meta'); m.setAttribute(prop ? 'property' : 'name', n); document.head.appendChild(m); } m.content = v; };
    meta('description', w.description); meta('og:title', title + ' by Kyle Fitzgerald', true); meta('og:image', KFG.img(w), true); meta('og:description', w.description, true);
    const prices = KFG.formats.flatMap((f) => Object.values(f.prices));
    const ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: title + ' by Kyle Fitzgerald', image: KFG.img(w), description: w.description,
      brand: { '@type': 'Brand', name: KFG.config.siteName }, offers: { '@type': 'AggregateOffer', priceCurrency: KFG.config.currency, lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, availability: 'https://schema.org/InStock' } });
    document.head.appendChild(ld);

    $('#art').innerHTML =
      '<div class="viewer" id="viewer">' +
        '<div class="viewer-stage"><span class="frame frame--' + w.frame + '"><div class="zoom-box" id="zoom"><img id="zimg" src="' + KFG.imgHD(w) + '" alt="' + esc(title + ' by Kyle Fitzgerald') + '" width="' + w.w + '" height="' + w.h + '" draggable="false"></div></span></div>' +
        '<div class="viewer-tools" role="group" aria-label="Zoom">' +
          '<button type="button" id="zout" aria-label="Zoom out">−</button><output id="zlvl" aria-live="polite">100%</output><button type="button" id="zin" aria-label="Zoom in">+</button>' +
          '<button type="button" id="zreset">Fit</button><button type="button" id="zfs">Full screen</button>' +
        '</div>' +
        '<p class="sample-note center" style="margin-top:10px">Scroll, pinch or double-click to look closer. Drag to move around.</p>' +
      '</div>' +
      '<div class="info">' +
        '<p class="eyebrow">' + (w.newest ? 'Newest work · ' : '') + esc(room.name) + '</p>' +
        '<h1>' + esc(w.title) + '</h1>' +
        '<p class="by">' + (w.version ? esc(w.version) + ' · ' : '') + 'Kyle Fitzgerald, ' + w.year + '</p>' +
        (w.scripture ? '<blockquote>' + esc(w.scripture.text) + '<cite>' + esc(w.scripture.ref) + ' (KJV)</cite></blockquote>' : '') +
        '<p>' + esc(w.description) + '</p>' +
        '<form class="buy" id="buy" onsubmit="return false">' +
          '<h2>Choose a format</h2><div class="options" role="radiogroup" aria-label="Format">' +
            KFG.formats.map((f, i) => '<label class="option"><input type="radio" name="format" value="' + f.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + f.name + '</b><small>' + esc(f.detail) + '</small></span></label>').join('') + '</div>' +
          '<h2>Choose a size</h2><div class="options sizes" role="radiogroup" aria-label="Size">' +
            KFG.sizes.map((s, i) => '<label class="option"><input type="radio" name="size" value="' + s + '"' + (i === 1 ? ' checked' : '') + '><span><b>' + KFG.dims(w, s) + '</b><small>' + (i === 0 ? 'Intimate' : i === 1 ? 'Classic' : 'Statement') + '</small></span></label>').join('') + '</div>' +
          '<div class="price-line"><span class="muted">Price</span><span class="price-big" id="price"></span></div>' +
          '<div class="buy-row"><div class="qty"><button type="button" id="qminus" aria-label="One fewer">−</button><input id="qty" type="number" min="1" max="20" value="1" aria-label="Quantity"><button type="button" id="qplus" aria-label="One more">+</button></div>' +
          '<button class="btn btn-gold" id="add" type="submit">Add to cart</button></div>' +
          '<div class="trust"><div>Archival inks</div><div>Printed to order</div><div>Ships in 5–7 days</div></div>' +
        '</form>' +
        '<dl class="specs"><dt>Artist</dt><dd>Kyle Fitzgerald</dd><dt>Original</dt><dd>' + w.year + '</dd><dt>Theme</dt><dd>' + esc(w.theme) + '</dd><dt>Hangs in</dt><dd><a href="gallery.html?room=' + w.room + '&work=' + w.id + '">' + esc(room.name) + '</a></dd><dt>Prints</dt><dd>Open edition, signed certificate included</dd></dl>' +
        '<p style="margin-top:30px"><a class="link" href="gallery.html?room=' + w.room + '&work=' + w.id + '">See it hanging in the hall</a></p>' +
      '</div>';

    const form = $('#buy'), qty = $('#qty');
    const sel = () => ({ format: form.querySelector('input[name=format]:checked').value, size: +form.querySelector('input[name=size]:checked').value });
    const price = () => { const s = sel(); $('#price').textContent = money(KFG.price(w, s.format, s.size) * Math.max(1, qty.value | 0)); };
    form.addEventListener('change', price); qty.addEventListener('input', price);
    $('#qminus').onclick = () => { qty.value = Math.max(1, (qty.value | 0) - 1); price(); };
    $('#qplus').onclick = () => { qty.value = Math.min(20, (qty.value | 0) + 1); price(); };
    form.addEventListener('submit', () => { const s = sel(); KFG.cart.add(w.id, s.format, s.size, Math.max(1, Math.min(20, qty.value | 0))); });
    price();
    zoomer();

    const near = KFG.works.filter((x) => x.id !== w.id).sort((a, b) => (b.room === w.room) - (a.room === w.room) || (b.theme === w.theme) - (a.theme === w.theme)).slice(0, 3);
    $('#related').innerHTML = near.map(card).join('');
  }

  /* Zoom and pan with mouse wheel, drag, pinch and buttons */
  function zoomer() {
    const box = $('#zoom'), img = $('#zimg'), viewer = $('#viewer');
    let s = 1, x = 0, y = 0;
    const pointers = new Map(); let start = null;
    function clamp() {
      const W = box.clientWidth, H = box.clientHeight;
      x = Math.min(0, Math.max(W - W * s, x)); y = Math.min(0, Math.max(H - H * s, y));
    }
    function apply(animate) {
      clamp();
      img.style.transition = animate ? 'transform .35s cubic-bezier(.22,.61,.21,1)' : 'none';
      img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
      box.classList.toggle('zoomed', s > 1.01);
      $('#zlvl').textContent = Math.round(s * 100) + '%';
    }
    function zoomAt(ns, cx, cy, animate) {
      ns = Math.max(1, Math.min(6, ns));
      const r = box.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
      x = px - (px - x) * (ns / s); y = py - (py - y) * (ns / s); s = ns; apply(animate);
    }
    const mid = () => { const r = box.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    box.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(s * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }, { passive: false });
    box.addEventListener('dblclick', (e) => zoomAt(s > 1.5 ? 1 : 2.6, e.clientX, e.clientY, true));
    box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); start = { x, y, s, pts: [...pointers.values()].map((p) => p.slice()) }; box.classList.add('dragging'); });
    box.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      const pts = [...pointers.values()];
      if (pts.length === 1 && start.pts.length === 1) { x = start.x + pts[0][0] - start.pts[0][0]; y = start.y + pts[0][1] - start.pts[0][1]; apply(); }
      else if (pts.length === 2 && start.pts.length === 2) {
        const d0 = Math.hypot(start.pts[0][0] - start.pts[1][0], start.pts[0][1] - start.pts[1][1]), d1 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        const cx = (pts[0][0] + pts[1][0]) / 2, cy = (pts[0][1] + pts[1][1]) / 2;
        x = start.x; y = start.y; const s0 = s; s = start.s; zoomAt(start.s * d1 / d0, cx, cy); void s0;
      }
    });
    const end = (e) => { pointers.delete(e.pointerId); start = { x, y, s, pts: [...pointers.values()].map((p) => p.slice()) }; if (!pointers.size) box.classList.remove('dragging'); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    $('#zin').onclick = () => zoomAt(s * 1.5, ...mid(), true);
    $('#zout').onclick = () => zoomAt(s / 1.5, ...mid(), true);
    $('#zreset').onclick = () => { s = 1; x = 0; y = 0; apply(true); };
    const fsBtn = $('#zfs');
    function setFs(on) {
      viewer.classList.toggle('fs', on); fsBtn.textContent = on ? 'Close' : 'Full screen';
      document.body.style.overflow = on ? 'hidden' : ''; s = 1; x = 0; y = 0; apply();
    }
    fsBtn.onclick = () => {
      const on = !viewer.classList.contains('fs');
      setFs(on);
      if (on && viewer.requestFullscreen) viewer.requestFullscreen().catch(() => {});
      else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && viewer.classList.contains('fs')) setFs(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewer.classList.contains('fs') && !document.fullscreenElement) setFs(false); });
    addEventListener('resize', () => apply());
  }

  /* ---------- Cart ---------- */
  function cartPage() {
    const root = $('#cart');
    function render() {
      const items = KFG.cart.items();
      if (!items.length) {
        root.innerHTML = '<div class="empty"><h2>Your cart is empty</h2><p>Walk the halls or browse the collection to find a painting to live with.</p><p style="margin-top:28px"><a class="btn btn-gold" href="collection.html">Browse the collection</a> &nbsp; <a class="btn" href="gallery.html">Walk the halls</a></p></div>';
        return;
      }
      const sub = KFG.cart.subtotal(), ship = KFG.cart.shipping(), C = KFG.config;
      root.innerHTML = '<div class="cart-layout"><div>' + items.map((i) => {
        const w = KFG.work(i.id), f = KFG.format(i.format);
        return '<div class="line" data-key="' + esc(i.key) + '"><a href="artwork.html?id=' + w.id + '">' + KFG.frameHTML(w).replace(' loading="lazy"', '') + '</a>' +
          '<div><h3><a href="artwork.html?id=' + w.id + '" style="text-decoration:none">' + esc(KFG.fullTitle(w)) + '</a></h3><div class="line-meta">' + f.name + ' · ' + KFG.dims(w, i.size) + ' · ' + money(KFG.price(w, i.format, i.size)) + ' each</div>' +
          '<div class="line-actions"><div class="qty"><button type="button" data-act="minus" aria-label="One fewer">−</button><input type="number" min="1" max="20" value="' + i.qty + '" aria-label="Quantity for ' + esc(KFG.fullTitle(w)) + '"><button type="button" data-act="plus" aria-label="One more">+</button></div>' +
          '<button class="remove" type="button" data-act="remove">Remove</button></div></div>' +
          '<div class="line-total">' + money(KFG.cart.lineTotal(i)) + '</div></div>';
      }).join('') + '<p style="margin-top:28px"><a class="link" href="collection.html">Continue browsing</a></p></div>' +
        '<aside class="summary" aria-label="Order summary"><h2>Summary</h2>' +
          '<div class="sum-row"><span>Subtotal</span><span>' + money(sub) + '</span></div>' +
          '<div class="sum-row"><span>Shipping</span><span>' + (ship ? money(ship) : 'Free') + '</span></div>' +
          (ship ? '<p class="sample-note">Free shipping on orders over ' + money(C.freeShippingOver) + '.</p>' : '') +
          '<div class="sum-row total"><span>Total</span><span>' + money(sub + ship) + '</span></div>' +
          '<p class="sample-note" style="margin:10px 0 22px">Taxes are worked out at payment.</p>' +
          '<a class="btn btn-gold btn-block" href="checkout.html">Checkout</a></aside></div>';
    }
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const key = b.closest('.line').dataset.key, item = KFG.cart.items().find((i) => i.key === key); if (!item) return;
      if (b.dataset.act === 'remove') KFG.cart.remove(key);
      else KFG.cart.setQty(key, item.qty + (b.dataset.act === 'plus' ? 1 : -1));
    });
    root.addEventListener('change', (e) => { if (e.target.matches('.qty input')) KFG.cart.setQty(e.target.closest('.line').dataset.key, +e.target.value); });
    document.addEventListener('cart:change', render);
    render();
  }

  /* ---------- Checkout ---------- */
  function checkout() {
    const root = $('#checkout'), C = KFG.config;
    const status = new URLSearchParams(location.search).get('status');
    if (status === 'success') {
      KFG.cart.clear();
      root.innerHTML = '<div class="narrow center section"><p class="eyebrow">Thank you</p><h1>Your order is in</h1><div class="rule"></div><p>A receipt is on its way to your inbox. Your prints will be made to order and shipped within 5–7 days.</p><p style="margin-top:30px"><a class="btn" href="gallery.html">Return to the halls</a></p></div>';
      return;
    }
    const items = KFG.cart.items();
    if (!items.length) { root.innerHTML = '<div class="empty"><h2>Your cart is empty</h2><p><a class="btn btn-gold" href="collection.html" style="margin-top:20px">Browse the collection</a></p></div>'; return; }
    const sub = KFG.cart.subtotal(), ship = KFG.cart.shipping(), live = !!C.checkoutEndpoint;
    root.innerHTML = '<div class="steps"><span>Cart</span>›<b>Details</b>›<span>Payment</span>›<span>Done</span></div>' +
      '<div class="cart-layout"><form id="co" novalidate>' +
        (live ? '' : '<div class="notice"><b>Opening soon.</b> The shop isn\'t taking orders yet, so no order will be placed and nothing will be charged.</div>') +
        '<div class="fieldset-title">Contact</div>' +
        '<div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>' +
        '<div class="fieldset-title">Shipping address</div>' +
        '<div class="field-row"><div class="field"><label for="fn">First name</label><input id="fn" name="firstName" autocomplete="given-name" required></div><div class="field"><label for="ln">Last name</label><input id="ln" name="lastName" autocomplete="family-name" required></div></div>' +
        '<div class="field"><label for="a1">Address</label><input id="a1" name="address1" autocomplete="address-line1" required></div>' +
        '<div class="field"><label for="a2">Apartment, suite (optional)</label><input id="a2" name="address2" autocomplete="address-line2"></div>' +
        '<div class="field-row"><div class="field"><label for="city">City</label><input id="city" name="city" autocomplete="address-level2" required></div><div class="field"><label for="st">State</label><input id="st" name="state" autocomplete="address-level1" required></div></div>' +
        '<div class="field-row"><div class="field"><label for="zip">ZIP code</label><input id="zip" name="postalCode" autocomplete="postal-code" required></div><div class="field"><label for="country">Country</label><select id="country" name="country" autocomplete="country"><option value="US">United States</option><option value="CA">Canada</option></select></div></div>' +
        '<div class="fieldset-title">Payment</div>' +
        '<div class="pay-box"><span class="lock" aria-hidden="true">🔒</span><p style="margin:0">You\'ll enter your card on the next page, through Stripe\'s secure checkout. Card details never touch this website.</p></div>' +
        '<p class="field-error" id="err" role="alert" hidden></p>' +
        '<button class="btn btn-gold btn-block" type="submit" style="margin-top:26px" id="pay">' + (live ? 'Continue to secure payment' : 'Continue') + '</button>' +
      '</form>' +
      '<aside class="summary" aria-label="Order summary"><h2>Your order</h2>' + items.map((i) => { const w = KFG.work(i.id); return '<div class="mini-line"><img src="' + KFG.img(w) + '" alt=""><div><b class="serif" style="font-size:1.05rem;font-weight:500">' + esc(KFG.fullTitle(w)) + '</b><br><span class="muted">' + KFG.format(i.format).short + ' · ' + KFG.dims(w, i.size) + ' · ×' + i.qty + '</span></div><span>' + money(KFG.cart.lineTotal(i)) + '</span></div>'; }).join('') +
        '<div class="sum-row" style="margin-top:12px"><span>Subtotal</span><span>' + money(sub) + '</span></div><div class="sum-row"><span>Shipping</span><span>' + (ship ? money(ship) : 'Free') + '</span></div>' +
        '<div class="sum-row total"><span>Total</span><span>' + money(sub + ship) + '</span></div><p style="margin-top:20px"><a class="link" href="cart.html">Edit cart</a></p></aside></div>';

    $('#co').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target, err = $('#err'), btn = $('#pay');
      const bad = [...form.querySelectorAll('[required]')].filter((el) => !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value)));
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      if (bad.length) { bad.forEach((el) => el.setAttribute('aria-invalid', 'true')); err.textContent = 'Please fill in ' + bad.map((el) => form.querySelector('label[for=' + el.id + ']').textContent.toLowerCase()).join(', ') + '.'; err.hidden = false; bad[0].focus(); return; }
      err.hidden = true;
      if (!live) {
        root.innerHTML = '<div class="narrow center section"><p class="eyebrow">Opening soon</p><h1>The shop is almost ready</h1><div class="rule"></div><p>Orders aren\'t open yet, so no order was placed and nothing was charged. Please come back soon.</p><p style="margin-top:30px"><a class="btn" href="cart.html">Back to the cart</a></p></div>';
        return;
      }
      btn.disabled = true; btn.textContent = 'Opening secure payment…';
      try {
        const data = Object.fromEntries(new FormData(form));
        const res = await fetch(C.checkoutEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: KFG.cart.items().map((i) => ({ id: i.id, format: i.format, size: i.size, qty: i.qty })), customer: data,
            successUrl: new URL('checkout.html?status=success', location.href).href, cancelUrl: new URL('cart.html', location.href).href }) });
        const out = await res.json();
        if (!res.ok || !out.url) throw new Error(out.error || 'Checkout could not start.');
        location.href = out.url;
      } catch (ex) { err.textContent = ex.message + ' Please try again in a moment.'; err.hidden = false; btn.disabled = false; btn.textContent = 'Continue to secure payment'; }
    });
  }

  /* ---------- Contact ---------- */
  function contact() {
    const C = KFG.config, form = $('#contact-form'), note = $('#contact-note');
    const about = new URLSearchParams(location.search).get('about');
    if (about && KFG.work(about)) { $('#topic').value = 'Prints'; $('#msg').value = 'I have a question about ' + KFG.fullTitle(KFG.work(about)) + '.\n\n'; }
    if (!C.contactEndpoint && !C.contactEmail) note.hidden = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = [...form.querySelectorAll('[required]')].filter((el) => !el.value.trim());
      if (bad.length) { bad[0].focus(); $('#cerr').textContent = 'Please fill in your name, email and message.'; $('#cerr').hidden = false; return; }
      $('#cerr').hidden = true;
      const data = Object.fromEntries(new FormData(form));
      if (C.contactEndpoint) {
        try { const r = await fetch(C.contactEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw 0; }
        catch (x) { $('#cerr').textContent = 'Your message could not be sent. Please try again.'; $('#cerr').hidden = false; return; }
      } else if (C.contactEmail) {
        location.href = 'mailto:' + C.contactEmail + '?subject=' + encodeURIComponent(data.topic + ': ' + data.name) + '&body=' + encodeURIComponent(data.message);
      }
      form.outerHTML = '<div class="notice" style="background:#eef3e8;border-color:#c5d6b4"><b>Thank you, ' + esc(data.name.split(' ')[0]) + '.</b> ' + (C.contactEndpoint || C.contactEmail ? 'Your message is on its way.' : 'This form isn\'t connected yet, so your message was not sent.') + '</div>';
    });
  }

  const pages = { home, collection, artwork, cart: cartPage, checkout, contact };
  document.addEventListener('DOMContentLoaded', () => { const p = pages[document.body.dataset.page]; if (p) p(); });
})();
