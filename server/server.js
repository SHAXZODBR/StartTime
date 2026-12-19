/* Star Time server. No dependencies: run it with  node server/server.js
   It serves the site and adds what a static site cannot do safely:
   - the catalogue, saved on the server and edited from the #admin page with a real password
   - orders from every customer, with prices recalculated here (never trusted from the browser)
   - Payme (Merchant API) and Click (Shop API) payment callbacks
   - contact, booking, service and newsletter forms, and Telegram alerts for the shop owner
   Settings: copy config.example.json to config.json and fill it in. */
'use strict';
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');

const ROOT = path.join(__dirname, '..'), DATA = process.env.DATA_DIR || path.join(__dirname, 'data');   // on hosting, point DATA_DIR at a persistent disk
let cfg = { port: 8080, adminPassword: '', siteUrl: '', payme: { merchantId: '', key: '', test: true }, click: { serviceId: '', merchantId: '', secretKey: '' }, telegram: { botToken: '', chatId: '' } };
try { const f = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')); cfg = Object.assign(cfg, f, { payme: Object.assign(cfg.payme, f.payme), click: Object.assign(cfg.click, f.click), telegram: Object.assign(cfg.telegram, f.telegram) }); } catch (e) { /* no config yet */ }
/* On hosting platforms, settings come from environment variables instead of config.json. */
const E = process.env;
if (E.PORT) cfg.port = +E.PORT;
if (E.ADMIN_PASSWORD) cfg.adminPassword = E.ADMIN_PASSWORD;
if (E.SITE_URL) cfg.siteUrl = E.SITE_URL;
if (E.PAYME_MERCHANT_ID) cfg.payme.merchantId = E.PAYME_MERCHANT_ID;
if (E.PAYME_KEY) cfg.payme.key = E.PAYME_KEY;
if (E.PAYME_TEST) cfg.payme.test = E.PAYME_TEST !== 'false';
if (E.CLICK_SERVICE_ID) cfg.click.serviceId = E.CLICK_SERVICE_ID;
if (E.CLICK_MERCHANT_ID) cfg.click.merchantId = E.CLICK_MERCHANT_ID;
if (E.CLICK_SECRET_KEY) cfg.click.secretKey = E.CLICK_SECRET_KEY;
if (E.TELEGRAM_BOT_TOKEN) cfg.telegram.botToken = E.TELEGRAM_BOT_TOKEN;
if (E.TELEGRAM_CHAT_ID) cfg.telegram.chatId = E.TELEGRAM_CHAT_ID;
if (!cfg.adminPassword) { cfg.adminPassword = crypto.randomBytes(6).toString('hex'); console.log('No admin password set. Temporary password for this run: ' + cfg.adminPassword); }

/* ---- shop settings come from the same file the site uses ---- */
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'), sandbox);
const SITE = sandbox.window.ST, SHOP = SITE.config, STRAPS = SITE.straps;   // applyCustom() changes these in place
const strapById = id => STRAPS.find(s => s.id === id);

/* ---- tiny JSON file store ---- */
fs.mkdirSync(DATA, { recursive: true });
const file = n => path.join(DATA, n + '.json');
function read(n, def) { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch (e) { return def; } }
function write(n, v) { const tmp = file(n) + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v, null, 1)); fs.renameSync(tmp, file(n)); }
function seedCatalog() { const src = fs.readFileSync(path.join(ROOT, 'js', 'catalog.js'), 'utf8'); return JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1)); }
let catalog = read('catalog', null); if (!catalog) { catalog = seedCatalog(); write('catalog', catalog); }
let orders = read('orders', []), messages = read('messages', []), payme = read('payme', []), click = read('click', []);
/* ---- what the owner changed in the admin: settings, texts, logo ---- */
const UPLOADS = path.join(DATA, 'uploads'); fs.mkdirSync(UPLOADS, { recursive: true });
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
function cleanSite(b) {
  b = b && typeof b === 'object' ? b : {};
  const out = { config: {}, straps: [], collections: [], texts: {}, logo: '' }, c = b.config && typeof b.config === 'object' ? b.config : {};
  SITE.CUSTOM_KEYS.forEach(k => { if (c[k] !== undefined && JSON.stringify(c[k]).length < 20000) out.config[k] = JSON.parse(JSON.stringify(c[k])); });
  if (Array.isArray(out.config.shipping)) out.config.shipping = out.config.shipping.filter(m => m && typeof m.id === 'string' && typeof m.price === 'number' && m.price >= 0 && Array.isArray(m.days));
  if (out.config.shipping && !out.config.shipping.length) delete out.config.shipping;
  ['freeShippingOver', 'engravingPrice', 'warrantyYears', 'returnsDays'].forEach(k => { if (k in out.config && !(typeof out.config[k] === 'number' && out.config[k] >= 0)) delete out.config[k]; });
  if (out.config.promoCodes) Object.keys(out.config.promoCodes).forEach(k => { const p = out.config.promoCodes[k]; if (!/^[A-Z0-9]{1,24}$/.test(k) || !p || !(p.value > 0) || !['percent', 'fixed'].includes(p.type) || (p.type === 'percent' && p.value > 90)) delete out.config.promoCodes[k]; });
  (Array.isArray(b.straps) ? b.straps : []).slice(0, 60).forEach(x => { if (x && typeof x.id === 'string') out.straps.push({ id: str(x.id, 60), name: str(x.name, 80), price: Math.max(0, Math.round(+x.price || 0)) }); });
  (Array.isArray(b.collections) ? b.collections : []).slice(0, 30).forEach(x => { if (x && typeof x.id === 'string') out.collections.push({ id: str(x.id, 60), name: str(x.name, 60), line: str(x.line, 120), text: str(x.text, 600) }); });
  const tx = b.texts && typeof b.texts === 'object' ? b.texts : {}, langs = ['en', 'ru', 'uz'];
  const fill = (dst, src) => Object.keys(src).slice(0, 3000).forEach(k => { if (k !== '__proto__' && typeof src[k] === 'string') dst[str(k, 3000)] = str(src[k], 3000); });
  out.texts = { en: {}, ru: {}, uz: {} };
  if (langs.some(l => tx[l] && typeof tx[l] === 'object')) langs.forEach(l => { if (tx[l] && typeof tx[l] === 'object') fill(out.texts[l], tx[l]); }); else fill(out.texts.en, tx);   // older saves were English only
  if (typeof b.logo === 'string' && b.logo.length < 400000 && /^(data:image\/(png|jpeg|webp);base64,|uploads\/|https:\/\/|assets\/)/.test(b.logo)) out.logo = b.logo;
  return out;
}
let site = read('site', {}); SITE.applyCustom(site);
function saveUpload(data) {
  const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(data || '')); if (!m) throw fail(400, 'Send a PNG, JPEG or WebP image.');
  const buf = Buffer.from(m[2], 'base64'); if (buf.length > 1400000) throw fail(400, 'That image is too large.');
  const name = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12) + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
  fs.writeFileSync(path.join(UPLOADS, name), buf); return 'uploads/' + name;
}
const productById = id => catalog.find(p => p.id === id);
const orderByNumber = n => orders.find(o => o.number === n);
const digits = s => String(s || '').replace(/\D/g, '');
const money = n => Math.round(n).toLocaleString('en-US').replace(/,/g, ' ') + ' so\'m';

