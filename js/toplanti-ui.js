/* Toplantı ekranları: zümre ve ŞÖK (yeni sistem: belge yapısı koddan, şablon yamalanmaz).
   #/evrak/<aile>            toplantı türü (zümre: 1b, 2b, ys; ŞÖK yöneticide 8. sınıf ayrı: 1b-8, ys-8)
   #/evrak/<aile>/<tür>      yönetici: gündem / görüşme / karar düzenleyici; öğretmen: toplantı bilgileri + Kaydet
   #/evrak/<aile>/<tür>/form yönetici de belge oluşturabilir
   Model depoda zümre 'toplanti/zumre/<ders>/<tür>.json', ŞÖK 'toplanti/sok/<tür>.json' (yönetici yazar, öğretmen okur).
   Kayıt yoksa yöneticinin eski Word şablonundan (F.sablonlar) anında ayrıştırılır. Belge: Word + aynı kurallarla PDF
   (toplanti-pdf.js), Öğretmen Dosyası'na. */
(function (root) {
  'use strict';
  var F = root.FEN = root.FEN || {}, T = function () { return F.toplanti; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var app, S, BEN, Y, AILE = 'zumre';
  var DERS_AD = { fen: 'Fen Bilimleri', turkce: 'Türkçe', mat: 'Matematik', sosyal: 'Sosyal Bilgiler', ingilizce: 'İngilizce', din: 'Din Kültürü ve Ahlak Bilgisi' };
  var BRANS_SEC = 'fen_toplanti_brans', HKEY = (root.FEN_TEST ? 'test_' : '') + 'fen_toplanti_v1';
  var TASLAK = {
    zumre: { '1b': 'zumre-1-donem-basi', '2b': 'zumre-2-donem-basi', ys: 'zumre-yil-sonu' },
    sok: { '1b': 'sok-1-donem-basi', '1b-8': 'sok-1-donem-basi-8', '2b': 'sok-2-donem-basi', '2b-8': 'sok-2-donem-basi', ys: 'sok-yil-sonu', 'ys-8': 'sok-yil-sonu-8' } };
  var KOK = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/js\/toplanti-ui\.js.*$/, '') : ''; })();

  function sok() { return AILE === 'sok'; }
  function yonetici() { return !!(BEN && BEN.admin); }
  function geriHtml(h, ad) { return '<div class="btns no-print"><a class="btn x" href="' + h + '">← ' + esc(ad) + '</a></div>'; }
  function aileAd() { return sok() ? 'ŞÖK' : 'Zümre'; }
  function kok() { return '#/evrak/' + AILE; }
  // türler: ŞÖK'te yönetici 8. sınıf yapılarını ayrı hazırlar; öğretmen türü seçer, 8. sınıf yapısı şubesine göre kullanılır
  function turSira() { return sok() ? (yonetici() ? ['1b', '1b-8', '2b', 'ys', 'ys-8'] : ['1b', '2b', 'ys']) : ['1b', '2b', 'ys']; }
  function turGecerli(t) { return sok() ? /^(1b|2b|ys)(-8)?$/.test(t) : /^(1b|2b|ys)$/.test(t); }
  function turAd(t) {
    if (!sok()) return (T().TURLER[t] || t) + ' Zümre Toplantısı';
    var b = T().sokTur(t); return (T().TURLER[b] || b) + ' ŞÖK Toplantısı' + (/-8$/.test(t) ? ' (8. sınıf)' : '');
  }
  function dersId() {
    if (sok()) return '';
    if (yonetici()) { var s = ''; try { s = sessionStorage.getItem(BRANS_SEC) || ''; } catch (e) {} return DERS_AD[s] ? s : (F.dersBul && F.dersBul(BEN.ders)) || 'fen'; }
    var d = BEN && F.dersBul ? F.dersBul(BEN.ders) : ''; return d === 'inkilap' ? 'sosyal' : d;
  }
  function dersAdi(d) { return DERS_AD[d] || (BEN && BEN.ders) || ''; }
  function anahtar(d, t) { return sok() ? 'toplanti/sok/' + t + '.json' : 'toplanti/zumre/' + d + '/' + t + '.json'; }
  function hafiza() { try { return JSON.parse(localStorage.getItem(HKEY)) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) {} }

  /* ---------- model kaynağı ---------- */
  async function eskiSablon(d, t) {
    if (!F.sablonlar || !F.evrak) return null;
    var L = []; try { L = await F.sablonlar.liste(); } catch (e) { return null; }
    var E = F.evrak, s;
    if (sok()) {
      var b = T().sokTur(t), sekiz = /-8$/.test(t);
      var A = L.filter(function (x) { return x.aile === 'sok' && E.evrakTur(x, 'sok') === b; });
      s = A.filter(function (x) { return (E.evrakSinif(x) === '8') === sekiz; })[0] || A[0];
    } else {
      var ben = { admin: false, ders: dersAdi(d) };
      s = L.filter(function (x) { return x.aile === 'zumre' && E.evrakTur(x, 'zumre') === t && E.gorunur(x, ben, F.dersBul); })[0];
    }
    if (!s) return null;
    var z = await root.JSZip.loadAsync(await F.sablonlar.dosya(s)), xml = await z.file('word/document.xml').async('string');
    return { model: T().ayristir(xml, { aile: AILE, tur: t }).model, kaynak: 'sablon', ad: s.ad };
  }
  async function kayitOku(d, t) { var m = null; try { m = await F.depo.oku(anahtar(d, t)); } catch (e) {} return m && Array.isArray(m.gundem) ? m : null; }
  async function modelGetir(d, t) {
    /* eski kayıtlarda kalmış boşluk/karalama ve konuşansız görüşmeler düzenleyicide de temiz görünsün */
    var m = await kayitOku(d, t);
    if (m) return { model: T().hazirla(m), kaynak: 'kayit' };
    // ŞÖK 8. sınıf yapısı yoksa genel yapı (öğretmen tarafı)
    if (sok() && /-8$/.test(t) && !yonetici()) { var g = await kayitOku(d, T().sokTur(t)); if (g) return { model: T().hazirla(g), kaynak: 'kayit' }; }
    try { return await eskiSablon(d, t); } catch (e) { return null; }
  }
  async function taslaktan(t) {
    var buf = await (await fetch(KOK + 'taslaklar/' + AILE + '/' + TASLAK[AILE][t] + '.docx', { cache: 'no-store' })).arrayBuffer();
    var z = await root.JSZip.loadAsync(buf), xml = await z.file('word/document.xml').async('string');
    return T().ayristir(xml, { aile: AILE, tur: t });
  }

  /* ---------- giriş ---------- */
  async function render(el, ctx, args, yardim) {
    app = el; S = ctx.S; BEN = ctx.BEN; Y = yardim || {}; AILE = Y.aile === 'sok' ? 'sok' : 'zumre';
    var t = args[0];
    if (!t || !turGecerli(t)) { if (t) { location.replace(kok()); return; } return turlerEkrani(); }
    if (yonetici() && args[1] !== 'form') return duzenleyici(t);
    return formEkrani(t);
  }

  function bransSecHtml(d) {
    if (sok()) return '';
    return '<label class="no-print" style="max-width:340px;display:block;margin-bottom:18px">Branş <select id="tpBr">' + Object.keys(DERS_AD).map(function (k) { return '<option value="' + k + '"' + (k === d ? ' selected' : '') + '>' + esc(DERS_AD[k]) + '</option>'; }).join('') + '</select></label>';
  }
  function bransBagla() { var s = $('tpBr'); if (s) s.onchange = function () { try { sessionStorage.setItem(BRANS_SEC, s.value); } catch (e) {} render(app, { S: S, BEN: BEN }, location.hash.split('/').slice(3), Y); }; }

  async function turlerEkrani() {
    var d = dersId(), g = Y.geri ? Y.geri() : ['#/evrak', 'Evrak'], TS = turSira();
    app.innerHTML = geriHtml(g[0], g[1]) + '<h1>' + aileAd() + '</h1>' + (yonetici() ? bransSecHtml(d) : '') + '<div class="tiles ana-kart" id="tpT"><p class="mut">Yükleniyor...</p></div><details class="panel" id="tpEski" style="margin-top:18px" hidden><summary><b>Eski belgeler</b></summary><div id="evBel" style="margin-top:10px"></div></details>';
    /* eski şablon formuyla hazırlanmış belgeler: hiçbir kartta görünmüyordu, silinemiyordu */
    if (F.belgeler && F.belgeler.kutu && F.dosya && F.dosya.eskiToplanti) { var eskiEl = $('tpEski'), al = AILE; F.belgeler.kutu($('evBel'), function (k) { return k.aile === al && F.dosya.eskiToplanti(k); }, '').then(function (n) { eskiEl.hidden = !n; }); }
    bransBagla();
    var et = {};
    if (yonetici()) for (var i = 0; i < TS.length; i++) { var r = await modelGetir(d, TS[i]); et[TS[i]] = r ? (r.kaynak === 'kayit' ? 'Hazır' : 'Eski şablondan') : 'Hazırlanmadı'; }
    if (!$('tpT')) return;
    $('tpT').innerHTML = TS.map(function (t, i) {
      return '<a class="tile buyuk k' + (i % 6 + 1) + '" href="' + kok() + '/' + t + '">' + esc(turAd(t)) + (et[t] ? '<small class="etiket kalici">' + esc(et[t]) + '</small>' : '') + '</a>';
    }).join('');
  }

  /* ---------- yönetici: düzenleyici ---------- */
  var M = null;
  function sorunHtml(L, sayi) {
    var h = '<p><b>' + sayi.gundem + ' gündem maddesi, ' + sayi.gorusme + ' görüşme, ' + sayi.karar + ' karar' + (sayi.ogrenci != null ? ', ' + sayi.ogrenci + ' öğrenci değerlendirme örneği' : '') + '</b></p>';
    var renk = { hata: 'bad', uyari: 'uyari', bilgi: 'mut' };
    return h + (L.length ? '<ul class="tp-sorun">' + L.map(function (s) { return '<li class="' + renk[s.tur] + '">' + (s.tur === 'hata' ? 'Hata: ' : s.tur === 'uyari' ? 'Uyarı: ' : '') + esc(s.mesaj) + '</li>'; }).join('') + '</ul>' : '<p class="ok">Sorun yok.</p>');
  }
  function gorusmeKart(g, i) {
    var n = M.gundem.length, sec = '';
    for (var k = 1; k <= n; k++) sec += '<option value="' + k + '"' + (k === g.g ? ' selected' : '') + '>' + k + '. ' + esc(String(M.gundem[k - 1]).slice(0, 70)) + '</option>';
    if (!(g.g >= 1 && g.g <= n)) sec = '<option value="' + g.g + '" selected>' + g.g + '. (olmayan madde)</option>' + sec;
    return '<div class="tp-gor panel" data-i="' + i + '"><div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap"><label style="flex:1;min-width:220px">Gündem maddesi <select data-gg="' + i + '">' + sec + '</select></label>' +
      '<button class="btn x" data-gsil="' + i + '">Sil</button></div><textarea data-gm="' + i + '" rows="' + Math.min(14, Math.max(4, T().metin.gorusme(g).split('\n').length + 1)) + '">' + esc(T().metin.gorusme(g)) + '</textarea></div>';
  }
  function okuForm() {
    var t = T(); M.dilekce = $('tpDil').value.trim(); M.gundem = t.metin.gundemOku($('tpGun').value); M.karar = t.metin.kararOku($('tpKar').value);
    M.gorusme = Array.prototype.map.call(document.querySelectorAll('.tp-gor'), function (el) { var i = el.getAttribute('data-i'); return { g: +el.querySelector('[data-gg="' + i + '"]').value, bloklar: t.metin.gorusmeOku(el.querySelector('[data-gm="' + i + '"]').value) }; });
    if (sok()) { M.giris = $('tpGir').value.trim(); M.ogrenci = { basliklar: (M.ogrenci && M.ogrenci.basliklar) || t.SOK_BASLIK.slice(), ornek: t.metin.ogrenciOku($('tpOgr').value) }; }
  }
  function denetimCiz() {
    okuForm(); var L = T().denetle(M);
    if (sok() && !M.ogrenci.ornek.length) L.push({ tur: 'bilgi', bolum: 'ogrenci', mesaj: 'Öğrenci değerlendirme örneği yok: tablo yalnız no ve adla çıkar.' });
    $('tpDen').innerHTML = sorunHtml(L, { gundem: M.gundem.length, gorusme: M.gorusme.length, karar: M.karar.length, ogrenci: sok() ? M.ogrenci.ornek.length : null });
    return L;
  }
  function gorusmelerCiz() { $('tpGor').innerHTML = M.gorusme.map(gorusmeKart).join('') || '<p class="mut">Görüşme yok.</p>'; }
  function bosModel(t) {
    var X = T();
    return sok() ? { surum: 1, aile: 'sok', tur: t, dilekce: X.VARSAYILAN_SOK_DILEKCE, giris: X.VARSAYILAN_SOK_GIRIS, gundem: [], gorusme: [], karar: [], ogrenci: { basliklar: X.SOK_BASLIK.slice(), ornek: [] } }
      : { surum: 1, aile: 'zumre', tur: t, dilekce: X.VARSAYILAN_DILEKCE, gundem: [], gorusme: [], karar: [] };
  }

  async function duzenleyici(t) {
    var d = dersId(), X = T();
    app.innerHTML = geriHtml(kok(), aileAd()) + '<h1>' + (sok() ? '' : esc(dersAdi(d)) + ' – ') + esc(turAd(t)) + '</h1>' + bransSecHtml(d) + '<div id="tpIc"><p class="mut">Yükleniyor...</p></div>';
    bransBagla();
    var r = await modelGetir(d, t), not = '';
    if (r) { M = JSON.parse(JSON.stringify(r.model)); not = r.kaynak === 'kayit' ? '' : 'Kayıtlı yapı yok; aşağıdakiler eski Word şablonundan (' + r.ad + ') okundu. Kontrol edip Kaydet.'; }
    else { M = bosModel(t); not = 'Bu toplantının yapısı henüz yok. Word dosyasını yükle ya da örnek taslaktan başla.'; }
    if (sok()) { if (!M.giris) M.giris = X.VARSAYILAN_SOK_GIRIS; if (!M.ogrenci) M.ogrenci = { basliklar: X.SOK_BASLIK.slice(), ornek: [] }; }
    var ic = $('tpIc'); if (!ic) return;
    var isaret = sok() ? '{{SINIF}} {{SINIF_REHBERI}} {{KONUSAN}} = sıradaki öğretmen, unvanı kendi branşıyla ("Türkçe Öğretmeni Ali VELİ"; {{KONUSAN_TURKCE}} eşitlikte Türkçe öğretmenine), {{KONUSMACI}} = yalnız ad, {{MUDUR_YRD}} {{OKUL_REHBER}} {{SAGLIK}} {{YER_DA}}.'
      : '{{KONUSMACI}} = sıradaki öğretmen (eşit dağıtılır), {{BASKAN}}, {{MUDUR_YRD}}.';
    ic.innerHTML = (not ? '<div class="note">' + esc(not) + '</div>' : '') +
      '<section class="panel"><div class="btns"><label class="btn o" style="cursor:pointer">Word dosyasından oku<input type="file" id="tpDos" accept=".docx" hidden></label>' +
      '<button class="btn x" id="tpOrn">Örnek taslaktan başla</button><a class="btn x" href="' + kok() + '/' + t + '/form">Belge oluştur</a></div><div id="tpOkuNot"></div></section>' +
      '<section class="panel"><h2>Dilekçe</h2><textarea id="tpDil" rows="4">' + esc(M.dilekce) + '</textarea>' +
      '<p class="mut" style="font-size:.85em">{{YIL}} {{DONEM}} ' + (sok() ? '{{SINIF}}' : '{{DERS}}') + ' {{TARIH}} {{SAAT}} {{YER_DA}} {{OKUL}}</p></section>' +
      (sok() ? '<section class="panel"><h2>Tutanak girişi</h2><textarea id="tpGir" rows="3">' + esc(M.giris) + '</textarea></section>' : '') +
      '<section class="panel"><h2>Gündem maddeleri</h2><textarea id="tpGun" rows="' + Math.min(24, M.gundem.length + 3) + '">' + esc(X.metin.gundem(M)) + '</textarea></section>' +
      '<section class="panel"><h2>Gündem maddelerinin görüşülmesi</h2><div id="tpGor"></div><div class="btns"><button class="btn x" id="tpGEk">+ Görüşme ekle</button></div>' +
      '<p class="mut" style="font-size:.85em">' + esc(isaret) + ' "• " madde, " | " tablo satırı.</p></section>' +
      (sok() ? '<section class="panel"><h2>Öğrenci değerlendirme örnekleri</h2><textarea id="tpOgr" rows="' + Math.min(14, M.ogrenci.ornek.length + 3) + '" style="white-space:pre;overflow-x:auto">' + esc(X.metin.ogrenci(M)) + '</textarea>' +
        '<p class="mut" style="font-size:.85em">Her satır bir örnek; sütunlar " | " ile: kişilik | beslenme | sağlık | sosyal ilişkiler | ekonomik | başarı | çözüm | görevli. Şubedeki öğrencilere sırayla dağıtılır.</p></section>' : '') +
      '<section class="panel"><h2>Alınan kararlar</h2><textarea id="tpKar" rows="' + Math.min(24, M.karar.length + 4) + '">' + esc(X.metin.karar(M)) + '</textarea></section>' +
      '<section class="panel" id="tpDen"></section>' +
      '<div class="btns"><button class="btn o" id="tpKay">💾 Kaydet</button><button class="btn x" id="tpPdf">Örnek PDF</button><button class="btn x" id="tpWrd">Örnek Word</button>' +
      (r && r.kaynak === 'kayit' ? '<button class="btn x" id="tpSil">Kaydı sil</button>' : '') + '</div><div id="tpSon"></div>';
    gorusmelerCiz(); denetimCiz();
    var zam = 0; ic.addEventListener('input', function (e) {
      clearTimeout(zam); zam = setTimeout(function () {
        if (e.target.id === 'tpGun') { okuForm(); gorusmelerCiz(); }
        denetimCiz();
      }, 400);
    });
    ic.addEventListener('change', function (e) { if (e.target.hasAttribute('data-gg')) denetimCiz(); });
    ic.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-gsil')) { okuForm(); M.gorusme.splice(+b.getAttribute('data-gsil'), 1); gorusmelerCiz(); denetimCiz(); return; }
      if (b.id === 'tpGEk') { okuForm(); var var_ = {}; M.gorusme.forEach(function (g) { var_[g.g] = 1; }); var k = 1; while (var_[k] && k <= M.gundem.length) k++; M.gorusme.push({ g: Math.min(k, Math.max(1, M.gundem.length)), bloklar: [] }); M.gorusme.sort(function (a, b2) { return a.g - b2.g; }); gorusmelerCiz(); denetimCiz(); return; }
      if (b.id === 'tpOrn') { b.disabled = true; try { var x = await taslaktan(t); yerlestir(x.model, 'Örnek taslak okundu.'); } catch (er) { $('tpOkuNot').innerHTML = '<p class="bad">' + esc(er.message) + '</p>'; } b.disabled = false; return; }
      if (b.id === 'tpKay') return kaydet(b, d, t);
      if (b.id === 'tpPdf' || b.id === 'tpWrd') return ornek(b, d, t, b.id === 'tpPdf');
      if (b.id === 'tpSil') { if (!confirm('Bu toplantının kayıtlı yapısı silinsin mi?')) return; await F.depo.sil(anahtar(d, t)); duzenleyici(t); }
    });
    $('tpDos').onchange = async function () {
      var f = this.files[0]; if (!f) return; $('tpOkuNot').innerHTML = '<p class="mut">Okunuyor...</p>';
      try {
        var z = await root.JSZip.loadAsync(await f.arrayBuffer()), xml = await z.file('word/document.xml').async('string'), x = X.ayristir(xml, { aile: AILE, tur: t });
        yerlestir(x.model, f.name + ' okundu: ' + x.bulunan.gundem + ' gündem, ' + x.bulunan.gorusme + ' görüşme, ' + x.bulunan.karar + ' karar' + (sok() ? ', ' + x.bulunan.ogrenci + ' öğrenci değerlendirme örneği' : '') + '.' + (x.bulunan.dilekce ? '' : ' Dilekçe metni bulunamadı, varsayılan konuldu.'));
      } catch (er) { $('tpOkuNot').innerHTML = '<p class="bad">Dosya okunamadı: ' + esc(er.message) + '</p>'; }
      this.value = '';
    };
    function yerlestir(m, mesaj) {
      M = JSON.parse(JSON.stringify(m)); if (!M.dilekce) M.dilekce = sok() ? X.VARSAYILAN_SOK_DILEKCE : X.VARSAYILAN_DILEKCE;
      $('tpDil').value = M.dilekce; $('tpGun').value = X.metin.gundem(M); $('tpKar').value = X.metin.karar(M);
      $('tpGun').rows = Math.min(24, M.gundem.length + 3); $('tpKar').rows = Math.min(24, M.karar.length + 4);
      if (sok()) { $('tpGir').value = M.giris || X.VARSAYILAN_SOK_GIRIS; $('tpOgr').value = X.metin.ogrenci(M); $('tpOgr').rows = Math.min(14, ((M.ogrenci || {}).ornek || []).length + 3); }
      gorusmelerCiz(); denetimCiz(); $('tpOkuNot').innerHTML = '<p class="ok">' + esc(mesaj) + ' Kontrol edip Kaydet.</p>';
    }
  }
  async function kaydet(b, d, t) {
    var L = denetimCiz(), h = L.filter(function (s) { return s.tur === 'hata'; });
    if (h.length) { $('tpSon').innerHTML = '<p class="bad">Kaydedilmedi: önce hataları düzelt (' + h.length + ').</p>'; $('tpDen').scrollIntoView({ block: 'start' }); return; }
    b.disabled = true;
    var m = Object.assign({}, M, { surum: 1, aile: AILE, tur: t, zaman: new Date().toISOString() }); if (!sok()) m.brans = d;
    try { await F.depo.kaydet(anahtar(d, t), m); $('tpSon').innerHTML = F.depo.uyari ? '<p class="bad">' + esc(F.depo.uyari) + '</p>' : '<p class="ok">Kaydedildi. ' + (sok() ? 'Bütün öğretmenler' : esc(dersAdi(d)) + ' öğretmenleri') + ' bu yapıyla belge oluşturur.</p>'; }
    catch (e) { $('tpSon').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
    b.disabled = false;
  }
  function ornekForm(d, t) {
    var b = (S && S.bilgi) || {};
    var f = { yil: b.yil || '2026-2027', okul: b.okul || 'Örnek Ortaokulu', ders: sok() ? 'Fen Bilimleri' : dersAdi(d), tarih: bugun(), saat: '14.00', yer: 'Öğretmenler Odası',
      mudur: b.mudur || 'Okul MÜDÜRÜ', mudurYrd: ((BEN && BEN.yardimcilar) || [])[0] || 'Müdür YARDIMCISI', baskan: 'Zümre BAŞKANI', uyeler: ['Birinci ÖĞRETMEN', 'İkinci ÖĞRETMEN', 'Üçüncü ÖĞRETMEN'],
      sinav: { SINAV_1_1: '__.__.____', SINAV_1_2: '__.__.____', SINAV_2_1: '__.__.____', SINAV_2_2: '__.__.____' } };
    if (sok()) {
      f.sinif = /-8$/.test(t) ? '8/A' : '5/A'; f.rehber = 'Rehber ÖĞRETMEN'; f.okulRehber = 'Okul REHBERİ';
      f.katilimcilar = [['Türkçe', 'Türkçe ÖĞRETMENİ'], ['Matematik', 'Matematik ÖĞRETMENİ'], ['İngilizce', 'İngilizce ÖĞRETMENİ'], ['Sosyal Bilgiler', 'Sosyal ÖĞRETMENİ'], ['Din Kültürü ve Ahlak Bilgisi', 'Din ÖĞRETMENİ'], ['Beden Eğitimi', 'Beden ÖĞRETMENİ']].map(function (x) { return { ad: x[1], brans: x[0] }; });
      f.ogrenciler = []; for (var i = 1; i <= 25; i++) f.ogrenciler.push({ no: 100 + i, ad: 'Öğrenci ' + i });
    }
    return f;
  }
  async function ornek(b, d, t, pdf) {
    denetimCiz(); b.disabled = true;
    try {
      var r = await uret(M, ornekForm(d, t), pdf);
      indirBayt(pdf ? r.pdf : r.word, 'Örnek ' + (sok() ? '' : dersAdi(d) + ' ') + turAd(t) + (pdf ? '.pdf' : '.docx'));
    } catch (e) { $('tpSon').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
    b.disabled = false;
  }

  /* ---------- üretim ---------- */
  async function uret(m, f, pdfDe) {
    var P = F.toplantiPdf, olc = P ? await P.olcer() : null;
    var R = T().bloklar(JSON.parse(JSON.stringify(m)), f, olc);
    var word = await T().wordYaz(R.bloklar), pdf = null;
    if (pdfDe !== false && P) pdf = (await P.yaz(R.bloklar)).bayt;
    return { word: word, pdf: pdf, eksik: R.eksik, sayac: R.sayac, uyari: R.uyari || [] };
  }
  function indirBayt(b, ad) {
    var pdf = /\.pdf$/i.test(ad), url = URL.createObjectURL(new Blob([b], { type: pdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
    var a = document.createElement('a'); a.href = url; a.download = ad.replace(/[\\/:*?"<>|]+/g, '-'); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function sinavKullanir(m) { return JSON.stringify(m).indexOf('{{SINAV_') >= 0; }
  function kullanir(m, k) { var j = JSON.stringify(m); return j.indexOf('{{' + k + '}}') >= 0 || (k === 'KONUSMACI' && /\{\{KONUSMACI_\d+\}\}/.test(j)); }
  function belgelerKutu(t) {
    if (!(F.belgeler && F.belgeler.kutu && $('evBel'))) return;
    var ad = turAd(t);
    F.belgeler.kutu($('evBel'), function (k) { return k.aile === AILE && String(k.sablonAd || '').indexOf(ad) === 0; }, '');
  }
  function belgelerHtml() { return F.belgeler ? '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>' : ''; }
  async function kaydetVeyaIndir(son, R, ad, ozel) {
    var dosyaAdi = ad + '.docx';
    if (F.belgeler) {
      var u = await F.belgeler.uretilen(Object.assign({ aile: AILE, ad: ad, dosyaAdi: dosyaAdi, pdfBayt: R.pdf }, ozel), R.word);
      son.innerHTML = (u ? '<p class="bad">' + (F.belgeler.uyariHtml ? F.belgeler.uyariHtml(u) : esc(u)) + '</p>' : '<p class="ok">Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.</p>') +
        (R.uyari && R.uyari.length ? '<p class="uyari">' + esc(R.uyari.join(' ')) + '</p>' : '');
    } else { indirBayt(R.word, dosyaAdi); if (R.pdf) indirBayt(R.pdf, ad + '.pdf'); son.innerHTML = '<p class="ok">İndirildi.</p>'; }
  }

  /* ---------- öğretmen: form ---------- */
  async function formEkrani(t) {
    if (sok()) return sokFormu(t);
    var d = dersId(), h0 = location.hash, gitti = function () { return location.hash !== h0; };
    app.innerHTML = geriHtml(kok(), aileAd()) + '<h1>' + esc(turAd(t)) + '</h1><div id="tpIc"><p class="mut">Yükleniyor...</p></div>';
    var r = await modelGetir(d, t); if (gitti()) return;
    if (!r) { $('tpIc').innerHTML = '<div class="note">Bu toplantının yapısı yönetici tarafından henüz hazırlanmadı.</div>'; return; }
    var m = r.model, H = hafiza(), hk = H[d] || {}, b = (S && S.bilgi) || {};
    var yrd = (BEN && BEN.yardimcilar) || [], ark = []; try { ark = Y.arkadaslar ? await Y.arkadaslar() : []; } catch (e) {}
    if (gitti()) return;
    var ben = (BEN && BEN.ogretmen) || b.ogretmen || '';
    var TKV = null; if (sinavKullanir(m) && F.takvim) { try { var tk = await F.takvim.sinavTarihleri(); TKV = tk && tk.tarihler ? tk.tarihler : null; } catch (e) { TKV = null; } }
    if (gitti()) return;
    var sinavYok = sinavKullanir(m) && !(TKV && TKV.SINAV_1_1);
    var uyeVars = (hk.uyeler && hk.uyeler.length ? hk.uyeler : ark.filter(function (a) { return a !== (hk.baskan || ben); }));
    var yerler = (Y.YERLER || ['Öğretmenler Odası']);
    $('tpIc').innerHTML = '<section class="panel"><div class="grid2">' +
      '<label>Toplantı tarihi <input type="date" id="fTar" value="' + esc(hk.tarih && hk.tur === t ? hk.tarih : bugun()) + '"></label>' +
      '<label>Saat <input id="fSaat" value="' + esc(hk.saat || '14.00') + '" placeholder="14.00"></label>' +
      '<label>Toplantı yeri <input id="fYer" list="fYerL" value="' + esc(hk.yer || yerler[0]) + '"><datalist id="fYerL">' + yerler.map(function (y) { return '<option value="' + esc(y) + '">'; }).join('') + '</datalist></label>' +
      '<label>Zümre başkanı <input id="fBsk" list="fArkL" value="' + esc(hk.baskan || ben) + '"><datalist id="fArkL">' + ark.map(function (a) { return '<option value="' + esc(a) + '">'; }).join('') + '</datalist></label>' +
      yrdHtml(yrd, hk.mudurYrd) +
      '</div><label>Zümre öğretmenleri (başkan dışında, her satıra bir ad) <textarea id="fUye" rows="' + Math.max(3, uyeVars.length + 1) + '">' + esc(uyeVars.join('\n')) + '</textarea></label>' +
      (sinavYok ? '<div class="grid2">' + ['SINAV_1_1', 'SINAV_1_2', 'SINAV_2_1', 'SINAV_2_2'].map(function (k) { var p = k.split('_'); return '<label>' + p[1] + '. dönem ' + p[2] + '. sınav tarihleri <input data-sinav="' + k + '" value="' + esc((hk.sinav || {})[k] || '') + '" placeholder="26.10.2026 - 05.11.2026"></label>'; }).join('') + '</div>' : '') +
      '</section><div class="btns"><button class="btn o" id="fKay">' + (F.belgeler ? '💾 Kaydet' : '⬇ Word indir') + '</button></div><div id="fSon"></div>' + belgelerHtml();
    belgelerKutu(t);
    $('fKay').onclick = async function () {
      var btn = this, son = $('fSon'), hata = [];
      var f = { yil: b.yil || '', okul: b.okul || '', ders: dersAdi(d), tarih: $('fTar').value, saat: $('fSaat').value.trim(), yer: $('fYer').value.trim(),
        mudur: b.mudur || '', mudurYrd: $('fYrd') ? $('fYrd').value.trim() : (yrd[0] || ''), baskan: $('fBsk').value.trim(),
        uyeler: $('fUye').value.split('\n').map(function (s) { return s.replace(/^\s*\d+[.)-]?\s*/, '').trim(); }).filter(Boolean), sinav: {} };
      if (TKV && TKV.SINAV_1_1) Object.keys(TKV).forEach(function (k) { if (/^SINAV_/.test(k)) f.sinav[k] = TKV[k]; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-sinav]'), function (i) { if (i.value.trim()) f.sinav[i.getAttribute('data-sinav')] = i.value.trim(); });
      if (!f.tarih) hata.push('toplantı tarihi'); if (!f.saat) hata.push('saat'); if (!f.yer) hata.push('toplantı yeri'); if (!f.baskan) hata.push('zümre başkanı');
      if (!f.mudurYrd && kullanir(m, 'MUDUR_YRD')) hata.push('müdür yardımcısı');
      if (!f.okul) hata.push('okul adı (Bilgilerim)'); if (!f.mudur) hata.push('okul müdürü (Bilgilerim)'); if (!f.yil) hata.push('eğitim yılı');
      if (hata.length) { son.innerHTML = '<p class="bad">Eksik: ' + esc(hata.join(', ')) + '</p>'; return; }
      btn.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
        var R = await uret(m, f);
        if (R.eksik.length) { son.innerHTML = '<p class="bad">Belge oluşturulmadı, doldurulamayan yer: ' + esc(R.eksik.join(', ')) + '</p>'; btn.disabled = false; return; }
        H[d] = { tur: t, tarih: f.tarih, saat: f.saat, yer: f.yer, baskan: f.baskan, uyeler: f.uyeler, mudurYrd: f.mudurYrd, sinav: f.sinav }; hafizaYaz(H);
        await kaydetVeyaIndir(son, R, dersAdi(d) + ' ' + turAd(t), { sablonAd: turAd(t), ders: f.ders });
        belgelerKutu(t);
      } catch (e) { son.innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
      btn.disabled = false;
    };
  }
  function yrdHtml(yrd, onceki) {
    return yrd.length > 1 ? '<label>Müdür yardımcısı <select id="fYrd">' + yrd.map(function (y) { return '<option' + (y === onceki ? ' selected' : '') + '>' + esc(y) + '</option>'; }).join('') + '</select></label>' :
      !yrd.length ? '<label>Müdür yardımcısı <input id="fYrd" value="' + esc(onceki || '') + '"></label>' : '';
  }

  /* ---------- öğretmen: ŞÖK formu ---------- */
  // şube "5/A" → seviye 5; 8. sınıf şubesi 8. sınıf yapısını (yoksa genel yapıyı) kullanır
  function seviye(sb) { var m = /^\s*(\d+)/.exec(String(sb || '')); return m ? m[1] : ''; }
  function sokDersAdi(g) { var d = (BEN && BEN.ders) || ''; return F.programTur && F.programTur.dersAdi ? F.programTur.dersAdi(d, g) : d; }
  async function sokFormu(t) {
    var h0 = location.hash, gitti = function () { return location.hash !== h0; };
    app.innerHTML = geriHtml(kok(), aileAd()) + '<h1>' + esc(turAd(t)) + '</h1><div id="tpIc"><p class="mut">Yükleniyor...</p></div>';
    var H = hafiza(), hs = H.sok || {}, b = (S && S.bilgi) || {}, yrd = (BEN && BEN.yardimcilar) || [];
    var subeler = []; try { subeler = Y.subeler ? Y.subeler() : []; } catch (e) {}
    var AYR = {}; try { if (F.ayar && BEN) AYR = await F.ayar.oku(BEN.id) || {}; } catch (e) {}
    if (gitti()) return;
    var sb0 = subeler.indexOf(hs.sube) >= 0 ? hs.sube : (subeler[0] || '');
    var yerler = (Y.YERLER || ['Öğretmenler Odası']), katH = hs.kat || {};
    $('tpIc').innerHTML = '<section class="panel"><div class="grid2">' +
      '<label>Şube ' + (subeler.length ? '<select id="fSb">' + subeler.map(function (s) { return '<option' + (s === sb0 ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' : '<input id="fSb" placeholder="5/A" value="' + esc(hs.sube || '') + '">') + '</label>' +
      '<label>Toplantı tarihi <input type="date" id="fTar" value="' + esc(hs.tarih && hs.tur === t ? hs.tarih : bugun()) + '"></label>' +
      '<label>Saat <input id="fSaat" value="' + esc(hs.saat || '14.00') + '" placeholder="14.00"></label>' +
      '<label>Toplantı yeri <input id="fYer" list="fYerL" value="' + esc(hs.yer || yerler[0]) + '"><datalist id="fYerL">' + yerler.map(function (y) { return '<option value="' + esc(y) + '">'; }).join('') + '</datalist></label>' +
      yrdHtml(yrd, hs.mudurYrd) +
      '<label>Okul rehber öğretmeni <input id="fOR" value="' + esc(hs.okulRehber || AYR.rehber || '') + '" placeholder="Yoksa boş bırak"></label>' +
      '</div><label>Şubede derse giren öğretmenler (her satıra: Ad SOYAD - Branş) <textarea id="fKat" rows="7" placeholder="Ali VELİ - Türkçe&#10;Ayşe KAYA - Matematik"></textarea></label>' +
      '<div id="fSag"></div><p id="fOg" class="mut"></p>' +
      '</section><section class="panel" id="fOgP" hidden><h2 style="margin-top:0">Öğrenci değerlendirmeleri</h2><div id="fOgT"></div></section><div class="btns"><button class="btn o" id="fKay">' + (F.belgeler ? '💾 Kaydet' : '⬇ Word indir') + '</button></div><div id="fSon"></div>' + belgelerHtml();
    belgelerKutu(t);
    var model = null, ogr = [];
    async function subeDegisti() {
      var sb = $('fSb').value.trim(), g = seviye(sb), tt = g === '8' ? T().sokTur(t) + '-8' : T().sokTur(t);
      $('fKat').value = katH[sb] != null ? katH[sb] : (hs.katSon || '');
      $('fOg').textContent = 'Yükleniyor...';
      var r = await modelGetir('', tt); if (gitti()) return;
      model = r ? r.model : null;
      $('fSag').innerHTML = model && kullanir(model, 'SAGLIK') ? '<label>Sağlık sorunu olan öğrenciler (tutanakta "Öğrencilerimizden … sağlık problemleriyle ilgili") <input id="fSg" value="' + esc((hs.saglik || {})[sb] || '') + '" placeholder="Boşsa: sağlık sorunu olanların"></label>' : '';
      ogr = []; try { ogr = Y.ogrenciler ? await Y.ogrenciler(sb) : []; } catch (e) { ogr = []; }
      if (gitti()) return;
      $('fOg').textContent = !model ? 'Bu toplantının yapısı yönetici tarafından henüz hazırlanmadı.' : (ogr.length ? sb + ' şubesinden ' + ogr.length + ' öğrenci değerlendirme tablosuna yazılır; seçimleri aşağıdaki tablodan yap.' : sb + ' şubesinde kayıtlı öğrenci yok: değerlendirme tablosu boş çıkar.');
      ogrTablo(sb);
    }
    /* 2026-12-26: öğrenci değerlendirme tablosu formda: öğrenciler şubeden hazır, her hücre seçimle (Kişilik, Ekonomik iyi/orta/kötü…); üstteki satır sütunun tamamına uygular. Seçimler şubeye göre hatırlanır. */
    var SEC = T().SOK_SECIM, ogSec = hs.og || {};
    function secHtml(c, v, ek) { return '<select ' + ek + '>' + c.s.map(function (o, i) { return '<option value="' + i + '"' + (+v === i ? ' selected' : '') + '>' + esc(o[0]) + '</option>'; }).join('') + '</select>'; }
    function ogrTablo(sb) {
      var p = $('fOgP'), d = $('fOgT'); if (!model || !ogr.length) { p.hidden = true; d.innerHTML = ''; return; }
      var kay = ogSec[sb] || {}; p.hidden = false;
      d.innerHTML = '<div class="tablo-kay"><table class="t2 sok-og"><thead><tr><th>No</th><th>Adı Soyadı</th>' + SEC.map(function (c) { return '<th>' + esc(c.ad) + '</th>'; }).join('') + '</tr>' +
        '<tr class="sok-hepsi"><td colspan="2">Tümüne uygula</td>' + SEC.map(function (c) { return '<td><select data-hepsi="' + c.k + '"><option value="">—</option>' + c.s.map(function (o, i) { return '<option value="' + i + '">' + esc(o[0]) + '</option>'; }).join('') + '</select></td>'; }).join('') + '</tr></thead><tbody>' +
        ogr.map(function (o) { var k = String(o.no || o.ad), s = kay[k] || {}; return '<tr data-og="' + esc(k) + '"><td>' + esc(o.no || '') + '</td><td style="text-align:left">' + esc(o.ad || '') + '</td>' + SEC.map(function (c) { return '<td>' + secHtml(c, s[c.k] || 0, 'data-s="' + c.k + '"') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      d.querySelectorAll('[data-hepsi]').forEach(function (h) { h.onchange = function () { if (h.value === '') return; var c = h.getAttribute('data-hepsi'); d.querySelectorAll('select[data-s="' + c + '"]').forEach(function (x) { x.value = h.value; }); h.value = ''; }; });
    }
    function ogrSecimleri() { var o = {}; document.querySelectorAll('#fOgT tr[data-og]').forEach(function (tr) { var s = {}; tr.querySelectorAll('select[data-s]').forEach(function (x) { s[x.getAttribute('data-s')] = +x.value; }); o[tr.getAttribute('data-og')] = s; }); return o; }
    $('fSb').onchange = subeDegisti; await subeDegisti();
    $('fKay').onclick = async function () {
      var btn = this, son = $('fSon'), hata = [];
      if (!model) { son.innerHTML = '<p class="bad">Bu toplantının yapısı yönetici tarafından henüz hazırlanmadı.</p>'; return; }
      var sb = $('fSb').value.trim(), g = seviye(sb), kat = F.evrak ? F.evrak.katilimcilar($('fKat').value) : [];
      var f = { yil: b.yil || '', okul: b.okul || '', ders: sokDersAdi(g), tarih: $('fTar').value, saat: $('fSaat').value.trim(), yer: $('fYer').value.trim(),
        mudur: b.mudur || '', mudurYrd: $('fYrd') ? $('fYrd').value.trim() : (yrd[0] || ''), sinif: sb, rehber: (BEN && BEN.ogretmen) || b.ogretmen || '',
        okulRehber: $('fOR').value.trim(), saglik: $('fSg') ? $('fSg').value.trim() : '', katilimcilar: kat, ogrenciler: ogr };
      var osec = ogrSecimleri(); f.ogrenciler = ogr.map(function (o) { var s = osec[String(o.no || o.ad)]; return s ? Object.assign({}, o, { deg: T().sokDeg(s) }) : o; });
      if (!sb || !/^\d+\s*\/\s*\S/.test(sb)) hata.push('şube (5/A gibi)');
      if (!f.tarih) hata.push('toplantı tarihi'); if (!f.saat) hata.push('saat'); if (!f.yer) hata.push('toplantı yeri');
      if (!kat.length && (kullanir(model, 'KONUSMACI') || /\{\{KONUSAN/.test(JSON.stringify(model)))) hata.push('derse giren öğretmenler');
      if (!f.mudurYrd && kullanir(model, 'MUDUR_YRD')) hata.push('müdür yardımcısı');
      if (!f.rehber) hata.push('adın (Bilgilerim)'); if (!f.okul) hata.push('okul adı (Bilgilerim)'); if (!f.mudur) hata.push('okul müdürü (Bilgilerim)'); if (!f.yil) hata.push('eğitim yılı');
      if (hata.length) { son.innerHTML = '<p class="bad">Eksik: ' + esc(hata.join(', ')) + '</p>'; return; }
      btn.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
        var R = await uret(model, f);
        if (R.eksik.length) { son.innerHTML = '<p class="bad">Belge oluşturulmadı, doldurulamayan yer: ' + esc(R.eksik.join(', ')) + '</p>'; btn.disabled = false; return; }
        katH[sb] = $('fKat').value; var sg = hs.saglik || {}; if ($('fSg')) sg[sb] = $('fSg').value.trim();
        H.sok = { tur: t, sube: sb, tarih: f.tarih, saat: f.saat, yer: f.yer, mudurYrd: f.mudurYrd, okulRehber: f.okulRehber, kat: katH, katSon: $('fKat').value, saglik: sg, og: Object.assign(ogSec, (function (x) { x[sb] = osec; return x; })({})) }; hafizaYaz(H); hs = H.sok;
        await kaydetVeyaIndir(son, R, sb.replace(/\s+/g, '').replace('/', '-') + ' ' + turAd(t), { sablonAd: turAd(t), sinif: sb });
        belgelerKutu(t);
      } catch (e) { son.innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
      btn.disabled = false;
    };
  }

  F.toplantiUI = { render: render, _modelGetir: modelGetir, _uret: uret };
})(typeof window !== 'undefined' ? window : globalThis);
