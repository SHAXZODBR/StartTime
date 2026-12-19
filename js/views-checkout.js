/* Star Time — bag, checkout, order confirmation, account, order tracking. */
(function () {
  'use strict';
  var ST = window.ST, C = ST.config, U = ST.u, ui = ST.ui, S = ST.state, cart = ST.cart;
  var V = (ST.views = ST.views || {});

  ST.STATUS = { 'new': 'Received', paid: 'Paid', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
  function payName(id) { var m = C.payments.filter(function (x) { return x.id === id; })[0]; return m ? m.name : id; }
  ST.payName = payName;
  function digits(s) { return String(s || '').replace(/\D/g, ''); }

  function lineRow(p, strap, name, variant, strapName, engraving, qty, total) {
    return '<li class="line" style="grid-template-columns:60px minmax(0,1fr)">' + (p ? ui.tile(p, { strap: strap }) : '<span></span>') + '<div><div class="line-top"><span class="line-name">' + U.esc(name) + (qty > 1 ? ' × ' + qty : '') + '</span><span class="num">' + U.money(total) + '</span></div><p class="line-opts">' + U.esc(variant) + ', ' + U.esc(strapName.toLowerCase()) + (engraving ? '<br>Engraved: “' + U.esc(engraving.replace(/\n/g, ' / ')) + '”' : '') + '</p></div></li>';
  }
  function orderLines(o) { return '<ul>' + o.lines.map(function (l) { return lineRow(ST.productById(l.id), ST.strapById(l.strapId), l.name, l.variant, l.strap, l.engraving, l.qty, l.total); }).join('') + '</ul>'; }
  ST.orderLines = orderLines;

  function summary(shipId, withLines) {
    var t = cart.totals(shipId), h = '';
    if (withLines) h += '<ul>' + cart.lines().map(function (l) { return lineRow(l.product, l.strap, l.product.name, l.product.variant, l.strap.name, l.engraving, l.qty, l.total); }).join('') + '</ul>';
    h += '<div class="sum-row"><span>Subtotal</span><span>' + U.money(t.subtotal) + '</span></div>';
    if (t.discount) h += '<div class="sum-row"><span>Code ' + U.esc(S.promo) + ' (' + t.code.label + ') <button class="link small" data-action="promo-remove">Remove</button></span><span>− ' + U.money(t.discount) + '</span></div>';
    h += '<div class="sum-row"><span>' + (shipId ? t.method.name : 'Delivery') + '</span><span>' + (t.shipping ? U.money(t.shipping) : 'Free') + '</span></div>';
    if (S.gift) h += '<div class="sum-row"><span>Gift ribbon, no invoice in the parcel</span><span>Free</span></div>';
    h += '<div class="sum-row sum-total"><span>Total</span><span>' + U.money(t.total) + '</span></div><p class="tiny muted">Prices include VAT.</p>';
    return h;
  }
  function promoForm() {
    return S.promo && C.promoCodes[S.promo] ? '' : '<form class="promo" data-form="promo" novalidate><div class="field" style="flex:1"><label class="sr-only" for="promo-code">Discount code</label><input class="input" id="promo-code" name="code" placeholder="Discount code" autocomplete="off" autocapitalize="characters"><span class="err">That code is not valid.</span></div><button class="btn btn-sm btn-ghost" type="submit" style="min-height:42px">Apply</button></form>';
  }

  V.bag = function () {
    var lines = cart.lines(), t = cart.totals();
    var h = '<div class="wrap"><header class="page-head"><h1 class="h-xl">Your bag</h1></header>';
    if (!lines.length) h += '<div class="empty"><p class="lede">Your bag is empty. Watches you add will wait here, even if you close the page.</p><a class="btn btn-primary" href="#shop">Shop all watches</a></div>';
    else h += '<div class="two-col"><div><ul>' + lines.map(function (l) { return ui.lineHTML(l); }).join('') + '</ul><label class="check" style="margin-top:20px"><input type="checkbox" data-action="gift"' + (S.gift ? ' checked' : '') + '><span>This is a gift. Add a ribbon and leave the invoice out of the parcel.</span></label><p style="margin-top:24px"><a class="link" href="#shop">Continue shopping</a></p></div>' +
      '<aside class="panel panel-sticky" aria-label="Order summary">' + ui.shipBar(t) + summary(null) + promoForm() + '<a class="btn btn-primary btn-block" href="#checkout">Go to checkout</a><p class="tiny muted">' + C.returnsDays + '-day returns. ' + C.warrantyYears + '-year warranty.</p></aside></div>';
    return { title: 'Your bag', html: h + '</div>' };
  };

  V.checkout = function () {
    if (!cart.lines().length) return { title: 'Checkout', html: '<div class="wrap"><header class="page-head"><h1 class="h-xl">Checkout</h1></header><div class="empty"><p class="lede">There is nothing to check out yet.</p><a class="btn btn-primary" href="#shop">Shop all watches</a></div></div>' };
    var p = S.profile || {}, ship = C.shipping[0].id;
    var live = ST.server ? ST.server.payments : { payme: !!C.payme.merchantId, click: !!(C.click.serviceId && C.click.merchantId) };
    var h = '<div class="wrap"><header class="page-head">' + ui.crumbs([['Bag', '#bag'], ['Checkout']]) + '<h1 class="h-xl">Checkout</h1></header><div class="two-col">' +
      '<form id="checkout-form" data-form="checkout" novalidate>' +
      '<section class="step"><h2 class="step-title"><span>1</span>Contact</h2><div class="form-grid">' + ui.field({ name: 'first', id: 'co-first', label: 'First name', auto: 'given-name', value: (p.name || '').split(' ')[0] }) + ui.field({ name: 'last', id: 'co-last', label: 'Last name', auto: 'family-name', value: (p.name || '').split(' ').slice(1).join(' ') }) +
      ui.field({ name: 'phone', id: 'co-phone', label: 'Phone', type: 'tel', auto: 'tel', value: p.phone || '+998 ', ph: '+998 90 123 45 67', pattern: '[\\d+\\s\\(\\)\\-]{9,}', err: 'Enter a phone number the courier can call, with the code.' }) + ui.field({ name: 'email', id: 'co-email', label: 'Email', type: 'email', auto: 'email', value: p.email, required: false, err: 'Check the email address.' }) + '</div></section>' +
      '<section class="step"><h2 class="step-title"><span>2</span>Delivery</h2><div class="stack" style="--gap:8px" role="radiogroup" aria-label="Delivery method">' + C.shipping.map(function (m) {
        var free = !m.price || (m.freeOver && cart.totals(m.id).shipping === 0);
        return '<label class="radio-card"><input type="radio" name="shipping" value="' + m.id + '"' + (m.id === ship ? ' checked' : '') + '><span class="grow"><b style="font-weight:600">' + m.name + '</b><br><span class="small muted">' + (m.id === 'pickup' ? 'Ready from ' + U.day(U.addWorkDays(m.days[0])) : (m.days[0] === m.days[1] ? 'Arrives ' + U.day(U.addWorkDays(m.days[0])) : 'Arrives ' + U.day(U.addWorkDays(m.days[0])) + ' to ' + U.day(U.addWorkDays(m.days[1])))) + '</span></span><span class="num">' + (free ? 'Free' : U.money(m.price)) + '</span></label>';
      }).join('') + '</div>' +
      '<div class="form-grid">' + ui.field({ name: 'region', id: 'co-region', label: 'Region', type: 'select', options: C.regions, value: p.region || C.regions[0] }) + ui.field({ name: 'city', id: 'co-city', label: 'City or district', auto: 'address-level2', value: p.city }) +
      ui.field({ name: 'address', id: 'co-address1', label: 'Street, building, apartment', auto: 'street-address', full: true, value: p.address }) + ui.field({ name: 'landmark', id: 'co-landmark', label: 'Landmark', required: false, full: true, ph: 'For example: opposite the metro exit', value: p.landmark }) + '</div>' +
      ui.field({ name: 'note', id: 'co-note', label: 'Note for us', type: 'textarea', required: false, ph: 'Best time to call, bracelet sizing, anything else' }) + '</section>' +
      '<section class="step"><h2 class="step-title"><span>3</span>Payment</h2><div class="stack" style="--gap:8px" role="radiogroup" aria-label="Payment method">' + ST.payOptions().map(function (m, i) { return '<label class="radio-card"><input type="radio" name="payment" value="' + m.id + '"' + (i === 0 ? ' checked' : '') + '><span class="grow"><b style="font-weight:600">' + m.name + '</b><br><span class="small muted">' + m.note + '</span></span></label>'; }).join('') + '</div>' +
      '<p class="small muted">We never ask for card details on this page.</p>' +
      '<div class="field"><label class="check"><input type="checkbox" name="terms" id="co-terms" required><span>I agree to the <a class="link" href="#terms">terms of sale</a> and the <a class="link" href="#privacy">privacy policy</a>.</span></label><span class="err">Please agree to the terms to place the order.</span></div>' +
      '<label class="check"><input type="checkbox" name="save" checked><span>Save these details in this browser for next time.</span></label></section></form>' +
      '<aside class="panel panel-sticky" aria-label="Order summary"><h2 class="h-sm">Your order</h2><div id="co-summary" class="stack" style="--gap:10px">' + summary(ship, true) + '</div><div id="co-promo">' + promoForm() + '</div><button class="btn btn-primary btn-block" type="submit" form="checkout-form" id="co-place">Place order</button>' +
      (C.demo && !live.payme && !live.click ? '<p class="note">Demo checkout. Payme and Click are not connected yet, so no payment is taken. Add your merchant IDs to connect them.</p>' : '') + '<div class="form-out"></div></aside></div></div>';
    return { title: 'Checkout', html: h, mount: function (root) {
      var form = U.$('#checkout-form', root);
      function sync() {
        var id = form.elements.shipping.value, pickup = id === 'pickup';
        U.$('#co-summary').innerHTML = summary(id, true); U.$('#co-promo').innerHTML = promoForm();
        ['region', 'city', 'address', 'landmark'].forEach(function (n) { var el = form.elements[n]; el.closest('.field').hidden = pickup; el.required = !pickup && n !== 'landmark'; });
        if (id === 'tashkent') form.elements.region.value = C.regions[0];
        ST.watch.tick();
      }
      form.addEventListener('change', function (e) {
        if (e.target.name === 'shipping') sync();
        if (e.target.name === 'region') { var want = e.target.value === C.regions[0] ? 'tashkent' : 'regions', r = form.querySelector('input[name="shipping"][value="' + want + '"]'); if (r && form.elements.shipping.value !== 'pickup') { r.checked = true; sync(); } }
      });
      ST.checkoutSync = sync; ST.cleanups.push(function () { ST.checkoutSync = null; });
    } };
  };

  /* Payme and Click hosted payment pages. Amounts: Payme in tiyin, Click in so'm. */
  ST.payLink = function (o) {
    var back = (C.siteUrl || location.href.split('#')[0]) + '#order-confirmed';
    if (o.payment === 'payme' && C.payme.merchantId) return 'https://checkout.paycom.uz/' + btoa('m=' + C.payme.merchantId + ';ac.order_id=' + o.number + ';a=' + Math.round(o.total * 100) + ';c=' + back);
    if (o.payment === 'click' && C.click.serviceId && C.click.merchantId) return 'https://my.click.uz/services/pay?service_id=' + encodeURIComponent(C.click.serviceId) + '&merchant_id=' + encodeURIComponent(C.click.merchantId) + '&amount=' + o.total.toFixed(2) + '&transaction_param=' + encodeURIComponent(o.number) + '&return_url=' + encodeURIComponent(back);
    return '';
  };

  ST.placeOrder = function (form) {
    if (!ST.validate(form)) return;
    var d = ST.formData(form), t = cart.totals(d.shipping), btn = U.$('#co-place'), out = U.$('.panel .form-out');
    var order = { number: 'ST-' + (Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 4)).toUpperCase(), date: new Date().toISOString(), status: 'new', paid: false, email: d.email, phone: d.phone, name: (d.first + ' ' + d.last).trim(),
      address: d.shipping === 'pickup' ? null : [d.address, d.landmark, d.city, d.region].filter(Boolean), shipping: t.method.id, shippingName: t.method.name, payment: d.payment, note: d.note, gift: S.gift, promo: t.discount ? S.promo : '',
      lines: cart.lines().map(function (l) { return { id: l.product.id, name: l.product.name, variant: l.product.variant, strap: l.strap.name, strapId: l.strap.id, engraving: l.engraving, qty: l.qty, unit: l.unit, total: l.total }; }),
      subtotal: t.subtotal, discount: t.discount, shippingCost: t.shipping, total: t.total, currency: C.currency };
    btn.disabled = true; btn.textContent = 'Placing order…';
    ST.submit('order', order).then(function (res) {
      if (res.order) order = res.order;                       // the server recalculates prices and issues the number
      var link = res.redirectUrl || (order.payment !== 'cod' ? ST.payLink(order) : '');
      order.demo = !!res.demo && !link;
      if (d.save) { S.profile = Object.assign({}, S.profile, { name: order.name, email: d.email, phone: d.phone, address: d.address, landmark: d.landmark, city: d.city, region: d.region }); ST.save('profile'); }
      S.orders.unshift(order); ST.save('orders'); ST.store.set('lastOrder', order.number); cart.clear();
      if (link) { location.href = link; return; }
      location.hash = '#order-confirmed';
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = 'Place order';
      out.innerHTML = '<p class="form-msg" style="border-color:var(--warn)">' + (e && e.status === 409 ? U.esc(e.message) : 'The order did not go through. Check your connection and try again. Nothing has been charged.') + '</p>';
    });
  };

  function statusPill(o) { var s = o.status || 'new'; return '<span class="status ' + s + '">' + ST.STATUS[s] + '</span>' + (o.paid && s !== 'paid' ? ' <span class="status paid">Paid</span>' : ''); }
  ST.statusPill = statusPill;
  function orderCard(o, open) {
    return '<details class="acc"' + (open ? ' open' : '') + '><summary><span>' + o.number + ' <span class="muted small" style="font-weight:400">' + U.longDate(o.date) + '</span> ' + statusPill(o) + '</span><span class="row" style="--gap:14px"><span class="num">' + U.money(o.total) + '</span>' + U.icon('plus') + '</span></summary><div class="acc-body" style="max-width:none;color:var(--ink)">' + orderLines(o) +
      '<p class="small muted"><span>' + U.esc(o.shippingName) + '</span>' + (o.address ? '<br><span>' + U.esc(o.address.join(', ')) + '</span>' : '') + '<br><span>' + U.esc(payName(o.payment)) + '</span></p></div></details>';
  }
  function timeline(o) {
    var steps = o.shipping === 'pickup' ? ['Order placed', 'Regulated and checked', 'Ready to collect', 'Collected'] : ['Order placed', 'Regulated and checked', 'Handed to the courier', 'Delivered'];
    var at = { 'new': 0, paid: 0, packed: 1, shipped: 2, delivered: 3 }[o.status || 'new'];
    if (o.status === 'cancelled') return '<p class="note">This order was cancelled. If you paid online, the money returns to your card within a few working days.</p>';
    return '<ol class="timeline">' + steps.map(function (s, i) { return '<li class="' + (i <= at ? 'done' : '') + '">' + s + (i === 0 ? '<br><span class="small muted" style="font-weight:400">' + U.longDate(o.date) + '</span>' : '') + '</li>'; }).join('') + '</ol>';
  }

  V['order-confirmed'] = function () {
    var last = ST.store.get('lastOrder', ''), o = S.orders.filter(function (x) { return x.number === last; })[0] || S.orders[0];
    if (!o) return { title: 'Order', html: '<div class="wrap"><header class="page-head"><h1 class="h-xl">No recent order</h1></header><div class="empty"><p class="lede">We could not find an order placed from this browser.</p><a class="btn btn-primary" href="#track-order">Track an order</a></div></div>' };
    var online = o.payment !== 'cod';
    var h = '<div class="wrap"><header class="page-head"><h1 class="h-xl">Thank you, ' + U.esc(o.name.split(' ')[0]) + '</h1><p class="lede">Your order number is <b style="color:var(--ink)">' + o.number + '</b>. ' + (o.demo ? 'This was a demo order, so nothing was sent or charged.' : 'We will call ' + U.esc(o.phone) + ' to confirm the delivery time.') + '</p></header>' +
      '<div class="two-col"><div class="stack" style="--gap:28px"><div><h2 class="h-md" style="margin-bottom:18px">What happens next</h2><div id="confirm-status">' + timeline(o) + '</div>' + (online && !o.demo ? '<p class="note" id="pay-note">If you finished paying with ' + U.esc(payName(o.payment)) + ', the payment shows here within a minute.</p>' : '') + (o.payment === 'cod' ? '<p class="note">Pay ' + U.money(o.total) + ' by cash or card when the watch arrives.</p>' : '') + '</div><div class="row"><a class="btn btn-primary" href="#shop">Keep browsing</a><a class="btn btn-ghost" href="#track-order">Track this order</a></div></div>' +
      '<aside class="panel"><h2 class="h-sm">Order ' + o.number + '</h2>' + orderLines(o) +
      '<div class="sum-row"><span>Subtotal</span><span>' + U.money(o.subtotal) + '</span></div>' + (o.discount ? '<div class="sum-row"><span>Discount</span><span>− ' + U.money(o.discount) + '</span></div>' : '') + '<div class="sum-row"><span>' + U.esc(o.shippingName) + '</span><span>' + (o.shippingCost ? U.money(o.shippingCost) : 'Free') + '</span></div><div class="sum-row sum-total"><span>Total</span><span>' + U.money(o.total) + '</span></div><p class="small muted">' + U.esc(payName(o.payment)) + '.</p>' +
      (o.address ? '<p class="small muted">Delivering to ' + U.esc(o.name) + ', ' + U.esc(o.address.join(', ')) + '.</p>' : '<p class="small muted">Collect from ' + U.esc(C.contact.address.join(', ')) + '. Bring photo ID.</p>') + '</aside></div></div>';
    return { title: 'Order ' + o.number, html: h, mount: function () {
      if (!ST.server) return;                                  // ask the server whether the payment has arrived
      ST.api('/orders/track?number=' + encodeURIComponent(o.number) + '&phone=' + encodeURIComponent(digits(o.phone))).then(function (res) {
        if (!res.order) return;
        o.status = res.order.status; o.paid = res.order.paid; ST.save('orders');
        var box = U.$('#confirm-status'); if (box) box.innerHTML = timeline(o);
        var n = U.$('#pay-note'); if (n && o.paid) n.textContent = 'Payment received. Thank you.';
      }).catch(function () {});
    } };
  };

  V.account = function () {
    var p = S.profile, h = '<div class="wrap">';
    if (!p) {
      h += '<header class="page-head"><h1 class="h-xl">Your account</h1><p class="lede">Keep your details, orders and wish list in one place.</p></header><div class="two-col"><form class="panel" data-form="profile" novalidate><h2 class="h-sm">Create your account</h2>' + ui.field({ name: 'name', id: 'ac-name', label: 'Full name', auto: 'name' }) + ui.field({ name: 'phone', id: 'ac-phone', label: 'Phone', type: 'tel', auto: 'tel', value: '+998 ' }) + ui.field({ name: 'email', id: 'ac-email', label: 'Email', type: 'email', auto: 'email', required: false, err: 'Check the email address.' }) + '<button class="btn btn-primary" type="submit">Create account</button><p class="note">Your account is kept in this browser. There is no password and nothing is sent to a server.</p></form>' +
        '<div class="stack" style="--gap:14px"><h2 class="h-md">Already ordered?</h2><p class="muted">You do not need an account to follow an order.</p><a class="btn btn-ghost" href="#track-order" style="align-self:flex-start">Track an order</a></div></div>';
    } else {
      h += '<header class="page-head"><h1 class="h-xl">Hello, ' + U.esc(p.name.split(' ')[0]) + '</h1><p class="lede">' + U.esc(p.phone || p.email || '') + '</p></header><div class="two-col"><section><h2 class="h-md" style="margin-bottom:16px">Orders</h2>' + (S.orders.length ? S.orders.map(function (o, i) { return orderCard(o, i === 0); }).join('') : '<div class="empty" style="padding-block:24px"><p class="muted">No orders yet.</p><a class="btn btn-primary" href="#shop">Shop all watches</a></div>') + '</section>' +
        '<aside class="stack" style="--gap:20px"><form class="panel" data-form="profile" novalidate><h2 class="h-sm">Your details</h2>' + ui.field({ name: 'name', id: 'ac-name', label: 'Full name', auto: 'name', value: p.name }) + ui.field({ name: 'phone', id: 'ac-phone', label: 'Phone', type: 'tel', auto: 'tel', value: p.phone }) + ui.field({ name: 'email', id: 'ac-email', label: 'Email', type: 'email', auto: 'email', value: p.email, required: false }) + '<div class="row"><button class="btn btn-primary btn-sm" type="submit">Save details</button><button class="link small" type="button" data-action="sign-out">Sign out and clear this browser</button></div><div class="form-out"></div></form>' +
        '<div class="row"><a class="btn btn-ghost btn-sm" href="#wishlist">Wish list (' + S.wishlist.length + ')</a><a class="btn btn-ghost btn-sm" href="#service">Book a service</a></div></aside></div>';
    }
    return { title: 'Account', html: h + '</div>' };
  };

  V['track-order'] = function () {
    var o = S.orders[0];
    var h = '<div class="wrap"><header class="page-head"><h1 class="h-xl">Track an order</h1><p class="lede">Enter your order number and the phone number you gave at checkout.</p></header><div class="two-col"><form class="panel" data-form="track" novalidate>' + ui.field({ name: 'number', id: 'tr-number', label: 'Order number', ph: 'ST-XXXXXX', value: o ? o.number : '' }) + ui.field({ name: 'phone', id: 'tr-phone', label: 'Phone', type: 'tel', auto: 'tel', value: o ? o.phone : '+998 ', err: 'Enter the phone number used for the order.' }) + '<button class="btn btn-primary" type="submit">Find order</button></form><div id="track-out" aria-live="polite"></div></div></div>';
    return { title: 'Track an order', html: h };
  };
  ST.trackOrder = function (form) {
    if (!ST.validate(form)) return;
    var d = ST.formData(form), out = U.$('#track-out');
    function show(o) {
      out.innerHTML = o ? '<div class="stack" style="--gap:20px"><h2 class="h-md">Order ' + o.number + ' ' + statusPill(o) + '</h2>' + timeline(o) + orderCard(o, false) + '</div>' : '<div class="stack"><h2 class="h-md">We could not find that order</h2><p class="muted">Check the number and the phone. ' + (ST.server ? 'If it still does not appear, call ' + C.contact.phone + '.' : 'Without the server, only orders placed from this browser can be found.') + '</p></div>';
      ST.watch.tick();
    }
    var local = S.orders.filter(function (x) { return x.number.toLowerCase() === d.number.toLowerCase() && digits(x.phone).slice(-9) === digits(d.phone).slice(-9); })[0];
    if (!ST.server) return show(local);
    ST.api('/orders/track?number=' + encodeURIComponent(d.number) + '&phone=' + encodeURIComponent(digits(d.phone))).then(function (res) { show(res.order); }).catch(function () { show(local); });
  };
})();
