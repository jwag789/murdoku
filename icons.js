/* Murdoku — flat floor-plan icons for the scenery.
   One 24x24 glyph per prop, drawn the way the real game draws them: dark
   outline, warm flat fill, seen from above. Colours come from CSS variables
   so the set shifts with the theme instead of being repainted here. */
(function (root) {
  'use strict';

  var W = 'var(--ic-wood)', C = 'var(--ic-cream)', G = 'var(--ic-green)',
      S = 'var(--ic-stone)', D = 'var(--ic-dark)', R = 'var(--ic-warm)',
      N = 'none';

  function svg(body) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>'; }
  function r(x, y, w, h, rd, f) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
      '" rx="' + rd + '" fill="' + f + '"/>';
  }
  function c(cx, cy, rad, f) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '" fill="' + f + '"/>';
  }
  function p(d, f) { return '<path d="' + d + '" fill="' + (f || N) + '"/>'; }
  function e(cx, cy, rx, ry, f) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"/>';
  }
  function line(x1, y1, x2, y2) {
    return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" fill="none"/>';
  }

  var ICONS = {
    /* ---- seats and soft things: a person can be here ---- */
    chair: svg(r(6, 9, 12, 10, 1.5, W) + r(5, 5.5, 14, 3.5, 1.2, D) + line(9, 12, 9, 17) + line(15, 12, 15, 17)),
    armchair: svg(r(4, 6, 16, 13, 2.5, W) + r(4, 6, 16, 4, 2, D) +
      r(4, 10, 3.5, 9, 1.5, D) + r(16.5, 10, 3.5, 9, 1.5, D) + r(8.5, 11, 7, 7, 1.5, C)),
    bench: svg(r(2.5, 8, 19, 8, 1.5, W) + line(2.5, 11, 21.5, 11) + line(2.5, 13.5, 21.5, 13.5) +
      r(4, 16, 2.5, 3, .8, D) + r(17.5, 16, 2.5, 3, .8, D)),
    stool: svg(c(12, 11, 6, W) + c(12, 11, 3, C) + line(7.5, 15.5, 6, 19) + line(16.5, 15.5, 18, 19) + line(12, 17, 12, 20)),
    carpet: svg(r(3, 5, 18, 14, 1, R) + r(5.5, 7.5, 13, 9, .5, C) + line(8, 7.5, 8, 16.5) + line(16, 7.5, 16, 16.5)),
    rug: svg(e(12, 12, 9, 6.5, R) + e(12, 12, 5.5, 3.5, C) +
      line(3, 12, 1.5, 12) + line(21, 12, 22.5, 12) + line(12, 5.5, 12, 4) + line(12, 18.5, 12, 20)),
    bed: svg(r(4, 3, 16, 18, 2, C) + r(5.5, 4.5, 13, 5, 1.2, W) + r(4, 11, 16, 10, 1.5, R) + line(4, 15, 20, 15)),
    lounger: svg(p('M4 19h16a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1H8L4 8.5V19z', C) +
      p('M4 8.5 8 14', N) + line(7, 19, 7, 21) + line(18, 19, 18, 21)),
    boat: svg(p('M3 12c3-4.5 15-4.5 18 0-3 6-15 6-18 0z', W) + p('M12 7.8V16.2', N) + e(12, 12, 4.5, 2, C))
  };

  /* ---- greenery ---- */
  ICONS.tree = svg(c(12, 10.5, 7.5, G) + c(9, 9, 2.6, N) + c(14.5, 8.5, 2.2, N) + c(12, 13, 2.4, N) +
    r(10.8, 17.5, 2.4, 4, .6, D));
  ICONS.shrub = svg(c(8.5, 13, 4.5, G) + c(15.5, 13, 4.5, G) + c(12, 9.5, 5, G) + line(12, 14, 12, 19));
  ICONS.plant = svg(p('M8.5 11h7l-1 8.5h-5z', R) + p('M12 11c0-3-2.5-4.5-4.5-4 0 2.5 2 4 4.5 4z', G) +
    p('M12 11c0-3.5 2.5-5 4.5-4.5 0 2.8-2 4.5-4.5 4.5z', G) + line(8, 11, 16, 11));
  ICONS.flowers = svg(c(7.5, 8, 2.4, R) + c(12, 6, 2.4, C) + c(16.5, 8.5, 2.4, R) +
    line(7.5, 10.4, 10.5, 19) + line(12, 8.4, 12, 19) + line(16.5, 10.9, 13.5, 19) + line(9, 19, 15, 19));
  ICONS.firewood = svg(c(7.5, 14.5, 3.6, D) + c(16.5, 14.5, 3.6, D) + c(12, 8.5, 3.6, D) +
    c(7.5, 14.5, 1.2, C) + c(16.5, 14.5, 1.2, C) + c(12, 8.5, 1.2, C));

  /* ---- stone and water ---- */
  ICONS.boulder = svg(p('M4 17c-1-4 2-9 6.5-9.5C15 7 20 10 20 15c0 2-1.5 3-4 3H6.5C5 18 4.2 17.8 4 17z', S) +
    p('M9 9.5 12 13l-2.5 3', N));
  ICONS.fountain = svg(c(12, 13, 8.5, S) + c(12, 13, 5.5, C) + c(12, 13, 2, S) +
    line(12, 11, 12, 5.5) + p('M12 5.5c-2 0-3 1-3 2.2M12 5.5c2 0 3 1 3 2.2', N));
  ICONS.statue = svg(r(7, 18, 10, 3.5, .8, S) + r(9.5, 14, 5, 4, .8, S) +
    p('M12 14V8.5', N) + c(12, 6, 2.6, C) + p('M9 11.5 12 9l3 2.5', N));
  ICONS.vase = svg(p('M9.5 6h5l-.8 3.5c2 1.5 2.8 4 2.3 6.5-.5 2.5-2 3.5-4 3.5s-3.5-1-4-3.5c-.5-2.5.3-5 2.3-6.5z', R) +
    line(9, 9.5, 15, 9.5));

  /* ---- furniture ---- */
  ICONS.table = svg(r(3.5, 6.5, 17, 11, 1.5, W) + r(5.5, 8.5, 13, 7, 1, C) +
    line(5, 17.5, 5, 20) + line(19, 17.5, 19, 20));
  ICONS.desk = svg(r(2.5, 7, 19, 10, 1.2, W) + r(13.5, 9, 6, 6, .8, C) +
    line(13.5, 12, 19.5, 12) + c(16.5, 10.5, .7, D) + c(16.5, 13.5, .7, D) + line(4, 17, 4, 20));
  ICONS.shelf = svg(r(4, 3.5, 16, 17, 1, W) + line(4, 9.5, 20, 9.5) + line(4, 15, 20, 15) +
    r(5.5, 5, 2, 4, .4, R) + r(8, 5.5, 2, 3.5, .4, C) + r(5.5, 11, 2.5, 3.5, .4, C) + r(15, 16.5, 3.5, 3.5, .4, R));
  ICONS.box = svg(r(4, 6, 16, 13, 1, W) + line(12, 6, 12, 19) + line(4, 10.5, 20, 10.5) +
    p('M9.5 6.5 12 10l2.5-3.5', N));
  ICONS.barrel = svg(r(6.5, 3.5, 11, 17, 3, W) + line(6.5, 8.5, 17.5, 8.5) + line(6.5, 15.5, 17.5, 15.5) +
    e(12, 3.5, 5.5, 1.6, C));
  ICONS.suitcase = svg(r(3.5, 7, 17, 11, 1.5, D) + p('M9 7V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7', N) +
    line(3.5, 12.5, 20.5, 12.5) + r(10.5, 11, 3, 3, .5, C));
  ICONS.cooler = svg(r(3.5, 8, 17, 10.5, 1.5, G) + r(2.5, 5.5, 19, 3.5, 1.2, C) +
    r(10, 3.5, 4, 2.2, .8, D) + line(3.5, 14, 20.5, 14));
  ICONS.sack = svg(p('M8 8c-1.5 3-2 7-1 9.5.6 1.6 2 2.5 5 2.5s4.4-.9 5-2.5c1-2.5.5-6.5-1-9.5z', C) +
    p('M8 8c1-1.5 1.5-2.5 4-2.5S15 6.5 16 8z', W) + line(9.5, 12.5, 14.5, 12.5));
  ICONS.trolley = svg(r(4, 5, 16, 9, 1, W) + line(4, 9.5, 20, 9.5) + c(7.5, 18, 2.4, D) + c(16.5, 18, 2.4, D) +
    line(4, 14, 20, 14));
  ICONS.lamp = svg(p('M7 12l3-6h4l3 6z', C) + line(12, 12, 12, 18.5) + e(12, 19.5, 4, 1.6, D));
  ICONS.clock = svg(c(12, 12, 8.5, C) + c(12, 12, 6.5, N) + line(12, 12, 12, 7.5) + line(12, 12, 15.5, 14) + c(12, 12, .9, D));

  /* ---- fire, kitchen, leisure ---- */
  ICONS.fireplace = svg(r(3, 5, 18, 15, 1, S) + p('M7 20v-7a5 5 0 0 1 10 0v7z', D) +
    p('M12 18c-1.6 0-2.6-1.1-2.6-2.4 0-1.6 1.6-2.2 1.6-3.8 1.6.7 3.6 2.2 3.6 3.9 0 1.3-1 2.3-2.6 2.3z', R));
  ICONS.campfire = svg(p('M4.5 18.5 19.5 15M19.5 18.5 4.5 15', N) +
    p('M12 14.5c-2.2 0-3.6-1.5-3.6-3.3 0-2.3 2.3-3.1 2.3-5.4 2.3 1 5 3.1 5 5.5 0 1.8-1.5 3.2-3.7 3.2z', R));
  ICONS.oven = svg(r(3.5, 3.5, 17, 17, 1.5, S) + r(5.5, 10.5, 13, 8, 1, D) + line(5.5, 13, 18.5, 13) +
    c(8, 6.8, 1.7, C) + c(16, 6.8, 1.7, C));
  ICONS.mixer = svg(p('M5 20h10a1 1 0 0 0 1-1v-4H4v4a1 1 0 0 0 1 1z', C) + r(3, 4, 5, 11, 1.2, S) +
    p('M8 6h9a2 2 0 0 1 2 2v2', N) + line(10, 15, 10, 19));
  ICONS.piano = svg(p('M4 20V7a2 2 0 0 1 2-2h7c5 0 7 3 7 6.5S17 18 13 18H8v2z', D) +
    r(4, 15, 10, 5, .6, C) + line(6.5, 15, 6.5, 20) + line(9, 15, 9, 20) + line(11.5, 15, 11.5, 20));
  ICONS.tv = svg(r(2.5, 5, 19, 12, 1.2, D) + r(4.5, 7, 15, 8, .6, S) + line(9, 20, 15, 20) + line(12, 17, 12, 20));
  ICONS.easel = svg(p('M12 20 6 6M12 20l6-14M5 4h14', N) + r(6.5, 5.5, 11, 8.5, .6, C) + line(7.5, 13, 16.5, 13));
  ICONS.globe = svg(c(12, 10, 6.5, G) + e(12, 10, 2.6, 6.5, N) + line(5.5, 10, 18.5, 10) +
    line(12, 16.5, 12, 19) + line(8.5, 20, 15.5, 20));
  ICONS.telescope = svg(p('M5 13.5 17.5 6l2.5 4-12.5 7.5z', S) + line(9, 16, 7, 21) + line(12, 15, 14, 21) + line(10, 19, 13, 19));
  ICONS.skis = svg(p('M8 21V6a2 2 0 0 1 4 0v15M14 21V6a2 2 0 0 1 4 0v15', W) + line(8, 11, 12, 11) + line(14, 11, 18, 11));
  ICONS.parasol = svg(p('M3 12a9 9 0 0 1 18 0z', R) + p('M3 12c3-2.5 6 2.5 9 0s6 2.5 9 0', N) +
    line(12, 12, 12, 20) + line(10, 20, 14, 20));
  ICONS.tent = svg(p('M2.5 19 12 4l9.5 15z', G) + p('M12 19V4M8.5 19 12 13l3.5 6z', N));

  root.MURDOKU_ICONS = ICONS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
