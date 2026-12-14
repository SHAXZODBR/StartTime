/* Star Time — content pages: approach, journal, service, boutique, contact, help and policies. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, U = ST.u, ui = ST.ui, W = ST.watch;
  var V = (ST.views = ST.views || {});

  function head(title, lede, crumbs) { return '<header class="page-head">' + (crumbs ? ui.crumbs(crumbs) : '') + '<h1 class="h-xl">' + title + '</h1>' + (lede ? '<p class="lede">' + lede + '</p>' : '') + '</header>'; }
  function acc(q, a) { return '<details class="acc"><summary>' + U.esc(q) + U.icon('plus') + '</summary><div class="acc-body"><p>' + U.esc(a) + '</p></div></details>'; }
  function details() {
    return '<div class="stack" style="--gap:22px"><div class="stack" style="--gap:6px"><h3>Boutique</h3><p>' + C.contact.address.map(U.esc).join('<br>') + '</p></div><div class="stack" style="--gap:6px"><h3>Opening hours</h3><div class="hours">' + C.contact.hours.map(function (h) { return '<span>' + h[0] + '</span><span>' + h[1] + '</span>'; }).join('') + '</div></div>' +
      '<div class="stack" style="--gap:6px"><h3>Phone and email</h3><p><a class="link" href="tel:' + C.contact.phone.replace(/\s/g, '') + '">' + C.contact.phone + '</a><br><a class="link" href="mailto:' + C.contact.email + '">' + C.contact.email + '</a></p><p class="small muted">We answer within one working day.</p></div></div>';
  }
  function watchOptions() { return [['', 'Choose a watch']].concat(ST.collections.map(function (c) { return [c.name, c.name]; })).concat([['Other', 'Another brand']]); }

  V.about = function () {
    var p = ST.productById('almanac-38-nightsky') || ST.products[0];
    var h = '<div class="wrap">' + head('A shop that sets its watches by the sky', 'Star time is the oldest clock there is: one turn of the Earth against the fixed stars. Observatories still use it to check every other clock. We borrowed the name and the habit of checking.') +
      '<div class="tile article-cover" style="--tint:' + p.swatch + '">' + W.render(p, { viewBox: '60 215 280 107', slice: true, label: '' }) + '</div>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">How a watch reaches you</h2></div><ol class="steps-list">' +
      [['Chosen', 'We stock six collections and know each one down to the screws. If we would not wear it, we do not sell it.'], ['Regulated', 'Every mechanical movement is timed in five positions over several days and adjusted until it holds its rate.'], ['Tested', 'Each case is pressure-tested to its rating. The date, the crown and every hand are checked by eye.'], ['Sent or handed over', 'It leaves set to your local time, with the strap you chose fitted and your warranty card signed.']].map(function (s) { return '<li><h3>' + s[0] + '</h3><p>' + s[1] + '</p></li>'; }).join('') + '</ol></section>' +
      '<section class="section-tight"><div class="section-head"><h2 class="h-lg">What we promise</h2></div><div class="info-grid">' +
      [['Specifications you can check', 'Every watch page lists the real diameter, thickness, lug-to-lug length and accuracy range. No rounding in our favour.'], ['A watch you can repair', 'We keep parts for every watch we have sold and service them in our own workshop, so a watch bought today can still run in thirty years.'], ['The same people, before and after', 'The person who answers your question is the person who would open your watch. Write, call or come in.']].map(function (s) { return '<div><h3>' + s[0] + '</h3><p class="muted">' + s[1] + '</p></div>'; }).join('') + '</div></section>' +
      '<section class="section-tight">' + ST.promises() + '</section>' +
      '<section class="section-tight"><div class="row"><a class="btn btn-primary" href="#shop">Shop all watches</a><a class="btn btn-ghost" href="#boutique">Visit the boutique</a></div></section></div>';
    return { title: 'Our approach', html: h };
  };

  V.journal = function () {
    return { title: 'Journal', html: '<div class="wrap">' + head('Journal', 'Plain answers to the questions we hear most at the counter.') + '<div class="grid-2">' + ST.articles.map(ST.postCard).join('') + '</div></div>' };
  };
  V.article = function (id) {
    var a = ST.articleById(id); if (!a) return V.notfound();
    var p = ST.productById(a.cover.product) || ST.products[0], wide = a.cover.view;
    var body = a.body.map(function (b) {
      if (b[0] === 'h') return '<h2>' + U.esc(b[1]) + '</h2>';
      if (b[0] === 'l') return '<ul>' + b[1].map(function (i) { return '<li>' + U.esc(i) + '</li>'; }).join('') + '</ul>';
      if (b[0] === 't') return '<div class="table-wrap"><table><thead><tr>' + b[1][0].map(function (c) { return '<th scope="col">' + U.esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + b[1].slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + U.esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      return '<p>' + U.esc(b[1]) + '</p>';
    }).join('');
    var more = ST.articles.filter(function (x) { return x.id !== id; }).slice(0, 3);
    var h = '<div class="wrap"><article>' + head(U.esc(a.title), U.esc(a.summary), [['Home', '#home'], ['Journal', '#journal'], ['Guide']]) + '<p class="small muted" style="margin-bottom:20px">' + a.minutes + ' minute read</p>' +
      '<div class="tile article-cover" style="--tint:' + p.swatch + '">' + W.render(p, { viewBox: wide, slice: true, label: '' }) + '</div><div class="prose" style="margin-top:clamp(28px,4vw,56px)">' + body + '</div></article>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">More guides</h2><a class="link" href="#journal">All guides</a></div><div class="grid-3">' + more.map(ST.postCard).join('') + '</div></section></div>';
    return { title: a.title, html: h };
  };

  V.service = function () {
    var h = '<div class="wrap">' + head('Service and repairs', 'Our workshop looks after every watch we sell, and most that we do not.') +
      '<section><div class="section-head"><h2 class="h-lg">What a full service includes</h2></div><ol class="steps-list">' + [['Taken apart', 'The movement comes out of the case and is stripped to its individual parts.'], ['Cleaned and oiled', 'Every part is cleaned, inspected and replaced if worn. Fresh oils go on by hand.'], ['Regulated', 'The rebuilt movement is timed in five positions over three days.'], ['Sealed and tested', 'New gaskets, a pressure test to the rating on the dial, and a final check on the wrist.']].map(function (s) { return '<li><h3>' + s[0] + '</h3><p>' + s[1] + '</p></li>'; }).join('') + '</ol></section>' +
      '<section class="section"><div class="two-col"><div class="stack" style="--gap:18px"><h2 class="h-lg">Prices</h2>' + (C.demo ? '<p class="note">Sample prices. Change them under servicePrices in js/data.js.</p>' : '') + '<div class="table-wrap"><table><thead><tr><th scope="col">Work</th><th scope="col">Time</th><th scope="col">Price</th></tr></thead><tbody>' +
      [['Demagnetising', 'While you wait', 'Free'], ['Battery, seal and pressure test', 'Same day', U.money(C.servicePrices.battery)], ['Bracelet sizing or strap change', 'While you wait', 'Free for our watches'], ['Full service, time and date', '2 to 3 weeks', U.money(C.servicePrices.full)], ['Full service, GMT or moon phase', '3 weeks', U.money(C.servicePrices.complication)], ['Full service, chronograph', '3 to 4 weeks', U.money(C.servicePrices.chrono)], ['Crystal replacement', '1 week', 'From ' + U.money(C.servicePrices.crystal)]].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="muted">' + r[1] + '</td><td class="num">' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></div><p class="muted small">Every service carries a two-year warranty on the work. You get a written estimate before we start.</p></div>' +
      '<form class="panel" data-form="service" novalidate><h2 class="h-sm">Request a service</h2><div class="form-grid">' + ui.field({ name: 'name', id: 'sv-name', label: 'Name', auto: 'name' }) + ui.field({ name: 'email', id: 'sv-email', label: 'Email', type: 'email', auto: 'email', err: 'Enter a valid email address.' }) + ui.field({ name: 'watch', id: 'sv-watch', label: 'Watch', type: 'select', options: watchOptions(), err: 'Choose a watch.' }) + ui.field({ name: 'work', id: 'sv-work', label: 'What it needs', type: 'select', options: ['Full service', 'Battery and seals', 'Running fast or slow', 'Water got in', 'Damage or broken crystal', 'Not sure'] }) + ui.field({ name: 'message', id: 'sv-msg', label: 'What is happening with it?', type: 'textarea', full: true, required: false }) + '</div><button class="btn btn-primary" type="submit">Send request</button><div class="form-out"></div></form></div></section></div>';
    return { title: 'Service and repairs', html: h };
  };

  V.boutique = function () {
    var today = new Date().toISOString().slice(0, 10);
    var h = '<div class="wrap">' + head('The boutique', 'Every watch on this site is in the cabinet. Walk in during opening hours, or book a quiet half hour with a watchmaker.') +
      '<div class="two-col">' + details() + '<form class="panel" data-form="booking" novalidate><h2 class="h-sm">Book an appointment</h2><div class="form-grid">' + ui.field({ name: 'name', id: 'bk-name', label: 'Name', auto: 'name' }) + ui.field({ name: 'email', id: 'bk-email', label: 'Email', type: 'email', auto: 'email', err: 'Enter a valid email address.' }) + ui.field({ name: 'date', id: 'bk-date', label: 'Date', type: 'date', min: today, err: 'Choose a date from today onwards.' }) + ui.field({ name: 'time', id: 'bk-time', label: 'Time', type: 'select', options: ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'] }) +
      ui.field({ name: 'reason', id: 'bk-reason', label: 'What would you like to do?', type: 'select', full: true, options: ['Try on watches', 'Collect an order', 'Bracelet sizing or strap fitting', 'Drop off a watch for service', 'Something else'] }) + ui.field({ name: 'message', id: 'bk-msg', label: 'Anything we should prepare?', type: 'textarea', full: true, required: false, ph: 'The watches you want to see, your wrist size' }) + '</div><button class="btn btn-primary" type="submit">Request appointment</button><div class="form-out"></div></form></div>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">In the cabinet now</h2><a class="link" href="#shop">All watches</a></div>' + ui.grid(ST.products.filter(function (p) { return p.tags.indexOf('bestseller') > -1; }).slice(0, 4), 4) + '</section></div>';
    return { title: 'Boutique', html: h };
  };

  V.contact = function () {
    var h = '<div class="wrap">' + head('Contact', 'Questions about a watch, an order or a repair. A watchmaker reads every message.') +
      '<div class="two-col"><form class="panel" data-form="contact" novalidate><h2 class="h-sm">Send a message</h2><div class="form-grid">' + ui.field({ name: 'name', id: 'ct-name', label: 'Name', auto: 'name' }) + ui.field({ name: 'email', id: 'ct-email', label: 'Email', type: 'email', auto: 'email', err: 'Enter a valid email address so we can reply.' }) + ui.field({ name: 'topic', id: 'ct-topic', label: 'Topic', type: 'select', options: ['A watch', 'An order', 'Service or repair', 'Returns', 'Something else'] }) + ui.field({ name: 'order', id: 'ct-order', label: 'Order number', required: false, ph: 'ST-XXXXXX' }) + ui.field({ name: 'message', id: 'ct-msg', label: 'Message', type: 'textarea', full: true, err: 'Write your message.' }) + '</div><button class="btn btn-primary" type="submit">Send message</button><div class="form-out"></div></form>' + details() + '</div>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">Quick answers</h2><a class="link" href="#faq">All questions</a></div><div style="max-width:820px">' + ST.faq[0].items.slice(0, 2).concat(ST.faq[1].items.slice(0, 1), ST.faq[2].items.slice(0, 1)).map(function (i) { return acc(i[0], i[1]); }).join('') + '</div></section></div>';
    return { title: 'Contact', html: h };
  };

  V.faq = function () {
    var h = '<div class="wrap">' + head('Questions', 'If yours is not here, <a class="link" href="#contact">ask us</a>.') + '<div class="field" style="max-width:520px;margin-bottom:28px"><label for="faq-q">Search the questions</label><input class="input" id="faq-q" type="search" placeholder="For example: returns"></div><div id="faq-list" style="max-width:820px">' +
      ST.faq.map(function (g) { return '<section class="faq-group" style="margin-bottom:36px"><h2 class="h-md" style="margin-bottom:12px">' + g.group + '</h2>' + g.items.map(function (i) { return acc(i[0], i[1]); }).join('') + '</section>'; }).join('') + '</div><p class="muted" id="faq-none" hidden>No question matches. Try another word or <a class="link" href="#contact">send us a message</a>.</p></div>';
    return { title: 'Questions', html: h, mount: function (root) {
      U.$('#faq-q', root).addEventListener('input', function (e) {
        var q = e.target.value.toLowerCase().trim(), any = false;
        U.$$('.faq-group', root).forEach(function (g) {
          var shown = 0;
          U.$$('.acc', g).forEach(function (d) { var hit = !q || d.textContent.toLowerCase().indexOf(q) > -1; d.hidden = !hit; if (hit) shown++; });
          g.hidden = !shown; if (shown) any = true;
        });
        U.$('#faq-none').hidden = any;
      });
    } };
  };

  V.shipping = function () {
    var h = '<div class="wrap">' + head('Shipping and returns', 'Every parcel is insured for its full value and handed over against a signature.') +
      '<section><h2 class="h-lg" style="margin-bottom:20px">Delivery</h2><div class="table-wrap" style="max-width:820px"><table><thead><tr><th scope="col">Method</th><th scope="col">Time</th><th scope="col">Price</th></tr></thead><tbody>' + C.shipping.map(function (m) { return '<tr><td>' + m.name + '</td><td class="muted">' + (m.id === 'pickup' ? 'Ready the next working day' : (m.days[0] === m.days[1] ? 'Next working day' : m.days.join(' to ') + ' working days')) + '</td><td class="num">' + (m.price ? U.money(m.price) + (m.freeOver ? ', free over ' + U.money(C.freeShippingOver) : '') : 'Free') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="prose" style="margin-top:24px"><p>Orders placed before 14:00 on a working day leave the same day. Engraved watches take two working days longer. You get a tracking link by email when the parcel is collected.</p></div></section>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">Returning a watch</h2></div><ol class="steps-list">' + [['Tell us', 'Write to ' + C.contact.email + ' within ' + C.returnsDays + ' days of delivery with your order number.'], ['Pack it', 'Put the watch back in its box with the films, tags and papers. It must be unworn.'], ['Send it', 'Use the prepaid, insured label we email you, or bring it to the boutique.'], ['Refund', 'We inspect it on arrival and refund the original payment method within five working days.']].map(function (s) { return '<li><h3>' + s[0] + '</h3><p>' + s[1] + '</p></li>'; }).join('') + '</ol>' +
      '<div class="prose" style="margin-top:28px"><p>Engraved watches and straps that have been worn cannot be returned unless they are faulty. Want a different dial or strap instead? We exchange at no charge. <a class="link" href="#contact">Start a return or exchange</a></p></div></section></div>';
    return { title: 'Shipping and returns', html: h };
  };

  V.warranty = function () {
    var h = '<div class="wrap">' + head(C.warrantyYears + '-year warranty', 'Every watch we sell is covered against manufacturing faults for ' + C.warrantyYears + ' years from the day you receive it.') +
      '<div class="grid-2"><div class="stack"><h2 class="h-md">Covered</h2><div class="prose"><ul><li>The movement: timekeeping outside the stated range, a failed winding or date mechanism.</li><li>The case, crown and case back, including water resistance to the rating on the dial.</li><li>The dial and hands: lifting markers, flaking lume, misaligned hands.</li><li>Parts, labour and insured return shipping for any covered repair.</li></ul></div></div>' +
      '<div class="stack"><h2 class="h-md">Not covered</h2><div class="prose"><ul><li>Straps, bracelets, crystals and batteries, which wear with use.</li><li>Scratches, dents and damage from drops or impacts.</li><li>Water damage when the crown was open or the watch was used beyond its rating.</li><li>Watches opened or repaired outside our workshop.</li></ul></div></div></div>' +
      '<section class="section"><div class="section-head"><h2 class="h-lg">Making a claim</h2></div><div class="prose"><p>Write to <a class="link" href="mailto:' + C.contact.email + '">' + C.contact.email + '</a> with your order number and a short description, or bring the watch to the boutique. We send an insured label, assess the watch within three working days and return it repaired, usually within two weeks.</p><p>The warranty follows the watch. If you sell it or give it away, the new owner is covered for the remaining time. Your statutory rights are not affected.</p></div><div class="row" style="margin-top:28px"><a class="btn btn-primary" href="#contact">Start a claim</a><a class="btn btn-ghost" href="#service">Service and repairs</a></div></section></div>';
    return { title: 'Warranty', html: h };
  };

  function legal(key) { return function () { var d = ST.legal[key]; return { title: d.title, html: '<div class="wrap">' + head(d.title) + '<div class="prose">' + d.html + '</div></div>' }; }; }
  V.privacy = legal('privacy');
  V.terms = legal('terms');

  V.notfound = function () {
    return { title: 'Page not found', html: '<div class="wrap">' + head('This page has stopped', 'The link is broken or the page has moved. The watches are still running.') + '<div class="row" style="margin-bottom:48px"><a class="btn btn-primary" href="#shop">Shop all watches</a><a class="btn btn-ghost" href="#home">Go to the home page</a></div>' + ui.grid(ST.products.filter(function (p) { return p.tags.indexOf('bestseller') > -1; }).slice(0, 4), 4) + '</div>' };
  };
})();