/* ---- Telegram alert to the owner (optional) ---- */
function notify(text) {
  const t = cfg.telegram; if (!t.botToken || !t.chatId) return;
  const body = JSON.stringify({ chat_id: t.chatId, text });
  const req = https.request({ hostname: 'api.telegram.org', path: '/bot' + t.botToken + '/sendMessage', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } });
  req.on('error', () => {}); req.end(body);
}

/* ---- orders ---- */
function fail(status, error) { const e = new Error(error); e.status = status; return e; }
function buildOrder(b) {
  if (!b || !Array.isArray(b.lines) || !b.lines.length) throw fail(400, 'The bag is empty.');
  const name = String(b.name || '').trim().slice(0, 120), phone = String(b.phone || '').trim().slice(0, 40);
  if (!name || digits(phone).length < 9) throw fail(400, 'Name and phone are required.');
  const method = SHOP.shipping.find(m => m.id === b.shipping); if (!method) throw fail(400, 'Unknown delivery method.');
  if (!SHOP.payments.some(m => m.id === b.payment)) throw fail(400, 'Unknown payment method.');
  if ((b.payment === 'payme' && !(cfg.payme.merchantId && cfg.payme.key)) || (b.payment === 'click' && !(cfg.click.serviceId && cfg.click.merchantId && cfg.click.secretKey))) throw fail(400, 'This way to pay is not available yet.');
  const address = method.id === 'pickup' ? null : (Array.isArray(b.address) ? b.address.map(x => String(x).slice(0, 200)).filter(Boolean) : []);
  if (address && address.length < 2) throw fail(400, 'A delivery address is required.');
  const need = {}, lines = b.lines.map(l => {
    const p = productById(l.id), strap = strapById(l.strapId), qty = Math.max(1, Math.min(20, Math.round(+l.qty || 1)));
    if (!p) throw fail(409, 'A watch in your bag is no longer sold. Please review your bag.');
    if (!strap || p.straps.indexOf(strap.id) < 0) throw fail(400, 'That strap is not offered for ' + p.name + '.');
    need[p.id] = (need[p.id] || 0) + qty;
    if (need[p.id] > p.stock) throw fail(409, 'Only ' + p.stock + ' of ' + p.name + ', ' + p.variant + ' left in stock. Please change the quantity.');
    const engraving = String(l.engraving || '').slice(0, 40), unit = p.price + strap.price - ((strapById(p.strap) || {}).price || 0) + (engraving ? SHOP.engravingPrice : 0);
    return { id: p.id, name: p.name, variant: p.variant, strap: strap.name, strapId: strap.id, engraving, qty, unit, total: unit * qty };
  });
  const subtotal = lines.reduce((n, l) => n + l.total, 0), code = SHOP.promoCodes[String(b.promo || '').toUpperCase()];
  const discount = code ? (code.type === 'percent' ? Math.round(subtotal * code.value) / 100 : Math.min(subtotal, code.value)) : 0;
  const shippingCost = method.freeOver && subtotal - discount >= SHOP.freeShippingOver ? 0 : method.price;
  let number; do { number = 'ST-' + crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase(); } while (orderByNumber(number));
  Object.keys(need).forEach(id => { productById(id).stock -= need[id]; });
  return { number, date: new Date().toISOString(), status: 'new', paid: false, name, phone, email: String(b.email || '').slice(0, 120), address, shipping: method.id, shippingName: method.name, payment: b.payment, note: String(b.note || '').slice(0, 500), gift: !!b.gift, promo: code ? String(b.promo).toUpperCase() : '', lines, subtotal, discount, shippingCost, total: subtotal - discount + shippingCost, currency: SHOP.currency };
}
function restock(o) { if (o.restocked) return; o.lines.forEach(l => { const p = productById(l.id); if (p) p.stock += l.qty; }); o.restocked = true; write('catalog', catalog); }
function setStatus(o, status) {
  if (status === 'cancelled' && o.status !== 'cancelled') restock(o);
  o.status = status; if (status === 'paid' || status === 'delivered') o.paid = true; write('orders', orders);
}
function payLink(o) {
  const back = (cfg.siteUrl || SHOP.siteUrl || '') + '#order-confirmed';
  if (o.payment === 'payme' && cfg.payme.merchantId) return (cfg.payme.test ? 'https://test.paycom.uz/' : 'https://checkout.paycom.uz/') + Buffer.from('m=' + cfg.payme.merchantId + ';ac.order_id=' + o.number + ';a=' + Math.round(o.total * 100) + (back.length > 16 ? ';c=' + back : '')).toString('base64');
  if (o.payment === 'click' && cfg.click.serviceId && cfg.click.merchantId) return 'https://my.click.uz/services/pay?service_id=' + encodeURIComponent(cfg.click.serviceId) + '&merchant_id=' + encodeURIComponent(cfg.click.merchantId) + '&amount=' + o.total.toFixed(2) + '&transaction_param=' + encodeURIComponent(o.number) + (back.length > 16 ? '&return_url=' + encodeURIComponent(back) : '');
  return '';
}
const publicOrder = o => ({ number: o.number, date: o.date, status: o.status, paid: o.paid, name: o.name, phone: o.phone, address: o.address, shipping: o.shipping, shippingName: o.shippingName, payment: o.payment, lines: o.lines, subtotal: o.subtotal, discount: o.discount, shippingCost: o.shippingCost, total: o.total });

