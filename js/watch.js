/* Star Time — live watch renderer.
   Draws every watch as SVG from the product's `look` data and keeps the hands on real time.
   Replace with product photography later by swapping ST.watch.render() calls for <img> tags. */
(function () {
  'use strict';
  var ST = (window.ST = window.ST || {});
  var CX = 200, CY = 300, uid = 0;

  var METALS = {
    steel: ['#FCFDFE', '#D2D7DE', '#9BA3AF', '#646C78'],
    gilt: ['#FFF4DE', '#E3C08F', '#B48A53', '#7A572B'],
    black: ['#70757F', '#3C4049', '#1E2127', '#0B0C0F']
  };
  var LUME_OFF = '#ECF0E4';

  function r2(n) { return Math.round(n * 100) / 100; }
  function pt(deg, r) {
    var a = (deg - 90) * Math.PI / 180;
    return [r2(CX + Math.cos(a) * r), r2(CY + Math.sin(a) * r)];
  }
  function lum(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), out = '#';
    [n >> 16, (n >> 8) & 255, n & 255].forEach(function (c) {
      c = Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
      out += ('0' + Math.max(0, Math.min(255, c)).toString(16)).slice(-2);
    });
    return out;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function grad(id, x1, y1, x2, y2, stops) {
    return '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') + '</linearGradient>';
  }

  /* ---------- strap ---------- */
  function strap(s, R, sw, id) {
    var x0 = CX - sw / 2, tp = sw * 0.1, top = CY - R * 0.84, bot = CY + R * 0.84;
    var c = s.color, dk = shade(c, -0.45), lt = shade(c, s.type === 'leather' || s.type === 'rubber' ? 0.1 : 0.22), o = '', pat = '';
    var tP = 'M' + r2(x0) + ',' + r2(top) + 'L' + r2(x0 + tp) + ',-10L' + r2(x0 + sw - tp) + ',-10L' + r2(x0 + sw) + ',' + r2(top) + 'Z';
    var bP = 'M' + r2(x0) + ',' + r2(bot) + 'L' + r2(x0 + tp) + ',610L' + r2(x0 + sw - tp) + ',610L' + r2(x0 + sw) + ',' + r2(bot) + 'Z';
    if (s.type === 'bracelet') {
      var a = r2(sw * 0.27), h = 22;
      var link = function (x, y, w) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="6" fill="#fff" opacity=".5"/><rect x="' + x + '" y="' + (y + 15) + '" width="' + w + '" height="7" fill="#000" opacity=".2"/><rect x="' + x + '" y="' + (y + h - 1.2) + '" width="' + w + '" height="1.2" fill="#000" opacity=".55"/>'; };
      pat = '<pattern id="sp' + id + '" patternUnits="userSpaceOnUse" x="' + r2(x0) + '" y="0" width="' + r2(sw) + '" height="' + h + '">' + link(0, 0, a) + link(r2(sw - a), 0, a) + link(a, -11, r2(sw - 2 * a)) + link(a, 11, r2(sw - 2 * a)) + '<rect x="' + (a - 0.8) + '" y="0" width="1.6" height="' + h + '" fill="#000" opacity=".45"/><rect x="' + r2(sw - a - 0.8) + '" y="0" width="1.6" height="' + h + '" fill="#000" opacity=".45"/></pattern>';
    } else if (s.type === 'mesh') {
      pat = '<pattern id="sp' + id + '" patternUnits="userSpaceOnUse" width="4" height="4"><path d="M0,4L4,0" stroke="#000" stroke-opacity=".42" stroke-width=".9"/><path d="M0,0L4,4" stroke="#fff" stroke-opacity=".5" stroke-width=".7"/></pattern>';
    } else if (s.type === 'fabric') {
      pat = '<pattern id="sp' + id + '" patternUnits="userSpaceOnUse" width="3" height="3"><rect width="3" height="1.2" fill="#000" opacity=".28"/><rect width="1" height="3" fill="#fff" opacity=".1"/></pattern>';
    } else if (s.type === 'leather') {
      pat = '<pattern id="sp' + id + '" patternUnits="userSpaceOnUse" width="9" height="9"><circle cx="2" cy="2" r=".7" fill="#000" opacity=".14"/><circle cx="6.500" cy="5" r=".6" fill="#fff" opacity=".09"/><circle cx="4" cy="8" r=".5" fill="#000" opacity=".12"/></pattern>';
    }
    o += '<defs>' + grad('sg' + id, 0, 0, 1, 0, [[0, dk], [0.12, c], [0.5, lt], [0.88, c], [1, dk]]) + grad('st' + id, 0, 0, 0, 1, [[0, '#000', 0], [1, '#000', 0.55]]) + grad('sb' + id, 0, 1, 0, 0, [[0, '#000', 0], [1, '#000', 0.55]]) + pat + '<clipPath id="sc' + id + '"><path d="' + tP + '"/><path d="' + bP + '"/></clipPath></defs>';
    o += '<path d="' + tP + '" fill="url(#sg' + id + ')"/><path d="' + bP + '" fill="url(#sg' + id + ')"/><g clip-path="url(#sc' + id + ')">';
    if (pat) o += '<rect x="' + r2(x0 - 2) + '" y="-10" width="' + r2(sw + 4) + '" height="620" fill="url(#sp' + id + ')"/>';
    if (s.type === 'bracelet' || s.type === 'mesh') o += '<rect x="' + r2(x0 - 2) + '" y="-10" width="' + r2(sw + 4) + '" height="620" fill="url(#sg' + id + ')" opacity=".45"/>';
    if (s.type === 'leather') {
      var stc = lum(c) > 0.45 ? shade(c, -0.4) : shade(c, 0.5);
      o += '<path d="M' + r2(x0 + 8) + ',' + r2(top) + 'L' + r2(x0 + tp + 7) + ',-10M' + r2(x0 + sw - 8) + ',' + r2(top) + 'L' + r2(x0 + sw - tp - 7) + ',-10M' + r2(x0 + 8) + ',' + r2(bot) + 'L' + r2(x0 + tp + 7) + ',610M' + r2(x0 + sw - 8) + ',' + r2(bot) + 'L' + r2(x0 + sw - tp - 7) + ',610" stroke="' + stc + '" stroke-width="1.1" stroke-dasharray="4.500 4" fill="none" opacity=".6"/>';
    } else if (s.type === 'rubber') {
      for (var i = 0; i < 5; i++) {
        o += '<rect x="' + r2(x0 + 7) + '" y="' + r2(top - 30 - i * 16) + '" width="' + r2(sw - 14) + '" height="5" rx="2.500" fill="#000" opacity=".32"/><rect x="' + r2(x0 + 7) + '" y="' + r2(top - 31.500 - i * 16) + '" width="' + r2(sw - 14) + '" height="1.200" rx=".6" fill="#fff" opacity=".16"/>';
        o += '<rect x="' + r2(x0 + 7) + '" y="' + r2(bot + 25 + i * 16) + '" width="' + r2(sw - 14) + '" height="5" rx="2.500" fill="#000" opacity=".32"/><rect x="' + r2(x0 + 7) + '" y="' + r2(bot + 23.500 + i * 16) + '" width="' + r2(sw - 14) + '" height="1.200" rx=".6" fill="#fff" opacity=".16"/>';
      }
    } else if (s.type === 'fabric' && s.stripe) {
      o += '<rect x="' + r2(CX - sw * 0.1) + '" y="-10" width="' + r2(sw * 0.2) + '" height="620" fill="' + s.stripe + '" opacity=".88"/>';
    }
    // the case throws a shadow on the strap
    o += '<rect x="' + r2(x0 - 2) + '" y="' + r2(top - 70) + '" width="' + r2(sw + 4) + '" height="72" fill="url(#st' + id + ')"/><rect x="' + r2(x0 - 2) + '" y="' + r2(bot - 2) + '" width="' + r2(sw + 4) + '" height="72" fill="url(#sb' + id + ')"/>';
    return o + '</g>';
  }

  /* ---------- hands ---------- */
  function handShape(style, L, w, kind) {
    var t = L * 0.16;
    if (style === 'dauphine') return { d: 'M0,' + r2(-L) + 'L' + w + ',0L0,' + r2(t) + 'L' + (-w) + ',0Z', facet: 'M0,' + r2(-L) + 'L' + w + ',0L0,' + r2(t) + 'Z', lume: 'M0,' + r2(-L * 0.74) + 'L' + r2(w * 0.3) + ',' + r2(-L * 0.24) + 'L' + r2(-w * 0.3) + ',' + r2(-L * 0.24) + 'Z' };
    if (style === 'leaf') return { d: 'M0,' + r2(-L) + 'Q' + r2(w * 1.5) + ',' + r2(-L * 0.45) + ' ' + r2(w * 0.35) + ',0L' + r2(w * 0.35) + ',' + r2(t) + 'L' + r2(-w * 0.35) + ',' + r2(t) + 'L' + r2(-w * 0.35) + ',0Q' + r2(-w * 1.5) + ',' + r2(-L * 0.45) + ' 0,' + r2(-L) + 'Z', facet: 'M0,' + r2(-L) + 'Q' + r2(w * 1.5) + ',' + r2(-L * 0.45) + ' ' + r2(w * 0.35) + ',0L' + r2(w * 0.35) + ',' + r2(t) + 'L0,' + r2(t) + 'Z', lume: null };
    if (style === 'sword' && kind === 'h') {
      var hw = w * 1.3;
      return { d: 'M0,' + r2(-L) + 'L' + r2(hw) + ',' + r2(-L + hw * 1.6) + 'L' + r2(hw) + ',' + r2(-L * 0.3) + 'L' + r2(w * 0.42) + ',' + r2(-L * 0.22) + 'L' + r2(w * 0.42) + ',' + r2(t) + 'L' + r2(-w * 0.42) + ',' + r2(t) + 'L' + r2(-w * 0.42) + ',' + r2(-L * 0.22) + 'L' + r2(-hw) + ',' + r2(-L * 0.3) + 'L' + r2(-hw) + ',' + r2(-L + hw * 1.6) + 'Z', lume: 'M0,' + r2(-L + 5) + 'L' + r2(hw - 2.6) + ',' + r2(-L + hw * 1.6 + 1) + 'L' + r2(hw - 2.6) + ',' + r2(-L * 0.33) + 'L' + r2(-hw + 2.6) + ',' + r2(-L * 0.33) + 'L' + r2(-hw + 2.6) + ',' + r2(-L + hw * 1.6 + 1) + 'Z' };
    }
    return { d: 'M0,' + r2(-L) + 'L' + w + ',' + r2(-L + w * 1.7) + 'L' + w + ',' + r2(t) + 'L' + (-w) + ',' + r2(t) + 'L' + (-w) + ',' + r2(-L + w * 1.7) + 'Z', facet: 'M0,' + r2(-L) + 'L' + w + ',' + r2(-L + w * 1.7) + 'L' + w + ',' + r2(t) + 'L0,' + r2(t) + 'Z', lume: 'M0,' + r2(-L + 5) + 'L' + r2(w - 2.2) + ',' + r2(-L + w * 1.7 + 1) + 'L' + r2(w - 2.2) + ',' + r2(-L * 0.3) + 'L' + r2(-w + 2.2) + ',' + r2(-L * 0.3) + 'L' + r2(-w + 2.2) + ',' + r2(-L + w * 1.7 + 1) + 'Z' };
  }
  function hand(kind, style, L, w, color, lume) {
    var s = handShape(style, L, w, kind), lift = kind === 'h' ? 1 : 1.5;
    var o = '<g class="w-hand" data-hand="' + kind + '" transform="rotate(0 ' + CX + ' ' + CY + ')"><g transform="translate(' + CX + ' ' + CY + ')">';
    o += '<path class="w-shadow" d="' + s.d + '" transform="translate(' + (1.5 * lift) + ' ' + (3 * lift) + ')" fill="#000" opacity=".13"/><path class="w-shadow" d="' + s.d + '" transform="translate(' + (0.7 * lift) + ' ' + (1.4 * lift) + ')" fill="#000" opacity=".14"/>';
    o += '<path class="w-hm w-hm-' + color + '" d="' + s.d + '"/>';
    if (s.facet) o += '<path d="' + s.facet + '" fill="#000" opacity=".2"/>';
    if (lume && s.lume) o += '<path class="w-lume" d="' + s.lume + '" fill="' + LUME_OFF + '"/>';
    return o + '</g></g>';
  }

  /* ---------- main render ---------- */
  function render(p, opts) {
    opts = opts || {};
    var L = p.look, id = ++uid, k = Math.max(0.8, Math.min(1.08, p.size / 40));
    var R = 128 * k, m = METALS[L.case] || METALS.steel;
    var s = opts.strap || ST.strapById(p.strap);
    var sw = R * 1.02, o = '';
    var hasInsert = L.bezel === 'dive' || L.bezel === 'gmt';
    var rd = hasInsert ? R * 0.735 : R * 0.865;
    var darkDial = lum(L.dial) < 0.5;
    var ink = darkDial ? '#F4F5F7' : '#1C212C';
    var idx = L.indexColor === 'gilt' ? '#CBA36B' : (L.indexColor === 'blued' ? '#2A4190' : (darkDial ? '#E6E9EE' : '#3A404D'));
    var i, a, q, q2;

    o += '<defs>';
    o += grad('cg' + id, 0, 0, 1, 1, [[0, m[0]], [0.2, m[1]], [0.4, m[0]], [0.62, m[2]], [0.82, m[1]], [1, m[3]]]);
    o += grad('cr' + id, 1, 1, 0, 0, [[0, m[0]], [0.3, m[1]], [0.55, m[3]], [0.75, m[1]], [1, m[0]]]);
    o += grad('lg' + id, 0, 0, 1, 0, [[0, m[2]], [0.3, m[0]], [0.7, m[1]], [1, m[3]]]);
    o += grad('cw' + id, 0, 0, 0, 1, [[0, m[3]], [0.3, m[0]], [0.6, m[1]], [1, m[3]]]);
    o += grad('ix' + id, 0, 0, 1, 0, [[0, shade(idx, 0.45)], [0.5, idx], [1, shade(idx, -0.3)]]);
    o += grad('gl' + id, 0, 0, 0.5, 1, [[0, '#fff', 0.34], [0.55, '#fff', 0.04], [1, '#fff', 0]]);
    o += '<radialGradient id="dg' + id + '" cx=".45" cy=".4" r=".72"><stop offset="0" stop-color="' + shade(L.dial, darkDial ? 0.14 : 0.4) + '"/><stop offset=".65" stop-color="' + L.dial + '"/><stop offset="1" stop-color="' + shade(L.dial, darkDial ? -0.38 : -0.09) + '"/></radialGradient>';
    o += '<radialGradient id="rm' + id + '"><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="' + (darkDial ? 0.55 : 0.28) + '"/></radialGradient>';
    o += '<radialGradient id="sh' + id + '"><stop offset=".55" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';
    o += '<clipPath id="dc' + id + '"><circle cx="' + CX + '" cy="' + CY + '" r="' + r2(rd) + '"/></clipPath>';
    o += '</defs>';

    o += '<g class="w-body">';
    o += '<ellipse class="w-shadow" cx="' + (CX + 8) + '" cy="' + (CY + 20) + '" rx="' + r2(R * 1.3) + '" ry="' + r2(R * 1.24) + '" fill="url(#sh' + id + ')"/>';
    o += strap(s, R, sw, id);
    // lugs
    var lx = sw / 2 + 0.5, lw = R * 0.15, ly = R * 1.13;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) {
      var xi = CX + d[0] * lx, yo = CY + d[1] * ly, yb = CY + d[1] * R * 0.45, w1 = lw * 0.8, w2 = lw * 1.7;
      o += '<path d="M' + r2(xi) + ',' + r2(yb) + 'L' + r2(xi) + ',' + r2(yo - d[1] * 4) + 'Q' + r2(xi) + ',' + r2(yo) + ' ' + r2(xi + d[0] * 4) + ',' + r2(yo) + 'L' + r2(xi + d[0] * (w1 - 4)) + ',' + r2(yo) + 'Q' + r2(xi + d[0] * w1) + ',' + r2(yo) + ' ' + r2(xi + d[0] * (w1 + 1.2)) + ',' + r2(yo - d[1] * 5) + 'L' + r2(xi + d[0] * w2) + ',' + r2(yb) + 'Z" fill="url(#lg' + id + ')" stroke="#000" stroke-opacity=".24" stroke-width=".8" stroke-linejoin="round"/>';
    });
    // crown and pushers
    var cwx = CX + R - 3, cwh = R * 0.2, cww = R * 0.135;
    o += '<rect x="' + r2(cwx) + '" y="' + r2(CY - cwh / 2) + '" width="' + r2(cww) + '" height="' + r2(cwh) + '" rx="2.500" fill="url(#cw' + id + ')" stroke="#000" stroke-opacity=".25" stroke-width=".7"/>';
    for (i = 0; i < 7; i++) o += '<rect x="' + r2(cwx + 4) + '" y="' + r2(CY - cwh / 2 + 2.5 + i * (cwh - 5) / 6.5) + '" width="' + r2(cww - 5) + '" height=".9" fill="#000" opacity=".3"/>';
    if (L.chrono) {
      [58, 122].forEach(function (deg) {
        var c = pt(deg, R + 5);
        o += '<rect x="' + r2(c[0] - 8) + '" y="' + r2(c[1] - 8.5) + '" width="16" height="17" rx="3" transform="rotate(' + (deg - 90) + ' ' + c[0] + ' ' + c[1] + ')" fill="url(#cw' + id + ')" stroke="#000" stroke-opacity=".25" stroke-width=".7"/>';
      });
    }
    // case
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(R) + '" fill="url(#cg' + id + ')" stroke="#000" stroke-opacity=".28" stroke-width=".8"/>';
    if (hasInsert) o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(R * 0.975) + '" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="' + r2(R * 0.04) + '" stroke-dasharray="1.600 2.200"/>';
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(R * 0.945) + '" fill="url(#cr' + id + ')"/>';
    q = pt(-80, R * 0.93); q2 = pt(-8, R * 0.93);
    o += '<path d="M' + q[0] + ',' + q[1] + 'A' + r2(R * 0.93) + ',' + r2(R * 0.93) + ' 0 0 1 ' + q2[0] + ',' + q2[1] + '" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.400" stroke-linecap="round"/>';
    if (hasInsert) {
      var ic = L.bezelColor || '#10131B', ri = R * 0.915, ro = R * 0.765, rm = (ri + ro) / 2, lightc = lum(ic) > 0.5 ? '#1C212C' : '#F1F3F6';
      o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(ri) + '" fill="' + ic + '"/>';
      if (L.bezel === 'dive') {
        for (i = 1; i < 60; i++) {
          a = i * 6; q = pt(a, ri - 5); q2 = pt(a, i % 5 === 0 ? ro + 6 : rm + 3);
          if (i % 5 === 0 && i % 10 !== 0) o += '<path d="M' + q[0] + ',' + q[1] + 'L' + q2[0] + ',' + q2[1] + '" stroke="' + lightc + '" stroke-width="2.600"/>';
          else if (i % 10 !== 0 && i < 15) o += '<path d="M' + q[0] + ',' + q[1] + 'L' + q2[0] + ',' + q2[1] + '" stroke="' + lightc + '" stroke-width="1.100"/>';
        }
        [10, 20, 30, 40, 50].forEach(function (n) {
          var c = pt(n * 6, rm);
          o += '<text x="' + c[0] + '" y="' + c[1] + '" transform="rotate(' + (n * 6) + ' ' + c[0] + ' ' + c[1] + ')" class="w-txt" font-size="' + r2(R * 0.09) + '" font-weight="500" fill="' + lightc + '" text-anchor="middle" dominant-baseline="central">' + n + '</text>';
        });
        q = pt(0, rm);
        o += '<path d="M' + r2(q[0] - R * 0.062) + ',' + r2(q[1] - R * 0.05) + 'L' + r2(q[0] + R * 0.062) + ',' + r2(q[1] - R * 0.05) + 'L' + q[0] + ',' + r2(q[1] + R * 0.055) + 'Z" fill="' + lightc + '"/><circle class="w-lume" cx="' + q[0] + '" cy="' + r2(q[1] - R * 0.016) + '" r="' + r2(R * 0.022) + '" fill="' + LUME_OFF + '"/>';
      } else {
        for (i = 1; i < 24; i++) {
          a = i * 15; var c2 = pt(a, rm);
          if (i % 2 === 0) o += '<text x="' + c2[0] + '" y="' + c2[1] + '" transform="rotate(' + a + ' ' + c2[0] + ' ' + c2[1] + ')" class="w-txt" font-size="' + r2(R * 0.086) + '" font-weight="500" fill="' + lightc + '" text-anchor="middle" dominant-baseline="central">' + i + '</text>';
          else o += '<circle cx="' + c2[0] + '" cy="' + c2[1] + '" r="' + r2(R * 0.013) + '" fill="' + lightc + '"/>';
        }
        q = pt(0, rm);
        o += '<path d="M' + r2(q[0] - R * 0.055) + ',' + r2(q[1] - R * 0.045) + 'L' + r2(q[0] + R * 0.055) + ',' + r2(q[1] - R * 0.045) + 'L' + q[0] + ',' + r2(q[1] + R * 0.05) + 'Z" fill="' + (L.accent || lightc) + '"/>';
      }
      // ceramic gloss, then the steel ring that holds the crystal
      q = pt(-100, rm); q2 = pt(-20, rm);
      o += '<path d="M' + q[0] + ',' + q[1] + 'A' + r2(rm) + ',' + r2(rm) + ' 0 0 1 ' + q2[0] + ',' + q2[1] + '" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="' + r2(ri - ro - 4) + '"/>';
      o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(ro) + '" fill="url(#cr' + id + ')"/>';
    }
    // dial
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(rd + 2.5) + '" fill="' + m[3] + '"/>';
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(rd) + '" fill="url(#dg' + id + ')"/>';
    if (L.finish === 'sunray') {
      for (i = 0; i < 72; i++) {
        a = i * 5; var v = Math.cos((a - 38) * Math.PI / 90), op = Math.abs(v) * (v > 0 ? 0.2 : 0.26);
        if (op < 0.015) continue;
        q = pt(a - 0.2, rd); q2 = pt(a + 5.2, rd);
        o += '<path d="M' + CX + ',' + CY + 'L' + q[0] + ',' + q[1] + 'L' + q2[0] + ',' + q2[1] + 'Z" fill="' + (v > 0 ? '#fff' : '#000') + '" opacity="' + r2(op) + '"/>';
      }
    }
    if (L.stars) {
      var seed = 7;
      for (i = 0; i < 80; i++) {
        seed = (seed * 9301 + 49297) % 233280; var ra = seed / 233280 * 360;
        seed = (seed * 9301 + 49297) % 233280; var rr = Math.sqrt(seed / 233280) * rd * 0.96;
        seed = (seed * 9301 + 49297) % 233280; var rs = 0.3 + seed / 233280 * 0.9;
        q = pt(ra, rr);
        o += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + r2(rs) + '" fill="' + (i % 6 === 0 ? '#F3D9A6' : '#DCE6FF') + '" opacity="' + r2(0.3 + rs / 2.4) + '"/>';
      }
    }
    // minute track
    var track = '';
    for (i = 0; i < 60; i++) {
      if (i % 5 === 0) continue;
      q = pt(i * 6, rd - 4.5); q2 = pt(i * 6, rd - (L.indices === 'dots' ? 10 : 8.5));
      track += 'M' + q[0] + ',' + q[1] + 'L' + q2[0] + ',' + q2[1];
    }
    if (L.indices !== 'stick') o += '<path d="' + track + '" stroke="' + ink + '" stroke-width=".8" opacity=".75"/>';

    // registers and moon
    var skip = {};
    if (L.date === 3) skip[3] = 1;
    if (L.date === 6) skip[6] = 1;
    if (L.chrono) { skip[3] = skip[6] = skip[9] = 1; }
    if (L.moon) skip[6] = 1;
    var subs = '';
    if (L.chrono) {
      var sc = L.subdial || shade(L.dial, darkDial ? 0.16 : -0.1), si = lum(sc) < 0.5 ? '#F4F5F7' : '#1C212C', sr = rd * 0.235;
      [[90, 30], [180, 12], [270, 60]].forEach(function (cfg, n) {
        var c = pt(cfg[0], rd * 0.5), t = '';
        subs += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + r2(sr + 1.2) + '" fill="#000" opacity=".3"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + r2(sr) + '" fill="' + sc + '"/>';
        [0.78, 0.56, 0.34].forEach(function (f) { subs += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + r2(sr * f) + '" fill="none" stroke="' + si + '" stroke-opacity=".09" stroke-width=".8"/>'; });
        for (var j = 0; j < 12; j++) {
          var aa = (j * 30 - 90) * Math.PI / 180, len = j % 3 === 0 ? 6.5 : 4;
          t += 'M' + r2(c[0] + Math.cos(aa) * (sr - 2)) + ',' + r2(c[1] + Math.sin(aa) * (sr - 2)) + 'L' + r2(c[0] + Math.cos(aa) * (sr - len)) + ',' + r2(c[1] + Math.sin(aa) * (sr - len));
        }
        subs += '<path d="' + t + '" stroke="' + si + '" stroke-width=".8" opacity=".85"/>';
        subs += '<g' + (n === 2 ? ' class="w-hand" data-hand="ss" data-cx="' + c[0] + '" data-cy="' + c[1] + '"' : '') + ' transform="rotate(0 ' + c[0] + ' ' + c[1] + ')"><path d="M' + c[0] + ',' + r2(c[1] + 4) + 'L' + c[0] + ',' + r2(c[1] - sr + 5) + '" stroke="' + si + '" stroke-width="1.300" stroke-linecap="round"/></g><circle cx="' + c[0] + '" cy="' + c[1] + '" r="2" fill="' + si + '"/>';
      });
    }
    if (L.moon) {
      var mc = pt(180, rd * 0.48), mr = rd * 0.2;
      subs += '<clipPath id="mc' + id + '"><circle cx="' + mc[0] + '" cy="' + mc[1] + '" r="' + r2(mr) + '"/></clipPath>';
      subs += '<g clip-path="url(#mc' + id + ')"><rect x="' + r2(mc[0] - mr) + '" y="' + r2(mc[1] - mr) + '" width="' + r2(mr * 2) + '" height="' + r2(mr * 2) + '" fill="#0B1538"/>';
      [[-0.6, -0.5], [0.55, -0.62], [0.7, 0.3], [-0.7, 0.45], [0.1, 0.72]].forEach(function (sp) { subs += '<circle cx="' + r2(mc[0] + sp[0] * mr) + '" cy="' + r2(mc[1] + sp[1] * mr) + '" r=".8" fill="#F3D9A6"/>'; });
      subs += '<circle cx="' + mc[0] + '" cy="' + mc[1] + '" r="' + r2(mr * 0.58) + '" fill="#F2E6C8"/><circle cx="' + r2(mc[0] - mr * 0.15) + '" cy="' + r2(mc[1] - mr * 0.12) + '" r="' + r2(mr * 0.12) + '" fill="#000" opacity=".06"/><circle class="w-moonshade" data-cx="' + mc[0] + '" data-r="' + r2(mr * 0.58) + '" cx="' + mc[0] + '" cy="' + mc[1] + '" r="' + r2(mr * 0.6) + '" fill="#0B1538"/></g>';
      subs += '<circle cx="' + mc[0] + '" cy="' + mc[1] + '" r="' + r2(mr) + '" fill="none" stroke="url(#ix' + id + ')" stroke-width="1.800"/>';
    }
    o += subs;

    // hour markers
    var lumeLayer = '';
    for (i = 0; i < 12; i++) {
      var hr = i === 0 ? 12 : i; a = i * 30;
      if (skip[hr]) continue;
      if (L.indices === 'dots') {
        q = pt(a, rd - 21);
        var rot = ' transform="rotate(' + a + ' ' + q[0] + ' ' + q[1] + ')"';
        if (i === 0) {
          o += '<path d="M' + r2(q[0] - 11) + ',' + r2(q[1] - 9) + 'L' + r2(q[0] + 11) + ',' + r2(q[1] - 9) + 'L' + q[0] + ',' + r2(q[1] + 12) + 'Z" transform="translate(1 1.800)" fill="#000" opacity=".3"/><path d="M' + r2(q[0] - 11) + ',' + r2(q[1] - 9) + 'L' + r2(q[0] + 11) + ',' + r2(q[1] - 9) + 'L' + q[0] + ',' + r2(q[1] + 12) + 'Z" fill="url(#ix' + id + ')"/>';
          lumeLayer += '<path class="w-lume" d="M' + r2(q[0] - 8) + ',' + r2(q[1] - 7.2) + 'L' + r2(q[0] + 8) + ',' + r2(q[1] - 7.2) + 'L' + q[0] + ',' + r2(q[1] + 8.4) + 'Z" fill="' + LUME_OFF + '"/>';
        } else if (i % 3 === 0) {
          o += '<rect x="' + r2(q[0] - 5.5) + '" y="' + r2(q[1] - 11.5) + '" width="11" height="23" rx="1.500"' + rot + ' fill="url(#ix' + id + ')" stroke="#000" stroke-opacity=".25" stroke-width=".5"/>';
          lumeLayer += '<rect class="w-lume" x="' + r2(q[0] - 3.7) + '" y="' + r2(q[1] - 9.7) + '" width="7.400" height="19.400" rx="1"' + rot + ' fill="' + LUME_OFF + '"/>';
        } else {
          o += '<circle cx="' + r2(q[0] + 0.8) + '" cy="' + r2(q[1] + 1.6) + '" r="8.400" fill="#000" opacity=".28"/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="8.400" fill="url(#ix' + id + ')"/>';
          lumeLayer += '<circle class="w-lume" cx="' + q[0] + '" cy="' + q[1] + '" r="6.600" fill="' + LUME_OFF + '"/>';
        }
      } else if (L.indices === 'numerals') {
        q = pt(a, rd - 21);
        o += '<text x="' + q[0] + '" y="' + q[1] + '" class="w-txt" font-size="' + r2(rd * 0.15) + '" font-weight="350" fill="' + idx + '" text-anchor="middle" dominant-baseline="central">' + hr + '</text>';
      } else if (L.indices === 'stick') {
        q = pt(a, rd - 6); q2 = pt(a, rd - (i % 3 === 0 ? 23 : 15));
        o += '<path d="M' + q[0] + ',' + q[1] + 'L' + q2[0] + ',' + q2[1] + '" stroke="' + idx + '" stroke-width="' + (i % 3 === 0 ? 2 : 1.1) + '" stroke-linecap="round"/>';
      } else {
        var bw = i === 0 ? 3.8 : 4.6, len2 = rd * 0.19;
        q = pt(a, rd - 9 - len2 / 2);
        (i === 0 ? [-3.6, 3.6] : [0]).forEach(function (dx) {
          var t2 = ' transform="rotate(' + a + ' ' + q[0] + ' ' + q[1] + ')"';
          o += '<g' + t2 + '><rect x="' + r2(q[0] - bw / 2 + dx + 0.9) + '" y="' + r2(q[1] - len2 / 2 + 1.6) + '" width="' + bw + '" height="' + r2(len2) + '" rx=".8" fill="#000" opacity=".26"/><rect x="' + r2(q[0] - bw / 2 + dx) + '" y="' + r2(q[1] - len2 / 2) + '" width="' + bw + '" height="' + r2(len2) + '" rx=".8" fill="url(#ix' + id + ')"/></g>';
        });
        if (L.lume) { q2 = pt(a, rd - 5); lumeLayer += '<circle class="w-lume" cx="' + q2[0] + '" cy="' + q2[1] + '" r="2.200" fill="' + LUME_OFF + '"/>'; }
      }
    }
    // date
    if (L.date) {
      q = pt(L.date * 30, rd * (L.date === 6 ? 0.7 : 0.72));
      var dw = rd * 0.19, dh = rd * 0.155;
      o += '<rect x="' + r2(q[0] - dw / 2 - 1.5) + '" y="' + r2(q[1] - dh / 2 - 1.5) + '" width="' + r2(dw + 3) + '" height="' + r2(dh + 3) + '" rx="2.500" fill="url(#ix' + id + ')"/><rect x="' + r2(q[0] - dw / 2) + '" y="' + r2(q[1] - dh / 2) + '" width="' + r2(dw) + '" height="' + r2(dh) + '" rx="1.200" fill="' + (darkDial ? '#0B0D12' : '#FCFCFA') + '"/>';
      o += '<text class="w-txt w-date" x="' + q[0] + '" y="' + r2(q[1] + 0.5) + '" font-size="' + r2(dh * 0.74) + '" font-weight="550" fill="' + (darkDial ? '#F4F5F7' : '#1C212C') + '" text-anchor="middle" dominant-baseline="central">' + new Date().getDate() + '</text>';
    }
    // signature
    var ly1 = CY - rd * (L.chrono ? 0.4 : 0.46), fs = rd * (L.chrono ? 0.064 : 0.074);
    if (!L.chrono) o += '<path transform="translate(' + CX + ' ' + r2(ly1 - fs * 2) + ') scale(' + r2(fs / 9.5) + ')" d="M0,-9C.9,-2.6 2.6,-.9 9,0C2.6,.9 .9,2.6 0,9C-.9,2.6 -2.6,.9 -9,0C-2.6,-.9 -.9,-2.6 0,-9Z" fill="' + (L.indexColor === 'gilt' ? '#CBA36B' : ink) + '"/>';
    o += '<text class="w-txt w-wide" x="' + CX + '" y="' + r2(ly1) + '" font-size="' + r2(fs) + '" font-weight="550" letter-spacing="' + r2(fs * 0.2) + '" fill="' + ink + '" text-anchor="middle">STAR TIME</text>';
    if (!L.chrono && !L.moon) {
      o += '<text class="w-txt" x="' + CX + '" y="' + r2(CY + rd * 0.42) + '" font-size="' + r2(fs * 0.66) + '" letter-spacing="' + r2(fs * 0.14) + '" fill="' + ink + '" opacity=".8" text-anchor="middle">' + esc((p.dialText || (p.movement === 'quartz' ? 'QUARTZ' : (p.movement === 'manual' ? 'HAND-WOUND' : 'AUTOMATIC')))) + '</text>';
      o += '<text class="w-txt" x="' + CX + '" y="' + r2(CY + rd * 0.42 + fs * 0.95) + '" font-size="' + r2(fs * 0.6) + '" letter-spacing="' + r2(fs * 0.1) + '" fill="' + (L.accent || ink) + '" opacity=".8" text-anchor="middle">' + p.wr + ' m</text>';
    }
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(rd) + '" fill="url(#rm' + id + ')" pointer-events="none"/>';
    o += '</g>'; // body

    o += '<g class="w-lume-layer">' + lumeLayer + '</g>';

    // hands
    var hc = L.handColor || 'steel', hs = L.hands || 'baton', wide = hs === 'sword' ? 6 : (hs === 'leaf' ? 4.6 : (hs === 'dauphine' ? 6.8 : 4.2));
    o += '<g class="w-hands">';
    if (L.gmt) {
      var gc = L.accent || '#E4572E';
      o += '<g class="w-hand" data-hand="g" transform="rotate(0 ' + CX + ' ' + CY + ')"><path d="M' + CX + ',' + r2(CY + 10) + 'L' + CX + ',' + r2(CY - rd + 22) + '" stroke="' + gc + '" stroke-width="2"/><path d="M' + CX + ',' + r2(CY - rd + 3) + 'L' + r2(CX + 8) + ',' + r2(CY - rd + 22) + 'L' + r2(CX - 8) + ',' + r2(CY - rd + 22) + 'Z" fill="' + gc + '"/></g>';
    }
    o += hand('h', hs, rd * 0.54, wide, hc, L.lume);
    o += hand('m', hs, rd * 0.84, wide * (hs === 'sword' ? 0.78 : 0.84), hc, L.lume);
    if (L.seconds !== false) {
      var scol = L.accent && !L.gmt ? L.accent : null;
      o += '<g class="w-hand" data-hand="' + (L.chrono ? 'c' : 's') + '" transform="rotate(0 ' + CX + ' ' + CY + ')"><path class="w-shadow" d="M' + (CX + 2) + ',' + r2(CY + rd * 0.22 + 4) + 'L' + (CX + 2) + ',' + r2(CY - rd * 0.9 + 4) + '" stroke="#000" stroke-opacity=".16" stroke-width="1.400"/><path d="M' + CX + ',' + r2(CY + rd * 0.22) + 'L' + CX + ',' + r2(CY - rd * 0.9) + '"' + (scol ? ' stroke="' + scol + '"' : ' class="w-hs w-hs-' + hc + '"') + ' stroke-width="1.200" stroke-linecap="round"/><rect x="' + r2(CX - 2.2) + '" y="' + r2(CY + rd * 0.09) + '" width="4.400" height="' + r2(rd * 0.14) + '" rx="2"' + (scol ? ' fill="' + scol + '"' : ' class="w-hm w-hm-' + hc + '"') + '/>';
      if (L.lume && L.indices === 'dots') o += '<circle cx="' + CX + '" cy="' + r2(CY - rd * 0.62) + '" r="4.800"' + (scol ? ' fill="' + scol + '"' : ' class="w-hm w-hm-' + hc + '"') + '/><circle class="w-lume" cx="' + CX + '" cy="' + r2(CY - rd * 0.62) + '" r="3.400" fill="' + LUME_OFF + '"/>';
      o += '</g>';
    }
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="5" class="w-hm w-hm-' + hc + '"/><circle cx="' + (CX - 1) + '" cy="' + (CY - 1) + '" r="1.800" fill="#fff" opacity=".45"/>';
    o += '</g>';
    // sapphire crystal: one soft reflection, clipped to the dial
    o += '<g class="w-glass" clip-path="url(#dc' + id + ')" pointer-events="none"><ellipse cx="' + r2(CX - rd * 0.42) + '" cy="' + r2(CY - rd * 0.62) + '" rx="' + r2(rd * 1.05) + '" ry="' + r2(rd * 0.62) + '" transform="rotate(-28 ' + CX + ' ' + CY + ')" fill="url(#gl' + id + ')"/></g>';

    if (opts.bare) return o;
    var vb = opts.view === 'stage' ? '0 50 400 500' : opts.view === 'tile' ? '30 70 340 460' : (opts.view === 'dial' ? '60 160 280 280' : (opts.viewBox || '0 0 400 600'));
    return '<svg class="watch' + (opts.cls ? ' ' + opts.cls : '') + '" data-watch viewBox="' + vb + '" role="img" aria-label="' + esc(opts.label || (p.name + ', ' + p.variant)) + '"' + (opts.intro ? ' data-intro="1"' : '') + ' preserveAspectRatio="xMidYMid ' + (opts.slice ? 'slice' : 'meet') + '">' + o + '</svg>';
  }

  /* ---------- case back with engraving preview ---------- */
  function caseback(p, text) {
    var id = ++uid, k = Math.max(0.8, Math.min(1.08, p.size / 40)), R = 128 * k, m = METALS[p.look.case] || METALS.steel;
    var s = ST.strapById(p.strap), sw = R * 1.02, lx = sw / 2 + 0.5, lw = R * 0.155, ly = R * 1.17, o = '';
    o += '<defs>' + grad('cg' + id, 1, 0, 0, 1, [[0, m[0]], [0.2, m[1]], [0.4, m[0]], [0.62, m[2]], [0.82, m[1]], [1, m[3]]]);
    o += '<path id="tp' + id + '" d="M' + (CX - R * 0.78) + ',' + CY + 'A' + R * 0.78 + ',' + R * 0.78 + ' 0 1 1 ' + (CX + R * 0.78) + ',' + CY + 'A' + R * 0.78 + ',' + R * 0.78 + ' 0 1 1 ' + (CX - R * 0.78) + ',' + CY + '"/></defs>';
    var inner = { type: s.type, color: shade(s.color, -0.2) };
    o += strap(inner, R, sw, id);
    o += '<rect x="' + r2(CX - lx - lw) + '" y="' + r2(CY - ly) + '" width="' + r2(lw) + '" height="' + r2(ly * 2) + '" rx="' + r2(lw * 0.45) + '" fill="url(#cg' + id + ')"/><rect x="' + r2(CX + lx) + '" y="' + r2(CY - ly) + '" width="' + r2(lw) + '" height="' + r2(ly * 2) + '" rx="' + r2(lw * 0.45) + '" fill="url(#cg' + id + ')"/>';
    o += '<rect x="' + r2(CX - R - R * 0.14 + 2) + '" y="' + r2(CY - R * 0.105) + '" width="' + r2(R * 0.14) + '" height="' + r2(R * 0.21) + '" rx="3" fill="url(#cg' + id + ')"/>';
    o += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r2(R) + '" fill="url(#cg' + id + ')"/><circle cx="' + CX + '" cy="' + CY + '" r="' + r2(R * 0.9) + '" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/><circle cx="' + CX + '" cy="' + CY + '" r="' + r2(R * 0.66) + '" fill="#fff" fill-opacity=".14" stroke="#000" stroke-opacity=".16"/>';
    for (var i = 0; i < 6; i++) { var q = pt(i * 60 + 30, R * 0.955); o += '<rect x="' + r2(q[0] - 7) + '" y="' + r2(q[1] - 3.5) + '" width="14" height="7" rx="2" transform="rotate(' + (i * 60 + 30) + ' ' + q[0] + ' ' + q[1] + ')" fill="#000" opacity=".2"/>'; }
    var ring = 'STAR TIME  •  ' + (p.movement === 'quartz' ? 'QUARTZ' : (p.movement === 'manual' ? 'HAND-WOUND' : 'AUTOMATIC')) + '  •  ' + p.wr + ' M  •  SAPPHIRE CRYSTAL  •  STAINLESS STEEL  •  ';
    o += '<text class="w-txt w-wide" font-size="' + r2(R * 0.078) + '" font-weight="600" letter-spacing="1.5" fill="#000" fill-opacity=".62"><textPath href="#tp' + id + '" textLength="' + r2(2 * Math.PI * R * 0.78 - 6) + '">' + ring + '</textPath></text>';
    var lines = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 2);
    if (lines.length) {
      lines.forEach(function (l, n) {
        o += '<text class="w-txt w-engrave" x="' + CX + '" y="' + r2(CY + (lines.length === 1 ? 0 : (n === 0 ? -R * 0.11 : R * 0.13))) + '" font-size="' + r2(R * 0.135) + '" font-weight="500" fill="#000" fill-opacity=".7" text-anchor="middle" dominant-baseline="central">' + esc(l.slice(0, 16)) + '</text>';
      });
    } else {
      o += '<path transform="translate(' + CX + ' ' + CY + ') scale(' + r2(R / 26) + ')" d="M0,-9C.9,-2.6 2.6,-.9 9,0C2.6,.9 .9,2.6 0,9C-.9,2.6 -2.6,.9 -9,0C-2.6,-.9 -.9,-2.6 0,-9Z" fill="#000" fill-opacity=".5"/>';
    }
    return '<svg class="watch watch-back" viewBox="0 50 400 500" role="img" aria-label="' + esc(p.name) + ' case back' + (lines.length ? ', engraved ' + esc(lines.join(' ')) : '') + '">' + o + '</svg>';
  }

  /* ---------- time ---------- */
  var introStart = 0;
  function moonAge(now) { var syn = 29.530588853; var d = (now - Date.UTC(2000, 0, 6, 18, 14)) / 864e5; return ((d % syn) + syn) % syn; }
  function setHand(el, deg) {
    var cx = el.getAttribute('data-cx') || CX, cy = el.getAttribute('data-cy') || CY;
    el.setAttribute('transform', 'rotate(' + r2(deg) + ' ' + cx + ' ' + cy + ')');
  }
  function tick() {
    var now = new Date(), ms = now.getMilliseconds();
    var s = now.getSeconds() + Math.floor(ms / 125) / 8; // 8 beats a second, like a 28,800 vph movement
    var mn = now.getMinutes() + s / 60, h = (now.getHours() % 12) + mn / 60;
    var A = { h: h * 30, m: mn * 6, s: s * 6, ss: s * 6, c: 0, g: (now.getUTCHours() + now.getUTCMinutes() / 60) * 15 };
    var hands = document.querySelectorAll('.w-hand'), i, el, svg, k, t, e;
    for (i = 0; i < hands.length; i++) {
      el = hands[i]; k = el.getAttribute('data-hand'); var deg = A[k];
      svg = el.ownerSVGElement;
      if (svg && svg.hasAttribute('data-intro')) {
        if (!introStart) introStart = performance.now();
        t = Math.min(1, (performance.now() - introStart) / 1900); e = 1 - Math.pow(1 - t, 4);
        var from = { h: 305, m: 60, s: 210, ss: 0, c: 0, g: 40 }[k];
        var delta = ((deg - from) % 360 + 360) % 360;
        deg = from + delta * e;
        if (t >= 1 && i === hands.length - 1) { document.querySelectorAll('[data-intro]').forEach(function (n) { n.removeAttribute('data-intro'); }); }
      }
      setHand(el, deg);
    }
    var age = moonAge(now.getTime()), half = 14.7652944;
    document.querySelectorAll('.w-moonshade').forEach(function (n) {
      var r = +n.getAttribute('data-r'), cx = +n.getAttribute('data-cx');
      var dx = age <= half ? -(age / half) * 2.1 * r : (2.1 * r - ((age - half) / half) * 2.1 * r);
      n.setAttribute('cx', r2(cx + dx));
    });
  }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var last = -1;
  function loop() {
    var step = Math.floor(Date.now() / (reduce ? 1000 : 125));
    if (step !== last || document.querySelector('[data-intro]')) { last = step; tick(); }
    requestAnimationFrame(loop);
  }

  ST.watch = { render: render, caseback: caseback, tick: tick, start: function () { if (reduce) document.querySelectorAll('[data-intro]').forEach(function (n) { n.removeAttribute('data-intro'); }); tick(); requestAnimationFrame(loop); }, moonAge: moonAge, shade: shade };
})();
