/* Star Time — store settings: prices rules, delivery, payments, contact, straps, collections.
   The watches themselves are in js/catalog.js (edit them on the #admin page). */
(function () {
  'use strict';
  var ST = (window.ST = window.ST || {});

  ST.config = {
    name: 'Star Time',
    demo: true,                 // true shows the "sample catalogue" notes. Set to false at launch.
    currency: 'UZS',
    moneySuffix: ' so\u2019m',   // prices print as "18 900 000 so'm". Remove this line to use the browser's currency format.
    locale: 'en-GB',
    /* Languages. English is the source text. Russian and Uzbek live in js/lang-ru.js and js/lang-uz.js,
       and the owner can change any of them from the admin (Texts tab). */
    languages: [['uz', 'O\u02BBzbekcha', 'UZ'], ['ru', '\u0420\u0443\u0441\u0441\u043A\u0438\u0439', 'RU'], ['en', 'English', 'EN']],
    defaultLang: 'ru',          // the language every new visitor sees first
    followBrowserLanguage: false,   // true: a new visitor whose browser is in Uzbek or English starts in that language instead
    money: { en: ' so\u2019m', ru: ' \u0441\u0443\u043C', uz: ' so\u02BBm' },
    locales: { en: 'en-GB', ru: 'ru-RU', uz: 'uz-Latn-UZ' },
    freeShippingOver: 3000000,
    engravingPrice: 500000,
    warrantyYears: 5,
    returnsDays: 30,
    shipping: [
      { id: 'tashkent', name: 'Courier in Tashkent', days: [1, 1], price: 40000, freeOver: true },
      { id: 'regions', name: 'Delivery to the regions', days: [2, 4], price: 70000, freeOver: true },
      { id: 'pickup', name: 'Collect from the boutique', days: [1, 1], price: 0 }
    ],
    regions: ['Tashkent city', 'Tashkent region', 'Andijan', 'Bukhara', 'Fergana', 'Jizzakh', 'Karakalpakstan', 'Kashkadarya', 'Khorezm', 'Namangan', 'Navoi', 'Samarkand', 'Sirdarya', 'Surkhandarya'],
    promoCodes: {
      FIRSTLIGHT: { type: 'percent', value: 10, label: '10% off' }
    },
    /* Payment methods shown at checkout. Payme and Click open their own secure payment page. */
    payments: [
      { id: 'payme', name: 'Payme', note: 'Pay with any Uzcard, Humo, Visa or Mastercard on Payme\u2019s secure page.' },
      { id: 'click', name: 'Click', note: 'Pay in the Click app or on Click\u2019s secure page.' },
      { id: 'cod', name: 'Pay on delivery', note: 'Cash or card to the courier, or at the boutique when you collect.' }
    ],
    /* Merchant IDs from your Payme Business and Click merchant cabinets. These IDs are public.
       Secret keys never go in this file: they belong in server/config.json. */
    payme: { merchantId: '' },
    click: { serviceId: '', merchantId: '' },
    siteUrl: '',                // your address, e.g. https://startime.uz. Customers return here after paying.
    servicePrices: { battery: 150000, full: 3200000, complication: 4000000, chrono: 5500000, crystal: 900000 },
    contact: {
      email: 'hello@startime.example',
      phone: '+998 71 200 00 00',
      address: ['Star Time Boutique', 'Your street and building', 'Tashkent, Uzbekistan'],
      hours: [['Monday to Saturday', '10:00 – 20:00'], ['Sunday', '11:00 – 18:00']]
    },
    social: { instagram: '', telegram: '', youtube: '' },   // add full URLs to show the links
    /* The site looks for the Star Time server at this path. If it is there, the catalogue, orders,
       forms and payments go through it. If not, the site runs on its own files (static mode). */
    api: 'api',
    adminPin: '2026',           // static mode only: hides the admin page. The server uses a real password.
    /* Static mode only: where forms are sent. Empty means demo mode (nothing leaves the browser). */
    endpoints: { newsletter: '', contact: '', booking: '', service: '', order: '' }
  };

  ST.straps = [
    { id: 'leather-espresso', type: 'leather', name: 'Espresso calf leather', color: '#3A2A22', price: 0 },
    { id: 'leather-black', type: 'leather', name: 'Black calf leather', color: '#1C1D21', price: 0 },
    { id: 'leather-navy', type: 'leather', name: 'Navy calf leather', color: '#1D2B55', price: 0 },
    { id: 'leather-tan', type: 'leather', name: 'Tan calf leather', color: '#B07A45', price: 0 },
    { id: 'leather-stone', type: 'leather', name: 'Stone grey leather', color: '#9A9690', price: 0 },
    { id: 'leather-blush', type: 'leather', name: 'Blush leather', color: '#D9B3A6', price: 0 },
    { id: 'bracelet-steel', type: 'bracelet', name: 'Steel bracelet', color: '#C4C9D1', price: 2300000 },
    { id: 'bracelet-black', type: 'bracelet', name: 'Black steel bracelet', color: '#3A3D45', price: 2800000 },
    { id: 'mesh-steel', type: 'mesh', name: 'Steel mesh', color: '#C9CDD4', price: 1200000 },
    { id: 'mesh-gilt', type: 'mesh', name: 'Gold-tone mesh', color: '#D8B283', price: 1500000 },
    { id: 'rubber-black', type: 'rubber', name: 'Black rubber', color: '#1E1F23', price: 0 },
    { id: 'rubber-navy', type: 'rubber', name: 'Navy rubber', color: '#1B2A57', price: 0 },
    { id: 'rubber-seafoam', type: 'rubber', name: 'Seafoam rubber', color: '#8FC9B4', price: 0 },
    { id: 'fabric-grey', type: 'fabric', name: 'Grey woven fabric', color: '#70757F', stripe: '#D9DCE2', price: 0 },
    { id: 'fabric-navy', type: 'fabric', name: 'Navy woven fabric', color: '#1C2950', stripe: '#E4572E', price: 0 }
  ];
  ST.strapById = function (id) { return ST.straps.filter(function (s) { return s.id === id; })[0] || ST.straps[0]; };

  ST.collections = [
    { id: 'meridian', name: 'Meridian', line: 'The everyday automatic', text: 'A 39 mm steel watch with a date, 100 m of water resistance and nothing it does not need. The one to wear every day.', tint: '#2743C9' },
    { id: 'perseid', name: 'Perseid', line: 'Dive watch, 300 m', text: 'A unidirectional bezel, a screw-down crown and enough lume to read at depth or in a cinema.', tint: '#0F5C74' },
    { id: 'transit', name: 'Transit', line: 'Two time zones', text: 'A fourth hand circles the dial once a day and points at the hour back home on the 24-hour bezel.', tint: '#E4572E' },
    { id: 'vesper', name: 'Vesper', line: 'Automatic chronograph', text: 'A column-wheel chronograph with three registers. Start, stop and reset with a crisp click.', tint: '#3B3F4A' },
    { id: 'lyra', name: 'Lyra', line: 'Slim, 34 mm', text: 'Under seven millimetres thin, on leather or mesh. Small enough to slide under any cuff.', tint: '#C98F7C' },
    { id: 'almanac', name: 'Almanac', line: 'Moon phase', text: 'The disc at six o’clock follows the real moon and needs a one-day correction every 122 years.', tint: '#15235E' }
  ];

  var M = {
    S1: { name: 'Caliber S1', type: 'Automatic', beat: '28,800 beats per hour', reserve: '60 hours', jewels: 26, accuracy: '−4 to +6 seconds a day', text: 'Self-winding, with hacking seconds and a quick-set date. Each movement is regulated in five positions before it is cased.' },
    S2: { name: 'Caliber S2 GMT', type: 'Automatic', beat: '28,800 beats per hour', reserve: '60 hours', jewels: 28, accuracy: '−4 to +6 seconds a day', text: 'The S1 with an independently set 24-hour hand, so the local hour jumps without stopping the watch.' },
    S3: { name: 'Caliber S3 Chronograph', type: 'Automatic', beat: '28,800 beats per hour', reserve: '56 hours', jewels: 33, accuracy: '−4 to +6 seconds a day', text: 'A column-wheel chronograph with a vertical clutch, 30-minute and 12-hour counters.' },
    S4: { name: 'Caliber S4 Lune', type: 'Hand-wound', beat: '21,600 beats per hour', reserve: '72 hours', jewels: 21, accuracy: '−5 to +8 seconds a day', text: 'A slim hand-wound movement with a 135-tooth moon-phase wheel, accurate to one day in 122 years.' },
    Q1: { name: 'Caliber Q1', type: 'Quartz', beat: '32,768 Hz', reserve: 'Battery life about 5 years', jewels: 5, accuracy: '±10 seconds a month', text: 'A thermo-compensated quartz movement with an end-of-life indicator: the seconds hand jumps every four seconds when the battery runs low.' }
  };
  ST.movements = M;

  /* ---------- customisation: what the owner changes in the admin (Settings, Texts) ----------
     Saved changes are laid over the defaults above. Only the keys listed in CUSTOM_KEYS can be changed this way. */
  ST.CUSTOM_KEYS = ['defaultLang', 'demo', 'freeShippingOver', 'engravingPrice', 'warrantyYears', 'returnsDays', 'shipping', 'promoCodes', 'servicePrices', 'contact', 'social', 'payme', 'click', 'siteUrl'];
  var pristine = JSON.stringify({ config: ST.config, straps: ST.straps, collections: ST.collections });
  function merge(t, s) {
    Object.keys(s || {}).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      var v = s[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) merge(t[k], v); else t[k] = v;
    });
    return t;
  }
  ST.applyCustom = function (c) {
    c = c && typeof c === 'object' ? c : {};
    var b = JSON.parse(pristine), cfg = {};
    Object.keys(ST.config).forEach(function (k) { delete ST.config[k]; }); merge(ST.config, b.config);
    ST.straps.length = 0; b.straps.forEach(function (x) { ST.straps.push(x); });
    ST.collections.length = 0; b.collections.forEach(function (x) { ST.collections.push(x); });
    ST.CUSTOM_KEYS.forEach(function (k) { if (c.config && c.config[k] !== undefined) cfg[k] = c.config[k]; });
    if (cfg.promoCodes) { ST.config.promoCodes = {}; }
    merge(ST.config, cfg);
    (c.straps || []).forEach(function (o) { var x = ST.strapById(o.id); if (x && x.id === o.id) { if (o.name) x.name = String(o.name); if (typeof o.price === 'number' && o.price >= 0) x.price = o.price; } });
    (c.collections || []).forEach(function (o) { var x = ST.collectionById(o.id); if (x) ['name', 'line', 'text'].forEach(function (k) { if (o[k]) x[k] = String(o[k]); }); });
    var tx = c.texts && typeof c.texts === 'object' ? c.texts : {}, per = { en: {}, ru: {}, uz: {} };
    if (tx.en || tx.ru || tx.uz) ['en', 'ru', 'uz'].forEach(function (l) { if (tx[l] && typeof tx[l] === 'object') per[l] = tx[l]; }); else per.en = tx;   // older saves had English only
    ST.texts = per; c.texts = per;
    ST.logo = typeof c.logo === 'string' ? c.logo : '';
    ST.custom = c;
  };

  ST.productById = function (id) { return ST.products.filter(function (p) { return p.id === id; })[0]; };
  ST.collectionById = function (id) { return ST.collections.filter(function (c) { return c.id === id; })[0]; };
  ST.siblings = function (p) { return ST.products.filter(function (x) { return x.collection === p.collection; }); };
  ST.movementLabel = { automatic: 'Automatic', manual: 'Hand-wound', quartz: 'Quartz' };
  ST.strapTypeLabel = { leather: 'Leather', bracelet: 'Steel bracelet', mesh: 'Mesh', rubber: 'Rubber', fabric: 'Fabric' };

  /* start from the published customisations (js/custom.js), or this browser's unpublished admin edits */
  ST.fileCustom = window.ST_CUSTOM || {};
  var start = ST.fileCustom;
  try { var draft = JSON.parse(localStorage.getItem('st.custom')); if (draft && typeof draft === 'object') start = draft; } catch (e) { /* no storage here */ }
  ST.applyCustom(start);
})();