/* ---- Payme Merchant API (JSON-RPC 2.0). Amounts are in tiyin. ---- */
const PAYME_TIMEOUT = 12 * 60 * 60 * 1000;
function paymeError(code, en, data) { const e = new Error(en); e.payme = { code, message: { ru: en, uz: en, en }, data }; return e; }
function paymeOrder(params) {
  const o = orderByNumber(params.account && params.account.order_id);
  if (!o) throw paymeError(-31050, 'Order not found', 'order_id');
  if (o.status !== 'new' || o.paid) throw paymeError(-31051, 'Order is already paid or cancelled', 'order_id');
  if (params.amount !== Math.round(o.total * 100)) throw paymeError(-31001, 'Wrong amount');
  return o;
}
const paymeMethods = {
  CheckPerformTransaction(p) { paymeOrder(p); return { allow: true }; },
  CreateTransaction(p) {
    let t = payme.find(x => x.id === p.id);
    if (t) {
      if (t.state !== 1) throw paymeError(-31008, 'Transaction cannot be continued');
      if (Date.now() - t.create_time > PAYME_TIMEOUT) { t.state = -1; t.reason = 4; t.cancel_time = Date.now(); write('payme', payme); throw paymeError(-31008, 'Transaction timed out'); }
    } else {
      const o = paymeOrder(p);
      if (payme.some(x => x.order === o.number && x.state === 1)) throw paymeError(-31099, 'Another payment for this order is in progress', 'order_id');
      t = { id: p.id, time: p.time, amount: p.amount, order: o.number, create_time: Date.now(), perform_time: 0, cancel_time: 0, state: 1, reason: null, n: payme.length + 1 };
      payme.push(t); write('payme', payme);
    }
    return { create_time: t.create_time, transaction: String(t.n), state: t.state };
  },
  PerformTransaction(p) {
    const t = payme.find(x => x.id === p.id); if (!t) throw paymeError(-31003, 'Transaction not found');
    if (t.state === 1) {
      if (Date.now() - t.create_time > PAYME_TIMEOUT) { t.state = -1; t.reason = 4; t.cancel_time = Date.now(); write('payme', payme); throw paymeError(-31008, 'Transaction timed out'); }
      const o = orderByNumber(t.order); t.state = 2; t.perform_time = Date.now(); write('payme', payme);
      if (o) { o.paid = true; o.paidWith = 'payme'; setStatus(o, 'paid'); notify('Paid with Payme: ' + o.number + ', ' + money(o.total)); }
    } else if (t.state !== 2) throw paymeError(-31008, 'Transaction cannot be performed');
    return { transaction: String(t.n), perform_time: t.perform_time, state: t.state };
  },
  CancelTransaction(p) {
    const t = payme.find(x => x.id === p.id); if (!t) throw paymeError(-31003, 'Transaction not found');
    const o = orderByNumber(t.order);
    if (t.state === 1) { t.state = -1; t.reason = p.reason; t.cancel_time = Date.now(); }
    else if (t.state === 2) {
      if (o && (o.status === 'shipped' || o.status === 'delivered')) throw paymeError(-31007, 'Order is already on its way and cannot be cancelled');
      t.state = -2; t.reason = p.reason; t.cancel_time = Date.now();
      if (o) { o.paid = false; setStatus(o, 'cancelled'); notify('Payme payment cancelled: ' + o.number); }
    }
    write('payme', payme);
    return { transaction: String(t.n), cancel_time: t.cancel_time, state: t.state };
  },
  CheckTransaction(p) {
    const t = payme.find(x => x.id === p.id); if (!t) throw paymeError(-31003, 'Transaction not found');
    return { create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: String(t.n), state: t.state, reason: t.reason };
  },
  GetStatement(p) {
    return { transactions: payme.filter(t => t.time >= p.from && t.time <= p.to).map(t => ({ id: t.id, time: t.time, amount: t.amount, account: { order_id: t.order }, create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: String(t.n), state: t.state, reason: t.reason })) };
  }
};
function handlePayme(req, body) {
  const id = body && body.id !== undefined ? body.id : null;
  try {
    const want = 'Basic ' + Buffer.from('Paycom:' + cfg.payme.key).toString('base64'), got = req.headers.authorization || '';
    if (!cfg.payme.key || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) throw paymeError(-32504, 'Insufficient privileges');
    const fn = paymeMethods[body && body.method]; if (!fn) throw paymeError(-32601, 'Method not found');
    return { jsonrpc: '2.0', id, result: fn(body.params || {}) };
  } catch (e) {
    return { jsonrpc: '2.0', id, error: e.payme || { code: -32400, message: { ru: 'Error', uz: 'Error', en: 'Internal error' } } };
  }
}

