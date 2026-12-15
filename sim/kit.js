/* FENOMENAL simülasyonları: deney motoru ve çizim yardımcıları (sim.js'ten sonra yüklenir).
   SIM.ekle(id, { s: [sekme...], q: [[soru, [doğru, yanlış, yanlış, yanlış], açıklama]...] })   doğru şık HEP İLK yazılır, ekranda karışır.
   Sekme türleri:
   deney : { ad, g: giriş, gorev: 'yapılacak', ayar: [...], dugme: [...], ilk: {durum}, ciz: function (d) → svg, adim: function (d, dt) → hareket sürüyor mu,
             surekli: true, olc: function (d) → [[ad, değer]], kayit: { s: [sütun], f: function (d) → [değer] | 'uyarı', min: 3, g: {grafik} }, ok: function (d, kayıtlar) → bool, son: 'çıkarım' }
     ayar: ['kay', anahtar, ad, en az, en çok, adım, değer, birim] · ['sec', anahtar, ad, [[değer, yazı]], değer] · ['ac', anahtar, ad, true|false]
     dugme: [ad, function (d) {}]   (ana düğme ilk sıradaki)
   ayir  : { ad, g, kutu: [ad...], oge: [[ad, kutu no, neden]...] }
   sirala: { ad, g, oge: [doğru sırayla], son }
   kesfet: { ad, g, ciz: function () → svg, p: [[ad, görev, numara x, y, hedef x, y]...] } */
