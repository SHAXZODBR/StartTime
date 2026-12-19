/* Star Time — shared helpers, saved state, bag logic and site chrome. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, W = ST.watch;

  /* ---------- helpers ---------- */
  var U = (ST.u = {});
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.money = function (n) {
    if (C.moneySuffix) return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(n)).replace(/,/g, '\u00a0') + ((C.money && C.money[ST.lang]) || C.moneySuffix);
    return new Intl.NumberFormat(C.locale, { style: 'currency', currency: C.currency, minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
  };
  U.icon = function (name, cls) { return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; };
  function loc() { return (C.locales && C.locales[ST.lang]) || C.locale; }
  var UZ_M = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'], UZ_D = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];   // browsers lack Uzbek month names
  U.day = function (d) { if (ST.lang === 'uz') return UZ_D[d.getDay()] + ', ' + d.getDate() + '-' + UZ_M[d.getMonth()]; return new Intl.DateTimeFormat(loc(), { weekday: 'short', day: 'numeric', month: 'short' }).format(d); };
  U.longDate = function (d) { d = new Date(d); if (ST.lang === 'uz') return d.getFullYear() + '-yil ' + d.getDate() + '-' + UZ_M[d.getMonth()]; return new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long', year: 'numeric' }).format(d); };
  U.addWorkDays = function (n) { var d = new Date(); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n--; } return d; };
  U.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };

  var mem = {};
  var store = (ST.store = {
    get: function (k, def) { try { var v = localStorage.getItem('st.' + k); return v == null ? (k in mem ? mem[k] : def) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : def; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem('st.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  });

  var listeners = {};
  ST.on = function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); };
  ST.emit = function (ev, data) { (listeners[ev] || []).forEach(function (fn) { fn(data); }); };

  /* ---------- saved state ---------- */
  var S = (ST.state = {
    cart: store.get('cart', []),
    gift: store.get('gift', false),
    promo: store.get('promo', ''),
    wishlist: store.get('wishlist', []),
    compare: store.get('compare', []),
    recent: store.get('recent', []),
    orders: store.get('orders', []),
    profile: store.get('profile', null),
    reviews: store.get('reviews', {}),
    lastOrder: null
  });
  function save(k) { store.set(k, S[k]); }
  ST.save = save;
  /* ---------- catalogue: the file's watches, unless this browser holds admin edits ---------- */
  ST.fileProducts = JSON.parse(JSON.stringify(ST.products));
  var draft = store.get('catalog', null);
  if (Array.isArray(draft) && draft.length) ST.products = draft;
  ST.prune = function () { // drop anything saved for watches that no longer exist
    S.cart = S.cart.filter(function (l) { return ST.productById(l.id); });
    ['wishlist', 'compare', 'recent'].forEach(function (k) { S[k] = S[k].filter(function (id) { return ST.productById(id); }); });
  };
  ST.prune();
  /* ---------- server: found at start-up if the site is running on the Star Time server ---------- */
  ST.server = null;
  /* The ways to pay a customer can really use right now: on delivery always, Payme and Click only once they are connected. */
  ST.payOptions = function () {
    var live = ST.server ? (ST.server.payments || {}) : { payme: !!C.payme.merchantId, click: !!(C.click.serviceId && C.click.merchantId) };
    return C.payments.filter(function (m) { return m.id === 'cod' || live[m.id]; });
  };
  ST.api = function (path, opts) {
    opts = opts || {};
    var h = { 'Content-Type': 'application/json' }, tok = null;
    try { tok = sessionStorage.getItem('st.token'); } catch (e) {}
    if (tok) h.Authorization = 'Bearer ' + tok;
    return fetch(C.api + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || 'HTTP ' + r.status); e.status = r.status; throw e; } return d; }); });
  };
  ST.boot = function (done) {
    if (!C.api || location.protocol === 'file:') return done();
    var timer = setTimeout(function () { timer = null; done(); }, 2500);
    ST.api('/health').then(function (h) {
      if (!h || !h.starTime) throw new Error('not our server');
      ST.server = h; return ST.api('/catalog');
    }).then(function (d) { if (Array.isArray(d.products)) { ST.products = d.products; ST.prune(); } return ST.api('/site'); })
      .then(function (site) { ST.applyCustom(site || {}); ST.buildContent(); })
      .catch(function () { ST.server = null; })
      .then(function () { if (timer) { clearTimeout(timer); done(); } });
  };

  /* ---------- bag ---------- */
  var cart = (ST.cart = {
    key: function (id, strap, eng) { return [id, strap, eng || ''].join('|'); },
    /* A watch's price includes the strap it is fitted with as standard. Other straps add or take off the difference. */
    strapDelta: function (p, strapId) { return ST.strapById(strapId).price - ST.strapById(p.strap).price; },
    unit: function (p, strapId, eng) { return p.price + cart.strapDelta(p, strapId) + (eng ? C.engravingPrice : 0); },
    lines: function () {
      return S.cart.map(function (l) {
        var p = ST.productById(l.id), strap = ST.strapById(l.strap), unit = cart.unit(p, l.strap, l.engraving);
        return { key: cart.key(l.id, l.strap, l.engraving), product: p, strap: strap, engraving: l.engraving, qty: l.qty, unit: unit, total: unit * l.qty };
      });
    },
    count: function () { return S.cart.reduce(function (n, l) { return n + l.qty; }, 0); },
    add: function (id, strapId, engraving, qty) {
      var p = ST.productById(id); if (!p || p.stock < 1) return false;
      strapId = strapId || p.strap; engraving = (engraving || '').trim(); qty = qty || 1;
      var k = cart.key(id, strapId, engraving), found = S.cart.filter(function (l) { return cart.key(l.id, l.strap, l.engraving) === k; })[0];
      var inBag = S.cart.filter(function (l) { return l.id === id; }).reduce(function (n, l) { return n + l.qty; }, 0);
      if (inBag + qty > p.stock) { ST.ui.toast('Only ' + p.stock + ' of this watch in stock.'); return false; }
      if (found) found.qty += qty; else S.cart.push({ id: id, strap: strapId, engraving: engraving, qty: qty });
      save('cart'); ST.emit('cart', { added: true }); return true;
    },
    setQty: function (key, qty) {
      S.cart.forEach(function (l) {
        if (cart.key(l.id, l.strap, l.engraving) !== key) return;
        var p = ST.productById(l.id), others = S.cart.filter(function (x) { return x.id === l.id && x !== l; }).reduce(function (n, x) { return n + x.qty; }, 0);
        if (qty + others > p.stock) { ST.ui.toast('Only ' + p.stock + ' of this watch in stock.'); qty = p.stock - others; }
        l.qty = qty;
      });
      S.cart = S.cart.filter(function (l) { return l.qty > 0; });
      save('cart'); ST.emit('cart');
    },
    remove: function (key) { cart.setQty(key, 0); },
    clear: function () { S.cart = []; S.gift = false; S.promo = ''; save('cart'); save('gift'); save('promo'); ST.emit('cart'); },
    totals: function (shipId) {
      var subtotal = cart.lines().reduce(function (n, l) { return n + l.total; }, 0);
      var code = C.promoCodes[S.promo], discount = 0;
      if (code) discount = code.type === 'percent' ? Math.round(subtotal * code.value) / 100 : Math.min(subtotal, code.value);
      var method = C.shipping.filter(function (m) { return m.id === shipId; })[0] || C.shipping[0];
      var shipping = !subtotal ? 0 : (method.freeOver && subtotal - discount >= C.freeShippingOver ? 0 : method.price);
      return { subtotal: subtotal, discount: discount, shipping: shipping, total: subtotal - discount + shipping, method: method, code: code };
    }
  });

  ST.toggleList = function (name, id, max) {
    var a = S[name], i = a.indexOf(id);
    if (i > -1) a.splice(i, 1);
    else { if (max && a.length >= max) { ST.ui.toast('You can compare up to ' + max + ' watches. Remove one first.', { href: '#compare', text: 'Open comparison' }); return null; } a.push(id); }
    save(name); ST.emit(name, { id: id, on: i === -1 }); return i === -1;
  };

  /* ---------- customisations: save, and lay edited texts over the page ---------- */
  ST.saveCustom = function () {
    if (ST.server) return ST.api('/site', { method: 'PUT', body: ST.custom });
    return store.set('custom', ST.custom) ? Promise.resolve() : Promise.reject(new Error('this browser is out of storage space'));
  };
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  ST.norm = norm;

  /* ---------- languages ----------
     English is written in the code. Every other language is a dictionary laid over the page:
     exact sentences, then patterns with {1} {2} gaps for numbers and names, then comma-separated parts.
     The owner's own edits (admin > Texts) win over the dictionaries, in each language separately. */
  ST.dict = ST.dict || {};
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); }, compiled = {};
  function pickLang() {
    var codes = C.languages.map(function (l) { return l[0]; }), saved = store.get('lang', ''), i, n;
    if (codes.indexOf(saved) > -1) return saved;
    var nav = C.followBrowserLanguage ? (navigator.languages || [navigator.language || '']) : [];
    for (i = 0; i < nav.length; i++) { n = String(nav[i]).slice(0, 2).toLowerCase(); if (codes.indexOf(n) > -1) return n; }
    return codes.indexOf(C.defaultLang) > -1 ? C.defaultLang : 'en';
  }
  ST.lang = pickLang(); document.documentElement.lang = ST.lang;
  function exact(k) { var L = ST.lang, o = (ST.texts || {})[L] || {}, d = (ST.dict[L] || {}).exact || {}; return has(o, k) ? o[k] : (L !== 'en' && has(d, k) ? d[k] : null); }
  function loose(k) { var v = exact(k), c; if (v != null) return v; c = k.charAt(0).toUpperCase() + k.slice(1); if (c !== k && (v = exact(c)) != null) return v.charAt(0).toLowerCase() + v.slice(1); return null; }
  function patterns() {
    var L = ST.lang; if (compiled[L]) return compiled[L];
    return (compiled[L] = ((ST.dict[L] || {}).patterns || []).map(function (p) {
      return [new RegExp('^' + p[0].replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)') + '$'), p[1], (p[0].match(/\{\d\}/g) || []).map(function (g) { return +g.charAt(1); })];
    }));
  }
  ST.isPattern = function (k) { if (ST.lang === 'en' || exact(k) != null) return false; return patterns().some(function (p) { return p[0].test(k); }); };
  ST.t = function (k) {
    var v = loose(k), ps, i, m; if (v != null) return v;
    if (ST.lang === 'en' || !k) return k;
    ps = patterns();
    for (i = 0; i < ps.length; i++) if ((m = ps[i][0].exec(k))) { var got = {}; ps[i][2].forEach(function (g, n) { got[g] = ST.t(m[n + 1]); }); return ps[i][1].replace(/\{(\d)\}/g, function (_, g) { return got[g] == null ? '' : got[g]; }); }
    if (k.indexOf(', ') > 0) { var ch = false, out = k.split(', ').map(function (p) { var r = ST.t(p); if (r !== p) ch = true; return r; }); if (ch) return out.join(', '); }
    return k;
  };
  /* A text the owner types in an admin form (a colour name, a description, a strap name, an address line) is saved
     for the language the admin is in. The first text ever typed is the base: it shows in every language until that
     language gets its own. Returns the base to keep in the data. */
  ST.locSet = function (base, v) {
    base = norm(base || ''); v = norm(v || '');
    if (!v || !base) return v || base;
    var T = (ST.texts[ST.lang] = ST.texts[ST.lang] || {});
    delete T[base];
    if (v !== ST.t(base)) T[base] = v;
    return base;
  };
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function skip(el) { var n = el.nodeName; return n === 'svg' || n === 'SCRIPT' || n === 'STYLE' || n === 'TEXTAREA' || el.id === 'edit-pop' || el.id === 'edit-bar' || (el.hasAttribute && el.hasAttribute('data-raw')); }   // data-raw: what customers and the owner typed, shown as it is
  function attrs(el) {
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var o = (el.__a = el.__a || {}), key = o[a] || el.getAttribute(a), val = ST.t(key);
      if (val !== key) { o[a] = key; if (el.getAttribute(a) !== val) el.setAttribute(a, val); } else if (o[a]) { el.setAttribute(a, o[a]); o[a] = null; }
    });
  }
  ST.textApply = function (root) {
    if (!root || root.nodeType !== 1 || (root.closest && root.closest('svg, [data-raw], #edit-pop, #edit-bar'))) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.nodeType === 3 ? NodeFilter.FILTER_ACCEPT : (skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT); } }), n, key, val, m;
    if (root.hasAttribute) attrs(root);
    while ((n = w.nextNode())) {
      if (n.nodeType === 1) { attrs(n); continue; }
      key = n.__k || norm(n.nodeValue); if (!key) continue;
      val = ST.t(key);
      if (val !== key) { n.__k = key; if (norm(n.nodeValue) !== val) { m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue); n.nodeValue = m[1] + val + m[2]; } }
      else if (n.__k) { m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue); n.nodeValue = m[1] + n.__k + m[2]; n.__k = null; }
    }
  };
  function active() { var o = (ST.texts || {})[ST.lang] || {}, k; if (ST.lang !== 'en') return true; for (k in o) return true; return false; }
  if (window.MutationObserver) new MutationObserver(function (list) {
    if (!active()) return;
    list.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) { var n = m.addedNodes[i]; if (n.nodeType === 1) ST.textApply(n); else if (n.nodeType === 3 && n.parentNode) ST.textApply(n.parentNode); } });
  }).observe(document.body, { childList: true, subtree: true });
  ST.setLang = function (l) {
    if (C.languages.every(function (x) { return x[0] !== l; })) return;
    ST.lang = l; store.set('lang', l); document.documentElement.lang = l;
    ST.buildContent(); ST.ui.footer(); ST.ui.announce(); ST.ui.logo(); ST.ui.langs(); U.$('#mega').innerHTML = '';
    if (ST.rerender) ST.rerender();
    ST.textApply(document.body);
  };
  /* shrink a chosen image in the browser, then store it: on the server if there is one, else inside the data */
  ST.addImage = function (file, max) {
    return new Promise(function (res, rej) {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('that file is not an image'));
      var fr = new FileReader(); fr.onerror = function () { rej(new Error('the file could not be read')); };
      fr.onload = function () {
        var img = new Image(); img.onerror = function () { rej(new Error('the image could not be opened')); };
        img.onload = function () {
          var k = Math.min(1, (max || 1400) / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          var png = file.type === 'image/png' && file.size < 400000, g = c.getContext('2d'); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0, c.width, c.height);
          res(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.84));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    }).then(function (data) { return ST.server ? ST.api('/upload', { method: 'POST', body: { data: data } }).then(function (r) { return r.url; }) : data; });
  };

  /* ---------- form delivery ---------- */
  ST.submit = function (kind, data) {
    if (ST.server) return ST.api(kind === 'order' ? '/orders' : '/forms/' + kind, { method: 'POST', body: data });
    var url = C.endpoints[kind];
    if (!url) return Promise.resolve({ demo: true });
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json().catch(function () { return {}; }); });
  };
  ST.demoLine = 'Demo mode: nothing was sent. Run the Star Time server, or add a form endpoint in js/data.js.';
  ST.validate = function (form) {
    var first = null;
    U.$$('input, select, textarea', form).forEach(function (el) {
      var f = el.closest('.field'); if (!f) return;
      var ok = el.checkValidity(); f.classList.toggle('invalid', !ok);
      if (!ok && !first) first = el;
    });
    if (first) first.focus();
    return !first;
  };
  ST.formData = function (form) { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; };

  /* ---------- UI pieces ---------- */
  var ui = (ST.ui = {});
  ui.stock = function (p) {
    if (p.stock < 1) return '<span class="row" style="--gap:8px"><i class="dot out"></i>Sold out</span>';
    if (p.stock <= 3) return '<span class="row" style="--gap:8px"><i class="dot low"></i>Only ' + p.stock + ' left</span>';
    return '<span class="row" style="--gap:8px"><i class="dot"></i>In stock, ships in one working day</span>';
  };
  /* a watch's own photo if it has one, otherwise the live drawing */
  ui.visual = function (p, opts) {
    if (p.photos && p.photos[0]) return '<img class="photo" src="' + U.esc(p.photos[0]) + '" alt="' + U.esc(p.name + ', ' + p.variant) + '" loading="lazy">';
    return W.render(p, opts);
  };
  ui.logo = function () {
    U.$$('.logo').forEach(function (a) { a.innerHTML = ST.logo ? '<img class="logo-img" src="' + U.esc(ST.logo) + '" alt="' + U.esc(C.name) + '">' : '<svg aria-hidden="true"><use href="#i-star"/></svg>' + U.esc(C.name); });
  };
  ui.langs = function () {
    U.$$('.lang').forEach(function (box) { box.innerHTML = C.languages.map(function (l) { return '<button data-action="lang" data-v="' + l[0] + '" aria-pressed="' + (ST.lang === l[0]) + '" lang="' + l[0] + '" title="' + l[1] + '">' + l[2] + '</button>'; }).join(''); });
  };
  ui.tile = function (p, opts) {
    opts = opts || {};
    return '<div class="tile' + (opts.cls ? ' ' + opts.cls : '') + '" data-tile="' + p.id + '">' + ui.visual(p, { view: opts.view || 'tile', strap: opts.strap }) + '</div>';
  };
  ui.card = function (p) {
    var sib = ST.siblings(p), wished = S.wishlist.indexOf(p.id) > -1, comp = S.compare.indexOf(p.id) > -1, flags = '';
    if (p.tags.indexOf('new') > -1) flags += '<span class="pill pill-new">New</span>';
    if (p.stock < 1) flags += '<span class="pill pill-out">Sold out</span>';
    else if (p.stock <= 3) flags += '<span class="pill pill-low">Only ' + p.stock + ' left</span>';
    return '<article class="card" data-card="' + p.id + '"><div class="card-media">' + ui.tile(p) +
      '<div class="card-flags">' + flags + '</div>' +
      '<button class="icon-btn fav" data-action="toggle-wish" data-id="' + p.id + '" aria-pressed="' + wished + '" aria-label="Save ' + U.esc(p.name + ', ' + p.variant) + ' to wish list">' + U.icon('heart') + '</button>' +
      '<div class="card-actions">' + (p.stock > 0 ? '<button class="btn btn-sm" data-action="quick-add" data-id="' + p.id + '">Add to bag</button>' : '') +
      '<button class="btn btn-sm" data-action="toggle-compare" data-id="' + p.id + '" aria-pressed="' + comp + '">' + (comp ? 'Comparing' : 'Compare') + '</button></div></div>' +
      '<div class="card-meta"><a class="card-name card-link" href="#watch-' + p.id + '">' + U.esc(p.name) + '</a><span class="card-price">' + U.money(p.price) + '</span>' +
      '<div class="card-sub"><span>' + U.esc(p.variant) + '</span>' + (sib.length > 1 ? '<span class="card-swatches">' + sib.map(function (s) { return '<a class="swatch swatch-sm" style="--c:' + s.swatch + '" href="#watch-' + s.id + '" title="' + U.esc(s.variant) + '" aria-label="' + U.esc(s.name + ', ' + s.variant) + '"></a>'; }).join('') + '</span>' : '') + '</div></div></article>';
  };
  ui.grid = function (list, cols) { return '<div class="grid-products" style="--cols:' + (cols || 4) + '">' + list.map(ui.card).join('') + '</div>'; };
  ui.crumbs = function (items) { return '<nav aria-label="Breadcrumb"><ol class="crumbs">' + items.map(function (i) { return '<li>' + (i[1] ? '<a href="' + i[1] + '">' + U.esc(i[0]) + '</a>' : '<span aria-current="page">' + U.esc(i[0]) + '</span>') + '</li>'; }).join('') + '</ol></nav>'; };
  ui.field = function (o) {
    var id = o.id || 'f-' + o.name, attrs = ' id="' + id + '" name="' + o.name + '"' + (o.required === false ? '' : ' required') + (o.auto ? ' autocomplete="' + o.auto + '"' : '') + (o.ph ? ' placeholder="' + U.esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.pattern ? ' pattern="' + o.pattern + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '');
    var ctl = o.type === 'textarea' ? '<textarea class="textarea"' + attrs + '>' + U.esc(o.value || '') + '</textarea>'
      : o.type === 'select' ? '<select class="select"' + attrs + '>' + o.options.map(function (op) { var v = Array.isArray(op) ? op : [op, op]; return '<option value="' + U.esc(v[0]) + '"' + (v[0] === o.value ? ' selected' : '') + '>' + U.esc(v[1]) + '</option>'; }).join('') + '</select>'
      : '<input class="input" type="' + (o.type || 'text') + '"' + attrs + ' value="' + U.esc(o.value || '') + '"' + (o.min ? ' min="' + o.min + '"' : '') + '>';
    return '<div class="field' + (o.full ? ' full' : '') + '"><label for="' + id + '">' + U.esc(o.label) + (o.required === false ? ' <span class="muted">(optional)</span>' : '') + '</label>' + ctl + '<span class="err">' + U.esc(o.err || 'Please fill this in.') + '</span></div>';
  };
  ui.stars = function (n) { var o = '<span class="stars" role="img" aria-label="' + n + ' out of 5">'; for (var i = 1; i <= 5; i++) o += '<svg class="' + (i <= n ? '' : 'off') + '"><use href="#i-star5"/></svg>'; return o + '</span>'; };

  ui.toast = function (msg, link) {
    var box = U.$('#toasts'), el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>' + U.esc(msg) + '</span>' + (link ? (link.href ? '<a href="' + link.href + '">' + U.esc(link.text) + '</a>' : '<button data-action="' + link.action + '">' + U.esc(link.text) + '</button>') : '');
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 4200);
  };

  /* ---------- sheets ---------- */
  ui.open = function (id) { var d = U.$('#' + id); if (d && !d.open) { d.classList.remove('closing'); d.showModal(); } };
  ui.close = function (id, instant) {
    var d = U.$('#' + id); if (!d || !d.open) return;
    if (instant || !d.classList.contains('sheet')) { d.close(); return; }
    d.classList.add('closing');
    setTimeout(function () { d.classList.remove('closing'); if (d.open) d.close(); }, 210);
  };
  ui.closeAll = function (instant) { ['cart-drawer', 'menu-drawer', 'filter-drawer', 'search-dialog'].forEach(function (id) { ui.close(id, instant); }); ui.mega(false); };
  U.$$('dialog').forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); ui.close(d.id); });
    d.addEventListener('click', function (e) { if (e.target === d) ui.close(d.id); });
  });

  /* ---------- bag drawer ---------- */
  ui.lineHTML = function (l, big) {
    return '<li class="line"><a href="#watch-' + l.product.id + '" aria-label="' + U.esc(l.product.name) + '">' + ui.tile(l.product, { strap: l.strap }) + '</a><div><div class="line-top"><a class="line-name" href="#watch-' + l.product.id + '">' + U.esc(l.product.name) + '</a><span class="num">' + U.money(l.total) + '</span></div>' +
      '<p class="line-opts">' + U.esc(l.product.variant) + ', ' + U.esc(l.strap.name.toLowerCase()) + (l.engraving ? '<br>Engraved: “' + U.esc(l.engraving.replace(/\n/g, ' / ')) + '”' : '') + '</p>' +
      '<div class="line-bottom"><span class="qty"><button data-action="qty" data-key="' + U.esc(l.key) + '" data-d="-1" aria-label="One fewer">−</button><output aria-label="Quantity">' + l.qty + '</output><button data-action="qty" data-key="' + U.esc(l.key) + '" data-d="1" aria-label="One more">+</button></span><button class="link small" data-action="remove-line" data-key="' + U.esc(l.key) + '">Remove</button></div></div></li>';
  };
  ui.shipBar = function (t) {
    var left = C.freeShippingOver - (t.subtotal - t.discount), pct = Math.max(4, Math.min(100, (t.subtotal - t.discount) / C.freeShippingOver * 100));
    return '<div class="stack" style="--gap:8px"><p class="small">' + (left > 0 ? 'Add ' + U.money(left) + ' more for free insured shipping.' : 'Your order ships free, fully insured.') + '</p><div class="progress"><i style="width:' + pct + '%"></i></div></div>';
  };
  ui.cartDrawer = function () {
    var d = U.$('#cart-drawer'), lines = cart.lines(), t = cart.totals(), n = cart.count();
    var h = '<div class="sheet-head"><h2 class="h-sm" id="cart-title">Your bag' + (n ? ' (' + n + ')' : '') + '</h2><button class="icon-btn" data-action="close-sheet" data-id="cart-drawer" aria-label="Close bag">' + U.icon('x') + '</button></div>';
    if (!lines.length) {
      h += '<div class="sheet-body"><div class="empty"><h3 class="h-md display">Your bag is empty</h3><p class="muted">Watches you add will wait here, even if you close the page.</p><a class="btn btn-primary" href="#shop">Shop all watches</a></div></div>';
    } else {
      h += '<div class="sheet-body"><div style="padding-top:14px">' + ui.shipBar(t) + '</div><ul>' + lines.map(function (l) { return ui.lineHTML(l); }).join('') + '</ul>' +
        '<label class="check" style="margin-top:18px"><input type="checkbox" data-action="gift"' + (S.gift ? ' checked' : '') + '><span>This is a gift. Add a ribbon and leave the invoice out.</span></label></div>' +
        '<div class="sheet-foot"><div class="sum-row"><span>Subtotal</span><b>' + U.money(t.subtotal) + '</b></div><p class="tiny muted">Shipping and discount codes are added at checkout.</p><a class="btn btn-primary btn-block" href="#checkout">Go to checkout</a><a class="btn btn-ghost btn-block" href="#bag">View bag</a></div>';
    }
    d.innerHTML = h;
  };

  /* ---------- header, menus, footer ---------- */
  ui.badges = function (bump) {
    var c = U.$('#cart-count'), w = U.$('#wish-count'), n = cart.count();
    c.textContent = n; c.hidden = !n; w.textContent = S.wishlist.length; w.hidden = !S.wishlist.length;
    if (bump) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  };
  ui.mega = function (show) {
    var m = U.$('#mega'), b = U.$('[data-action="toggle-mega"]'), h = U.$('#site-header');
    if (show === undefined) show = m.hidden;
    if (show && !m.innerHTML) {
      m.innerHTML = '<div class="wrap"><div class="mega-grid">' + ST.collections.map(function (c) {
        var p = ST.products.filter(function (x) { return x.collection === c.id; })[0];
        return '<a class="mega-item" href="#collection-' + c.id + '">' + ui.tile(p, { view: 'dial' }) + '<b>' + c.name + '</b><span class="small muted">' + c.line + '</span></a>';
      }).join('') + '</div><div class="mega-foot"><a class="link" href="#shop">All ' + ST.products.length + ' watches</a><a class="link" href="#finder">Find your watch</a><a class="link" href="#compare">Compare watches</a><a class="link" href="#journal-find-your-size">Size guide</a></div></div>';
    }
    m.hidden = !show; b.setAttribute('aria-expanded', String(show)); h.classList.toggle('mega-open', show);
    if (show) W.tick();
  };
  ui.menu = function () {
    U.$('#menu-drawer').innerHTML = '<div class="sheet-head"><a class="logo" href="#home"><svg aria-hidden="true"><use href="#i-star"/></svg>Star Time</a><button class="icon-btn" data-action="close-sheet" data-id="menu-drawer" aria-label="Close menu">' + U.icon('x') + '</button></div>' +
      '<nav class="sheet-body" aria-label="Menu"><div class="lang" role="group" aria-label="Language" style="margin:14px 0 4px"></div><ul class="menu-list"><li><a href="#shop">All watches</a></li><li class="menu-sub">' + ST.collections.map(function (c) { return '<a href="#collection-' + c.id + '">' + c.name + '<span class="muted small">' + c.line + '</span></a>'; }).join('') + '</li>' +
      [['#finder', 'Find your watch'], ['#journal', 'Journal'], ['#about', 'Our approach'], ['#service', 'Service'], ['#boutique', 'Boutique'], ['#account', 'Account'], ['#wishlist', 'Wish list'], ['#contact', 'Contact']].map(function (l) { return '<li><a href="' + l[0] + '">' + l[1] + '</a></li>'; }).join('') + '</ul></nav>';
  };
  ui.search = function () {
    var d = U.$('#search-dialog');
    d.innerHTML = '<div class="wrap"><form class="search-row" data-form="search" role="search"><label class="sr-only" for="search-input">Search watches</label>' + U.icon('search') + '<input id="search-input" name="q" type="search" placeholder="Search watches, collections, guides" autocomplete="off"><button type="button" class="icon-btn" data-action="close-sheet" data-id="search-dialog" aria-label="Close search">' + U.icon('x') + '</button></form><div id="search-out"></div></div>';
    ui.searchResults('');
  };
  ui.find = function (q) {
    q = q.toLowerCase().trim(); if (!q) return [];
    var terms = q.split(/\s+/);
    return ST.products.filter(function (p) {
      var hay = [p.name, p.variant, p.collection, ST.movementLabel[p.movement], p.movement, p.blurb, p.size + 'mm', p.wr + 'm', p.tags.join(' '), ST.collectionById(p.collection).line, p.look.chrono ? 'chronograph' : '', p.look.gmt ? 'gmt travel' : '', p.look.moon ? 'moon phase moonphase' : '', p.look.bezel === 'dive' ? 'dive diver diving' : '', ST.strapById(p.strap).name].join(' ').toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) > -1; });
    });
  };
  ui.searchResults = function (q) {
    var out = U.$('#search-out'); if (!out) return;
    var hits = ui.find(q), h = '';
    if (!q.trim()) {
      h = '<div class="search-links"><span class="muted small" style="align-self:center">Popular</span>' + ['Dive', 'Chronograph', 'Moon phase', 'GMT', 'Quartz', 'Blue'].map(function (t) { return '<button class="pill" data-action="search-term" data-q="' + t + '">' + t + '</button>'; }).join('') + '</div>';
    } else if (!hits.length) {
      h = '<div class="empty"><p>No watches match “' + U.esc(q) + '”. Try a collection name, a colour or a feature such as “dive” or “moon phase”.</p><a class="btn btn-ghost" href="#shop">Browse all watches</a></div>';
    } else {
      h = '<p class="small muted" style="margin-top:18px">' + U.plural(hits.length, 'watch', 'watches') + '</p><div class="search-results">' + hits.slice(0, 8).map(function (p) { return '<a class="search-hit" href="#watch-' + p.id + '">' + ui.tile(p, { view: 'dial' }) + '<span><b>' + U.esc(p.name) + '</b><br><span class="small muted">' + U.esc(p.variant) + ', ' + U.money(p.price) + '</span></span></a>'; }).join('') + '</div>';
      var arts = ST.articles.filter(function (a) { return (a.title + ' ' + a.summary).toLowerCase().indexOf(q.toLowerCase().trim()) > -1; });
      if (arts.length) h += '<div class="search-links">' + arts.map(function (a) { return '<a class="pill" href="#journal-' + a.id + '">Guide: ' + U.esc(a.title) + '</a>'; }).join('') + '</div>';
    }
    out.innerHTML = h; W.tick();
  };
  ui.footer = function () {
    var soc = Object.keys(C.social).filter(function (k) { return C.social[k]; });
    U.$('#site-footer').innerHTML = '<div class="wrap"><div class="foot-top"><div class="foot-news"><h2 class="h-md">New watches, a few times a year</h2><p class="muted">One short email when a watch arrives or sells out. Nothing else.</p>' +
      '<form data-form="newsletter" novalidate><div class="field" style="flex:1"><label class="sr-only" for="news-email">Email address</label><input class="input" id="news-email" name="email" type="email" required placeholder="Email address" autocomplete="email"><span class="err">Enter a valid email address.</span></div><button class="btn btn-primary" type="submit">Subscribe</button></form><div class="form-out"></div></div>' +
      '<nav class="foot-cols" aria-label="Footer"><div><h3>Shop</h3><ul><li><a href="#shop">All watches</a></li>' + ST.collections.map(function (c) { return '<li><a href="#collection-' + c.id + '">' + c.name + '</a></li>'; }).join('') + '</ul></div>' +
      '<div><h3>Help</h3><ul>' + [['#shipping', 'Shipping and returns'], ['#warranty', 'Warranty'], ['#service', 'Service and repairs'], ['#journal-find-your-size', 'Size guide'], ['#faq', 'Questions'], ['#track-order', 'Track an order'], ['#contact', 'Contact']].map(function (l) { return '<li><a href="' + l[0] + '">' + l[1] + '</a></li>'; }).join('') + '</ul></div>' +
      '<div><h3>Star Time</h3><ul>' + [['#about', 'Our approach'], ['#journal', 'Journal'], ['#boutique', 'Boutique'], ['#finder', 'Find your watch'], ['#compare', 'Compare'], ['#account', 'Account']].map(function (l) { return '<li><a href="' + l[0] + '">' + l[1] + '</a></li>'; }).join('') + soc.map(function (k) { return '<li><a href="' + U.esc(C.social[k]) + '" rel="noopener">' + k.charAt(0).toUpperCase() + k.slice(1) + '</a></li>'; }).join('') + '</ul></div></nav></div></div>' +
      '<div class="foot-word wrap" aria-hidden="true">Star Time</div>' +
      '<div class="wrap"><div class="foot-bottom"><span>© ' + new Date().getFullYear() + ' Star Time. ' + C.contact.address.slice(1).join(', ') + '.' + (C.contact.phone ? ' <a href="tel:' + U.esc(C.contact.phone.replace(/[^+0-9]/g, '')) + '" data-raw>' + U.esc(C.contact.phone) + '</a>' : '') + '</span><span>We accept: ' + ST.payOptions().map(function (m) { return m.name; }).join(', ') + '.</span><span class="row" style="--gap:18px"><span class="lang" role="group" aria-label="Language"></span><a href="#privacy">Privacy</a><a href="#terms">Terms</a><button data-action="cookie-open">Cookie choices</button></span></div>' +
      (C.demo ? '<p class="tiny muted" style="padding-bottom:22px">Demo build. Watches, prices, stock and contact details are samples. Edit them in js/data.js.</p>' : '') + '</div>';
  };
  ui.announce = function () {
    var a = U.$('#announce');
    if (store.get('announce-closed', false)) return;
    a.innerHTML = '<div class="wrap"><span>Free insured shipping on orders over ' + U.money(C.freeShippingOver) + '. <a href="#shipping">Delivery details</a></span><button data-action="close-announce" aria-label="Hide this message">' + U.icon('x', 'icon-sm') + '</button></div>';
    a.hidden = false;
  };
  var footer0 = ui.footer, menu0 = ui.menu;
  ui.footer = function () { footer0(); ui.langs(); };
  ui.menu = function () { menu0(); ui.langs(); };
  ui.cookie = function (force) {
    var c = U.$('#cookie');
    if (!force && store.get('cookie', null)) return;
    c.innerHTML = '<p><b>Your choices.</b> We save your bag and preferences in this browser so they are here when you come back. Analytics stay off unless you accept them. <a class="link" href="#privacy">Privacy policy</a></p><div class="row"><button class="btn btn-sm btn-primary" data-action="cookie" data-v="all">Accept analytics</button><button class="btn btn-sm btn-ghost" data-action="cookie" data-v="essential">Essential only</button></div>';
    c.hidden = false;
  };
})();