/* ---- Click Shop API: prepare (action 0), then complete (action 1). Amounts are in so'm. ---- */
function handleClick(b, complete) {
  const base = { click_trans_id: b.click_trans_id, merchant_trans_id: b.merchant_trans_id };
  const md5 = s => crypto.createHash('md5').update(s).digest('hex');
  const sign = md5(String(b.click_trans_id) + b.service_id + cfg.click.secretKey + b.merchant_trans_id + (complete ? b.merchant_prepare_id : '') + b.amount + b.action + b.sign_time);
  if (!cfg.click.secretKey || sign !== b.sign_string || String(b.action) !== (complete ? '1' : '0')) return Object.assign(base, { error: -1, error_note: 'SIGN CHECK FAILED!' });
  const o = orderByNumber(b.merchant_trans_id);
  if (!o) return Object.assign(base, { error: -5, error_note: 'Order not found' });
  if (Math.abs(parseFloat(b.amount) - o.total) > 0.01) return Object.assign(base, { error: -2, error_note: 'Incorrect parameter amount' });
  if (o.paid) return Object.assign(base, { error: -4, error_note: 'Already paid' });
  if (o.status === 'cancelled') return Object.assign(base, { error: -9, error_note: 'Transaction cancelled' });
  if (!complete) {
    const t = { prepare_id: click.length + 1, click_trans_id: b.click_trans_id, order: o.number, amount: o.total, state: 'prepared', time: Date.now() };
    click.push(t); write('click', click);
    return Object.assign(base, { merchant_prepare_id: t.prepare_id, error: 0, error_note: 'Success' });
  }
  const t = click.find(x => String(x.prepare_id) === String(b.merchant_prepare_id) && x.order === o.number);
  if (!t) return Object.assign(base, { error: -6, error_note: 'Transaction does not exist' });
  if (t.state === 'cancelled') return Object.assign(base, { error: -9, error_note: 'Transaction cancelled' });
  if (+b.error < 0) { t.state = 'cancelled'; write('click', click); return Object.assign(base, { error: -9, error_note: 'Transaction cancelled' }); }
  t.state = 'completed'; write('click', click);
  o.paid = true; o.paidWith = 'click'; setStatus(o, 'paid'); notify('Paid with Click: ' + o.number + ', ' + money(o.total));
  return Object.assign(base, { merchant_confirm_id: t.prepare_id, error: 0, error_note: 'Success' });
}

