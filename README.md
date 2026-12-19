# Star Time

A complete online watch store for Uzbekistan: prices in so'm, delivery by region,
Payme and Click at checkout, and an admin page to add, edit and remove watches.

It runs in two ways. Use whichever fits where you are.

| | Static mode | Server mode |
| --- | --- | --- |
| How to start | Open `index.html`, or upload the folder to any hosting | `node server/server.js` |
| Add / edit / remove watches | Yes, on the `#admin` page. Saved in your browser, then you publish one file | Yes. Saved on the server, live for everyone at once |
| Admin login | A PIN that only hides the page | A real password |
| Orders | Stay in the customer's browser | Collected on the server, shown in the admin |
| Prices | Calculated in the browser | Recalculated on the server, so they cannot be tampered with |
| Payme / Click | Customer is sent to the payment page. You confirm payment by hand in your merchant cabinet | Payment is confirmed automatically and the order is marked paid |
| Forms (contact, booking, service) | Demo, or your own form endpoint | Saved on the server, and sent to your Telegram |

For a real shop, use server mode.

## Start in server mode

1. Install Node.js 18 or newer.
2. In the `server` folder, copy `config.example.json` to `config.json` and set `adminPassword`.
3. Run `node server/server.js` from the `star-time` folder.
4. Open `http://localhost:8080`. The admin is at `http://localhost:8080/#admin`.

Data is kept in `server/data/` (catalogue, orders, messages, payments, settings, uploaded photos). Back this folder up.
On real hosting, put the server behind HTTPS (for example with Nginx or Caddy). Payme and Click require HTTPS.

## Admin: adding and removing watches

Open `#admin` (there is a link in the footer).

- **Watches**: change price and stock right in the table. *Add a watch* opens an editor with a live
  preview: name, price, stock, sizes, movement, dial colour, markers, hands, bezel, date, chronograph,
  moon phase, straps. *Duplicate* copies a watch to make a new colour. *Remove* asks you to confirm.
- **Orders**: every order with customer, phone, address, watches and payment. Change the status
  (New, Paid, Packed, Shipped, Delivered, Cancelled). Customers see it on *Track an order*.
  Cancelling an order puts its watches back in stock.
- **Settings**: phone, email, address, opening hours, social links, logo image, delivery options and
  prices, free-delivery limit, engraving price, warranty and return periods, discount codes,
  service prices, strap names and prices, collection names and descriptions.
- **Texts**: press *Start editing text*, open any page and click the words you want to change:
  headings, buttons, descriptions, questions, guides, policies. The change shows everywhere that
  text appears. Prices, stock and watch names are locked there because they have their own fields.
- **Photos**: in a watch's editor, upload your own photos (they are shrunk automatically) or paste an
  image address. The first photo is used in the shop. A watch with no photos shows the live drawing.
- **Publish** (static mode only): download `catalog.js` and `custom.js` and replace the two files
  in the `js` folder on your hosting.

What still needs a developer: adding a new page or a new section, changing the layout, colours or
fonts (`css/styles.css`), and adding a new strap or collection (`js/data.js`).

## Languages, statistics and search engines

- **Three languages.** The site and the admin are in Uzbek, Russian and English. A new visitor sees Russian and the
  light theme; their own choice is remembered. Texts typed in the admin (a watch's colour name and description, the
  address, delivery names, any words changed in the Texts tab) are saved for the language the admin is in.
- **Statistics** (admin, Statistics tab, server mode): visitors, page views, orders, most viewed pages and watches,
  where visitors came from, countries, devices and languages for 7, 30 or 90 days. No cookies; the server keeps counts,
  not people. Countries come from the table in `server/geo4.bin` (see `server/geo-build.js` to refresh it). Add
  `?utm_source=instagram` to a link you share to see that source by name.
- **Search engines and link previews** (server mode): every page has its own address (`/shop`, `/watch/<id>`,
  `/collection/<id>`…) with its own title and description, and `/sitemap.xml` lists them. Submit the sitemap in Google
  Search Console and Yandex Webmaster. On plain hosting (the Vercel preview) `robots.txt` keeps the copy out of search.
- **Payment methods** shown to customers are only the ones that work: pay on delivery always, Payme and Click once
  their keys are set on the server.

## Payments in Uzbekistan

Customers choose Payme, Click or payment on delivery. The site never asks for card details:
Payme and Click take the payment on their own pages (Uzcard, Humo, Visa, Mastercard).

To switch them on you need a company (or sole proprietor) and a contract with each provider:

**Payme**
1. Register at Payme Business and create a web cash desk. Add an account field named `order_id`.
2. Set the endpoint URL to `https://your-domain/api/payme`.
3. Put the cash desk ID and key in `server/config.json` under `payme`. Keep `"test": true`,
   run the tests in Payme's sandbox until they all pass, then switch to the live key and `"test": false`.

**Click**
1. Sign the merchant contract with Click and get `service_id`, `merchant_id` and `secret_key`.
2. Give Click these addresses: Prepare `https://your-domain/api/click/prepare`,
   Complete `https://your-domain/api/click/complete`.
3. Put the three values in `server/config.json` under `click`.

The Payme and Click handlers follow their published protocols and pass the tests in this project,
but they have **not** been run against the real Payme and Click systems. Do the providers' own
test payments before you take real money.

**Uzum Bank** connects through a contract and an account manager, and gives you its own keys and
documentation. It is not included. It can be added next to Payme and Click in `server/server.js`.

**Static mode only:** put the public merchant IDs in `js/data.js` (`payme.merchantId`,
`click.serviceId`, `click.merchantId`). Secret keys must never go in that file.

## Telegram alerts

Create a bot with @BotFather, put its token and your chat ID in `server/config.json` under
`telegram`. New orders, payments and messages are then sent to you.

## Before you launch

1. **Watches are samples.** Replace them in the admin. Each watch is drawn from its settings;
   to use photos instead, see the note at the top of `js/watch.js`.
2. **Store details**: set them in the admin, Settings tab. The list of regions is in `js/data.js`.
3. **Legal text** in `js/content.js` is a template. Have it reviewed, and add your company details
   (name, INN) to the terms.
4. Set `demo: false` in `js/data.js` to hide the "sample" labels.
5. **Languages.** The shop is in Uzbek, Russian and English (switch at the top). Translations are in
   `js/lang-ru.js` and `js/lang-uz.js`. Fix any wording in admin, Texts: switch to the language first.
   Text you type yourself (new watch descriptions, settings) shows as typed in every language until
   you translate it the same way. The admin pages themselves are in English.
6. **Going online.** See `DEPLOY.md`.

## Files

| File | What it holds |
| --- | --- |
| `index.html`, `css/styles.css` | Page shell and all styles (light and dark) |
| `js/data.js` | Store settings, delivery, payments, straps, collections |
| `js/catalog.js` | The watches. Rewritten by the admin page |
| `js/custom.js` | Settings, edited texts and logo. Rewritten by the admin page |
| `js/lang-ru.js`, `js/lang-uz.js` | Russian and Uzbek translations |
| `DEPLOY.md`, `server/Dockerfile`, `package.json` | Hosting guide and files for deployment |
| `js/content.js` | Journal, questions, privacy policy, terms |
| `js/watch.js` | Draws each watch and keeps the hands on real time |
| `js/core.js`, `js/app.js` | Bag, saved state, header, router, handlers |
| `js/views-*.js` | The pages, including `views-admin.js` |
| `server/server.js` | The server: catalogue, orders, Payme, Click, forms, Telegram |
