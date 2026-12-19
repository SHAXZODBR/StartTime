/* Star Time — router, page transitions and every click, change and submit handler. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, U = ST.u, ui = ST.ui, W = ST.watch, S = ST.state, V = ST.views;
  var view = U.$('#view'), main = U.$('#main'), current = null, lastTile = null, viaLink = false, scrolls = {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ST.cleanups = [];
  V.cart = V.bag;

  /* ---------- routes: plain #names only, so links survive anywhere the site is hosted ---------- */
  function parse() {
    var h = decodeURIComponent(location.hash.replace(/^#/, '')), m;
    if (!h || h === 'home') return ['home'];
    if ((m = /^watch-(.+)$/.exec(h))) return ['watch', m[1]];
    if ((m = /^collection-(.+)$/.exec(h))) return ['collection', m[1]];
    if ((m = /^journal-(.+)$/.exec(h))) return ['article', m[1]];
    return V[h] && h !== 'article' && h !== 'watch' && h !== 'collection' ? [h] : ['notfound'];
  }
  var NAV = { journal: '#journal', article: '#journal', about: '#about', service: '#service', boutique: '#boutique', finder: '#finder' };
  function render() {
    ST.cleanups.forEach(function (fn) { fn(); }); ST.cleanups = [];
    var r = parse(), v = V[r[0]](r[1]);
    view.innerHTML = '<div class="route" data-route="' + r[0] + '">' + v.html + '</div>';
    document.title = r[0] === 'home' ? ST.t(v.title) : ST.t(v.title) + ' | ' + C.name;
    if (v.mount) v.mount(view.firstChild);
    U.$$('.main-nav .nav-link').forEach(function (a) { if (a.getAttribute('href') === NAV[r[0]]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    U.$('[data-action="toggle-mega"]').classList.toggle('is-here', ['shop', 'watch', 'collection'].indexOf(r[0]) > -1);
    current = r; W.tick();
  }
  ST.rerender = render;
  function visible(el) { if (!el) return false; var b = el.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight && b.width > 0; }
  /* Visit counting, only with the Star Time server. No cookies; the server keeps counts, not people.
     The owner's own visits while signed in to the admin are not counted. */
  var counted = false;
  function count(r) {
    if (!ST.server || r[0] === 'admin' || r[0] === 'notfound') return;
    try { if (sessionStorage.getItem('st.token')) return; } catch (e) {}
    var page = r[0] === 'watch' ? 'watch-' + r[1] : r[0] === 'collection' ? 'collection-' + r[1] : r[0] === 'article' ? 'journal-' + r[1] : r[0];
    var src = ''; try { src = counted ? '' : decodeURIComponent((/[?&]utm_source=([^&#]*)/.exec(location.search) || [])[1] || ''); } catch (e) {}
    var body = JSON.stringify({ page: page, lang: ST.lang, w: window.innerWidth, ref: counted ? '' : document.referrer, src: src });
    counted = true;
    try { if (!(navigator.sendBeacon && navigator.sendBeacon(C.api + '/hit', body))) fetch(C.api + '/hit', { method: 'POST', body: body, keepalive: true }); } catch (e) {}
  }
  function go(first) {
    var next = parse(), prev = current, key = location.hash || '#home';
    count(next);
    ui.closeAll(true);
    function paint() {
      render();
      if (!first) { window.scrollTo(0, viaLink ? 0 : (scrolls[key] || 0)); main.focus({ preventScroll: true }); }
      viaLink = false;
    }
    if (first || reduce || !document.startViewTransition) { paint(); return; }
    var oldEl = null;
    if (next[0] === 'watch') oldEl = prev && prev[0] === 'watch' ? U.$('#pdp-stage') : (lastTile && document.contains(lastTile) && lastTile.getAttribute('data-tile') === next[1] ? lastTile : null);
    else if (prev && prev[0] === 'watch') oldEl = U.$('#pdp-stage');
    if (oldEl && !visible(oldEl)) oldEl = null;
    if (oldEl) oldEl.style.viewTransitionName = 'hero-watch';
    var vt = document.startViewTransition(function () {
      paint();
      if (!oldEl) return;
      var newEl = next[0] === 'watch' ? U.$('#pdp-stage') : U.$$('#view [data-tile="' + prev[1] + '"]').filter(visible)[0];
      if (newEl) newEl.style.viewTransitionName = 'hero-watch';
    });
    vt.finished.then(clear, clear);
    function clear() { U.$$('[data-tile]').forEach(function (el) { el.style.viewTransitionName = ''; }); lastTile = null; }
  }
  /* A view opened by its own address (/watch/<id>, /about…) becomes the same view at /#name, so links inside the page keep working. */
  (function () {
    var p = location.pathname.replace(/\/+$/, ''), m, h;
    if (location.hash || !p || /\.html?$/i.test(p) || location.protocol === 'file:') return;
    h = (m = /^\/(watch|collection|journal)\/([a-z0-9-]+)$/.exec(p)) ? m[1] + '-' + m[2] : (m = /^\/([a-z-]+)$/.exec(p)) ? m[1] : '';
    if (h) try { history.replaceState(null, '', '/' + location.search + '#' + h); } catch (e) {}
  })();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', function () { go(false); });
  var st;
  window.addEventListener('scroll', function () {
    U.$('#site-header').classList.toggle('scrolled', scrollY > 8);
    clearTimeout(st); st = setTimeout(function () { scrolls[location.hash || '#home'] = scrollY; }, 120);
  }, { passive: true });

  /* ---------- theme ---------- */
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }

  /* ---------- clicks ---------- */
  var ACT = {
    'skip': function (el, e) { e.preventDefault(); main.focus(); main.scrollIntoView(); },
    'open-menu': function () { ui.menu(); ui.open('menu-drawer'); },
    'open-search': function () { ui.search(); ui.open('search-dialog'); U.$('#search-input').focus(); },
    'open-cart': function () { ui.cartDrawer(); ui.open('cart-drawer'); W.tick(); },
    'open-filters': function () { ST.filterDrawer(); ui.open('filter-drawer'); },
    'close-sheet': function (el) { ui.close(el.getAttribute('data-id')); },
    'toggle-mega': function () { ui.mega(); },
    'lang': function (el) { ST.setLang(el.getAttribute('data-v')); },
    'toggle-theme': function () { var t = theme() === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', t); ST.store.set('theme', t); try { localStorage.setItem('st.theme', t); } catch (e) {} var m = document.getElementById('theme-color'); if (m) m.setAttribute('content', t === 'dark' ? '#0D0E11' : '#F6F6F4'); },
    'toggle-wish': function (el) { var on = ST.toggleList('wishlist', el.getAttribute('data-id')); ui.toast(on ? 'Saved to your wish list.' : 'Removed from your wish list.', on ? { href: '#wishlist', text: 'View' } : null); },
    'toggle-compare': function (el) { var on = ST.toggleList('compare', el.getAttribute('data-id'), 4); if (on === null) return; ui.toast(on ? 'Added to comparison (' + S.compare.length + ' of 4).' : 'Removed from comparison.', on ? { href: '#compare', text: 'Compare' } : null); },
    'quick-add': function (el) { var p = ST.productById(el.getAttribute('data-id')); if (ST.cart.add(p.id)) ui.toast(p.name + ' added to your bag.', { action: 'open-cart', text: 'View bag' }); },
    'qty': function (el) { var k = el.getAttribute('data-key'), l = ST.cart.lines().filter(function (x) { return x.key === k; })[0]; if (l) ST.cart.setQty(k, l.qty + (+el.getAttribute('data-d'))); },
    'remove-line': function (el) { ST.cart.remove(el.getAttribute('data-key')); },
    'scroll': function (el) { var s = U.$('#' + el.getAttribute('data-target')), item = s.firstElementChild; s.scrollBy({ left: (+el.getAttribute('data-dir')) * (item.offsetWidth + 24), behavior: reduce ? 'auto' : 'smooth' }); },
    'lume': function (el) { var on = el.getAttribute('aria-pressed') !== 'true', stg = U.$('#' + el.getAttribute('data-target')); el.setAttribute('aria-pressed', String(on)); stg.classList.toggle('is-lume', on); U.$('.watch', stg).classList.toggle('is-lume', on); U.$('span', el).textContent = on ? 'Lights on' : 'Lights off'; },
    'chip': function (el) { var F = ST.filters, k = el.getAttribute('data-k'), v = el.getAttribute('data-v'); if (k === 'q') F.q = ''; else if (k === 'max') F.max = Infinity; else if (k === 'stock') F.stock = false; else F[k].splice(F[k].indexOf(v), 1); ST.refreshShop(true); },
    'clear-filters': function () { ST.resetFilters(); ST.refreshShop(true); },
    'search-term': function (el) { var i = U.$('#search-input'); i.value = el.getAttribute('data-q'); ui.searchResults(i.value); i.focus(); },
    'finder-reset': function () { ST.finderReset(); render(); window.scrollTo(0, 0); },
    'promo-remove': function () { S.promo = ''; ST.save('promo'); afterCart(); },
    'sign-out': function () { S.profile = null; S.orders = []; ST.save('profile'); ST.save('orders'); render(); ui.toast('Signed out. Your details were removed from this browser.'); },
    'close-announce': function () { U.$('#announce').hidden = true; ST.store.set('announce-closed', true); },
    'cookie': function (el) { ST.store.set('cookie', el.getAttribute('data-v')); U.$('#cookie').hidden = true; /* if 'all', start your analytics here */ },
    'cookie-open': function () { ui.cookie(true); }
  };
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (link) {
      viaLink = true;
      var card = link.closest('.card'); lastTile = link.matches('[data-tile]') ? link : (card ? U.$('[data-tile]', card) : U.$('[data-tile]', link));
      if (link.getAttribute('href') === (location.hash || '#home')) { ui.closeAll(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
    }
    var el = e.target.closest('[data-action]');
    if (el && ACT[el.getAttribute('data-action')] && el.type !== 'checkbox') { ACT[el.getAttribute('data-action')](el, e); return; }
    if (!U.$('#mega').hidden && !e.target.closest('#site-header')) ui.mega(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !U.$('#mega').hidden) { ui.mega(false); U.$('[data-action="toggle-mega"]').focus(); }
    if (e.key === '/' && !/input|textarea|select/i.test(e.target.tagName) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); ACT['open-search'](); }
    var sc = e.target.closest && e.target.closest('.scroller');
    if (sc && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); sc.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * (sc.firstElementChild.offsetWidth + 24), behavior: reduce ? 'auto' : 'smooth' }); }
  });

  /* ---------- changes and typing ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-filter')) ST.onFilterChange(t);
    if (t.getAttribute('data-action') === 'gift') { S.gift = t.checked; ST.save('gift'); afterCart(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'search-input') ui.searchResults(t.value);
    if (t.getAttribute('data-filter') === 'max') ST.onFilterChange(t);
    var f = t.closest && t.closest('.field.invalid'); if (f && t.checkValidity()) f.classList.remove('invalid');
  });

  /* ---------- forms ---------- */
  var OK = { newsletter: 'You are subscribed. Look out for our next note.', contact: 'Message sent. We will reply within one working day.', booking: 'Request sent. We will confirm your appointment by email.', service: 'Request sent. We will reply with an estimate and a shipping label.' };
  function send(kind, form) {
    if (!ST.validate(form)) return;
    var out = U.$('.form-out', form) || U.$('.form-out', form.parentNode), btn = U.$('[type="submit"]', form), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending…';
    ST.submit(kind, ST.formData(form)).then(function (res) {
      out.innerHTML = '<p class="form-msg" role="status">' + (res.demo ? ST.demoLine : OK[kind]) + '</p>'; form.reset();
    }).catch(function () {
      out.innerHTML = '<p class="form-msg" role="alert" style="border-color:var(--warn)">That did not send. Check your connection and try again, or write to ' + C.contact.email + '.</p>';
    }).then(function () { btn.disabled = false; btn.textContent = label; });
  }
  var FORMS = {
    newsletter: function (f) { send('newsletter', f); }, contact: function (f) { send('contact', f); }, booking: function (f) { send('booking', f); }, service: function (f) { send('service', f); },
    search: function (f) { var q = f.elements.q.value.trim(); ST.resetFilters(); ST.filters.q = q; ui.close('search-dialog', true); viaLink = true; if (location.hash === '#shop') go(false); else location.hash = '#shop'; },
    finder: function () {},
    checkout: function (f) { ST.placeOrder(f); },
    track: function (f) { ST.trackOrder(f); },
    promo: function (f) {
      var code = f.elements.code.value.trim().toUpperCase(), field = U.$('.field', f);
      if (!C.promoCodes[code]) { field.classList.add('invalid'); f.elements.code.focus(); return; }
      S.promo = code; ST.save('promo'); afterCart(); ui.toast('Code ' + code + ' applied: ' + C.promoCodes[code].label + '.');
    },
    profile: function (f) {
      if (!ST.validate(f)) return;
      var isNew = !S.profile; S.profile = Object.assign({}, S.profile, ST.formData(f)); ST.save('profile'); render();
      ui.toast(isNew ? 'Account created in this browser.' : 'Details saved.');
    },
    review: function (f) {
      if (!ST.validate(f)) return;
      var d = ST.formData(f), id = f.getAttribute('data-id');
      (S.reviews[id] = S.reviews[id] || []).unshift({ rating: +d.rating, name: d.name, title: d.title, text: d.text, date: new Date().toISOString() }); ST.save('reviews');
      U.$('#reviews').innerHTML = ST.reviewsHTML(ST.productById(id));
      ui.toast(C.demo ? 'Review saved in this browser only (demo mode).' : 'Review posted. Thank you.');
    }
  };
  document.addEventListener('submit', function (e) {
    var f = e.target, k = f.getAttribute('data-form');
    e.preventDefault();
    if (k && FORMS[k]) FORMS[k](f);
  });

  /* ---------- keep everything in sync ---------- */
  function afterCart() {
    ui.badges();
    if (U.$('#cart-drawer').open) { ui.cartDrawer(); }
    if (current && (current[0] === 'bag' || current[0] === 'cart')) render();
    if (current && current[0] === 'checkout') { if (ST.cart.lines().length && ST.checkoutSync) ST.checkoutSync(); else render(); }
    W.tick();
  }
  ST.on('cart', function (d) { afterCart(); if (d && d.added) ui.badges(true); });
  ST.on('wishlist', function (d) {
    ui.badges();
    U.$$('[data-action="toggle-wish"][data-id="' + d.id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(d.on)); });
    if (current && current[0] === 'wishlist') render();
  });
  ST.on('compare', function (d) {
    U.$$('[data-action="toggle-compare"][data-id="' + d.id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(d.on)); if (b.classList.contains('btn')) b.textContent = d.on ? 'Comparing' : 'Compare'; else if (!b.closest('table')) b.textContent = d.on ? 'In your comparison' : 'Add to comparison'; });
    if (current && current[0] === 'compare') render();
  });

  /* ---------- start ---------- */
  var tiltEl = null;
  function untilt(el) { ['--rx', '--ry', '--gx', '--gy'].forEach(function (k) { el.style.removeProperty(k); }); }
  document.addEventListener('pointermove', function (e) {
    if (reduce || e.pointerType === 'touch') return;
    var t = e.target.closest ? e.target.closest('.tilt') : null;
    if (tiltEl && tiltEl !== t) untilt(tiltEl);
    tiltEl = t; if (!t) return;
    var b = t.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
    t.style.setProperty('--ry', (x * 11).toFixed(2) + 'deg'); t.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    t.style.setProperty('--gx', (-x * 30).toFixed(1) + 'px'); t.style.setProperty('--gy', (-y * 30).toFixed(1) + 'px');
  }, { passive: true });

  ST.boot(function () {
    ui.announce(); ui.footer(); ui.badges(); ui.logo(); ui.langs();
    go(true);
    ST.textApply(document.body);
    W.start();
    setTimeout(function () { ui.cookie(); }, 1600);
  });
})();
