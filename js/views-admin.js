/* Star Time — store admin (#admin): add, edit and remove watches, change prices and stock,
   follow orders, publish the catalogue.
   With the Star Time server running, changes are saved on the server and are live for everyone.
   Without it (static hosting), changes are kept in this browser until you publish catalog.js. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, U = ST.u, ui = ST.ui, W = ST.watch, S = ST.state;
  var V = (ST.views = ST.views || {});
  var A = { tab: 'watches', draft: null, base: null, lang: '', isNew: false, q: '', orders: null, messages: null, logo: null, stats: null, range: 30 };
  var t = function (k) { return ST.t(k); };
  function saveTexts() { ST.custom.texts = ST.texts; return ST.saveCustom(); }

  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function authed() { return ST.server ? !!ss('st.token') : ss('st.admin') === '1'; }
  function signOut() { ss('st.token', null); ss('st.admin', null); A.orders = A.messages = A.stats = null; editBar(false); }
  function fail(e) { if (e && e.status === 401) { signOut(); ST.rerender(); ui.toast('Your session ended. Sign in again.'); } else ui.toast('That did not save: ' + (e && e.message ? e.message : 'no connection') + '.'); }
  function saveCatalog() {
    if (ST.server) return ST.api('/catalog', { method: 'PUT', body: { products: ST.products } });
    return ST.store.set('catalog', ST.products) ? Promise.resolve() : Promise.reject(new Error('this browser is out of storage space. Use fewer or smaller photos, or run the server'));
  }
  ST.catalogFile = function () {
    return '/* Star Time catalogue. The admin page (#admin) rewrites this file: Publish > Download catalog.js.\n   Keep it valid JSON after the equals sign. */\nwindow.ST = window.ST || {};\nwindow.ST.products = ' + JSON.stringify(ST.products, null, 1) + ';\n';
  };
  ST.customFile = function () {
    return '/* Star Time customisations: store details, delivery prices, discount codes, edited texts, logo.\n   The admin page (#admin) rewrites this file: Publish > Download custom.js. */\nwindow.ST_CUSTOM = ' + JSON.stringify(ST.custom, null, 1) + ';\n';
  };
  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function opt(list, val) { return list.map(function (o) { var v = Array.isArray(o) ? o : [o, o]; return '<option value="' + U.esc(v[0]) + '"' + (String(v[0]) === String(val == null ? '' : val) ? ' selected' : '') + '>' + U.esc(v[1]) + '</option>'; }).join(''); }
  function sel(name, label, list, val) { return '<div class="field"><label for="w-' + name + '">' + label + '</label><select class="select" id="w-' + name + '" name="' + name + '">' + opt(list, val) + '</select></div>'; }
  function inp(name, label, val, type, extra) { return '<div class="field"><label for="w-' + name + '">' + label + '</label><input class="input" id="w-' + name + '" name="' + name + '" type="' + (type || 'text') + '" value="' + U.esc(val == null ? '' : val) + '"' + (extra || '') + '><span class="err">Please fill this in.</span></div>'; }
  function chk(name, label, on, val) { return '<label class="check"><input type="checkbox" name="' + name + '"' + (val ? ' value="' + val + '"' : '') + (on ? ' checked' : '') + '><span>' + label + '</span></label>'; }

  function tabs() {
    var t = [['watches', 'Watches (' + ST.products.length + ')'], ['orders', 'Orders'], ['stats', 'Statistics'], ['settings', 'Settings'], ['texts', 'Texts'], ['publish', ST.server ? 'Connection' : 'Publish']];
    return '<div class="admin-bar"><div class="tabs" role="group" aria-label="Admin sections" style="margin:0">' + t.map(function (x) { return '<button data-adm="tab" data-v="' + x[0] + '" aria-pressed="' + (A.tab === x[0] || (A.tab === 'edit' && x[0] === 'watches')) + '">' + x[1] + '</button>'; }).join('') + '</div><div class="row"><span class="small muted">' + (ST.server ? 'Connected to the server. Changes are live.' : 'Static mode. Changes stay in this browser until you publish.') + '</span><button class="link small" data-adm="signout">Sign out</button></div></div>';
  }

  /* ---------- sign in ---------- */
  function loginView() {
    return '<div class="wrap"><header class="page-head"><h1 class="h-xl">Store admin</h1><p class="lede">Add, edit and remove watches, change prices and stock, and follow orders.</p></header><form class="panel" id="admin-login" style="max-width:440px" novalidate><div class="field"><label for="adm-pass">' + (ST.server ? 'Admin password' : 'Admin PIN') + '</label><input class="input" id="adm-pass" name="pass" type="password" required autocomplete="current-password"><span class="err">That is not right. Try again.</span></div><button class="btn btn-primary" type="submit">Sign in</button>' +
      (ST.server ? '' : '<p class="note">Static mode: the PIN (set in js/data.js, 2026 by default) only hides this page. For a real password, run the Star Time server.</p>') + '</form></div>';
  }

  /* ---------- watch list ---------- */
  function listView() {
    var q = A.q.toLowerCase(), list = ST.products.filter(function (p) { return !q || (p.name + ' ' + p.variant + ' ' + p.collection).toLowerCase().indexOf(q) > -1; });
    return '<div class="admin-bar"><div class="field" style="flex:1;max-width:340px"><label class="sr-only" for="adm-q">Find a watch</label><input class="input" id="adm-q" type="search" placeholder="Find a watch" value="' + U.esc(A.q) + '"></div><button class="btn btn-primary" data-adm="new">' + U.icon('plus', 'icon-sm') + 'Add a watch</button></div>' +
      '<div class="table-wrap"><table class="admin-table"><thead><tr><th></th><th>Watch</th><th>Collection</th><th>Price, so’m</th><th>In stock</th><th>Labels</th><th></th></tr></thead><tbody id="adm-rows">' + list.map(function (p) {
        return '<tr data-id="' + p.id + '"><td>' + ui.tile(p) + '</td><td><a class="link" href="#watch-' + p.id + '"><b>' + U.esc(p.name) + '</b></a><br><span class="small muted">' + U.esc(p.variant) + '</span></td><td>' + U.esc((ST.collectionById(p.collection) || {}).name || p.collection) + '</td>' +
          '<td><input class="input num" type="number" min="0" step="1000" data-k="price" value="' + p.price + '" aria-label="Price of ' + U.esc(p.name + ' ' + p.variant) + '"></td><td><input class="input narrow num" type="number" min="0" step="1" data-k="stock" value="' + p.stock + '" aria-label="Stock of ' + U.esc(p.name + ' ' + p.variant) + '"></td>' +
          '<td>' + (p.tags.indexOf('new') > -1 ? '<span class="pill pill-new">New</span> ' : '') + (p.tags.indexOf('bestseller') > -1 ? '<span class="pill">Most worn</span> ' : '') + (p.stock < 1 ? '<span class="pill pill-low">Sold out</span>' : '') + '</td>' +
          '<td><div class="row" style="--gap:8px;flex-wrap:nowrap"><button class="btn btn-sm btn-ghost" data-adm="edit">Edit</button><button class="btn btn-sm btn-ghost" data-adm="copy">Duplicate</button><button class="btn btn-sm btn-ghost btn-danger" data-adm="delete">Remove</button></div></td></tr>';
      }).join('') + '</tbody></table></div>' + (list.length ? '' : '<p class="muted" style="padding:24px 0">No watch matches that search.</p>');
  }

  /* ---------- watch editor ---------- */
  function blank() {
    return { id: '', collection: ST.collections[0].id, name: '', variant: '', swatch: '#1B2C6B', price: 10000000, size: 39, thickness: 10.5, lug: 46.5, lugWidth: 20, wr: 100, movement: 'automatic', caliber: 'S1', stock: 5, tags: ['new'], added: 0, strap: 'leather-black', straps: ['leather-black', 'bracelet-steel'], blurb: '',
      look: { 'case': 'steel', dial: '#1B2C6B', finish: 'sunray', indices: 'baton', hands: 'dauphine', handColor: 'steel', date: 3, lume: true } };
  }
  function editorView() {
    var d = A.draft, L = d.look;
    return '<form id="watch-form" class="editor" novalidate><div class="editor-preview"><div class="tile" id="adm-preview" style="aspect-ratio:1">' + W.render(d, { view: 'stage' }) + '</div><p class="small muted">Live preview. It shows the real time, like every watch on the site.</p><div class="row"><button class="btn btn-primary" type="submit">' + (A.isNew ? 'Add watch' : 'Save changes') + '</button><button class="btn btn-ghost" type="button" data-adm="cancel">Cancel</button></div></div><div>' +
      '<fieldset style="border-top:0;padding-top:0"><legend>Basics</legend><div class="form-grid">' + inp('name', 'Name', d.name, 'text', ' required placeholder="Meridian 39"') + inp('variant', 'Colour name', d.variant, 'text', ' required placeholder="Midnight blue"') + sel('collection', 'Collection', ST.collections.map(function (c) { return [c.id, c.name]; }), d.collection) + inp('price', 'Price, so’m', d.price, 'number', ' required min="1000" step="1000"') + inp('stock', 'In stock', d.stock, 'number', ' required min="0" step="1"') +
      '<div class="field"><span class="label">Labels</span><div class="checks" style="padding-top:10px">' + chk('tag', 'New', d.tags.indexOf('new') > -1, 'new') + chk('tag', 'Most worn', d.tags.indexOf('bestseller') > -1, 'bestseller') + '</div></div><div class="field full"><label for="w-blurb">Short description</label><textarea class="textarea" id="w-blurb" name="blurb" style="min-height:84px" required>' + U.esc(d.blurb) + '</textarea><span class="err">Write one or two sentences.</span></div></div><p class="small muted">The colour name and description are saved for the language you are working in. Switch language at the top to write them in another one.</p></fieldset>' +
      '<fieldset><legend>Case and movement</legend><div class="form-grid g3">' + inp('size', 'Diameter, mm', d.size, 'number', ' required min="26" max="48" step="0.5"') + inp('thickness', 'Thickness, mm', d.thickness, 'number', ' required min="4" max="20" step="0.1"') + inp('lug', 'Lug to lug, mm', d.lug, 'number', ' required min="30" max="58" step="0.5"') + inp('lugWidth', 'Lug width, mm', d.lugWidth, 'number', ' required min="12" max="24" step="1"') + sel('wr', 'Water resistance', [[30, '30 m'], [50, '50 m'], [100, '100 m'], [200, '200 m'], [300, '300 m']], d.wr) + sel('case', 'Case metal', [['steel', 'Steel'], ['gilt', 'Gold-tone'], ['black', 'Black']], L['case']) +
      sel('movement', 'Movement type', [['automatic', 'Automatic'], ['manual', 'Hand-wound'], ['quartz', 'Quartz']], d.movement) + sel('caliber', 'Caliber', Object.keys(ST.movements).map(function (k) { return [k, ST.movements[k].name]; }), d.caliber) + '</div></fieldset>' +
      '<fieldset><legend>Dial and hands</legend><div class="form-grid g3">' + inp('dial', 'Dial colour', L.dial, 'color') + sel('finish', 'Dial finish', [['', 'Matte'], ['sunray', 'Sunray']], L.finish) + sel('indices', 'Hour markers', [['baton', 'Batons'], ['dots', 'Dots (diver)'], ['numerals', 'Numerals'], ['stick', 'Thin lines']], L.indices) + sel('indexColor', 'Marker colour', [['', 'Automatic'], ['blued', 'Blued steel'], ['gilt', 'Gold']], L.indexColor) + sel('hands', 'Hands', [['dauphine', 'Dauphine'], ['baton', 'Baton'], ['sword', 'Sword (diver)'], ['leaf', 'Leaf']], L.hands) + sel('handColor', 'Hand colour', [['steel', 'Steel'], ['blued', 'Blued steel'], ['gilt', 'Gold'], ['black', 'Black']], L.handColor) +
      sel('date', 'Date window', [[0, 'None'], [3, 'At 3 o’clock'], [6, 'At 6 o’clock']], L.date || 0) + sel('bezel', 'Bezel', [['', 'Plain'], ['dive', 'Dive, 60 minutes'], ['gmt', '24 hours']], L.bezel) + inp('bezelColor', 'Bezel colour', L.bezelColor || '#10131B', 'color') + inp('accent', 'Accent colour', L.accent || '#E4572E', 'color') + inp('subdial', 'Register colour', L.subdial || '#1A1B1F', 'color') + '</div>' +
      '<div class="checks">' + chk('useAccent', 'Use the accent colour', !!L.accent) + chk('lume', 'Lume', !!L.lume) + chk('seconds', 'Seconds hand', L.seconds !== false) + chk('chrono', 'Chronograph', !!L.chrono) + chk('gmt', 'Second time zone hand', !!L.gmt) + chk('moon', 'Moon phase', !!L.moon) + chk('stars', 'Star-scattered dial', !!L.stars) + '</div></fieldset>' +
      '<fieldset><legend>Photos</legend><p class="small muted">Add your own photos of this watch. The first one is used in the shop and on the home page. With no photos, the site shows the live drawn watch.</p><div class="ph-list" id="ph-list">' + photosHTML(d) + '</div><div class="field"><label for="ph-file">Add photos from this device</label><input class="input" id="ph-file" type="file" accept="image/*" multiple></div><div class="row" style="align-items:flex-end"><div class="field" style="flex:1"><label for="ph-url">Or paste an image address</label><input class="input" id="ph-url" type="text" placeholder="https://… or assets/photos/watch.jpg"></div><button type="button" class="btn btn-ghost" data-ph="addurl">Add</button></div></fieldset>' +
      '<fieldset><legend>Straps</legend><p class="small muted">The price above includes the standard strap. Other straps add or take off the difference in strap prices, which you set in the Settings tab.</p>' + sel('strap', 'Fitted as standard', ST.straps.map(function (s) { return [s.id, s.name]; }), d.strap) + '<div class="field"><span class="label">Also offered</span><div class="checks" style="padding-top:8px">' + ST.straps.map(function (s) { return chk('straps', s.name, d.straps.indexOf(s.id) > -1, s.id); }).join('') + '</div></div></fieldset></div></form>';
  }
  function photosHTML(d) {
    return (d.photos || []).map(function (src, i) { return '<div class="ph-item"><img src="' + U.esc(src) + '" alt="Photo ' + (i + 1) + '"><div class="row" style="--gap:10px">' + (i ? '<button type="button" class="link" data-ph="first" data-i="' + i + '">Make first</button>' : '<span class="muted">Main photo</span>') + '<button type="button" class="link" data-ph="remove" data-i="' + i + '">Remove</button></div></div>'; }).join('') || '<p class="small muted">No photos yet.</p>';
  }
  function readForm(f) {
    var d = A.draft, g = function (n) { return f.elements[n]; }, num = function (n) { return +g(n).value || 0; }, on = function (n) { return g(n).checked; };
    d.name = g('name').value.trim(); d.variant = g('variant').value.trim(); d.collection = g('collection').value; d.price = num('price'); d.stock = Math.max(0, Math.round(num('stock'))); d.blurb = g('blurb').value.trim();
    d.tags = U.$$('input[name="tag"]:checked', f).map(function (i) { return i.value; });
    ['size', 'thickness', 'lug', 'lugWidth'].forEach(function (k) { d[k] = num(k); }); d.wr = +g('wr').value; d.movement = g('movement').value; d.caliber = g('caliber').value;
    d.strap = g('strap').value; d.straps = U.$$('input[name="straps"]:checked', f).map(function (i) { return i.value; }); if (d.straps.indexOf(d.strap) < 0) d.straps.unshift(d.strap);
    var L = { 'case': g('case').value, dial: g('dial').value.toUpperCase(), indices: g('indices').value, hands: g('hands').value, handColor: g('handColor').value };
    if (g('finish').value) L.finish = g('finish').value; if (g('indexColor').value) L.indexColor = g('indexColor').value; if (+g('date').value) L.date = +g('date').value;
    if (g('bezel').value) { L.bezel = g('bezel').value; L.bezelColor = g('bezelColor').value.toUpperCase(); }
    if (on('useAccent')) L.accent = g('accent').value.toUpperCase(); if (on('lume')) L.lume = true; if (!on('seconds')) L.seconds = false;
    if (on('chrono')) { L.chrono = true; L.subdial = g('subdial').value.toUpperCase(); delete L.date; } if (on('gmt')) L.gmt = true; if (on('moon')) { L.moon = true; if (L.date === 6) delete L.date; } if (on('stars')) L.stars = true;
    d.look = L; d.swatch = L.dial; return d;
  }

  /* ---------- settings: store details, delivery, codes, straps, collections ---------- */
  function area(name, label, val, rows, hint) { return '<div class="field full"><label for="w-' + name + '">' + label + '</label><textarea class="textarea" id="w-' + name + '" name="' + name + '" style="min-height:' + (rows * 28 + 24) + 'px">' + U.esc(val) + '</textarea>' + (hint ? '<span class="small muted">' + hint + '</span>' : '') + '</div>'; }
  function settingsView() {
    var c = C.contact, sp = C.servicePrices;
    if (A.logo === null) A.logo = ST.logo || '';
    var codes = Object.keys(C.promoCodes).map(function (k) { var p = C.promoCodes[k]; return k + ' | ' + (p.type === 'percent' ? p.value + '%' : p.value); }).join('\n');
    return '<form id="settings-form" class="editor" style="grid-template-columns:minmax(0,1fr);max-width:900px" novalidate><div><p class="note" style="margin-bottom:22px">Names, addresses and descriptions on this page are saved for the language you are working in. Prices and numbers are the same in every language.</p>' +
      '<fieldset style="border-top:0;padding-top:0"><legend>Store details</legend><div class="form-grid">' + inp('phone', 'Phone', c.phone) + inp('email', 'Email', c.email) + area('address', 'Address', c.address.map(t).join('\n'), 3, 'One line per row. The first row is the shop name.') + area('hours', 'Opening hours', c.hours.map(function (h) { return h.map(t).join(' | '); }).join('\n'), 3, 'One row per line, days and hours split by a bar: Monday to Saturday | 10:00 – 20:00') + inp('instagram', 'Instagram link', C.social.instagram) + inp('telegram', 'Telegram link', C.social.telegram) + inp('youtube', 'YouTube link', C.social.youtube) + inp('siteUrl', 'Site address', C.siteUrl, 'text', ' placeholder="https://startime.uz/"') + '</div>' +
      '<div class="field"><span class="label">Logo</span><div class="row" id="logo-box">' + (A.logo ? '<img class="logo-img" src="' + U.esc(A.logo) + '" alt="Current logo" style="height:44px"><button type="button" class="link small" data-adm="logo-remove">Remove logo</button>' : '<span class="muted small">No image. The site shows the star and the name.</span>') + '</div><input class="input" id="logo-file" type="file" accept="image/*" aria-label="Upload a logo image"></div>' +
      chk('demo', 'Show the “sample catalogue” and demo notes', !!C.demo) + '</fieldset>' +
      '<fieldset><legend>Delivery and rules</legend><div class="form-grid">' + C.shipping.map(function (m, i) { return inp('shipName' + i, 'Delivery option ' + (i + 1), t(m.name)) + inp('shipPrice' + i, 'Price, so’m', m.price, 'number', ' min="0" step="1000"'); }).join('') + inp('freeShippingOver', 'Free delivery from, so’m', C.freeShippingOver, 'number', ' min="0" step="1000"') + inp('engravingPrice', 'Engraving price, so’m', C.engravingPrice, 'number', ' min="0" step="1000"') + inp('warrantyYears', 'Warranty, years', C.warrantyYears, 'number', ' min="0" step="1"') + inp('returnsDays', 'Returns, days', C.returnsDays, 'number', ' min="0" step="1"') + area('codes', 'Discount codes', codes, 3, 'One per line: CODE | 10% for a percentage, or CODE | 500000 for a fixed amount in so’m.') + '</div></fieldset>' +
      '<fieldset><legend>Service prices, so’m</legend><div class="form-grid g3">' + [['battery', 'Battery and seals'], ['full', 'Full service'], ['complication', 'GMT or moon phase'], ['chrono', 'Chronograph'], ['crystal', 'Crystal, from']].map(function (x) { return inp('sp_' + x[0], x[1], sp[x[0]], 'number', ' min="0" step="1000"'); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Straps</legend><div class="form-grid">' + ST.straps.map(function (s, i) { return inp('strapName' + i, 'Strap ' + (i + 1), t(s.name)) + inp('strapPrice' + i, 'Price, so’m', s.price, 'number', ' min="0" step="1000"'); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Collections</legend>' + ST.collections.map(function (x, i) { return '<div class="form-grid">' + inp('colName' + i, 'Name', t(x.name)) + inp('colLine' + i, 'Short line', t(x.line)) + area('colText' + i, 'Description', t(x.text), 2) + '</div>'; }).join('<hr style="border:0;border-top:1px solid var(--line);margin:6px 0">') + '</fieldset>' +
      (ST.server ? '' : '<fieldset><legend>Payment IDs</legend><p class="small muted">Public IDs from your Payme and Click cabinets. Never type a secret key here.</p><div class="form-grid g3">' + inp('paymeId', 'Payme merchant ID', C.payme.merchantId) + inp('clickService', 'Click service ID', C.click.serviceId) + inp('clickMerchant', 'Click merchant ID', C.click.merchantId) + '</div></fieldset>') +
      '<div class="row" style="padding:8px 0 40px"><button class="btn btn-primary" type="submit">Save settings</button></div></div></form>';
  }
  function readSettings(f) {
    var g = function (n) { return f.elements[n].value.trim(); }, num = function (n) { return Math.max(0, Math.round(+f.elements[n].value || 0)); }, rows = function (n) { return g(n).split('\n').map(function (l) { return l.trim(); }).filter(Boolean); };
    var codes = {};
    rows('codes').forEach(function (l) { var p = l.split('|'), code = (p[0] || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), raw = (p[1] || '').trim(), v = parseFloat(raw.replace(/[^0-9.]/g, '')); if (!code || !(v > 0)) return; codes[code] = /%/.test(raw) ? { type: 'percent', value: Math.min(90, v), label: Math.min(90, v) + '% off' } : { type: 'fixed', value: Math.round(v), label: U.money(Math.round(v)) + ' off' }; });
    var cfg = { demo: f.elements.demo.checked, freeShippingOver: num('freeShippingOver'), engravingPrice: num('engravingPrice'), warrantyYears: num('warrantyYears'), returnsDays: num('returnsDays'), promoCodes: codes, siteUrl: g('siteUrl'),
      shipping: C.shipping.map(function (m, i) { var o = JSON.parse(JSON.stringify(m)); o.name = ST.locSet(m.name, g('shipName' + i)); o.price = num('shipPrice' + i); return o; }),
      servicePrices: { battery: num('sp_battery'), full: num('sp_full'), complication: num('sp_complication'), chrono: num('sp_chrono'), crystal: num('sp_crystal') },
      contact: { phone: g('phone'), email: g('email'), address: rows('address').map(function (l, i) { return ST.locSet(C.contact.address[i], l); }), hours: rows('hours').map(function (l, i) { var p = l.split('|'), was = C.contact.hours[i] || []; return [ST.locSet(was[0], p[0]), ST.locSet(was[1], p[1] || '')]; }) },
      social: { instagram: g('instagram'), telegram: g('telegram'), youtube: g('youtube') } };
    if (!ST.server) { cfg.payme = { merchantId: g('paymeId') }; cfg.click = { serviceId: g('clickService'), merchantId: g('clickMerchant') }; }
    return Object.assign({}, ST.custom, { config: cfg, logo: A.logo || '', texts: ST.texts,
      straps: ST.straps.map(function (s, i) { return { id: s.id, name: ST.locSet(s.name, g('strapName' + i)), price: num('strapPrice' + i) }; }),
      collections: ST.collections.map(function (x, i) { return { id: x.id, name: ST.locSet(x.name, g('colName' + i)), line: ST.locSet(x.line, g('colLine' + i)), text: ST.locSet(x.text, g('colText' + i)) }; }) });
  }
  function refreshChrome() { ST.buildContent(); ui.footer(); ui.announce(); ui.logo(); ui.badges(); }

  /* ---------- texts: click any words on any page to change them ---------- */
  function textsView() {
    var mine = ST.texts[ST.lang] || {}, keys = Object.keys(mine), lname = C.languages.filter(function (l) { return l[0] === ST.lang; })[0][1];
    return '<div class="two-col" style="margin-top:8px"><div class="stack" style="--gap:16px"><h2 class="h-md">Change any text on the site</h2><p class="muted">Turn on text editing, open any page and click the words you want to change: headings, buttons, descriptions, questions, guides, policies.</p><p><b>You are editing: ' + lname + '.</b> Each language is changed separately. Switch language with the UZ / RU / EN buttons at the top, then edit.</p><p class="muted">Prices, stock and watch names are changed in the Watches tab, so they are locked here.</p><button class="btn btn-primary" data-adm="editon" style="align-self:flex-start">Start editing text</button></div>' +
      '<div><h3 style="margin-bottom:12px">Changed in ' + lname + ' (' + keys.length + ')</h3>' + (keys.length ? '<div class="table-wrap"><table class="admin-table"><thead><tr><th>Was</th><th>Now</th><th></th></tr></thead><tbody>' + keys.map(function (k, i) { return '<tr><td class="wrap-ok small muted" data-raw>' + U.esc(k) + '</td><td class="wrap-ok small" data-raw>' + U.esc(mine[k]) + '</td><td><button class="link small" data-adm="textreset" data-i="' + i + '">Use original</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">Nothing has been changed yet.</p>') + '</div></div>';
  }
  var LOCKED = '.num, .card-price, .pdp-price, .sum-row, .count, .hero-time, #rd-star, #rd-moon, .w-date, .qty, .card-name, .pdp-title, .line-name, .crumbs, select, option, input, textarea, .edit-bar';
  function editBar(on) {
    var b = U.$('#edit-bar'); ST.editing = on; document.body.classList.toggle('editing', on);
    if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'edit-bar'; b.className = 'edit-bar'; b.innerHTML = '<span>' + U.esc(t('Text editing is on. Click any words to change them. Click a watch to open its page.')) + '</span><button class="btn btn-sm" data-edit="done">' + U.esc(t('Done')) + '</button>'; document.body.appendChild(b); }
  }
  function textAt(e) {
    var n = null, r, w, x;
    if (document.caretPositionFromPoint) { r = document.caretPositionFromPoint(e.clientX, e.clientY); n = r && r.offsetNode; }
    else if (document.caretRangeFromPoint) { r = document.caretRangeFromPoint(e.clientX, e.clientY); n = r && r.startContainer; }
    if (!n || n.nodeType !== 3 || !ST.norm(n.nodeValue) || !e.target.contains(n)) { n = null; w = document.createTreeWalker(e.target, NodeFilter.SHOW_TEXT); while ((x = w.nextNode())) if (ST.norm(x.nodeValue)) { n = x; break; } }
    return n;
  }
  function editPop(node, link) {
    var d = U.$('#edit-pop'), key = node.__k || ST.norm(node.nodeValue), TL = (ST.texts[ST.lang] = ST.texts[ST.lang] || {}), changed = Object.prototype.hasOwnProperty.call(TL, key);
    if (!d) { d = document.createElement('dialog'); d.id = 'edit-pop'; d.className = 'edit-pop'; document.body.appendChild(d); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); }
    d.innerHTML = '<div class="field"><label for="edit-text">' + U.esc(t('Change this text')) + ' (' + ST.lang.toUpperCase() + ')</label><textarea class="textarea" id="edit-text" style="min-height:110px">' + U.esc(ST.norm(node.nodeValue)) + '</textarea>' + (changed || ST.lang !== 'en' ? '<span class="small muted">' + U.esc(t('English original:')) + ' ' + U.esc(key) + '</span>' : '') + '</div><div class="row"><button class="btn btn-primary btn-sm" data-pop="save">' + U.esc(t('Save')) + '</button>' + (changed ? '<button class="btn btn-ghost btn-sm" data-pop="reset">' + U.esc(t('Use original')) + '</button>' : '') + (link ? '<button class="btn btn-ghost btn-sm" data-pop="follow">' + U.esc(t(link.tagName === 'A' ? 'Open this link' : 'Press this button')) + '</button>' : '') + '<button class="link small" data-pop="cancel">' + U.esc(t('Cancel')) + '</button></div>';
    d.onclick = function (e) {
      var b = e.target.closest('[data-pop]'); if (!b) return;
      var act = b.getAttribute('data-pop'), val = ST.norm(U.$('#edit-text').value);
      if (act === 'follow') { d.close(); ST.editing = false; link.click(); ST.editing = true; return; }
      if (act === 'save') { if (!val) return; delete TL[key]; if (val !== ST.t(key)) TL[key] = val; }
      if (act === 'reset') delete TL[key];
      d.close(); if (act === 'cancel') return;
      ST.custom.texts = ST.texts;
      ST.saveCustom().then(function () { ST.textApply(document.body); ui.toast(act === 'reset' ? 'Back to the original text.' : 'Text saved.'); }).catch(fail);
    };
    d.showModal(); var ta = U.$('#edit-text'); ta.focus(); ta.select();
  }
  document.addEventListener('click', function (e) {
    var done = e.target.closest && e.target.closest('[data-edit="done"]');
    if (done) { editBar(false); ui.toast('Text editing is off.'); return; }
    if (!ST.editing || !e.target.closest || e.target.closest('#edit-pop, #edit-bar, [data-route="admin"], .toasts, .cookie')) return;
    var n = textAt(e); if (!n) return;
    var locked = n.parentNode.closest(LOCKED) || /(so[’'ʻ]m|сум)\s*$/.test(ST.norm(n.nodeValue)) || ST.isPattern(n.__k || ST.norm(n.nodeValue));
    if (locked && e.target.closest('a[href]')) return;   // a watch card, a breadcrumb: nothing to edit here, so the link just opens
    e.preventDefault(); e.stopPropagation();
    if (locked) { ui.toast('This text has a price, a number or a name that changes by itself, so it is locked. Prices and names are changed in the admin: Watches and Settings.'); return; }
    editPop(n, e.target.closest('a[href], button'));
  }, true);

  /* ---------- orders ---------- */
  function ordersView() {
    var list = ST.server ? A.orders : S.orders, h = '';
    if (!list) return '<p class="muted" style="padding:24px 0">Loading orders…</p>';
    if (!ST.server) h += '<p class="note" style="margin-bottom:18px">Static mode shows only orders placed from this browser. Run the Star Time server to collect every customer’s orders here.</p>';
    if (!list.length) return h + '<p class="muted" style="padding:24px 0">No orders yet.</p>';
    h += '<div class="table-wrap"><table class="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Watches</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>' + list.map(function (o) {
      return '<tr data-n="' + o.number + '"><td><b>' + o.number + '</b><br><span class="small muted">' + U.longDate(o.date) + '</span></td><td class="wrap-ok"><span data-raw>' + U.esc(o.name) + '</span><br><span class="small muted"><span data-raw>' + U.esc(o.phone) + '</span>' + (o.address ? '<br><span data-raw>' + U.esc(o.address.join(', ')) + '</span>' : '<br>Collects from the boutique') + (o.note ? '<br>Note: <span data-raw>' + U.esc(o.note) + '</span>' : '') + '</span></td><td class="wrap-ok small">' + o.lines.map(function (l) { return U.esc(l.qty + ' × ' + l.name + ', ' + l.variant + ', ' + l.strap.toLowerCase() + (l.engraving ? ', engraved “' + l.engraving.replace(/\n/g, ' / ') + '”' : '')); }).join('<br>') + (o.gift ? '<br>Gift wrap' : '') + '</td><td class="num">' + U.money(o.total) + '</td><td>' + U.esc(ST.payName(o.payment)) + '<br><span class="status ' + (o.paid ? 'paid' : '') + '">' + (o.paid ? 'Paid' : 'Not paid') + '</span></td>' +
        '<td><select class="select" data-k="status" aria-label="Status of ' + o.number + '">' + opt(Object.keys(ST.STATUS).map(function (k) { return [k, ST.STATUS[k]]; }), o.status || 'new') + '</select></td></tr>';
    }).join('') + '</tbody></table></div>';
    if (ST.server && A.messages && A.messages.length) h += '<h2 class="h-md" style="margin:40px 0 14px">Messages and requests</h2><div class="table-wrap"><table class="admin-table"><tbody>' + A.messages.slice(0, 50).map(function (m) { return '<tr><td><b data-raw>' + U.esc(m.kind) + '</b><br><span class="small muted">' + U.longDate(m.date) + '</span></td><td class="wrap-ok small" data-raw>' + Object.keys(m.data).map(function (k) { return U.esc(k + ': ' + m.data[k]); }).join('<br>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return h;
  }
  function loadOrders() {
    if (!ST.server || A.orders) return;
    Promise.all([ST.api('/orders'), ST.api('/messages').catch(function () { return { messages: [] }; })]).then(function (r) { A.orders = r[0].orders || []; A.messages = r[1].messages || []; if (A.tab === 'orders') ST.rerender(); }).catch(fail);
  }

  /* ---------- statistics: visitors, pages, sources, orders ---------- */
  var PAGES = { home: 'Home page', shop: 'All watches', bag: 'Bag', checkout: 'Checkout', 'order-confirmed': 'Order confirmed', wishlist: 'Wishlist', compare: 'Compare', account: 'Account', 'track-order': 'Track an order', finder: 'Watch finder', about: 'About', service: 'Service', boutique: 'Boutique', contact: 'Contact', faq: 'Questions', shipping: 'Delivery', warranty: 'Warranty', privacy: 'Privacy', terms: 'Terms', journal: 'Journal', other: 'Other pages' };
  function pageName(k) {
    var m, p, c;
    if ((m = /^watch-(.+)$/.exec(k))) { p = ST.productById(m[1]); return p ? p.name + ', ' + p.variant : 'Other pages'; }
    if ((m = /^collection-(.+)$/.exec(k))) { c = ST.collectionById(m[1]); return 'Collection: ' + (c ? c.name : m[1]); }
    if ((m = /^journal-(.+)$/.exec(k))) return 'Article: ' + m[1].replace(/-/g, ' ');
    return PAGES[k] || 'Other pages';
  }
  var SOURCES = { direct: 'Direct or from a messenger', other: 'Other sites', qr: 'QR code' }, DEVICES = { phone: 'Phone', tablet: 'Tablet', computer: 'Computer' }, LANGS = { uz: 'Uzbek', ru: 'Russian', en: 'English', other: 'Other' };
  var UZ_COUNTRY = { UZ: 'Oʻzbekiston', RU: 'Rossiya', KZ: 'Qozogʻiston', KG: 'Qirgʻiziston', TJ: 'Tojikiston', TM: 'Turkmaniston', AF: 'Afgʻoniston', US: 'AQSH', TR: 'Turkiya', CN: 'Xitoy', DE: 'Germaniya', KR: 'Janubiy Koreya', AE: 'BAA', GB: 'Buyuk Britaniya', FR: 'Fransiya', IN: 'Hindiston', JP: 'Yaponiya', UA: 'Ukraina', BY: 'Belarus', AZ: 'Ozarbayjon', GE: 'Gruziya', AM: 'Armaniston', PL: 'Polsha', NL: 'Niderlandiya', IT: 'Italiya', ES: 'Ispaniya', CA: 'Kanada', SG: 'Singapur', SA: 'Saudiya Arabistoni', EG: 'Misr', IR: 'Eron', PK: 'Pokiston', LV: 'Latviya', LT: 'Litva', EE: 'Estoniya', SE: 'Shvetsiya', FI: 'Finlyandiya', AU: 'Avstraliya', IL: 'Isroil', CZ: 'Chexiya', AT: 'Avstriya', CH: 'Shveysariya', MY: 'Malayziya', TH: 'Tailand', ID: 'Indoneziya', VN: 'Vyetnam', HK: 'Gonkong', QA: 'Qatar', KW: 'Quvayt' };
  function countryName(code) {
    if (code === 'ZZ' || code === 'other') return 'Unknown';
    if (ST.lang === 'uz' && UZ_COUNTRY[code]) return UZ_COUNTRY[code];   // browsers rarely know country names in Uzbek
    try { return new Intl.DisplayNames([ST.lang], { type: 'region' }).of(code) || code; } catch (e) { return code; }
  }
  function statList(title, map, name, raw) {
    var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; }).slice(0, 10), top = keys.length ? map[keys[0]] : 1;
    return '<div><h3>' + title + '</h3><div class="st-list">' + (keys.length ? keys.map(function (k) { var known = name(k); return '<div class="st-row"><span' + (raw && known !== 'Unknown' && !SOURCES[k] ? ' data-raw' : '') + '>' + U.esc(known) + '</span><span class="st-n">' + map[k] + '</span><u style="width:' + Math.max(2, Math.round(map[k] / top * 100)) + '%"></u></div>'; }).join('') : '<p class="muted small">No visits in this period yet.</p>') + '</div></div>';
  }
  function statsView() {
    if (!ST.server) return '<p class="note" style="margin-top:8px">Statistics are collected by the Star Time server. This site is running without it.</p>';
    if (!A.stats) return '<p class="muted" style="padding:24px 0">Loading statistics…</p>';
    var days = A.stats.days.slice(-A.range), sum = { views: 0, visitors: 0, orders: 0, total: 0, pages: {}, sources: {}, devices: {}, langs: {}, countries: {} }, max = 1, today = A.stats.days[A.stats.days.length - 1];
    days.forEach(function (d) {
      sum.views += d.views; sum.visitors += d.visitors; sum.orders += d.orders; sum.total += d.total; if (d.visitors > max) max = d.visitors;
      ['pages', 'sources', 'devices', 'langs', 'countries'].forEach(function (g) { Object.keys(d[g] || {}).forEach(function (k) { sum[g][k] = (sum[g][k] || 0) + d[g][k]; }); });
    });
    var when = function (d) { return U.day(new Date(d.day + 'T12:00:00')); };
    return '<div class="admin-bar" style="margin-bottom:0"><div class="tabs" role="group" aria-label="Period" style="margin:0">' + [7, 30, 90].map(function (n) { return '<button data-adm="range" data-v="' + n + '" aria-pressed="' + (A.range === n) + '">' + n + ' days</button>'; }).join('') + '</div><button class="link small" data-adm="stats-refresh">Refresh</button></div>' +
      '<div class="kpis"><div class="kpi"><b>' + sum.visitors + '</b><span>Visitors</span><span class="small muted">Today: ' + today.visitors + '</span></div><div class="kpi"><b>' + sum.views + '</b><span>Page views</span><span class="small muted">Today: ' + today.views + '</span></div><div class="kpi"><b>' + sum.orders + '</b><span>Orders</span><span class="small muted">Today: ' + today.orders + '</span></div><div class="kpi"><b>' + U.money(sum.total) + '</b><span>Value of orders</span></div><div class="kpi"><b>' + (sum.visitors ? (Math.round(sum.orders / sum.visitors * 1000) / 10) : 0) + '</b><span>Orders per 100 visitors</span></div></div>' +
      '<h3>Visitors by day</h3><div class="st-bars" data-raw>' + days.map(function (d) { return '<i class="' + (d.visitors ? '' : 'zero') + '" style="height:' + (d.visitors ? Math.max(3, Math.round(d.visitors / max * 100)) : 1) + '%" title="' + U.esc(when(d)) + ': ' + d.visitors + '"></i>'; }).join('') + '</div><div class="st-axis" data-raw><span>' + U.esc(when(days[0])) + '</span><span>' + U.esc(when(days[days.length - 1])) + '</span></div>' +
      '<div class="st-grid">' + statList('Most viewed pages', sum.pages, pageName) + statList('Where visitors came from', sum.sources, function (k) { return SOURCES[k] || k; }, true) + statList('Countries', sum.countries, countryName, true) + statList('Devices', sum.devices, function (k) { return DEVICES[k] || k; }) + statList('Languages', sum.langs, function (k) { return LANGS[k] || k; }) + '</div>' +
      '<p class="note" style="margin-top:36px">A visitor is counted once a day, without cookies and without keeping who they are. Your own visits while you are signed in here are not counted. Customers’ names and phones are in the Orders tab.</p>';
  }
  function loadStats(force) {
    if (!ST.server || (A.stats && !force)) return;
    ST.api('/stats').then(function (r) { A.stats = r; if (A.tab === 'stats') ST.rerender(); }).catch(fail);
  }

  /* ---------- publish / connection ---------- */
  function publishView() {
    if (ST.server) {
      var p = ST.server.payments || {};
      return '<div class="info-grid" style="margin-top:8px"><div><h3>Catalogue</h3><p class="muted">Saved on the server. Every change you make here is live for all visitors at once.</p></div><div><h3>Payments</h3><p>Payme: <b>' + (p.payme ? 'connected' : 'not connected') + '</b><br>Click: <b>' + (p.click ? 'connected' : 'not connected') + '</b></p><p class="muted small">Keys are set on the server, never on this page.</p></div><div><h3>Notifications</h3><p>Telegram: <b>' + (ST.server.telegram ? 'switched on' : 'switched off') + '</b></p><p class="muted small">New orders and messages are sent to your Telegram chat when a bot token is set.</p></div></div>';
    }
    var changed = JSON.stringify(ST.products) !== JSON.stringify(ST.fileProducts);
    var changed2 = JSON.stringify(ST.custom) !== JSON.stringify(ST.fileCustom);
    return '<div class="two-col" style="margin-top:8px"><div class="stack" style="--gap:16px"><h2 class="h-md">Publish your changes</h2><p class="muted">This site is running without a server, so your edits are saved in this browser only. To show them to customers, replace two files on your hosting: <b>js/catalog.js</b> (the watches) and <b>js/custom.js</b> (settings, texts, logo).</p><p>' + (changed || changed2 ? 'You have changes that are not published yet.' : 'Everything here matches the published files.') + '</p><div class="row"><button class="btn btn-primary" data-adm="download">Download catalog.js</button><button class="btn btn-primary" data-adm="download2">Download custom.js</button><button class="btn btn-ghost" data-adm="copyfile">Copy catalog.js text</button></div><button class="link small" style="align-self:flex-start" data-adm="discard">Discard my edits and go back to the published catalogue</button><p class="note">Prefer changes to go live the moment you save, with a real password and real orders? Run the server in the <b>server</b> folder. The README explains how.</p></div><div class="field"><label for="adm-file">catalog.js</label><textarea class="codebox" id="adm-file" readonly style="min-height:220px">' + U.esc(ST.catalogFile()) + '</textarea><label for="adm-file2" style="margin-top:10px">custom.js</label><textarea class="codebox" id="adm-file2" readonly style="min-height:160px">' + U.esc(ST.customFile()) + '</textarea></div></div>';
  }

  V.admin = function () {
    if (!authed()) return { title: 'Store admin', html: loginView(), mount: function (root) {
      U.$('#admin-login', root).addEventListener('submit', function (e) {
        var f = e.target, pass = f.elements.pass.value, field = U.$('.field', f);
        if (ST.server) ST.api('/login', { method: 'POST', body: { password: pass } }).then(function (r) { ss('st.token', r.token); ST.rerender(); }).catch(function () { field.classList.add('invalid'); });
        else if (pass === String(C.adminPin)) { ss('st.admin', '1'); ST.rerender(); } else field.classList.add('invalid');
      });
    } };
    if (A.tab === 'orders') loadOrders();
    if (A.tab === 'stats') loadStats();
    if (A.tab === 'edit' && A.draft && A.lang && A.lang !== ST.lang && !A.isNew) { A.draft.variant = t(A.base.variant); A.draft.blurb = t(A.base.blurb); }
    A.lang = ST.lang;
    var body = A.tab === 'edit' ? editorView() : A.tab === 'orders' ? ordersView() : A.tab === 'publish' ? publishView() : A.tab === 'settings' ? settingsView() : A.tab === 'texts' ? textsView() : A.tab === 'stats' ? statsView() : listView();
    var h = '<div class="wrap"><header class="page-head" style="padding-bottom:0"><h1 class="h-lg">' + (A.tab === 'edit' ? (A.isNew ? 'Add a watch' : 'Edit ' + U.esc(A.draft.name)) : 'Store admin') + '</h1></header>' + tabs() + body + '</div>';
    return { title: 'Store admin', html: h, mount: function (root) {
      function go(tab) { A.tab = tab; ST.rerender(); window.scrollTo(0, 0); }
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-adm]'); if (!b) return;
        var act = b.getAttribute('data-adm'), tr = b.closest('tr'), p = tr ? ST.productById(tr.getAttribute('data-id')) : null;
        if (act === 'tab') { A.logo = null; if (b.getAttribute('data-v') === 'stats') A.stats = null; go(b.getAttribute('data-v')); }
        if (act === 'range') { A.range = +b.getAttribute('data-v'); ST.rerender(); }
        if (act === 'stats-refresh') { A.stats = null; ST.rerender(); }
        if (act === 'editon') { editBar(true); location.hash = '#home'; }
        if (act === 'textreset') { var tl = ST.texts[ST.lang]; delete tl[Object.keys(tl)[+b.getAttribute('data-i')]]; ST.custom.texts = ST.texts; ST.saveCustom().then(function () { ST.textApply(document.body); ST.rerender(); }).catch(fail); }
        if (act === 'logo-remove') { A.logo = ''; U.$('#logo-box').innerHTML = '<span class="muted small">Logo removed. Press Save settings to keep this.</span>'; }
        if (act === 'download2') { try { var a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([ST.customFile()], { type: 'text/javascript' })); a2.download = 'custom.js'; document.body.appendChild(a2); a2.click(); a2.remove(); ui.toast('custom.js downloaded. Replace js/custom.js on your hosting with it.'); } catch (err) { ui.toast('Download is blocked here. Copy the text from the box instead.'); } }
        if (act === 'signout') { signOut(); ST.rerender(); }
        if (act === 'new') { A.draft = blank(); A.base = { variant: '', blurb: '' }; A.isNew = true; go('edit'); }
        if (act === 'edit' && p) { A.draft = JSON.parse(JSON.stringify(p)); A.base = { variant: p.variant, blurb: p.blurb }; A.draft.variant = t(p.variant); A.draft.blurb = t(p.blurb); A.isNew = false; go('edit'); }
        if (act === 'copy' && p) { A.draft = JSON.parse(JSON.stringify(p)); A.base = { variant: '', blurb: '' }; A.draft.variant = t(p.variant) + ' 2'; A.draft.blurb = t(p.blurb); A.draft.id = ''; A.isNew = true; go('edit'); }
        if (act === 'cancel') go('watches');
        if (act === 'delete' && p) {
          if (!b.hasAttribute('data-armed')) { b.setAttribute('data-armed', '1'); b.textContent = 'Confirm remove'; setTimeout(function () { if (document.contains(b)) { b.removeAttribute('data-armed'); b.textContent = 'Remove'; } }, 4000); return; }
          ST.products = ST.products.filter(function (x) { return x.id !== p.id; }); ST.prune(); ui.badges();
          saveCatalog().then(function () { ui.toast(p.name + ', ' + p.variant + ' removed.'); ST.rerender(); }).catch(fail);
        }
        if (act === 'download') { try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ST.catalogFile()], { type: 'text/javascript' })); a.download = 'catalog.js'; document.body.appendChild(a); a.click(); a.remove(); ui.toast('catalog.js downloaded. Replace js/catalog.js on your hosting with it.'); } catch (err) { ui.toast('Download is blocked here. Use “Copy the file text” instead.'); } }
        if (act === 'copyfile') { var ta = U.$('#adm-file'); ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(function () { ui.toast('Copied. Paste it into js/catalog.js.'); }).catch(function () { ui.toast('Select the text in the box and copy it.'); }); }
        if (act === 'discard') { ST.products = JSON.parse(JSON.stringify(ST.fileProducts)); ST.store.set('catalog', null); ST.store.set('custom', null); ST.applyCustom(JSON.parse(JSON.stringify(ST.fileCustom))); refreshChrome(); ST.textApply(document.body); ST.prune(); ui.badges(); ui.toast('Back to the published catalogue.'); ST.rerender(); }
      });
      root.addEventListener('change', function (e) {
        var t = e.target, k = t.getAttribute('data-k'), tr = t.closest('tr');
        if (k === 'status' && tr) {
          var n = tr.getAttribute('data-n'), list = ST.server ? A.orders : S.orders, o = list.filter(function (x) { return x.number === n; })[0];
          if (!o) return; o.status = t.value; if (t.value === 'paid' || t.value === 'delivered') o.paid = true;
          (ST.server ? ST.api('/orders/' + encodeURIComponent(n), { method: 'PATCH', body: { status: t.value } }) : (ST.save('orders'), Promise.resolve())).then(function () { ui.toast('Order ' + n + ' marked ' + ST.STATUS[t.value].toLowerCase() + '.'); ST.rerender(); }).catch(fail);
        } else if ((k === 'price' || k === 'stock') && tr) {
          var p = ST.productById(tr.getAttribute('data-id')), v = Math.max(0, Math.round(+t.value || 0)); if (!p) return;
          p[k] = v; t.value = v; saveCatalog().then(function () { ui.toast(p.name + ': ' + (k === 'price' ? 'price ' + U.money(v) : v + ' in stock') + '.'); }).catch(fail);
        }
      });
      var q = U.$('#adm-q', root);
      if (q) q.addEventListener('input', function () { A.q = q.value; var pos = q.selectionStart; ST.rerender(); var n = U.$('#adm-q'); n.focus(); n.setSelectionRange(pos, pos); });
      var sform = U.$('#settings-form', root);
      if (sform) {
        U.$('#logo-file', sform).addEventListener('change', function (e) { ST.addImage(e.target.files[0], 600).then(function (src) { A.logo = src; U.$('#logo-box').innerHTML = '<img class="logo-img" src="' + U.esc(src) + '" alt="New logo" style="height:44px"><span class="muted small">Press Save settings to use it.</span>'; }).catch(fail); });
        sform.addEventListener('submit', function () {
          ST.applyCustom(readSettings(sform));
          ST.saveCustom().then(function () { refreshChrome(); ui.toast('Settings saved.'); A.logo = null; ST.rerender(); }).catch(fail);
        });
      }
      var form = U.$('#watch-form', root);
      if (form) {
        var phList = function () { U.$('#ph-list').innerHTML = photosHTML(A.draft); };
        U.$('#ph-file', form).addEventListener('change', function (e) {
          var files = Array.prototype.slice.call(e.target.files), chain = Promise.resolve();
          files.forEach(function (f) { chain = chain.then(function () { return ST.addImage(f, 1400); }).then(function (src) { (A.draft.photos = A.draft.photos || []).push(src); phList(); }); });
          chain.catch(fail).then(function () { e.target.value = ''; });
        });
        form.addEventListener('click', function (e) {
          var b = e.target.closest('[data-ph]'); if (!b) return;
          var act = b.getAttribute('data-ph'), i = +b.getAttribute('data-i'), ph = (A.draft.photos = A.draft.photos || []);
          if (act === 'remove') ph.splice(i, 1);
          if (act === 'first') ph.unshift(ph.splice(i, 1)[0]);
          if (act === 'addurl') { var u = U.$('#ph-url').value.trim(); if (/^(https?:\/\/|[\w.\-\/]+\.(jpe?g|png|webp|gif|svg)$)/i.test(u)) { ph.push(u); U.$('#ph-url').value = ''; } else ui.toast('Paste a full image address, or a path such as assets/photos/watch.jpg.'); }
          phList();
        });
        var redraw = function () { readForm(form); U.$('#adm-preview').innerHTML = W.render(A.draft, { view: 'stage' }); W.tick(); };
        form.addEventListener('input', redraw); form.addEventListener('change', redraw);
        form.addEventListener('submit', function () {
          if (!ST.validate(form)) return;
          var d = readForm(form), shown = d.name + ', ' + d.variant;
          d.variant = ST.locSet(A.base.variant, d.variant); d.blurb = ST.locSet(A.base.blurb, d.blurb);
          if (A.isNew) {
            var base = slug(d.name + ' ' + d.variant) || 'watch', id = base, n = 2; while (ST.productById(id)) id = base + '-' + n++;
            d.id = id; d.added = Math.max.apply(null, [0].concat(ST.products.map(function (x) { return x.added || 0; }))) + 1; ST.products.push(d);
          } else ST.products = ST.products.map(function (x) { return x.id === d.id ? d : x; });
          saveTexts().then(saveCatalog).then(function () { ui.toast(shown + (A.isNew ? ' added to the shop.' : ' saved.'), { href: '#watch-' + d.id, text: 'View' }); A.draft = null; go('watches'); }).catch(fail);
        });
      }
    } };
  };
})();
