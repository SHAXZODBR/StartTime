/* Builds server/geo4.bin, the table the shop uses to tell which country a visitor is in (statistics only).
   Source: the "user-country" IPv4 list from https://github.com/sapics/ip-location-db (public domain, PDDL).
   Refresh it a few times a year:
     curl -LO https://github.com/sapics/ip-location-db/releases/download/latest/user-country-ipv4.csv
     node server/geo-build.js user-country-ipv4.csv
   then deploy. Format: "STG1", count (uint32), then per range: first address, last address (uint32 each), country (2 letters). */
const fs = require('fs'), path = require('path');
const src = process.argv[2]; if (!src) { console.error('Use: node server/geo-build.js user-country-ipv4.csv'); process.exit(1); }
const num = ip => ip.split('.').reduce((n, p) => n * 256 + +p, 0);
const rows = [];
for (const line of fs.readFileSync(src, 'utf8').split('\n')) {
  const p = line.trim().split(','); if (p.length < 3 || !/^[A-Z]{2}$/.test(p[2])) continue;
  const a = num(p[0]), b = num(p[1]); if (!(a >= 0 && b >= a && b <= 0xFFFFFFFF)) continue;
  const last = rows[rows.length - 1];
  if (last && last[2] === p[2] && last[1] + 1 === a) last[1] = b; else rows.push([a, b, p[2]]);
}
rows.sort((x, y) => x[0] - y[0]);
const buf = Buffer.alloc(8 + rows.length * 10); buf.write('STG1', 0, 'ascii'); buf.writeUInt32BE(rows.length, 4);
rows.forEach((r, i) => { const o = 8 + i * 10; buf.writeUInt32BE(r[0], o); buf.writeUInt32BE(r[1], o + 4); buf.write(r[2], o + 8, 'ascii'); });
const out = path.join(__dirname, 'geo4.bin'); fs.writeFileSync(out, buf);
console.log(rows.length + ' ranges, ' + Math.round(buf.length / 1024) + ' KB -> ' + out);
