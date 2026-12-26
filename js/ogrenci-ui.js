/* Öğrenci paneli ekranları (giriş yapmadan, portal hesabı gerekmez). Adresler:
   #/ogrenci                     giriş ya da ders listesi
   #/ogrenci/<d>                 dersin ana menüsü (d = ders sırası)
   #/ogrenci/<d>/icerik[/<u>/<b>]  üniteler / bölüm içerikleri (u, b = sıra no)
   #/ogrenci/<d>/ac/<id>         içerik (video, slayt, PDF, deney)
   #/ogrenci/<d>/quiz/<id>       quiz
   #/ogrenci/<d>/quizler | etkinlik | puan | karne */
(function (root) {
  'use strict';
  var F = root.FEN, OG = F.ogrenci, IL = F.ilerleme, KEY = (root.FEN_TEST ? 'test_' : '') + 'fen_ogrenci_v1';
  var app = null, V = null, S = null, D = {}, temizle = null; // S: oturum, D: ders verisi önbelleği
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TUR = { video: '🎬 Video', pptx: '📄 Konu anlatımı', pdf: '📕 PDF', experiment: '🔬 Deney', quiz: '📝 Quiz' };
  function guvenliUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function rz(v, y) { if (v === 'G') return '<span class="rz n">G</span>'; if (v == null || v === '') return '<span class="rz n">-</span>'; var n = +v; return '<span class="rz ' + (n >= 85 ? 'y' : n >= 50 ? 'o' : 'd') + '">' + (y ? '%' : '') + n + '</span>'; }
  function oku() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function yaz() { if (S) sessionStorage.setItem(KEY, JSON.stringify(S)); else sessionStorage.removeItem(KEY); }
  function ust(baslik, geri) {
    document.body.classList.remove('giris-ekran'); // FAZ 17: giriş zemini yalnız giriş ekranında
    // 4c: ad, sınıf/şube ve Çıkış mavi üst çubukta (sağda); Geri ve sayfa başlığı çubuğun altında
    var kim = document.getElementById('kim');
    if (kim) { kim.innerHTML = '<span class="kim-ad og-kim" title="' + esc(S.ad + ' · ' + S.sinif + '/' + S.sube) + '"><b>' + esc(S.ad) + '</b><small>' + esc(S.sinif) + '/' + esc(S.sube) + '</small></span><a href="#" id="ogCik" class="cik">Çıkış</a>'; kim.classList.add('og-ust-kim'); }
    return '<div class="og-ust no-print">' + (geri ? '<a class="btn x" href="' + geri + '">← Geri</a>' : '') + '<h1>' + baslik + '</h1></div>';
  }
  // adres zaten #/ogrenci ise hashchange olmaz: elle çiz
  function anaya() { if (location.hash === '#/ogrenci') render(app, []); else location.hash = '#/ogrenci'; }
  function cikisBagla() { var c = document.getElementById('ogCik'); if (c) c.onclick = function (e) { e.preventDefault(); S = null; D = {}; yaz(); var k = document.getElementById('kim'); if (k) { k.textContent = ''; k.classList.remove('og-ust-kim'); } anaya(); }; }

  async function render(el, args) {
    if (temizle) { try { temizle(); } catch (e) {} temizle = null; }
    app = el; if (!V) V = new F.OgrenciVeri(F.supa.istemci());
    if (!S) S = oku();
    if (!S || !S.dersler || !S.dersler.length) return giris();
    if (!args.length) return dersler(); // FAZ 4: tek ders olsa da önce 6 branş kartı
    if (args[0] === 'brans') return bransSec(args[1]);
    var i = +args[0], d = S.dersler[i]; if (!d) { location.hash = '#/ogrenci'; return; }
    app.innerHTML = '<p class="mut">Yükleniyor...</p>';
    try {
      // FAZ 5: öğretmenin yeni eklediği içerik/quiz hemen görünsün: ders menüsü, ünite listesi ve quiz sonuçlarında veri yeniden okunur
      var tazele = !args[1] || args[1] === 'icerik' || args[1] === 'quizler'; // ünite, bölüm ve içerik listesi sayfalarının hepsi
      var yeni = !D[i] || tazele;
      if (yeni) { D[i] = await V.dersYukle(d); yaz(); }
      // tazelenen veride ilerleme yok: quiz sonuçlarındaki kilit (zincir) için de okunmalı
      if (yeni || args[1] !== 'karne' && args[1] !== 'quizler' && args[1] !== 'etkinlik' && args[1] !== 'puan') D[i].ilerleme = await V.ilerlemeler(d.ogrenci.id);
      // bitmiş quiz sonucu olup ilerleme satırı olmayan quiz yüzdede de tamam sayılır (yalnız ekranda; veritabanına yazılmaz)
      var IL = D[i].ilerleme = D[i].ilerleme || [];
      Object.keys(D[i].quizBitti || {}).forEach(function (cid) { var r = IL.filter(function (x) { return x.content_id === cid; })[0]; if (!r) IL.push({ content_id: cid, is_completed: true, percent: 100 }); else if (!r.is_completed) { r.is_completed = true; r.percent = 100; } });
    } catch (e) { app.innerHTML = '<div class="panel"><p class="bad">Bilgiler alınamadı: ' + esc(e.message) + '</p><a class="btn x" href="#/ogrenci">← Geri</a></div>'; return; }
    var t = args[1];
    if (!t) return menu(i);
    if (t === 'icerik') return args[3] != null ? bolum(i, +args[2], +args[3]) : args[2] != null ? bolumler(i, +args[2]) : uniteler(i);
    if (t === 'ac') return ac(i, args[2]);
    if (t === 'quiz') return quiz(i, args[2]);
    if (t === 'quizler') return quizlerim(i);
    if (t === 'etkinlik') return etkinliklerim(i);
    if (t === 'puan') return puanlarim(i);
    if (t === 'karne') return karne(i);
    menu(i);
  }

  /* ---------- giriş (FAZ 4: okul seçilmez; Sınıf → Şube → No → Ad soyad. Aynı öğrenci birden çok okulda eşleşirse okul sorulur) ---------- */
  var HARFLER = 'ABCDEFGHIJKLMN'.split('');
  async function giris() {
    document.body.classList.add('giris-ekran'); // FAZ 17
    app.innerHTML = '<div class="panel giris-kart">' + (F.girisSekme ? F.girisSekme('ogrenci') : '') + '<h1 class="giris-bas">FENOMENAL</h1><form id="ogF">' +
      '<div class="grid2"><label>Sınıf<select id="ogSinif" required><option value="">Seç</option>' + ['5', '6', '7', '8'].map(function (g) { return '<option value="' + g + '">' + g + '. sınıf</option>'; }).join('') + '</select></label>' +
      '<label>Şube<select id="ogSube" required><option value="">Önce sınıf</option></select></label></div>' +
      '<label style="margin-top:10px">Okul numarası<input id="ogNo" inputmode="numeric" required autocomplete="off"></label>' +
      '<label style="margin-top:10px">Ad soyad<input id="ogAd" required autocomplete="off"></label>' +
      '<div id="ogOkulK" hidden style="margin-top:10px"><label>Okulun<select id="ogOkul"></select></label><p class="mut" style="font-size:12px;margin:4px 0 0">Bu bilgilerle birden çok okulda kayıt bulundu. Okulunu seç.</p></div>' +
      '<p class="bad" id="ogH"></p><button class="btn o" style="width:100%">Giriş</button></form></div>';
    var sinif = document.getElementById('ogSinif'), sube = document.getElementById('ogSube'), okulK = document.getElementById('ogOkulK'), okul = document.getElementById('ogOkul'), bulunan = null;
    function sifirla() { bulunan = null; okulK.hidden = true; okul.innerHTML = ''; }
    sinif.onchange = async function () {
      sifirla(); if (!sinif.value) { sube.innerHTML = '<option value="">Önce sınıf</option>'; return; }
      sube.innerHTML = '<option value="">Yükleniyor...</option>';
      var L = []; try { L = (await V.subeler('', sinif.value))[sinif.value] || []; } catch (e) { L = []; }
      if (!L.length) L = HARFLER; // şube listesi okunamazsa harfler
      sube.innerHTML = '<option value="">Seç</option>' + L.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('');
    };
    ['ogSube', 'ogNo', 'ogAd'].forEach(function (id) { document.getElementById(id).addEventListener('change', sifirla); });
    document.getElementById('ogF').onsubmit = async function (e) {
      e.preventDefault(); var h = document.getElementById('ogH'), b = e.target.querySelector('button'); h.textContent = '';
      var g = { sinif: sinif.value, sube: sube.value, no: document.getElementById('ogNo').value.trim(), ad: document.getElementById('ogAd').value.trim() };
      try {
        if (bulunan && !okulK.hidden) { // okul soruldu, seçildi
          if (!okul.value) throw new Error('Okulunu seç.');
          var sec = bulunan.dersler.filter(function (d) { return (d.okulId || '') === okul.value; });
          return girisTamam(g, sec, bulunan.adlar[okul.value] || '');
        }
        b.disabled = true; b.textContent = 'Aranıyor...';
        var dl = await V.giris(g);
        if (!dl.length) throw new Error('Öğrenci bulunamadı. Sınıf, şube, numara ve ad soyad öğretmeninin listesindekiyle aynı olmalı.');
        var ok = OG.okullar(dl), adlar = {}; try { adlar = await V.okulAdlari(ok); } catch (x) { adlar = {}; }
        if (ok.length > 1) {
          bulunan = { dersler: dl, adlar: adlar };
          okul.innerHTML = '<option value="">Seç</option>' + ok.map(function (k) { return '<option value="' + esc(k) + '">' + esc(adlar[k] || 'Okul adı yok') + '</option>'; }).join('');
          okulK.hidden = false; okul.focus(); b.disabled = false; b.textContent = 'Giriş'; return;
        }
        girisTamam(g, dl, adlar[ok[0]] || '');
      } catch (x) { h.textContent = x.message; b.disabled = false; b.textContent = 'Giriş'; }
    };
  }
  function girisTamam(g, dl, okulAd) {
    S = { okulId: dl[0].okulId || '', okulAd: okulAd, sinif: g.sinif, sube: OG.subeKisa(g.sube), no: g.no, ad: dl[0].ogrenci.ad, dersler: dl }; D = {}; yaz();
    anaya();
  }

  /* ---------- ana ekran: 6 branş kartı (8. sınıfta Sosyal = İnkılap Tarihi) ---------- */
  var RENK = { turkce: '#dc2626,#7f1d1d', sosyal: '#d97706,#78350f', din: '#059669,#064e3b', ingilizce: '#2563eb,#1e3a8a', mat: '#7c3aed,#4c1d95', fen: '#0ea5e9,#0c4a6e' };
  var SIMGE = { turkce: '📖', sosyal: '🌍', din: '🕌', ingilizce: '💬', mat: '➗', fen: '🔬' };
  function kartlar() { return OG.bransKartlari(S.dersler, S.sinif, F.dersBul); }
  // dersin ekranda görünen adı: branş kartının adı (İnkılap Tarihi gibi), 6'ya girmeyen derste öğretmenin dersi
  function dersAdi(i) { var k = kartlar().kartlar.filter(function (x) { return x.dersler.indexOf(i) >= 0; })[0]; return k ? k.ad : S.dersler[i].ders; }
  function dersler() {
    var K = kartlar();
    app.innerHTML = ust('Derslerim') + '<div class="tiles ana-kart">' + K.kartlar.map(function (k) {
      var st = 'background:linear-gradient(135deg,' + RENK[k.id] + ')';
      if (!k.dersler.length) return '<div class="tile" style="' + st + ';opacity:.45;cursor:default">' + SIMGE[k.id] + ' ' + esc(k.ad) + '<small class="etiket">Kayıt yok</small></div>';
      var href = k.dersler.length === 1 ? '#/ogrenci/' + k.dersler[0] : '#/ogrenci/brans/' + k.id;
      return '<a class="tile" style="' + st + '" href="' + href + '">' + SIMGE[k.id] + ' ' + esc(k.ad) + '<small class="etiket">' + esc(k.dersler.map(function (i) { return S.dersler[i].ogretmen; }).join(', ')) + '</small></a>';
    }).join('') + '</div>' +
      (K.diger.length ? '<h2>Diğer dersler</h2><div class="tiles">' + K.diger.map(function (i) { var d = S.dersler[i]; return '<a class="tile ic" href="#/ogrenci/' + i + '">' + esc(d.ders) + '<small class="etiket">' + esc(d.ogretmen) + '</small></a>'; }).join('') + '</div>' : '');
    cikisBagla();
  }
  // aynı branşta iki öğretmen (nadir): öğretmen seçilir
  function bransSec(id) {
    var k = kartlar().kartlar.filter(function (x) { return x.id === id; })[0];
    if (!k || !k.dersler.length) { location.replace('#/ogrenci'); return; }
    if (k.dersler.length === 1) { location.replace('#/ogrenci/' + k.dersler[0]); return; }
    app.innerHTML = ust(esc(k.ad), '#/ogrenci') + '<div class="tiles">' + k.dersler.map(function (i) { var d = S.dersler[i]; return '<a class="tile ic" href="#/ogrenci/' + i + '">' + esc(d.ogretmen || d.ders) + '<small class="etiket">' + esc(d.ders) + '</small></a>'; }).join('') + '</div>';
    cikisBagla();
  }

  /* ---------- ders içi 4 kart ---------- */
  function menu(i) {
    app.innerHTML = ust(esc(dersAdi(i)), '#/ogrenci') + '<div class="tiles ana-kart">' +
      '<a class="tile ic" href="#/ogrenci/' + i + '/icerik">Ders İçerikleri</a>' +
      '<a class="tile proje" href="#/ogrenci/' + i + '/quizler">Quiz Sonuçlarım</a>' +
      '<a class="tile dersici" href="#/ogrenci/' + i + '/etkinlik">Etkinlik Sonuçlarım</a>' +
      '<a class="tile dinleme" href="#/ogrenci/' + i + '/puan">Artı - Eksi Puanlarım</a></div>' +
      '<div class="btns"><a class="btn x" href="#/ogrenci/' + i + '/karne">🧾 Karnem</a></div>';
    cikisBagla();
  }
  /* ---------- içerik ---------- */
  function bitenler(i) { var m = Object.assign({}, D[i].quizBitti || {}); (D[i].ilerleme || []).forEach(function (r) { if (r.is_completed) m[r.content_id] = 1; }); return m; }
  // FAZ 4: önce yalnız ünite kartları; ünite → bölüm kartları; bölüm → içerikler
  function uniteler(i) {
    var x = D[i];
    app.innerHTML = ust(esc(dersAdi(i)) + ' · Üniteler', '#/ogrenci/' + i) + (x.uniteler.length ? '<div class="tiles">' + x.uniteler.map(function (u, ui) {
      var L = x.icerikler.filter(function (l) { return l.unit === u.ad; }), y = OG.bolumYuzde(L, x.ilerleme);
      // 4b: hiçbir bölümünde içerik olmayan ünite pasif (sayılar dersYukle'nin tek içerik sorgusundan; ek sorgu yok)
      if (!L.length) return '<div class="tile ic pasif" aria-disabled="true">' + esc(OG.uniteAdi(u.ad, ui)) + '<small class="etiket kalici">Henüz içerik yok</small></div>';
      return '<a class="tile ic" href="#/ogrenci/' + i + '/icerik/' + ui + '">' + esc(OG.uniteAdi(u.ad, ui)) + '<small class="etiket">' + u.bolumler.length + ' bölüm · ' + L.length + ' içerik' + (L.length ? ' · %' + y : '') + '</small>' +
        (L.length ? '<span class="cubuk acik"><i style="width:' + y + '%"></i></span>' : '') + '</a>';
    }).join('') + '</div>' : '<p class="mut">Henüz ünite yok.</p>');
    cikisBagla();
  }
  function bolumler(i, ui) {
    var x = D[i], u = x.uniteler[ui]; if (!u) { location.replace('#/ogrenci/' + i + '/icerik'); return; }
    app.innerHTML = ust(esc(OG.uniteAdi(u.ad, ui)), '#/ogrenci/' + i + '/icerik') + (u.bolumler.length ? '<div class="tiles">' + u.bolumler.map(function (b, bi) {
      var L = x.icerikler.filter(function (l) { return l.unit === u.ad && l.section === b; }), y = OG.bolumYuzde(L, x.ilerleme);
      if (!L.length) return '<div class="tile ic pasif" aria-disabled="true">' + esc(OG.bolumAdi(b, bi)) + '<small class="etiket kalici">Henüz içerik yok</small></div>'; // 4b
      return '<a class="tile ic" href="#/ogrenci/' + i + '/icerik/' + ui + '/' + bi + '">' + esc(OG.bolumAdi(b, bi)) + '<small class="etiket">' + L.length + ' içerik' + (L.length ? ' · %' + y : '') + '</small>' +
        (L.length ? '<span class="cubuk acik"><i style="width:' + y + '%"></i></span>' : '') + '</a>';
    }).join('') + '</div>' : '<p class="mut">Bu ünitede henüz bölüm yok.</p>');
    cikisBagla();
  }
  function bolum(i, ui, bi) {
    var x = D[i], u = x.uniteler[ui], b = u && u.bolumler[bi]; if (!b) { location.replace('#/ogrenci/' + i + '/icerik' + (u ? '/' + ui : '')); return; }
    var L = x.icerikler.filter(function (l) { return l.unit === u.ad && l.section === b; }), E = OG.erisim(L, bitenler(i)), pm = {};
    (x.ilerleme || []).forEach(function (r) { pm[r.content_id] = r; });
    var y = OG.bolumYuzde(L, x.ilerleme);
    app.innerHTML = ust(esc(b), '#/ogrenci/' + i + '/icerik/' + ui) + '<p class="mut">' + esc(OG.uniteAdi(u.ad, ui)) + '</p>' +
      (L.length ? '<div class="panel"><b>Bölüm ilerlemesi: %' + y + '</b><span class="cubuk genis"><i style="width:' + y + '%"></i></span></div>' : '') +
      '<div class="og-liste">' + (E.map(function (e) {
        var l = e.ders, r = pm[l.id], hedef = '#/ogrenci/' + i + '/' + (l.type === 'quiz' ? 'quiz' : 'ac') + '/' + l.id;
        var durum = e.bitti ? '<span class="ok">✓ Tamamlandı</span>' : e.kilitli ? '<span class="mut">🔒 ' + esc(e.neden) + '</span>' : r && r.percent ? '<span>%' + r.percent + '</span>' : '<span class="mut">Başlanmadı</span>';
        return (e.kilitli ? '<div class="og-k kilit">' : '<a class="og-k" href="' + hedef + '">') + '<span class="tur ' + l.type + '">' + (l.type === 'experiment' && F.simler && (F.simler.bul(F.simler.tanin(l.experiment_url)) || {}).ders ? '🎭 Canlandırma' : TUR[l.type]) + '</span><b>' + esc(l.title) + '</b>' + durum + (e.kilitli ? '</div>' : '</a>');
      }).join('') || '<p class="mut">Bu bölümde henüz içerik yok.</p>') + '</div>' +
      '';
    cikisBagla();
    // listeden açılan içerik: deney sayfası simülasyonu kendiliğinden açar (geri tuşuyla gelinince açmaz)
    var lst = app.querySelector('.og-liste'); if (lst) lst.addEventListener('click', function (ev) { var a = ev.target.closest('a.og-k'); if (!a) return; var m = /\/ac\/([^\/?#]+)$/.exec(a.getAttribute('href') || ''); try { if (m) sessionStorage.setItem('fen_og_ac', decodeURIComponent(m[1])); } catch (x) {} });
  }
  function bolumAdresi(i, l) {
    var x = D[i], ui = -1, bi = -1;
    x.uniteler.forEach(function (u, k) { if (u.ad === l.unit) { ui = k; bi = u.bolumler.indexOf(l.section); } });
    return ui >= 0 && bi >= 0 ? '#/ogrenci/' + i + '/icerik/' + ui + '/' + bi : '#/ogrenci/' + i + '/icerik';
  }
  // içerik kilitliyse doğrudan adresle de açılmaz
  function erisimVar(i, l) {
    var L = D[i].icerikler.filter(function (k) { return k.unit === l.unit && k.section === l.section; });
    var e = OG.erisim(L, bitenler(i)).filter(function (k) { return k.ders.id === l.id; })[0];
    return !e || !e.kilitli;
  }

  /* ---------- izleyici ---------- */
  function kaydedici(i, l) {
    var d = S.dersler[i], ogr = Object.assign({ branch: d.sube }, d.ogrenci), satir = (D[i].ilerleme || []).filter(function (r) { return r.content_id === l.id; })[0] || null;
    var son = '', bekleyen = null, hataGosterildi = false;
    return {
      kayit: OG.kayittan(satir), sim: OG.simKaydi(satir), yuzde: (satir && satir.percent) || 0,
      yaz: async function (durum, zorla) {
        var s = OG.kayda(ogr, l, durum, satir, new Date().toISOString()), imza = s.percent + '|' + s.is_completed + '|' + s.last_position + '|' + JSON.stringify(s.watched);
        if (!zorla && imza === son) return; son = imza;
        try {
          await V.ilerlemeYaz(s); satir = s;
          var L = D[i].ilerleme, k = L.findIndex(function (r) { return r.content_id === l.id; }); if (k >= 0) L[k] = s; else L.push(s);
          var dd = document.getElementById('kd'); if (dd) { dd.className = 'mut'; dd.textContent = 'İlerleme kaydedildi.'; }
        } catch (e) { var dd2 = document.getElementById('kd'); if (dd2 && !hataGosterildi) { dd2.className = 'bad'; dd2.textContent = 'İlerleme kaydedilemedi: ' + e.message; hataGosterildi = true; } }
      }
    };
  }
  function cubuk(durum, metin) {
    var c = document.getElementById('ilC'), t = document.getElementById('ilT'); if (!c) return;
    c.style.width = durum.yuzde + '%'; t.textContent = (metin || '') + ' %' + durum.yuzde + (durum.tamam ? ' · ✓ Tamamlandı' : '');
  }
  function ac(i, id) {
    var l = D[i].icerikler.filter(function (k) { return k.id === id; })[0];
    if (!l) { app.innerHTML = ust('İçerik', '#/ogrenci/' + i + '/icerik') + '<p class="bad">İçerik bulunamadı ya da öğretmenin kilitledi.</p>'; cikisBagla(); return; }
    if (!erisimVar(i, l)) { location.replace(bolumAdresi(i, l)); return; }
    var K = kaydedici(i, l), geri = bolumAdresi(i, l);
    var alt = '<div class="panel no-print"><div id="ilT" class="mut">%0</div><span class="cubuk genis"><i id="ilC" style="width:0%"></i></span><div id="kd" class="mut" style="font-size:12px"></div></div>';
    if (l.type === 'video') return video(i, l, K, geri, alt);
    if (l.type === 'pptx' || l.type === 'pdf') return sayfali(i, l, K, geri, alt);
    if (l.type === 'experiment') {
      var u = guvenliUrl(l.experiment_url), sim = F.simler && F.simler.tanin(u);
      if (sim) return simulasyon(l, sim, K, geri, alt);
      app.innerHTML = ust(esc(l.title), geri) + '<div class="panel" style="text-align:center"><div style="font-size:48px">🔬</div><p>Deney ayrı bir sekmede açılır.</p>' +
        (u ? '<a class="btn g" id="dA" target="_blank" rel="noopener" href="' + esc(u) + '">Deneyi başlat →</a>' : '<p class="bad">Deney bağlantısı geçersiz.</p>') + '</div>' + alt;
      cikisBagla(); cubuk({ yuzde: K.kayit && K.kayit.tamam ? 100 : 0, tamam: K.kayit && K.kayit.tamam });
      var a = document.getElementById('dA'); if (a) a.onclick = function () { var dz = { yuzde: 100, tamam: true, konum: 0 }; cubuk(dz); K.yaz(dz, true); };
      return;
    }
  }
  /* Sitenin kendi simülasyonu: aynı sekmede bütün ekranı kaplar. Her bölüm ancak görevi yapılınca biter; biten bölümler, etkin süre ve
     soru sonucu student_progress.watched içinde { sim, b, n, sn, q, qn } olarak saklanır (öğretmenin Deneyler sekmesi okur). Bütün bölümler bitince tamamlanır. */
  function simulasyon(l, id, K, geri, alt) {
    var ad = F.simler.bul(id).ad, e = K.sim || { b: [], n: 0, sn: 0, q: null, qn: 0 }, tamam = !!(K.kayit && K.kayit.tamam);
    function ozet() { var o = document.getElementById('simO'); if (!o) return; o.innerHTML = '<b>' + (tamam ? (F.simler.bul(id).ders ? '✓ Canlandırmayı bitirdin' : '✓ Deneyi bitirdin') : e.n ? e.b.length + ' / ' + e.n + ' bölüm bitti' : 'Henüz başlamadın') + '</b>' + (e.q ? ' · Sorular: ' + e.q[0] + ' / ' + e.q[1] : '') + (e.sn >= 60 ? ' · ' + Math.round(e.sn / 60) + ' dk' : ''); document.getElementById('simAc').textContent = tamam ? 'Yeniden aç' : e.n ? 'Devam et' : F.simler.bul(id).ders ? 'Canlandırmayı aç' : 'Deneyi aç'; }
    app.innerHTML = ust(esc(l.title), geri) + '<div class="panel sim-ozet"><h2 style="margin-top:0">' + esc(ad) + '</h2><p id="simO"></p><button type="button" class="btn o" id="simAc"></button></div>' + alt;
    cikisBagla(); cubuk({ yuzde: tamam ? 100 : K.yuzde || 0, tamam: tamam });
    function dinle(m) {
      if (!(m.n > 0)) return; var b = [].concat(m.b || []).filter(function (x) { return /^\w{1,12}$/.test(x); }); if (b.length < e.b.length) return;
      e = { sim: id, b: b, n: Math.min(20, +m.n), sn: Math.max(e.sn, Math.round(+m.sn) || 0), q: Array.isArray(m.q) ? [+m.q[0] || 0, +m.q[1] || 0] : e.q, qn: +m.qn || 0 };
      if (b.length >= e.n) tamam = true; if (tamam) K.kayit = { tamam: true };
      var dz = { yuzde: Math.round(Math.min(b.length, e.n) * 100 / e.n), tamam: tamam, konum: e.sn, izlenen: [e] }; cubuk({ yuzde: tamam ? 100 : dz.yuzde, tamam: tamam }); ozet(); K.yaz(dz);
    }
    /* 2026-12-26 geri tuşu: simülasyon yalnız bölüm listesinden tıklanınca kendiliğinden açılır (fen_og_ac); geri/ileri ile bu sayfaya
       dönülünce açılmaz (eskiden geçmişteki her deney sayfası simülasyonu yeniden açıyordu). Listeden açılmışsa kapatınca bölüme geri döner. */
    var listeden = false; try { listeden = sessionStorage.getItem('fen_og_ac') === String(l.id); sessionStorage.removeItem('fen_og_ac'); } catch (x) {}
    function ac(oto) { F.simler.pencere(id, { biten: e, ilerleme: dinle, kapat: function () { if (oto && listeden) history.back(); } }); }
    document.getElementById('simAc').onclick = function () { ac(false); }; ozet(); if (listeden) ac(true);
    temizle = function () { var d = document.getElementById('simTam'); if (d && d._sil) d._sil(); };
  }
  function video(i, l, K, geri, alt) {
    var url = guvenliUrl(l.file_url), yt = OG.youtubeId(url), tur = F.ogretmen.videoTuru(url), kutu;
    if (yt) kutu = '<div class="video"><div id="ytP"></div></div>';
    else if (tur === 'dosya') kutu = '<div class="video"><video id="vP" controls playsinline preload="metadata" src="' + esc(url) + '"></video></div>';
    else kutu = url ? '<div class="video"><iframe src="' + esc(url) + '" allowfullscreen></iframe></div><div class="note">Bu bağlantının izlenme süresi ölçülemiyor. İzledikten sonra düğmeye bas.</div><button class="btn g" id="vEl">İzledim</button>' : '<p class="bad">Video bağlantısı geçersiz.</p>';
    app.innerHTML = ust(esc(l.title), geri) + kutu + alt + '<p class="mut no-print" style="font-size:12px">Videonun en az %90\'ını izleyince tamamlanır. İleri sarılan kısımlar sayılmaz. Kaldığın yerden devam edersin.</p>';
    cikisBagla();
    var iz = null, tik = null, sonKayit = 0;
    function basla(sure) {
      if (iz || !(sure > 0)) return;
      iz = IL.video(sure, K.kayit); cubuk(iz.durum(), 'İzlenen:');
    }
    function adim(t, oynuyor, sure) {
      basla(sure); if (!iz) return;
      var d = iz.tik(t, oynuyor); cubuk(d, 'İzlenen:');
      if (d.tamam && !(K.kayit && K.kayit.tamam)) { K.kayit = { tamam: true }; K.yaz(d, true); sonKayit = Date.now(); }
      else if (Date.now() - sonKayit > 10000) { K.yaz(d); sonKayit = Date.now(); }
    }
    if (yt) {
      ytYukle().then(function () {
        if (!document.getElementById('ytP')) return;
        var p = new YT.Player('ytP', { videoId: yt, width: '100%', height: '100%', playerVars: { rel: 0, modestbranding: 1, start: Math.floor((K.kayit && K.kayit.konum) || 0) } });
        tik = setInterval(function () { try { if (p.getCurrentTime) adim(p.getCurrentTime(), p.getPlayerState() === 1, p.getDuration()); } catch (e) {} }, 2000);
        temizle = son(function () { try { p.destroy(); } catch (e) {} });
      }).catch(function () { document.getElementById('kd').textContent = 'YouTube yüklenemedi (internet?).'; });
    } else if (tur === 'dosya') {
      var v = document.getElementById('vP');
      v.addEventListener('loadedmetadata', function () { var k = (K.kayit && K.kayit.konum) || 0; if (k > 0 && k < v.duration - 3) v.currentTime = k; basla(v.duration); });
      tik = setInterval(function () { adim(v.currentTime, !v.paused && !v.ended, v.duration); }, 2000);
    } else if (document.getElementById('vEl')) {
      document.getElementById('vEl').onclick = function () { var d = { yuzde: 0, tamam: true, konum: 0 }; K.yaz(d, true); this.disabled = true; this.textContent = 'Kaydedildi'; };
    }
    function ph() { if (iz) K.yaz(iz.durum()); }
    function son(ek) { return function () { clearInterval(tik); window.removeEventListener('pagehide', ph); if (iz) K.yaz(iz.durum()); if (ek) ek(); }; }
    temizle = son();
    window.addEventListener('pagehide', ph);
  }
  var ytSoz = null;
  function ytYukle() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytSoz) return ytSoz;
    return (ytSoz = new Promise(function (ok, no) {
      var onceki = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = function () { if (onceki) onceki(); ok(); };
      var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { ytSoz = null; no(); }; document.head.appendChild(s);
    }));
  }
  // PPTX (Office görüntüleyici) ve PDF (iframe): görüntüleyici sayfa bilgisi vermez, öğrenci alttaki düğmelerle ilerler.
  // Her slayt en az 3 sn açık kalırsa görülmüş sayılır (ilerleme.js). Hepsi görülünce tamamlanır.
  async function sayfali(i, l, K, geri, alt) {
    var url = guvenliUrl(l.file_url), pptx = l.type === 'pptx';
    var src = pptx ? 'https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(url) : url + '#toolbar=1';
    app.innerHTML = ust(esc(l.title), geri) + (url ? '<div class="gor"><iframe id="gF" src="' + esc(src) + '" allowfullscreen></iframe></div>' : '<p class="bad">Dosya bağlantısı yok.</p>') +
      '<div class="sayfa no-print"><button class="btn x" id="sO">◀ Önceki</button><b id="sN">...</b><button class="btn o" id="sS">Sonraki ▶</button></div>' +
      '<div class="btns no-print" style="justify-content:center"><button class="btn g" id="sT" disabled>✓ ' + (pptx ? 'Sunumu' : 'Belgeyi') + ' Tamamladım</button><span id="sTD" class="mut" style="font-size:13px"></span></div>' + alt +
      '<p class="mut no-print" style="font-size:12px">' + (pptx ? 'Slaytları buradaki Önceki / Sonraki düğmeleriyle ya da klavyenin ◀ ▶ oklarıyla ilerlet; sunumun içine tıklayarak ilerlettiğinde de sayaç bir slayt ilerler.' : 'Sayfaları buradaki Önceki / Sonraki düğmeleriyle ya da klavyenin ◀ ▶ oklarıyla ilerlet (PDF de o sayfayı açar).') +
      ' Her ' + (pptx ? 'slayt' : 'sayfa') + ' en az 3 saniye açık kalmalı. Son ' + (pptx ? 'slayta' : 'sayfaya') + ' gelince ya da yeterli süre izleyince "Tamamladım" ile %100 olur.</p>';
    cikisBagla();
    // FAZ 7: sayı öğretmenin yüklemesinde dosyadan sayıldı (pptx: slides:N, pdf: pages:N); eski PDF kayıtlarında pdf.js ile okunur
    var N = F.ogretmen.slaytSayisi(l.description);
    if (!pptx && !(N > 0) && url) { try { var lib = await F.pdfMetin.yukle(); N = (await lib.getDocument({ url: url }).promise).numPages; } catch (e) { N = 0; } }
    var sN = document.getElementById('sN'); if (!sN) return;
    if (!(N > 0)) {
      sN.textContent = 'Sayfa sayısı bilinmiyor'; document.getElementById('sO').style.display = document.getElementById('sS').style.display = 'none';
      document.getElementById('kd').textContent = pptx ? 'Bu sunumun slayt sayısı kayıtlı değil (öğretmen sunumu yeniden yüklerse sayılır); izledikten sonra "Tamamladım"a bas.' : 'PDF\'in sayfa sayısı okunamadı; izledikten sonra "Tamamladım"a bas.';
      // sayı yok: 30 sn izlendikten sonra elle tamamlanabilir
      var tb = document.getElementById('sT'), kal = 30, ts = setInterval(function () { if (document.hidden) return; kal--; if (kal > 0) { document.getElementById('sTD').textContent = kal + ' sn sonra açılır'; return; } clearInterval(ts); tb.disabled = false; document.getElementById('sTD').textContent = ''; }, 1000);
      tb.onclick = function () { K.kayit = { tamam: true }; K.yaz({ yuzde: 100, tamam: true, konum: 1, gorulen: [1] }, true); cubuk({ yuzde: 100, tamam: true }, 'Tamamlandı:'); tb.disabled = true; tb.textContent = '✓ Tamamlandı'; };
      if (K.kayit && K.kayit.tamam) { clearInterval(ts); tb.textContent = '✓ Tamamlandı'; }
      temizle = function () { clearInterval(ts); };
      return;
    }
    var iz = IL.slayt(N, K.kayit), n = Math.min(N, Math.max(1, (K.kayit && K.kayit.konum) || 1)), ad = pptx ? 'Slayt' : 'Sayfa', sure = null;
    function goster() {
      sN.textContent = ad + ' ' + n + ' / ' + N; document.getElementById('sO').disabled = n <= 1; document.getElementById('sS').disabled = n >= N;
      var d = iz.durum(); cubuk(d, 'Görülen ' + d.gorulen.length + '/' + N + ':');
      if (!pptx) { var fr = document.getElementById('gF'); if (fr) fr.src = url + '#page=' + n + '&toolbar=1'; }
    }
    function kaydet() { var d = iz.durum(); if (d.tamam && !(K.kayit && K.kayit.tamam)) { K.kayit = { tamam: true }; K.yaz(d, true); } else K.yaz(d); }
    // FAZ 7: aktif izleme süresi (sekme görünürken); N × 3 sn dolunca ya da son slaytta 3 sn kalınca tamamlanabilir
    var aktif = 0, sonAn = Date.now(), gerekli = N * 3000, sT = document.getElementById('sT'), sTD = document.getElementById('sTD'), girisAn = Date.now();
    function bitir(otomatik) {
      if (iz.durum().tamam && K.kayit && K.kayit.tamam) return;
      var d = iz.tamamla(Date.now()); K.kayit = { tamam: true }; K.yaz(d, true); cubuk(d, 'Görülen ' + N + '/' + N + ':');
      sT.disabled = true; sT.textContent = '✓ Tamamlandı'; sTD.textContent = otomatik ? 'Son ' + (pptx ? 'slayta' : 'sayfaya') + ' ulaştın.' : '';
    }
    function dugme() {
      if (iz.durum().tamam) { sT.disabled = true; sT.textContent = '✓ Tamamlandı'; sTD.textContent = ''; return; }
      var hazir = aktif >= gerekli || (n === N && iz.durum().gorulen.indexOf(N) >= 0);
      sT.disabled = !hazir; sTD.textContent = hazir ? '' : Math.ceil((gerekli - aktif) / 1000) + ' sn izleme kaldı (ya da son ' + (pptx ? 'slayta' : 'sayfaya') + ' gel)';
    }
    function git(yeni) { iz.ac(yeni, Date.now()); n = yeni; goster(); kaydet(); dugme(); }
    iz.ac(n, Date.now()); goster(); dugme();
    // sayfada beklerken de (örneğin son slayt) 3 sn dolunca sayılsın; son slaytta 3 sn → %100 (yeterli süre izlendiyse)
    sure = setInterval(function () {
      var s = Date.now(); if (!document.hidden) aktif += Math.min(2000, s - sonAn); sonAn = s;
      var once = iz.durum().gorulen.length, d = iz.yokla(s);
      if (d.gorulen.length !== once) { cubuk(d, 'Görülen ' + d.gorulen.length + '/' + N + ':'); kaydet(); }
      if (!d.tamam && n === N && d.gorulen.indexOf(N) >= 0 && aktif >= Math.min(gerekli, N * 1500)) bitir(true);
      dugme();
    }, 1000);
    sT.onclick = function () { bitir(false); };
    document.getElementById('sO').onclick = function () { if (n > 1) git(n - 1); };
    document.getElementById('sS').onclick = function () { if (n < N) git(n + 1); };
    function tus(e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if ((e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') && n < N) { e.preventDefault(); git(n + 1); }
      if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && n > 1) { e.preventDefault(); git(n - 1); }
    }
    // Office görüntüleyicinin kendi okları sayfaya olay göndermez: iframe'e tıklanınca pencere odağı kaybeder (blur) → bir slayt ilerlenmiş sayılır
    // (açık slayt 3 sn görülmüşse). Bir sonraki tıklama da yakalansın diye odak kısa süre sonra sayfaya geri alınır.
    var fr = document.getElementById('gF'), odakZ = null;
    function blur() { setTimeout(blur2, 0); }
    function blur2() {
      if (!fr || document.activeElement !== fr) return;
      if (pptx && n < N && Date.now() - girisAn > 1500 && iz.yokla(Date.now()).gorulen.indexOf(n) >= 0) git(n + 1);
      clearTimeout(odakZ); odakZ = setTimeout(function () { if (document.activeElement === fr) { try { fr.blur(); window.focus(); } catch (e) {} } }, 1200);
    }
    function ph() { iz.kapat(Date.now()); K.yaz(iz.durum()); }
    document.addEventListener('keydown', tus); window.addEventListener('pagehide', ph); window.addEventListener('blur', blur);
    temizle = function () { clearInterval(sure); clearTimeout(odakZ); document.removeEventListener('keydown', tus); window.removeEventListener('pagehide', ph); window.removeEventListener('blur', blur); iz.kapat(Date.now()); K.yaz(iz.durum()); };
  }

  /* ---------- quiz ---------- */
  async function quiz(i, id) {
    var l = D[i].icerikler.filter(function (k) { return k.id === id && k.type === 'quiz'; })[0], d = S.dersler[i];
    if (!l) { app.innerHTML = ust('Quiz', '#/ogrenci/' + i + '/icerik') + '<p class="bad">Quiz bulunamadı ya da öğretmenin kilitledi.</p>'; cikisBagla(); return; }
    if (!erisimVar(i, l)) { location.replace(bolumAdresi(i, l)); return; }
    var geri = bolumAdresi(i, l), Q = l.quiz_data || [];
    if (!Q.length) { app.innerHTML = ust(esc(l.title), geri) + '<p class="bad">Bu quizde soru yok. Öğretmenine haber ver.</p>'; cikisBagla(); return; }
    var onceki; try { onceki = await V.quizSonucu(d.ogrenci.id, l.id); } catch (e) { app.innerHTML = ust(esc(l.title), geri) + '<p class="bad">' + esc(e.message) + '</p>'; cikisBagla(); return; }
    if (onceki) return sonuc(i, l, onceki.answers || {}, geri, true);
    var cev = {}, k = 0, bas = Date.now(), pdf = OG.pdfQuiz(l), kirp = pdf && OG.kirpmaVar(Q), url = guvenliUrl(l.file_url);
    if (Q.some(function (q) { return q.kaynak === 'kirp2'; })) kirp = true; // FAZ 5 kırpılmış sorular: tek tek gösterilir
    if (pdf && !kirp) { // optik form: PDF üstte, cevaplar altta
      app.innerHTML = ust(esc(l.title), geri) + (url ? '<div class="gor"><iframe src="' + esc(url) + '#toolbar=1"></iframe></div>' : '') +
        '<div class="panel"><h2 style="margin-top:0">Cevap kâğıdı</h2><div class="optik">' + Q.map(function (q, qi) {
          return '<div class="op-s"><b>' + (q.number || qi + 1) + '.</b>' + OG.siklar(q).map(function (o) { return '<button class="sk" data-q="' + qi + '" data-k="' + esc(o.key) + '">' + esc(o.key) + '</button>'; }).join('') + '</div>';
        }).join('') + '</div><div class="btns"><button class="btn g" id="qB">Quizi bitir</button></div><div id="qD"></div></div>';
      cikisBagla();
      app.querySelector('.optik').onclick = function (e) {
        var b = e.target.closest('.sk'); if (!b) return; var qi = +b.getAttribute('data-q'), key = b.getAttribute('data-k');
        cev[qi] = cev[qi] === key ? '' : key;
        app.querySelectorAll('.sk[data-q="' + qi + '"]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-k') === cev[qi]); });
      };
      document.getElementById('qB').onclick = function () { bitir(this); };
      return;
    }
    function ciz() {
      var q = Q[k];
      app.innerHTML = ust(esc(l.title) + ' <small class="mut">(' + (k + 1) + ' / ' + Q.length + ')</small>', geri) +
        '<span class="cubuk genis"><i style="width:' + Math.round(k / Q.length * 100) + '%"></i></span><div class="panel quiz-s">' +
        (q.kaynak === 'kirp2' ? '<p class="soru metin"><b>' + (k + 1) + '.</b> ' + esc(q.question) + '</p>' + (guvenliUrl(q.image) || /^blob:/.test(q.image || '') ? '<img class="q-gorsel" src="' + esc(q.image) + '" alt="Soru ' + (k + 1) + ' şekli">' : '')
          : kirp ? '<div class="kirp"><div id="kD" class="mut">Soru hazırlanıyor...</div><img id="kI" alt="Soru ' + (k + 1) + '" style="display:none"></div>' : '<p class="soru"><b>' + (k + 1) + '.</b> ' + esc(q.question) + '</p>') +
        OG.siklar(q).map(function (o) { return '<button class="sec' + (cev[k] === o.key ? ' on' : '') + '" data-k="' + esc(o.key) + '"><b>' + esc(o.key) + ')</b> ' + esc(o.text) + '</button>'; }).join('') + '</div>' +
        '<div class="harita">' + Q.map(function (_, qi) { return '<button data-g="' + qi + '" class="' + (qi === k ? 'su ' : '') + (cev[qi] ? 'dolu' : '') + '">' + (qi + 1) + '</button>'; }).join('') + '</div>' +
        '<div class="btns" style="justify-content:space-between"><button class="btn x" id="qO"' + (k ? '' : ' disabled') + '>← Önceki</button>' +
        (k === Q.length - 1 ? '<button class="btn g" id="qB">Quizi bitir</button>' : '<button class="btn o" id="qS">Sonraki →</button>') + '</div><div id="qD"></div>';
      cikisBagla();
      app.querySelectorAll('.sec').forEach(function (b) { b.onclick = function () { cev[k] = cev[k] === b.getAttribute('data-k') ? '' : b.getAttribute('data-k'); ciz(); }; });
      app.querySelectorAll('.harita button').forEach(function (b) { b.onclick = function () { k = +b.getAttribute('data-g'); ciz(); }; });
      document.getElementById('qO').onclick = function () { if (k) { k--; ciz(); } };
      var s = document.getElementById('qS'); if (s) s.onclick = function () { k++; ciz(); };
      var bt = document.getElementById('qB'); if (bt) bt.onclick = function () { bitir(bt); };
      if (kirp && q.kaynak !== 'kirp2') kirpCiz(url, q);
    }
    async function bitir(btn) {
      var bos = Q.filter(function (_, qi) { return !cev[qi]; }).length;
      if (!confirm((bos ? bos + ' soru boş. ' : '') + 'Quizi bitirmek istiyor musun? Bitirdikten sonra değiştiremezsin.')) return;
      btn.disabled = true; btn.textContent = 'Kaydediliyor...';
      var p = OG.quizPuanla(Q, cev), simdi = new Date().toISOString();
      try {
        await V.quizKaydet({ student_id: d.ogrenci.id, content_id: l.id, grade: l.grade, branch: d.sube, school_no: d.ogrenci.no, answers: cev, correct_count: p.dogru, total_questions: p.toplam,
          score: p.puan, time_spent_seconds: Math.round((Date.now() - bas) / 1000), is_finished: true, started_at: new Date(bas).toISOString(), finished_at: simdi });
        (D[i].quizBitti = D[i].quizBitti || {})[l.id] = 1;
        await kaydedici(i, l).yaz({ yuzde: 100, tamam: true, konum: 0 }, true);
      } catch (e) { btn.disabled = false; btn.textContent = 'Quizi bitir'; var q = document.getElementById('qD'); q.className = 'bad'; q.textContent = 'Kaydedilemedi, tekrar dene: ' + e.message; return; }
      sonuc(i, l, cev, geri, false);
    }
    ciz();
  }
  var pdfOnbellek = {};
  async function kirpCiz(url, q) {
    try {
      var lib = await F.pdfMetin.yukle(); pdfOnbellek[url] = pdfOnbellek[url] || lib.getDocument({ url: url }).promise;
      var doc = await pdfOnbellek[url], sayfa = await doc.getPage(q.page || 1), vp = sayfa.getViewport({ scale: 1.8 }), c = document.createElement('canvas');
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height); await sayfa.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      var b = q.cropBox || {}, sx = Math.floor(c.width * (b.xRatio || 0)), sy = Math.floor(c.height * (b.yRatio || 0)), sw = Math.min(c.width - sx, Math.floor(c.width * (b.wRatio || 1))), sh = Math.min(c.height - sy, Math.floor(c.height * (b.hRatio || 1)));
      if (sw <= 10 || sh <= 10) { sx = 0; sy = 0; sw = c.width; sh = c.height; }
      var k = document.createElement('canvas'); k.width = sw; k.height = sh; var x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, sw, sh); x.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      var img = document.getElementById('kI'); if (!img) return; img.src = k.toDataURL('image/png'); img.style.display = 'block'; document.getElementById('kD').style.display = 'none';
    } catch (e) { var d = document.getElementById('kD'); if (d) d.textContent = 'Soru görseli açılamadı: ' + e.message; }
  }
  function sonuc(i, l, cev, geri, eski) {
    var p = OG.quizPuanla(l.quiz_data || [], cev), Q = l.quiz_data || [];
    app.innerHTML = ust('Quiz sonucun', geri) + '<div class="panel" style="text-align:center"><div style="font-size:34px;font-weight:700">%' + p.puan + '</div><div class="mut">Doğru: ' + p.dogru + ' / ' + p.toplam +
      (eski ? ' · Bu quizi daha önce çözdün.' : '') + '</div></div><div class="panel">' + Q.map(function (q, qi) {
        var x = p.detay[qi], r = x.durum === 'dogru' ? 'ok' : x.durum === 'puansiz' ? 'mut' : 'bad';
        return '<div class="q-son ' + x.durum + '"><b>' + (q.number || qi + 1) + '.</b> ' + esc(String(q.question || '').slice(0, 90)) +
          '<span class="' + r + '">' + (x.durum === 'dogru' ? '✓ ' + esc(x.cevap) : x.durum === 'puansiz' ? 'Puanlanmadı' : (x.cevap ? '✗ ' + esc(x.cevap) : 'Boş') + ' · Doğru: ' + esc(x.dogruCevap)) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="panel cevap-anahtari"><h3 style="margin-top:0">Cevap anahtarı</h3><div class="ca-liste">' + Q.map(function (q, qi) {
        var x = p.detay[qi]; return '<span class="ca ' + x.durum + '"><b>' + (q.number || qi + 1) + '</b> ' + (x.dogruCevap ? esc(x.dogruCevap) : '–') + '</span>';
      }).join('') + '</div></div>' +
      '<div class="panel siralama" id="qSira"><h3 style="margin-top:0">Sıralaman</h3><p class="mut">Yükleniyor...</p></div>' +
      '<div class="btns"><a class="btn o" href="' + geri + '">Bölüme dön</a></div>';
    cikisBagla();
    var d = S.dersler[i], zam = null;
    async function sira() {
      var el = document.getElementById('qSira'); if (!el) { clearInterval(zam); return; }
      try {
        var R = OG.quizSiralama(await V.quizHerkes(l.id), d.ogrenci.id, d.sube); el = document.getElementById('qSira'); if (!el) return;
        el.innerHTML = '<h3 style="margin-top:0">Sıralaman</h3>' + (!R ? '<p class="mut">Sonucun henüz sıralamaya girmedi.</p>' :
          '<div class="sira-kutu">' + (R.sube ? '<div><span class="sira-no">' + R.sube.sira + '.</span><span class="mut">' + esc(OG.subeKisa(d.sube)) + ' şubesinde ' + R.sube.n + ' öğrenci içinde</span></div>' : '') +
          '<div><span class="sira-no">' + R.genel.sira + '.</span><span class="mut">Quizi çözen ' + R.genel.n + ' öğrenci içinde</span></div></div>' +
          '<p class="mut" style="font-size:13px">Ortalama: %' + R.ort + ' · Senin puanın: %' + R.ben + '. Quizi çözen sayısı arttıkça sıralaman güncellenir.</p>');
      } catch (e) { el.innerHTML = '<h3 style="margin-top:0">Sıralaman</h3><p class="bad">Sıralama okunamadı: ' + esc(e.message) + '</p>'; }
    }
    sira(); zam = setInterval(sira, 30000);
    temizle = function () { clearInterval(zam); };
  }

  /* ---------- sonuçlar ---------- */
  function baslikHarf(s) { return String(s || '').toLocaleLowerCase('tr-TR').replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toLocaleUpperCase('tr-TR'); }); }
  // dosyaEk: PDF olarak kaydederken önerilen ad, ör. 5A_Irem_Dinc_Fen_Bilimleri_Karnesi (js/yazdir.js data-dosya'yı document.title yapar)
  function baslik(i, ad, dosyaEk) {
    // FAZ 15: okunur ad "5-A - İrem Dinç - Fen Bilimleri - Karnesi"
    var d = S.dersler[i], x = D[i], dosya = F.okunurAd ? F.okunurAd(d.sinif + '-' + OG.subeKisa(d.sube), baslikHarf(d.ogrenci.ad), dersAdi(i), dosyaEk) : F.dosyaAdi ? F.dosyaAdi(d.sinif + OG.subeKisa(d.sube), baslikHarf(d.ogrenci.ad), dersAdi(i), dosyaEk) : '';
    return '<div class="bas" data-dosya="' + esc(dosya) + '"><b>' + esc(((x.yil ? x.yil + ' EĞİTİM-ÖĞRETİM YILI ' : '') + (x.okul || S.okulAd || '')).trim()) + '</b><br>' + esc(String(dersAdi(i)).toLocaleUpperCase('tr-TR')) + ' DERSİ<br><b>' + ad + '</b><br>' +
      esc(d.ogrenci.ad) + ' · No ' + esc(d.ogrenci.no) + ' · ' + esc(d.sinif) + '. Sınıf / ' + esc(OG.subeKisa(d.sube)) + '</div>';
  }
  function grafik(etiket, deger, ad) {
    if (deger.length < 2) return '';
    var w = 560, h = 200, p = 34, dx = (w - p * 2) / (deger.length - 1), y = function (v) { return h - p - v / 100 * (h - p * 2); };
    return '<div class="panel"><div class="mut" style="text-align:center">' + ad + '</div><svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;display:block">' +
      [0, 50, 100].map(function (v) { return '<line x1="' + p + '" x2="' + (w - p) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e2e8f0"/><text x="4" y="' + (y(v) + 4) + '" font-size="10" fill="#64748b">' + v + '</text>'; }).join('') +
      '<polyline fill="none" stroke="#ea580c" stroke-width="2.5" points="' + deger.map(function (v, k) { return (p + k * dx) + ',' + y(v); }).join(' ') + '"/>' +
      deger.map(function (v, k) { return '<circle cx="' + (p + k * dx) + '" cy="' + y(v) + '" r="4" fill="#ea580c"/><text x="' + (p + k * dx) + '" y="' + (y(v) - 9) + '" font-size="11" text-anchor="middle">' + v + '</text><text x="' + (p + k * dx) + '" y="' + (h - 8) + '" font-size="9" text-anchor="middle" fill="#64748b">' + esc(String(etiket[k]).slice(0, 12)) + '</text>'; }).join('') +
      '</svg></div>';
  }
  function rozetKutu(i, o) { var r = OG.rozet(o, F.dersBul ? F.dersBul(S.dersler[i].ders) : ''); return '<div class="rozet"><span>' + r.simge + '</span><div><b>Ortalama: ' + (o == null ? '-' : o) + '</b><br><span class="mut">' + esc(r.ad) + '</span></div></div>'; }
  function quizlerim(i) {
    var r = OG.quizSonuclari(S.dersler[i].ogrenci, D[i].uniteler), n = r.satirlar.filter(function (s) { return typeof s.not === 'number'; });
    app.innerHTML = ust('Quiz sonuçlarım', '#/ogrenci/' + i) + '<div class="yazdir dikey">' + baslik(i, 'QUİZ KARNESİ', 'Quiz_Karnesi') + rozetKutu(i, r.ortalama) +
      grafik(n.map(function (s) { return s.bolum; }), n.map(function (s) { return s.not; }), 'Quiz gelişim grafiği') +
      '<table class="t2"><thead><tr><th style="text-align:left">Ünite / Bölüm</th><th>Not</th></tr></thead><tbody>' +
      (r.satirlar.map(function (s) { return '<tr><td style="text-align:left"><b>' + esc(s.unite) + '</b><br><small class="mut">' + esc(s.bolum) + '</small></td><td>' + rz(s.not) + '</td></tr>'; }).join('') || '<tr><td colspan="2" class="mut">Henüz quiz notu yok.</td></tr>') +
      '</tbody></table><h3>Çevrim içi quizlerim</h3><div id="qCev" class="mut">Yükleniyor...</div></div><div class="btns no-print"><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div>';
    cikisBagla();
    cevrimIciQuizler(i);
  }
  // öğretmenin eklediği her quiz: çözüldüyse puanı, değilse "Çöz" (kilitliyse sebebi)
  async function cevrimIciQuizler(i) {
    var el = document.getElementById('qCev'), Q = D[i].icerikler.filter(function (l) { return l.type === 'quiz'; }), son = {};
    try { (await V.quizSonuclarim(S.dersler[i].ogrenci.id)).forEach(function (r) { var k = r.content_id; if (r.is_finished !== false && (!son[k] || String(r.finished_at || '') > String(son[k].finished_at || ''))) son[k] = r; }); } catch (e) {}
    if (!el) return;
    if (!Q.length) { el.textContent = 'Öğretmenin bu derste henüz quiz eklemedi.'; return; }
    el.className = ''; el.innerHTML = '<table class="t2"><thead><tr><th style="text-align:left">Ünite / Bölüm</th><th style="text-align:left">Quiz</th><th>Puan</th></tr></thead><tbody>' + Q.map(function (l) {
      var r = son[l.id], acik = erisimVar(i, l), p = r ? (r.score != null ? r.score : OG.quizPuanla(l.quiz_data, r.answers || {}).puan) : null;
      return '<tr><td style="text-align:left"><b>' + esc(l.unit) + '</b><br><small class="mut">' + esc(l.section) + '</small></td><td style="text-align:left">' + esc(l.title) + '</td><td>' +
        (r ? rz(p) : acik ? '<a class="btn o no-print" href="#/ogrenci/' + i + '/quiz/' + l.id + '">Çöz</a>' : '<span class="mut">🔒 Önce bölümdeki içerikler</span>') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function etkinliklerim(i) {
    var ogr = S.dersler[i].ogrenci, r = OG.etkinlikSonuclari(ogr, D[i].uniteler, D[i].etkinlikler);
    app.innerHTML = ust('Etkinlik sonuçlarım', '#/ogrenci/' + i) + '<div class="yazdir dikey">' + baslik(i, 'ETKİNLİK KARNESİ', 'Etkinlik_Karnesi') + rozetKutu(i, r.ortalama) +
      grafik(r.satirlar.map(function (s) { return s.etkinlik; }), r.satirlar.map(function (s) { return s.ort; }), 'Etkinlik gelişim grafiği') +
      '<table class="t2"><thead><tr><th style="text-align:left">Ünite / Bölüm / Etkinlik</th><th>Ort.</th><th class="no-print"></th></tr></thead><tbody>' +
      (r.satirlar.map(function (s, k) {
        var det = s.olcekler.map(function (a) {
          var x = (ogr.scale || {})[a.name] || {}, K = F.ogretmen.kriterler(a);
          return '<div class="olc"><b>' + esc(a.name.split(' - ').pop()) + '</b> ' + rz(x.totalScore, true) + '<table class="t2"><tr>' + K.map(function (c) { return '<th class="kr">' + esc(c) + '</th>'; }).join('') + '</tr><tr>' +
            K.map(function (c, j) { return '<td>' + (x.totalScore === 'G' ? 'G' : x[j] != null ? esc(x[j]) : '-') + '</td>'; }).join('') + '</tr></table><small class="mut">' + esc(F.ogretmen.KODLAMA[a.scale_type] || '') + '</small></div>';
        }).join('');
        return '<tr><td style="text-align:left"><b>' + esc(s.unite) + '</b><br><small class="mut">' + esc(s.bolum) + '</small><br><span style="color:#c2410c">' + esc(s.etkinlik) + '</span><div class="det" id="det' + k + '" hidden>' + det + '</div></td><td>' + rz(s.ort, true) +
          '</td><td class="no-print"><button class="btn x" data-det="' + k + '">Ölçek</button></td></tr>';
      }).join('') || '<tr><td colspan="3" class="mut">Henüz etkinlik puanı yok.</td></tr>') + '</tbody></table></div><div class="btns no-print"><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div>';
    app.querySelectorAll('[data-det]').forEach(function (b) { b.onclick = function () { var x = document.getElementById('det' + b.getAttribute('data-det')); x.hidden = !x.hidden; }; });
    cikisBagla();
  }
  function puanlarim(i) {
    var o = S.dersler[i].ogrenci;
    // 4a: Artı ve Eksi yan yana, Net altta aynı genişlikte ve ortada
    app.innerHTML = ust('Puanlarım', '#/ogrenci/' + i) + '<div class="puan-kartlar"><div class="tile dersici sayi" style="text-align:center;font-size:30px">' + o.plus + '<small class="etiket">Artı</small></div>' +
      '<div class="tile konusma sayi" style="text-align:center;font-size:30px">' + o.minus + '<small class="etiket">Eksi</small></div><div class="tile ic sayi puan-net" style="text-align:center;font-size:30px">' + (o.plus - o.minus) + '<small class="etiket">Net</small></div></div>';
    cikisBagla();
  }
  function karne(i) {
    var o = S.dersler[i].ogrenci, q = OG.quizSonuclari(o, D[i].uniteler), e = OG.etkinlikSonuclari(o, D[i].uniteler, D[i].etkinlikler);
    app.innerHTML = ust('Karnem', '#/ogrenci/' + i) + '<div class="yazdir dikey">' + baslik(i, 'ÖĞRENCİ KARNESİ', 'Karnesi') + '<p>Artı / eksi: <b>' + o.plus + ' / ' + o.minus + '</b></p>' +
      '<h3>Quiz ortalaması: ' + (q.ortalama == null ? '-' : q.ortalama) + '</h3><table class="t2"><thead><tr><th style="text-align:left">Ünite</th><th style="text-align:left">Bölüm</th><th>Not</th></tr></thead><tbody>' +
      (q.satirlar.map(function (s) { return '<tr><td style="text-align:left">' + esc(s.unite) + '</td><td style="text-align:left">' + esc(s.bolum) + '</td><td>' + (s.not == null ? '-' : esc(s.not)) + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="mut">Veri yok</td></tr>') + '</tbody></table>' +
      '<h3>Etkinlik ortalaması: ' + (e.ortalama == null ? '-' : '%' + e.ortalama) + '</h3><table class="t2"><thead><tr><th style="text-align:left">Ünite</th><th style="text-align:left">Bölüm</th><th style="text-align:left">Etkinlik</th><th>Ort.</th></tr></thead><tbody>' +
      (e.satirlar.map(function (s) { return '<tr><td style="text-align:left">' + esc(s.unite) + '</td><td style="text-align:left">' + esc(s.bolum) + '</td><td style="text-align:left">' + esc(s.etkinlik) + '</td><td>%' + s.ort + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="mut">Veri yok</td></tr>') + '</tbody></table></div>' +
      '<div class="btns no-print"><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div>';
    cikisBagla();
  }

  F.ogrenciUI = { render: render, _sifirla: function () { S = null; D = {}; V = null; sessionStorage.removeItem(KEY); } };
})(typeof window !== 'undefined' ? window : globalThis);
