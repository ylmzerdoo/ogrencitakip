/* FENOMENAL canlandırmaları (kit.js'ten sonra yüklenir): öğrenci olayın içinde bir kişi olur; dinler, belge inceler, karar yazar, oy verir.
   Sekme: { tur: 'canli', ad, k: kısa ad, g: giriş, w, h, sahne: function (d) → svg, gundem: [başlık...], adim: [düğüm...], son: function (d) → 'sonuç yazısı' }
   Düğümler (hepsinde isteğe bağlı: kim, rol, yer [konuşan koltuk no | 'kursu'], m [gündem sırası], s [sahneye aktarılacak alanlar], f [function (d) → düğüm]):
   soz    : { y: 'söz' | function (d), d: 'düğme yazısı' }
   nokta  : { y, L: [[ad, x, y, açıklama]], hepsi: true }  hepsi gezilir  |  { y, L, al: 'anahtar' } biri seçilir, d[anahtar] = sıra no
   sec    : { y: 'soru', sik: [[yazı, karşılık]...] }        doğru-yanlış yok
   taslak : { y: 'soru', sik: [[doğru, neden], [yanlış, neden]...] }   DOĞRU HEP İLK yazılır, ekranda karışır; yanlışta nedeni söylenir, yeniden seçilir
   oy     : { y: 'oylanan madde', kabul: 'sonuç sözü', ret: 'ret verene söz' }  el sahnede yukarı çekilerek kaldırılır
   Sahnenin okuyacağı durum: d.t, d.yer, d.el (0-1 salondaki eller), d.ben (0-1 öğrencinin eli), d.oylama, d.no (düğüm sırası) ve s ile verilenler. */
