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
  S.ekle = function (id, t) { TANIM[id] = t; }; S.TANIM = TANIM; S.K = [];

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
  Z.lab = function (w, h, m) { w = w || 640; h = h || 440; m = m || h - 46; return Z.R(0, 0, w, h, 'url(#g-lab)') + Z.R(0, m, w, h - m, '#c79b6a') + Z.R(0, m, w, 7, '#e0b987'); };
  Z.gece = function (w, h) { w = w || 640; h = h || 440; var s = Z.R(0, 0, w, h, 'url(#g-gece)'); for (var i = 0; i < 70; i++) s += Z.C(i * 137.5 % w, i * 71.3 % h, .7 + i % 3 * .5, '#fff', 'fill-opacity="' + (.35 + i % 4 * .15) + '"'); return s; };
  Z.cim = function (w, h, m) { w = w || 640; h = h || 440; m = m || h - 80; return Z.R(0, 0, w, h, 'url(#g-gok)') + Z.R(0, m, w, h - m, 'url(#g-cim)'); };
  Z.alev = function (x, y, b, t) { var k = 1 + .08 * Math.sin((t || 0) * 11), e = 2.5 * Math.sin((t || 0) * 7); return b <= 0 ? '' : Z.G(x, y, Z.P('M0 0C-15 0-19-15-10-27C-8-19-4-21-4-30C' + (-2 + e) + '-42 ' + (4 + e) + '-48 ' + (3 + e) + '-56C16-42 22-14 12-4C9-1 5 0 0 0Z', '', 0, 'url(#g-alev)') + Z.P('M0-2C-7-2-8-11-3-18C0-14 1-22 2-27C9-18 9-2 0-2Z', '', 0, '#fff3b0'), b * k); };
  Z.ocak = function (x, y, b, t) { return Z.R(x - 34, y + 34, 68, 10, '#3d4d63', 4) + Z.R(x - 8, y, 16, 36, 'url(#g-metal)', 3) + Z.alev(x, y, b, t); };
  Z.sacayak = function (x, y, w) { return Z.R(x - w / 2, y, w, 6, '#55657b', 3) + Z.L(x - w / 2 + 8, y + 5, x - w / 2 - 8, y + 104, '#55657b', 6) + Z.L(x + w / 2 - 8, y + 5, x + w / 2 + 8, y + 104, '#55657b', 6); };
  /* x,y: tabanın sol altı; d: doluluk 0-1 */
  Z.beher = function (x, y, w, h, d, r, ic) { return Z.R(x, y - h, w, h, '#fff', 8, 'fill-opacity=".35"') + Z.P('M' + (x + 3) + ' ' + n(y - h * d) + 'h' + (w - 6) + 'v' + n(Math.max(0, h * d - 10)) + 'a8 8 0 01-8 8h-' + (w - 22) + 'a8 8 0 01-8-8z', '', 0, d > .03 ? (r || 'url(#g-su)') : 'none', 'fill-opacity=".8"') + (ic || '') + Z.P('M' + (x - 5) + ' ' + (y - h) + 'h5v' + (h - 9) + 'a9 9 0 009 9h' + (w - 18) + 'a9 9 0 009-9v-' + (h - 9) + 'h5', '#7f9ab8', 3.5); };
  Z.termo = function (x, y, h, v, a, b) { var o = Math.max(0, Math.min(1, (v - a) / (b - a))), s = Z.R(x - 8, y - h, 16, h, '#fff', 8, 'stroke="#7f9ab8" stroke-width="2"') + Z.C(x, y + 6, 14, '#fff', 'stroke="#7f9ab8" stroke-width="2"') + Z.C(x, y + 6, 10, '#d3261c') + Z.R(x - 3.5, y - (h - 16) * o - 4, 7, (h - 16) * o + 8, '#d3261c', 3); for (var i = 0; i <= 10; i++) s += Z.L(x + 8, y - 4 - (h - 16) * i / 10, x + (i % 5 ? 12 : 16), y - 4 - (h - 16) * i / 10, '#54657c', 1.5); return s; };
  Z.ampul = function (x, y, p, b) { p = Math.max(0, Math.min(1, p)); return Z.G(x, y, (p > .01 ? Z.C(0, -34, 26 + 46 * p, 'url(#g-isik)', 'opacity="' + n(.35 + p * .65) + '"') : '') + Z.P('M-9-8C-9-20-22-24-22-40A22 22 0 0122-40C22-24 9-20 9-8Z', '#8a9bb2', 2, p > .01 ? 'rgb(255,' + Math.round(225 + 20 * p) + ',' + Math.round(150 - 60 * p) + ')' : '#eef3f9') + Z.P('M-6-9l-3-22 5 6 4-6 4 6 5-6-3 22', p > .01 ? '#c2540a' : '#7d8da3', 2) + Z.R(-10, -9, 20, 14, 'url(#g-metal)', 2) + Z.L(-10, -4, 10, -4, '#55657b', 1.5) + Z.L(-10, 1, 10, 1, '#55657b', 1.5), b || 1); };
  Z.pil = function (x, y, b) { return Z.G(x, y, Z.R(-34, -13, 60, 26, '#26374f', 3) + Z.R(4, -13, 22, 26, '#e08a2c') + Z.R(26, -6, 7, 12, '#9aa9bc', 2) + Z.T(15, 6, '+', 18, '#fff') + Z.T(-22, 6, '–', 18, '#fff'), b || 1); };
  Z.agac = function (x, y, b) { return Z.G(x, y, Z.R(-6, -40, 12, 42, '#7a5230', 2) + Z.C(0, -66, 30, '#3f8f46') + Z.C(-20, -50, 20, '#4ba353') + Z.C(20, -50, 20, '#357c3d'), b || 1); };
  Z.kisi = function (x, y, b, r) { return Z.G(x, y, Z.C(0, -74, 11, '#e9b68c') + Z.P('M-11-76a11 11 0 0122 0c-6-5-16-5-22 0z', '', 0, '#3a2616') + Z.P('M-12-60h24l3 32h-6v30h-7v-26h-4v26h-7v-30h-6z', '', 0, r || '#1e4e8c'), b || 1); };
  Z.dunya = function (x, y, r) { return Z.G(x, y, Z.C(0, 0, 50, 'url(#g-dunya)') + Z.P('M-34-26c12-14 30-8 28 4s12 16 4 30-26 4-24-10-18-12-8-24zM10-40c18 2 30 16 34 28-12 4-14-6-26-4s-20-16-8-24zM14 12c12-6 26 0 24 10s-14 20-24 18-10-22 0-28z', '', 0, '#4fa860'), r / 50); };
  Z.gunes = function (x, y, r) { return Z.C(x, y, r * 1.7, 'url(#g-isik)') + Z.C(x, y, r, 'url(#g-gunes)'); };
  /* sabit rastgele: aynı i hep aynı sayı */
  Z.rnd = function (i) { var v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function gr(id, tur, d) { return '<' + tur + 'Gradient id="g-' + id + '"' + (tur === 'linear' ? (id === 'metal' ? '' : ' x2="0" y2="1"') : '') + '>' + d.map(function (x) { return '<stop offset="' + x[0] + '" stop-color="' + x[1] + '"' + (x[2] != null ? ' stop-opacity="' + x[2] + '"' : '') + '/>'; }).join('') + '</' + tur + 'Gradient>'; }
  var TANIMLAR = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + gr('lab', 'linear', [[0, '#dfecf9'], [1, '#f6fafe']]) + gr('gece', 'linear', [[0, '#070c1c'], [1, '#152142']]) + gr('gok', 'linear', [[0, '#8ecbf2'], [1, '#e6f5fd']]) + gr('cim', 'linear', [[0, '#7cc25b'], [1, '#4d9440']]) +
    gr('metal', 'linear', [[0, '#6f8199'], [.45, '#e4ebf3'], [1, '#5d6f87']]) + gr('su', 'linear', [[0, '#8fd0f2'], [1, '#3f9bd6']]) + gr('alev', 'linear', [[0, '#ffc93c'], [.6, '#ff8a1f'], [1, '#e2471d']]) + gr('isik', 'radial', [[0, '#ffe66b', .95], [.45, '#ffd84a', .45], [1, '#ffd84a', 0]]) +
    gr('gunes', 'radial', [[0, '#fff6c2'], [.6, '#ffc933'], [1, '#f08a1c']]) + gr('dunya', 'radial', [[0, '#69b4ee'], [1, '#1f5fa8']]) + gr('toprak', 'linear', [[0, '#8a5a33'], [1, '#5f3b1f']]) + gr('deri', 'linear', [[0, '#f3c9a5'], [1, '#e0a77c']]) + '</defs></svg>';

  /* ---------- deney sekmesi ---------- */
  function deney(k, o, bitince) {
    var d = {}, kay = [], bitti = false, son = 0, is = 0;
    (o.ayar || []).forEach(function (a) { d[a[1]] = a[0] === 'kay' ? a[6] : a[0] === 'sec' ? a[4] : !!a[3]; });
    var ilk = typeof o.ilk === 'function' ? o.ilk() : o.ilk; Object.assign(d, JSON.parse(JSON.stringify(ilk || {}))); d.t = 0;
    k.innerHTML = '<h2>' + esc(o.ad) + '</h2><p class="giris">' + esc(o.g) + '</p><div class="duzen genis"><div class="sahne-k"><svg class="sahne" viewBox="0 0 ' + (o.w || 640) + ' ' + (o.h || 440) + '" role="img" aria-label="' + esc(o.ad) + '" font-family="inherit"></svg></div><div>' +
      '<div class="kart ayarlar">' + (o.ayar || []).map(function (a, i) {
        if (a[0] === 'kay') return '<label class="kay"><span>' + esc(a[2]) + ' <output></output></span><input type="range" data-a="' + i + '" min="' + a[3] + '" max="' + a[4] + '" step="' + a[5] + '" value="' + a[6] + '"></label>';
        if (a[0] === 'sec') return '<div><h3>' + esc(a[2]) + '</h3><div class="sec" data-a="' + i + '">' + a[3].map(function (s) { return '<button type="button" data-v="' + esc(s[0]) + '">' + esc(s[1]) + '</button>'; }).join('') + '</div></div>';
        return '<div class="sec" data-a="' + i + '"><button type="button">' + esc(a[2]) + '</button></div>';
      }).join('') + ((o.dugme || o.kayit) ? '<div class="satir">' + (o.dugme || []).map(function (b, i) { return '<button type="button" class="btn' + (i ? '' : ' ana') + '" data-b="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + (o.kayit ? '<button type="button" class="btn" data-kaydet>Ölçümü kaydet</button>' : '') + '</div>' : '') + '<div class="mesaj" aria-live="polite" data-m></div></div>' +
      (o.olc ? '<div class="kart"><dl class="olcum"></dl></div>' : '') +
      '<div class="kart gorev"><h3>Görev</h3><p>' + esc(o.gorev) + '</p><div class="mesaj iyi" aria-live="polite" data-s></div></div>' +
      (o.kayit ? '<div class="kart"><h3>Ölçümlerim</h3><div data-t></div>' + (o.kayit.g ? '<div data-g></div>' : '') + '</div>' : '') + '</div></div>';
    var svg = $('.sahne', k), m = $('[data-m]', k);
    function olc() { if (!o.olc) return; $('.olcum', k).innerHTML = o.olc(d).map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join(''); }
    function tamam() { if (bitti) return; if (o.ok ? o.ok(d, kay) : o.kayit && kay.length >= (o.kayit.min || 3)) { bitti = true; $('[data-s]', k).textContent = o.son || 'Görev tamam.'; bitince(); } }
    function ciz() {
      svg.innerHTML = o.ciz(d); olc();
      (o.ayar || []).forEach(function (a, i) { var e = $('[data-a="' + i + '"]', k); if (a[0] === 'kay') { if (+e.value !== d[a[1]]) e.value = d[a[1]]; e.parentNode.querySelector('output').textContent = S.sayi(d[a[1]]) + (a[7] || ''); } else if (a[0] === 'sec') e.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(d[a[1]])); }); else e.firstChild.setAttribute('aria-pressed', d[a[1]]); });
      tamam();
    }
    function tablo() {
      if (!o.kayit) return;
      $('[data-t]', k).innerHTML = kay.length ? '<table><thead><tr>' + o.kayit.s.map(function (s) { return '<th>' + esc(s) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + kay.map(function (r, i) { return '<tr>' + r.map(function (v) { return '<td>' + esc(typeof v === 'number' ? S.sayi(v) : v) + '</td>'; }).join('') + '<td><button type="button" data-sil="' + i + '" aria-label="' + (i + 1) + '. satırı sil">✕</button></td></tr>'; }).join('') + '</tbody></table>' : '<p style="margin:0;color:var(--soluk)">Henüz ölçüm yok.</p>';
      var G = o.kayit.g;
      if (G) { var R = ['#2a72c9', '#d9630f', '#1f8a55', '#8a3fb0', '#54657c'], SK = ['daire', 'kare', 'ucgen'], A = []; kay.forEach(function (r) { var a = G.seri == null ? '' : r[G.seri]; if (A.indexOf(a) < 0) A.push(a); }); $('[data-g]', k).innerHTML = kay.length > 1 ? S.grafik(A.map(function (a, i) { return { renk: R[i % 5], sekil: SK[i % 3], noktalar: kay.filter(function (r) { return G.seri == null || r[G.seri] === a; }).map(function (r) { return [r[G.x], r[G.y]]; }) }; }), { x: o.kayit.s[G.x], y: o.kayit.s[G.y], xMax: G.xm, yMax: G.ym, xAdim: G.xa, yAdim: G.ya }) + (G.seri == null ? '' : '<p style="font-size:.85rem;margin:.2rem 0 0">' + A.map(function (a, i) { return '<span style="color:' + R[i % 5] + '">' + { daire: '●', kare: '■', ucgen: '▲' }[SK[i % 3]] + '</span> ' + esc(a); }).join(' &nbsp; ') + '</p>') : ''; }
    }
    function kaydet() { var r = o.kayit.f(d); if (typeof r === 'string') return S.mesaj(m, 'kotu', r); var a = JSON.stringify(r); if (kay.some(function (x) { return JSON.stringify(x) === a; })) return S.mesaj(m, '', 'Bu ölçüm tabloda var. Bir değişkeni değiştirip yeniden ölç.'); S.mesaj(m); kay.push(r); tablo(); tamam(); }
    function don(z) { is = 0; if (!k.isConnected || k.closest('[hidden]')) return; var dt = Math.min(.05, (z - son) / 1000 || .016); son = z; d.t += dt; var s = o.adim ? o.adim(d, dt) : false; ciz(); if (s || o.surekli) is = requestAnimationFrame(don); }
    function calis() { if (!is && (o.adim || o.surekli)) { son = performance.now(); is = requestAnimationFrame(don); } }
    k.addEventListener('input', function (e) { var i = e.target.dataset.a; if (i == null) return; var a = o.ayar[i]; d[a[1]] = +e.target.value; S.mesaj(m); if (o.degisti) o.degisti(d, a[1]); ciz(); calis(); });
    k.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var A = b.parentNode.dataset.a;
      if (b.dataset.sil != null) { kay.splice(+b.dataset.sil, 1); tablo(); return; }
      if (b.dataset.b != null) { S.mesaj(m); var y = o.dugme[+b.dataset.b][1](d); if (typeof y === 'string') S.mesaj(m, 'kotu', y); ciz(); calis(); return; }
      if (b.hasAttribute('data-kaydet')) return kaydet();
      if (A != null) { var a = o.ayar[+A]; if (a[0] === 'sec') { var es = a[3].filter(function (x) { return String(x[0]) === b.dataset.v; })[0]; d[a[1]] = es[0]; } else d[a[1]] = !d[a[1]]; S.mesaj(m); if (o.degisti) o.degisti(d, a[1]); ciz(); calis(); }
    });
    if (o.degisti) o.degisti(d, '');
    ciz(); tablo(); calis();
    return { d: d, o: o, goster: calis, ciz: ciz, kaydet: kaydet, kayitlar: kay, ilerlet: function (sn) { for (var i = 0; i < sn * 30; i++) { d.t += 1 / 30; if (o.adim) o.adim(d, 1 / 30); } ciz(); } };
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
    var T = TANIM[id], TUR = { deney: deney, ayir: ayir, sirala: sirala, kesfet: kesfet }; S.K = [];
    var L = T.s.map(function (s, i) { var key = 'b' + (i + 1), tur = s.tur || (s.kutu ? 'ayir' : s.p ? 'kesfet' : s.oge ? 'sirala' : 'deney'); return { id: key, ad: s.k || s.ad, gorev: true, kur: function (k) { S.K[i] = TUR[tur](k, s, function () { S.bitti(key); }); S.K[i].tur = tur; } }; });
    L.push({ id: 'soru', ad: 'Sorular', gorev: true, kur: function (k) {
      S.sorular(k, T.q.map(function (q) { var s = karistir(q[1]); return { s: q[0], sik: s, d: s.indexOf(q[1][0]), a: q[2] }; }), Math.ceil(T.q.length * .6), function () { S.bitti('soru'); });
    } });
    S.kur({ ad: ad, sekmeler: L }); document.body.insertAdjacentHTML('beforeend', TANIMLAR);
    var eski = S.ac; S.ac = function (x) { eski(x); var i = L.findIndex(function (l) { return l.id === x; }); if (S.K[i] && S.K[i].goster) S.K[i].goster(); };
  };
})(window);
