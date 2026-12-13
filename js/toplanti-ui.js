/* Zümre toplantısı ekranları (yeni sistem: belge yapısı koddan, şablon yamalanmaz).
   #/evrak/zumre            toplantı türü (1. dönem başı, 2. dönem başı, sene sonu)
   #/evrak/zumre/<tür>      yönetici: gündem / görüşme / karar düzenleyici; öğretmen: toplantı bilgileri + Kaydet
   #/evrak/zumre/<tür>/form yönetici de belge oluşturabilir
   Model depoda 'toplanti/zumre/<ders>/<tür>.json' (yönetici yazar, öğretmen okur). Kayıt yoksa yöneticinin eski
   Word şablonundan (F.sablonlar) anında ayrıştırılır. Belge: Word + aynı kurallarla PDF (toplanti-pdf.js), Öğretmen Dosyası'na. */
(function (root) {
  'use strict';
  var F = root.FEN = root.FEN || {}, T = function () { return F.toplanti; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var app, S, BEN, Y;
  var TUR_SIRA = ['1b', '2b', 'ys'];
  var DERS_AD = { fen: 'Fen Bilimleri', turkce: 'Türkçe', mat: 'Matematik', sosyal: 'Sosyal Bilgiler', ingilizce: 'İngilizce', din: 'Din Kültürü ve Ahlak Bilgisi' };
  var BRANS_SEC = 'fen_toplanti_brans', HKEY = (root.FEN_TEST ? 'test_' : '') + 'fen_toplanti_v1';
  var TASLAK = { '1b': 'zumre-1-donem-basi', '2b': 'zumre-2-donem-basi', ys: 'zumre-yil-sonu' };
  var KOK = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/js\/toplanti-ui\.js.*$/, '') : ''; })();

  function yonetici() { return !!(BEN && BEN.admin); }
  function geriHtml(h, ad) { return '<div class="btns no-print"><a class="btn x" href="' + h + '">← ' + esc(ad) + '</a></div>'; }
  function turAd(t) { return (T().TURLER[t] || t) + ' Zümre Toplantısı'; }
  function dersId() {
    if (yonetici()) { var s = ''; try { s = sessionStorage.getItem(BRANS_SEC) || ''; } catch (e) {} return DERS_AD[s] ? s : (F.dersBul && F.dersBul(BEN.ders)) || 'fen'; }
    var d = BEN && F.dersBul ? F.dersBul(BEN.ders) : ''; return d === 'inkilap' ? 'sosyal' : d;
  }
  function dersAdi(d) { return DERS_AD[d] || (BEN && BEN.ders) || ''; }
  function anahtar(d, t) { return 'toplanti/zumre/' + d + '/' + t + '.json'; }
  function hafiza() { try { return JSON.parse(localStorage.getItem(HKEY)) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) {} }

  /* ---------- model kaynağı ---------- */
  async function eskiSablon(d, t) {
    if (!F.sablonlar || !F.evrak) return null;
    var L = []; try { L = await F.sablonlar.liste(); } catch (e) { return null; }
    var ben = { admin: false, ders: dersAdi(d) };
    var s = L.filter(function (x) { return x.aile === 'zumre' && F.evrak.evrakTur(x, 'zumre') === t && F.evrak.gorunur(x, ben, F.dersBul); })[0];
    if (!s) return null;
    var z = await root.JSZip.loadAsync(await F.sablonlar.dosya(s)), xml = await z.file('word/document.xml').async('string');
    return { model: T().ayristir(xml, { aile: 'zumre', tur: t }).model, kaynak: 'sablon', ad: s.ad };
  }
  async function modelGetir(d, t) {
    var m = null; try { m = await F.depo.oku(anahtar(d, t)); } catch (e) {}
    if (m && Array.isArray(m.gundem)) return { model: m, kaynak: 'kayit' };
    try { return await eskiSablon(d, t); } catch (e) { return null; }
  }
  async function taslaktan(t) {
    var buf = await (await fetch(KOK + 'taslaklar/zumre/' + TASLAK[t] + '.docx', { cache: 'no-store' })).arrayBuffer();
    var z = await root.JSZip.loadAsync(buf), xml = await z.file('word/document.xml').async('string');
    return T().ayristir(xml, { aile: 'zumre', tur: t });
  }

  /* ---------- giriş ---------- */
  async function render(el, ctx, args, yardim) {
    app = el; S = ctx.S; BEN = ctx.BEN; Y = yardim || {};
    var t = args[0];
    if (!t || TUR_SIRA.indexOf(t) < 0) { if (t) { location.replace('#/evrak/zumre'); return; } return turlerEkrani(); }
    if (yonetici() && args[1] !== 'form') return duzenleyici(t);
    return formEkrani(t);
  }

  function bransSecHtml(d) {
    return '<label class="no-print" style="max-width:340px">Branş <select id="tpBr">' + Object.keys(DERS_AD).map(function (k) { return '<option value="' + k + '"' + (k === d ? ' selected' : '') + '>' + esc(DERS_AD[k]) + '</option>'; }).join('') + '</select></label>';
  }
  function bransBagla() { var s = $('tpBr'); if (s) s.onchange = function () { try { sessionStorage.setItem(BRANS_SEC, s.value); } catch (e) {} render(app, { S: S, BEN: BEN }, location.hash.split('/').slice(3), Y); }; }

  async function turlerEkrani() {
    var d = dersId(), g = Y.geri ? Y.geri() : ['#/evrak', 'Evrak'];
    app.innerHTML = geriHtml(g[0], g[1]) + '<h1>Zümre</h1>' + (yonetici() ? bransSecHtml(d) : '') + '<div class="tiles ana-kart" id="tpT"><p class="mut">Yükleniyor...</p></div>';
    bransBagla();
    var et = {};
    if (yonetici()) for (var i = 0; i < TUR_SIRA.length; i++) { var r = await modelGetir(d, TUR_SIRA[i]); et[TUR_SIRA[i]] = r ? (r.kaynak === 'kayit' ? 'Hazır' : 'Eski şablondan') : 'Hazırlanmadı'; }
    $('tpT').innerHTML = TUR_SIRA.map(function (t, i) {
      return '<a class="tile buyuk k' + (i + 1) + '" href="#/evrak/zumre/' + t + '">' + esc(turAd(t)) + (et[t] ? '<small class="etiket kalici">' + esc(et[t]) + '</small>' : '') + '</a>';
    }).join('');
  }

  /* ---------- yönetici: düzenleyici ---------- */
  var M = null;
  function sorunHtml(L, sayi) {
    var h = '<p><b>' + sayi.gundem + ' gündem maddesi, ' + sayi.gorusme + ' görüşme, ' + sayi.karar + ' karar</b></p>';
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
  }
  function denetimCiz() {
    okuForm(); var L = T().denetle(M);
    $('tpDen').innerHTML = sorunHtml(L, { gundem: M.gundem.length, gorusme: M.gorusme.length, karar: M.karar.length });
    return L;
  }
  function gorusmelerCiz() { $('tpGor').innerHTML = M.gorusme.map(gorusmeKart).join('') || '<p class="mut">Görüşme yok.</p>'; }

  async function duzenleyici(t) {
    var d = dersId();
    app.innerHTML = geriHtml('#/evrak/zumre', 'Zümre') + '<h1>' + esc(dersAdi(d)) + ' – ' + esc(turAd(t)) + '</h1>' + bransSecHtml(d) + '<div id="tpIc"><p class="mut">Yükleniyor...</p></div>';
    bransBagla();
    var r = await modelGetir(d, t), not = '';
    if (r) { M = JSON.parse(JSON.stringify(r.model)); not = r.kaynak === 'kayit' ? '' : 'Kayıtlı yapı yok; aşağıdakiler eski Word şablonundan (' + r.ad + ') okundu. Kontrol edip Kaydet.'; }
    else { M = { surum: 1, aile: 'zumre', tur: t, dilekce: T().VARSAYILAN_DILEKCE, gundem: [], gorusme: [], karar: [] }; not = 'Bu toplantının yapısı henüz yok. Word dosyasını yükle ya da örnek taslaktan başla.'; }
    var ic = $('tpIc'); if (!ic) return;
    ic.innerHTML = (not ? '<div class="note">' + esc(not) + '</div>' : '') +
      '<section class="panel"><div class="btns"><label class="btn o" style="cursor:pointer">Word dosyasından oku<input type="file" id="tpDos" accept=".docx" hidden></label>' +
      '<button class="btn x" id="tpOrn">Örnek taslaktan başla</button><a class="btn x" href="#/evrak/zumre/' + t + '/form">Belge oluştur</a></div><div id="tpOkuNot"></div></section>' +
      '<section class="panel"><h2>Dilekçe</h2><textarea id="tpDil" rows="4">' + esc(M.dilekce) + '</textarea>' +
      '<p class="mut" style="font-size:.85em">{{YIL}} {{DONEM}} {{DERS}} {{TARIH}} {{SAAT}} {{YER_DA}} {{OKUL}}</p></section>' +
      '<section class="panel"><h2>Gündem maddeleri</h2><textarea id="tpGun" rows="' + Math.min(24, M.gundem.length + 3) + '">' + esc(T().metin.gundem(M)) + '</textarea></section>' +
      '<section class="panel"><h2>Gündem maddelerinin görüşülmesi</h2><div id="tpGor"></div><div class="btns"><button class="btn x" id="tpGEk">+ Görüşme ekle</button></div>' +
      '<p class="mut" style="font-size:.85em">{{KONUSMACI}} = sıradaki öğretmen (eşit dağıtılır), {{BASKAN}}, {{MUDUR_YRD}}. "• " madde, " | " tablo satırı.</p></section>' +
      '<section class="panel"><h2>Alınan kararlar</h2><textarea id="tpKar" rows="' + Math.min(24, M.karar.length + 4) + '">' + esc(T().metin.karar(M)) + '</textarea></section>' +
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
        var z = await root.JSZip.loadAsync(await f.arrayBuffer()), xml = await z.file('word/document.xml').async('string'), x = T().ayristir(xml, { aile: 'zumre', tur: t });
        yerlestir(x.model, f.name + ' okundu: ' + x.bulunan.gundem + ' gündem, ' + x.bulunan.gorusme + ' görüşme, ' + x.bulunan.karar + ' karar.' + (x.bulunan.dilekce ? '' : ' Dilekçe metni bulunamadı, varsayılan konuldu.'));
      } catch (er) { $('tpOkuNot').innerHTML = '<p class="bad">Dosya okunamadı: ' + esc(er.message) + '</p>'; }
      this.value = '';
    };
    function yerlestir(m, mesaj) {
      M = JSON.parse(JSON.stringify(m)); if (!M.dilekce) M.dilekce = T().VARSAYILAN_DILEKCE;
      $('tpDil').value = M.dilekce; $('tpGun').value = T().metin.gundem(M); $('tpKar').value = T().metin.karar(M);
      $('tpGun').rows = Math.min(24, M.gundem.length + 3); $('tpKar').rows = Math.min(24, M.karar.length + 4);
      gorusmelerCiz(); denetimCiz(); $('tpOkuNot').innerHTML = '<p class="ok">' + esc(mesaj) + ' Kontrol edip Kaydet.</p>';
    }
  }
  async function kaydet(b, d, t) {
    var L = denetimCiz(), h = L.filter(function (s) { return s.tur === 'hata'; });
    if (h.length) { $('tpSon').innerHTML = '<p class="bad">Kaydedilmedi: önce hataları düzelt (' + h.length + ').</p>'; $('tpDen').scrollIntoView({ block: 'start' }); return; }
    b.disabled = true;
    var m = Object.assign({}, M, { surum: 1, aile: 'zumre', tur: t, brans: d, zaman: new Date().toISOString() });
    try { await F.depo.kaydet(anahtar(d, t), m); $('tpSon').innerHTML = F.depo.uyari ? '<p class="bad">' + esc(F.depo.uyari) + '</p>' : '<p class="ok">Kaydedildi. ' + esc(dersAdi(d)) + ' öğretmenleri bu yapıyla belge oluşturur.</p>'; }
    catch (e) { $('tpSon').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
    b.disabled = false;
  }
  function ornekForm(d) {
    var b = (S && S.bilgi) || {};
    return { yil: b.yil || '2026-2027', okul: b.okul || 'Örnek Ortaokulu', ders: dersAdi(d), tarih: bugun(), saat: '14.00', yer: 'Öğretmenler Odası',
      mudur: b.mudur || 'Okul MÜDÜRÜ', mudurYrd: ((BEN && BEN.yardimcilar) || [])[0] || 'Müdür YARDIMCISI', baskan: 'Zümre BAŞKANI', uyeler: ['Birinci ÖĞRETMEN', 'İkinci ÖĞRETMEN', 'Üçüncü ÖĞRETMEN'],
      sinav: { SINAV_1_1: '__.__.____', SINAV_1_2: '__.__.____', SINAV_2_1: '__.__.____', SINAV_2_2: '__.__.____' } };
  }
  async function ornek(b, d, t, pdf) {
    denetimCiz(); b.disabled = true;
    try {
      var r = await uret(M, ornekForm(d), pdf);
      indirBayt(pdf ? r.pdf : r.word, 'Örnek ' + dersAdi(d) + ' ' + turAd(t) + (pdf ? '.pdf' : '.docx'));
    } catch (e) { $('tpSon').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
    b.disabled = false;
  }

  /* ---------- üretim ---------- */
  async function uret(m, f, pdfDe) {
    var P = F.toplantiPdf, olc = P ? await P.olcer() : null;
    var R = T().bloklar(JSON.parse(JSON.stringify(m)), f, olc);
    var word = await T().wordYaz(R.bloklar), pdf = null;
    if (pdfDe !== false && P) pdf = (await P.yaz(R.bloklar)).bayt;
    return { word: word, pdf: pdf, eksik: R.eksik, sayac: R.sayac };
  }
  function indirBayt(b, ad) {
    var pdf = /\.pdf$/i.test(ad), url = URL.createObjectURL(new Blob([b], { type: pdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
    var a = document.createElement('a'); a.href = url; a.download = ad.replace(/[\\/:*?"<>|]+/g, '-'); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function sinavKullanir(m) { return JSON.stringify(m).indexOf('{{SINAV_') >= 0; }

  /* ---------- öğretmen: form ---------- */
  async function formEkrani(t) {
    var d = dersId(), h0 = location.hash, gitti = function () { return location.hash !== h0; };
    app.innerHTML = geriHtml('#/evrak/zumre', 'Zümre') + '<h1>' + esc(turAd(t)) + '</h1><div id="tpIc"><p class="mut">Yükleniyor...</p></div>';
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
      (yrd.length > 1 ? '<label>Müdür yardımcısı <select id="fYrd">' + yrd.map(function (y) { return '<option' + (y === hk.mudurYrd ? ' selected' : '') + '>' + esc(y) + '</option>'; }).join('') + '</select></label>' :
        !yrd.length ? '<label>Müdür yardımcısı <input id="fYrd" value="' + esc(hk.mudurYrd || '') + '"></label>' : '') +
      '</div><label>Zümre öğretmenleri (başkan dışında, her satıra bir ad) <textarea id="fUye" rows="' + Math.max(3, uyeVars.length + 1) + '">' + esc(uyeVars.join('\n')) + '</textarea></label>' +
      (sinavYok ? '<div class="grid2">' + ['SINAV_1_1', 'SINAV_1_2', 'SINAV_2_1', 'SINAV_2_2'].map(function (k) { var p = k.split('_'); return '<label>' + p[1] + '. dönem ' + p[2] + '. sınav tarihleri <input data-sinav="' + k + '" value="' + esc((hk.sinav || {})[k] || '') + '" placeholder="26.10.2026 - 05.11.2026"></label>'; }).join('') + '</div>' : '') +
      '</section><div class="btns"><button class="btn o" id="fKay">' + (F.belgeler ? '💾 Kaydet' : '⬇ Word indir') + '</button></div><div id="fSon"></div>' +
      (F.belgeler ? '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>' : '');
    var filtre = function (k) { return k.aile === 'zumre' && String(k.sablonAd || '').indexOf(turAd(t)) === 0; };
    if (F.belgeler && F.belgeler.kutu) F.belgeler.kutu($('evBel'), filtre, '');
    $('fKay').onclick = async function () {
      var btn = this, son = $('fSon'), hata = [];
      var f = { yil: b.yil || '', okul: b.okul || '', ders: dersAdi(d), tarih: $('fTar').value, saat: $('fSaat').value.trim(), yer: $('fYer').value.trim(),
        mudur: b.mudur || '', mudurYrd: $('fYrd') ? $('fYrd').value.trim() : (yrd[0] || ''), baskan: $('fBsk').value.trim(),
        uyeler: $('fUye').value.split('\n').map(function (s) { return s.replace(/^\s*\d+[.)-]?\s*/, '').trim(); }).filter(Boolean), sinav: {} };
      if (TKV && TKV.SINAV_1_1) Object.keys(TKV).forEach(function (k) { if (/^SINAV_/.test(k)) f.sinav[k] = TKV[k]; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-sinav]'), function (i) { if (i.value.trim()) f.sinav[i.getAttribute('data-sinav')] = i.value.trim(); });
      if (!f.tarih) hata.push('toplantı tarihi'); if (!f.saat) hata.push('saat'); if (!f.yer) hata.push('toplantı yeri'); if (!f.baskan) hata.push('zümre başkanı');
      if (!f.mudurYrd && JSON.stringify(m).indexOf('{{MUDUR_YRD}}') >= 0) hata.push('müdür yardımcısı');
      if (!f.okul) hata.push('okul adı (Bilgilerim)'); if (!f.mudur) hata.push('okul müdürü (Bilgilerim)'); if (!f.yil) hata.push('eğitim yılı');
      if (hata.length) { son.innerHTML = '<p class="bad">Eksik: ' + esc(hata.join(', ')) + '</p>'; return; }
      btn.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
        var R = await uret(m, f);
        if (R.eksik.length) { son.innerHTML = '<p class="bad">Belge oluşturulmadı, doldurulamayan yer: ' + esc(R.eksik.join(', ')) + '</p>'; btn.disabled = false; return; }
        H[d] = { tur: t, tarih: f.tarih, saat: f.saat, yer: f.yer, baskan: f.baskan, uyeler: f.uyeler, mudurYrd: f.mudurYrd, sinav: f.sinav }; hafizaYaz(H);
        var ad = dersAdi(d) + ' ' + turAd(t), dosyaAdi = ad + '.docx';
        if (F.belgeler) {
          var u = await F.belgeler.uretilen({ aile: 'zumre', sablonAd: turAd(t), ad: ad, ders: f.ders, dosyaAdi: dosyaAdi, pdfBayt: R.pdf }, R.word);
          son.innerHTML = u ? '<p class="bad">' + (F.belgeler.uyariHtml ? F.belgeler.uyariHtml(u) : esc(u)) + '</p>' : '<p class="ok">Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.</p>';
          F.belgeler.kutu($('evBel'), filtre, '');
        } else { indirBayt(R.word, dosyaAdi); if (R.pdf) indirBayt(R.pdf, ad + '.pdf'); son.innerHTML = '<p class="ok">İndirildi.</p>'; }
      } catch (e) { son.innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
      btn.disabled = false;
    };
  }

  F.toplantiUI = { render: render, _modelGetir: modelGetir, _uret: uret };
})(typeof window !== 'undefined' ? window : globalThis);