(function (root) {
  var S = root.SIM, $ = S.$, esc = S.esc, TANIM = {};
  S.ekle = function (id, t) { TANIM[id] = t; };
  /* Sahnede elle tutulan yerler: SIM.tut(id, { sekme no: function (d) → [[ayar anahtarı, x, y, function (x, y) → yeni değer, yarıçap]] })
     ya da sekmenin kendi tut'u. Öğe nesne de olabilir: { k, x, y, r, gizli, cek: function (x, y, ilk), birak: function (x, y), dokun: function () } */
  var TUT = {}; S.tut = function (id, t) { TUT[id] = t; }; S.TANIM = TANIM; S.K = []; S.TUR = {};

  /* ---------- çizim ---------- */
  var Z = S.ciz = {};
  function n(v) { return typeof v === 'number' ? Math.round(v * 100) / 100 : v; }
  Z.R = function (x, y, w, h, f, r, e) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(Math.max(0, w)) + '" height="' + n(Math.max(0, h)) + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : '') + ' ' + (e || '') + '/>'; };
  Z.C = function (x, y, r, f, e) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(Math.max(0, r)) + '" fill="' + f + '" ' + (e || '') + '/>'; };
  Z.E = function (x, y, a, b, f, e) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(Math.max(0, a)) + '" ry="' + n(Math.max(0, b)) + '" fill="' + f + '" ' + (e || '') + '/>'; };
  Z.P = function (d, s, w, f, e) { return '<path d="' + d + '" stroke="' + (s || 'none') + '" stroke-width="' + (w || 0) + '" fill="' + (f || 'none') + '" stroke-linecap="round" stroke-linejoin="round" ' + (e || '') + '/>'; };
  Z.L = function (a, b, c, d, s, w, e) { return Z.P('M' + n(a) + ' ' + n(b) + 'L' + n(c) + ' ' + n(d), s, w, '', e); };
  Z.T = function (x, y, t, b, f, a, e) { return '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + (b || 16) + '" fill="' + (f || '#14243a') + '" text-anchor="' + (a || 'middle') + '" font-weight="700" ' + (e || '') + '>' + esc(t) + '</text>'; };
  /* okunur etiket: beyaz zeminli yazı */
  Z.Y = function (x, y, t, b, f) { b = b || 15; var w = String(t).length * b * .58 + 14; return Z.R(x - w / 2, y - b, w, b * 1.5, '#fff', 6, 'fill-opacity=".92"') + Z.T(x, y + b * .12, t, b, f); };
  Z.G = function (x, y, ic, o, aci) { return '<g transform="translate(' + n(x) + ' ' + n(y) + ')' + (aci ? ' rotate(' + n(aci) + ')' : '') + (o && o !== 1 ? ' scale(' + n(o) + ')' : '') + '">' + ic + '</g>'; };
  Z.ok = function (x1, y1, x2, y2, r, w) { var a = Math.atan2(y2 - y1, x2 - x1), u = Math.hypot(x2 - x1, y2 - y1), b = (w || 5) * 2.6; if (u < 2) return ''; b = Math.min(b, u); var gx = x2 - Math.cos(a) * b, gy = y2 - Math.sin(a) * b; return Z.L(x1, y1, gx, gy, r, w || 5) + Z.P('M' + n(x2) + ' ' + n(y2) + 'L' + n(gx - Math.sin(a) * b * .6) + ' ' + n(gy + Math.cos(a) * b * .6) + 'L' + n(gx + Math.sin(a) * b * .6) + ' ' + n(gy - Math.cos(a) * b * .6) + 'Z', r, 1, r); };
  Z.golge = function (x, y, w, o) { return Z.E(x, y, w, w * .13, 'url(#g-golge)', 'opacity="' + (o || .5) + '"'); };
  /* ışıklı küre: düz renk + kenar gölgesi + parlama */
  Z.kure = function (x, y, r, f, e) { return Z.C(x, y, r, f, e) + Z.C(x, y, r, 'url(#g-hacim)'); };
  Z.lab = function (w, h, m) { w = w || 640; h = h || 440; m = m || h - 46; var s = Z.R(0, 0, w, m, 'url(#g-lab)'), i; s += Z.P('M0 ' + m * .62 + 'H' + w, '#cfdcea', 1.5) + Z.R(0, m * .62, w, m * .38, '#dfe8f2', 0, 'fill-opacity=".45"'); for (i = 1; i < w / 80; i++) s += Z.L(i * 80, m * .62, i * 80, m, '#cfdcea', 1); s += Z.R(0, m, w, h - m, 'url(#g-masa)') + Z.R(0, m, w, 6, '#efd0a4') + Z.R(0, m + 6, w, 3, '#8f6437', 0, 'fill-opacity=".45"'); for (i = 0; i < 5; i++) s += Z.P('M' + (i * 150 - 40) + ' ' + (m + 16 + i % 3 * 8) + 'q60-5 120 1t90-1', '#8f6437', 1.2, '', 'stroke-opacity=".35"'); return s; };
  Z.gece = function (w, h) { w = w || 640; h = h || 440; var s = Z.R(0, 0, w, h, 'url(#g-gece)') + Z.P('M0 ' + h * .72 + 'Q' + w * .35 + ' ' + h * .5 + ' ' + w + ' ' + h * .12, '#8fa4d8', h * .2, '', 'stroke-opacity=".05"') + Z.P('M0 ' + h * .72 + 'Q' + w * .35 + ' ' + h * .5 + ' ' + w + ' ' + h * .12, '#c3cdf0', h * .08, '', 'stroke-opacity=".05"'); for (var i = 0; i < 110; i++) { var r = .5 + i % 4 * .4; s += Z.C(i * 137.5 % w, i * 71.3 % h, r, ['#fff', '#cfe0ff', '#ffe9c9'][i % 3], 'fill-opacity="' + (.3 + i % 5 * .14) + '"'); if (i % 23 === 0) s += Z.P('M' + (i * 137.5 % w - 5) + ' ' + i * 71.3 % h + 'h10m-5-5v10', '#fff', .8, '', 'stroke-opacity=".7"'); } return s; };
  Z.bulut = function (x, y, b, o) { return Z.G(x, y, Z.P('M-46 14a16 16 0 01-2-31 22 22 0 0138-14 26 26 0 0146 8 18 18 0 014 37z', '', 0, '#fff', 'fill-opacity="' + (o || .9) + '"') + Z.P('M-46 14a16 16 0 01-12-9q52 8 100-3a18 18 0 01-2 12z', '', 0, '#b9cbe0', 'fill-opacity=".55"'), b || 1); };
  Z.cim = function (w, h, m) { w = w || 640; h = h || 440; m = m || h - 80; var s = Z.R(0, 0, w, h, 'url(#g-gok)') + Z.bulut(w * .16, m * .2, .8, .75) + Z.bulut(w * .8, m * .32, .6, .6) + Z.P('M0 ' + m + 'V' + (m - 26) + 'Q' + w * .18 + ' ' + (m - 62) + ' ' + w * .38 + ' ' + (m - 28) + 'T' + w * .72 + ' ' + (m - 34) + 'T' + w + ' ' + (m - 30) + 'V' + m + 'Z', '', 0, '#8fbf8a', 'fill-opacity=".7"') + Z.R(0, m, w, h - m, 'url(#g-cim)'); for (var i = 0; i < w / 14; i++) { var x = i * 53.7 % w, y = m + 8 + i * 31.1 % Math.max(6, h - m - 8); s += Z.P('M' + x + ' ' + y + 'q-1-5-3-7m3 7q1-6 0-9m0 9q2-5 4-6', i % 2 ? '#3c7d31' : '#8fd06c', 1.2, '', 'stroke-opacity=".7"'); } return s; };
  Z.alev = function (x, y, b, t) { var k = 1 + .06 * Math.sin((t || 0) * 11), e = 2.5 * Math.sin((t || 0) * 7), g = 1.5 * Math.sin((t || 0) * 13 + 1); return b <= 0 ? '' : Z.G(x, y, Z.C(0, -24, 44, 'url(#g-isik)', 'opacity=".5"') + Z.P('M0 0C-15 0-19-15-10-27C-8-19-4-21-4-30C' + (-2 + e) + '-42 ' + (4 + e) + '-48 ' + (3 + e) + '-56C16-42 22-14 12-4C9-1 5 0 0 0Z', '', 0, 'url(#g-alev)', 'fill-opacity=".92"') + Z.P('M0-1C-10-1-12-13-5-22C-3-16 0-19 ' + g + '-34C12-22 13-2 0-1Z', '', 0, '#ffe27a', 'fill-opacity=".95"') + Z.P('M0-1C-6-1-7-8-2-14C1-11 2-13 2-17C7-11 7-1 0-1Z', '', 0, '#7cc4f5', 'fill-opacity=".75"'), b * k); };
  Z.ocak = function (x, y, b, t) { return Z.golge(x, y + 45, 46) + Z.P('M' + (x - 34) + ' ' + (y + 44) + 'q2-10 26-12v-30h16v30q24 2 26 12z', '#2b394c', 1.5, 'url(#g-metal)') + Z.R(x - 11, y + 6, 22, 7, '#54657c', 2) + Z.C(x + 11, y + 22, 4, '#c4281f') + Z.alev(x, y + 2, b, t); };
  Z.sacayak = function (x, y, w) { return Z.R(x - w / 2, y, w, 6, '#55657b', 3) + Z.L(x - w / 2 + 8, y + 5, x - w / 2 - 8, y + 104, '#55657b', 6) + Z.L(x + w / 2 - 8, y + 5, x + w / 2 + 8, y + 104, '#55657b', 6); };
  /* x,y: tabanın sol altı; d: doluluk 0-1 */
  Z.beher = function (x, y, w, h, d, r, ic) { var ys = y - h * d, s = Z.golge(x + w / 2, y + 2, w * .62) + Z.R(x, y - h, w, h, 'url(#g-cam)', 9); if (d > .03) s += Z.P('M' + (x + 3) + ' ' + n(ys) + 'h' + (w - 6) + 'v' + n(Math.max(0, h * d - 10)) + 'a8 8 0 01-8 8h-' + (w - 22) + 'a8 8 0 01-8-8z', '', 0, r || 'url(#g-su)', 'fill-opacity=".8"') + Z.E(x + w / 2, ys, w / 2 - 3, Math.min(5, w * .05), '#fff', 'fill-opacity=".35"'); s += ic || ''; if (h >= 70) for (var i = 1; i < 5; i++) s += Z.L(x + w - 5, y - h * i / 5, x + w - (i % 2 ? 14 : 20), y - h * i / 5, '#6d87a6', 1.4, 'stroke-opacity=".7"'); return s + Z.R(x + w * .09, y - h + 10, Math.max(3, w * .06), Math.max(0, h - 26), '#fff', 4, 'fill-opacity=".5"') + Z.P('M' + (x - 6) + ' ' + (y - h - 2) + 'q4 0 6 4v' + (h - 11) + 'a9 9 0 009 9h' + (w - 18) + 'a9 9 0 009-9v-' + (h - 11) + 'q2-4 6-4', '#7f9ab8', 3) + Z.E(x + w / 2, y - h, w / 2, Math.min(4, w * .04), 'none', 'stroke="#a9bfd8" stroke-width="1.5"'); };
  Z.termo = function (x, y, h, v, a, b) { var o = Math.max(0, Math.min(1, (v - a) / (b - a))), s = Z.R(x - 8, y - h, 16, h, '#fff', 8, 'stroke="#7f9ab8" stroke-width="2"') + Z.C(x, y + 6, 14, '#fff', 'stroke="#7f9ab8" stroke-width="2"') + Z.C(x, y + 6, 10, '#d3261c') + Z.R(x - 3.5, y - (h - 16) * o - 4, 7, (h - 16) * o + 8, '#d3261c', 3); for (var i = 0; i <= 10; i++) s += Z.L(x + 8, y - 4 - (h - 16) * i / 10, x + (i % 5 ? 12 : 16), y - 4 - (h - 16) * i / 10, '#54657c', 1.5); return s; };
  Z.ampul = function (x, y, p, b) { p = Math.max(0, Math.min(1, p)); var y1 = p > .01; return Z.G(x, y, (y1 ? Z.C(0, -36, 30 + 54 * p, 'url(#g-isik)', 'opacity="' + n(.35 + p * .65) + '"') : '') + Z.P('M-9-9C-9-21-23-25-23-41A23 23 0 0123-41C23-25 9-21 9-9Z', '#8a9bb2', 1.8, y1 ? 'rgb(255,' + Math.round(226 + 22 * p) + ',' + Math.round(170 - 40 * p) + ')' : 'url(#g-cam)', y1 ? 'fill-opacity="' + n(.55 + p * .4) + '"' : '') + Z.P('M-3-9v-14M3-9v-14', '#8a97a8', 1.4) + Z.P('M-3-23l-6-13M3-23l6-13', '#8a97a8', 1.4) + Z.P('M-9-36q2.200-6 4.500 0t4.500 0 4.500 0 4.500 0', y1 ? (p > .5 ? '#fff' : '#ff8a1f') : '#6b7788', y1 ? 2.6 : 1.6) + Z.P('M-15-46q2-11 11-13', '#fff', 3.5, '', 'stroke-opacity=".75"') + Z.P('M-10-9h20v3l-1.500 2 1.500 2-1.500 2 1.500 2-1.500 2 1.500 2-4 3h-12l-4-3 1.500-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2z', '#55657b', 1, 'url(#g-metal)') + Z.R(-4, 8, 8, 3, '#33445c', 1), b || 1); };
  Z.pil = function (x, y, b) { return Z.G(x, y, Z.R(-34, -13, 38, 26, '#26374f', 3) + Z.R(2, -13, 25, 26, '#d98324', 3) + Z.R(-34, -13, 61, 8, '#fff', 3, 'fill-opacity=".28"') + Z.R(-34, 6, 61, 7, '#000', 3, 'fill-opacity=".2"') + Z.R(27, -6, 6, 12, 'url(#g-metal)', 2) + Z.T(15, 6, '+', 18, '#fff') + Z.T(-22, 6, '–', 18, '#fff'), b || 1); };
  Z.agac = function (x, y, b) { return Z.G(x, y, Z.golge(0, 1, 34) + Z.P('M-6 2q3-20 0-44h12q-3 24 1 44zM0-30l-12-16M2-34l13-14', '#5f3f24', 3, '#7a5230') + [[0, -68, 29, '#347a3c'], [-21, -52, 20, '#3f8f46'], [21, -52, 20, '#2f6e37'], [-9, -76, 18, '#4ba353'], [12, -74, 16, '#459a4d'], [0, -52, 20, '#3f8f46'], [-15, -62, 11, '#66bb62'], [5, -84, 9, '#70c46b']].map(function (c) { return Z.C(c[0], c[1], c[2], c[3]); }).join(''), b || 1); };
  Z.kisi = function (x, y, b, r) { r = r || '#1e4e8c'; return Z.G(x, y, Z.golge(0, 1, 20) + Z.P('M-6-32l-1 28M6-32l1 28', '#35445a', 8.5) + Z.P('M-7-2h-6M7-2h6', '#22303f', 5) + Z.P('M-10-54l-6 20M10-54l6 20', r, 5.5) + Z.C(-16.5, -31, 3.2, '#e9b68c') + Z.C(16.5, -31, 3.2, '#e9b68c') + Z.P('M-11-59q11-5 22 0l1 29q-12 4-24 0z', '', 0, r) + Z.P('M4-60q5 1 7 2l1 28q-4 2-8 2z', '', 0, '#000', 'fill-opacity=".12"') + Z.R(-3.5, -66, 7, 8, '#dba27a', 2) + Z.E(0, -75, 9.5, 11, '#f0c29b') + Z.P('M-10-75q-1-13 10-13t10 13q-3-7-8-7-8 1-12 7z', '', 0, '#3a2616') + Z.C(-3.5, -74, 1.1, '#2a1c12') + Z.C(3.5, -74, 1.1, '#2a1c12') + Z.P('M-3-69q3 2 6 0', '#9c5b3b', 1.1), b || 1); };
  Z.dunya = function (x, y, r) { return Z.G(x, y, Z.C(0, 0, 54, '#8ccaf5', 'fill-opacity=".22"') + Z.C(0, 0, 50, 'url(#g-dunya)') + Z.P('M-34-26c12-14 30-8 28 4s12 16 4 30-26 4-24-10-18-12-8-24zM10-40c18 2 30 16 34 28-12 4-14-6-26-4s-20-16-8-24zM14 12c12-6 26 0 24 10s-14 20-24 18-10-22 0-28z', '#3c8446', 1, '#58a863') + Z.P('M-26-22q10-6 16 2M16 18q8-4 14 2', '#c9b87a', 4, '', 'stroke-opacity=".6"') + Z.P('M-42 -8q20-8 38-2t44-6M-30 30q24 8 46 0M-20-40q14 5 30 0', '#fff', 4, '', 'stroke-opacity=".5"') + Z.E(0, -47, 15, 3, '#fff', 'fill-opacity=".85"') + Z.E(0, 47, 17, 3, '#fff', 'fill-opacity=".85"') + Z.C(0, 0, 50, 'url(#g-hacim)'), r / 50); };
  Z.gunes = function (x, y, r) { return Z.C(x, y, r * 2.1, 'url(#g-isik)', 'opacity=".75"') + Z.C(x, y, r * 1.5, 'url(#g-isik)') + Z.C(x, y, r, 'url(#g-gunes)') + (r > 26 ? Z.P('M' + n(x - r * .5) + ' ' + n(y - r * .2) + 'q' + r * .3 + ' ' + -r * .2 + ' ' + r * .6 + ' 0M' + n(x - r * .2) + ' ' + n(y + r * .4) + 'q' + r * .3 + ' ' + r * .15 + ' ' + r * .6 + ' ' + -r * .1, '#e8871a', r * .06, '', 'stroke-opacity=".45"') : ''); };
  /* sabit rastgele: aynı i hep aynı sayı */
  Z.rnd = function (i) { var v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function gr(id, tur, d) { var yatay = tur === 'metal2'; if (yatay) tur = 'linear'; return '<' + tur + 'Gradient id="g-' + id + '"' + (tur === 'linear' ? (yatay || id === 'metal' ? '' : ' x2="0" y2="1"') : '') + '>' + d.map(function (x) { return '<stop offset="' + x[0] + '" stop-color="' + x[1] + '"' + (x[2] != null ? ' stop-opacity="' + x[2] + '"' : '') + '/>'; }).join('') + '</' + tur + 'Gradient>'; }
  var TANIMLAR = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + gr('lab', 'linear', [[0, '#dfecf9'], [1, '#f6fafe']]) + gr('gece', 'linear', [[0, '#070c1c'], [1, '#152142']]) + gr('gok', 'linear', [[0, '#8ecbf2'], [1, '#e6f5fd']]) + gr('cim', 'linear', [[0, '#7cc25b'], [1, '#4d9440']]) +
    gr('metal', 'linear', [[0, '#6f8199'], [.45, '#e4ebf3'], [1, '#5d6f87']]) + gr('su', 'linear', [[0, '#8fd0f2'], [1, '#3f9bd6']]) + gr('alev', 'linear', [[0, '#ffc93c'], [.6, '#ff8a1f'], [1, '#e2471d']]) + gr('isik', 'radial', [[0, '#ffe66b', .95], [.45, '#ffd84a', .45], [1, '#ffd84a', 0]]) +
    gr('gunes', 'radial', [[0, '#fff6c2'], [.6, '#ffc933'], [1, '#f08a1c']]) + gr('dunya', 'radial', [[0, '#69b4ee'], [1, '#1f5fa8']]) + gr('toprak', 'linear', [[0, '#8a5a33'], [1, '#5f3b1f']]) + gr('deri', 'linear', [[0, '#f3c9a5'], [1, '#e0a77c']]) + gr('masa', 'linear', [[0, '#d3a774'], [1, '#a97a48']]) + gr('golge', 'radial', [[0, '#1b2a3d', .6], [.6, '#1b2a3d', .25], [1, '#1b2a3d', 0]]) + gr('cam', 'metal2', [[0, '#b9d3ea', .55], [.2, '#ffffff', .35], [.75, '#ffffff', .15], [1, '#a9c6e0', .55]]) + '<radialGradient id="g-hacim" cx=".34" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>' + '</defs></svg>';

  /* ---------- deney sekmesi ---------- */
  function deney(k, o, bitince) {
    var d = {}, kay = [], bitti = false, son = 0, is = 0;
    (o.ayar || []).forEach(function (a) { d[a[1]] = a[0] === 'kay' ? a[6] : a[0] === 'sec' ? a[4] : !!a[3]; });
    var ilk = typeof o.ilk === 'function' ? o.ilk() : o.ilk; Object.assign(d, JSON.parse(JSON.stringify(ilk || {}))); d.t = 0;
    k.innerHTML = '<div class="ust-s"><h2>' + esc(o.ad) + '</h2>' + (o.surekli || o.adim ? '<button type="button" data-dur aria-pressed="false">❚❚ Duraklat</button>' : '') + '<button type="button" data-sifir>↺ Başa al</button></div><p class="giris">' + esc(o.g) + '</p><div class="duzen genis"><div class="sahne-k"><svg class="sahne" viewBox="0 0 ' + (o.w || 640) + ' ' + (o.h || 440) + '" role="img" aria-label="' + esc(o.ad) + '" font-family="inherit"></svg></div><div>' +
      '<div class="kart ayarlar">' + (o.ayar || []).map(function (a, i) {
        if (a[0] === 'kay') return '<label class="kay"><span>' + esc(a[2]) + ' <output></output></span><input type="range" data-a="' + i + '" min="' + a[3] + '" max="' + a[4] + '" step="' + a[5] + '" value="' + a[6] + '"></label>';
        if (a[0] === 'sec') return '<div><h3>' + esc(a[2]) + '</h3><div class="sec" data-a="' + i + '">' + a[3].map(function (s) { return '<button type="button" data-v="' + esc(s[0]) + '">' + esc(s[1]) + '</button>'; }).join('') + '</div></div>';
        return '<div class="sec" data-a="' + i + '"><button type="button">' + esc(a[2]) + '</button></div>';
      }).join('') + ((o.dugme || o.kayit) ? '<div class="satir">' + (o.dugme || []).map(function (b, i) { return '<button type="button" class="btn' + (i ? '' : ' ana') + '" data-b="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + (o.kayit ? '<button type="button" class="btn" data-kaydet>Ölçümü kaydet</button>' : '') + '</div>' : '') + '<div class="mesaj" aria-live="polite" data-m></div></div>' +
      (o.olc ? '<div class="kart"><dl class="olcum"></dl></div>' : '') +
      '<div class="kart gorev"><h3>Görev</h3><p>' + esc(o.gorev) + '</p><div class="mesaj iyi" aria-live="polite" data-s></div></div>' +
      (o.kayit ? '<div class="kart olcumler"><h3>Ölçümlerim <button type="button" data-hepsi hidden></button></h3><div class="olc-ic"><div data-t></div>' + (o.kayit.g ? '<div data-g></div>' : '') + '</div></div>' : '') + '</div></div>';
    var svg = $('.sahne', k), m = $('[data-m]', k);
    function olc() { if (!o.olc) return; $('.olcum', k).innerHTML = o.olc(d).map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join(''); }
    function tamam() { if (bitti) return; if (o.ok ? o.ok(d, kay) : o.kayit && kay.length >= (o.kayit.min || 3)) { bitti = true; $('[data-s]', k).textContent = o.son || 'Görev tamam.'; $('.gorev', k).classList.add('bitti'); bitince(); } }
    function ciz() {
      svg.innerHTML = o.ciz(d) + tutCiz(); olc();
      (o.ayar || []).forEach(function (a, i) { var e = $('[data-a="' + i + '"]', k); if (a[0] === 'kay') { if (+e.value !== d[a[1]]) e.value = d[a[1]]; e.parentNode.querySelector('output').textContent = S.sayi(d[a[1]]) + (a[7] || ''); } else if (a[0] === 'sec') e.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(d[a[1]])); }); else e.firstChild.setAttribute('aria-pressed', d[a[1]]); });
      tamam();
    }
    function tablo() {
      if (!o.kayit) return; var H = $('[data-hepsi]', k), ac = $('.olcumler', k).classList.contains('hepsi'); H.hidden = kay.length <= 5; H.textContent = ac ? 'Son 5 ölçüm' : 'Tümü (' + kay.length + ')';
      $('[data-t]', k).innerHTML = kay.length ? '<table><thead><tr>' + o.kayit.s.map(function (s) { return '<th>' + esc(s) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + kay.map(function (r, i) { return '<tr>' + r.map(function (v) { return '<td>' + esc(typeof v === 'number' ? S.sayi(v) : v) + '</td>'; }).join('') + '<td><button type="button" data-sil="' + i + '" aria-label="' + (i + 1) + '. satırı sil">✕</button></td></tr>'; }).join('') + '</tbody></table>' : '<p style="margin:0;color:var(--soluk)">Henüz ölçüm yok.</p>';
      var G = o.kayit.g;
      if (G) { var R = ['#2a72c9', '#d9630f', '#1f8a55', '#8a3fb0', '#54657c'], SK = ['daire', 'kare', 'ucgen'], A = []; kay.forEach(function (r) { var a = G.seri == null ? '' : r[G.seri]; if (A.indexOf(a) < 0) A.push(a); }); $('[data-g]', k).innerHTML = kay.length > 1 ? S.grafik(A.map(function (a, i) { return { renk: R[i % 5], sekil: SK[i % 3], noktalar: kay.filter(function (r) { return G.seri == null || r[G.seri] === a; }).map(function (r) { return [r[G.x], r[G.y]]; }) }; }), { x: o.kayit.s[G.x], y: o.kayit.s[G.y], xMax: G.xm, yMax: G.ym, xAdim: G.xa, yAdim: G.ya }) + (G.seri == null ? '' : '<p style="font-size:.85rem;margin:.2rem 0 0">' + A.map(function (a, i) { return '<span style="color:' + R[i % 5] + '">' + { daire: '●', kare: '■', ucgen: '▲' }[SK[i % 3]] + '</span> ' + esc(a); }).join(' &nbsp; ') + '</p>') : ''; }
    }
    function kaydet() { var r = o.kayit.f(d); if (typeof r === 'string') return S.mesaj(m, 'kotu', r); var a = JSON.stringify(r); if (kay.some(function (x) { return JSON.stringify(x) === a; })) return S.mesaj(m, '', 'Bu ölçüm tabloda var. Bir değişkeni değiştirip yeniden ölç.'); S.mesaj(m); kay.push(r); tablo(); tamam(); }
    /* ---------- elle tutma ---------- */
    var el = null, ust = null, kul = {}, dur = false;
    function tutlar() { return o.tut ? o.tut(d).map(function (h) { return Array.isArray(h) ? { k: h[0], x: h[1], y: h[2], v: h[3], r: h[4] || 34 } : h; }) : []; }
    function ayarla(key, v) { var a = (o.ayar || []).filter(function (x) { return x[1] === key; })[0]; if (v == null || v !== v) return; if (a && a[0] === 'kay') v = +(Math.round((Math.max(a[3], Math.min(a[4], v)) - a[3]) / a[5]) * a[5] + a[3]).toFixed(4); if (d[key] === v) return; d[key] = v; if (o.degisti) o.degisti(d, key); }
    function tutCiz() { var g = -(performance.now() % 1600) + 'ms'; return tutlar().map(function (h) { var t = el && el.h.k === h.k, u = ust === h.k; if (h.gizli && !t && !u || !t && !u && kul[h.k]) return ''; return '<g class="tut' + (t ? ' basili' : u ? ' ustte' : '') + '" transform="translate(' + n(h.x) + ' ' + n(h.y) + ')"><circle class="hal" r="' + (h.r || 34) * .8 + '" style="animation-delay:' + g + '"/></g>'; }).join(''); }
    function yer(e) { var m = svg.getScreenCTM(); if (!m) return [0, 0]; var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y]; }
    function bul(p) { var y = null, u = 1e9; tutlar().forEach(function (h) { var q = Math.hypot(p[0] - h.x, p[1] - h.y); if (q < (h.r || 34) * 1.15 && q < u) { u = q; y = h; } }); return y; }
    if (o.tut) {
      svg.style.touchAction = 'none';
      svg.addEventListener('pointerdown', function (e) { var p = yer(e), h = bul(p); if (!h || el) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} S.mesaj(m); el = { h: h, p: p, dx: h.x - p[0], dy: h.y - p[1], git: false, id: e.pointerId }; kul[h.k] = 1; if (h.al) h.al(p[0], p[1]); svg.style.cursor = 'grabbing'; ciz(); calis(); });
      svg.addEventListener('pointermove', function (e) { var p = yer(e), h; if (!el) { h = bul(p); if ((h && h.k) !== (ust || null)) { ust = h ? h.k : null; svg.style.cursor = h ? h.cek || h.v ? 'grab' : 'pointer' : ''; ciz(); } return; } if (e.pointerId !== el.id) return; if (!el.git && Math.hypot(p[0] - el.p[0], p[1] - el.p[1]) < 5) return; el.git = true; h = el.h; var x = p[0] + el.dx, y = p[1] + el.dy; if (h.v) ayarla(h.k, h.v(x, y)); else if (h.cek) h.cek(x, y); ciz(); calis(); });
      var son2 = function (e) { if (!el || e.pointerId !== el.id) return; var h = el.h, p = yer(e), git = el.git, dx = el.dx, dy = el.dy; el = null; svg.style.cursor = ''; if (!git && h.dokun) h.dokun(); if (h.birak) h.birak(p[0] + dx, p[1] + dy, git); ciz(); calis(); };
      svg.addEventListener('pointerup', son2); svg.addEventListener('pointercancel', son2); svg.addEventListener('pointerleave', function () { if (!el && ust) { ust = null; ciz(); } });
    }
    function sifirla() { Object.keys(d).forEach(function (x) { delete d[x]; }); (o.ayar || []).forEach(function (a) { d[a[1]] = a[0] === 'kay' ? a[6] : a[0] === 'sec' ? a[4] : !!a[3]; }); var y = typeof o.ilk === 'function' ? o.ilk() : o.ilk; Object.assign(d, JSON.parse(JSON.stringify(y || {}))); d.t = 0; if (o.degisti) o.degisti(d, ''); S.mesaj(m); durdur(false); ciz(); calis(); }
    function durdur(x) { dur = x; var b = $('[data-dur]', k); if (b) { b.setAttribute('aria-pressed', dur); b.textContent = dur ? '▶ Sürdür' : '❚❚ Duraklat'; } if (!dur) calis(); }
    function don(z) { is = 0; if (dur || !k.isConnected || k.closest('[hidden]')) return; var dt = Math.min(.05, (z - son) / 1000 || .016); son = z; d.t += dt; var s = o.adim ? o.adim(d, dt) : false; ciz(); if (s || o.surekli) is = requestAnimationFrame(don); }
    function calis() { if (!is && !dur && (o.adim || o.surekli)) { son = performance.now(); is = requestAnimationFrame(don); } }
    k.addEventListener('input', function (e) { var i = e.target.dataset.a; if (i == null) return; var a = o.ayar[i]; d[a[1]] = +e.target.value; S.mesaj(m); if (o.degisti) o.degisti(d, a[1]); ciz(); calis(); });
    k.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var A = b.parentNode.dataset.a;
      if (b.dataset.sil != null) { kay.splice(+b.dataset.sil, 1); tablo(); return; }
      if (b.dataset.b != null) { S.mesaj(m); if (dur) durdur(false); var y = o.dugme[+b.dataset.b][1](d); if (typeof y === 'string') S.mesaj(m, 'kotu', y); ciz(); calis(); return; }
      if (b.hasAttribute('data-kaydet')) return kaydet();
      if (b.hasAttribute('data-sifir')) return sifirla();
      if (b.hasAttribute('data-dur')) return durdur(!dur);
      if (b.hasAttribute('data-hepsi')) { $('.olcumler', k).classList.toggle('hepsi'); tablo(); return; }
      if (A != null) { var a = o.ayar[+A]; if (a[0] === 'sec') { var es = a[3].filter(function (x) { return String(x[0]) === b.dataset.v; })[0]; d[a[1]] = es[0]; } else d[a[1]] = !d[a[1]]; S.mesaj(m); if (o.degisti) o.degisti(d, a[1]); ciz(); calis(); }
    });
    if (o.degisti) o.degisti(d, '');
    ciz(); tablo(); calis();
    return { d: d, o: o, tutlar: tutlar, ayarla: ayarla, goster: calis, ciz: ciz, kaydet: kaydet, kayitlar: kay, ilerlet: function (sn) { for (var i = 0; i < sn * 30; i++) { d.t += 1 / 30; if (o.adim) o.adim(d, 1 / 30); } ciz(); } };
  }

  function karistir(L) { L = L.slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  function ayir(k, o, bitince) {
    var L, i, yer, hata;
    function basla() { L = karistir(o.oge); i = 0; hata = 0; yer = o.kutu.map(function () { return []; }); goster(''); }
    function goster(m, t) {
      var x = L[i];
      k.innerHTML = '<h2>' + esc(o.ad) + '</h2><p class="giris">' + esc(o.g) + '</p><div class="kart ayir-u">' + (x ? '<small>' + (i + 1) + ' / ' + L.length + '</small><strong>' + esc(x[0]) + '</strong>' : '<strong>Bitti</strong><p>' + L.length + ' örnekten ' + (L.length - hata) + ' tanesini ilk denemede doğru ayırdın.</p><button type="button" class="btn ana" data-bas>Yeniden dene</button>') + '<div class="mesaj ' + (t || '') + '" aria-live="polite">' + esc(m) + '</div></div><div class="kutular">' +
        o.kutu.map(function (b, n) { return '<div class="kart"><button type="button" class="btn" data-n="' + n + '"' + (x ? '' : ' disabled') + '>' + esc(b) + '</button><ul>' + yer[n].map(function (y) { return '<li>' + esc(y) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
    }
    var yanlis = false;
    k.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-bas')) return basla(); if (b.dataset.n == null || !L[i]) return; var x = L[i], odak = b.dataset.n;
      if (+odak === x[1]) { yer[x[1]].push(x[0]); i++; yanlis = false; goster('Doğru. ' + x[2], 'iyi'); if (i === L.length) bitince(); }
      else { if (!yanlis) hata++; yanlis = true; goster('Olmadı. ' + x[2], 'kotu'); }
      var y = $('[data-n="' + odak + '"]', k); if (y && !y.disabled) y.focus({ preventScroll: true });
    };
    basla();
    return { dogru: function () { while (L[i]) $('[data-n="' + L[i][1] + '"]', k).click(); } };
  }
  function sirala(k, o, bitince) {
    var i = 0, L = karistir(o.oge);
    function goster(m, t) { k.innerHTML = '<h2>' + esc(o.ad) + '</h2><p class="giris">' + esc(o.g) + '</p><div class="duzen"><div class="kart"><h3>Sıradakine dokun</h3><div class="parca">' + L.map(function (x, n) { return o.oge.indexOf(x) < i ? '' : '<button type="button" data-n="' + n + '">' + esc(x) + '</button>'; }).join('') + '</div><div class="mesaj ' + (t || '') + '" aria-live="polite">' + esc(m || '') + '</div></div><div class="kart"><h3>Sıralama</h3><ol class="sira">' + o.oge.slice(0, i).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div></div>'; }
    k.onclick = function (e) { var b = e.target.closest('[data-n]'); if (!b) return; if (L[+b.dataset.n] === o.oge[i]) { i++; goster(i === o.oge.length ? o.son : 'Doğru.', 'iyi'); if (i === o.oge.length) bitince(); } else goster(i ? '"' + o.oge[i - 1] + '" adımından hemen sonra bu gelmez.' : 'Sıralama bununla başlamaz.', 'kotu'); };
    goster(); return { dogru: function () { while (i < o.oge.length) $('[data-n="' + L.indexOf(o.oge[i]) + '"]', k).click(); } };
  }
  function kesfet(k, o, bitince) {
    var gor = {};
    k.innerHTML = '<h2>' + esc(o.ad) + '</h2><p class="giris">' + esc(o.g) + '</p><div class="duzen genis"><div class="sahne-k"><svg class="sahne" viewBox="0 0 640 ' + (o.h || 440) + '" role="img" aria-label="' + esc(o.ad) + '">' + o.ciz() + o.p.map(function (p, i) { return '<g data-p="' + i + '" style="cursor:pointer">' + (p[4] != null ? Z.L(p[2], p[3], p[4], p[5], '#1e4e8c', 2.5) + Z.C(p[4], p[5], 4, '#1e4e8c', 'stroke="#fff"') : '') + Z.C(p[2], p[3], 17, '#1e4e8c', 'class="yv" stroke="#fff" stroke-width="2.5"') + Z.T(p[2], p[3] + 6, i + 1, 17, '#fff') + '</g>'; }).join('') + '</svg></div><div><div class="kart" aria-live="polite" data-a><h3>Bir numaraya dokun</h3><p>Adı ve görevi burada yazar. Hepsini incele.</p></div><div class="kart parca">' + o.p.map(function (p, i) { return '<button type="button" data-p="' + i + '" aria-pressed="false"><span class="no">' + (i + 1) + '</span>' + esc(p[0]) + '<span class="ok"></span></button>'; }).join('') + '</div></div></div>';
    k.onclick = function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return; var i = +b.dataset.p; gor[i] = 1;
      k.querySelectorAll('.parca button').forEach(function (x, n) { x.setAttribute('aria-pressed', n === i); $('.ok', x).textContent = gor[n] ? '✓' : ''; });
      k.querySelectorAll('.yv').forEach(function (x, n) { x.setAttribute('fill', n === i ? '#c2540a' : '#1e4e8c'); });
      $('[data-a]', k).innerHTML = '<h3>' + esc(o.p[i][0]) + '</h3><p>' + esc(o.p[i][1]) + '</p>'; if (Object.keys(gor).length === o.p.length) bitince();
    };
    return { dogru: function () { k.querySelectorAll('.parca button').forEach(function (b) { b.click(); }); } };
  }
  S.baslat = function (id, ad) {
    var T = TANIM[id], TUR = Object.assign({ deney: deney, ayir: ayir, sirala: sirala, kesfet: kesfet }, S.TUR); S.K = [];
    var L = T.s.map(function (s, i) { if (!s.tut && TUT[id] && TUT[id][i + 1]) s.tut = TUT[id][i + 1]; var key = 'b' + (i + 1), tur = s.tur || (s.kutu ? 'ayir' : s.p ? 'kesfet' : s.oge ? 'sirala' : 'deney'); return { id: key, ad: s.k || s.ad, gorev: true, kur: function (k) { S.K[i] = TUR[tur](k, s, function () { S.bitti(key); }); S.K[i].tur = tur; } }; });
    L.push({ id: 'soru', ad: 'Sorular', gorev: true, kur: function (k) {
      S.sorular(k, T.q.map(function (q) { var s = karistir(q[1]); return { s: q[0], sik: s, d: s.indexOf(q[1][0]), a: q[2] }; }), Math.ceil(T.q.length * .6), function () { S.bitti('soru'); });
    } });
    S.kur({ ad: ad, sekmeler: L }); document.body.insertAdjacentHTML('beforeend', TANIMLAR);
    var eski = S.ac; S.ac = function (x) { eski(x); var i = L.findIndex(function (l) { return l.id === x; }); if (S.K[i] && S.K[i].goster) S.K[i].goster(); };
  };
})(window);