/* ---- admin sessions ---- */
const tokens = new Map(), tries = new Map();
function isAdmin(req) { const t = (req.headers.authorization || '').replace(/^Bearer /, ''), exp = tokens.get(t); if (!exp || exp < Date.now()) { tokens.delete(t); return false; } return true; }
function login(req, body) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim(), rec = tries.get(ip) || { n: 0, at: Date.now() };
  if (Date.now() - rec.at > 10 * 60 * 1000) { rec.n = 0; rec.at = Date.now(); }
  if (rec.n >= 8) throw fail(429, 'Too many tries. Wait ten minutes.');
  const a = Buffer.from(crypto.createHash('sha256').update(String(body.password || '')).digest()), b = Buffer.from(crypto.createHash('sha256').update(cfg.adminPassword).digest());
  if (!crypto.timingSafeEqual(a, b)) { rec.n++; tries.set(ip, rec); throw fail(401, 'Wrong password.'); }
  const token = crypto.randomBytes(24).toString('hex'); tokens.set(token, Date.now() + 12 * 60 * 60 * 1000); return { token };
}
function validProduct(p) { return p && (p.photos === undefined || (Array.isArray(p.photos) && p.photos.length <= 12 && p.photos.every(x => typeof x === 'string' && x.length < 400000))) && typeof p.id === 'string' && /^[a-z0-9-]{1,80}$/.test(p.id) && typeof p.name === 'string' && p.name && typeof p.price === 'number' && p.price > 0 && typeof p.stock === 'number' && p.stock >= 0 && p.look && typeof p.look.dial === 'string' && Array.isArray(p.straps) && Array.isArray(p.tags); }

/* ---- visit statistics: counts only. No cookies, and nothing is kept that says who a visitor is. ----
   A visitor is counted once a day by a short fingerprint of address + browser, mixed with a random value
   that is thrown away at midnight. The address itself is never stored and one day cannot be linked to the next. */
