/* Star Time — home page and the watch finder. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, U = ST.u, ui = ST.ui, W = ST.watch;
  var V = (ST.views = ST.views || {});

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function gmst(ms) { var D = ms / 864e5 + 2440587.5 - 2451545.0, h = (18.697374558 + 24.06570982441908 * D) % 24; return h < 0 ? h + 24 : h; }
  function hms(h) { var s = Math.floor(h * 3600); return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); }
  function moonName(age) { return age < 1.85 ? 'New moon' : age < 5.54 ? 'Waxing crescent' : age < 9.23 ? 'First quarter' : age < 12.92 ? 'Waxing gibbous' : age < 16.61 ? 'Full moon' : age < 20.3 ? 'Waning gibbous' : age < 23.99 ? 'Last quarter' : age < 27.68 ? 'Waning crescent' : 'New moon'; }

  function gear(cx, cy, r, teeth, cls, dur, spokes) {
    var d = '', i, a0, step = Math.PI * 2 / teeth, ro = r + r * 0.09 + 3, ri = r - 2;
    for (i = 0; i < teeth; i++) {
      a0 = i * step;
      [[a0, ri], [a0 + step * 0.18, ro], [a0 + step * 0.5, ro], [a0 + step * 0.68, ri]].forEach(function (p, n) {
        d += (i === 0 && n === 0 ? 'M' : 'L') + (cx + Math.cos(p[0]) * p[1]).toFixed(1) + ',' + (cy + Math.sin(p[0]) * p[1]).toFixed(1);
      });
    }
    var sp = '';
    for (i = 0; i < spokes; i++) { a0 = i * Math.PI * 2 / spokes; sp += 'M' + (cx + Math.cos(a0) * r * 0.2).toFixed(1) + ',' + (cy + Math.sin(a0) * r * 0.2).toFixed(1) + 'L' + (cx + Math.cos(a0) * r * 0.78).toFixed(1) + ',' + (cy + Math.sin(a0) * r * 0.78).toFixed(1); }
    return '<g class="gear ' + cls + '" style="--d:' + dur + 's"><path d="' + d + 'Z" fill="none" stroke="#D8B283" stroke-width="2.4" stroke-linejoin="round"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.8) + '" fill="none" stroke="#D8B283" stroke-width="5" opacity=".9"/><path d="' + sp + '" stroke="#D8B283" stroke-width="5" stroke-linecap="round"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.2) + '" fill="#0E0F12" stroke="#D8B283" stroke-width="3"/></g><circle cx="' + cx + '" cy="' + cy + '" r="5" fill="#D2325A"/><circle cx="' + cx + '" cy="' + cy + '" r="1.8" fill="#0E0F12"/>';
  }
  ST.movementArt = function () {
    var o = '<svg class="gears" viewBox="0 0 560 560" role="img" aria-label="A watch movement: three turning wheels and a swinging balance">';
    o += '<circle cx="280" cy="280" r="262" fill="#16181D" stroke="#2B2E36" stroke-width="2"/><circle cx="280" cy="280" r="246" fill="none" stroke="#2B2E36" stroke-dasharray="2 9" stroke-width="5"/>';
    o += '<path d="M90,170 Q230,60 420,120" fill="none" stroke="#2B2E36" stroke-width="26" stroke-linecap="round"/><path d="M90,170 Q230,60 420,120" fill="none" stroke="#1B1D23" stroke-width="20" stroke-linecap="round"/>';
    o += gear(210, 250, 116, 52, '', 52, 5);
    o += gear(375, 208, 46, 20, 'rev', 20, 4);
    o += gear(408, 312, 54, 24, '', 24, 4);
    o += gear(312, 408, 62, 28, 'rev', 28, 5);
    // balance wheel
    o += '<g class="balance"><circle cx="150" cy="420" r="62" fill="none" stroke="#C7CCD5" stroke-width="7"/><path d="M88,420H212M150,358V482" stroke="#C7CCD5" stroke-width="5"/><circle cx="150" cy="420" r="9" fill="#C7CCD5"/>' +
      [0, 60, 120, 180, 240, 300].map(function (a) { var r = a * Math.PI / 180; return '<circle cx="' + (150 + Math.cos(r + 0.5) * 62).toFixed(1) + '" cy="' + (420 + Math.sin(r + 0.5) * 62).toFixed(1) + '" r="4.5" fill="#D8B283"/>'; }).join('') + '</g>';
    o += '<path d="M150,420 m-6,0 a6,6 0 1,1 12,0 a10,10 0 1,1 -20,0 a14,14 0 1,1 28,0 a18,18 0 1,1 -36,0 a22,22 0 1,1 44,0 a26,26 0 1,1 -52,0" fill="none" stroke="#AAB8F5" stroke-width="1.3" opacity=".9"/>';
    o += '<circle cx="150" cy="420" r="4.5" fill="#D2325A"/>';
    [[120, 120], [440, 150], [470, 400], [230, 500], [70, 300]].forEach(function (s) { o += '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="9" fill="#22252C" stroke="#C7CCD5" stroke-width="2"/><path d="M' + (s[0] - 6) + ',' + (s[1] - 3) + 'L' + (s[0] + 6) + ',' + (s[1] + 3) + '" stroke="#C7CCD5" stroke-width="2"/>'; });
    return o + '</svg>';
  };

  ST.promises = function () {
    return '<ul class="promises">' + [
      ['shield', C.warrantyYears + '-year warranty', 'On every movement, case and dial'],
      ['truck', 'Free insured shipping', 'On orders over ' + U.money(C.freeShippingOver)],
      ['return', C.returnsDays + '-day returns', 'Unworn, with a full refund'],
      ['wrench', 'Serviced in our workshop', 'By the people who sold it to you']
    ].map(function (p) { return '<li class="promise">' + U.icon(p[0]) + '<div><b>' + p[1] + '</b><span>' + p[2] + '</span></div></li>'; }).join('') + '</ul>';
  };
  ST.postCard = function (a) {
    var p = ST.productById(a.cover.product) || ST.products[0];
    return '<a class="post" href="#journal-' + a.id + '"><div class="tile" style="--tint:' + p.swatch + '">' + W.render(p, { viewBox: a.cover.view, slice: true, label: '' }) + '</div><h3>' + U.esc(a.title) + '</h3><p>' + U.esc(a.summary) + '</p><span class="small muted">' + a.minutes + ' minute read</span></a>';
  };
  ST.boutiqueBlock = function () {
    return '<div class="info-grid"><div><h3>Visit</h3><p>' + C.contact.address.map(U.esc).join('<br>') + '</p><a class="link" href="#boutique">Boutique details</a></div>' +
      '<div><h3>Opening hours</h3><div class="hours">' + C.contact.hours.map(function (h) { return '<span>' + h[0] + '</span><span>' + h[1] + '</span>'; }).join('') + '</div></div>' +
      '<div><h3>Talk to us</h3><p><a class="link" href="tel:' + C.contact.phone.replace(/\s/g, '') + '">' + C.contact.phone + '</a><br><a class="link" href="mailto:' + C.contact.email + '">' + C.contact.email + '</a></p><a class="link" href="#contact">Send a message</a></div></div>';
  };

  V.home = function () {
    var hero = ST.productById('meridian-39-enamel') || ST.products[0], lume = ST.productById('perseid-41-black') || ST.products.filter(function (p) { return p.look.lume; })[0] || ST.products[0];
    var fresh = ST.products.slice().sort(function (a, b) { return b.added - a.added; }).slice(0, 4);
    var best = ST.products.filter(function (p) { return p.tags.indexOf('bestseller') > -1; }).slice(0, 4);
    var h = '';
    h += '<section class="hero"><div class="wrap hero-grid">' +
      '<div class="hero-time" aria-hidden="true"><span id="ht-h">00</span>:<span id="ht-m">00</span><span class="sep2">:</span><span class="sec" id="ht-s">00</span></div>' +
      '<a class="hero-watch tilt" href="#watch-' + hero.id + '" data-tile="' + hero.id + '" aria-label="' + hero.name + ', ' + hero.variant + '. View watch"><svg class="orbit" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" pathLength="60"/><g class="orbit-star" style="animation-delay:-' + (new Date().getSeconds() + new Date().getMilliseconds() / 1000).toFixed(2) + 's"><use href="#i-star" x="-5" y="-101" width="10" height="10"/></g></svg>' + ui.visual(hero, { intro: true }) + '</a>' +
      '<div class="hero-read"><span>Mean solar time where you are, above</span><span>Star time at Greenwich<b id="rd-star">00:00:00</b></span><span>Moon tonight<b id="rd-moon"></b></span></div>' +
      '<div class="hero-copy"><h1 class="h-xl">Watches that keep star time</h1><p class="lede">Automatic, hand-wound and quartz watches, regulated in our workshop and covered for ' + C.warrantyYears + ' years. Every watch on this site is running. Each one shows your time, right now.</p>' +
      '<div class="row"><a class="btn btn-primary" href="#shop">Shop all watches</a><a class="btn btn-ghost" href="#finder">Find your watch</a></div></div>' +
      '</div><div class="wrap">' + ST.promises() + '</div></section>';

    h += '<section class="section"><div class="wrap"><div class="section-head"><div class="stack" style="--gap:10px"><h2 class="h-lg">Six collections</h2><p class="lede">One for each way people actually wear a watch.</p></div><div class="sc-nav"><button class="icon-btn" data-action="scroll" data-dir="-1" data-target="coll-scroll" aria-label="Previous collections">' + U.icon('left') + '</button><button class="icon-btn" data-action="scroll" data-dir="1" data-target="coll-scroll" aria-label="Next collections">' + U.icon('right') + '</button></div></div>' +
      '<div class="scroller" id="coll-scroll" tabindex="0" aria-label="Collections">' + ST.collections.map(function (c) {
        var list = ST.products.filter(function (p) { return p.collection === c.id; }), p = list[0], from = Math.min.apply(null, list.map(function (x) { return x.price; }));
        if (!p) return '';
        return '<a class="coll-card" href="#collection-' + c.id + '">' + ui.tile(p) + '<div class="row between"><h3>' + c.name + '</h3><span class="small muted num">From ' + U.money(from) + '</span></div><p>' + c.line + '</p></a>';
      }).join('') + '</div></div></section>';

    h += '<section class="section-tight"><div class="wrap"><div class="section-head"><div class="row" style="--gap:14px"><h2 class="h-lg">New this season</h2>' + (C.demo ? '<span class="pill">Sample catalogue</span>' : '') + '</div><a class="link" href="#shop">See all ' + ST.products.length + ' watches</a></div>' + ui.grid(fresh, 4) + '</div></section>';

    h += '<section class="section on-night" style="margin-top:clamp(48px,7vw,104px)"><div class="wrap movement">' + ST.movementArt() + '<div class="stack" style="--gap:22px"><h2 class="h-lg">The part you never see</h2><p class="lede">Behind the dial, ' + ST.movements.S1.jewels + ' jewels and a spring thinner than a hair keep the beat. We regulate each movement in five positions before it goes into its case, and again after.</p>' +
      '<dl class="kv"><div><dt>Beat rate</dt><dd>' + ST.movements.S1.beat + '</dd></div><div><dt>Power reserve</dt><dd>' + ST.movements.S1.reserve + '</dd></div><div><dt>Accuracy</dt><dd>' + ST.movements.S1.accuracy + '</dd></div><div><dt>Service interval</dt><dd>5 to 7 years</dd></div></dl>' +
      '<div class="row"><a class="btn btn-primary" href="#journal-automatic-or-quartz">How an automatic works</a><a class="btn btn-ghost" href="#service">Service and repairs</a></div></div></div></section>';

    h += '<section class="section"><div class="wrap lume-block"><div class="lume-stage" id="lume-stage" data-tile="' + lume.id + '">' + W.render(lume, { view: 'dial' }) + '</div><div class="stack" style="--gap:22px;align-items:flex-start"><h2 class="h-lg">Readable at midnight</h2><p class="lede">The hands and markers on our sports watches are filled with lume that charges in daylight and glows for about eight hours. Turn the lights off and see.</p><button class="switch" data-action="lume" data-target="lume-stage" aria-pressed="false"><i></i><span>Lights off</span></button><a class="link" href="#collection-perseid">Shop the Perseid dive watch</a></div></div></section>';

    h += '<section class="section-tight"><div class="wrap"><div class="section-head"><h2 class="h-lg">Most worn</h2><a class="link" href="#shop">Shop all watches</a></div>' + ui.grid(best, 4) + '</div></section>';

    h += '<section class="section"><div class="wrap"><div class="section-head"><div class="stack" style="--gap:10px"><h2 class="h-lg">Before you buy</h2><p class="lede">Short guides to the questions we answer most at the counter.</p></div><a class="link" href="#journal">All guides</a></div><div class="grid-3">' + ST.articles.slice(0, 3).map(ST.postCard).join('') + '</div></div></section>';

    h += '<section class="section-tight"><div class="wrap"><div class="section-head"><div class="stack" style="--gap:10px"><h2 class="h-lg">Try one on</h2><p class="lede">Come in, or book a quiet half hour with a watchmaker.</p></div><a class="btn btn-primary" href="#boutique">Book an appointment</a></div>' + ST.boutiqueBlock() + '</div></section>';

    return { title: 'Star Time watches', html: h, mount: function () {
      var eh = U.$('#ht-h'), em = U.$('#ht-m'), es = U.$('#ht-s'), star = U.$('#rd-star'), moon = U.$('#rd-moon');
      function upd() {
        var d = new Date();
        eh.textContent = pad(d.getHours()); em.textContent = pad(d.getMinutes()); es.textContent = pad(d.getSeconds());
        star.textContent = hms(gmst(d.getTime()));
        var age = W.moonAge(d.getTime()); moon.textContent = moonName(age) + ', day ' + (Math.floor(age) + 1);
      }
      upd(); var t = setInterval(upd, 250);
      ST.cleanups.push(function () { clearInterval(t); });
    } };
  };

  /* ---------- watch finder ---------- */
  var QUESTIONS = [
    { id: 'use', q: 'Where will you wear it most?', opts: [['daily', 'Every day, everywhere'], ['water', 'In and around water'], ['travel', 'On the road, across time zones'], ['dress', 'With a shirt or for evenings'], ['sport', 'Timing things']] },
    { id: 'wrist', q: 'How big is your wrist?', opts: [['s', 'Under 16 cm'], ['m', '16 to 18 cm'], ['l', 'Over 18 cm'], ['any', 'I do not know']] },
    { id: 'move', q: 'What should power it?', opts: [['mech', 'A mechanical movement'], ['quartz', 'Quartz. Accurate and low-effort'], ['any', 'No preference']] },
    { id: 'budget', q: 'What is your budget?', opts: [['10000000', 'Up to ' + U.money(10000000)], ['30000000', 'Up to ' + U.money(30000000)], ['any', 'Open']] }
  ];
  var answers = {};
  function score(p) {
    var s = 0, a = answers, L = p.look;
    if (a.use === 'daily') s += p.collection === 'meridian' ? 4 : (p.wr >= 100 ? 1 : 0);
    if (a.use === 'water') s += p.wr >= 300 ? 4 : (p.wr >= 100 ? 1 : -2);
    if (a.use === 'travel') s += L.gmt ? 4 : (p.collection === 'meridian' ? 1 : 0);
    if (a.use === 'dress') s += p.thickness < 10.5 ? 3 : 0, s += L.moon ? 1 : 0;
    if (a.use === 'sport') s += L.chrono ? 4 : (L.bezel === 'dive' ? 2 : 0);
    if (a.wrist === 's') s += p.size <= 36 ? 3 : (p.size <= 39 ? 1 : -1);
    if (a.wrist === 'm') s += p.size >= 37 && p.size <= 40 ? 2 : 0;
    if (a.wrist === 'l') s += p.size >= 40 ? 2 : (p.size < 36 ? -2 : 0);
    if (a.move === 'mech') s += p.movement !== 'quartz' ? 2 : -3;
    if (a.move === 'quartz') s += p.movement === 'quartz' ? 3 : -2;
    if (a.budget !== 'any' && a.budget) s += p.price <= +a.budget ? 2 : -4;
    if (p.stock < 1) s -= 2;
    return s;
  }
  function finderResults() {
    var done = QUESTIONS.every(function (q) { return answers[q.id]; });
    if (!done) { var left = QUESTIONS.filter(function (q) { return !answers[q.id]; }).length; return '<p class="muted">Answer ' + U.plural(left, 'more question', 'more questions') + ' to see your matches.</p>'; }
    var ranked = ST.products.map(function (p) { return { p: p, s: score(p) }; }).sort(function (x, y) { return y.s - x.s || x.p.price - y.p.price; });
    var seen = {}, picks = [];
    ranked.forEach(function (r) { if (picks.length < 3 && !seen[r.p.collection]) { seen[r.p.collection] = 1; picks.push(r.p); } });
    return '<div class="section-head" style="margin-top:8px"><h2 class="h-lg">Your three matches</h2><button class="link" data-action="finder-reset">Start again</button></div>' + ui.grid(picks, 3);
  }
  V.finder = function () {
    var h = '<div class="wrap"><header class="page-head"><h1 class="h-xl">Find your watch</h1><p class="lede">Four questions. We will suggest three watches from different collections.</p></header><form id="finder" data-form="finder" style="max-width:920px">' +
      QUESTIONS.map(function (q, n) {
        return '<fieldset class="finder-q" style="border-left:0;border-right:0;border-bottom:0;margin:0;padding-inline:0"><legend class="h-sm" style="padding:0;float:left;width:100%;margin-bottom:14px">' + (n + 1) + '. ' + q.q + '</legend><div class="finder-opts" style="clear:both">' + q.opts.map(function (o) {
          return '<label class="radio-card"><input type="radio" name="' + q.id + '" value="' + o[0] + '"' + (answers[q.id] === o[0] ? ' checked' : '') + '><span class="grow">' + o[1] + '</span></label>';
        }).join('') + '</div></fieldset>';
      }).join('') + '</form><section class="section-tight" id="finder-out" aria-live="polite">' + finderResults() + '</section></div>';
    return { title: 'Find your watch', html: h, mount: function (root) {
      U.$('#finder', root).addEventListener('change', function (e) {
        answers[e.target.name] = e.target.value;
        U.$('#finder-out').innerHTML = finderResults(); W.tick();
        if (QUESTIONS.every(function (q) { return answers[q.id]; })) U.$('#finder-out').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } };
  };
  ST.finderReset = function () { answers = {}; };
})();
