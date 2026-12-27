(function () {
  'use strict';
  var F = window.FEN, P = F.PROFILLER, KEY = (window.FEN_TEST ? 'test_' : '') + 'fen_olcek_v1';
  var app = document.getElementById('app');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- durum ---------- */
  var S = load();
  function fresh() {
    return { bilgi: { okul: '', yil: '', ders: '', sinif: '', ogretmen: '', mudur: '' }, profil: 'fen', dersId: '', sinifSec: '', ogrenciler: [], olcut: JSON.parse(JSON.stringify(window.FEN_DEFAULT_OLCUT)) };
  }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.bilgi) { var f = fresh(); d.olcut = Object.assign(f.olcut, d.olcut || {}); return Object.assign(f, d); } } catch (e) {}
    return fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Tarayıcı kaydedemedi (depolama dolu olabilir). Eski listeleri temizlemeyi dene.'); } }
  var prof = function () { return P[S.profil] || P.fen; };

  /* ---------- yönlendirme ---------- */
  // Ana sayfa = evrak kartları; ders seçimi, e-okul, ölçek ve ölçütler "Ölçekler" sekmesinde (alt sekmeler)
  var routes = { ana: anaSayfa, notlar: ana, ogrenci: ogrenciSayfa, panel: panelSayfa, eokul: eokul, olcek: olcekler, olcut: olcutler, evrak: evrak, gunluk: gunlukSayfa, yonetici: yoneticiSayfa, bilgilerim: bilgilerimSayfa };
  var MENU = { ana: 'ana', evrak: 'ana', notlar: 'notlar', eokul: 'notlar', olcek: 'notlar', olcut: 'notlar' };
  var ALT = [['notlar', 'Ders ve bilgiler'], ['eokul', 'E-Okul notları'], ['olcek', 'Ölçekler'], ['olcut', 'Ölçütler']];
  function altSekme(name) {
    return '<div class="alt-sekme no-print">' + ALT.map(function (x) { return '<a href="#/' + x[0] + '"' + (x[0] === name ? ' class="on"' : '') + '>' + x[1] + '</a>'; }).join('') + '</div>';
  }
  // Ana sayfa: üstte 5 ana kart, altta sınıf seviyeleri (o sınıfın ders içerikleri + şubeleri). Yöneticiye en üstte yönetim kartları.
  function anaSayfa() {
    var yon = GERCEK && GERCEK.admin && !(BEN && BEN.gibi) && F.yoneticiUI;
    var subeSay = function (g) { return ((BEN && BEN.subeler) || []).filter(function (s) { return String(s).trim().indexOf(g + '/') === 0; }).length; };
    app.innerHTML = '<h1>' + (BEN ? esc(BEN.ogretmen) : 'Ana Sayfa') + '</h1>' +
      (yon ? '<h2 style="margin-top:0">Yönetici</h2><div class="tiles" style="margin-bottom:18px">' + F.yoneticiUI.kartlar() + '</div>' : '') +
      // FAZ 6: yöneticide Evrak ara kartı yok, evrak kartları doğrudan ana sayfada; Sınıflar kartları da yok
      (yon && F.evrakUI && F.evrakUI.kartlarHtml ? '<h2>Evrak</h2><div class="tiles ana-kart" style="margin-bottom:18px">' + F.evrakUI.kartlarHtml() + '</div><h2>Diğer</h2>' : '') +
      '<div class="tiles ana-kart">' +
      // FAZ 12: öğretmende yalnız 4 kart (Evrak, İdari İşlemler, Öğretmen Dosyası, Bilgilerim); Günlük Plan ve Ders İçi Katılım Evrak sayfasında
      // FAZ 19: sıra Bilgilerim, Evrak, İdari İşlemler, Öğretmen Dosyası
      (BEN && !yon ? '<a class="tile bilgi" href="#/bilgilerim">Bilgilerim<small>Ad soyad, okul, müdür, branş' + (F.programTur && F.programTur.ingilizceMi(BEN.ders) ? ', İngilizce programı' : '') + ', şifre</small></a>' : '') +
      (yon ? '' : '<a class="tile ic" href="#/evrak">Evrak<small>Yıllık Plan, Günlük Plan, Ders İçi Katılım ve Proje Ölçekleri, Rehberlik, ŞÖK, Zümre, Kulüp, BEP, DYK</small></a>') +
      (yon ? '<a class="tile dinleme" href="#/gunluk">Günlük Plan<small>Haftayı seç, Word olarak indir</small></a>' : '') +
      // FAZ 10: yönetici ana sayfasında İdari İşlemler ve Bilgilerim kartı yok (rotalar duruyor); öğretmende ve "öğretmen gibi" girişte var
      (yon ? '' : '<a class="tile proje" href="#/evrak/idari">İdari İşlemler<small>Dönemlere göre hazırladığın belgeler ve EBA sınav raporları</small></a>') +
      '<a class="tile dersici" href="#/evrak/dosya">Öğretmen Dosyası<small>Dosya yükle, idari evrak, sınıf rehberlik, kulüp, mevzuat</small></a>' +
      (BEN && !yon ? '<a class="tile kazanim" href="#/panel/kazanim">Kazanım</a>' : '') +
      (yon ? '<a class="tile konusma" href="#/notlar">Ders İçi Katılım ve Proje Ölçekleri<small>E-okul notlarını yapıştır, ölçekleri indir</small></a>' : '') +
      '</div>' +
      (yon ? '' : '<h2>Sınıflar</h2><div class="tiles">' + ['5', '6', '7', '8'].map(function (g) {
        var n = subeSay(g);
        return '<a class="tile sinif-kart" href="#/panel/sinif/' + g + '">' + g + '. Sınıf<small class="etiket">' + (n ? n + ' şube' : 'Şube ekle') + '</small></a>';
      }).join('') + '</div>');
  }
  function yoneticiSayfa(a) {
    if (!BEN || !GERCEK || !GERCEK.admin || BEN.gibi) { location.hash = '#/ana'; return; }
    F.yoneticiUI.render(app, { S: S, BEN: BEN, esc: esc, gibiGir: gibiGir }, a);
  }
  // Öğrenci paneli öğretmen girişinden bağımsızdır; menü gizlenir
  function ogrenciSayfa(a) { document.getElementById('nav').style.display = 'none'; document.getElementById('kim').textContent = ''; F.ogrenciUI.render(app, a); }
  function panelSayfa(a) { F.panelUI.render(app, { S: S, BEN: BEN }, a); }
  // FAZ 7: Bilgilerim; kayıttan sonra öğretmen bilgisi yeniden okunur ("öğretmen gibi" girişte o öğretmeninki)
  function bilgilerimSayfa() {
    F.bilgilerimUI.render(app, { BEN: BEN, benAl: function () { return BEN; }, yenile: async function () {
      var y = BEN.gibi ? await F.supa.ogretmen(BEN.id) : await F.supa.ben(); if (!y) return;
      if (BEN.gibi) y.gibi = true; else GERCEK = y; BEN = y;
      document.getElementById('kim').innerHTML = '<span class="kim-ad" title="' + esc(GERCEK.ogretmen) + '">' + esc(GERCEK.ogretmen) + '</span><a href="#" id="cik" class="cik">Çıkış</a>'; cikisBagla();
      F.panelUI._sifirla(); gibiSerit(); S.dersId = ''; bilgiUygula();
    } });
  }
  function render() {
    document.body.classList.remove('giris-ekran');
    var h = (location.hash || '#/ana').replace(/^#\//, '').split('/');
    var name = routes[h[0]] ? h[0] : 'ana';
    if (name !== 'ogrenci' && F.supa.var && !BEN && !S.misafir) return baslat(); // öğrenci ekranından öğretmen sayfasına: oturum yoksa giriş ekranı
    if (name !== 'ogrenci') document.getElementById('nav').style.display = '';
    var don = document.getElementById('anaDon'); if (don) don.style.display = name === 'ana' ? 'none' : ''; // menü yok: alt sayfalarda yalnız "Ana Sayfa" dönüşü
    document.querySelectorAll('#nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-r') === (MENU[name] || name)); });
    routes[name](h.slice(1));
    if (MENU[name] === 'notlar') app.insertAdjacentHTML('afterbegin', altSekme(name));
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);

  /* ---------- Giriş ve sistemden gelen bilgiler ---------- */
  var BEN = null; // Supabase'den gelen öğretmen bilgisi
  function girisEkrani(mesaj) {
    document.getElementById('nav').style.display = 'none'; document.getElementById('kim').textContent = '';
    document.body.classList.add('giris-ekran'); // FAZ 17: canlı degrade zemin + cam kart
    app.innerHTML = '<div class="panel giris-kart">' + F.girisSekme('ogretmen') + '<h1 class="giris-bas">FENOMENAL</h1>' +
      '<form id="gf"><label>E-posta<input id="ge" type="email" autocomplete="username" required></label><label style="margin-top:10px">Parola<input id="gp" type="password" autocomplete="current-password" required></label>' +
      '<p class="bad" id="gh">' + esc(mesaj || '') + '</p><button class="btn o" style="width:100%">Giriş yap</button></form>' +
      '<p style="text-align:center;margin-top:12px">Hesabın yok mu? <a href="#" id="kaydol"><b>Öğretmen olarak kaydol</b></a></p>' +
      '<p class="giris-alt" style="text-align:center;margin-top:8px;font-size:13px"><a href="gizlilik.html">Gizlilik</a> · <a href="destek.html">Destek</a></p>' +
      '</div>';
    document.getElementById('gf').onsubmit = async function (e) {
      e.preventDefault(); var h = document.getElementById('gh'), b = e.target.querySelector('button'); h.textContent = ''; b.disabled = true; b.textContent = 'Giriş yapılıyor...';
      // e-posta/şifreyle her yeni girişte "öğretmen gibi gir" durumu sıfırlanır: yönetici kendi panelinde açılır
      // (eskiden sekmede kalan fen_gibi_v1 yüzünden yönetici, en son girdiği öğretmenin panelinde açılıyordu)
      try { await F.supa.giris(document.getElementById('ge').value.trim(), document.getElementById('gp').value); sessionStorage.removeItem(GIBI); if (location.hash !== '#/ana') history.replaceState(null, '', '#/ana'); await baslat(); }
      catch (x) { h.textContent = x.message; b.disabled = false; b.textContent = 'Giriş yap'; }
    };
    document.getElementById('kaydol').onclick = function (e) { e.preventDefault(); kayitEkrani(); };
  }
  // Eski sitedeki "Kaydol" (veritabanındaki register_teacher işlevi): hesap + öğretmen kaydı; okul adı varsa o okula bağlanır
  // FAZ 16: yalnız 6 ana branş; İnkılap ayrı branş değil (Sosyal Bilgiler öğretmeninin 8. sınıf dersi)
  var BRANSLAR = ['Fen Bilimleri', 'Türkçe', 'Matematik', 'Sosyal Bilgiler', 'Yabancı Dil (İngilizce)', 'Din Kültürü ve Ahlak Bilgisi'];
  function kayitEkrani() {
    var buyuk = function (s) { return String(s || '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR'); };
    app.innerHTML = '<div class="panel" style="max-width:440px;margin:6vh auto"><h1 style="text-align:center">Öğretmen kaydı</h1>' +
      '<p class="mut" style="text-align:center">Okul adını tam yaz; okul sistemde varsa ona bağlanırsın, yoksa yeni okul açılır.</p>' +
      '<form id="kf"><label>Ad soyad<input id="kAd" required></label><label>E-posta<input id="kEp" type="email" autocomplete="username" required></label>' +
      '<label>Parola (en az 6 karakter)<input id="kPa" type="password" autocomplete="new-password" minlength="6" required></label>' +
      '<label>Branş<select id="kBr">' + BRANSLAR.map(function (b) { return '<option>' + esc(b) + '</option>'; }).join('') + '</select></label>' +
      '<label>Okul adı<input id="kOk" required placeholder="Şehit Halim Atlas Ortaokulu"></label><label>Okul müdürü<input id="kMu" required></label>' +
      '<label>Müdür yardımcıları (her satıra bir ad, isteğe bağlı)<textarea id="kMy" rows="3" style="width:100%"></textarea></label>' +
      '<p class="bad" id="kh"></p><button class="btn o" style="width:100%">Kaydol ve giriş yap</button></form>' +
      '<p style="text-align:center;margin-top:12px"><a href="#" id="kGeri">← Girişe dön</a></p></div>';
    document.getElementById('kGeri').onclick = function (e) { e.preventDefault(); girisEkrani(); };
    document.getElementById('kf').onsubmit = async function (e) {
      e.preventDefault(); var h = document.getElementById('kh'), b = e.target.querySelector('button'), v = function (id) { return document.getElementById(id).value; };
      if (v('kPa').length < 6) { h.textContent = 'Parola en az 6 karakter olsun.'; return; }
      b.disabled = true; b.textContent = 'Kaydediliyor...'; h.textContent = '';
      try {
        await F.supa.kaydol({ ad: buyuk(v('kAd')), email: v('kEp').trim(), parola: v('kPa'), brans: v('kBr'), okul: v('kOk').trim().replace(/\s+/g, ' '), mudur: buyuk(v('kMu')),
          yardimcilar: v('kMy').split(/\n/).map(buyuk).filter(Boolean).join('\n') });
        await baslat();
      } catch (x) { h.textContent = x.message; b.disabled = false; b.textContent = 'Kaydol ve giriş yap'; }
    };
  }
  function bilgiUygula() {
    if (!BEN) return;
    var b = S.bilgi; b.okul = BEN.okul || b.okul; b.yil = BEN.yil || b.yil; b.ogretmen = BEN.ogretmen || b.ogretmen; b.mudur = BEN.mudur || b.mudur;
    if (!S.sinifSec && BEN.subeler.length === 1) { S.sinifSec = BEN.subeler[0]; b.sinif = S.sinifSec; }
    otoDers(); save();
  }
  /* FAZ 5: girişli öğretmende ders seçilmez; kayıtlı branştan gelir. Sosyal Bilgiler 8. sınıfta İnkılap Tarihi, İnkılap 5-7'de Sosyal.
     Döner: ders kimliği (bulunamazsa '' → eski ders kutuları gösterilir) */
  function otoDers() {
    if (!BEN) return '';
    var id = F.dersBul(BEN.ders), g = String(S.sinifSec || S.bilgi.sinif || '').trim().charAt(0);
    if (id === 'sosyal' && g === '8') id = 'inkilap'; else if (id === 'inkilap' && /^[5-7]$/.test(g)) id = 'sosyal';
    if (!id || id === 'diger' || !F.DERSLER.some(function (d) { return d.id === id; })) return '';
    if (S.dersId !== id) dersSec(id, true);
    return id;
  }
  function dersSec(id, sessiz) {
    var d = F.DERSLER.filter(function (x) { return x.id === id; })[0]; if (!d) return;
    S.dersId = id; S.profil = d.profil; if (id !== 'diger' || !S.bilgi.ders) S.bilgi.ders = d.ad === 'DİĞER DERSLER' ? '' : d.ad;
    if (!sessiz) save();
  }
  async function baslat() {
    document.getElementById('nav').style.display = '';
    if (!app.innerHTML.trim()) app.innerHTML = '<p class="mut" style="text-align:center;margin-top:10vh">Bağlanıyor...</p>';
    // Oturum kontrolü yanıt vermezse (ağ, eski oturum yenileme kilidi) sayfa boş kalmasın: 12 sn sonra giriş ekranı
    var sure = new Promise(function (_, red) { setTimeout(function () { red(new Error('Sunucu yanıt vermedi. Sayfayı yenile; yine açılmazsa çıkış yapıp yeniden giriş yap.')); }, 12000); });
    try { BEN = await Promise.race([F.supa.ben(), sure]); } catch (e) { BEN = null; GERCEK = null; return girisEkrani(e.message); }
    if (!BEN) { GERCEK = null; return girisEkrani(); }
    GERCEK = BEN;
    // Yönetici "öğretmen gibi gir": o öğretmenin paneli, evrakı ve dosyası (yazılanlar o öğretmene gider)
    var gibi = sessionStorage.getItem(GIBI);
    if (gibi && GERCEK.admin && gibi !== GERCEK.id) {
      try { BEN = await F.supa.ogretmen(gibi); BEN.gibi = true; } catch (e) { sessionStorage.removeItem(GIBI); BEN = GERCEK; }
    } else if (gibi) sessionStorage.removeItem(GIBI);
    document.getElementById('kim').innerHTML = '<span class="kim-ad" title="' + esc(GERCEK.ogretmen) + '">' + esc(GERCEK.ogretmen) + '</span><a href="#" id="cik" class="cik">Çıkış</a>';
    cikisBagla();
    try { var adm = await F.supa.yoneticiId(); F.depo.baglan({ client: F.supa.istemci(), ben: BEN.id, sahip: adm || BEN.id, yonetici: !!BEN.admin && !BEN.gibi }); } catch (e) {}
    gibiSerit(); bilgiUygula(); acilis();
  }
  function cikisBagla() { document.getElementById('cik').onclick = async function (e) { e.preventDefault(); sessionStorage.removeItem(GIBI); await F.supa.cikis(); BEN = null; GERCEK = null; gibiSerit(); F.depo.baglan(null); F.panelUI._sifirla(); S.misafir = false; S.dersId = ''; save(); girisEkrani(); }; }
  var GERCEK = null, GIBI =(window.FEN_TEST ? 'test_' : '') + 'fen_gibi_v1';
  function gibiSerit() {
    /* eski yapışık şerit tam ekran pencerelerin (quiz kırpma vb.) üstünü örtüyordu: düğme üst çubukta, çubuk kahverengi */
    var s = document.getElementById('gibiSerit'); if (s) s.remove();
    var kim = document.getElementById('kim'), d = document.getElementById('gibiCik');
    document.body.classList.toggle('gibi-mod', !!(BEN && BEN.gibi));
    if (!(BEN && BEN.gibi)) { if (d) d.remove(); return; }
    if (!kim) return;
    var ad = kim.querySelector('.kim-ad');
    if (ad) { ad.textContent = BEN.ogretmen + ' paneli'; ad.title = BEN.ogretmen + ' (' + (BEN.ders || 'ders yok') + (BEN.okul ? ' · ' + BEN.okul : '') + ') panelindesin. Şube, öğrenci, not, içerik ve silme işlemleri bu öğretmene yazılır.'; }
    if (!d) { d = document.createElement('button'); d.id = 'gibiCik'; d.type = 'button'; d.className = 'gibi-don no-print'; d.textContent = 'Yönetime dön'; kim.insertBefore(d, kim.querySelector('#cik')); }
    d.onclick = function () { gibiGir(null); };
  }
  async function gibiGir(id) {
    if (id) sessionStorage.setItem(GIBI, id); else sessionStorage.removeItem(GIBI);
    S.dersId = ''; S.sinifSec = ''; save(); F.panelUI._sifirla(); F.depo.baglan(null);
    var hedef = id ? '#/ana' : '#/yonetici/okul'; // FAZ 7: öğretmen gibi girince eski "Öğretmen Paneli" değil Ana Sayfa
    if (location.hash !== hedef) history.replaceState(null, '', hedef);
    await baslat();
  }
  function acilis() { document.getElementById('nav').style.display = ''; if (!location.hash || location.hash === '#/') location.hash = '#/ana'; render(); }

  /* ---------- Ana Sayfa ---------- */
  function ana() {
    var b = S.bilgi, giris = !!BEN;
    // FAZ 7: girişli öğretmende sınıf/şube her zaman kayıtlı şubelerinden seçilir (elle yazma kutusu yok)
    var sinifAlani = giris
      ? '<label>Sınıf / şube<select id="sinifSec">' + (BEN.subeler.length ? '<option value="">Seç</option>' + BEN.subeler.map(function (x) { return '<option' + (x === S.sinifSec ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') : '<option value="">Kayıtlı şuben yok</option>') + '</select>' +
        (BEN.subeler.length ? '' : '<small class="mut">Ana Sayfa &gt; Sınıflar kartından şube ekle.</small>') + '</label>'
      : fld('sinif', 'Sınıf / şube (örn. 5/A)', b.sinif);
    var bilgiKutu = giris
      ? '<div class="grid2">' + oku('Okul', b.okul) + oku('Eğitim-öğretim yılı', b.yil) + oku('Ders öğretmeni', b.ogretmen) + oku('Okul müdürü', b.mudur) + sinifAlani + '</div>' +
        (b.mudur ? '' : '<p class="mut" style="margin-bottom:0">Müdür adı portalda kayıtlı değil. Portaldaki "Okul bilgileri" bölümünden eklersen buraya otomatik gelir.</p>')
      : '<div class="grid2">' + fld('okul', 'Okul adı', b.okul) + fld('yil', 'Eğitim-öğretim yılı', b.yil) + fld('ogretmen', 'Ders öğretmeni', b.ogretmen) + fld('mudur', 'Okul müdürü', b.mudur) + sinifAlani + '</div>';
    // FAZ 5: girişli öğretmende 17 derslik kutu yok; ders kayıtlı branştan (Sosyal 8 → İnkılap). Branşı bulunamayan ya da girişsiz kullanımda eski kutular.
    var oto = otoDers(), dOto = oto ? F.DERSLER.filter(function (d) { return d.id === oto; })[0] : null;
    var dersBolumu = oto
      ? '' // FAZ 6: ders kutusu yok; ders kayıtlı branştan, sınıf / şube seçilince not ekranına geçilir
      : '<div class="panel"><h2 style="margin-top:0">Aşağıdaki menüden proje veya ders içi katılım notunu dağıtacağınız dersi tıklayınız</h2>' +
        '<div class="ders-grid">' + F.DERSLER.map(function (d) {
          return '<button class="ders' + (d.id === S.dersId ? ' on' : '') + '" data-d="' + d.id + '" style="background:' + d.renk + '">' + esc(d.ad) + '</button>'; }).join('') + '</div>' +
        (S.dersId === 'diger' ? '<label style="max-width:360px;margin-top:10px">Ders adı<input data-b="ders" value="' + esc(b.ders) + '" placeholder="Örn. Rehberlik"></label>' : '') +
        '<p class="note" style="margin-bottom:0">Yazılı, dinleme ve konuşma notları ayrı girilen Türkçe, İngilizce, Arapça gibi dil dersleri ile Din Kültürü, Görsel Sanatlar ve Teknoloji Tasarım derslerinde farklı e-okul aktarım sayfasına yönlendirilirsin.</p></div>';
    app.innerHTML = '<h1>Ders İçi Katılım ve Proje Ölçekleri</h1>' +
      '<div class="panel"><h2 style="margin-top:0">' + (giris ? 'Bilgilerin (sistemden geldi)' : 'Sabit bilgiler') + '</h2>' + bilgiKutu + '</div>' + dersBolumu +
      '<p class="mut" id="devamH">' + (oto ? 'Sınıf / şubeyi seçince e-okul not ekranı açılır' + (oto === 'sosyal' || oto === 'inkilap' ? ' (8. sınıf şubelerinde ders kendiliğinden İnkılap Tarihi olur)' : '') + '.' : '') + '</p>' + olcekBelgeHtml();
    olcekBelgeleri();
    app.querySelectorAll('[data-b]').forEach(function (i) { i.oninput = function () { S.bilgi[i.getAttribute('data-b')] = i.value; save(); }; });
    var ss = document.getElementById('sinifSec'); if (ss) ss.onchange = function () { S.sinifSec = ss.value; S.bilgi.sinif = ss.value; var once = S.dersId; otoDers(); save(); if (oto && ss.value) { location.hash = '#/eokul'; return; } if (S.dersId !== once) ana(); };
    app.querySelectorAll('.ders').forEach(function (bt) { bt.onclick = function () { dersSec(bt.getAttribute('data-d')); if (bt.getAttribute('data-d') === 'diger') ana(); else location.hash = '#/eokul'; }; });
  }
  function oku(l, v) { return '<label>' + esc(l) + '<div style="margin-top:4px;padding:9px 10px;background:#f1f5f9;border-radius:8px;min-height:38px">' + (v ? esc(v) : '<span class="mut">—</span>') + '</div></label>'; }
  function fld(k, l, v) { return '<label>' + esc(l) + '<input data-b="' + k + '" value="' + esc(v) + '" autocomplete="off"></label>'; }

  /* bu ekrandan indirilen ölçekler (Öğretmen Dosyası'ndaki kayıtlar, aile 'olcek'); belge yoksa bölüm gizli */
  function olcekBelgeHtml() { return '<div class="panel" id="olB" hidden><h2 style="margin-top:0">Oluşturduğum belgeler</h2><div id="olBel"></div></div>'; }
  function olcekBelgeleri() {
    var k = document.getElementById('olB'); if (!k || !BEN || !F.belgeler || !F.belgeler.kutu) return;
    F.belgeler.kutu(document.getElementById('olBel'), function (x) { return x.aile === 'olcek'; }, '').then(function (n) { k.hidden = !n; }).catch(function () {});
  }

  /* ---------- E-Okul ---------- */
  function eokul() {
    var p = prof();
    app.innerHTML = '<h1>' + esc(p.baslik) + '</h1>' +
      '<div class="panel"><ol style="margin:0 0 8px 18px;padding:0">' +
      '<li>E-Okul → İlkokul-Ortaokul Kurum İşlemleri → Not İşlemleri → <b>Hızlı Ders Notu Girişi</b>. Sınıf ve dersi seç, tik işaretlerini kaldırıp <b>Listele</b>.</li>' +
      '<li>Tabloyu <b>ilk öğrencinin okul numarasından son öğrencinin satırının sonuna kadar</b> seçip kopyala (Ctrl+C).</li>' +
      '<li>Aşağıdaki turuncu kutuya tıkla ve yapıştır (Ctrl+V).</li></ol>' +
      (BEN ? '<label style="max-width:220px;display:block;margin-bottom:10px">Dönem <select id="eokD"><option value="1"' + (eokDonem() === 1 ? ' selected' : '') + '>1. dönem notları</option><option value="2"' + (eokDonem() === 2 ? ' selected' : '') + '>2. dönem notları</option></select></label>' : '') +
      '<div class="paste" id="paste" contenteditable="true" spellcheck="false">Buraya yapıştır…</div>' +
      '<div id="durum" class="mut" style="margin-top:6px"></div>' +
      '<div class="btns"><button class="btn r" id="temizle">Listeyi temizle</button></div></div>' +
      '<div class="panel"><h2 style="margin-top:0">Öğrenciler ve notlar <span class="mut" id="say"></span></h2>' +
      '<div class="note">Yapıştırma yanlış okunduysa notları buradan elle düzeltebilirsin. Boş bırakılan not için ölçekte satır boş çıkar.</div>' +
      '<div class="scroll"><table class="t" id="tab"></table></div></div>';
    var box = document.getElementById('paste'), ed = document.getElementById('eokD'); if (ed) ed.onchange = function () { EOK_D = +ed.value; };
    box.onfocus = function () { if (box.textContent === 'Buraya yapıştır…') box.textContent = ''; };
    box.onpaste = function (e) {
      e.preventDefault();
      var cd = e.clipboardData || window.clipboardData, html = cd.getData('text/html'), text = cd.getData('text/plain'), grid = null;
      if (html && /<tr/i.test(html)) grid = F.paste.htmlGrid(new DOMParser().parseFromString(html, 'text/html'));
      if (!grid || !grid.length) grid = F.paste.textGrid(text);
      var list = F.paste.ogrenciler(grid, prof()), d = document.getElementById('durum');
      if (!list.length) { d.className = 'bad'; d.textContent = 'Öğrenci satırı bulunamadı. Okul numarası ve ad soyad sütunlarını da seçtiğinden emin ol.'; return; }
      if (S.ogrenciler.length && !confirm('Listede ' + S.ogrenciler.length + ' öğrenci var. Yenisiyle değiştirilsin mi?')) return;
      S.ogrenciler = list; S.eok = BEN && S.bilgi.sinif ? { ben: BEN.id, yil: BEN.yil || S.bilgi.yil || '', sube: S.bilgi.sinif, ders: S.dersId, dersAd: S.bilgi.ders, donem: eokDonem() } : null; save(); yaziliSay(0); box.textContent = 'Buraya yapıştır…';
      d.className = 'ok'; d.textContent = list.length + ' öğrenci aktarıldı. Notları aşağıda kontrol et.'; tablo();
    };
    document.getElementById('temizle').onclick = function () { if (confirm('Tüm öğrenci listesi silinsin mi?')) { S.ogrenciler = []; S.eok = null; save(); tablo(); } };
    tablo();
  }
  /* Yazılı teslim tutanağı için: yapıştırılan (ve sonra elle düzeltilen) notlardan şube + dönem başına 1. ve 2. sınav kâğıdı sayısı */
  var EOK_D = 0, EOK_Z = null;
  function eokDonem() { var ay = new Date().getMonth(); return EOK_D || (ay >= 1 && ay <= 7 ? 2 : 1); }
  function yaziliSay(ms) {
    var m = S.eok, L = S.ogrenciler; if (!m || !BEN || m.ben !== BEN.id || !F.yilSonu || !prof().alanlar.some(function (x) { return x.id === 's1'; })) return;
    clearTimeout(EOK_Z); EOK_Z = setTimeout(function () { F.yilSonu.sayimYaz(m.ben, m, L).catch(function () {}); }, ms);
  }
  function tablo() {
    var p = prof(), t = document.getElementById('tab'); if (!t) return;
    document.getElementById('say').textContent = '(' + S.ogrenciler.length + ')';
    t.innerHTML = '<thead><tr><th>#</th><th>No</th><th>Adı Soyadı</th>' + p.alanlar.map(function (a) { return '<th>' + esc(a.ad) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
      S.ogrenciler.map(function (o, i) {
        return '<tr data-i="' + i + '"><td class="n">' + (i + 1) + '</td><td><input data-k="no" value="' + esc(o.no) + '" style="min-width:60px"></td><td><input class="nm" data-k="ad" value="' + esc(o.ad) + '"></td>' +
          p.alanlar.map(function (a) { return '<td><input data-f="' + a.id + '" inputmode="numeric" value="' + (o.v[a.id] == null ? '' : o.v[a.id]) + '"></td>'; }).join('') +
          '<td><button class="btn x" data-del="1" title="Sil">✕</button></td></tr>';
      }).join('') + '</tbody>';
    t.oninput = function (e) {
      var tr = e.target.closest('tr'); if (!tr) return; var o = S.ogrenciler[+tr.getAttribute('data-i')]; if (!o) return;
      if (e.target.hasAttribute('data-k')) o[e.target.getAttribute('data-k')] = e.target.value;
      else if (e.target.hasAttribute('data-f')) { var n = F.notaCevir(e.target.value); o.v[e.target.getAttribute('data-f')] = n; }
      save(); yaziliSay(800);
    };
    t.onclick = function (e) { var b = e.target.closest('[data-del]'); if (!b) return; S.ogrenciler.splice(+b.closest('tr').getAttribute('data-i'), 1); save(); yaziliSay(800); tablo(); };
  }

  /* ---------- Ölçekler ---------- */
  function olcekler(a) {
    var p = prof();
    if (a[0] !== undefined) return olcekSayfa(+a[0]);
    app.innerHTML = '<h1>Ölçekler</h1>' + (S.ogrenciler.length ? '' : '<div class="note">Önce <a href="#/eokul">E-Okul</a> sayfasından öğrenci notlarını yapıştır.</div>') +
      '<div class="panel"><p class="mut">' + esc(p.ad) + ' · ' + S.ogrenciler.length + ' öğrenci. Notlar ölçütlere otomatik dağıtılır.</p><div class="tiles">' +
      p.olcekler.map(function (o, i) { return '<a class="tile ' + o.tur + '" href="#/olcek/' + i + '">' + esc(o.ad) + '<small>' + esc(o.baslik) + '</small></a>'; }).join('') + '</div></div>' +
      '<div class="panel" id="oxP" style="display:none"><h2 style="margin-top:0">Excel ölçek şablonu</h2><p class="mut">Yöneticinin yüklediği ölçek Excel\'i bu sınıfın e-okul notlarıyla doldurulur (Anasayfa: okul, yıl, dönem, müdür, ders, öğretmen, sınıf; Eokul: öğrenciler ve notlar). Excel\'de açınca bütün ölçek sayfaları kendiliğinden hesaplanır.</p>' +
      '<div class="grid2"><label>Şablon<select id="oxS"></select></label><label>Dönem<select id="oxD"><option value="1">1. Dönem</option><option value="2">2. Dönem</option></select></label></div>' +
      '<div class="btns"><button class="btn o" id="oxI">Excel ölçeği indir</button></div><div id="oxM"></div></div>' + olcekBelgeHtml();
    olcekBelgeleri();
    olcekExcelPaneli();
  }
  // FAZ 6: yöneticinin Branşlar > Ölçekler kartından yüklediği Excel ölçek şablonları (F.sablonlar aile 'olcek'; eski "Proje ölçeği")
  async function olcekExcelPaneli() {
    var P = document.getElementById('oxP'); if (!P || !F.sablonlar || !F.olcekExcel) return;
    var L; try { L = (await F.sablonlar.liste()).filter(function (s) { return s.aile === 'olcek'; }); } catch (e) { return; }
    if (!document.getElementById('oxP')) return;
    var benim = L.filter(function (s) { return F.dersBul(s.brans) === S.dersId || (S.dersId === 'inkilap' && F.dersBul(s.brans) === 'sosyal'); });
    if (benim.length) L = benim;
    if (!L.length) return;
    P.style.display = '';
    var sec = document.getElementById('oxS'), ay = new Date().getMonth();
    sec.innerHTML = L.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.ad) + (s.ods ? ' (OpenDocument, doldurulmaz)' : '') + '</option>'; }).join('');
    // adı dönemi söylüyorsa (1.DÖNEM/2.DÖNEM) ve takvim ikinci dönemse ona göre seç
    var d2 = ay >= 1 && ay <= 6; document.getElementById('oxD').value = d2 ? '2' : '1';
    var uygun = L.filter(function (s) { return new RegExp((d2 ? '2' : '1') + '\\s*\\.?\\s*DÖNEM', 'i').test(s.ad); })[0]; if (uygun) sec.value = uygun.id;
    document.getElementById('oxI').onclick = async function () {
      var m = document.getElementById('oxM'), s = L.filter(function (x) { return x.id === sec.value; })[0], bt = this; if (!s) return;
      var b = S.bilgi, don = document.getElementById('oxD').value;
      try {
        bt.disabled = true; m.className = 'mut'; m.textContent = 'Hazırlanıyor...';
        var buf = await F.sablonlar.dosya(s), bytes, ad, tur = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', uy = [];
        if (s.ods) { bytes = buf; ad = s.dosyaAdi || (s.ad + '.ods'); tur = 'application/vnd.oasis.opendocument.spreadsheet'; }
        else {
          if (!S.ogrenciler.length) throw new Error('Önce E-Okul sayfasından öğrenci notlarını yapıştır.');
          var r = await F.olcekExcel.doldur(buf, { JSZip: window.JSZip, ders: S.dersId, bilgi: { yil: b.yil, donem: don, okul: b.okul, mudur: b.mudur, ders: b.ders, ogretmen: b.ogretmen, sinif: b.sinif }, ogrenciler: S.ogrenciler });
          bytes = r.bytes; uy = r.uyari; ad = F.dosyaAdiUzanti((b.sinif || '') + ' ' + (b.ders || '') + ' ' + don + '. Dönem Ölçek.xlsx');
        }
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: tur })); a.download = ad; document.body.appendChild(a); a.click(); a.remove();
        if (r) olcekKaydet(((b.sinif || '') + ' ' + (b.ders || '') + ' ' + don + '. dönem ölçek (Excel)').trim(), ad, tur, bytes);
        m.className = 'ok'; m.innerHTML = esc(ad) + ' indirildi' + (r ? ' (' + r.yazilan + ' öğrenci, "' + esc(r.sayfa) + '" sayfasına).' : '.') + (uy.length ? '<div class="bad">' + uy.map(esc).join('<br>') + '</div>' : '');
      } catch (e) { m.className = 'bad'; m.textContent = e.message; }
      bt.disabled = false;
    };
  }
  function dagit(tur, not) { return (tur === 'dinleme' || tur === 'konusma') ? F.dagit10(not) : F.dagit20(not); }
  // Ölçek verisi: ekran ve PDF aynı veriyi kullanır
  function olcekVeri(o) {
    var gruplar = S.olcut[o.tur] || [], tum = [];
    gruplar.forEach(function (g) { g.olcutler.forEach(function (m) { tum.push({ g: g.baslik, m: m }); }); });
    var n = (o.tur === 'dinleme' || o.tur === 'konusma') ? 10 : 20; tum = tum.slice(0, n);
    var b = S.bilgi, gr = [];
    tum.forEach(function (x) { var l = gr[gr.length - 1]; if (l && l.baslik === x.g) l.say++; else gr.push({ baslik: x.g, say: 1 }); });
    return {
      ust1: (b.okul + ' ' + (b.yil ? b.yil + ' EĞİTİM ÖĞRETİM YILI' : '')).trim(),
      ust2: ((b.ders ? b.ders + ' DERSİ ' : '') + (b.sinif ? b.sinif + ' ' : '') + o.baslik).toLocaleUpperCase('tr'),
      notBaslik: o.notBaslik || o.baslik.replace(/DEĞERLENDİRME ÖLÇEĞİ|ÖLÇEĞİ/, 'PUANI').replace('PROJE NOTU PUANI', 'PROJE PUANI'),
      gruplar: gr, olcutler: tum.map(function (x) { return x.m; }), ogretmen: b.ogretmen, mudur: b.mudur,
      satirlar: S.ogrenciler.map(function (s, k) { var d = dagit(o.tur, s.v[o.alan]); return { sira: k + 1, no: s.no, ad: s.ad, v: d, top: d ? Math.round(s.v[o.alan]) : '' }; })
    };
  }
  // FAZ 15: okunur ad "5-A - Fen Bilimleri - Dinleme Ölçeği"
  function olcekAd(o) { return (F.okunurAd ? F.okunurAd(S.bilgi.sinif, S.bilgi.ders, o.ad) : F.dosyaAdi(S.bilgi.sinif, S.bilgi.ders, o.ad)) || 'Olcek'; }
  function olcekSayfa(i) {
    var p = prof(), o = p.olcekler[i]; if (!o) { location.hash = '#/olcek'; return; }
    var d = olcekVeri(o), n = d.olcutler.length;
    var gh = d.gruplar.map(function (g) { return '<th class="g" colspan="' + g.say + '">' + esc(g.baslik) + '</th>'; }).join('');
    var rows = d.satirlar.map(function (s) {
      return '<tr><td>' + s.sira + '</td><td>' + esc(s.no) + '</td><td class="ad">' + esc(s.ad) + '</td>' +
        d.olcutler.map(function (x, j) { return '<td>' + (s.v ? s.v[j] : '') + '</td>'; }).join('') + '<td class="tp">' + s.top + '</td></tr>';
    }).join('');
    app.innerHTML = '<div class="no-print btns"><a class="btn x" href="#/olcek">← Ölçekler</a><button class="btn g" id="pdfBtn">PDF İndir</button><button class="btn o" data-indir="word">Word İndir</button>' +
      (i > 0 ? '<a class="btn x" href="#/olcek/' + (i - 1) + '">‹ Önceki</a>' : '') + (i < p.olcekler.length - 1 ? '<a class="btn x" href="#/olcek/' + (i + 1) + '">Sonraki ›</a>' : '') + '</div>' +
      '<div class="sheet" data-dosya="' + esc(olcekAd(o)) + '"><div class="sh-t">' + esc(d.ust1) + '</div><div class="sh-t">' + esc(d.ust2) + '</div>' +
      '<div class="legend"><span><b>1</b> ZAYIF</span><span><b>2</b> KABUL EDİLEBİLİR</span><span><b>3</b> ORTA</span><span><b>4</b> İYİ</span><span><b>5</b> ÇOK İYİ</span></div>' +
      '<table class="sc"><colgroup><col style="width:32px"><col style="width:48px"><col style="width:150px">' + d.olcutler.map(function () { return '<col>'; }).join('') + '<col style="width:48px"></colgroup>' +
      '<thead><tr><th rowspan="3">SIRA</th><th rowspan="3">NO</th><th rowspan="3">ADI SOYADI</th><th colspan="' + n + '">Öğrencide Gözlenecek Kazanımlar</th><th rowspan="3">' + esc(d.notBaslik) + '</th></tr>' +
      '<tr>' + gh + '</tr><tr>' + d.olcutler.map(function (m) { return '<th class="v"><div>' + esc(m) + '</div></th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="imza"><div>' + esc(d.ogretmen) + '<br>Ders Öğretmeni</div><div>' + esc(d.mudur) + '<br>Okul Müdürü</div></div></div>';
    document.getElementById('pdfBtn').onclick = function () {
      var ad = olcekAd(o);
      var bytes; try { bytes = F.pdfIndir(d, ad + '.pdf'); } catch (e) { alert('PDF oluşturulamadı: ' + e.message); return; }
      olcekKaydet(((S.bilgi.sinif || '') + ' ' + (S.bilgi.ders || '') + ' ' + o.ad).trim(), ad + '.pdf', 'application/pdf', bytes);
    };
  }
  // FAZ 10: indirilen ölçek PDF'i / Excel'i Öğretmen Dosyası > Proje Performans Değerlendirme Ölçeği'ne de kaydedilir (aynı ad → üzerine)
  function olcekKaydet(ad, dosyaAdi, mime, bytes) {
    if (!F.belgeler || !bytes) return;
    F.belgeler.uretilen({ aile: 'olcek', ad: ad, sablonAd: ad, sinif: S.bilgi.sinif || '', ders: S.bilgi.ders || '', mime: mime, dosyaAdi: dosyaAdi }, bytes instanceof ArrayBuffer ? bytes : bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes)
      .then(function (u) { if (u) console.warn(u); });
  }


  /* ---------- Evrak (Word taslağını doldur) ---------- */
  var REHBERLIK = {
    '5': ['5.SINIF_REHBERL_K__ALI_MA_FAAL_YET_PLANI', '5.SINIF_REHBERL_K_D_NEM_SONU_RAPORU', '5.SINIF_REHBERL_K_YIL_SONU_FAAL_YET_RAPORU'],
    '6': ['6.SINIF_REHBERL_K__ALI_MA_PLANI', '6.SINIF_REHBERL_K_D_NEM_SONU_FAAL_YET_RAPORU', '6.SINIF_REHBERL_K_YIL_SONU_FAAL_YET_RAPORU'],
    '7': ['7.SINIF_REHBERL_K__ALI_MA_PLANI', '7.SINIF_REHBERL_K_D_NEM_SONU_FAAL_YET_RAPORU', '7.SINIF_REHBERL_K_YIL_SONU_FAAL_YET_RAPORU'],
    '8': ['8.SINIF_REHBERL_K__ALI_MA_PLANI', '8.SINIF_REHBERL_K_D_NEM_SONU_FAAL_YET_RAPORU', '8.SINIF_REHBERL_K_YIL_SONU_FAAL_YET_RAPORU']
  };
  var REHAD = ['Yıllık çalışma planı', 'Dönem sonu raporu', 'Yıl sonu faaliyet raporu'];
  function gunlukSayfa() { F.gunlukUI.render(app, { S: S, BEN: BEN, esc: esc }); }
  // Evrak: yöneticinin yüklediği şablonlar (evrak-ui.js); sitedeki hazır rehberlik taslakları ayrı adreste kalır
  function evrak(a) { if (a[0] === 'rehberlik-hazir') return rehberlikHazir(); F.evrakUI.render(app, { S: S, BEN: BEN, save: save }, a); }
  function rehberlikHazir() {
    var b = S.bilgi, sinif = S.sinifSec || b.sinif || '', g = (sinif.match(/^\s*([5-8])/) || [])[1] || '';
    var eksik = [!b.okul && 'okul adı', !b.yil && 'eğitim yılı', !b.ogretmen && 'öğretmen adı', !sinif && 'sınıf/şube'].filter(Boolean);
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak/rehberlik">← Rehberlik</a></div><h1>Evrak</h1>' +
      '<div class="panel"><h2 style="margin-top:0">Rehberlik çalışmaları (sitedeki hazır taslaklar)</h2>' +
      '' +
      '<div class="grid2"><div>' + oku('Okul', b.okul) + '</div><div>' + oku('Eğitim yılı', b.yil) + '</div><div>' + oku('Sınıf / şube', sinif) + '</div><div>' + oku('Sınıf öğretmeni', b.ogretmen) + '</div></div>' +
      (eksik.length ? '<div class="note">Eksik bilgi: <b>' + eksik.join(', ') + '</b>. <a href="#/notlar">Ölçekler &gt; Ders ve bilgiler</a> ekranından tamamla.</div>' : '') +
      (g ? '<div class="btns" id="rehBtns">' + REHBERLIK[g].map(function (f, i) { return '<button class="btn o" data-f="' + f + '">⬇ ' + g + '. sınıf · ' + REHAD[i] + '</button>'; }).join('') + '</div>' : '<p class="mut">Önce ana sayfadan sınıf/şube seç (örn. 5/B).</p>') +
      '<div id="evrakDurum" class="mut"></div></div>';
    var box = document.getElementById('rehBtns'); if (!box) return;
    box.onclick = async function (e) {
      var bt = e.target.closest('[data-f]'); if (!bt || eksik.length) { if (eksik.length) alert('Önce eksik bilgileri tamamla.'); return; }
      var d = document.getElementById('evrakDurum'); d.className = 'mut'; d.textContent = 'Hazırlanıyor...';
      try {
        var r = await fetch('taslaklar/rehberlik/' + bt.getAttribute('data-f') + '.docx'); if (!r.ok) throw new Error('Taslak dosyası bulunamadı (siteyi Live Server ile aç).');
        var out = await F.docx.doldur(await r.arrayBuffer(), { yil: b.yil, okul: b.okul, sinif: sinif.replace(/\s+/g, ''), ogretmen: b.ogretmen });
        if (out.eksik.length) { d.className = 'bad'; d.textContent = 'Taslakta şu alanlar bulunamadı, dosya indirilmedi: ' + out.eksik.join(', '); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
        a.download = F.dosyaAdiUzanti(sinif + ' ' + REHAD[REHBERLIK[g].indexOf(bt.getAttribute('data-f'))] + '.docx'); a.click();
        // FAZ 10: Öğretmen Dosyası > Sınıf Rehberlik'e de
        var rad = REHAD[REHBERLIK[g].indexOf(bt.getAttribute('data-f'))] || bt.getAttribute('data-f');
        if (F.belgeler) F.belgeler.uretilen({ aile: 'rehberlik', ad: sinif + ' ' + rad, sablonAd: rad, sinif: sinif, dosyaAdi: a.download }, out.bytes);
        d.className = 'ok'; d.innerHTML = 'İndirildi. Değişenler: ' + out.log.map(function (l) { return esc(l.sonra); }).join(' · ');
      } catch (x) { d.className = 'bad'; d.textContent = x.message; }
    };
  }

  /* ---------- Ölçütler ---------- */
  var TURAD = { proje: 'Proje ölçütleri (20)', dersici: 'Ders içi katılım ölçütleri (20)', dinleme: 'Dinleme ölçütleri (10)', konusma: 'Konuşma ölçütleri (10)' };
  function olcutler() {
    app.innerHTML = '<h1>Ölçütler</h1><div class="note">Başlık ve ölçüt metinlerini dersine göre değiştirebilirsin. Ölçüt sayısı sabittir. Değişiklikler tüm ölçeklere otomatik yansır.</div>' +
      Object.keys(TURAD).map(function (t) {
        return '<div class="panel"><h2 style="margin-top:0">' + TURAD[t] + '</h2>' + S.olcut[t].map(function (g, gi) {
          return '<label>Başlık<input data-t="' + t + '" data-g="' + gi + '" value="' + esc(g.baslik) + '"></label>' +
            g.olcutler.map(function (m, mi) { return '<label style="margin-left:18px"><span class="mut">' + (mi + 1) + '.</span><input data-t="' + t + '" data-g="' + gi + '" data-m="' + mi + '" value="' + esc(m) + '"></label>'; }).join('') + '<hr style="border:0;border-top:1px solid #e2e8f0;margin:12px 0">';
        }).join('') + '</div>';
      }).join('') + '<div class="btns"><button class="btn r" id="varsayilan">Varsayılan ölçütlere dön</button></div>';
    app.oninput = function (e) {
      var i = e.target; if (!i.hasAttribute('data-t')) return; var g = S.olcut[i.getAttribute('data-t')][+i.getAttribute('data-g')];
      if (i.hasAttribute('data-m')) g.olcutler[+i.getAttribute('data-m')] = i.value; else g.baslik = i.value; save();
    };
    document.getElementById('varsayilan').onclick = function () { if (confirm('Tüm ölçütler varsayılana dönsün mü?')) { S.olcut = JSON.parse(JSON.stringify(window.FEN_DEFAULT_OLCUT)); save(); olcutler(); } };
  }

  if (/^#\/ogrenci/.test(location.hash)) render();
  else if (F.supa.var) baslat();
  else if (S.misafir) acilis();
  else girisEkrani('Bağlantı kütüphanesi yüklenemedi (internet bağlantısını kontrol edip sayfayı yenile). İstersen giriş yapmadan kullanabilirsin.');
})();