let stats = read('stats', { days: {}, today: null }), statsDirty = false;
const shopDay = t => new Date((t ? +new Date(t) : Date.now()) + 5 * 3600 * 1000).toISOString().slice(0, 10);   // the shop's calendar day (UTC+5)
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|curl|wget|python|scrapy|facebookexternalhit|whatsapp|^$/i;
const PAGE = /^(home|shop|bag|checkout|order-confirmed|wishlist|compare|account|track-order|finder|about|service|boutique|contact|faq|shipping|warranty|privacy|terms|journal|(watch|collection|journal)-[a-z0-9-]{1,80})$/;
const KNOWN = [[/google\./, 'Google'], [/yandex\.|ya\.ru/, 'Yandex'], [/instagram\./, 'Instagram'], [/(^|\.)t\.me$|telegram\./, 'Telegram'], [/facebook\.|fb\.com|fb\.me/, 'Facebook'], [/tiktok\./, 'TikTok'], [/youtube\.|youtu\.be/, 'YouTube'], [/bing\./, 'Bing'], [/olx\./, 'OLX']];
/* which country an address is in: a table of address ranges (server/geo4.bin), searched in memory. Nothing is sent anywhere. */
let GEO = null; try { const g = fs.readFileSync(path.join(__dirname, 'geo4.bin')); if (g.toString('ascii', 0, 4) === 'STG1') GEO = { buf: g, n: g.readUInt32BE(4) }; } catch (e) { GEO = null; }
function countryOf(ip) {
  const m = /^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip); if (!GEO || !m) return 'ZZ';
  const v = ((+m[1] * 256 + +m[2]) * 256 + +m[3]) * 256 + +m[4]; let lo = 0, hi = GEO.n - 1;
  while (lo <= hi) { const mid = (lo + hi) >> 1, o = 8 + mid * 10, a = GEO.buf.readUInt32BE(o); if (v < a) hi = mid - 1; else if (v > GEO.buf.readUInt32BE(o + 4)) lo = mid + 1; else return GEO.buf.toString('ascii', o + 8, o + 10); }
  return 'ZZ';
}
function bump(map, key, cap) { if (!(key in map) && Object.keys(map).length >= cap) key = 'other'; map[key] = (map[key] || 0) + 1; }
function cameFrom(body, host) {
  const tag = String(body.src || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 30);
  let h = ''; try { h = new URL(String(body.ref || '')).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { h = ''; }
  const name = v => { const k = KNOWN.find(x => x[0].test(v)); return k ? k[1] : v; };
  if (tag) { const k = KNOWN.find(x => x[0].test(tag + '.')); return k ? k[1] : tag; }
  if (!h || h === String(host || '').toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '')) return 'direct';
  return name(h).slice(0, 60);
}
function hit(req, body) {
  const ua = String(req.headers['user-agent'] || ''); if (BOT.test(ua)) return { ok: true };
  const day = shopDay(); let t = stats.today;
  if (!t || t.day !== day) t = stats.today = { day, salt: crypto.randomBytes(16).toString('hex'), seen: {} };
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
  const id = crypto.createHash('sha256').update(t.salt + ip + ua).digest('hex').slice(0, 16), first = !(id in t.seen);
  if (first && Object.keys(t.seen).length >= 200000) return { ok: true };
  t.seen[id] = (t.seen[id] || 0) + 1; if (t.seen[id] > 400) return { ok: true };   // one browser cannot inflate the numbers
  const d = (stats.days[day] = stats.days[day] || { views: 0, visitors: 0, pages: {}, sources: {}, devices: {}, langs: {}, countries: {} });
  const raw = String((body && body.page) || 'home').toLowerCase(), page = PAGE.test(raw) && (!raw.startsWith('watch-') || catalog.some(p => 'watch-' + p.id === raw)) ? raw : 'other';
  d.views++; bump(d.pages, page, 120);
  if (first) {
    const w = +body.w || 0;
    d.visitors++; bump(d.sources, cameFrom(body || {}, req.headers.host), 40);
    bump(d.devices, w && w < 700 ? 'phone' : w && w < 1100 ? 'tablet' : 'computer', 4);
    bump(d.langs, ['uz', 'ru', 'en'].includes(body.lang) ? body.lang : 'other', 4);
    bump((d.countries = d.countries || {}), countryOf(ip), 260);
  }
  statsDirty = true; return { ok: true };
}
function saveStats() { if (!statsDirty) return; statsDirty = false; const keep = Object.keys(stats.days).sort().slice(-400), days = {}; keep.forEach(k => { days[k] = stats.days[k]; }); stats.days = days; try { write('stats', stats); } catch (e) { console.error(e); } }
setInterval(saveStats, 15000).unref();
['SIGTERM', 'SIGINT'].forEach(sig => process.on(sig, () => { saveStats(); process.exit(0); }));
function statsReport() {
  const out = [], byDay = {};
  orders.forEach(o => { if (o.status === 'cancelled') return; const k = shopDay(o.date), r = (byDay[k] = byDay[k] || { orders: 0, total: 0 }); r.orders++; r.total += o.total || 0; });
  for (let i = 89; i >= 0; i--) {
    const k = shopDay(Date.now() - i * 864e5), d = stats.days[k] || {}, o = byDay[k] || { orders: 0, total: 0 };
    out.push({ day: k, views: d.views || 0, visitors: d.visitors || 0, pages: d.pages || {}, sources: d.sources || {}, devices: d.devices || {}, langs: d.langs || {}, countries: d.countries || {}, orders: o.orders, total: o.total });
  }
  return { days: out };
}

/* ---- pages with their own address, for search engines and link previews ----
   The site is one page that switches views with #names, and search engines ignore everything after #.
   So every public view also answers at a real address (/watch/<id>, /collection/<id>, /shop, /about…).
   The server sends the same page with that view's title, description and preview card filled in,
   and the page then opens the matching view. /sitemap.xml lists all of them. */