(function (root) {
  var S = root.SIM, $ = S.$, esc = S.esc, Z = S.ciz;
  var AZ = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function karistir(L) { L = L.slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  /* aynı canlandırmanın sekmeleri arasında taşınan bilgi (seçilen il, verilen oylar) */
  S.ortak = {};
  /* ek düğüm türleri (canla.js): S.DUGUM[ad] = { bas(c), html(c) → yazı, tik(c, değer), girdi(c, öge), dogru(c) } ; c = bağlam() */
  S.DUGUM = {};

  /* ---------- sesli okuma: cihazda Türkçe ses varsa ---------- */
  var ses = root.speechSynthesis, sesli = false;
  var DIL = 'tr'; function trSes() { return ses && ses.getVoices().filter(function (v) { return v.lang.slice(0, 2).toLowerCase() === DIL; })[0]; }
  function sus() { if (ses) ses.cancel(); }
  function oku(t) { sus(); var v = sesli && trSes(); if (!v) return; var u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .95; ses.speak(u); }
  root.addEventListener('pagehide', sus);

  function canli(k, o, bitince) {
    var d, N, is = 0, son = 0, tut = null, hedefEl = 0, hedefBen = 0;
    k.innerHTML = '<div class="ust-s"><h2>' + esc(o.ad) + '</h2><button type="button" data-ses aria-pressed="false" hidden>Sesli oku</button><button type="button" data-bas>↺ Başa al</button></div><p class="giris">' + esc(o.g) + '</p><div class="duzen genis"><div class="sahne-k"><svg class="sahne" viewBox="0 0 ' + (o.w || 760) + ' ' + (o.h || 480) + '" role="img" aria-label="' + esc(o.ad) + '" font-family="inherit"></svg></div><div><div class="kart konus" aria-live="polite"></div>' + (o.gundem ? '<div class="kart gundem"><h3>' + esc(o.gundemAd || 'Gündem') + '</h3><ol></ol></div>' : '') + '</div></div>';
    var svg = $('.sahne', k), P = $('.konus', k), sb = $('[data-ses]', k);
    function baglam() { return { N: N, d: d, k: k, P: P, devam: function () { return devamHtml(N.d); }, yenile: function () { panel(); ciz(); odak(); }, ciz: ciz, puanla: function (ilk) { if (!d.sorulan[d.no]) { d.sorulan[d.no] = 1; d.toplam++; if (ilk) d.puan++; } } }; }
    function sesDugme() { DIL = o.dil || 'tr'; sb.hidden = !trSes(); sb.setAttribute('aria-pressed', sesli); }
    sesDugme(); if (ses && ses.addEventListener) ses.addEventListener('voiceschanged', function () { if (k.isConnected) sesDugme(); });

    function metin(y) { return typeof y === 'function' ? y(d) : y; }
    function ciz() {
      svg.innerHTML = o.sahne(d, Z) + noktalar() + (N && N.k === 'oy' && !d.verilen ? elHalka() : '');
    }
    /* öğrencinin eli: oylamada sahnenin altında; yukarı sürükleyince ya da dokununca kalkar */
    function elYeri() { return [(o.w || 760) / 2, (o.h || 480) - 62 - d.ben * 100]; }
    function elHalka() { var y = elYeri(); return '<g class="tut' + (tut ? ' basili' : '') + '" transform="translate(' + y[0] + ' ' + y[1] + ')"><circle class="hal" r="44" style="animation-delay:' + -(performance.now() % 1600) + 'ms"/></g>' + (tut ? '' : Z.P('M' + (y[0] + 64) + ' ' + (y[1] + 24) + 'v-62m-11 13l11-14 11 14', '#ff8a1f', 5)); }
    function noktalar() {
      if (!N || N.k !== 'nokta') return '';
      return N.L.map(function (p, i) { var g = d.gez[i], s = d.sec === i, w = p[0].length * 8.6 + 18; return '<g data-n="' + i + '" style="cursor:pointer" role="button" aria-label="' + esc(p[0]) + '">' + (g ? '' : '<g class="tut" transform="translate(' + p[1] + ' ' + p[2] + ')"><circle class="hal" r="24" style="animation-delay:' + -((performance.now() + i * 300) % 1600) + 'ms"/></g>') + Z.C(p[1], p[2], 26, '#fff', 'fill-opacity="0"') + Z.C(p[1], p[2], 11, s ? '#c2540a' : g ? '#14713a' : '#1e4e8c', 'stroke="#fff" stroke-width="3"') + Z.R(p[1] - w / 2, p[2] + 15, w, 23, s ? '#c2540a' : '#fff', 7, 'stroke="#1b2a3d" stroke-opacity=".25"') + Z.T(p[1], p[2] + 31, p[0], 14.5, s ? '#fff' : '#14243a') + '</g>'; }).join('');
    }
    function gundem() {
      if (!o.gundem) return; $('.gundem', k).hidden = !!N && N.k === 'taslak'; var su = N ? N.m : o.gundem.length;
      $('.gundem ol', k).innerHTML = o.gundem.map(function (g, i) { var b = i < su, oy = d.oylar[i]; return '<li class="' + (b ? 'bitti' : i === su ? 'simdi' : '') + '"><span>' + (b ? '✓' : i + 1) + '</span>' + esc(g) + (b && oy ? '<small>Oyun: ' + (oy === 'kabul' ? 'Kabul' : 'Ret') + '</small>' : '') + '</li>'; }).join('');
    }
    function kisi() { return N.kim ? '<p class="kim"><b>' + esc(metin(N.kim)) + '</b>' + (N.rol ? '<span>' + esc(N.rol) + '</span>' : '') + '</p>' : ''; }
    function devamHtml(t) { return '<div class="satir"><button type="button" class="btn ana" data-ileri>' + esc(t || 'Devam') + '</button></div>'; }
    function odak() { var b = $('[data-ileri]', P); if (b && k.contains(document.activeElement) || b && document.activeElement === document.body) b.focus({ preventScroll: true }); }
    function panel() {
      if (!N) { P.innerHTML = '<h3>' + esc(o.sonAd || 'Bölüm bitti') + '</h3><p class="soz">' + esc(typeof o.son === 'function' ? o.son(d) : o.son) + '</p><div class="satir"><button type="button" class="btn ana" data-sonraki>Sonraki bölüme geç</button></div>'; return; }
      var h = kisi() + '<p class="soz' + (N.k === 'soz' ? '' : ' soru-s') + '">' + esc(metin(N.y)) + '</p>';
      if (N.k === 'soz') h += devamHtml(N.d);
      else if (N.k === 'nokta') h += d.sec != null ? '<div class="mesaj"><b>' + esc(N.L[d.sec][0]) + ':</b> ' + esc(N.L[d.sec][3]) + '</div>' + (N.al || d.gez.filter(Boolean).length === N.L.length ? devamHtml(N.d) : '<p class="ipucu">' + d.gez.filter(Boolean).length + ' / ' + N.L.length + ' incelendi</p>') : '<div class="sec">' + N.L.map(function (p, i) { return '<button type="button" data-n="' + i + '">' + esc(p[0]) + '</button>'; }).join('') + '</div>';
      else if (N.k === 'sec' || N.k === 'taslak') h += '<div class="siklar">' + d.sira.map(function (n) { var s = N.sik[n], c = d.sec === n ? (N.k === 'sec' || n === 0 ? ' class="dogru"' : ' class="yanlis"') : d.yanlis[n] ? ' class="yanlis"' : ''; return '<button type="button" data-s="' + n + '"' + c + (d.yanlis[n] || d.tamam ? ' disabled' : '') + '><span>' + esc(s[0]) + '</span></button>'; }).join('') + '</div>' + (d.sec != null ? '<div class="mesaj ' + (N.k === 'sec' ? '' : d.sec === 0 ? 'iyi' : 'kotu') + '">' + esc(N.sik[d.sec][1]) + '</div>' : '') + (d.tamam ? devamHtml(N.d) : '');
      else if (N.k === 'oy') h += d.verilen ? '<div class="mesaj ' + (d.verilen === 'kabul' ? 'iyi' : '') + '">' + esc((d.verilen === 'ret' ? 'Ret oyun tutanağa geçti. ' + (N.ret || '') + ' ' : '') + N.kabul) + '</div>' + devamHtml(N.d) : '<p class="ipucu">Kabul için sahnede elini yukarı çek ya da düğmeye bas.</p><div class="satir"><button type="button" class="btn ana" data-oy="kabul">Elimi kaldırıyorum</button><button type="button" class="btn" data-oy="ret">Ret oyu</button></div>';
      else if (S.DUGUM[N.k]) h += S.DUGUM[N.k].html(baglam());
      P.innerHTML = h;
    }
    function git(i) {
      d.no = i; N = o.adim[i]; if (N && N.f) N = Object.assign({}, N, N.f(d));
      if (!N) { d.yer = null; d.oylama = false; hedefEl = hedefBen = 0; S.ortak.oylar = Object.assign(S.ortak.oylar || {}, d.oylar); panel(); gundem(); kare(0, true); sus(); bitince(); return; }
      N.k = N.k || 'soz'; d.yer = N.yer != null ? N.yer : null; d.kim = N.kim ? String(metin(N.kim)).replace(/ \(temsilî\)/, '') : ''; d.oylama = N.k === 'oy'; d.sec = null; d.verilen = null; d.tamam = false; d.yanlis = {}; d.gez = []; hedefEl = hedefBen = 0;
      if (N.s) Object.assign(d, N.s); if (N.sik) d.sira = N.k === 'taslak' ? karistir(N.sik.map(function (x, n) { return n; })) : N.sik.map(function (x, n) { return n; });
      if (S.DUGUM[N.k]) S.DUGUM[N.k].bas(baglam());
      panel(); gundem(); ciz(); calis(); oku((N.kim && N.k === 'soz' ? metin(N.kim) + '. ' : '') + metin(N.y));
    }
    function ileri() { git(d.no + 1); odak(); }
    function nokta(i) { if (!N || N.k !== 'nokta') return; d.sec = i; d.gez[i] = true; if (N.al) { d[N.al] = i; S.ortak[N.al] = i; d.gez = [].concat(d.gez.map(function () { return false; })); d.gez[i] = true; } panel(); ciz(); oku(N.L[i][0] + '. ' + N.L[i][3]); }
    function sik(n) {
      if (!N || d.tamam || !N.sik) return; d.sec = n; d.tamam = N.k === 'sec' || n === 0;
      if (N.k === 'taslak') { if (n) d.yanlis[n] = 1; if (!d.sorulan[d.no]) { d.sorulan[d.no] = 1; d.toplam++; if (!n) d.puan++; } if (!n && N.yaz) d[N.yaz[0]] = (d[N.yaz[0]] || []).concat([N.yaz[1]]); }
      panel(); ciz(); odak(); oku(N.sik[n][1]);
    }
    function oyla(v) { if (!N || N.k !== 'oy' || d.verilen) return; d.verilen = v; if (N.m != null) d.oylar[N.m] = v; hedefEl = 1; hedefBen = v === 'kabul' ? 1 : 0; tut = null; panel(); calis(); odak(); oku(N.kabul); }

    /* ---------- canlandırma: yaklaşarak değişen değerler ---------- */
    function kare(dt, hemen) { var a = hemen || AZ ? 1 : 1 - Math.exp(-dt * 5); d.el += (hedefEl - d.el) * a; if (!tut) d.ben += (hedefBen - d.ben) * a; d.yol += ((d.git ? 1 : 0) - d.yol) * (hemen || AZ ? 1 : 1 - Math.exp(-dt * 1.6)); ciz(); }
    function don(z) { is = 0; if (!k.isConnected || k.closest('[hidden]')) return; var dt = Math.min(.05, (z - son) / 1000 || .016); son = z; d.t += dt; kare(dt); if (!AZ || Math.abs(hedefEl - d.el) > .01) is = requestAnimationFrame(don); }
    function calis() { if (!is) { son = performance.now(); is = requestAnimationFrame(don); } }

    function yer(e) { var m = svg.getScreenCTM(); if (!m) return [0, 0]; var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y]; }
    svg.addEventListener('pointerdown', function (e) { if (!N || N.k !== 'oy' || d.verilen) return; var p = yer(e), q = elYeri(); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 62) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} tut = { y: p[1], b: d.ben, id: e.pointerId, git: false }; });
    svg.addEventListener('pointermove', function (e) { if (!tut || e.pointerId !== tut.id) return; var y = tut.y - yer(e)[1]; if (Math.abs(y) > 5) tut.git = true; d.ben = Math.max(0, Math.min(1, tut.b + y / 100)); ciz(); });
    function birak(e) { if (!tut || e.pointerId !== tut.id) return; var g = tut.git; tut = null; if (!g || d.ben > .55) oyla('kabul'); else calis(); }
    svg.addEventListener('pointerup', birak); svg.addEventListener('pointercancel', function () { tut = null; });
    k.addEventListener('click', function (e) {
      var n = e.target.closest('[data-n]'); if (n) return nokta(+n.dataset.n);
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-ileri')) return ileri();
      if (b.dataset.e != null && N && S.DUGUM[N.k]) return d.tamam ? null : S.DUGUM[N.k].tik(baglam(), b.dataset.e);
      if (b.dataset.s != null) return sik(+b.dataset.s);
      if (b.dataset.oy) return oyla(b.dataset.oy);
      if (b.hasAttribute('data-bas')) return basla();
      if (b.hasAttribute('data-ses')) { sesli = !sesli; sesDugme(); if (sesli) oku(N ? metin(N.y) : ''); else sus(); return; }
      if (b.hasAttribute('data-sonraki')) { var s = document.querySelector('.sekmeler [aria-selected=true]'); if (s && s.nextElementSibling) s.nextElementSibling.click(); }
    });
    k.addEventListener('input', function (e) { if (N && S.DUGUM[N.k] && S.DUGUM[N.k].girdi) S.DUGUM[N.k].girdi(baglam(), e.target); });
    function tus(e) { if (N && !d.tamam && S.DUGUM[N.k] && S.DUGUM[N.k].tus && !k.closest('[hidden]')) S.DUGUM[N.k].tus(baglam(), e); }
    document.addEventListener('keydown', tus);
    function basla() { d = Object.assign({ t: 0, el: 0, ben: 0, yol: 0, git: false, yer: null, puan: 0, toplam: 0, sorulan: {}, oylar: {}, il: S.ortak.il }, JSON.parse(JSON.stringify(o.ilk || {}))); git(0); }
    basla();
    var api = { o: o, goster: calis, git: git, oyla: oyla, sik: sik, nokta: nokta, ileri: ileri, dugum: function () { return N; },
      /* testler: senaryoyu doğru seçimlerle sonuna kadar yürütür */
      dogru: function () { for (var g = 0; N && g < 300; g++) { if (N.k === 'nokta') N.L.forEach(function (p, i) { if (!N.al || i === 1) nokta(i); }); else if (N.sik) sik(0); else if (N.k === 'oy') oyla('kabul'); else if (S.DUGUM[N.k]) S.DUGUM[N.k].dogru(baglam()); ileri(); } kare(0, true); } };
    Object.defineProperty(api, 'd', { get: function () { return d; } });
    return api;
  }
  S.TUR.canli = canli;
  var eskiAc = S.ac; S.ac = function (x) { sus(); eskiAc(x); };
})(window);
