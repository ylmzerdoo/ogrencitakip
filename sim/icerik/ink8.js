/* 8. sınıf T.C. İnkılap Tarihi ve Atatürkçülük canlandırmaları.
   Kararlar, tarihler ve kişiler gerçektir. Delegelerin sözleri bu ders için yazıldı (temsilî); Mustafa Kemal Paşa'nın ağzından söz uydurulmaz, yalnız ne anlattığı aktarılır. */
(function () {
  var S = SIM, Z = S.ciz, R = Z.R, C = Z.C, E = Z.E, P = Z.P, L = Z.L, T = Z.T, Y = Z.Y, G = Z.G;

  /* ---------- harita (boylam, enlem → ekran) ---------- */
  var SINIR = '26.04,40.6 26.36,41.7 27.3,42.1 28,41.98 28.6,41.4 29.1,41.22 30.2,41.15 31.3,41.15 31.6,41.4 32.3,41.72 33.3,42 35,42.06 35.4,41.7 36,41.7 36.4,41.3 36.95,41.3 37.6,41.07 38.4,40.93 39.7,41 40.5,41.05 41.5,41.52 42.6,41.57 43.5,41.1 43.75,40.7 43.65,40.1 44.6,39.75 44.3,39.35 44.4,38.4 44.7,37.2 43.9,37.2 42.35,37.1 41.2,37.07 39.5,36.7 38,36.83 36.7,36.8 36.6,36.2 36.1,35.85 35.9,36.3 36.2,36.6 35.6,36.6 34.6,36.75 33.7,36.15 32.8,36.05 32,36.55 30.7,36.85 30.4,36.25 29.2,36.3 28.2,36.7 27.4,36.75 27.3,37.35 26.9,38 26.3,38.25 26.95,38.45 26.8,38.95 26.1,39.45 26.2,40 27.5,40.35 28.9,40.4 29.4,40.75 29,40.97 28,41 27.4,40.7 26.7,40.35 26.25,40.12';
  function X(b) { return 20 + (b - 24.9) * 36.6; } function YY(e) { return 62 + (42.3 - e) * 51; }
  var IL = [['Trabzon', 39.72, 41], ['Erzurum', 41.27, 39.9], ['Sivas', 37.02, 39.75], ['Bitlis', 42.11, 38.4], ['Van', 43.38, 38.49]];
  function p(b, e) { return X(b).toFixed(1) + ' ' + YY(e).toFixed(1); }
  var yolSinir = 'M' + SINIR.split(' ').map(function (s) { var a = s.split(','); return p(+a[0], +a[1]); }).join('L') + 'Z';
  function harita(d) {
    var s = R(0, 0, 760, 480, '#bfe0f0') + P('M0 70q30-8 60 0t60 0 60 0M520 60q30-8 60 0t60 0 60 0M60 400q30-8 60 0t60 0M430 430q30-8 60 0t60 0', '#fff', 2, '', 'stroke-opacity=".7"') +
      P('M0 0H62L60 62 40 70 30 130 0 160ZM760 40L690 96 700 150 735 200 728 300 742 330 690 318 600 326 520 350 470 338 440 345 428 372 436 392 440 480H760Z', '', 0, '#dfe3d2') + P(yolSinir, '#b08a52', 12, '', 'stroke-opacity=".25"') + P(yolSinir, '#8a6a3c', 2.5, '#f0e2bf');
    /* dağlar */
    [[40.2, 40.4], [40.9, 40.35], [41.9, 40.5], [41.3, 39.3], [42.9, 39.5], [39.4, 39.6], [38.3, 38.7], [40.2, 38.6], [36.2, 37.6], [34.8, 37.3], [32.2, 37.2], [31.2, 39], [33.8, 40.6], [29.3, 39.2], [35.4, 39]].forEach(function (a, i) { var x = X(a[0]), y = YY(a[1]), b = i < 8 ? 1 : .7; s += G(x, y, P('M-17 10L0-15 17 10Z', '#a88a5c', 1.5, '#cfb381') + P('M-6-6L0-15 6-6 2-3-1-6-4-3z', '', 0, '#fff'), b); });
    s += E(X(42.9), YY(38.65), 13, 8, '#8cc3dc', 'stroke="#6ba6c2"') + R(18, 14, 330, 30, '#fff', 8, 'fill-opacity=".9"') + T(32, 35, d.baslik || 'Temmuz 1919', 17, '#14243a', 'start');
    if (d.il != null && d.git) {
      var a = IL[d.il], x1 = X(a[1]), y1 = YY(a[2]), x2 = X(41.27), y2 = YY(39.9), cx = (x1 + x2) / 2 + (y2 - y1) * .18, cy = (y1 + y2) / 2 - Math.abs(x2 - x1) * .18, t = d.yol, u = 1 - t;
      if (d.il !== 1) { var qx = u * u * x1 + 2 * u * t * cx + t * t * x2, qy = u * u * y1 + 2 * u * t * cy + t * t * y2; s += P('M' + x1 + ' ' + y1 + 'Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2, '#8a2b1c', 3.5, '', 'stroke-dasharray="3 9"') + C(x1, y1, 8, '#1e4e8c', 'stroke="#fff" stroke-width="3"') + Y(x1, y1 + 30, a[0], 15) + araba(qx, qy - 4, d.t, x2 < x1); }
      s += C(x2, y2, 22 + 3 * Math.sin(d.t * 3), '#c2540a', 'fill-opacity=".25"') + C(x2, y2, 10, '#c2540a', 'stroke="#fff" stroke-width="3"') + Y(x2, y2 - 46, 'Erzurum', 17, '#8a2b1c');
    }
    return s;
  }
  /* at arabası */
  function araba(x, y, t, sol) { var b = 1.2 * Math.sin(t * 9), k = Math.sin(t * 9) * 4; return '<g transform="translate(' + x.toFixed(1) + ' ' + (y + b).toFixed(1) + ') scale(' + (sol ? -1 : 1) + ' 1)">' + P('M-34-12h30l4-12h-38z', '#4a3018', 2, '#8a5a33') + P('M-36-24q17-20 36 0z', '#8a8168', 1.5, '#efe7d2') + C(-27, -5, 8, 'none', 'stroke="#3a2616" stroke-width="3"') + C(-9, -5, 8, 'none', 'stroke="#3a2616" stroke-width="3"') + P('M-2-14L10-15', '#3a2616', 2) + P('M10-20q12-5 20 0l7-12 6 2-5 14q-3 8-12 7h-12q-6-4-4-11z', '', 0, '#5d3a20') + P('M14-9l' + (-k * .6) + ' 12M18-9l' + (k * .6) + ' 12M29-9l' + (-k * .6) + ' 12M32-9l' + (k * .6) + ' 12', '#5d3a20', 3) + '</g>'; }

  /* ---------- kongre salonu ---------- */
  var TEN = ['#e6b58d', '#d9a278', '#eec29c', '#cf9668'], CEKET = ['#2d3a4c', '#4a3b2e', '#37443a', '#3b3550', '#54432f', '#2b4150'];
  /* arkadan görünen delege; b: boy, el: 0-1 kalkan kol, ayakta */
  function delege(x, y, b, i, el, ayakta) {
    var c = CEKET[i % 6], t = TEN[i % 4], bas = i % 5, s = '', yuk = ayakta ? -48 : 0;
    if (el > .03) { var a = el * 1; s += P('M27 ' + (12 + yuk) + 'Q' + (40 + 2 * a) + ' ' + (4 - 26 * a + yuk) + ' ' + (36 - 2 * a) + ' ' + (14 - 72 * a + yuk), c, 13) + C(36 - 2 * a, 6 - 72 * a + yuk, 7, t) + P('M' + (32 - 2 * a) + ' ' + (2 - 72 * a + yuk) + 'v-9m4 8v-11m4 11v-9', t, 3.4); }
    s += P('M-34 ' + (ayakta ? 70 : 52) + 'V' + (22 + yuk) + 'Q-32 ' + (2 + yuk) + ' -10 ' + (-2 + yuk) + 'H10Q32 ' + (2 + yuk) + ' 34 ' + (22 + yuk) + 'V' + (ayakta ? 70 : 52) + 'Z', '', 0, c) + P('M0 ' + yuk + 'V52', '#000', 1.5, '', 'stroke-opacity=".25"') + P('M-34 ' + (22 + yuk) + 'Q-32 ' + (2 + yuk) + ' -10 ' + (-2 + yuk), '#fff', 2, '', 'stroke-opacity=".15"') +
      G(0, yuk, R(-7, -12, 14, 14, t, 3) + P('M-11 0h22l-3-5h-16z', '', 0, '#f3efe4') + E(0, -26, 15, 18, t) + E(-15, -25, 3, 5, t) + E(15, -25, 3, 5, t) + P('M-15-28q0 20 15 20t15-20z', '', 0, ['#2a1c12', '#4a3521', '#6d6a66', '#1d1612'][i % 4]) +
        (bas === 1 ? R(-13, -50, 26, 18, '#a3221b', 4) + E(0, -34, 18, 8, '#f6f2e6') + P('M-17-36q17 10 34 0M-17-32q17 9 34-1', '#cfc7b0', 1.5) : bas === 3 ? P('M-17-32q-2-22 17-23t17 23q-17 6-34 0z', '', 0, '#26221f') + P('M-12-48q5 5 1 12m8-16q4 7 0 16m9-13q3 6-1 12', '#4a443e', 1.5) : P('M-14-33l3-21h22l3 21q-14 5-28 0z', '', 0, '#a3221b') + E(0, -54, 11, 2.6, '#bd3a30') + P('M0-54q8 2 9 18', '#1d1612', 2)));
    return G(x, y, s, b);
  }
  /* Mustafa Kemal Paşa kürsüde: sivil, koyu takım; sade çizim */
  function pasa(x, y, b, t, konusur) {
    var k = konusur ? Math.sin(t * 2.2) : 0;
    return G(x, y, P('M-26 62V-6Q-25-24-9-27H9Q25-24 26-6V62Z', '', 0, '#1f2937') + P('M-9-27L0 4 9-27Z', '', 0, '#f7f5ef') + P('M-2.500-22h5l2 18-4.500 7-4.500-7z', '', 0, '#1b1f2a') + P('M-9-27L-13-12-5-3 0 4M9-27L13-12 5-3 0 4', '#3a475a', 2) +
      P('M-24-8Q-34 14-20 32', '#1f2937', 12) + C(-19, 34, 5.5, '#e9bd97') + P('M24-8Q' + (36 + 4 * k) + ' ' + (6 - 6 * k) + ' ' + (30 + 6 * k) + ' ' + (26 - 18 * Math.max(0, k)), '#1f2937', 12) + C(30 + 6 * k, 27 - 18 * Math.max(0, k), 5.5, '#e9bd97') +
      R(-5.5, -36, 11, 12, '#dcab82', 3) + E(0, -48, 13, 16, '#eac09a') + E(-13, -47, 2.5, 4.500, '#dcab82') + E(13, -47, 2.5, 4.500, '#dcab82') + P('M-13-54q-2 8 0 12M13-54q2 8 0 12', '#8a6a45', 2.5) +
      P('M-8.500-52q3.500-2 6 0M2.500-52q3-2 6 0', '#7d5c38', 1.8) + C(-5, -48.5, 1.3, '#3c5f80') + C(5, -48.5, 1.3, '#3c5f80') + P('M0-47l-1 5h2', '#c79670', 1.1) + P('M-5-39.500q5-2.500 10 0', '#8a6a45', 2.2) + P('M-2.500-36q2.500 1 5 0', '#b0705a', 1.1) +
      P('M-15-55q-1-18 15-19t15 19q-15 5-30 0z', '', 0, '#2a2522') + P('M-10-67q4 4 1 10m8-13q4 6 0 13m8-11q3 5-1 10', '#4a433d', 1.3), b);
  }
  function oturan(x, y, b, i) { var c = CEKET[(i + 1) % 6], t = TEN[i % 4]; return G(x, y, P('M-24 40V4Q-22-10-8-13H8Q22-10 24 4V40Z', '', 0, c) + P('M-8-13L0 6 8-13Z', '', 0, '#f3efe4') + R(-5, -21, 10, 10, t, 3) + E(0, -32, 11.5, 14, t) + C(-4, -33, 1.2, '#2a1c12') + C(4, -33, 1.2, '#2a1c12') + P('M-4.500-26.500q4.500-2 9 0', i % 2 ? '#2a1c12' : '#8b8780', 2.4) + (i % 2 ? P('M-11-39l2-15h18l2 15q-11 4-22 0z', '', 0, '#a3221b') : R(-9, -53, 18, 12, '#a3221b', 3) + E(0, -41, 14, 6, '#f6f2e6')), b); }
  function pencere(x) { return P('M' + (x - 44) + ' 214V92Q' + x + ' 40 ' + (x + 44) + ' 92V214Z', '#6e4a2a', 9, 'url(#g-gok)') + '<g clip-path="url(#pc' + x + ')">' + P('M' + (x - 60) + ' 170l34-46 22 26 26-38 42 58v50h-124z', '', 0, '#7d93a8') + P('M' + (x - 26) + ' 124l-9 12 9-3 7 6 4-4zM' + (x + 22) + ' 112l-10 15 9-4 8 6 4-5z', '', 0, '#fff') + R(x - 60, 186, 120, 40, '#86a86b') + '</g><clipPath id="pc' + x + '"><path d="M' + (x - 42) + ' 213V92Q' + x + ' 43 ' + (x + 42) + ' 92V213Z"/></clipPath>' + P('M' + x + ' 66V214M' + (x - 44) + ' 130H' + (x + 44) + 'M' + (x - 44) + ' 92H' + (x + 44), '#6e4a2a', 5) + R(x - 54, 212, 108, 9, '#7d5632', 3); }
  var ARKA = [[92, 330], [206, 324], [554, 324], [668, 330]], ON = [[38, 404], [148, 398], [262, 394], [498, 394], [612, 398], [722, 404]];
  function ayYildiz(x, y, b) { return G(x, y, P('M0-46h74v92h-74z', '', 0, '#c8202b', 'transform="translate(-37 0)"') + P('M-37-46q18 6 37 0t37 0v92q-18 6-37 0t-37 0z', '', 0, '#d8232e') + C(-6, 0, 18, '#fff') + C(-1, 0, 14.5, '#d8232e') + P('M14-9l2.600 5.800 6.300.600-4.700 4.200 1.400 6.200-5.600-3.200-5.600 3.200 1.400-6.200-4.700-4.200 6.300-.6z', '', 0, '#fff'), b); }
  function salon(d) {
    var s = R(0, 0, 760, 250, '#e9dcc0') + R(0, 0, 760, 250, 'url(#g-hacim)', 0, 'opacity=".25"') + R(0, 0, 760, 16, '#7d5632') + P('M0 22H760', '#a37a4c', 3), i;
    s += pencere(110) + pencere(650);
    s += R(0, 222, 760, 60, '#8a6038'); for (i = 0; i < 16; i++) s += R(i * 48 + 5, 229, 38, 46, '#9a6e43', 3, 'stroke="#75502c" stroke-width="2"');
    s += ayYildiz(380, 84, 1.05) + R(0, 280, 760, 200, '#a67c4f'); for (i = 0; i < 7; i++) s += L(0, 296 + i * 28, 760, 296 + i * 28, '#8f6840', 1.5);
    /* divan */
    s += P('M196 282h368l22 26H174z', '', 0, '#b98f5f') + R(174, 308, 412, 12, '#8a6038') + oturan(268, 226, .95, 0) + oturan(500, 226, .95, 1);
    if (d.paket !== 'once') s += pasa(384, 206, 1.12, d.t, d.yer === 'kursu'); else s += oturan(384, 220, 1, 2);
    s += R(206, 244, 130, 8, '#6e4a2a', 2) + R(432, 244, 130, 8, '#6e4a2a', 2) + P('M210 252h122l4 52h-130z', '', 0, '#2f6b46') + P('M436 252h122l4 52h-130z', '', 0, '#2f6b46') + R(232, 236, 34, 9, '#f7f3e6', 1) + R(470, 236, 40, 9, '#f7f3e6', 1) +
      P('M338 232h92l-8 12h-76z', '#4a3018', 1.5, '#8a5a33') + P('M346 244h76l-6 64h-64z', '#4a3018', 1.5, '#7a4e2b') + R(360, 258, 48, 36, 'none', 4, 'stroke="#a67c4f" stroke-width="2"') + R(362, 227, 44, 6, '#f7f3e6', 1);
    if (d.yer === 'kursu') s += C(384, 160, 92, 'url(#g-isik)', 'opacity=".35"');
    /* delegeler: el sırası birbirinden biraz farklı kalkar */
    ARKA.concat(ON).forEach(function (a, i) {
      var arka = i < 4, b = arka ? .86 : 1.08, kon = d.yer === i, el = Math.max(0, Math.min(1, d.el * 1.5 - (i * 7 % 10) * .05)); if (i === 6) el = 0;
      if (i === 4) s += sira(352, .9);
      if (kon) s += E(a[0], a[1] - 60 * b, 62, 78, 'url(#g-isik)', 'opacity=".7"');
      s += delege(a[0], a[1], b, i, el, kon); if (kon && d.kim) s += Y(Math.max(96, Math.min(664, a[0])), a[1] - 132 * b, d.kim, 15, '#8a2b1c');
    });
    /* öğrencinin yeri */
    s += R(0, 452, 760, 28, '#6e4a2a') + R(0, 448, 760, 7, '#9a6e43') + P('M290 462l12-26h70l-4 26z', '#b9ae92', 1, '#f7f3e6') + P('M306 444h54M303 450h54', '#8a8168', 1.5) + P('M466 462v-16q0-5 8-5t8 5v16z', '#1b2a3d', 1, '#26374f') + P('M474 440l16-40', '#5d3a20', 2.5) + P('M488 404q14-12 10-30-16 12-10 30z', '', 0, '#f2efe6');
    var y = 418 - d.ben * 100; s += P('M352 480L362 ' + (y + 34) + 'H398L408 480Z', '', 0, '#2d3a4c') + R(362, y + 28, 36, 9, '#f3efe4', 3) + P('M364 ' + (y + 30) + 'q-5-16 0-26 2-5 4-2l2 9v-26q0-5 4-5t4 5v18l1-23q0-5 4-5t4 5v23l1-19q0-5 4-5t4 5v21l2-13q1-5 4-4t3 5q0 24-7 37z', '#c98f64', 1.2, '#eec29c');
    if (d.il != null) s += Y(380, 473, IL[d.il][0] + ' delegesi', 14);
    return s;
  }
  function sira(y, o) { return R(30, y, 250, 9, '#7a4e2b', 2, 'opacity="' + o + '"') + R(480, y, 250, 9, '#7a4e2b', 2, 'opacity="' + o + '"'); }

  /* ---------- beyanname kâğıdı ---------- */
  function kagit(d) {
    var M = d.satir || [], s = R(0, 0, 760, 480, 'url(#g-masa)'), i;
    for (i = 0; i < 6; i++) s += P('M0 ' + (40 + i * 80) + 'q190-14 380 0t380 0', '#8f6437', 2, '', 'stroke-opacity=".35"');
    s += G(352, 240, R(-262, -222, 524, 452, '#1b2a3d', 4, 'fill-opacity=".25" transform="translate(7 8)"') + R(-262, -222, 524, 452, '#f8f1dc', 4, 'stroke="#cdbd94" stroke-width="2"') + T(0, -184, 'ERZURUM KONGRESİ BEYANNAMESİ', 21, '#4a2c12') + T(0, -162, '7 Ağustos 1919', 14.5, '#7a5a34') + L(-190, -150, 190, -150, '#b99f6c', 1.5), 1, -1);
    M.forEach(function (m, n) { s += '<g transform="rotate(-1 352 240)">' + T(114, 116 + n * 46, (n + 1) + '.', 16, '#8a2b1c', 'start') + m.map(function (t, q) { return T(138, 116 + n * 46 + q * 19, t, 15.5, '#2b1c10', 'start'); }).join('') + '</g>'; });
    if (d.muhur) { var b = 1; s += G(540, 420, C(0, 0, 36, 'none', 'stroke="#8a1f16" stroke-width="4" stroke-opacity=".85"') + C(0, 0, 28, 'none', 'stroke="#8a1f16" stroke-width="1.500" stroke-opacity=".85"') + T(0, -3, 'KABUL', 13, '#8a1f16') + T(0, 12, 'EDİLDİ', 13, '#8a1f16'), b, -14); }
    s += R(648, 380, 62, 56, '#26374f', 8) + E(679, 380, 31, 8, '#101a2a') + E(679, 380, 22, 5, '#1f3a6b');
    var kx = 560 + Math.sin(d.t * 2) * 4, ky = 126 + Math.min(M.length, 7) * 46; s += G(d.muhur ? 660 : kx, d.muhur ? 330 : ky, P('M0 0L60-92', '#e8dcc0', 4) + P('M28-44Q44-104 92-128 92-74 44-34 34-34 28-44z', '#b5a67e', 1.2, '#f6f0df') + P('M28-44Q60-84 92-128', '#b5a67e', 1.5) + P('M0 0l5-12 4 3z', '', 0, '#1b1f2a'), .8);
    return s;
  }

  function ilAd(d) { return d.il == null ? 'Doğu' : IL[d.il][0]; }
  /* bir gündem maddesi: sorun → iki delege → karar taslağı → oylama */
  function madde(m, sorun, a, b, soru, sik, kabul) {
    return [{ m: m, yer: 'kursu', kim: 'Kürsü', rol: 'Başkan maddeyi görüşmeye açıyor', y: sorun }, { m: m, yer: a[0], kim: a[1], y: a[2] }, { m: m, yer: b[0], kim: b[1], y: b[2] },
      { m: m, k: 'taslak', kim: 'Söz sende', y: soru, sik: sik, d: 'Oylamaya geç' }, { m: m, k: 'oy', kim: 'Oylama', y: sik[0][0], kabul: kabul, ret: 'Kongrede herkes oyunda serbestti; karar çoğunluğun oyuyla alındı.' }];
  }

  S.ekle('erzurum-kongresi', {
    s: [
      { tur: 'canli', k: 'Yola çıkış', ad: 'Temmuz 1919: yola çıkıyorsun', g: 'Sen bir doğu ilinin delegesisin. Önce ülkenin durumunu öğren, sonra ilini seçip Erzurum’a git.', sahne: harita,
        adim: [
          { kim: 'Anlatıcı', y: 'Birinci Dünya Savaşı bitti, Osmanlı Devleti yenildi. Ülkenin birçok yeri işgal altında. Doğu illerinin geleceğini konuşmak için Erzurum’da bir kongre toplanacak.', d: 'Haritayı incele' },
          { k: 'nokta', kim: 'Çantandaki haberler', y: 'Haritadaki dört yere dokun ve son aylarda olanları oku.', hepsi: true, d: 'Delege ol', s: { baslik: 'Ekim 1918 – Haziran 1919' }, L: [
            ['Mondros', 48, YY(39.75), '30 Ekim 1918’de Mondros Ateşkes Antlaşması imzalandı. 24. maddesine göre altı doğu ilinde karışıklık çıkarsa İtilaf Devletleri buraları işgal edebilecekti.'],
            ['İzmir', X(27.4), YY(38.25), '15 Mayıs 1919’da Yunan ordusu İzmir’i işgal etti. Halk yurdun her yanında mitinglerle işgali protesto etti.'],
            ['Samsun', X(36.33), YY(41.29), 'Mustafa Kemal Paşa 19 Mayıs 1919’da Samsun’a çıktı.'],
            ['Amasya', X(35.5), YY(40.1), '22 Haziran 1919’da Amasya Genelgesi yayımlandı. Milletin bağımsızlığını yine milletin kendi azim ve kararının kurtaracağı duyuruldu.']] },
          { k: 'nokta', al: 'il', kim: 'Delege seçimi', y: 'Kongreye Erzurum, Trabzon, Sivas, Bitlis ve Van illerinden delegeler katılıyor. Hangi ilin delegesi olacaksın?', d: 'Yola çık', s: { baslik: 'Temmuz 1919' }, L: [
            ['Trabzon', X(39.72), YY(41), 'Karadeniz kıyısındasın. Halk, bölgenin yurttan koparılmasından endişeli.'],
            ['Erzurum', X(41.27), YY(39.9), 'Kongrenin ev sahibisin. Şehir savaşta işgal gördü, bir daha yaşamak istemiyor.'],
            ['Sivas', X(37.02), YY(39.75), 'İç kesimlerden geliyorsun. Birkaç hafta sonra bütün yurdu toplayacak kongre de senin şehrinde yapılacak.'],
            ['Bitlis', X(41.75), YY(38.4), 'Şehrin savaşta büyük yıkım gördü. Halk güvenlik istiyor.'],
            ['Van', X(43.5), YY(38.49), 'En doğudan geliyorsun. Yol uzun, ama ilinin sesi kongrede duyulmalı.']] },
          { kim: 'Anlatıcı', s: { git: true, baslik: 'Erzurum yolunda' }, f: function (d) { return { y: d.il === 1 ? 'Kongre senin şehrinde. Diğer illerden gelen delegeleri karşılıyorsun; bazıları yolda günler geçirdi.' : 'Tren yok, yollar bozuk. ' + ['Trabzon’dan', '', 'Sivas’tan', 'Bitlis’ten', 'Van’dan'][d.il] + ' at arabasıyla günler süren bir yolculuğa çıkıyorsun.' }; } },
          { k: 'sec', kim: 'Hemşehrilerin', y: 'Seni seçenler bir istekle geldi. Kongrede en çok neyi savunacaksın?', sik: [
            ['Topraklarımız bölünmesin.', 'Bunu aklında tut. Kongrenin ilk maddesi vatanın bütünlüğü olacak.'],
            ['Kararları millet versin.', 'Bunu aklında tut. Kongrede millî irade ve meclis de konuşulacak.'],
            ['Başka bir devletin yönetimine girmeyelim.', 'Bunu aklında tut. Manda konusu en çok tartışılan konulardan biri olacak.']] }
        ], son: function (d) { return ilAd(d) + ' delegesi olarak Erzurum’dasın. Kongre 10 Temmuz’da açılacaktı; delegelerin bir bölümü yetişemediği için 23 Temmuz’a ertelendi.'; } },

      { tur: 'canli', k: 'Açılış', ad: '23 Temmuz 1919: kongre açılıyor', g: 'Beş doğu ilinin delegeleriyle aynı salondasın. Yoklamaya katıl, başkanı seç.', sahne: salon, ilk: { paket: 'once' },
        adim: [
          { kim: 'Anlatıcı', y: 'Erzurum’da bir okul binasındasın. Pencereden Palandöken görünüyor. Salonda yaklaşık 60 delege var: çiftçiler, öğretmenler, din adamları, tüccarlar, eski askerler.' },
          { kim: 'Hoca Raif Efendi', rol: 'Erzurum delegesi, geçici başkan', y: function (d) { return 'Kongreyi Hoca Raif Efendi açıyor ve yoklama yapıyor. ' + ilAd(d) + ' adı okunuyor, sıra sende.'; }, d: 'Buradayım!' },
          { yer: 5, kim: 'Bir delege', rol: 'Temsilî söz', y: 'Başkanlığa Mustafa Kemal Paşa’yı öneriyorum. Samsun’dan beri milletin birleşmesi için çalışıyor.' },
          { yer: 8, kim: 'Başka bir delege', rol: 'Temsilî söz', y: 'Paşa askerlikten daha yeni ayrıldı. Başkanı acele etmeden, konuşarak seçelim.' },
          { k: 'taslak', kim: 'Söz sende', y: 'Mustafa Kemal Paşa Temmuz başında askerlikten neden ayrılmıştı?', sik: [
            ['İstanbul’a geri çağrıldı, dönmeyip milletin içinde çalışmayı seçti.', 'Doğru. 8-9 Temmuz gecesi görevinden ve askerlikten ayrıldı. Kongreye sivil olarak katılıyor.'],
            ['Kongreye asker alınmadığı için izne çıktı.', 'Hayır. İzin değildi; İstanbul’a dönmesi istendi, dönmedi ve görevinden ayrıldı.'],
            ['Savaş bittiği için emekli oldu.', 'Hayır. Emeklilik değildi. İstanbul’a geri çağrılması üzerine ayrıldı.']], d: 'Oylamaya geç' },
          { k: 'oy', kim: 'Oylama', y: 'Kongre başkanlığına Mustafa Kemal Paşa seçilsin.', kabul: 'Mustafa Kemal Paşa oy çokluğuyla kongre başkanı seçildi.', ret: 'Her delege gibi sen de oyunda serbestsin.' },
          { yer: 'kursu', s: { paket: 'sonra' }, kim: 'Kürsü', rol: 'Mustafa Kemal Paşa’nın açılış konuşması', y: 'Başkan ülkenin içinde bulunduğu durumu anlatıyor. Kurtuluşun milletin kendi gücüyle ve milletin iradesine dayanan bir yönetimle olacağını söylüyor.' },
          { k: 'sec', kim: 'Yanındaki delege soruyor', y: 'Sen bu kongreden ne bekliyorsun?', sik: [
            ['Yalnız kendi ilimizi korumayı', 'Kongre bölgesel toplandı. Bakalım alınan kararlar yalnız bu bölge için mi olacak?'],
            ['Bütün yurdu ilgilendiren kararlar', 'Kararları dinlerken buna dikkat et: hangileri bütün yurdu ilgilendiriyor?']] }
        ], son: 'Kongre iki hafta sürecek. Sırada kararların görüşülmesi var: dinleyecek, karar metnini önerecek ve oy vereceksin.' },

      { tur: 'canli', k: 'Kararlar 1', ad: 'Görüşmeler: vatan ve savunma', g: 'Önce delegeleri dinle, sonra karar metnini sen öner. Kararı el kaldırarak oyla.', sahne: salon, gundem: ['Vatanın bütünlüğü', 'İşgale karşı savunma', 'Geçici hükûmet', 'Kuvâ-yı Milliye ve millî irade'],
        adim: [].concat(
          madde(0, 'Mondros’un 24. maddesi doğu illerinin işgaline kapı açıyor. Bölgenin yurttan koparılması isteniyor. Vatanın sınırları için ne diyeceğiz?',
            [5, 'Trabzon delegesi (temsilî)', 'Biz önce kendi kıyılarımızı düşünelim. Herkes kendi ilini kurtarırsa yurt da kurtulur.'], [8, 'Van delegesi (temsilî)', 'Van düşerse Erzurum’a, Erzurum düşerse Sivas’a gelirler. Parça parça kurtuluş olmaz.'],
            'Karar metni nasıl yazılsın?', [
              ['Millî sınırlar içinde vatan bir bütündür, parçalanamaz.', 'Önerin kürsüden okundu. Böylece ilk kez millî sınırlardan söz edilmiş oluyor.'],
              ['Her il kendi sınırını kendisi belirler.', 'Olmaz. Bu, bölgenin parça parça koparılmasını kolaylaştırır. Kongre tam tersini savunuyor.'],
              ['Yalnız doğu illeri bir bütündür, batı ayrı düşünülür.', 'Olmaz. Kongre bölgesel toplandı ama kararını bütün vatan için alıyor.']], 'Kabul edildi. Bu karar daha sonra Misakımillî’ye temel olacak.'),
          madde(1, 'İzmir işgal edildi, başka yerler de sırada olabilir. Yabancı işgaline ve karışmasına karşı millet ne yapacak?',
            [5, 'Sivas delegesi (temsilî)', 'Devletlere telgraf çekelim, haklı olduğumuzu anlatalım. Belki vazgeçerler.'], [7, 'Erzurum delegesi (temsilî)', 'Aylardır telgraf çekiyoruz, işgaller durmadı. Hükûmet dağılsa bile millet kendini savunmalı.'],
            'Karar metni nasıl yazılsın?', [
              ['Yabancı işgaline ve karışmasına karşı millet birlikte kendini savunacak ve direnecektir.', 'Önerin kürsüden okundu. Osmanlı Hükûmeti dağılsa bile savunma sürecek.'],
              ['İşgaller yalnız telgraflarla protesto edilecektir.', 'Yetmez. Protestolar sürüyor ama işgaller durmadı. Kongre direnme kararı alıyor.'],
              ['Savunma yalnız İstanbul Hükûmetinin işidir.', 'Olmaz. İstanbul Hükûmeti işgallere karşı koyamıyor. Görev millete düşüyor.']], 'Kabul edildi. Kurtuluş için topyekûn direnme kararı alındı.'),
          madde(2, 'İstanbul Hükûmeti baskı altında. Vatanı koruyamazsa işleri kim yürütecek?',
            [7, 'Bitlis delegesi (temsilî)', 'Yeni bir hükûmet kurmak ağır bir söz. İstanbul’u bekleyelim, belki toparlanır.'], [8, 'Trabzon delegesi (temsilî)', 'Beklerken vatan elden giderse? Yalnız hükûmet koruyamazsa devreye girecek bir çare yazalım.'],
            'Karar metni nasıl yazılsın?', [
              ['İstanbul Hükûmeti vatanı koruyamazsa geçici bir hükûmet kurulacaktır.', 'Önerin kürsüden okundu. Bu hükûmeti millî kongre seçecek; kongre toplanmamışsa seçimi Temsil Heyeti yapacak.'],
              ['Hükûmeti hemen bugün Erzurum delegeleri kursun.', 'Olmaz. Karar bir şarta bağlı: hükûmet vatanı koruyamazsa. Seçimi de millî kongre yapacak.'],
              ['Ne olursa olsun İstanbul Hükûmetinin dediği yapılır.', 'Olmaz. Kongre vatan ve bağımsızlık tehlikeye girerse çaresiz kalmak istemiyor.']], 'Kabul edildi. Geçici bir hükûmet kurulmasından ilk kez söz edildi.'),
          madde(3, 'Yurdun birçok yerinde halk silahlanıp Kuvâ-yı Milliye birliklerini kurdu. Bu güç neye dayanacak, son sözü kim söyleyecek?',
            [5, 'Erzurum delegesi (temsilî)', 'Son sözü komutanlar söylesin. Savaş asker işidir.'], [8, 'Sivas delegesi (temsilî)', 'Cephede asker olur ama kararın sahibi millettir. Güç milletten gelmezse uzun sürmez.'],
            'Karar metni nasıl yazılsın?', [
              ['Kuvâ-yı Milliye’yi etkili, millî iradeyi egemen kılmak esastır.', 'Önerin kürsüden okundu. Silahlı güç de yönetim de milletin iradesine dayanacak.'],
              ['Bütün kararları komutanlar verir.', 'Olmaz. Kuvâ-yı Milliye millet için var, milletin yerine karar vermek için değil.'],
              ['Kuvâ-yı Milliye dağıtılır, yalnız görüşmeyle yetinilir.', 'Olmaz. İşgal sürerken halkın direniş gücünü dağıtmak yurdu savunmasız bırakır.']], 'Kabul edildi. Millî egemenlik ilkesi açıkça yazıldı.')
        ), son: function (d) { return 'Dört karar metninden ' + d.puan + ' tanesini ilk öneride doğru yazdın.'; } },

      { tur: 'canli', k: 'Kararlar 2', ad: 'Görüşmeler: bağımsızlık ve meclis', g: 'Kongrenin en çok konuşulan konuları bugün masada.', sahne: salon, gundem: ['Ayrıcalıklar', 'Manda ve himaye', 'Meclisin toplanması', 'Temsil Heyeti'],
        adim: [].concat(
          madde(0, 'Bazı devletler azınlıkları bahane edip içişlerimize karışıyor, onlar için yeni ayrıcalıklar istiyor. Nasıl bir karar alalım?',
            [7, 'Van delegesi (temsilî)', 'Öyleyse bütün haklarını kaldıralım, bahane de kalmasın.'], [5, 'Trabzon delegesi (temsilî)', 'Komşularımızın canı, malı kanunun güvencesinde kalmalı. Bizim karşı olduğumuz, egemenliğimizi bozacak ayrıcalıklardır.'],
            'Karar metni nasıl yazılsın?', [
              ['Siyasi egemenliğimizi ve toplumsal dengemizi bozacak ayrıcalıklar verilemez.', 'Önerin kürsüden okundu. Kanunla tanınmış hakların, canın ve malın korunacağı da beyannameye yazılıyor.'],
              ['Azınlıkların bütün hakları kaldırılır.', 'Olmaz. Kongre kanunla tanınmış haklara saygı gösterileceğini bildiriyor; karşı çıktığı şey egemenliği bozan ayrıcalıklardır.'],
              ['Yabancı devletler ne isterse verilir.', 'Olmaz. Her yeni ayrıcalık içişlerimize karışmanın yolunu açar.']], 'Kabul edildi. Egemenliği bozacak ayrıcalıklara kapı kapandı.'),
          madde(1, 'Kimileri güçlü bir devletin yönetimine girmeyi, yani mandayı çare olarak görüyor. Bu çare midir?',
            [8, 'Bir delege (temsilî)', 'Yorgunuz, paramız yok. Güçlü bir devlet bize yol gösterse, ayağa kalkınca ayrılsak olmaz mı?'], [5, 'Bir başka delege (temsilî)', 'Yönetimini başkasına veren, onu kolay geri alamaz. Yoksul kalabiliriz ama bağımsız kalmalıyız.'],
            'Karar metni nasıl yazılsın?', [
              ['Manda ve himaye kabul olunamaz.', 'Önerin kürsüden okundu. Bağımsızlığın koşulsuz olacağı ilk kez burada karar altına alınıyor.'],
              ['Manda yalnız on yıllığına kabul edilir.', 'Olmaz. Süresi ne olursa olsun mandada kararları başka bir devlet verir. Kongre tam bağımsızlık istiyor.'],
              ['Hangi devletin mandası olacağına sonra karar verilir.', 'Olmaz. Sorun hangi devlet olduğu değil; kongre mandanın kendisini reddediyor.']], 'Kabul edildi. Manda konusu Sivas Kongresi’nde yeniden tartışılacak ve kesin olarak reddedilecek.'),
          madde(2, 'Mebuslar Meclisi aylardır kapalı. Hükûmet kimseye hesap vermeden anlaşmalar yapabiliyor. Ne isteyelim?',
            [8, 'Sivas delegesi (temsilî)', 'Hükûmete bir mektup yazıp işlerini düzgün yapmasını rica edelim.'], [5, 'Erzurum delegesi (temsilî)', 'Rica yetmez. Meclis toplansın, hükûmetin yaptıklarını milletin vekilleri denetlesin.'],
            'Karar metni nasıl yazılsın?', [
              ['Meclisin hemen toplanması ve hükûmetin Meclis denetimine girmesi için çalışılacaktır.', 'Önerin kürsüden okundu. Hükûmetin işlerini milletin vekilleri denetleyecek.'],
              ['Meclis kapatılsın, kararları hükûmet tek başına versin.', 'Olmaz. Milletin sesi bütünüyle kesilir. Kongre millî iradeyi egemen kılmak istiyor.'],
              ['Meclis ancak savaş bütünüyle bitince toplansın.', 'Olmaz. Asıl şimdi, önemli kararlar alınırken denetim gerekiyor.']], 'Kabul edildi. Meclisin derhâl toplanması istendi.'),
          [{ m: 3, yer: 'kursu', kim: 'Kürsü', rol: 'Son konu', y: 'Kararlar yazıldı. Kongre dağılınca bu kararları kim uygulayacak?' },
            { m: 3, k: 'taslak', kim: 'Söz sende', y: 'Kongre dağılınca işleri kim yürütsün?', sik: [
              ['Delegelerin seçtiği bir Temsil Heyeti', 'Öyle oldu. Başkanlığını Mustafa Kemal Paşa’nın yaptığı dokuz kişilik Temsil Heyeti seçildi.'],
              ['İstanbul Hükûmeti', 'Olmaz. İstanbul Hükûmeti kongreye karşı. Kararları uygulayacak ayrı bir heyet gerekiyor.'],
              ['Her il kendi başına', 'Olmaz. Kongre birliği sağlamak için toplandı; ortak bir heyet gerekiyor.']], d: 'Oylamaya geç' },
            { m: 3, k: 'oy', kim: 'Oylama', y: 'Dokuz kişilik bir Temsil Heyeti kurulsun.', kabul: 'Temsil Heyeti kuruldu. TBMM açılana kadar bir yürütme organı gibi çalışacak.', ret: 'Oyun tutanağa geçti, karar çoğunlukla alındı.' },
            { m: 4, k: 'taslak', kim: 'Yanındaki delege soruyor', y: 'Yalnız doğu illerinden delegeler vardı. Bu kongreye nasıl bir kongre diyelim?', sik: [
              ['Toplanışı bölgesel, kararları millî', 'Doğru. Beş ilin delegeleri bütün yurdu ilgilendiren kararlar aldı.'],
              ['Toplanışı da kararları da bölgesel', 'Kararlara bak: vatanın bütünlüğü, manda, meclis. Bunlar bütün yurdu ilgilendiriyor.'],
              ['Toplanışı millî, kararları bölgesel', 'Tam tersi. Bütün yurttan delegelerin katıldığı kongre Sivas’ta toplanacak.']] }]
        ), son: function (d) { return 'Bu oturumda beş sorudan ' + d.puan + ' tanesini ilk seferde bildin. Kongre kararlarını bir beyannameyle bütün yurda duyuracak; yazman sensin.'; } },

      { tur: 'canli', k: 'Beyanname', ad: '7 Ağustos 1919: beyannameyi yaz', g: 'Kongrenin yazmanı sensin. Boşluğa gelecek sözü seç; doğru satır kâğıda geçer.', sahne: kagit,
        adim: [
          ['Millî sınırlar içinde vatan bir ____, parçalanamaz.', ['bütündür', 'bölgedir', 'ildir'], ['Millî sınırlar içinde vatan bir bütündür, parçalanamaz.'], 'Bu karar vatanın bölünmezliğini anlatıyor.'],
          ['Yabancı işgaline karşı millet birlikte ____.', ['direnecektir', 'bekleyecektir', 'göç edecektir'], ['Yabancı işgaline karşı millet birlikte direnecektir.'], 'Kongre işgale karşı savunma ve direnme kararı aldı.'],
          ['İstanbul Hükûmeti vatanı koruyamazsa ____ bir hükûmet kurulacaktır.', ['geçici', 'yabancı', 'askerî'], ['İstanbul Hükûmeti vatanı koruyamazsa', 'geçici bir hükûmet kurulacaktır.'], 'Hükûmet, vatanı koruyacak bir yönetim kurulana dek görev yapacaktı.'],
          ['Kuvâ-yı Milliye’yi etkili, ____ egemen kılmak esastır.', ['millî iradeyi', 'komutanları', 'sarayı'], ['Kuvâ-yı Milliye’yi etkili, millî iradeyi', 'egemen kılmak esastır.'], 'Kongre son sözü millete veriyor.'],
          ['Siyasi egemenliğimizi bozacak ____ verilemez.', ['ayrıcalıklar', 'vergiler', 'görevler'], ['Siyasi egemenliğimizi ve toplumsal dengemizi', 'bozacak ayrıcalıklar verilemez.'], 'Karşı çıkılan şey yeni ayrıcalıklardı.'],
          ['____ ve himaye kabul olunamaz.', ['Manda', 'Meclis', 'Kongre'], ['Manda ve himaye kabul olunamaz.'], 'Başka bir devletin yönetimine girmek reddedildi.'],
          ['Hükûmetin işleri ____ denetimine girmelidir.', ['Meclisin', 'ordunun', 'İtilaf Devletlerinin'], ['Meclis hemen toplanmalı, hükûmetin işleri', 'Meclisin denetimine girmelidir.'], 'Denetim milletin vekillerinin, yani Meclisin işidir.']
        ].map(function (a, i) { return { k: 'taslak', kim: (i + 1) + '. madde', y: a[0], sik: a[1].map(function (w, n) { return [w, n ? 'Bu söz uymaz. ' + a[3] : 'Satır kâğıda geçti.']; }), yaz: ['satir', a[2]], d: i < 6 ? 'Sonraki madde' : 'Beyannameyi bitir' }; }).concat([
          { kim: 'Yazman', y: 'Beyanname hazır. Yurdun her yanına telgrafla gönderilecek.', d: 'Mühürle' }, { kim: 'Anlatıcı', s: { muhur: true }, y: 'Erzurum Kongresi 7 Ağustos 1919’da sona erdi. Delegeler illerine döndü, gözler Sivas’a çevrildi.' }]),
        son: function (d) { return 'Yedi maddeden ' + d.puan + ' tanesini ilk seferde doğru tamamladın.'; } },

      { k: 'Sıralama', ad: 'Bağımsızlık yolunda', g: 'Millî Mücadele’nin hazırlık dönemini ilk olaydan başlayarak sırala.', oge: ['Mondros Ateşkes Antlaşması', 'İzmir’in işgali', 'Mustafa Kemal Paşa’nın Samsun’a çıkışı', 'Amasya Genelgesi', 'Erzurum Kongresi', 'Sivas Kongresi', 'TBMM’nin açılışı'], son: 'Doğru. Erzurum’da alınan kararlar Sivas’ta bütün yurdun kararı oldu, 23 Nisan 1920’de TBMM açıldı.' }
    ],
    q: [
      ['Erzurum Kongresi’nin toplanışı bölgeseldir. Kararlarının millî sayılmasının nedeni nedir?', ['Bütün yurdu ilgilendirmeleri', 'Bütün illerden delege gelmesi', 'İstanbul Hükûmetinin onaylaması', 'Yalnız askerlerce alınmaları'], 'Delegeler doğu illerindendi ama vatanın bütünlüğü, manda ve meclis gibi kararlar bütün yurdu ilgilendiriyordu.'],
      ['“Manda ve himaye kabul olunamaz.” kararı hangi ilkeyle doğrudan ilgilidir?', ['Tam bağımsızlık', 'Laiklik', 'Devletçilik', 'İnkılapçılık'], 'Manda, başka bir devletin yönetimine girmektir. Reddedilmesi tam bağımsızlık isteğini gösterir.'],
      ['Kongre geçici bir hükûmetin hangi durumda kurulacağını kararlaştırdı?', ['İstanbul Hükûmeti vatanı koruyamazsa', 'Savaş bütünüyle bitince', 'İtilaf Devletleri izin verirse', 'Mebuslar Meclisi kapanınca'], 'Karar bir şarta bağlıydı: hükûmetin vatanın bağımsızlığını sağlayamaması.'],
      ['Mondros’un 24. maddesi Erzurum Kongresi’nin toplanmasında neden etkili oldu?', ['Doğu illerinin işgaline kapı açtığı için', 'Meclisi kapattığı için', 'İzmir’i Yunanistan’a verdiği için', 'Orduyu büyüttüğü için'], 'Madde, altı doğu ilinde karışıklık çıkarsa işgal hakkı tanıyordu.'],
      ['Millî iradenin egemen kılınması kararı aşağıdakilerden hangisini gösterir?', ['Yönetimde son sözün millete ait olması', 'Kararların komutanlarca alınması', 'Azınlıklara ayrıcalık verilmesi', 'Savaştan vazgeçilmesi'], 'Millî irade milletin isteği ve kararıdır; egemenliğin millete ait olması amaçlanır.'],
      ['Temsil Heyetinin görevi neydi?', ['Kongre kararlarını uygulamak', 'Osmanlı tahtına aday belirlemek', 'İtilaf Devletleriyle ordu kurmak', 'Yalnız Erzurum’u yönetmek'], 'Heyet, TBMM açılana kadar millî mücadeleyi yürüten organ oldu.'],
      ['Aşağıdaki kararlardan hangisi Misakımillî’ye temel oluşturmuştur?', ['Millî sınırlar içinde vatanın bir bütün olması', 'Temsil Heyetinin dokuz kişi olması', 'Başkanın oylamayla seçilmesi', 'Kongrenin 23 Temmuz’da açılması'], 'Millî sınırlar ve vatanın bölünmezliği düşüncesi Misakımillî’de yeniden yer aldı.'],
      ['Erzurum Kongresi ile Sivas Kongresi arasındaki ilişki nedir?', ['Erzurum kararları Sivas’ta bütün yurdu kapsadı', 'Sivas, Erzurum kararlarını iptal etti', 'İkisi aynı gün toplandı', 'Sivas daha önce toplandı'], 'Sivas Kongresi (4 Eylül 1919) Erzurum kararlarını benimsedi ve bütün yurda genişletti.']
    ]
  });
})();