const WORDS = {};
try { const sb = { window: {} }; ['lang-ru.js', 'lang-uz.js', 'lang-admin.js'].forEach(f => vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), sb)); ['ru', 'uz'].forEach(l => { WORDS[l] = sb.window.ST.dict[l].exact; }); } catch (e) { console.error('Dictionaries not loaded:', e.message); }
const tr1 = k => { const L = SHOP.defaultLang || 'en', own = (site.texts && site.texts[L]) || {}; return own[k] || (WORDS[L] && WORDS[L][k]) || null; };
const tr = k => tr1(k) || (String(k).includes(', ') ? String(k).split(', ').map(x => tr1(x) || x).join(', ') : k);
const VIEWS = { shop: 'All watches', finder: 'Watch finder', journal: 'Journal', about: 'About', service: 'Service', boutique: 'Boutique', contact: 'Contact', faq: 'Questions', shipping: 'Delivery', warranty: 'Warranty', privacy: 'Privacy', terms: 'Terms' };
const HOME_TITLE = 'Star Time watch store in Tashkent', HOME_DESC = 'Automatic, hand-wound and quartz watches in Tashkent, with delivery across Uzbekistan, a warranty and engraving.';
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const origin = req => (cfg.siteUrl || SHOP.siteUrl || 'https://' + String(req.headers.host || 'localhost')).replace(/\/+$/, '');
function pageFor(pathname) {
  let m; const one = pathname.replace(/^\/+|\/+$/g, '');
  if (!one) return { path: '/', title: tr(HOME_TITLE), whole: true };
  if (VIEWS[one]) return { path: '/' + one, title: tr(VIEWS[one]) };
  if ((m = /^watch\/([a-z0-9-]{1,80})$/.exec(one))) { const p = catalog.find(x => x.id === m[1]); return p ? { path: '/watch/' + p.id, title: p.name + ' ' + tr(p.variant), desc: tr(p.blurb), image: (p.photos || [])[0] } : null; }
  if ((m = /^collection\/([a-z0-9-]{1,80})$/.exec(one))) { const c = SITE.collections.find(x => x.id === m[1]); return c ? { path: '/collection/' + c.id, title: tr(c.name) + ', ' + tr(c.line), desc: tr(c.text) } : null; }
  if ((m = /^journal\/([a-z0-9-]{1,80})$/.exec(one))) return { path: '/journal/' + m[1], title: tr('Journal') };
  return null;
}
function pageHtml(req, pg) {
  const o = origin(req), url = o + (pg.path === '/' ? '/' : pg.path), name = SHOP.name || 'Star Time';
  const title = pg.whole ? pg.title : pg.title + ' | ' + name, desc = (pg.desc || tr(HOME_DESC)).slice(0, 300);
  let img = pg.image && !/^data:/.test(pg.image) ? pg.image : 'assets/share.jpg'; if (!/^https?:\/\//.test(img)) img = o + '/' + img.replace(/^\/+/, '');
  const set = (h, re, v) => h.replace(re, (all, a, b) => a + esc(v) + b);
  let h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  h = h.replace('<html lang="en">', '<html lang="' + esc(SHOP.defaultLang || 'en') + '">');
  h = set(h, /(<title>)[^<]*(<\/title>)/, title);
  h = set(h, /(<meta name="description" content=")[^"]*(">)/, desc);
  h = set(h, /(<meta property="og:title" content=")[^"]*(">)/, title);
  h = set(h, /(<meta property="og:description" content=")[^"]*(">)/, desc);
  return h.replace('<link rel="icon"', '<base href="/">\n<link rel="canonical" href="' + esc(url) + '">\n<meta property="og:url" content="' + esc(url) + '">\n<meta property="og:image" content="' + esc(img) + '">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon"');
}
function sitemap(req) {
  const o = origin(req), list = ['/'].concat(Object.keys(VIEWS).map(k => '/' + k), SITE.collections.map(c => '/collection/' + c.id), catalog.map(p => '/watch/' + p.id));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + list.map(u => ' <url><loc>' + esc(o + u) + '</loc></url>').join('\n') + '\n</urlset>\n';
}

/* ---- API ---- */
function api(req, url, body) {
  const p = url.pathname.replace(/^\/api/, ''), m = req.method;
  if (p === '/health' && m === 'GET') return { starTime: true, payments: { payme: !!(cfg.payme.merchantId && cfg.payme.key), click: !!(cfg.click.serviceId && cfg.click.merchantId && cfg.click.secretKey) }, telegram: !!(cfg.telegram.botToken && cfg.telegram.chatId) };
  if (p === '/catalog' && m === 'GET') return { products: catalog };
  if (p === '/site' && m === 'GET') return site;
  if (p === '/login' && m === 'POST') return login(req, body);
  if (p === '/orders' && m === 'POST') {
    const o = buildOrder(body); orders.unshift(o); write('orders', orders); write('catalog', catalog);
    notify('New order ' + o.number + '\n' + o.name + ', ' + o.phone + '\n' + o.lines.map(l => l.qty + ' x ' + l.name + ', ' + l.variant).join('\n') + '\nTotal: ' + money(o.total) + '\nPayment: ' + o.payment + '\n' + (o.address ? o.address.join(', ') : 'Collects from the boutique'));
    return { order: publicOrder(o), redirectUrl: o.payment === 'cod' ? '' : payLink(o) };
  }
  if (p === '/orders/track' && m === 'GET') {
    const o = orderByNumber(String(url.searchParams.get('number') || '').toUpperCase()), ph = digits(url.searchParams.get('phone')).slice(-9);
    return { order: o && ph.length === 9 && digits(o.phone).slice(-9) === ph ? publicOrder(o) : null };
  }
  const form = /^\/forms\/(newsletter|contact|booking|service)$/.exec(p);
  if (form && m === 'POST') {
    const data = {}; Object.keys(body || {}).slice(0, 12).forEach(k => { data[String(k).slice(0, 40)] = String(body[k]).slice(0, 2000); });
    messages.unshift({ kind: form[1], date: new Date().toISOString(), data }); messages = messages.slice(0, 2000); write('messages', messages);
    notify('New ' + form[1] + ' request\n' + Object.keys(data).map(k => k + ': ' + data[k]).join('\n'));
    return { ok: true };
  }
  if (p === '/hit' && m === 'POST') return hit(req, body || {});
  if (p === '/payme' && m === 'POST') return handlePayme(req, body);
  if (p === '/click/prepare' && m === 'POST') return handleClick(body, false);
  if (p === '/click/complete' && m === 'POST') return handleClick(body, true);
  /* everything below needs the admin password */
  if (!isAdmin(req)) throw fail(401, 'Sign in first.');
  if (p === '/catalog' && m === 'PUT') {
    if (!body || !Array.isArray(body.products) || !body.products.every(validProduct)) throw fail(400, 'The catalogue has a watch with missing details.');
    if (new Set(body.products.map(x => x.id)).size !== body.products.length) throw fail(400, 'Two watches share the same id.');
    catalog = body.products; write('catalog', catalog); return { ok: true, count: catalog.length };
  }
  if (p === '/site' && m === 'PUT') { site = cleanSite(body); write('site', site); SITE.applyCustom(site); return { ok: true }; }
  if (p === '/upload' && m === 'POST') return { url: saveUpload(body.data) };
  if (p === '/orders' && m === 'GET') return { orders };
  if (p === '/messages' && m === 'GET') return { messages };
  if (p === '/stats' && m === 'GET') return statsReport();
  const one = /^\/orders\/([A-Za-z0-9-]+)$/.exec(p);
  if (one && m === 'PATCH') {
    const o = orderByNumber(one[1]); if (!o) throw fail(404, 'Order not found.');
    if (!['new', 'paid', 'packed', 'shipped', 'delivered', 'cancelled'].includes(body.status)) throw fail(400, 'Unknown status.');
    setStatus(o, body.status); return { order: o };
  }
  throw fail(404, 'Not found.');
}

/* ---- HTTP ---- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };
function send(res, status, body, type) { const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)); res.writeHead(status, { 'Content-Type': type || 'application/json; charset=utf-8', 'Content-Length': buf.length, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Cache-Control': type && !/html|javascript/.test(type) ? 'public, max-age=86400' : 'no-cache' }); res.end(buf); }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > 8e6) req.destroy(); else chunks.push(c); });
    req.on('end', () => {
      let body = {}; const raw = Buffer.concat(chunks).toString('utf8');
      try { if (raw) body = (req.headers['content-type'] || '').includes('application/x-www-form-urlencoded') ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(raw); } catch (e) { return send(res, 400, { error: 'Bad request body.' }); }
      try { send(res, 200, api(req, url, body)); } catch (e) { if (!e.status) console.error(e); send(res, e.status || 500, { error: e.status ? e.message : 'Server error.' }); }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed.' });
  const up = /^\/uploads\/([a-f0-9]{12}\.(jpg|png|webp))$/.exec(url.pathname);
  if (up) return fs.readFile(path.join(UPLOADS, up[1]), (err, buf) => err ? send(res, 404, 'Not found', 'text/plain; charset=utf-8') : send(res, 200, buf, TYPES[path.extname(up[1])]));
  if (url.pathname === '/sitemap.xml') return send(res, 200, sitemap(req), 'application/xml; charset=utf-8');
  if (url.pathname === '/robots.txt') return send(res, 200, 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ' + origin(req) + '/sitemap.xml\n', 'text/plain; charset=utf-8');
  let pg = null; try { pg = pageFor(decodeURIComponent(url.pathname)); } catch (e) { pg = null; }
  if (pg) return send(res, 200, pageHtml(req, pg), 'text/html; charset=utf-8');
  let rel = decodeURIComponent(url.pathname); if (rel.endsWith('/')) rel += 'index.html';
  const full = path.normalize(path.join(ROOT, rel));
  if (!full.startsWith(ROOT + path.sep) || full.startsWith(path.join(ROOT, 'server')) || path.basename(full).startsWith('.')) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  fs.readFile(full, (err, buf) => err ? send(res, 404, 'Not found', 'text/plain; charset=utf-8') : send(res, 200, buf, TYPES[path.extname(full)] || 'application/octet-stream'));
});
server.listen(cfg.port, E.HOST || '0.0.0.0', () => console.log('Star Time is running at http://localhost:' + cfg.port + '   (admin: http://localhost:' + cfg.port + '/#admin)'));
