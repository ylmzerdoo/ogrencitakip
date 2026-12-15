/* Atölyeler: her şeyin sahnede elle yapıldığı serbest deneyler (devre, enerji parkı, yoğunluk havuzu, mercek masası, lazer). */
(function () {
  var { R, C, E, P, L, T, Y, G, ok, lab, cim, gece, pil, ampul, alev, golge, kisi, rnd } = SIM.ciz, sayi = SIM.sayi, PI = Math.PI;
  function sinirla(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ================= devre atölyesi ================= */
  var X0 = 180, Y0 = 50, AD = 60, SU = 10, SA = 7, PARCA = { pil: ['Pil', 55], ampul: ['Ampul', 150], anahtar: ['Anahtar', 240], direnc: ['Direnç', 325], kablo: ['Kablo', 410] };
  function px(p, u) { var k = p['k' + u]; return k ? k : [X0 + p[u][0] * AD, Y0 + p[u][1] * AD]; }
  function kare(x, y) { return [sinirla(Math.round((x - X0) / AD), 0, SU - 1), sinirla(Math.round((y - Y0) / AD), 0, SA)]; }
  function gecirgen(p) { return p.ka || p.kb || p.gev ? 0 : p.t === 'pil' ? 2 : p.t === 'ampul' ? .1 : p.t === 'direnc' ? .05 : p.t === 'kablo' || p.on ? 100 : 0; }
  /* düğüm gerilimleri: her parça iletkenlik, pil ayrıca akım kaynağı (1,5 V, iç direnç 0,5 ohm) */
  function coz(Lp) {
    var N = {}, n = 0, A = [], b = [], i, j, k;
    function dg(u) { var a = u.join(); if (!(a in N)) N[a] = n++; return N[a]; }
    Lp.forEach(function (p) { p.i = dg(p.a); p.j = dg(p.b); });
    for (i = 0; i < n; i++) { A.push(new Array(n).fill(0)); A[i][i] = 1e-9; b.push(0); }
    Lp.forEach(function (p) { var g = p.g = gecirgen(p); A[p.i][p.i] += g; A[p.j][p.j] += g; A[p.i][p.j] -= g; A[p.j][p.i] -= g; if (p.t === 'pil') { b[p.j] += 1.5 * g; b[p.i] -= 1.5 * g; } });
    for (i = 0; i < n; i++) { k = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; var z = A[i]; A[i] = A[k]; A[k] = z; z = b[i]; b[i] = b[k]; b[k] = z; for (j = i + 1; j < n; j++) { var c = A[j][i] / A[i][i]; if (!c) continue; for (k = i; k < n; k++) A[j][k] -= c * A[i][k]; b[j] -= c * b[i]; } }
    for (i = n - 1; i >= 0; i--) { for (j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; }
    Lp.forEach(function (p) { var v = b[p.i] - b[p.j]; p.V = Math.abs(v); p.I = p.g * (v + (p.t === 'pil' ? 1.5 : 0)); if (Math.abs(p.I) < 1e-5) p.I = 0; p.p = p.t === 'ampul' ? Math.min(1, Math.sqrt(p.I * p.I * 10) / 1.35) : 0; });
    return Lp;
  }
  function P_(t, a, b, o) { return Object.assign({ t: t, a: a, b: b, f: 0 }, o || {}); }
  var ORNEK = {
    seri: function () { return [P_('pil', [2, 6], [4, 6]), P_('pil', [4, 6], [6, 6]), P_('kablo', [6, 6], [8, 6]), P_('kablo', [8, 6], [8, 2]), P_('ampul', [6, 2], [8, 2]), P_('ampul', [4, 2], [6, 2]), P_('kablo', [4, 2], [2, 2]), P_('anahtar', [2, 2], [2, 6], { on: true })]; },
    paralel: function () { return [P_('pil', [2, 7], [4, 7]), P_('pil', [4, 7], [6, 7]), P_('kablo', [6, 7], [8, 7]), P_('kablo', [8, 7], [8, 4]), P_('kablo', [8, 4], [8, 2]), P_('ampul', [4, 4], [6, 4]), P_('ampul', [4, 2], [6, 2]), P_('kablo', [6, 4], [8, 4]), P_('kablo', [6, 2], [8, 2]), P_('kablo', [2, 2], [4, 2]), P_('kablo', [2, 4], [4, 4]), P_('kablo', [2, 2], [2, 4]), P_('anahtar', [2, 4], [2, 7], { on: true })]; }
  };
  function parcaCiz(p, d) {
    var a = px(p, 'a'), b = px(p, 'b'), ux = b[0] - a[0], uy = b[1] - a[1], u = Math.hypot(ux, uy) || 1, ac = Math.atan2(uy, ux) * 180 / PI, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, s = '', i, I = Math.abs(p.I);
    function tel(x1, x2) { return L(x1, 0, x2, 0, '#1d2b3f', 9) + L(x1, 0, x2, 0, p.t === 'kablo' ? '#d5482f' : '#c9733a', 5) + L(x1, -1.5, x2, -1.5, '#fff', 1.4, 'stroke-opacity=".45"'); }
    s += p.t === 'kablo' ? tel(-u / 2, u / 2) : p.t === 'anahtar' ? tel(-u / 2, -26) + tel(26, u / 2) : tel(-u / 2, -20) + tel(20, u / 2);
    if (p.t === 'pil') s += G(0, 0, pil(3, 0, 1.15));
    if (p.t === 'direnc') s += R(-30, -11, 60, 22, '#e8cf9f', 9, 'stroke="#8a6a3c" stroke-width="1.5"') + R(-19, -11, 6, 22, '#7a3f1d') + R(-7, -11, 6, 22, '#1c2735') + R(5, -11, 6, 22, '#c4281f') + R(18, -11, 4, 22, '#d8a92e') + R(-28, -8, 56, 4, '#fff', 2, 'fill-opacity=".5"');
    if (p.t === 'anahtar') s += R(-40, -14, 80, 28, '#e9eff6', 7, 'stroke="#8a9bb2" stroke-width="2"') + C(-26, 0, 7, '#c9733a', 'stroke="#7d4318"') + C(26, 0, 7, '#c9733a', 'stroke="#7d4318"') + G(-26, 0, R(-4, -5, 60, 10, 'url(#g-metal)', 4, 'stroke="#54657c"') + R(44, -8, 20, 16, '#1e4e8c', 5), 1, p.on ? 0 : -38);
    if (p.t === 'ampul') s += R(-27, -13, 54, 26, '#33445c', 8) + R(-23, -10, 46, 6, '#fff', 3, 'fill-opacity=".2"');
    s = G(mx, my, s, 1, ac);
    if (I > .002 && !d.sade) for (i = 0; i < u / 22; i++) { var q = ((i * 22 + p.f) % u + u) % u; if (p.t !== 'kablo' && Math.abs(q - u / 2) < 34) continue; s += C(a[0] + ux * q / u, a[1] + uy * q / u, 4, '#ffe66b', 'stroke="#8a5a00" stroke-width="1"'); }
    if (p.t === 'ampul') s += G(mx, my, ampul(0, p.gev ? -22 : -4, p.p, 1.05), 1, p.gev ? 24 : 0);
    if (p.t === 'pil' && I > 1.6) s += alev(mx, my - 8, .9, d.t);
    if (d.olc && p.t !== 'kablo') s += Y(Math.max(212, mx), my + (my > 440 ? -26 : 34), sayi(Math.round(p.V * 100) / 100) + ' V   ' + sayi(Math.round(I * 100) / 100) + ' A', 13, '#1b4f93');
    return s;
  }
  function devreCiz(d) {
    coz(d.L); var s = R(0, 0, 760, 500, '#dfe9f4') + R(150, 20, 610, 480, '#f9fbfe') + R(0, 0, 138, 500, '#1e3554') + T(69, 26, 'Parçalar', 15, '#fff'), i, j;
    for (i = 0; i < SU; i++) for (j = 0; j <= SA; j++) s += C(X0 + i * AD, Y0 + j * AD, 2.6, '#b3c4d8');
    Object.keys(PARCA).forEach(function (t) { var y = PARCA[t][1]; s += R(12, y - 18, 114, 78, '#f4f8fc', 10) + G(69, y + (t === 'ampul' ? 30 : 16), t === 'kablo' ? P('M-40 0q20-18 40 0t40 0', '#1d2b3f', 9) + P('M-40 0q20-18 40 0t40 0', '#d5482f', 5) : parcaCiz(P_(t, [0, 0], [0, 0], { ka: [-38, 0], kb: [38, 0], I: 0, V: 0, p: 0 }), { sade: 1 }), t === 'ampul' ? .8 : .95) + T(69, y + 53, PARCA[t][0], 13); });
    if (d.silme) s += R(0, 0, 138, 500, '#b3261e', 0, 'fill-opacity=".82"') + T(69, 240, 'Buraya bırak:', 15, '#fff') + T(69, 264, 'çıkar', 18, '#fff');
    d.L.slice().sort(function (a, b) { return (a.t !== 'kablo') - (b.t !== 'kablo'); }).forEach(function (p) { s += parcaCiz(p, d); ['a', 'b'].forEach(function (u) { var q = px(p, u); s += C(q[0], q[1], 7, '#1d2b3f') + C(q[0], q[1], 4, '#e8b06a'); }); });
    if (!d.L.length) s += T(450, 235, 'Masa boş. Soldan parça sürükle.', 22, '#54657c') + T(450, 265, 'Uçları noktalara denk getir, birleşirler.', 16, '#54657c');
    if (d.L.some(function (p) { return p.t === 'pil' && Math.abs(p.I) > 1.6; })) s += R(250, 4, 410, 34, '#b3261e', 8) + T(455, 27, 'Kısa devre! Akım ampulden geçmiyor, pil ısınıyor.', 16, '#fff');
    return s;
  }
  function devreTut(d) {
    var H = [];
    Object.keys(PARCA).forEach(function (t) { H.push({ k: 'kutu-' + t, x: 69, y: PARCA[t][1] + 18, r: 44, gizli: t !== 'pil', al: function () { d.yeni = null; }, cek: function (x, y) { if (!d.yeni) { d.yeni = P_(t, [0, 0], [0, 0], t === 'anahtar' ? { on: false } : {}); d.L.push(d.yeni); } d.yeni.ka = [x - AD, y]; d.yeni.kb = [x + AD, y]; }, birak: function (x, y) { if (!d.yeni) return; oturt(d, d.yeni, x); d.yeni = null; } }); });
    d.L.forEach(function (p, n) {
      var a = px(p, 'a'), b = px(p, 'b');
      H.push({ k: 'orta' + n, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: 32, gizli: true, al: function () { p.yr = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2]; }, cek: function (x, y) { p.ka = [x - p.yr[0], y - p.yr[1]]; p.kb = [x + p.yr[0], y + p.yr[1]]; d.silme = x < 138; }, birak: function (x, y, git) { d.silme = false; if (git) oturt(d, p, x); }, dokun: function () { if (p.t === 'anahtar') p.on = !p.on; if (p.t === 'ampul') p.gev = !p.gev; } });
      ['a', 'b'].forEach(function (u) { var q = px(p, u); H.push({ k: 'uc' + n + u, x: q[0], y: q[1], r: 19, gizli: true, cek: function (x, y) { p['k' + u] = [x, y]; }, birak: function (x, y, git) { if (!git) return; var e = p[u]; p[u] = kare(x, y); delete p['k' + u]; if (p.a.join() === p.b.join()) p[u] = e; } }); });
    });
    return H;
  }
  function oturt(d, p, x) { if (x < 138) { d.L.splice(d.L.indexOf(p), 1); return; } var e = [p.a, p.b], A = kare(p.ka[0], p.ka[1]), B = kare(p.kb[0], p.kb[1]); delete p.ka; delete p.kb; p.a = A; p.b = B; if (A.join() === B.join()) { if (e[0].join() === e[1].join()) p.b = [A[0] < SU - 1 ? A[0] + 1 : A[0] - 1, A[1]]; else { p.a = e[0]; p.b = e[1]; } } }
  function devreAdim(d, dt) { d.L.forEach(function (p) { p.f += sinirla((p.I || 0) * 260, -170, 170) * dt; }); coz(d.L); var y = yananlar(d); if (y === 1) d.g.a = 1; if (d.g.a && !y && d.L.some(function (p) { return p.t === 'anahtar' && !p.on; }) && d.L.some(function (p) { return p.t === 'ampul'; })) d.g.b = 1; if (y > 1) d.g.c = 1; return true; }
  function yananlar(d) { return d.L.filter(function (p) { return p.t === 'ampul' && p.p > .04; }).length; }
  function sayPar(d, t) { return d.L.filter(function (p) { return p.t === t; }).length; }
  function anaAkim(d) { return Math.round(Math.max.apply(null, [0].concat(d.L.filter(function (p) { return p.t === 'pil'; }).map(function (p) { return Math.abs(p.I || 0); }))) * 100) / 100; }
  function parlak(d) { var m = d.L.filter(function (p) { return p.t === 'ampul' && p.p > .04; }).map(function (p) { return Math.round(p.p * 100); }); return m.length ? m.filter(function (x, i) { return m.indexOf(x) === i; }).join(' ve ') + ' / 100' : 'Yanmıyor'; }

  SIM.ekle('devre-atolyesi', { s: [
    { ad: 'Boş masada devre kur', k: 'Serbest devre', w: 760, h: 500, g: 'Soldaki parçaları masaya sürükle, uçlarını noktalarda birleştir. Uçtan tutup uzatabilir, ortadan tutup taşıyabilirsin. Anahtara dokununca açılır kapanır, ampule dokununca sökülür.', ayar: [['ac', 'olc', 'Voltmetre ve ampermetre değerleri', false]],
      ilk: { L: [], g: {} }, dugme: [['Masayı temizle', function (d) { d.L = []; }], ['Örnek: seri', function (d) { d.L = ORNEK.seri(); }], ['Örnek: paralel', function (d) { d.L = ORNEK.paralel(); }]], surekli: true, adim: devreAdim, ciz: devreCiz, tut: devreTut,
      gorev: '1) Bir ampul yak. 2) Devreye anahtar ekle, ampulü onunla söndür. 3) İki ampulü birlikte yak.', ok: function (d) { return d.g.a && d.g.b && d.g.c; },
      olc: function (d) { return [['Yanan ampul', yananlar(d) + ' / ' + sayPar(d, 'ampul')], ['Parlaklık', parlak(d)], ['Pilden geçen akım', sayi(anaAkim(d)) + ' A'], ['Görev', Object.keys(d.g).length + ' / 3']]; },
      kayit: { s: ['Pil', 'Ampul', 'Yanan', 'Parlaklık', 'Akım (A)'], f: function (d) { return sayPar(d, 'pil') ? [sayPar(d, 'pil'), sayPar(d, 'ampul'), yananlar(d), parlak(d), anaAkim(d)] : 'Önce masaya bir pil koy.'; } },
      son: 'Ampulün yanması için pilin bir ucundan çıkıp öbür ucuna dönen kesintisiz bir yol gerekir. Yol bir yerden koparsa akım durur. Akım ampule uğramadan pile dönerse kısa devre olur; bu tehlikelidir.' },
    { ad: 'Bir ampul sökülürse ne olur?', k: 'Seri – paralel', w: 760, h: 500, g: 'Hazır devrede bir ampule dokun, yuvasından çıksın. Öbür ampul ne yapıyor? Sonra diğer bağlama şeklini dene.', ayar: [['sec', 'm', 'Bağlama', [['seri', 'Seri'], ['paralel', 'Paralel']], 'seri'], ['ac', 'olc', 'Voltmetre ve ampermetre değerleri', true]],
      ilk: { L: [], g: {} }, degisti: function (d, a) { if (a === 'm' || a === '') d.L = ORNEK[d.m](); }, surekli: true, adim: devreAdim, ciz: devreCiz, tut: devreTut,
      gorev: 'İki bağlama için de önce iki ampul takılıyken, sonra biri sökülüyken kaydet.',
      olc: function (d) { return [['Yanan ampul', yananlar(d) + ' / ' + sayPar(d, 'ampul')], ['Parlaklık', parlak(d)], ['Pilden geçen akım', sayi(anaAkim(d)) + ' A']]; },
      kayit: { s: ['Bağlama', 'Sökülen', 'Yanan', 'Parlaklık', 'Akım (A)'], min: 4, f: function (d) { return [d.m === 'seri' ? 'Seri' : 'Paralel', d.L.filter(function (p) { return p.t === 'ampul' && p.gev; }).length, yananlar(d), parlak(d), anaAkim(d)]; } },
      ok: function (d, K) { return ['Seri', 'Paralel'].every(function (b) { return [0, 1].every(function (n) { return K.some(function (r) { return r[0] === b && r[1] === n; }); }); }); },
      son: 'Seri bağlamada akımın tek yolu vardır: bir ampul sökülünce hepsi söner. Paralelde her ampulün ayrı yolu vardır: biri sökülse de diğeri aynı parlaklıkta yanar. Evlerimizdeki lambalar bu yüzden paralel bağlıdır.' }
  ], q: [['Ampulün yanması için devre nasıl olmalıdır?', ['Kesintisiz, kapalı bir yol', 'Bir yerinden kopuk', 'Yalnız pilden oluşan', 'Anahtarı açık'], 'Akım, pilin bir ucundan öbür ucuna dönebilmelidir.'], ['Aynı pilde iki ampul hangi bağlamada daha parlak yanar?', ['Paralel', 'Seri', 'İkisinde aynı', 'Hiçbirinde yanmaz'], 'Paralelde her ampul pilin geriliminin tamamını alır.'], ['Seri bağlı iki ampulden biri sökülürse öbürü ne yapar?', ['Söner', 'Daha parlak yanar', 'Aynı yanar', 'Yanıp söner'], 'Akımın tek yolu kopmuştur.'], ['Pilin iki ucu doğrudan kabloyla bağlanırsa ne olur?', ['Kısa devre olur, pil ısınır', 'Pil dolar', 'Hiçbir şey olmaz', 'Akım sıfırlanır'], 'Direnç çok küçük olduğundan akım çok büyür.'], ['Evlerdeki lambalar neden paralel bağlanır?', ['Biri sönse de diğerleri yansın diye', 'Daha az kablo gitsin diye', 'Hiç akım geçmesin diye', 'Ampuller sönük yansın diye'], 'Her lambanın ayrı yolu ve anahtarı olur.']] });

  /* ================= enerji parkı ================= */
  var NX = [60, 200, 340, 480, 620], YER = { dunya: ['Dünya', 9.8], ay: ['Ay', 1.6], jup: ['Jüpiter', 24.8] }, MT = 70, ZM = 440;
  /* doğal kübik eğri: yükseklik ve eğim (metre) */
  function egri(H) {
    var n = 5, h = 2, a = [0], c = [0], i, z = [0], l = [1], m = [0], b = [], dd = [];
    for (i = 1; i < n - 1; i++) a[i] = 3 / h * (H[i + 1] - H[i]) - 3 / h * (H[i] - H[i - 1]);
    for (i = 1; i < n - 1; i++) { l[i] = 4 * h - h * m[i - 1]; m[i] = h / l[i]; z[i] = (a[i] - h * z[i - 1]) / l[i]; }
    c[n - 1] = 0; for (i = n - 2; i >= 0; i--) { c[i] = (z[i] || 0) - (m[i] || 0) * c[i + 1]; b[i] = (H[i + 1] - H[i]) / h - h * (c[i + 1] + 2 * c[i]) / 3; dd[i] = (c[i + 1] - c[i]) / (3 * h); }
    return function (x) { var i = sinirla(Math.floor(x / h), 0, 3), t = x - i * h; return [Math.max(.05, H[i] + b[i] * t + c[i] * t * t + dd[i] * t * t * t), b[i] + 2 * c[i] * t + 3 * dd[i] * t * t]; };
  }
  function yenile(d) { var e = egri(d.H)(d.x), g = YER[d.y][1]; d.q = 0; d.E = g * e[0] + d.v * d.v / 2; }
  SIM.ekle('enerji-parki', { s: [
    { ad: 'Kendi kaykay parkını kur', k: 'Enerji parkı', w: 780, h: 500, g: 'Turuncu noktaları yukarı aşağı çekerek pisti biçimlendir. Kaykaycıyı tut, istediğin yere bırak.', ayar: [['kay', 'm', 'Kaykaycının kütlesi', 20, 80, 10, 50, ' kg'], ['kay', 's', 'Sürtünme', 0, 10, 1, 0, ''], ['sec', 'y', 'Nerede?', [['dunya', 'Dünya'], ['ay', 'Ay'], ['jup', 'Jüpiter']], 'dunya']],
      ilk: { H: [4, .8, 2, .8, 4.6], x: .3, v: 0, q: 0, E: 0, h0: 0, en: [.3, .3], son: {} }, degisti: function (d, a) { if (a === 'y') { d.v = 0; } yenile(d); if (a === '') d.h0 = egri(d.H)(d.x)[0]; }, surekli: true,
      adim: function (d, dt) {
        if (d.elde) return true; var f = egri(d.H), g = YER[d.y][1], mu = d.s * .018, i, e, co, si, h = dt / 10;
        for (i = 0; i < 10; i++) { e = f(d.x); co = 1 / Math.sqrt(1 + e[1] * e[1]); si = e[1] * co; if (Math.abs(d.v) < .03 && Math.abs(si) <= mu * co + .002) { d.v = 0; break; } var a = -g * si, sr = mu * g * co * h; d.v += a * h; if (Math.abs(d.v) <= sr && mu) d.v = 0; else if (mu) { d.q += sr * Math.abs(d.v); d.v -= Math.sign(d.v) * sr; } d.x += d.v * co * h; if (d.x < 0) { d.x = 0; d.v = Math.abs(d.v); } if (d.x > 8) { d.x = 8; d.v = -Math.abs(d.v); } var k = d.E - d.q - g * f(d.x)[0]; if (Math.abs(d.v) > .4 && k > 0) d.v = Math.sign(d.v) * Math.sqrt(2 * k); }
        d.en = [Math.min(d.en[0], d.x), Math.max(d.en[1], d.x)]; return true;
      },
      tut: function (d) {
        var f = egri(d.H), H = d.H.map(function (h, i) { return { k: 'n' + i, x: NX[i], y: ZM - h * MT, r: 26, cek: function (x, y) { d.H[i] = Math.round(sinirla((ZM - y) / MT, .2, 5) * 10) / 10; yenile(d); d.h0 = Math.max(d.h0, 0); } }; }), e = f(d.x);
        H.push({ k: 'kisi', x: 60 + d.x * MT, y: ZM - e[0] * MT - 34, r: 40, al: function () { d.elde = true; d.v = 0; }, cek: function (x) { d.x = sinirla((x - 60) / MT, .02, 7.98); d.v = 0; yenile(d); }, birak: function () { d.elde = false; d.v = 0; yenile(d); d.h0 = f(d.x)[0]; d.en = [d.x, d.x]; d.xb = d.x; } }); return H;
      },
      gorev: 'Kaykaycıyı sol taraftan bırak. Ortadaki tepe bırakma yüksekliğinden alçakken ve yüksekken dene, ikisini de kaydet.',
      ciz: function (d) {
        var f = egri(d.H), s = (d.y === 'dunya' ? cim(780, 500, ZM) : d.y === 'ay' ? gece(780, 500) + R(0, ZM, 780, 60, '#9a9fa9') : R(0, 0, 780, 500, '#e8cfa8') + [40, 120, 210, 300].map(function (y, i) { return R(0, y, 780, 40, i % 2 ? '#c99a6a' : '#b9825a', 0, 'fill-opacity=".6"'); }).join('') + R(0, ZM, 780, 60, '#9b6b47')), i, yol = '', e = f(d.x), g = YER[d.y][1], x, kx, ky;
        for (i = 0; i <= 5; i++) s += L(30, ZM - i * MT, 640, ZM - i * MT, d.y === 'ay' ? '#fff' : '#1d2b3f', 1, 'stroke-opacity=".22" stroke-dasharray="4 7"') + Y(26, ZM - i * MT + 4, i + ' m', 12);
        for (i = 0; i <= 80; i++) { x = i / 10; yol += (i ? 'L' : 'M') + (60 + x * MT) + ' ' + (ZM - f(x)[0] * MT).toFixed(1); }
        for (i = 0; i <= 16; i++) { x = i / 2; s += L(60 + x * MT, ZM - f(x)[0] * MT + 4, 60 + x * MT, ZM, '#7a8798', 3.5, 'stroke-opacity=".75"'); }
        s += P(yol, '#22303f', 13) + P(yol, '#8fa0b5', 7) + P(yol, '#fff', 1.6, '', 'stroke-dasharray="9 8" stroke-opacity=".8"');
        if (d.h0) s += L(60, ZM - d.h0 * MT, 620, ZM - d.h0 * MT, '#c2540a', 2.5, 'stroke-dasharray="10 6"') + Y(130, ZM - d.h0 * MT - 10, 'Bırakma ' + sayi(Math.round(d.h0 * 10) / 10) + ' m', 13, '#a3440a');
        d.H.forEach(function (h, j) { s += C(NX[j], ZM - h * MT, 11, '#ff8a1f', 'stroke="#fff" stroke-width="3"'); });
        kx = 60 + d.x * MT; ky = ZM - e[0] * MT; var ac = -Math.atan(e[1]) * 180 / PI, yon = d.v < -.05 ? -1 : 1;
        s += G(kx, ky - 7, C(-15, -3, 5.5, '#1c2735') + C(15, -3, 5.5, '#1c2735') + P('M-29-13q4 4 9 4h40q5 0 9-4', '#c4281f', 6) + G(0, -11, '<g transform="scale(' + yon + ' 1)">' + kisi(0, 0, .6 + d.m / 220, '#7a3fb0') + P('M-11-83q0-13 11-13t11 13z', '', 0, '#f2b417') + '</g>'), 1, ac);
        if (Math.abs(d.v) > .4) { var u = sinirla(d.v * 9, -95, 95), c2 = Math.cos(ac * PI / 180), s2 = Math.sin(ac * PI / 180); s += ok(kx, ky - 46, kx + u * c2, ky - 46 + u * s2, '#1f8a55', 7); }
        var pe = g * e[0], ke = d.elde ? 0 : Math.max(0, d.E - d.q - pe), top = Math.max(g * 5.2, d.E), B = [['Potansiyel', pe, '#1b5fb0'], ['Kinetik', ke, '#1f8a55'], ['Isı', d.q, '#d9480f'], ['Toplam', pe + ke + d.q, '#6b4bb0']];
        s += R(652, 14, 122, 400, '#fff', 12, 'fill-opacity=".93" stroke="#8a9bb2"') + T(713, 36, 'Enerji', 16); B.forEach(function (b, j) { var X = 664 + j * 26, H = 270 * Math.min(1, b[1] / top); s += R(X, 60, 20, 270, '#e6edf5', 4) + R(X, 330 - H, 20, H, b[2], 4) + '<g transform="translate(' + (X + 15) + ' 338) rotate(90)">' + T(0, 0, b[0], 12.5, '#14243a', 'start') + '</g>'; });
        return s;
      },
      olc: function (d) { var e = egri(d.H)(d.x)[0], g = YER[d.y][1], pe = g * e, ke = Math.max(0, d.E - d.q - pe); return [['Yükseklik', sayi(Math.round(e * 10) / 10) + ' m'], ['Sürat', sayi(Math.round(Math.abs(d.v) * 10) / 10) + ' m/s'], ['Potansiyel', Math.round(pe * d.m) + ' J'], ['Kinetik', Math.round(ke * d.m) + ' J'], ['Isı', Math.round(d.q * d.m) + ' J'], ['Toplam', Math.round((pe + ke + d.q) * d.m) + ' J']]; },
      kayit: { s: ['Bırakma (m)', 'Orta tepe (m)', 'Sürtünme', 'Tepeyi aştı mı?'], f: function (d) { var b = d.xb == null ? .3 : d.xb; if (b > 3.6) return 'Kaykaycıyı orta tepenin solundan bırak.'; if (d.en[1] - b < .6) return 'Kaykaycının biraz gitmesini bekle.'; return [Math.round(d.h0 * 10) / 10, d.H[2], d.s, d.en[1] > 4.3 ? 'Aştı' : 'Aşamadı']; } },
      ok: function (d, K) { return K.some(function (r) { return r[3] === 'Aştı'; }) && K.some(function (r) { return r[3] === 'Aşamadı' && r[1] > r[0]; }); },
      son: 'Kaykaycı, bırakıldığı yükseklikten daha yüksek bir tepeyi aşamaz: başlangıçtaki potansiyel enerjisi buna yetmez. Sürtünme varsa enerjinin bir bölümü ısıya dönüşür, daha alçak tepeyi bile aşamayabilir. Kütle artınca bütün enerjiler artar ama sürat değişmez.' }
  ], q: [['Sürtünmesiz pistte 3 m’den bırakılan kaykaycı hangisini aşabilir?', ['2,5 m’lik tepeyi', '3,5 m’lik tepeyi', '4 m’lik tepeyi', '5 m’lik tepeyi'], 'Enerjisi en çok 3 m’ye çıkmaya yeter.'], ['Kaykaycı pistin en alçak yerindeyken hangi enerjisi en büyüktür?', ['Kinetik', 'Potansiyel', 'Isı', 'Esneklik'], 'Potansiyel enerji kinetiğe dönüşmüştür.'], ['Sürtünme varken kaykaycı bir süre sonra durur. Enerjisi ne olmuştur?', ['Isıya dönüşmüştür', 'Yok olmuştur', 'Potansiyele dönüşmüştür', 'Kütlesine eklenmiştir'], 'Enerji yok olmaz, biçim değiştirir.'], ['Kaykaycının kütlesi iki katına çıkarsa aynı yükseklikteki potansiyel enerjisi ne olur?', ['İki katına çıkar', 'Yarıya iner', 'Değişmez', 'Dört katına çıkar'], 'Potansiyel enerji ağırlık ve yükseklikle doğru orantılıdır.'], ['Aynı pistte Ay’da bırakılan kaykaycı için hangisi doğrudur?', ['Dünya’dakinden yavaş gider', 'Daha hızlı gider', 'Hiç hareket etmez', 'Uçup gider'], 'Ay’ın çekim kuvveti daha küçüktür.']] });

  /* ================= yoğunluk havuzu ================= */
  var SIVI = { su: ['Su', 1, '#4fa9e0'], tuz: ['Tuzlu su', 1.2, '#3b8fbe'], yag: ['Zeytinyağı', .92, '#c9b32e'], bal: ['Bal', 1.42, '#d98a1c'] }, DM = 44, HX = 342, HW = 420, HY = 462, ALAN = HW / DM * 1.5, SV0 = 210 / DM * ALAN;
  var BILINEN = [['Tahta', .6, 4, '#c58f55'], ['Buz', .92, 3, '#d5f0fb'], ['Plastik', 1.25, 2.5, '#e86a92'], ['Alüminyum', 2.7, 2, '#c3ccd6'], ['Demir', 7.9, 1, '#6f7883']], GIZEM = [['A', .75, 4, '#8f6fd0'], ['B', 1.25, 2, '#39a37a'], ['C', 2.7, 2, '#e0a02c'], ['D', 7.9, 1, '#d5553f']];
  function kenar(b) { return Math.cbrt(b[2]) * DM; }
  function ev(i) { return [60 + i % 3 * 96, i < 3 ? 150 : 268]; }
  function batan(y, k, u) { return sinirla((y - u) / k, 0, 1); }
  function havuz(B, gizli, ek) {
    function yuzey(d) { return HY - (SV0 + d.hac) / ALAN * DM; }
    return Object.assign({ w: 780, h: 500, ilk: function () { return { B: B.map(function (b, i) { var e = ev(i); return { x: e[0], y: e[1], v: 0, yer: 'raf' }; }), hac: 0, g: {}, mk: {}, hk: {}, sec: 0 }; }, surekli: true,
      degisti: function (d, a) { if (a === 's') { d.g['s' + d.s] = 1; } },
      adim: function (d, dt) {
        var u = yuzey(d), ro = SIVI[d.s][1], h = 0;
        d.B.forEach(function (c, i) {
          var b = B[i], k = kenar(b), e;
          if (c.yer === 'raf') { e = ev(i); c.x += (e[0] - c.x) * Math.min(1, dt * 12); c.y += (e[1] - c.y) * Math.min(1, dt * 12); }
          if (c.yer === 'tarti') { c.x += (150 - c.x) * Math.min(1, dt * 14); c.y += (404 - c.y) * Math.min(1, dt * 14); if (Math.abs(c.y - 404) < 1) d.mk[i] = 1; }
          if (c.yer === 'su') { var f = batan(c.y, k, u); for (var z = 0; z < 4; z++) { f = batan(c.y, k, u); c.v += (520 * (1 - ro / b[1] * f) - c.v * (f ? 2.2 : .2) / Math.sqrt(b[1])) * dt / 4; c.y += c.v * dt / 4; } if (c.y > HY) { c.y = HY; c.v = 0; } d.g[i] = 1; }
          if (c.yer === 'su' || c.yer === 'el' && c.x > HX) { var q = batan(c.y, k, u); h += q * b[2]; if (q > .985) d.hk[i] = 1; }
        });
        d.hac += (h - d.hac) * Math.min(1, dt * 18); return true;
      },
      tut: function (d) { return d.B.map(function (c, i) { var k = kenar(B[i]); return { k: 'c' + i, x: c.x, y: c.y - k / 2, r: Math.max(34, k * .62), gizli: i > 0, al: function () { c.yer = 'el'; c.v = 0; d.sec = i; }, cek: function (x, y) { c.x = sinirla(x, 30, 750); c.y = y + k / 2; if (c.x > HX - 10) { c.x = sinirla(c.x, HX + k / 2 + 2, HX + HW - k / 2 - 2); c.y = Math.min(c.y, HY); } else c.y = Math.min(c.y, 470); }, birak: function () {
        if (c.x > HX) { c.yer = 'su'; var bos = [0, 1, 2, 3].map(function (n) { return HX + 52 + n * 105; }).filter(function (x) { return !d.B.some(function (o) { return o !== c && o.yer === 'su' && Math.abs(o.x - x) < 60; }); }); c.x = bos.sort(function (a, b) { return Math.abs(a - c.x) - Math.abs(b - c.x); })[0] || c.x; }
        else if (Math.abs(c.x - 150) < 90 && c.y > 300) { d.B.forEach(function (o) { if (o.yer === 'tarti') o.yer = 'raf'; }); c.yer = 'tarti'; } else c.yer = 'raf'; } }; }); },
      ciz: function (d) {
        var u = yuzey(d), sv = SIVI[d.s], s = lab(780, 500, 470), T1 = d.B.map(function (c, i) { return c.yer === 'tarti' && Math.abs(c.y - 404) < 2 ? B[i][1] * B[i][2] : 0; }).reduce(function (a, b) { return a + b; }, 0);
        s += R(12, 150, 306, 10, '#8a5a33', 3) + R(12, 160, 306, 4, '#5f3b1f', 2, 'fill-opacity=".5"') + (B.length > 3 ? R(12, 268, 210, 10, '#8a5a33', 3) : '');
        s += golge(150, 470, 110) + R(76, 418, 148, 52, '#33445c', 10) + R(64, 404, 172, 12, 'url(#g-metal)', 5) + R(96, 428, 108, 32, '#c9e6c5', 5) + T(150, 452, sayi(Math.round(T1 * 100) / 100, 2) + ' kg', 21) + T(268, 440, 'Terazi', 14);
        s += R(HX - 12, 190, HW + 24, HY - 178, '#b9c7d6', 6, 'fill-opacity=".35"') + R(HX, u, HW, HY - u, sv[2], 0, 'fill-opacity=".28"');
        d.B.forEach(function (c, i) { var b = B[i], k = kenar(b), x = c.x - k / 2, y = c.y - k, o = k * .16, G2 = P('M' + x + ' ' + y + 'l' + o + ' ' + -o + 'h' + k + 'l' + -o + ' ' + o + 'z', '#00000040', 1, b[3]) + P('M' + x + ' ' + y + 'l' + o + ' ' + -o + 'h' + k + 'l' + -o + ' ' + o + 'z', '', 0, '#fff', 'fill-opacity=".35"') + P('M' + (x + k) + ' ' + y + 'l' + o + ' ' + -o + 'v' + k + 'l' + -o + ' ' + o + 'z', '#00000040', 1, b[3]) + P('M' + (x + k) + ' ' + y + 'l' + o + ' ' + -o + 'v' + k + 'l' + -o + ' ' + o + 'z', '', 0, '#000', 'fill-opacity=".28"') + R(x, y, k, k, b[3], 2, 'stroke="#00000055"');
          if (b[0] === 'Tahta') for (var j = 0; j < 5; j++) G2 += P('M' + (x + 3) + ' ' + (y + 8 + j * k / 5) + 'q' + k * .25 + ' ' + (j % 2 ? 5 : -4) + ' ' + k * .5 + ' 0t' + (k * .5 - 6) + ' 0', '#8a5a2c', 1.4, '', 'stroke-opacity=".7"'); if (b[0] === 'Buz') G2 += P('M' + (x + 8) + ' ' + (y + k * .7) + 'l' + k * .3 + ' ' + -k * .4 + 'l8 10', '#fff', 2.5); if (/Demir|Alü/.test(b[0])) G2 += R(x + k * .1, y, k * .16, k, '#fff', 0, 'fill-opacity=".35"');
          s += (c.yer === 'raf' ? golge(c.x, c.y + 2, k * .6) : '') + G2 + T(c.x, y + k / 2 + (k > 50 ? 0 : 5), b[0], k > 50 ? 14 : b[0].length > 4 ? 11 : 13, gizli || b[0] === 'Plastik' || b[0] === 'Demir' ? '#fff' : '#14243a') + (k > 50 && !gizli ? T(c.x, y + k / 2 + 17, sayi(b[2]) + ' L', 12, b[0] === 'Plastik' ? '#fff' : '#14243a') : ''); });
        s += R(HX, u, HW, HY - u, sv[2], 0, 'fill-opacity=".38"') + P('M' + HX + ' ' + u + Array.from({ length: 14 }, function () { return 'q7.5 ' + (2.5 * Math.sin(d.t * 3)).toFixed(1) + ' 15 0t15 0'; }).join(''), '#fff', 2.5, '', 'stroke-opacity=".8"') + P('M' + (HX - 6) + ' 190V' + (HY + 5) + 'H' + (HX + HW + 6) + 'V190', '#7f9ab8', 10) + P('M' + (HX - 8) + ' 190V' + (HY + 3), '#fff', 2, '', 'stroke-opacity=".7"');
        s += L(HX - 2, HY - 210, HX + HW, HY - 210, '#14243a', 1.2, 'stroke-dasharray="4 6" stroke-opacity=".6"') + P('M' + (HX + HW + 2) + ' ' + u + 'l10-6v12z', '', 0, '#c4281f') + Y(HX + HW / 2, 44, 'Yer değiştiren ' + sv[0].toLocaleLowerCase('tr') + ': ' + sayi(Math.round(d.hac * 10) / 10, 1) + ' L', 18, '#1b4f93') + T(HX + HW / 2, 76, gizli ? 'Meşe 0,75 · Plastik 1,25 · Alüminyum 2,7 · Demir 7,9 kg/L' : sv[0] + ': ' + sayi(sv[1]) + ' kg/L', 14) + T(HX + HW / 2, HY - 12, sv[0], 17, '#fff', 'middle', 'fill-opacity=".85"');
        return s + (gizli ? '' : T(165, 40, 'Cisimleri havuza bırak', 16));
      } }, ek);
  }
  var SSEC = ['sec', 's', 'Havuzdaki sıvı', Object.keys(SIVI).map(function (k) { return [k, SIVI[k][0]]; }), 'su'];
  SIM.ekle('yogunluk-havuzu', { s: [
    havuz(BILINEN, false, { ad: 'Hangisi yüzer?', k: 'Havuz', g: 'Cisimleri tutup havuza bırak. Sonra sıvıyı değiştir: batan bir cismi yüzdürebilir misin?', ayar: [SSEC], gorev: 'Beş cismi de havuza bırak ve plastiği yüzdüren sıvıyı bul.', olc: function (d) { var b = BILINEN[d.sec]; return [['Son cisim', b[0]], ['Yoğunluğu', sayi(b[1]) + ' kg/L'], ['Sıvının yoğunluğu', sayi(SIVI[d.s][1]) + ' kg/L'], ['Sonuç', b[1] < SIVI[d.s][1] ? 'Yüzer' : 'Batar']]; },
      ok: function (d) { return [0, 1, 2, 3, 4].every(function (i) { return d.g[i]; }) && d.s === 'bal' && d.B[2].yer === 'su'; }, son: 'Cismin yoğunluğu sıvınınkinden küçükse yüzer, büyükse batar. Yüzen cismin ne kadarının battığı da yoğunluğa bağlıdır: buzun çoğu suyun altında, tahtanın yarıdan azı dışarıdadır.' }),
    havuz(GIZEM, true, { ad: 'Gizemli cisimler ne?', k: 'Gizemli cisimler', g: 'Cismi teraziye koy, kütlesini oku. Sonra havuza götür ve tamamen suya batır (yüzüyorsa elinle bastır): yer değiştiren su, cismin hacmidir.', ayar: [['sec', 's', 'Havuzdaki sıvı', [['su', 'Su']], 'su']], gorev: 'Dört cismin de kütlesini ve hacmini ölç, kaydet. Yoğunluklarına bakarak hangi madde olduklarını bul.',
      olc: function (d) { var b = GIZEM[d.sec], i = d.sec; return [['Cisim', b[0]], ['Kütle', d.mk[i] ? sayi(b[1] * b[2]) + ' kg' : 'ölçülmedi'], ['Hacim', d.hk[i] ? sayi(b[2]) + ' L' : 'ölçülmedi']]; },
      kayit: { s: ['Cisim', 'Kütle (kg)', 'Hacim (L)', 'Yoğunluk (kg/L)'], min: 4, f: function (d) { var i = d.sec, b = GIZEM[i]; return !d.mk[i] ? b[0] + ' cismini önce teraziye koy.' : !d.hk[i] ? b[0] + ' cismini tamamen suya batır.' : [b[0], Math.round(b[1] * b[2] * 100) / 100, b[2], b[1]]; } }, son: 'Yoğunluk = kütle ÷ hacim. A meşe, B plastik, C alüminyum, D demirdir. Yoğunluk maddeyi ayırt etmeye yarar; cismin büyüklüğüne bağlı değildir.' })
  ], q: [['Kütlesi 5,4 kg, hacmi 2 L olan cismin yoğunluğu kaçtır?', ['2,7 kg/L', '10,8 kg/L', '3,4 kg/L', '0,37 kg/L'], '5,4 ÷ 2 = 2,7 kg/L; bu alüminyumdur.'], ['Yoğunluğu 0,6 kg/L olan tahta suya bırakılırsa ne olur?', ['Yüzer', 'Dibe batar', 'Erir', 'Suda çözünür'], '0,6, suyun yoğunluğu olan 1’den küçüktür.'], ['Suya tamamen batan cismin taşırdığı su neyi gösterir?', ['Cismin hacmini', 'Cismin kütlesini', 'Cismin rengini', 'Suyun sıcaklığını'], 'Cisim kendi hacmi kadar suyun yerini alır.'], ['Suda batan plastik (1,25 kg/L) hangisinde yüzer?', ['Balda (1,42 kg/L)', 'Zeytinyağında (0,92 kg/L)', 'Tuzlu suda (1,2 kg/L)', 'Hiçbirinde'], 'Sıvının yoğunluğu cisminkinden büyük olmalıdır.'], ['Bir demir küp ikiye kesilirse her parçanın yoğunluğu ne olur?', ['Değişmez', 'Yarıya iner', 'İki katına çıkar', 'Sıfır olur'], 'Kütle de hacim de yarıya iner, oranları aynı kalır.']] });

  /* ================= mercek masası ================= */
  var MX = 390, EK = 230;
  function mum(x, h, o, e) { var t = Math.abs(h), w = Math.max(5, t * .2), yn = h < 0 ? -1 : 1; return '<g transform="translate(' + x.toFixed(1) + ' ' + EK + ') scale(1 ' + yn + ')" opacity="' + (o || 1) + '" ' + (e || '') + '>' + R(-w, -t * .62, w * 2, t * .62, '#f4ead2', 2, 'stroke="#b9a57c" stroke-width="1.5"') + R(-w * .7, -t * .6, w * .35, t * .56, '#fff', 1, 'fill-opacity=".7"') + L(0, -t * .62, 0, -t * .7, '#333', 2) + P('M0 ' + -t + 'Q' + w * .9 + ' ' + -t * .78 + ' 0 ' + -t * .66 + 'Q' + -w * .9 + ' ' + -t * .78 + ' 0 ' + -t + 'Z', '#e2471d', 1, '#ffc93c') + '</g>'; }
  function gor(d) { var a = MX - d.x, f = d.m === 'ince' ? d.f : -d.f; if (Math.abs(a - f) < 4) return null; var i = 1 / (1 / f - 1 / a); return { i: i, b: -i / a, gercek: i > 0 }; }
  SIM.ekle('optik-masa', { s: [
    { ad: 'Görüntüyü perdeye düşür', k: 'Mercek masası', w: 780, h: 460, g: 'Mumu, odak noktasını ve perdeyi tutup kaydır. Üç ışını izle: kesiştikleri yerde görüntü oluşur.', ayar: [['sec', 'm', 'Mercek', [['ince', 'İnce kenarlı'], ['kalin', 'Kalın kenarlı']], 'ince'], ['ac', 'r', 'Işınları göster', true]], ilk: { x: 130, f: 90, p: 640 },
      tut: function (d) { var i = d.m === 'ince', H = [{ k: 'mum', x: d.x, y: EK - 44, r: 46, cek: function (x) { d.x = Math.round(sinirla(x, 40, 372)); } }, { k: 'odak', x: MX + d.f, y: EK, r: 24, cek: function (x) { d.f = Math.round(sinirla(x - MX, 60, 130)); } }]; if (i) H.push({ k: 'perde', x: d.p, y: 330, r: 40, cek: function (x) { d.p = Math.round(sinirla(x, 440, 766)); } }); return H; },
      ciz: function (d) {
        var ince = d.m === 'ince', f = ince ? d.f : -d.f, h = 80, a = MX - d.x, g = gor(d), ty = EK - h, s = R(0, 0, 780, 460, '#16213a') + R(0, 400, 780, 60, '#5b4630') + R(0, 396, 780, 8, '#8a6a48'), i, b = 12 + (130 - d.f) * .2, k = [];
        s += L(10, EK, 770, EK, '#5f739c', 1.6, 'stroke-dasharray="9 7"');
        for (i = 0; i <= 15; i++) s += L(MX + (i - 7.5) * 50, 404, MX + (i - 7.5) * 50, 412, '#d9c3a3', 1.5);
        [[MX - d.f, 'F'], [MX - 2 * d.f, '2F'], [MX + d.f, 'F'], [MX + 2 * d.f, '2F']].forEach(function (q) { s += C(q[0], EK, q[1] === 'F' ? 7 : 5, q[1] === 'F' ? '#ffd84a' : '#9fb2d8') + T(q[0], EK + 26, q[1], 15, q[1] === 'F' ? '#ffd84a' : '#9fb2d8'); });
        if (ince) { var fark = g && g.gercek ? Math.abs(MX + g.i - d.p) : 999, net = fark < 7; s += R(d.p - 5, 90, 10, 306, '#e8edf3', 2, 'stroke="#8a9bb2"') + T(d.p, 80, 'Perde', 14, '#fff'); if (g && g.gercek && fark < 130) { s += '<defs><filter id="opt-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="' + (net ? 0 : Math.min(12, fark / 8)).toFixed(1) + '"/></filter></defs>' + mum(d.p, -h * Math.abs(g.b), net ? 1 : .6, 'filter="url(#opt-b)"'); } }
        s += L(d.x, EK, d.x, 396, '#8a9bb2', 4) + mum(d.x, h) + R(d.x - 22, EK, 44, 6, '#8a9bb2', 2);
        /* üç özel ışın: tepe noktasından */
        if (d.r) { [['#ff6a5a', ty, (EK - ty) / f], ['#7be39b', EK + 0, null], ['#7cc4ff', null, 0]].forEach(function (q, n) { var y1, eg; if (n === 0) { y1 = ty; eg = (EK - ty) / f; } else if (n === 1) { y1 = EK; eg = h / a; } else { if (Math.abs(a - f) < 4) return; y1 = ty + h * a / (a - f); eg = 0; } if (y1 < 60 || y1 > 400) return; s += L(d.x, ty, MX, y1, q[0], 2.6) + L(MX, y1, 780, y1 + eg * (780 - MX), q[0], 2.6); if (g && !g.gercek) s += L(MX, y1, MX + g.i * 1.02, y1 + eg * g.i * 1.02, q[0], 1.8, 'stroke-dasharray="6 6" stroke-opacity=".8"'); }); }
        s += ince ? P('M' + MX + ' 80Q' + (MX + b * 2) + ' ' + EK + ' ' + MX + ' 380Q' + (MX - b * 2) + ' ' + EK + ' ' + MX + ' 80Z', '#bfe3f7', 3, '#bfe3f7', 'fill-opacity=".4"') : P('M' + (MX - b - 8) + ' 80H' + (MX + b + 8) + 'Q' + (MX - b + 14) + ' ' + EK + ' ' + (MX + b + 8) + ' 380H' + (MX - b - 8) + 'Q' + (MX + b - 14) + ' ' + EK + ' ' + (MX - b - 8) + ' 80Z', '#bfe3f7', 3, '#bfe3f7', 'fill-opacity=".4"');
        if (g && !g.gercek) s += mum(MX + g.i, h * g.b, .55) + T(sinirla(MX + g.i, 60, 720), Math.max(40, EK - h * g.b - 10), 'Görüntü (mercekten bakınca)', 13, '#cfe0ff');
        return s + Y(390, 36, durum(d), 18, '#1b4f93');
      },
      olc: function (d) { var g = gor(d); return [['Cismin uzaklığı', sayi((MX - d.x) / 10) + ' cm'], ['Odak uzaklığı', sayi(d.f / 10) + ' cm'], ['Görüntünün uzaklığı', g ? sayi(Math.round(Math.abs(g.i)) / 10) + ' cm' : '–'], ['Görüntünün boyu', g ? sayi(Math.round(Math.abs(g.b) * 10) / 10) + ' katı' : '–']]; },
      gorev: 'Dört durum kaydet: ters ve küçük, ters ve büyük, düz ve büyük (ince kenarlı), düz ve küçük (kalın kenarlı).',
      kayit: { s: ['Mercek', 'Cisim (cm)', 'Odak (cm)', 'Görüntü'], min: 4, f: function (d) { var g = gor(d); if (!g) return 'Cisim tam odakta: görüntü oluşmuyor.'; if (g.gercek && Math.abs(MX + g.i - d.p) > 7) return MX + g.i > 766 ? 'Görüntü masanın dışında oluşuyor. Mumu mercekten uzaklaştır.' : 'Önce perdeyi net görüntünün olduğu yere getir.'; return [d.m === 'ince' ? 'İnce k.' : 'Kalın k.', (MX - d.x) / 10, d.f / 10, (g.b < 0 ? 'Ters, ' : 'Düz, ') + (Math.abs(Math.abs(g.b) - 1) < .04 ? 'eşit' : Math.abs(g.b) < 1 ? 'küçük' : 'büyük')]; } },
      ok: function (d, K) { return ['Ters, küçük', 'Ters, büyük', 'Düz, büyük', 'Düz, küçük'].every(function (x) { return K.some(function (r) { return r[3] === x; }); }); },
      son: 'İnce kenarlı mercekte cisim 2F’nin dışındaysa ters ve küçük, F ile 2F arasındaysa ters ve büyük görüntü perdeye düşer. Cisim F’nin içindeyse büyüteç olur: düz ve büyük görünür ama perdeye düşmez. Kalın kenarlı mercekte görüntü hep düz ve küçüktür.' }
  ], q: [['Perdeye düşen görüntü hangi mercekle elde edilir?', ['İnce kenarlı', 'Kalın kenarlı', 'İkisiyle de', 'Hiçbiriyle'], 'İnce kenarlı mercek ışığı toplar.'], ['Büyüteç olarak kullanırken cisim nereye konur?', ['Odak ile mercek arasına', '2F’nin dışına', 'Tam 2F’ye', 'Merceğin arkasındaki perdeye'], 'Bu durumda görüntü düz ve büyüktür.'], ['Kalın kenarlı mercekte görüntü nasıldır?', ['Düz ve küçük', 'Ters ve büyük', 'Ters ve küçük', 'Düz ve büyük'], 'Cismin yeri değişse de böyledir.'], ['Merceğe asal eksene paralel gelen ışın ince kenarlı mercekten nasıl çıkar?', ['Odaktan geçecek biçimde kırılır', 'Hiç kırılmaz', 'Geri yansır', 'Eksenden uzaklaşır'], 'İnce kenarlı mercek paralel ışınları odakta toplar.'], ['Fotoğraf makinesinde uzaktaki manzaranın görüntüsü sensöre nasıl düşer?', ['Ters ve küçük', 'Düz ve büyük', 'Ters ve büyük', 'Düz ve küçük'], 'Cisim 2F’nin çok dışındadır.']] });
  function durum(d) { var g = gor(d); if (!g) return 'Cisim tam odakta: ışınlar paralel çıkıyor, görüntü yok'; if (!g.gercek) return d.m === 'ince' ? 'Büyüteç: düz ve büyük, perdeye düşmez' : 'Düz ve küçük, perdeye düşmez'; return Math.abs(MX + g.i - d.p) < 7 ? 'Net görüntü: ters ve ' + (Math.abs(g.b) < .96 ? 'küçük' : Math.abs(g.b) > 1.04 ? 'büyük' : 'aynı boyda') : 'Perdede bulanık. Perdeyi kaydır.'; }

  /* ================= lazer labirenti ================= */
  var BOLUM = [
    { l: [40, 250], h: [400, 60], d: [], a: [[620, 400, 20]], c: [[400, 250, -45]] },
    { l: [40, 400], h: [700, 400], d: [[380, 210, 24, 250]], a: [[230, 180, 10], [520, 90, 60], [600, 250, 0]], c: [[200, 400, -45], [200, 100, -45], [700, 100, 45]] },
    { l: [40, 420], h: [120, 60], d: [[0, 270, 560, 22], [390, 30, 22, 120]], a: [[300, 350, 30], [480, 200, 0], [650, 330, 70]], c: [[690, 420, -45], [690, 200, 45], [120, 200, 45]] },
    { l: [40, 80], h: [380, 420], d: [[250, 0, 20, 300], [520, 180, 20, 320], [300, 330, 160, 18]], a: [[120, 400, 0], [420, 120, 30], [620, 60, 90], [640, 400, 45]], c: [[140, 80, 45], [140, 420, 45]] }
  ], AB = 40;
  function kesis(o, v, a, b) { var rx = b[0] - a[0], ry = b[1] - a[1], k = v[0] * ry - v[1] * rx; if (Math.abs(k) < 1e-9) return null; var t = ((a[0] - o[0]) * ry - (a[1] - o[1]) * rx) / k, u = ((a[0] - o[0]) * v[1] - (a[1] - o[1]) * v[0]) / k; return t > .01 && u >= 0 && u <= 1 ? t : null; }
  function isinla(d) {
    var B = BOLUM[d.b], o = [B.l[0] + 34, B.l[1]], v = [1, 0], N = [o], vur = false, yan = [], n, sonA = -1;
    for (n = 0; n < 14; n++) {
      var t = 2000, ne = null, i;
      [[[0, 0], [780, 0]], [[780, 0], [780, 480]], [[0, 480], [780, 480]], [[0, 0], [0, 480]]].forEach(function (k) { var q = kesis(o, v, k[0], k[1]); if (q && q < t) { t = q; ne = null; } });
      B.d.forEach(function (w) { var K = [[w[0], w[1]], [w[0] + w[2], w[1]], [w[0] + w[2], w[1] + w[3]], [w[0], w[1] + w[3]]]; for (i = 0; i < 4; i++) { var q = kesis(o, v, K[i], K[(i + 1) % 4]); if (q && q < t) { t = q; ne = null; } } });
      d.A.forEach(function (a, j) { if (j === sonA) return; var c = Math.cos(a[2] * PI / 180) * AB, s = Math.sin(a[2] * PI / 180) * AB, q = kesis(o, v, [a[0] - c, a[1] - s], [a[0] + c, a[1] + s]); if (q && q < t) { t = q; ne = j; } });
      var hx = B.h[0] - o[0], hy = B.h[1] - o[1], iz = hx * v[0] + hy * v[1]; if (iz > 0 && iz < t && Math.abs(hx * v[1] - hy * v[0]) < 17) { N.push([o[0] + v[0] * iz, o[1] + v[1] * iz]); vur = true; break; }
      o = [o[0] + v[0] * t, o[1] + v[1] * t]; N.push(o); if (ne === null) break; sonA = ne;
      var an = d.A[ne][2] * PI / 180, nx = -Math.sin(an), ny = Math.cos(an), p = v[0] * nx + v[1] * ny; if (p > 0) { nx = -nx; ny = -ny; p = -p; } yan.push({ o: o, n: [nx, ny], v: v, a: Math.round(Math.acos(-p) * 180 / PI) }); v = [v[0] - 2 * p * nx, v[1] - 2 * p * ny];
    }
    return { N: N, vur: vur, yan: yan };
  }
  SIM.ekle('lazer-labirent', { s: [
    { ad: 'Lazerle hedefi vur', k: 'Lazer labirenti', w: 780, h: 480, g: 'Aynaları ortasından tutup taşı, ucundaki mavi noktadan tutup döndür. Işık duvarlardan geçmez.', ayar: [['sec', 'b', 'Bölüm', [[0, '1'], [1, '2'], [2, '3'], [3, '4']], 0], ['ac', 'ac', 'Açıları göster', true]], ilk: { A: [], g: {} }, degisti: function (d, a) { if (a !== 'ac') { d.A = BOLUM[d.b].a.map(function (x) { return x.slice(); }); } }, surekli: true, adim: function (d) { if (isinla(d).vur) d.g[d.b] = 1; return true; },
      dugme: [['Aynaları karıştır', function (d) { d.A = BOLUM[d.b].a.map(function (x) { return x.slice(); }); }]],
      tut: function (d) { var H = []; d.A.forEach(function (a, i) { var c = Math.cos(a[2] * PI / 180), s = Math.sin(a[2] * PI / 180); H.push({ k: 'm' + i, x: a[0], y: a[1], r: 30, cek: function (x, y) { a[0] = Math.round(sinirla(x, 70, 750)); a[1] = Math.round(sinirla(y, 24, 456)); } }, { k: 'd' + i, x: a[0] + c * (AB + 18), y: a[1] + s * (AB + 18), r: 22, gizli: true, cek: function (x, y) { a[2] = Math.round(Math.atan2(y - a[1], x - a[0]) * 180 / PI); } }); }); return H; },
      ciz: function (d) {
        var B = BOLUM[d.b], q = isinla(d), s = R(0, 0, 780, 480, '#101a30'), i, yol = 'M' + q.N.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), tt = 1 + .08 * Math.sin(d.t * 6);
        for (i = 1; i < 20; i++) s += L(i * 40, 0, i * 40, 480, '#1d2b4a', 1) + (i < 12 ? L(0, i * 40, 780, i * 40, '#1d2b4a', 1) : '');
        B.d.forEach(function (w) { s += R(w[0] + 5, w[1] + 6, w[2], w[3], '#000', 3, 'fill-opacity=".35"') + R(w[0], w[1], w[2], w[3], '#7d4a3a', 3, 'stroke="#c08468" stroke-width="2"'); var dk = w[3] > w[2], n = Math.floor((dk ? w[3] : w[2]) / 26); for (i = 1; i < n; i++) s += dk ? L(w[0], w[1] + i * 26, w[0] + w[2], w[1] + i * 26, '#5b3226', 2) : L(w[0] + i * 26, w[1], w[0] + i * 26, w[1] + w[3], '#5b3226', 2); });
        if (d.ac) q.yan.forEach(function (y) { s += L(y.o[0], y.o[1], y.o[0] + y.n[0] * 74, y.o[1] + y.n[1] * 74, '#cfe0ff', 1.6, 'stroke-dasharray="6 5"'); });
        s += C(B.h[0], B.h[1], 24, q.vur ? '#1f8a55' : '#fff', 'stroke="#c4281f" stroke-width="6"') + C(B.h[0], B.h[1], 9, q.vur ? '#fff' : '#c4281f') + (q.vur ? C(B.h[0], B.h[1], 34 * tt, 'none', 'stroke="#7be39b" stroke-width="4"') + C(B.h[0], B.h[1], 60 * tt, 'url(#g-isik)') : '');
        d.A.forEach(function (a) { var c = Math.cos(a[2] * PI / 180), z = Math.sin(a[2] * PI / 180); s += L(a[0], a[1], a[0] + c * (AB + 18), a[1] + z * (AB + 18), '#5f7aa8', 3) + G(a[0], a[1], R(-AB, -5, AB * 2, 10, 'url(#g-metal)', 3, 'stroke="#dfeaf5" stroke-width="1"') + R(-AB, -1.5, AB * 2, 3, '#cdeafd', 1), 1, a[2]) + C(a[0], a[1], 8, '#33445c', 'stroke="#fff" stroke-width="2"') + C(a[0] + c * (AB + 18), a[1] + z * (AB + 18), 9, '#2f86d8', 'stroke="#fff" stroke-width="2.5"'); });
        s += P(yol, '#ff3b2e', 13, '', 'stroke-opacity=".16"') + P(yol, '#ff3b2e', 6, '', 'stroke-opacity=".45"') + P(yol, '#ffd9d3', 2.2);
        s += G(B.l[0], B.l[1], R(-30, -15, 58, 30, '#2b394c', 6, 'stroke="#8a9bb2" stroke-width="2"') + R(26, -8, 9, 16, 'url(#g-metal)', 2) + C(-14, 0, 5, '#ff3b2e') + R(-26, -11, 48, 5, '#fff', 2, 'fill-opacity=".2"'));
        if (d.ac) q.yan.forEach(function (y) { s += Y(sinirla(y.o[0] + y.n[0] * 92, 40, 740), sinirla(y.o[1] + y.n[1] * 92 + 5, 20, 466), y.a + '° = ' + y.a + '°', 13, '#a3241c'); });
        return s + (q.vur ? Y(390, 34, 'Hedef vuruldu!', 20, '#14713a') : '');
      },
      olc: function (d) { var q = isinla(d); return [['Yansıma sayısı', q.yan.length], ['Son gelme açısı', q.yan.length ? q.yan[q.yan.length - 1].a + '°' : '–'], ['Son yansıma açısı', q.yan.length ? q.yan[q.yan.length - 1].a + '°' : '–'], ['Geçilen bölüm', Object.keys(d.g).length + ' / 4']]; },
      gorev: 'En az üç bölümde lazeri hedefe ulaştır.', ok: function (d) { return Object.keys(d.g).length >= 3; },
      son: 'Işık doğrusal yayılır ve aynadan yansırken gelme açısı hep yansıma açısına eşittir. Işığı 90° döndürmek için ayna 45° eğilir. Periskop da böyle çalışır.' }
  ], q: [['Aynaya 35°’lik gelme açısıyla gelen ışığın yansıma açısı kaçtır?', ['35°', '55°', '70°', '90°'], 'Gelme açısı yansıma açısına eşittir.'], ['Gelme açısı hangi ikisinin arasındadır?', ['Gelen ışın ile normal', 'Gelen ışın ile ayna', 'Ayna ile normal', 'İki ayna'], 'Açılar her zaman normale göre ölçülür.'], ['Işığın yönünü 90° değiştirmek için gelme açısı kaç olmalıdır?', ['45°', '90°', '30°', '60°'], '45° gelir, 45° yansır; toplam 90° döner.'], ['Aynaya dik gelen ışın nasıl yansır?', ['Kendi üzerinden geri döner', '90° döner', 'Aynanın içinden geçer', 'Yansımaz'], 'Gelme açısı 0° olduğundan yansıma açısı da 0°’dir.'], ['Periskopta ışık gözümüze nasıl ulaşır?', ['İki düz aynadan yansıyarak', 'Mercekte kırılarak', 'Duvarlardan geçerek', 'Kıvrılarak'], '45° eğik iki düz ayna kullanılır.']] });
  SIM.AT = { coz: coz, ORNEK: ORNEK, BOLUM: BOLUM, isinla: isinla, egri: egri };
})();
