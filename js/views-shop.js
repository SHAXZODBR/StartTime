/* Star Time — shop listing, collections, product page, wish list, comparison. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, U = ST.u, ui = ST.ui, W = ST.watch, S = ST.state;
  var V = (ST.views = ST.views || {});
  function nice(n, up) { var m = Math.pow(10, Math.max(0, String(Math.round(n)).length - 2)); return (up ? Math.ceil(n / m) : Math.floor(n / m)) * m; }
  function maxP() { return nice(Math.max.apply(null, ST.products.map(function (p) { return p.price; })), true); }
  function minP() { return nice(Math.min.apply(null, ST.products.map(function (p) { return p.price; })), false); }

  function family(hex) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), ch = (mx - mn) / 255, l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (ch < 0.12) return l > 0.75 ? 'white' : (l < 0.25 ? 'black' : 'grey');
    var h = mx === r ? ((g - b) / (mx - mn)) % 6 : (mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4); h = (h * 60 + 360) % 360;
    return h >= 180 && h < 270 ? 'blue' : (h >= 80 && h < 180 ? 'green' : 'pink');
  }
  ST.family = family;
  var FAMILY = { white: ['White', '#F4F3EE'], blue: ['Blue', '#1B2C6B'], black: ['Black', '#17181C'], grey: ['Grey', '#5B616B'], green: ['Green', '#A9D8C5'], pink: ['Pink', '#E7C8BD'] };
  var SIZES = { s: ['Under 36 mm', function (p) { return p.size < 36; }], m: ['36 to 39 mm', function (p) { return p.size >= 36 && p.size <= 39; }], l: ['40 mm and over', function (p) { return p.size >= 40; }] };
  var WR = { swim: ['Swimming, 100 m and more', function (p) { return p.wr >= 100; }], dive: ['Diving, 300 m', function (p) { return p.wr >= 300; }] };

  function blank() { return { q: '', collection: [], movement: [], size: [], color: [], strap: [], wr: [], max: Infinity, stock: false, sort: 'featured' }; }
  var F = (ST.filters = blank());
  ST.resetFilters = function () { var s = F.sort; F = ST.filters = blank(); F.sort = s; };

  var TESTS = {
    collection: function (p, v) { return v.indexOf(p.collection) > -1; },
    movement: function (p, v) { return v.indexOf(p.movement) > -1; },
    size: function (p, v) { return v.some(function (k) { return SIZES[k][1](p); }); },
    color: function (p, v) { return v.indexOf(family(p.swatch)) > -1; },
    strap: function (p, v) { return p.straps.some(function (s) { return v.indexOf(ST.strapById(s).type) > -1; }); },
    wr: function (p, v) { return v.every(function (k) { return WR[k][1](p); }); }
  };
  function apply(skip) {
    var hits = F.q ? ui.find(F.q) : ST.products.slice();
    return hits.filter(function (p) {
      for (var k in TESTS) if (k !== skip && F[k].length && !TESTS[k](p, F[k])) return false;
      if (p.price > F.max) return false;
      if (F.stock && p.stock < 1) return false;
      return true;
    });
  }
  function sorted(list) {
    var s = F.sort;
    return list.sort(function (a, b) {
      if (s === 'low') return a.price - b.price;
      if (s === 'high') return b.price - a.price;
      if (s === 'new') return b.added - a.added;
      if (s === 'name') return (a.name + a.variant).localeCompare(b.name + b.variant);
      return (b.tags.indexOf('bestseller') > -1) - (a.tags.indexOf('bestseller') > -1) || (b.stock > 0) - (a.stock > 0) || b.added - a.added;
    });
  }
  function checks(key, opts, pre) {
    var base = apply(key);
    return '<div class="filter-list">' + opts.map(function (o) {
      var n = base.filter(function (p) { return TESTS[key](p, [o[0]]); }).length;
      return '<label class="check"><input type="checkbox" id="' + pre + key + '-' + o[0] + '" data-filter="' + key + '" value="' + o[0] + '"' + (F[key].indexOf(o[0]) > -1 ? ' checked' : '') + '><span>' + o[1] + '<em>' + n + '</em></span></label>';
    }).join('') + '</div>';
  }
  function group(title, body, open) { return '<details class="filter-group"' + (open ? ' open' : '') + '><summary>' + title + U.icon('chev', 'icon-sm') + '</summary>' + body + '</details>'; }
  function panel(pre) {
    return '<form class="filters-form" data-pre="' + pre + '" novalidate>' +
      group('Collection', checks('collection', ST.collections.map(function (c) { return [c.id, c.name]; }), pre), true) +
      group('Movement', checks('movement', [['automatic', 'Automatic'], ['manual', 'Hand-wound'], ['quartz', 'Quartz']], pre), true) +
      group('Case size', checks('size', Object.keys(SIZES).map(function (k) { return [k, SIZES[k][0]]; }), pre), true) +
      group('Dial colour', '<div class="swatch-filter">' + Object.keys(FAMILY).map(function (k) { return '<label title="' + FAMILY[k][0] + '"><input type="checkbox" id="' + pre + 'color-' + k + '" data-filter="color" value="' + k + '"' + (F.color.indexOf(k) > -1 ? ' checked' : '') + '><span class="swatch" style="--c:' + FAMILY[k][1] + '"></span><span class="sr-only">' + FAMILY[k][0] + '</span></label>'; }).join('') + '</div>', true) +
      group('Strap', checks('strap', Object.keys(ST.strapTypeLabel).map(function (k) { return [k, ST.strapTypeLabel[k]]; }), pre), false) +
      group('Water resistance', checks('wr', Object.keys(WR).map(function (k) { return [k, WR[k][0]]; }), pre), false) +
      group('Price', '<div class="filter-list"><label for="' + pre + 'max" class="small">Up to <b class="num" data-max-out>' + U.money(Math.min(F.max, maxP())) + '</b></label><input class="range" id="' + pre + 'max" type="range" data-filter="max" min="' + minP() + '" max="' + maxP() + '" step="' + Math.max(1, Math.round((maxP() - minP()) / 60)) + '" value="' + Math.min(F.max, maxP()) + '"></div>', true) +
      '<div class="filter-group" style="padding:14px 0"><label class="check"><input type="checkbox" id="' + pre + 'stock" data-filter="stock"' + (F.stock ? ' checked' : '') + '><span>In stock only</span></label></div></form>';
  }
  function chips() {
    var c = [];
    if (F.q) c.push(['q', '', 'Search: ' + F.q]);
    F.collection.forEach(function (v) { c.push(['collection', v, ST.collectionById(v).name]); });
    F.movement.forEach(function (v) { c.push(['movement', v, ST.movementLabel[v]]); });
    F.size.forEach(function (v) { c.push(['size', v, SIZES[v][0]]); });
    F.color.forEach(function (v) { c.push(['color', v, FAMILY[v][0] + ' dial']); });
    F.strap.forEach(function (v) { c.push(['strap', v, ST.strapTypeLabel[v]]); });
    F.wr.forEach(function (v) { c.push(['wr', v, WR[v][0]]); });
    if (F.max < maxP()) c.push(['max', '', 'Up to ' + U.money(F.max)]);
    if (F.stock) c.push(['stock', '', 'In stock']);
    if (!c.length) return '';
    return '<div class="active-chips">' + c.map(function (x) { return '<span class="chip">' + U.esc(x[2]) + '<button data-action="chip" data-k="' + x[0] + '" data-v="' + x[1] + '" aria-label="Remove filter ' + U.esc(x[2]) + '">' + U.icon('x', 'icon-sm') + '</button></span>'; }).join('') + '<button class="link small" data-action="clear-filters">Clear all</button></div>';
  }
  function results() {
    var list = sorted(apply());
    var h = '<div class="shop-bar"><div class="row"><button class="btn btn-sm btn-ghost filter-open" data-action="open-filters">' + U.icon('filter', 'icon-sm') + 'Filters</button><p class="muted" aria-live="polite">' + U.plural(list.length, 'watch', 'watches') + '</p></div>' +
      '<div class="row"><label class="small muted" for="sort">Sort by</label><select class="select" id="sort" data-filter="sort">' + [['featured', 'Featured'], ['new', 'Newest'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['name', 'Name']].map(function (o) { return '<option value="' + o[0] + '"' + (F.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>' + chips();
    if (!list.length) h += '<div class="empty"><h2 class="h-md">No watches match these filters</h2><p class="muted">Remove a filter or two, or clear them all to see every watch.</p><button class="btn btn-primary" data-action="clear-filters">Clear all filters</button></div>';
    else h += ui.grid(list, 3);
    return h;
  }
  ST.refreshShop = function (rebuildPanels) {
    var out = U.$('#shop-results'); if (!out) return;
    out.innerHTML = results();
    if (rebuildPanels) { var side = U.$('#shop-filters'); if (side) side.innerHTML = panel('s-'); var dr = U.$('#filter-body'); if (dr) dr.innerHTML = panel('d-'); }
    else U.$$('input[type="checkbox"][data-filter]').forEach(function (i) {
      var k = i.getAttribute('data-filter'), em = i.parentNode.querySelector('em');
      if (TESTS[k] && em) em.textContent = apply(k).filter(function (p) { return TESTS[k](p, [i.value]); }).length;
    });
    W.tick();
  };
  ST.filterDrawer = function () {
    U.$('#filter-drawer').innerHTML = '<div class="sheet-head"><h2 class="h-sm">Filters</h2><button class="icon-btn" data-action="close-sheet" data-id="filter-drawer" aria-label="Close filters">' + U.icon('x') + '</button></div><div class="sheet-body" id="filter-body">' + panel('d-') + '</div><div class="sheet-foot"><button class="btn btn-primary btn-block" data-action="close-sheet" data-id="filter-drawer">Show watches</button><button class="btn btn-ghost btn-block" data-action="clear-filters">Clear all</button></div>';
  };
  ST.onFilterChange = function (el) {
    var k = el.getAttribute('data-filter');
    if (k === 'sort') F.sort = el.value;
    else if (k === 'max') { F.max = +el.value; U.$$('[data-max-out]').forEach(function (o) { o.textContent = U.money(F.max); }); U.$$('[data-filter="max"]').forEach(function (r) { r.value = F.max; }); }
    else if (k === 'stock') F.stock = el.checked;
    else { var i = F[k].indexOf(el.value); if (el.checked && i < 0) F[k].push(el.value); if (!el.checked && i > -1) F[k].splice(i, 1); }
    ST.refreshShop(false);
    // keep the other panel in sync without stealing focus
    U.$$('[data-filter="' + k + '"]').forEach(function (o) { if (o !== el && o.type === 'checkbox' && (k === 'stock' || o.value === el.value)) o.checked = el.checked; });
  };

  V.shop = function () {
    var h = '<div class="wrap"><header class="page-head">' + ui.crumbs([['Home', '#home'], ['Watches']]) + '<h1 class="h-xl">All watches</h1><p class="lede">' + ST.products.length + ' watches in six collections. Each one is running and shows your time.</p></header>' +
      '<div class="shop"><aside class="filters" id="shop-filters" aria-label="Filters">' + panel('s-') + '</aside><section id="shop-results" aria-label="Watches">' + results() + '</section></div></div>';
    return { title: 'All watches', html: h };
  };

  V.collection = function (id) {
    var c = ST.collectionById(id); if (!c) return V.notfound();
    var list = ST.products.filter(function (p) { return p.collection === id; }), others = ST.collections.filter(function (x) { return x.id !== id; });
    if (!list.length) return V.shop();
    var p0 = list[0], m = ST.movements[p0.caliber];
    var h = '<div class="wrap"><div class="coll-hero"><div class="stack" style="--gap:16px">' + ui.crumbs([['Home', '#home'], ['Watches', '#shop'], [c.name]]) + '<h1 class="h-xl">' + c.name + '</h1><p class="lede">' + c.text + '</p></div>' +
      '<dl class="row muted small" style="--gap:8px 28px;justify-content:flex-start"><div><dt class="sr-only">Size</dt><dd>' + p0.size + ' mm case</dd></div><div><dt class="sr-only">Movement</dt><dd>' + m.name + ', ' + m.type.toLowerCase() + '</dd></div><div><dt class="sr-only">Water resistance</dt><dd>' + p0.wr + ' m water resistance</dd></div></dl></div>' +
      ui.grid(list, 3) + '</div>' +
      '<section class="section"><div class="wrap"><div class="section-head"><h2 class="h-lg">Other collections</h2><a class="link" href="#shop">All watches</a></div><div class="scroller" tabindex="0" aria-label="Other collections">' + others.map(function (o) {
        var p = ST.products.filter(function (x) { return x.collection === o.id; })[0];
        return !p ? '' : '<a class="coll-card" href="#collection-' + o.id + '">' + ui.tile(p) + '<h3>' + o.name + '</h3><p>' + o.line + '</p></a>';
      }).join('') + '</div></div></section>';
    return { title: c.name + ' watches', html: h };
  };

  /* ---------- product page ---------- */
  function acc(title, body, open) { return '<details class="acc"' + (open ? ' open' : '') + '><summary>' + title + U.icon('plus') + '</summary><div class="acc-body">' + body + '</div></details>'; }
  function specRows(p) {
    var m = ST.movements[p.caliber];
    return [['Reference', 'ST-' + p.id.split('-').map(function (s) { return s.slice(0, 3); }).join('').toUpperCase()], ['Case diameter', p.size + ' mm'], ['Thickness', p.thickness + ' mm'], ['Lug to lug', p.lug + ' mm'], ['Lug width', p.lugWidth + ' mm'],
      ['Case', p.look.case === 'gilt' ? 'Stainless steel, gold-tone coating' : 'Stainless steel 316L'], ['Crystal', 'Sapphire, anti-reflective inside'], ['Water resistance', p.wr + ' m (' + p.wr / 10 + ' bar)'],
      ['Movement', m.name + ', ' + m.type.toLowerCase()], ['Beat rate', m.beat], ['Power', m.reserve], ['Accuracy', m.accuracy], ['Lume', p.look.lume ? 'Hands and markers' : 'None']];
  }
  function delivery() { var m = C.shipping[0], r = C.shipping[1]; return 'Order today: ' + m.name + ' on ' + U.day(U.addWorkDays(m.days[0])) + (r && r.id !== 'pickup' ? ', ' + r.name + ' by ' + U.day(U.addWorkDays(r.days[1])) : '') + '.'; }
  function fitSVG(p, cm) {
    var ww = cm * 10 * 0.325, h = ww * 6.4, k = Math.max(0.8, Math.min(1.08, p.size / 40)), ly = 128 * k * 1.17, half = Math.max(h / 2, ly + 8);
    return '<svg viewBox="-140 45 680 510" role="img" aria-label="' + p.name + ' on a ' + cm + ' centimetre wrist"><defs><clipPath id="fitclip"><rect x="-200" y="' + (300 - half) + '" width="800" height="' + (half * 2) + '"/></clipPath></defs><rect class="fit-arm" x="-220" y="' + (300 - h / 2) + '" width="840" height="' + h + '" rx="60"/><g clip-path="url(#fitclip)">' + W.render(p, { bare: true }) + '</g></svg>';
  }
  function fitVerdict(p, cm) {
    var ww = cm * 10 * 0.325, r = p.lug / ww;
    var v = r < 0.62 ? 'Wears small on your wrist' : r <= 0.8 ? 'A good fit' : r <= 0.92 ? 'Wears large' : 'Too long for your wrist';
    var d = r < 0.62 ? 'There is plenty of wrist either side. Fine if you like a discreet watch.' : r <= 0.8 ? 'The lugs sit well inside the edges of your wrist.' : r <= 0.92 ? 'The lugs reach close to the edges of your wrist. It will look bold.' : 'The lugs would hang over the edges of your wrist. Try a smaller case.';
    return '<p class="fit-verdict">' + v + '</p><p class="muted">' + d + '</p><p class="small muted">Lug to lug ' + p.lug + ' mm on a wrist about ' + Math.round(ww) + ' mm across.</p>';
  }
  function reviewsHTML(p) {
    var list = S.reviews[p.id] || [], avg = list.length ? list.reduce(function (n, r) { return n + r.rating; }, 0) / list.length : 0;
    var left = '<div class="stack"><h2 class="h-lg">Reviews</h2>' + (list.length ? '<div class="row">' + ui.stars(Math.round(avg)) + '<b class="num">' + avg.toFixed(1) + '</b><span class="muted">from ' + U.plural(list.length, 'review', 'reviews') + '</span></div>' : '<p class="muted">No reviews yet. If you own this watch, tell others how it wears.</p>') +
      list.map(function (r) { return '<div class="review">' + ui.stars(r.rating) + '<b>' + U.esc(r.title) + '</b><p>' + U.esc(r.text) + '</p><span class="small muted">' + U.esc(r.name) + ', ' + U.longDate(r.date) + '</span></div>'; }).join('') + '</div>';
    var form = '<form class="panel" data-form="review" data-id="' + p.id + '" novalidate><h3>Write a review</h3><fieldset style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px;padding:0">Your rating</legend><div class="rate">' + [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" name="rating" id="rate-' + n + '" value="' + n + '"' + (n === 5 ? ' checked' : '') + '><label for="rate-' + n + '" title="' + n + ' out of 5"><svg><use href="#i-star5"/></svg><span class="sr-only">' + n + ' out of 5</span></label>'; }).join('') + '</div></fieldset>' +
      ui.field({ name: 'name', id: 'rv-name', label: 'Your name', auto: 'name', value: S.profile ? S.profile.name : '' }) + ui.field({ name: 'title', id: 'rv-title', label: 'Headline', max: 80 }) + ui.field({ name: 'text', id: 'rv-text', label: 'Your review', type: 'textarea', max: 1200 }) +
      '<button class="btn btn-primary" type="submit">Post review</button><div class="form-out"></div></form>';
    return '<div class="reviews-grid">' + left + form + '</div>';
  }
  ST.reviewsHTML = reviewsHTML;

  V.watch = function (id) {
    var p = ST.productById(id); if (!p) return V.notfound();
    var c = ST.collectionById(p.collection), m = ST.movements[p.caliber], sib = ST.siblings(p);
    var photos = p.photos || [];
    var sel = { strap: p.strap, view: 'front', engrave: false, l1: '', l2: '', qty: 1, photo: photos.length ? 0 : -1 };
    var wrist = ST.store.get('wrist', 17);
    function price() { return ST.cart.unit(p, sel.strap, sel.engrave && (sel.l1 || sel.l2)); }
    function engraving() { return sel.engrave ? [sel.l1, sel.l2].filter(Boolean).join('\n') : ''; }
    function stage() {
      if (sel.photo >= 0) return '<img class="photo" src="' + U.esc(photos[sel.photo]) + '" alt="' + U.esc(p.name + ', ' + p.variant + ', photo ' + (sel.photo + 1)) + '">';
      if (sel.view === 'back') return W.caseback(p, engraving());
      return W.render(p, { view: 'stage', strap: ST.strapById(sel.strap), cls: sel.view === 'lume' ? 'is-lume' : '' });
    }
    var related = ST.products.filter(function (x) { return x.collection !== p.collection; }).sort(function (a, b) { return Math.abs(a.price - p.price) - Math.abs(b.price - p.price); });
    var seenC = {}; related = related.filter(function (x) { if (seenC[x.collection]) return false; seenC[x.collection] = 1; return true; }).slice(0, 4);
    var recent = S.recent.filter(function (x) { return x !== id; }).map(ST.productById).filter(Boolean).slice(0, 4);
    var wished = S.wishlist.indexOf(id) > -1;

    var h = '<div class="wrap">' + '<div style="padding-top:20px">' + ui.crumbs([['Home', '#home'], ['Watches', '#shop'], [c.name, '#collection-' + c.id], [p.variant]]) + '</div>' +
      '<div class="pdp"><div class="pdp-stage-wrap"><div class="tile pdp-stage tilt" id="pdp-stage" style="--tint:' + p.swatch + '" data-tile="' + p.id + '">' + stage() + '</div>' +
      (photos.length ? '<div class="thumbs">' + photos.map(function (src, i) { return '<button class="thumb" data-photo="' + i + '" aria-pressed="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + '"><img src="' + U.esc(src) + '" alt=""></button>'; }).join('') + '</div>' : '') + '<div class="row between"><div class="tabs" role="group" aria-label="View">' + [['front', photos.length ? 'Live watch' : 'Front']].concat(p.look.lume ? [['lume', 'Lights off']] : []).concat([['back', 'Case back']]).map(function (t) { return '<button data-view="' + t[0] + '" aria-pressed="' + (t[0] === 'front' && !photos.length) + '">' + t[1] + '</button>'; }).join('') + '</div><span class="small muted" style="margin-top:14px">Running live, at your local time</span></div></div>' +
      '<div class="pdp-info"><div class="stack" style="--gap:10px"><div class="row">' + (p.tags.indexOf('new') > -1 ? '<span class="pill pill-new">New</span>' : '') + (p.tags.indexOf('bestseller') > -1 ? '<span class="pill">Most worn</span>' : '') + '<a class="link small muted" href="#collection-' + c.id + '">' + c.name + ' collection</a></div>' +
      '<h1 class="pdp-title display">' + U.esc(p.name) + '</h1><p class="muted">' + U.esc(p.variant) + ', ' + p.size + ' mm, ' + ST.movementLabel[p.movement].toLowerCase() + '</p><p class="pdp-price" id="pdp-price">' + U.money(price()) + '</p></div>' +
      '<p class="lede">' + U.esc(p.blurb) + '</p>' +
      (sib.length > 1 ? '<div class="opt"><div class="opt-head"><span>Dial <b>' + U.esc(p.variant) + '</b></span></div><div class="row" style="--gap:16px;padding:4px">' + sib.map(function (s) { return '<a class="swatch" style="--c:' + s.swatch + '" href="#watch-' + s.id + '" aria-current="' + (s.id === id) + '" title="' + U.esc(s.variant) + '" aria-label="' + U.esc(s.variant) + '"></a>'; }).join('') + '</div></div>' : '') +
      '<fieldset class="opt" style="border-left:0;border-right:0;border-bottom:0;margin:0;padding-inline:0;padding-bottom:0"><legend class="sr-only">Strap</legend><div class="opt-head"><span>Strap <b id="strap-name">' + U.esc(ST.strapById(sel.strap).name) + '</b></span><span class="muted small">' + p.lugWidth + ' mm, fitted before shipping</span></div><div class="strap-list">' + p.straps.map(function (sid) { var s = ST.strapById(sid); return '<label class="radio-card"><input type="radio" name="strap" value="' + s.id + '"' + (s.id === sel.strap ? ' checked' : '') + '><i class="strap-chip" style="--c:' + s.color + '"></i><span class="grow">' + s.name + '</span><span class="small muted num">' + (function (dl) { return dl > 0 ? '+ ' + U.money(dl) : dl < 0 ? '− ' + U.money(-dl) : 'Included'; })(ST.cart.strapDelta(p, s.id)) + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<div class="opt"><label class="check"><input type="checkbox" id="engrave-on"><span><b style="font-weight:600">Engrave the case back</b> <span class="muted">+ ' + U.money(C.engravingPrice) + ', adds two working days</span></span></label><div id="engrave-fields" hidden class="stack" style="--gap:10px"><div class="form-grid">' + ui.field({ name: 'l1', id: 'eng-1', label: 'Line 1', max: 16, required: false, ph: 'Up to 16 characters' }) + ui.field({ name: 'l2', id: 'eng-2', label: 'Line 2', max: 16, required: false }) + '</div><p class="small muted">Engraved watches cannot be returned unless faulty. Check the preview on the case back.</p></div></div>' +
      '<div class="stack" style="--gap:14px"><div class="buy"><span class="qty"><button data-q="-1" aria-label="One fewer">−</button><output id="pdp-qty" aria-label="Quantity">1</output><button data-q="1" aria-label="One more">+</button></span>' +
      (p.stock > 0 ? '<button class="btn btn-primary" id="pdp-add">Add to bag</button>' : '<button class="btn btn-primary" disabled>Sold out</button>') +
      '<button class="icon-btn fav" data-action="toggle-wish" data-id="' + id + '" aria-pressed="' + wished + '" aria-label="Save to wish list">' + U.icon('heart') + '</button></div>' +
      '<div class="small">' + ui.stock(p) + '</div>' + (p.stock > 0 ? '<p class="small muted">' + delivery() + '</p>' : '<p class="small muted">Write to ' + C.contact.email + ' and we will tell you when it is back.</p>') +
      '<button class="link small" style="align-self:flex-start" data-action="toggle-compare" data-id="' + id + '" aria-pressed="' + (S.compare.indexOf(id) > -1) + '">' + (S.compare.indexOf(id) > -1 ? 'In your comparison' : 'Add to comparison') + '</button></div>' +
      '<ul class="assure"><li>' + U.icon('shield') + '<span>' + C.warrantyYears + '-year warranty, serviced in our own workshop</span></li><li>' + U.icon('truck') + '<span>Free insured shipping over ' + U.money(C.freeShippingOver) + ', signature on delivery</span></li><li>' + U.icon('return') + '<span>' + C.returnsDays + ' days to return it unworn for a full refund</span></li></ul>' +
      '<div>' + acc('About this watch', '<p>' + U.esc(c.text) + '</p><p>' + U.esc(p.blurb) + '</p><p>It arrives regulated, pressure-tested and set to your local time, in a presentation box with its warranty card.</p>', true) +
      acc('Specifications', '<div class="table-wrap"><table class="spec"><tbody>' + specRows(p).map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>') +
      acc('Movement', '<p><b style="color:var(--ink)">' + m.name + '.</b> ' + m.text + '</p><p>' + m.jewels + ' jewels. ' + m.beat + '. ' + m.reserve + (m.type === 'Quartz' ? '.' : ' of power reserve.') + '</p>') +
      acc('Shipping and returns', '<p>' + delivery() + ' You can also collect from the boutique.</p><p>Return it unworn within ' + C.returnsDays + ' days for a full refund. <a class="link" href="#shipping">Read the full policy</a></p>') +
      acc('Warranty and service', '<p>Covered for ' + C.warrantyYears + ' years against manufacturing faults. We recommend a service every five to seven years for mechanical watches. <a class="link" href="#warranty">Warranty details</a></p>') + '</div>' +
      '</div></div>' +

      '<section class="section"><div class="fit"><div class="fit-stage" id="fit-stage">' + fitSVG(p, wrist) + '</div><div class="stack" style="--gap:18px"><h2 class="h-lg">How it sits on your wrist</h2><p class="lede">Measure around your wrist just below the bone, then move the slider.</p><div class="field"><label for="wrist">Wrist circumference <b class="num" id="wrist-out">' + wrist + ' cm</b></label><input class="range" id="wrist" type="range" min="13" max="22" step="0.5" value="' + wrist + '"></div><div class="stack" style="--gap:6px" id="fit-out" aria-live="polite">' + fitVerdict(p, wrist) + '</div><a class="link small" href="#journal-find-your-size">How to measure and choose a size</a></div></div></section>' +

      '<section class="section-tight" id="reviews">' + reviewsHTML(p) + '</section>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">You may also like</h2><a class="link" href="#shop">All watches</a></div>' + ui.grid(related, 4) + '</section>' +
      (recent.length ? '<section class="section-tight"><div class="section-head"><h2 class="h-lg">Recently viewed</h2></div>' + ui.grid(recent, 4) + '</section>' : '') +
      '</div>' +
      (p.stock > 0 ? '<div class="sticky-buy" id="sticky-buy"><div><b>' + U.esc(p.name) + '</b><br><span class="small muted num" id="sticky-price">' + U.money(price()) + '</span></div><button class="btn btn-primary" id="sticky-add">Add to bag</button></div>' : '');

    return { title: p.name + ', ' + p.variant, html: h, mount: function (root) {
      // remember as recently viewed
      S.recent = [id].concat(S.recent.filter(function (x) { return x !== id; })).slice(0, 8); ST.save('recent');
      var st = U.$('#pdp-stage', root);
      function redraw() {
        st.innerHTML = stage(); st.classList.toggle('is-lume', sel.view === 'lume');
        U.$('#pdp-price').textContent = U.money(price() * sel.qty); var sp = U.$('#sticky-price'); if (sp) sp.textContent = U.money(price() * sel.qty);
        U.$$('.tabs button', root).forEach(function (b) { b.setAttribute('aria-pressed', String(sel.photo < 0 && b.getAttribute('data-view') === sel.view)); });
        U.$$('.thumb', root).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-photo') === sel.photo)); });
        W.tick();
      }
      root.addEventListener('click', function (e) {
        var ph = e.target.closest('[data-photo]'); if (ph) { sel.photo = +ph.getAttribute('data-photo'); redraw(); return; }
        var t = e.target.closest('[data-view]'); if (t) { sel.view = t.getAttribute('data-view'); sel.photo = -1; redraw(); return; }
        var q = e.target.closest('[data-q]'); if (q) { sel.qty = Math.max(1, Math.min(p.stock || 1, sel.qty + (+q.getAttribute('data-q')))); U.$('#pdp-qty').textContent = sel.qty; redraw(); return; }
        if (e.target.closest('#pdp-add, #sticky-add')) {
          if (ST.cart.add(id, sel.strap, engraving(), sel.qty)) { ui.cartDrawer(); ui.open('cart-drawer'); }
        }
      });
      root.addEventListener('change', function (e) {
        if (e.target.name === 'strap') { sel.photo = -1; sel.strap = e.target.value; U.$('#strap-name').textContent = ST.strapById(sel.strap).name; if (sel.view === 'back') sel.view = 'front'; redraw(); }
        if (e.target.id === 'engrave-on') { sel.engrave = e.target.checked; U.$('#engrave-fields').hidden = !sel.engrave; sel.view = sel.engrave ? 'back' : 'front'; if (sel.engrave) sel.photo = -1; redraw(); if (sel.engrave) U.$('#eng-1').focus(); }
      });
      root.addEventListener('input', function (e) {
        if (e.target.id === 'eng-1' || e.target.id === 'eng-2') { sel.l1 = U.$('#eng-1').value.trim(); sel.l2 = U.$('#eng-2').value.trim(); sel.view = 'back'; sel.photo = -1; redraw(); }
        if (e.target.id === 'wrist') { var cm = +e.target.value; ST.store.set('wrist', cm); U.$('#wrist-out').textContent = cm + ' cm'; U.$('#fit-stage').innerHTML = fitSVG(p, cm); U.$('#fit-out').innerHTML = fitVerdict(p, cm); W.tick(); }
      });
      // sticky add-to-bag bar on small screens
      var bar = U.$('#sticky-buy'), add = U.$('#pdp-add');
      if (bar && add && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (en) { bar.classList.toggle('show', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); });
        io.observe(add); ST.cleanups.push(function () { io.disconnect(); });
      }
      // structured data for search engines
      var ld = document.createElement('script'); ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name + ' ' + p.variant, description: p.blurb, sku: specRows(p)[0][1], brand: { '@type': 'Brand', name: C.name }, offers: { '@type': 'Offer', price: p.price, priceCurrency: C.currency, availability: 'https://schema.org/' + (p.stock > 0 ? 'InStock' : 'OutOfStock') } });
      document.head.appendChild(ld); ST.cleanups.push(function () { ld.remove(); });
    } };
  };

  /* ---------- wish list ---------- */
  V.wishlist = function () {
    var list = S.wishlist.map(ST.productById).filter(Boolean);
    var h = '<div class="wrap"><header class="page-head"><h1 class="h-xl">Wish list</h1><p class="lede">' + (list.length ? U.plural(list.length, 'watch', 'watches') + ' saved in this browser.' : 'Nothing saved yet.') + '</p></header>' +
      (list.length ? ui.grid(list, 4) : '<div class="empty"><p class="muted">Tap the heart on any watch to keep it here while you decide.</p><a class="btn btn-primary" href="#shop">Shop all watches</a></div>') + '</div>';
    return { title: 'Wish list', html: h };
  };

  /* ---------- comparison ---------- */
  V.compare = function () {
    var list = S.compare.map(ST.productById).filter(Boolean), h = '<div class="wrap"><header class="page-head"><h1 class="h-xl">Compare watches</h1><p class="lede">Up to four watches, side by side.</p></header>';
    if (!list.length) h += '<div class="empty"><p class="muted">Nothing to compare yet. Choose “Compare” on any watch in the shop.</p><a class="btn btn-primary" href="#shop">Shop all watches</a></div>';
    else {
      var rows = [['Price', function (p) { return '<b class="num">' + U.money(p.price) + '</b>'; }], ['Collection', function (p) { return ST.collectionById(p.collection).name; }], ['Dial', function (p) { return p.variant; }], ['Case', function (p) { return p.size + ' mm, ' + p.thickness + ' mm thick'; }], ['Lug to lug', function (p) { return p.lug + ' mm'; }],
        ['Movement', function (p) { var m = ST.movements[p.caliber]; return m.name + '<br><span class="muted small">' + m.type + '</span>'; }], ['Power', function (p) { return ST.movements[p.caliber].reserve; }], ['Accuracy', function (p) { return ST.movements[p.caliber].accuracy; }], ['Water resistance', function (p) { return p.wr + ' m'; }],
        ['Functions', function (p) { var L = p.look, f = ['Hours, minutes' + (L.seconds === false ? '' : ', seconds')]; if (L.date) f.push('date'); if (L.chrono) f.push('chronograph'); if (L.gmt) f.push('second time zone'); if (L.moon) f.push('moon phase'); if (L.bezel === 'dive') f.push('dive bezel'); return f.join(', '); }],
        ['Lume', function (p) { return p.look.lume ? 'Yes' : 'No'; }], ['Strap', function (p) { return ST.strapById(p.strap).name; }], ['Availability', function (p) { return ui.stock(p); }]];
      h += '<div class="table-wrap"><table class="compare-table"><thead><tr><th scope="col"><span class="sr-only">Feature</span></th>' + list.map(function (p) { return '<th scope="col"><a href="#watch-' + p.id + '">' + ui.tile(p, { view: 'dial' }) + '<span style="color:var(--ink);font-size:16px">' + U.esc(p.name) + '</span></a><div class="row" style="margin-top:8px">' + (p.stock > 0 ? '<button class="btn btn-sm btn-primary" data-action="quick-add" data-id="' + p.id + '">Add to bag</button>' : '') + '<button class="link small" data-action="toggle-compare" data-id="' + p.id + '">Remove</button></div></th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><td>' + r[0] + '</td>' + list.map(function (p) { return '<td>' + r[1](p) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      if (list.length < 4) h += '<p style="margin-top:24px"><a class="link" href="#shop">Add another watch</a></p>';
    }
    return { title: 'Compare watches', html: h + '</div>' };
  };
})();
