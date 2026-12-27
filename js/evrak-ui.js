/* Evrak ekranları. Adresler:
   #/evrak                 aileler + nöbet
   #/evrak/<aile>          o ailenin şablonları (yönetici: yükle / adını değiştir / sil)
   #/evrak/<aile>/<id>     şablonu doldur ve Word indir
   #/evrak/nobet           nöbet listesi (şablonsuz)
   Yönetici tüm şablonları yönetir; öğretmen yalnız görebildiklerini doldurur. */
(function (root) {
  'use strict';
  var F = root.FEN, E = F.evrak, KEY = (root.FEN_TEST ? 'test_' : '') + 'fen_evrak_v1';
  var app, S, BEN, kaydetS;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  function hafiza() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) {} }
  // FAZ 6: yöneticinin ana sayfasında evrak kartları doğrudan durur; geri düğmesi oraya döner
  function evrakGeri() { return BEN && BEN.admin ? ['#/ana', 'Ana Sayfa'] : ['#/evrak', 'Evrak']; }
  function yonetici() { return !!(BEN && BEN.admin) || (!BEN && !!S.misafir); } // girişsiz kullanımda şablonlar yalnız bu tarayıcıda
  function ben() { return BEN ? { admin: !!BEN.admin, ders: BEN.ders } : { admin: true, ders: S.bilgi.ders }; }
  // öğretmenin şubeleri; tarayıcıda kalmış eski ölçek seçimi (S.sinifSec) yalnız şubesi hiç yoksa eklenir (öğretmende olmayan 5/B görünüyordu)
  function subeler() { var l = (BEN && BEN.subeler && BEN.subeler.length) ? BEN.subeler.slice() : []; var s = S.sinifSec || S.bilgi.sinif; if (s && !l.length) l.push(s); return l; }
  // FAZ 15: FEN.indir.dosya ("PDF İndir" ile tetiklendiyse aynı Word PDF olarak iner)
  /* Evrak düzeltme turu: evrak kartlarında tek "Kaydet" düğmesi. Belge oluşturulur ve kartın belge listesine (Öğretmen Dosyası) kaydedilir,
     tarayıcıya inmez; PDF/Word indirme listedeki satırdan. Kayıt yeri yoksa (girişsiz) eskisi gibi iner. */
  function kayitVar() { return !!F.belgeler; }
  var KAYDET_DUGME = '💾 Kaydet';
  function bitisYazi(u) { return kayitVar() ? (u ? 'Belge oluşturuldu.' : 'Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.') : 'İndirildi.'; }
  function kdDugme(id, wordYazi) { return '<button class="btn o" id="' + id + '"' + (kayitVar() ? ' data-ikiz="1">' + KAYDET_DUGME : '>' + (wordYazi || '⬇ Word indir')) + '</button>'; }
  function indir(bytes, ad) { if (kayitVar()) return null; return indirHam(bytes, ad); }
  function indirHam(bytes, ad) { if (F.indir) return F.indir.dosya(bytes, ad, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); a.download = F.dosyaAdiUzanti ? F.dosyaAdiUzanti(ad) : ad.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function yilBas() { var m = /(20\d\d)/.exec(S.bilgi.yil || ''); if (m) return +m[1]; var d = new Date(); return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; }
  // Sihirbazdan doldurma ekranına geçerken seçilen sınıf seviyesi (adres değişmesin diye oturumda)
  var SEC = (root.FEN_TEST ? 'test_' : '') + 'fen_evrak_sec';
  function secYaz(id, seviye, ek) { try { sessionStorage.setItem(SEC, JSON.stringify(Object.assign({ id: id, seviye: seviye || '' }, ek || {}))); } catch (e) {} }
  function secOku(id) { try { var x = JSON.parse(sessionStorage.getItem(SEC)); return x && x.id === id ? x : {}; } catch (e) { return {}; } }
  function ROLAD(k) { var m = /^ZUMRE_UYE_(\d+)$/.exec(k); return m ? 'Zümre üyesi ' + m[1] : ({ ZUMRE_BASKANI: 'Zümre başkanı', MUDUR: 'Müdür', MUDUR_YRD: 'Müdür yrd.', OGRETMEN: 'Öğretmen', REHBER: 'Rehber öğretmen' }[k] || k); }
  // Yönetici yüklemesi (tek dosya): ((...)) çevrilir, işaretler sayılır, şablon dizine eklenir. Dönen: rapor satırı (HTML)
  // FAZ 21: iki adım: hazirla (dönüştür + özet) → kaydet. Zümre dönüştürmesinde kaydetmeden önce önizleme gösterilir (onizlemeKutu).
  function uint(buf) { return buf instanceof Uint8Array ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) : buf; }
  async function hamKulup(buf, f, meta) {
    var inc0 = await F.evrakDocx.incele(buf, null, 'kulup'); if (inc0.isaretler.length || inc0.elle) return null; // zaten işaretli taslak
    var c = await F.evrakDocx.kulupCoz(buf), nPlan = Object.keys(c.plan || {}).length;
    if (!c.ad || (!nPlan && !(c.alanlar || []).length && !(c.isbirligi || []).length)) return null;
    // kulübe özgü bölümler kulüp kaydına; belge standart yönetmelik iskeletinden (taslaklar/kulup/kulup-yonetmelik.docx) üretilir
    var KL = await F.kulupler.liste(), var_ = KL.filter(function (k) { return k.ad.toLocaleLowerCase('tr') === c.ad.toLocaleLowerCase('tr'); })[0], uy = '';
    var veri = { plan: c.plan, alanlar: c.alanlar, isbirligi: c.isbirligi || [], kaynak: f.name };
    if (var_) uy = await F.kulupler.guncelle(var_.id, veri); else { var r = await F.kulupler.ekle(Object.assign({ ad: c.ad }, veri)); uy = r.uyari || ''; }
    var L = await F.sablonlar.liste(), std = L.filter(function (s) { return s.aile === 'kulup' && E.evrakTur(s, 'kulup') === 'yonetmelik'; })[0], sn = '';
    if (!std) {
      var rs = await fetch(location.origin + location.pathname.replace(/(test\/)?[^/]*$/, '') + 'taslaklar/kulup/kulup-yonetmelik.docx', { cache: 'no-store' });
      if (!rs.ok) throw new Error('Standart kulüp yönetmeliği iskeleti okunamadı (' + rs.status + ').');
      var sr = await F.sablonlar.ekle(await rs.arrayBuffer(), Object.assign({}, meta, { ad: 'Kulüp yönetmeliği', dosyaAdi: 'kulup-yonetmelik.docx', tur: 'yonetmelik', sinif: '' }));
      sn = ' · standart yönetmelik şablonu eklendi' + (sr.uyari ? ' <span class="bad">' + esc(sr.uyari) + '</span>' : '');
    }
    return '<div class="ok">✓ ' + esc(f.name) + ' · ham kulüp dosyası tanındı: <b>' + esc(c.ad) + ' Kulübü</b> ' + (var_ ? 'güncellendi' : 'eklendi') + ' (' + planOzet(veri) + '). ' +
      'Belgeler sistemdeki standart yönetmelik iskeletiyle (sayfa düzeni, tablolar, görev ve öğrenci listesi, imzalar) üretilir; kulüp adı, okul, müdür, öğretmen, tarih ve yıl öğretmenin formundan dolar. Ham dosya şablon olarak kaydedilmedi.' + sn + (uy ? ' <span class="bad">' + esc(uy) + '</span>' : '') + '</div>';
  }
  async function sablonHazirla(f, meta) {
    meta = Object.assign({}, meta); var donustur = !!meta.donustur; delete meta.donustur;
    if (!/\.docx$/i.test(f.name)) throw new Error('Yalnız Word (.docx) yüklenir.');
    var buf = await f.arrayBuffer(), not = [], on = null;
    if (meta.aile === 'kulup') { var hk = await hamKulup(buf, f, meta); if (hk) return { bitti: hk }; var i0 = await F.evrakDocx.incele(buf, null, 'kulup'); if (!i0.isaretler.length && !i0.elle) donustur = true; }
    // başka okulun/branşın/kulübün dosyası: önce okul, tarih, ad, branş, kulüp adı otomatik işaretlenir (js/donustur.js)
    if (donustur) {
      var dn = await F.evrakDocx.donustur(buf, { aile: meta.aile, tur: meta.tur || E.evrakTur({ ad: f.name }, meta.aile) });
      if (dn.bytes) buf = dn.bytes;
      var rl = Object.keys(dn.roller).map(function (a) { return esc(a) + ' → ' + esc(ROLAD(dn.roller[a])); });
      not.push('dönüştürüldü: ' + Object.keys(dn.sayac).length + ' çeşit işaret' + (dn.brans ? ' · branş "' + esc(dn.brans) + '" → Ders' : '') + (dn.kulupAd ? ' · kulüp "' + esc(dn.kulupAd) + '" → Kulüp adı' : '') + (rl.length ? ' · imzalar: ' + rl.join(', ') : ' · <span class="bad">imzada ad bulunamadı</span>'));
      on = { sayac: dn.sayac, silinen: dn.silinen || [], roller: rl, brans: dn.brans };
    }
    var inc = await F.evrakDocx.incele(buf, null, meta.aile);
    if (inc.elle) { var c = await F.evrakDocx.elleCevir(buf); if (c.bytes) buf = c.bytes; not.push(Object.keys(c.sayac).length + ' işaret çevrildi'); if (c.cozulmeyen.length) not.push('<span class="bad">çözülemeyen: ' + esc(c.cozulmeyen.join(' | ')) + '</span>'); if (!c.bicimAyni) not.push('<span class="bad">biçim farkı!</span>'); inc = await F.evrakDocx.incele(buf, null, meta.aile); }
    if (!inc.isaretler.length) not.push('<span class="bad">hiç işaret yok: olduğu gibi iner</span>');
    if ((inc.bozuk || []).length) not.push('<span class="bad">bozuk yazılmış işaret: ' + esc(inc.bozuk.join(' ')) + ' (Word\'de {{ANAHTAR}} ya da ((Ad)) olarak düzeltip yeniden yükleyin; düzeltilmezse bu şablondan dosya üretilmez)</span>');
    if (on) on.isaretler = inc.isaretler;
    var zy = null; if (meta.aile === 'zumre' && F.zumre && root.JSZip) { try { zy = await zumreYapi(buf); } catch (e) { not.push('<span class="bad">zümre yapısı okunamadı: ' + esc(e.message) + '</span>'); } }
    return { f: f, meta: meta, buf: uint(buf), not: not, inc: inc, onizleme: on, zumre: zy };
  }
  async function sablonKaydet(h) {
    var zo = h.zumre && h.zumre.oz ? { gundem: h.zumre.y.gundem.length, gorusme: h.zumre.y.gorusme.length, karar: h.zumre.y.karar.length } : null;
    var r = await F.sablonlar.ekle(h.buf, Object.assign({ ad: h.f.name.replace(/\.docx$/i, '').replace(/_+/g, ' ').trim(), dosyaAdi: h.f.name }, h.meta, zo ? { zumreOzet: zo } : {})), not = h.not.slice();
    if (zo) { not.unshift('<b>' + esc(h.zumre.oz.metin) + '</b>'); h.zumre.oz.hata.concat(h.zumre.oz.uyari).forEach(function (s) { not.push('<span class="bad">' + esc(s.mesaj) + '</span>'); }); }
    if (r.uyari) not.push('<span class="bad">' + esc(r.uyari) + '</span>');
    if (h.inc.tablolar && h.inc.tablolar.length && h.meta.aile !== 'zumre') not.push('koddan dolan tablo: ' + h.inc.tablolar.map(function (t) { return TAD[t]; }).join(', '));
    return '<div class="ok">✓ ' + esc(h.f.name) + ' · ' + h.inc.isaretler.length + ' çeşit işaret' + (h.inc.konusmaci ? ' · ' + h.inc.konusmaci + ' konuşmacı yeri' : '') + (not.length ? ' · ' + not.join(' · ') : '') + '</div>';
  }
  async function sablonYukle(f, meta) {
    try { var h = await sablonHazirla(f, meta); return h.bitti || await sablonKaydet(h); }
    catch (e) { return '<div class="bad">✗ ' + esc(f.name) + ': ' + esc(e.message) + '</div>'; }
  }
  // Dönüştürülen zümre şablonunun önizlemesi: eklenen işaretler, temizlenen bloklar; Kaydet / Vazgeç. el: kutu, bitince(html)
  /* 2c: zümre yapısı (gündem / görüşme / karar) yüklemede özetlenir; bulunamayan bölüm için yalnız o bölüme toplu yapıştırma kutusu */
  var ZBOL = { gundem: 'Gündem maddeleri', gorusme: 'Gündem maddelerinin görüşülmesi', karar: 'Alınan kararlar' };
  async function zumreYapi(buf) {
    var z = await root.JSZip.loadAsync(buf), xml = await z.file('word/document.xml').async('string'), y = F.zumre.coz(xml);
    return { y: y, oz: F.zumre.ozet(y) };
  }
  function zumreHtml(Z) {
    var oz = Z.oz;
    return '<div class="zumre-ozet"><p><b>' + esc(oz.metin) + '</b>' + (Z.y.gundemBloklari.length > 1 ? ' <span class="mut">(gündem listeleri: ' + Z.y.gundemBloklari.join(' / ') + ')</span>' : '') + '</p>' +
      oz.hata.map(function (s) { return '<p class="bad">✗ ' + esc(ZBOL[s.bolum]) + ': ' + esc(s.mesaj) + '</p>'; }).join('') +
      oz.uyari.map(function (s) { return '<p class="note">⚠ ' + esc(s.mesaj) + '</p>'; }).join('') +
      oz.bilgi.map(function (s) { return '<p class="mut">' + esc(s.mesaj) + '</p>'; }).join('') +
      oz.basarisiz.map(function (b) { return '<label>' + esc(ZBOL[b]) + ' — toplu yapıştır (her madde numarayla başlasın: "1. ...", "2. ..."' + (b === 'gorusme' ? '; numarasız satırlar maddenin görüşme metni olur' : '') + ')<textarea data-zyap="' + b + '" rows="6" style="width:100%"></textarea></label>'; }).join('') + '</div>';
  }
  // Kaydet'ten önce: yapıştırılan bölümleri dosyaya yazar (başlık yoksa hata)
  async function zumreUygula(el, h) {
    var alan = el.querySelectorAll('[data-zyap]'), dolu = Array.prototype.filter.call(alan, function (t) { return t.value.trim(); }); if (!dolu.length) return;
    var z = await root.JSZip.loadAsync(h.buf), xml = await z.file('word/document.xml').async('string');
    dolu.forEach(function (t) { xml = F.zumre.yapistir(xml, t.getAttribute('data-zyap'), t.value).xml; });
    z.file('word/document.xml', xml); h.buf = await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    h.zumre = F.zumre ? { y: F.zumre.coz(xml), oz: null } : null; if (h.zumre) h.zumre.oz = F.zumre.ozet(h.zumre.y);
  }
  function onizlemeKutu(el, h, bitince) {
    var o = h.onizleme, top = o ? Object.keys(o.sayac).reduce(function (t, k) { return t + o.sayac[k]; }, 0) : 0;
    el.innerHTML = '<div class="panel onizleme" style="border:2px solid #1e4e8c"><h3 style="margin-top:0">' + (o ? 'Dönüştürülen Şablon Önizlemesi' : 'Zümre şablonu') + ' · ' + esc(h.f.name) + '</h3>' +
      (h.zumre ? zumreHtml(h.zumre) : '') + (o ?
      '<p><b>' + top + '</b> yer tutucu eklendi (' + Object.keys(o.sayac).length + ' çeşit): ' + Object.keys(o.sayac).map(function (k) { return '<code>' + esc(k === 'SINAV' ? 'SINAV_d_n' : k) + '</code> ×' + o.sayac[k]; }).join(', ') + '</p>' +
      '<p><b>' + o.silinen.length + '</b> gereksiz blok temizlendi' + (o.silinen.length ? ':</p><ul style="margin-top:0">' + o.silinen.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '.</p>') +
      (o.brans ? '<p>Branş: <b>' + esc(o.brans) + '</b> → Ders</p>' : '') + (o.roller.length ? '<p>İmzalar: ' + o.roller.join(', ') + '</p>' : '<p class="bad">İmzada ad bulunamadı.</p>') : '') +
      '<p class="mut">Şablondaki işaretler: ' + h.inc.isaretler.map(function (x) { return esc(x.anahtar); }).join(', ') + '</p>' + (h.not.length > (o ? 1 : 0) ? '<p>' + h.not.slice(o ? 1 : 0).join(' · ') + '</p>' : '') +
      '<div class="btns"><button class="btn o" type="button" data-onk="1">Kaydet</button><button class="btn x" type="button" data-onv="1">Vazgeç</button></div></div>';
    el.querySelector('[data-onk]').onclick = async function () { this.disabled = true; this.textContent = 'Kaydediliyor...'; var r; try { await zumreUygula(el, h); r = await sablonKaydet(h); } catch (e) { this.disabled = false; this.textContent = 'Kaydet'; var hp = document.createElement('p'); hp.className = 'bad'; hp.textContent = e.message; el.querySelector('.onizleme').appendChild(hp); return; } el.innerHTML = r; if (bitince) bitince(r); };
    el.querySelector('[data-onv]').onclick = function () { el.innerHTML = '<p class="mut">Vazgeçildi; şablon kaydedilmedi.</p>'; };
  }
  // tek dosya: zümre dönüştürmesinde önizleme, diğerlerinde doğrudan kayıt. Dönen: Promise (önizleme açıldıysa 'onizleme')
  async function sablonYukleOnizle(f, meta, el, bitince) {
    try {
      var h = await sablonHazirla(f, meta); if (h.bitti) { el.innerHTML = h.bitti; if (bitince) bitince(h.bitti); return; }
      if (h.meta.aile === 'zumre' && (h.onizleme || (h.zumre && h.zumre.oz.basarisiz.length))) { onizlemeKutu(el, h, bitince); return 'onizleme'; }
      var r = await sablonKaydet(h); el.innerHTML = r; if (bitince) bitince(r);
    } catch (e) { el.innerHTML = '<div class="bad">✗ ' + esc(f.name) + ': ' + esc(e.message) + '</div>'; }
  }
  async function render(el, ctx, args) {
    app = el; S = ctx.S; BEN = ctx.BEN; kaydetS = ctx.save || function () {};
    var a = args[0];
    if (!a) return ana();
    if (a === 'nobet') return nobet();
    if (a === 'oturma') return oturma();
    if (a === 'secim') return secim();
    if (a === 'belirli' && F.belirliGun && F.toplanti) return F.belirliGun.render(el, ctx, args.slice(1), { subeler: subeler, ogrenciler: ogrenciler });
    if (a === 'degerler' && F.degerler && F.toplanti) return F.degerler.render(el, ctx, args.slice(1), { subeler: subeler, ayHaftalari: function (ay) { return ayHaftalari((subeler()[0] || ''), ay); } });
    if ((a === 'idari' || a === 'dosya' || a === 'eba') && F.dosyaUI) return F.dosyaUI.render(el, ctx, args);
    // FAZ 7: yıllık plan, BEP planı ve DYK yıllık planı şablonsuz (çerçeveden koddan)
    if (a === 'yillik') return yillikEkrani(args[1] === 'sinif' ? args[2] : '');
    if ((a === 'bep' || a === 'dyk') && args[1] === 'oto') return planEkrani(a);
    // Zümre: yeni toplantı sistemi (belge yapısı koddan; toplanti-ui.js)
    if (a === 'zumre' && F.toplantiUI && F.toplanti) return F.toplantiUI.render(el, ctx, args.slice(1), { aile: 'zumre', geri: evrakGeri, arkadaslar: bransArkadaslari, YERLER: YERLER });
    /* ŞÖK de yeni toplantı sisteminde (belge koddan): şube, öğrenciler ve rehber öğretmen sistemden */
    if (a === 'sok' && F.toplantiUI && F.toplanti) return F.toplantiUI.render(el, ctx, args.slice(1), { aile: 'sok', geri: function () { return ['#/evrak/rehberlik', 'Rehberlik']; }, subeler: subeler, ogrenciler: ogrenciler, YERLER: YERLER });
    if (!E.aile(a)) { location.hash = '#/evrak'; return; }
    if (args[1] === 'sinif' && SIHIR[a]) return sinifIleAc(a, args[2]); // sınıf kartından: #/evrak/yillik/sinif/5
    if (args[1]) return doldurEkrani(a, args[1]);
    return aileEkrani(a);
  }

  /* ---------- ana ---------- */
  // FAZ 5: ŞÖK ayrı kart değil, Rehberlik (sınıf) içinde. Her kart kendi rengiyle.
  var KARTLAR = ['rehberlik', 'zumre', 'kulup', 'bep', 'dyk'], KRENK = { rehberlik: 'k1', zumre: 'k2', kulup: 'k3', bep: 'k4', dyk: 'k6' };
  var KACIK = { rehberlik: 'Planlar, raporlar, ŞÖK, oturma planı, seçim tutanakları, nöbet listesi',zumre: 'Dönem başı ve sene sonu zümre tutanakları', kulup: 'Yönetmelik, yıllık plan, dönem/sene sonu ve aylık raporlar',
    bep: 'BEP planı, 1. ve 2. dönem değerlendirme raporları', dyk: 'Yıllık plan, dönem ve aylık raporlar' };
  async function ana() {
    // İdari İşlemler ve Öğretmen Dosyası ana sayfada; yıllık/aylık plan ve "diğer" kartı yok (yıllık plan branş akışında, yönetici Branşlar'dan yönetir)
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/ana">← Ana Sayfa</a></div><h1>Evrak</h1>' +
      '<div class="tiles ana-kart" id="evA"><p class="mut">Yükleniyor...</p></div>';
    $('evA').innerHTML = kartlarHtml();
  }
  // Evrak kartları (FAZ 6: yönetici ana sayfasında da doğrudan bunlar gösterilir). Ana ekrandan girince sihirbaz seçimleri baştan.
  function kartlarHtml() {
    try { Object.keys(SIHIR).forEach(function (k) { sessionStorage.removeItem(SIH_KEY + k); }); } catch (e) {}
    var A = E.AILELER.filter(function (a) { return KARTLAR.indexOf(a.id) >= 0; });
    // FAZ 7: Yıllık Plan kartı yalnız öğretmende (yönetici Branşlar > Yıllık Plan'dan)
    var ogr = BEN && !BEN.admin;
    var yil = ogr ? '<a class="tile buyuk k3" href="#/evrak/yillik">Yıllık Plan<small>Ders yıllık planı: sınıfı seç, çerçeveden Excel</small></a>' : '';
    // FAZ 12: Günlük Plan ve Ders İçi Katılım öğretmenin ana sayfasından buraya taşındı (yönetici ana sayfasında "Diğer" altında duruyor);
    //         Nöbet listesi ayrı kart değil, Rehberlik (sınıf) sihirbazında
    var ek = ogr ? '<a class="tile buyuk k5" href="#/gunluk">Günlük Plan<small>Haftayı seç, Word olarak indir</small></a>' +
      '<a class="tile buyuk k2" href="#/notlar">Ders İçi Katılım ve Proje Ölçekleri<small>E-okul notlarını yapıştır, ölçekleri indir</small></a>' : '';
    return yil + ek + A.map(function (a) {
      return '<a class="tile buyuk ' + KRENK[a.id] + '" href="#/evrak/' + a.id + '">' + esc(a.ad) + '<small>' + esc(KACIK[a.id] || a.aciklama) + '</small></a>';
    }).join('') + (F.belirliGun ? '<a class="tile buyuk k5" href="#/evrak/belirli">Belirli Gün ve Haftalar</a>' : '') + (F.degerler ? '<a class="tile buyuk k4" href="#/evrak/degerler">Değerler Eğitimi</a>' : ''); // EBA sınav raporu yüklemesi İdari İşlemler sayfasında
  }
  // "Oluşturulan Belgelerim" paneli (Öğretmen Dosyası'ndaki kayıtlardan bu karta ait olanlar)
  // 3: genel "Oluşturulan Belgelerim" yok; formun sayfasında yalnız o karta ait belgeler (başlıksız, kartın parçası)
  function ayTarihten(t) {
    var m = /(\d{1,2})[./-](\d{1,2})[./-](\d{4})/.exec(t || '') || /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t || ''), ay;
    if (!m) return ''; ay = m[3].length === 4 ? +m[2] : +m[2];
    return ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][ay] || '';
  }
  function belgelerimHtml() { return '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>'; }
  function belgelerim(ailer, sab) {
    ailer = [].concat(ailer); var sa = sab && sab.ad ? String(sab.ad).toLocaleLowerCase('tr') : '';
    // şablon adı taşımayan eski kayıtlar belge adından: "5/A Rehberlik Sene Başı Çalışma Planı" ⊃ "rehberlik sene başı çalışma planı"
    var sb = ''; try { sb = sab && sab.id ? belgeBaslik(ailer[0], sab, '', null).toLocaleLowerCase('tr').replace(/^kulüp\s+/, '') : ''; } catch (e) {}
    // şablon sayfasında yalnız o şablondan üretilenler (sablonAd = şablon adı [+ ay])
    if (F.belgeler && F.belgeler.kutu) F.belgeler.kutu($('evBel'), function (k) {
      if (ailer.indexOf(k.aile) < 0) return false; if (!sa) return true;
      return k.sablonAd ? String(k.sablonAd).toLocaleLowerCase('tr').indexOf(sa) === 0 : !!sb && String(k.ad || '').toLocaleLowerCase('tr').indexOf(sb) >= 0;
    });
    else if ($('evBel')) $('evBel').textContent = 'Belgeler okunamadı.';
  }

  /* ---------- aile ---------- */
  /* ---------- sihirbaz: rehberlik, ŞÖK, zümre, yıllık plan (şablon listesi yerine adım adım seçim) ---------- */
  var TOPLANTI = [['1b', '1. Dönem Başı'], ['2b', '2. Dönem Başı'], ['ys', 'Yıl Sonu']];
  /* FAZ 5: her adım büyük kartlarla. turler: [kimlik, kart adı, (rehberlikte) kategori]. katlar: [kimlik, ad, açıklama, (varsa) gidilecek adres] */
  var SIHIR = {
    rehberlik: { adimlar: ['kat', 'tur'], // sınıf seviyesi formdaki Sınıf / şube seçiminden
      katlar: [['plan', 'Planlar', 'Sene başı çalışma planı'], ['rapor', 'Raporlar', '1. dönem sonu, yıl sonu, aylık faaliyet'], ['sok', 'ŞÖK', 'Şube öğretmenler kurulu tutanakları', '#/evrak/sok'],
        ['oturma', 'Oturma Planı', 'Sınıfın oturma düzeni (Word)', '#/evrak/oturma'], ['secim', 'Seçim / Tutanak İşlemleri', 'Sınıf başkanı, başkan yardımcısı, temsilci seçimi', '#/evrak/secim'],
        ['nobet', 'Nöbet Listesi', 'Şubenin öğrencileri, çerçevedeki tatiller', '#/evrak/nobet']], // FAZ 12: nöbet Evrak ana kartından buraya taşındı
      turler: [['senebasi', 'Sene Başı Çalışma Planı', 'plan'], ['donem', '1. Dönem Sonu Raporu', 'rapor'], ['yilsonu', 'Yıl Sonu Faaliyet Raporu', 'rapor'], ['aylik', 'Aylık Faaliyet Raporu', 'rapor'],
        ['eba', 'EBA Sınav Raporu', 'rapor', '#/evrak/eba']] }, // 9: EBA sınav raporu (PDF yükleme) Raporlar kartında
    sok: { adimlar: ['tur'], turler: [['1b', '1. Dönem Başı ŞÖK Tutanağı'], ['2b', '2. Dönem Başı ŞÖK Tutanağı'], ['ys', 'Yıl Sonu ŞÖK Tutanağı']] },
    zumre: { adimlar: ['tur'], turler: [['1b', '1. Dönem Başı (Sene Başı) Zümre Tutanağı'], ['2b', '2. Dönem Başı Zümre Tutanağı'], ['ys', 'Sene Sonu (Yıl Sonu) Zümre Tutanağı']] },
    yillik: { adimlar: ['sinif'] },
    // Kulüp: kayıtlı kulüp -> evrak türü (yalnız Yönetmelik'te öğrenci/görev seçimi açılır)
    kulup: { adimlar: ['kulup', 'tur'], turler: [['yonetmelik', 'Yönetmelik'], ['yillik', 'Yıllık (Sene Başı) Plan'], ['donem', '1. Dönem Sonu Raporu'], ['yilsonu', 'Sene Sonu Raporu'], ['aylik', 'Aylık Faaliyet Raporu']] },
    // BEP: evrak türü; doldurma ekranında Sınıf -> Şube -> Öğrenci, hedefler çerçeveden
    bep: { adimlar: ['tur'], turler: [['plan', 'BEP Planı'], ['1', '1. Dönem Değerlendirme Raporu'], ['2', '2. Dönem Değerlendirme Raporu']] },
    dyk: { adimlar: ['tur'], turler: [['yillik', 'Yıllık Plan'], ['1', '1. Dönem Raporu'], ['2', '2. Dönem Raporu'], ['aylik', 'Aylık Rapor']] }
  };
  // 3: üretilen belge (b) hangi karta ait? adim 'kat' (rehberlik kategorisi) ya da 'tur' (evrak türü)
  function kartaAit(aid, adim, deger, b, kulupAdi) {
    if (b.tur === 'eba') return aid === 'rehberlik' && (deger === 'rapor' || deger === 'eba');
    var tAd = { ad: ((b.sablonAd || '') + ' ' + (b.ad || '')).trim() }; // şablon adı kısa/teknik olabilir ("rehberlik 5 sene basi"): belge adı da bakılır
    if (aid === 'rehberlik' && adim === 'kat') {
      if (deger === 'sok' || deger === 'oturma' || deger === 'secim' || deger === 'nobet') return b.aile === deger;
      if (b.aile !== 'rehberlik') return false;
      var t = E.evrakTur(tAd, 'rehberlik');
      return deger === 'plan' ? t === 'senebasi' : t !== 'senebasi';
    }
    if (b.aile !== aid) return false;
    if (aid === 'kulup' && kulupAdi && String(b.ad || '').toLocaleLowerCase('tr').indexOf(kulupAdi) < 0) return false;
    return E.evrakTur(tAd, aid) === deger;
  }
  var OTO = { bep: 'plan', dyk: 'yillik' }; // şablon istemeyen türler (yönetici yükleme türü listesinde de yok)
  function turEtiket(aid) { return aid === 'zumre' || aid === 'sok' ? 'Toplantı' : 'Evrak türü'; }
  var SIH_KEY = (root.FEN_TEST ? 'test_' : '') + 'fen_evrak_sih_';
  // KL: kulüp listesi (yalnız kulüp ailesinde)
  function sihirbaz(aid, L, KL) {
    var Z = SIHIR[aid], st = {}, kutu = $('evSih'), H = hafiza(); KL = KL || [];
    // geri dönüldüğünde son adım dışındaki seçimler korunur (son adım şablonu yeniden açmasın)
    try { var es = JSON.parse(sessionStorage.getItem(SIH_KEY + aid) || '{}'), son = null; Z.adimlar.forEach(function (k) { if (es[k]) son = k; }); Z.adimlar.forEach(function (k) { if (es[k] && k !== son) st[k] = es[k]; }); } catch (e) {}
    if (aid === 'kulup' && H.ortak && KL.some(function (k) { return k.id === H.ortak.kulupId; })) st.kulup = H.ortak.kulupId; // öğretmenin kayıtlı kulübü
    var ADI = { sinif: 'Sınıf', tur: turEtiket(aid), kulup: 'Kulüp', kat: 'Bölüm' };
    function turlar() { return Z.turler.filter(function (t) { return !Z.katlar || t[2] === st.kat; }); }
    if (Z.katlar && st.kat && !st.tur && turlar().length === 1) delete st.kat; // geri dönünce tek türlü bölüm yeniden kendiliğinden açılmasın
    function etiket(k) {
      if (k === 'sinif') return st.sinif + '. sınıf';
      if (k === 'kulup') return ((KL.filter(function (x) { return x.id === st.kulup; })[0] || {}).ad || '') + ' Kulübü';
      if (k === 'kat') return (Z.katlar.filter(function (t) { return t[0] === st.kat; })[0] || [])[1];
      return (Z.turler.filter(function (t) { return t[0] === st.tur; })[0] || [])[1];
    }
    function git(s) {
      if (st.kulup) { var h2 = hafiza(); h2.ortak = h2.ortak || {}; h2.ortak.kulupId = st.kulup; hafizaYaz(h2); }
      try { sessionStorage.setItem(SIH_KEY + aid, JSON.stringify(st)); } catch (e) {}
      secYaz(s.id, st.sinif, st.kulup ? { kulup: st.kulup } : null); location.hash = '#/evrak/' + aid + '/' + s.id;
    }
    function kart(veri, i, aciklama) { return '<button class="tile buyuk k' + (i % 6 + 1) + '" type="button" ' + veri + '>' + aciklama + '</button>'; }
    function ciz() {
      var h = '', yol = '', i;
      for (i = 0; i < Z.adimlar.length; i++) {
        var k = Z.adimlar[i];
        /* kulüp: tek kulüp varsa kendiliğinden; seçili kulüp çip değil seçim kutusu (değiştir / yeni / sil aynı yerde) */
        if (k === 'kulup' && !st.kulup && KL.length === 1 && !yonetici()) { st.kulup = KL[0].id; var h5 = hafiza(); h5.ortak = h5.ortak || {}; h5.ortak.kulupId = st.kulup; hafizaYaz(h5); }
        if (k === 'kulup' && st.kulup) { var sK = KL.filter(function (x) { return x.id === st.kulup; })[0] || {};
          yol += '<label class="kulup-sec">Kulüp <select id="evKulSec">' + KL.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === st.kulup ? ' selected' : '') + '>' + esc(x.ad) + ' Kulübü</option>'; }).join('') +
            '</select></label>' + /* kulüp oluşturma yalnız yöneticide */
            (sK.kendi ? '<button class="kulup-sil" type="button" data-kulsil="' + esc(sK.id) + '">Kulübü sil</button>' : '');
          continue; }
        if (st[k]) { yol += '<a href="#" data-geri="' + k + '" title="Değiştir">' + esc(etiket(k)) + '</a>'; continue; }
        if (k === 'tur' && turlar().length === 1) { st.tur = turlar()[0][0]; yol += '<a href="#" data-geri="' + k + '" title="Değiştir">' + esc(etiket(k)) + '</a>'; continue; }
        var sec = k === 'sinif' ? ['5', '6', '7', '8'].map(function (n) { return [n, n + '. Sınıf']; }) : k === 'kulup' ? KL.map(function (x) { return [x.id, x.ad + ' Kulübü']; }) : k === 'kat' ? Z.katlar : turlar();
        var kartli = false; /* kural 3: belgeler kartın dışında listelenmez; yalnız kartın içindeki "Bu karttaki belgeler" alanında */
        h += '<h3 style="margin:6px 0 8px">' + ADI[k] + ' seç</h3>' + (sec.length ? '<div class="' + (kartli ? 'bkartlar' : 'tiles') + '">' + sec.map(function (x, j) {
          var bas = x[3] ? '<a class="tile buyuk k' + (j % 6 + 1) + '" href="' + x[3] + '">' + esc(x[1]) + (x[2] ? '<small>' + esc(x[2]) + '</small>' : '') + '</a>'
            : kart('data-' + k + '="' + esc(x[0]) + '"', j, esc(x[1]) + (x[2] && k === 'kat' ? '<small>' + esc(x[2]) + '</small>' : ''));
          if (!kartli) return bas;
          return '<section class="bkart">' + bas + '<div class="bkart-liste" data-bk="' + esc(k + ':' + x[0]) + '"></div></section>';
        }).join('') + '</div>'
          : '<p class="bad">' + (k === 'kulup' ? (yonetici() ? 'Henüz kulüp yok: aşağıdaki "Kulüpler" bölümünden ekle.' : 'Yönetici henüz kulüp eklemedi.') : 'Seçenek yok.') + '</p>');
        if (k === 'kulup' && !yonetici()) { var kendiK = KL.filter(function (x) { return x.kendi; }); /* öğretmenin kendi açtığı kulüpler silinebilir */
          if (kendiK.length) h += '<p class="kendi-kulup" style="margin:10px 0 0">Açtığın kulüpler: ' + kendiK.map(function (x) { return esc(x.ad) + ' <button class="kulup-sil" type="button" data-kulsil="' + esc(x.id) + '">Sil</button>'; }).join(' · ') + '</p>'; }
        break;
      }
      if (i === Z.adimlar.length && OTO[aid] === st.tur) { // FAZ 7: BEP planı / DYK yıllık planı şablonsuz
        try { sessionStorage.setItem(SIH_KEY + aid, JSON.stringify(st)); } catch (e) {}
        kutu.innerHTML = (yol ? '<div class="adim-yol">' + yol + '</div>' : '') + '<p class="mut">Açılıyor...</p>'; location.hash = '#/evrak/' + aid + '/oto'; return;
      }
      if (i === Z.adimlar.length) {
        var C = E.sihirbazSec(L, aid, st.tur || '', st.sinif || '');
        // sınıf adımı yok: öğretmenin ilk şubesinin seviyesindeki şablon (yoksa genel, yoksa en küçük seviye); formda şube değişince seviyesi değişir
        if (C.length > 1 && Z.adimlar.indexOf('sinif') < 0) { var gs = subeler().map(function (x) { return x.charAt(0); }).concat(['5', '6', '7', '8']), sv = null;
          for (var gi = 0; gi < gs.length && !sv; gi++) { var c2 = E.sihirbazSec(L, aid, st.tur || '', gs[gi]); if (c2.length === 1) { sv = c2[0]; st.sinif = gs[gi]; } }
          if (sv) C = [sv]; }
        if (C.length === 1) { h += '<p class="mut">Şablon açılıyor...</p>'; kutu.innerHTML = (yol ? '<div class="adim-yol">' + yol + '</div>' : '') + h; return git(C[0]); }
        h += C.length ? '<h3 style="margin:6px 0 8px">Şablon seç</h3><div class="tiles">' + C.map(function (s, j) { return kart('data-sab="' + esc(s.id) + '"', j, esc(s.ad)); }).join('') + '</div>'
          : '<p class="bad">Bu seçim için yönetici henüz şablon yüklemedi.</p>';
      }
      kutu.innerHTML = (yol ? '<div class="adim-yol">' + yol + '</div>' : '') + h;
      kartListeleri();
    }
    /* 1: öğretmen kulübü: yalnız ad + yıllık çalışma planı (Word). Plan ay ay çıkarılır; yönetmelikteki yıllık çalışma tablosu ve
       dönem/yıl sonu/aylık raporların faaliyetleri bu plandan ilgili aylara göre dolar. Belge taslakları bütün kulüplerde ortak. */
    function yeniKulupFormu() {
      kutu.innerHTML = '<h3 style="margin:6px 0 8px">Yeni kulüp</h3><div class="grid2"><label>Kulüp adı (sonuna "Kulübü" yazma)<input id="ykA" placeholder="Gezi"></label>' +
        '<label>Yıllık çalışma planı (.docx)<input id="ykF" type="file" accept=".docx"></label></div>' +
        '<div class="btns"><button class="btn o" type="button" id="ykK">Kulübü oluştur</button><button class="btn x" type="button" id="ykV">Vazgeç</button></div><div id="ykD"></div>';
      $('ykV').onclick = function () { ciz(); };
      $('ykF').onchange = async function () { var f = this.files && this.files[0]; if (!f || $('ykA').value.trim()) return; try { var c = await kulupDosyaOku(f); if (c.ad) $('ykA').value = c.ad; } catch (x) {} };
      $('ykK').onclick = async function () {
        var d = $('ykD'), f = ($('ykF').files || [])[0], ad = $('ykA').value.trim(), b = this; d.className = 'bad';
        if (!ad && !f) { d.textContent = 'Kulüp adını yaz ve planı seç.'; return; }
        if (!f) { d.textContent = 'Yıllık çalışma planını (.docx) seç: yönetmelik ve raporlar ondan dolar.'; return; }
        b.disabled = true; d.className = 'mut'; d.textContent = 'Plan okunuyor...';
        try {
          var c = await kulupDosyaOku(f); ad = ad || c.ad; if (!ad) throw new Error('Kulüp adını yaz.');
          var r = await F.kulupler.ekle({ ad: ad, plan: c.plan, alanlar: c.alanlar, isbirligi: c.isbirligi || [], kaynak: f.name });
          KL.push(r.kulup); st.kulup = r.kulup.id; try { sessionStorage.setItem(SIH_KEY + aid, JSON.stringify(st)); } catch (x) {}
          ciz(); if (r.uyari) { var p = document.createElement('p'); p.className = 'bad'; p.innerHTML = F.belgeler ? F.belgeler.uyariHtml(r.uyari) : esc(r.uyari); kutu.prepend(p); }
          var ok = document.createElement('p'); ok.className = 'ok'; ok.innerHTML = '✓ ' + esc(ad) + ' Kulübü oluşturuldu · ' + planOzet(c); kutu.prepend(ok);
        } catch (x) { d.className = 'bad'; d.textContent = x.message; b.disabled = false; }
      };
    }
    // her kartın altına o karta ait üretilmiş belgeler (Sil yalnız burada ve formun kendi sayfasında)
    function kartListeleri() {
      if (!F.belgeler || !F.belgeler.kutu) return;
      var kAdi = st.kulup ? String((KL.filter(function (x) { return x.id === st.kulup; })[0] || {}).ad || '').toLocaleLowerCase('tr') : '';
      kutu.querySelectorAll('[data-bk]').forEach(function (el) {
        var p = el.getAttribute('data-bk').split(':'), adim = p[0], deger = p[1];
        F.belgeler.kutu(el, function (b) { return kartaAit(aid, adim, deger, b, kAdi); }, '', { ebaDa: aid === 'rehberlik' && (deger === 'rapor' || deger === 'eba') });
      });
    }
    kutu.onchange = function (e) {
      if (e.target.id !== 'evKulSec') return;
      if (e.target.value === '__yeni') { e.target.value = st.kulup; return yeniKulupFormu(); }
      st.kulup = e.target.value; delete st.tur;
      var h4 = hafiza(); h4.ortak = h4.ortak || {}; h4.ortak.kulupId = st.kulup; hafizaYaz(h4);
      try { sessionStorage.setItem(SIH_KEY + aid, JSON.stringify(st)); } catch (x) {}
      ciz();
    };
    kutu.onclick = function (e) {
      var t = e.target.closest && e.target.closest('[data-sinif],[data-tur],[data-geri],[data-sab],[data-kulup],[data-kat],[data-yenikulup],[data-kulsil]'); if (!t) return; e.preventDefault();
      if (t.dataset.yenikulup) return yeniKulupFormu();
      if (t.dataset.kulsil) { var sk = KL.filter(function (x) { return x.id === t.dataset.kulsil; })[0]; if (!sk || !confirm(sk.ad + ' Kulübü silinsin mi? (Oluşturduğun belgeler silinmez.)')) return;
        return F.kulupler.sil(sk.id).then(function (u) { KL = KL.filter(function (x) { return x.id !== sk.id; }); if (st.kulup === sk.id) delete st.kulup; var h3 = hafiza(); if (h3.ortak && h3.ortak.kulupId === sk.id) { delete h3.ortak.kulupId; hafizaYaz(h3); } ciz(); if (u) alert(u); }); }
      if (t.dataset.geri) { var gk = t.dataset.geri; if (gk === 'tur' && Z.katlar && turlar().length === 1) gk = 'kat'; var j = Z.adimlar.indexOf(gk); Z.adimlar.slice(j).forEach(function (k) { delete st[k]; }); }
      else if (t.dataset.sab) return git(L.filter(function (s) { return s.id === t.dataset.sab; })[0]);
      else if (t.dataset.kulup) { st.kulup = t.dataset.kulup; var h6 = hafiza(); h6.ortak = h6.ortak || {}; h6.ortak.kulupId = st.kulup; hafizaYaz(h6); }
      else if (t.dataset.kat) st.kat = t.dataset.kat;
      else if (t.dataset.sinif) st.sinif = t.dataset.sinif; else st.tur = t.dataset.tur;
      try { sessionStorage.setItem(SIH_KEY + aid, JSON.stringify(st)); } catch (x) {}
      ciz();
    };
    ciz();
  }

  // Sınıf seviyesi belli: o sınıfın tek şablonu varsa doğrudan doldurma ekranı, yoksa sihirbaz
  async function sinifIleAc(aid, g) {
    app.innerHTML = '<p class="mut">Şablon aranıyor...</p>';
    var L = []; try { L = (await F.sablonlar.liste()).filter(function (s) { return E.gorunur(s, ben(), F.dersBul); }); } catch (e) {}
    var C = /^[5-8]$/.test(g || '') && SIHIR[aid].adimlar.length === 1 ? E.sihirbazSec(L, aid, '', g) : [];
    if (C.length === 1) { secYaz(C[0].id, g); location.replace('#/evrak/' + aid + '/' + C[0].id); return; }
    location.replace('#/evrak/' + aid);
  }
  function turAdi(aid, s) {
    var Z = SIHIR[aid]; if (!Z || !Z.turler) return '';
    var t = Z.turler.filter(function (x) { return x[0] === E.evrakTur(s, aid); })[0];
    return t ? ' · ' + esc(t[1]) : ' · <span class="bad">türü anlaşılmadı (Adı ile düzelt)</span>';
  }
  async function aileEkrani(aid) {
    var A = E.aile(aid), yon = yonetici(), Z = SIHIR[aid];
    var geriH = aid === 'sok' ? ['#/evrak/rehberlik', 'Rehberlik'] : evrakGeri();
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="' + geriH[0] + '">← ' + geriH[1] + '</a></div><h1>' + esc(A.ad) + '</h1>' +
      (Z ? '<div class="panel"><div id="evSih" class="mut">Yükleniyor...</div></div>' : belgelerimHtml()) +
      (!Z || yon ? (Z ? '<h2>Şablonlar <small class="mut">(yönetici)</small></h2>' : '') + '<p class="mut">' + (A.brans ? 'Bu evraklar yalnız aynı branştaki öğretmenlere görünür.' : 'Bu evraklar tüm öğretmenlere görünür.') + '</p>' +
        '<div class="panel"><div id="evL" class="mut">Yükleniyor...</div></div>' : '') +
      (yon && aid === 'kulup' ? '<div class="panel"><h2 style="margin-top:0">Kulüpler <small class="mut">(yönetici)</small></h2>' +
        '' +
        '<div id="evKD" class="mut">Okunuyor...</div>' +
        '<div class="grid2"><label>Kulüp adı (sonunda "Kulübü" yazma)<input id="evKA" placeholder="Bilim, Fen ve Teknoloji"></label><label>Kulübün yönetmelik / plan dosyası (isteğe bağlı, .docx)<input id="evKF" type="file" accept=".docx"></label></div>' +
        '<div class="btns"><button class="btn o" id="evKE">Kulübü ekle</button></div><div id="evKR"></div></div>' : '') +
      (yon ? '<div class="panel"><h2 style="margin-top:0">Yönetici: şablon yükle</h2>' +
        (OTO[aid] ? '<p class="note">' + (aid === 'bep' ? 'BEP Planı' : 'DYK Yıllık Planı') + ' şablon istemez: çerçeveden koddan oluşturulur. Buraya yalnız ' + (aid === 'bep' ? '1. ve 2. dönem değerlendirme raporu' : 'dönem ve aylık rapor') + ' taslakları yüklenir.</p>' : '') +
        '<p class="mut">Word (.docx) taslağında değişecek yerler <b>{{ANAHTAR}}</b> ile işaretli olmalı. Ya da adı, tarihi Word\'de <b>((...))</b> içine al; site işarete çevirir. ' +
        'ŞÖK/zümrede konuşmacı adını <b>((Ad Soyad))</b> yap; konuşmalar katılımcılara eşit dağıtılır.</p>' +
        '<div class="grid2"><label>Dosyalar (birden çok)<input id="evF" type="file" accept=".docx" multiple></label>' +
        '<label>Sınıf<select id="evS"><option value="">Hepsi</option><option>5</option><option>6</option><option>7</option><option>8</option></select></label>' +
        (A.brans ? '<label>Branş<input id="evB" value="' + esc((BEN && BEN.ders) || S.bilgi.ders || '') + '"></label>' : '') +
        (Z && Z.turler ? '<label>' + turEtiket(aid) + '<select id="evT"><option value="">Dosya adından anla</option>' + Z.turler.filter(function (t) { return OTO[aid] !== t[0] && !t[3]; }).map(function (t) { return '<option value="' + t[0] + '">' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' : '') + '</div>' +
        (aid === 'kulup' ? '<p class="mut" style="font-size:13px">İşaretsiz (ham) bir kulübün yönetmelik/plan dosyası yüklenirse olduğu gibi kaydedilmez: aylık çalışma takvimi, çalışma alanları ve iş birliği yapılacak kulüpler çıkarılıp kulüp kaydına yazılır; belge standart yönetmelik iskeletinden üretilir. Diğer işaretsiz kulüp dosyalarında okul, yıl, tarih, kulüp adı ve imzadaki adlar otomatik işaretlenir.</p>' : '') +
        (aid === 'zumre' ? '<label style="display:flex;flex-direction:row;align-items:center;gap:6px;font-weight:400;margin-top:8px"><input type="checkbox" id="evDn" style="width:auto;margin:0"> Başka okulun / ' + (aid === 'zumre' ? 'branşın' : 'kulübün') + ' dosyası: okul, yıl, tarih, saat, ' + (aid === 'zumre' ? 'branş' : 'kulüp adı') + ' ve imzadaki adları otomatik işaretle</label>' : '') +
        '<div class="btns"><button class="btn o" id="evY">Yükle</button></div><div id="evD"></div>' +
        '<details style="margin-top:8px"><summary>Kullanılabilecek işaretler</summary><p class="mut" style="font-size:13px">{{OKUL}} {{OKUL_BUYUK}} {{YIL}} {{MUDUR}} {{MUDUR_KARMA}} {{OGRETMEN}} {{OGRETMEN_BUYUK}} {{DERS_ADI}} {{SINIF}} {{SINIF_NO}} {{SINIF_KISA}} {{REHBER}} {{MUDUR_YRD}} {{TARIH_1}}… {{SAAT}} {{SAAT_BITIS}} {{AY}} {{AY_BUYUK}} {{KULUP_ADI}} {{OGRENCI_SAYISI}} {{BASARI_YUZDE}} {{OGRENCI_AD}} {{OGRENCI_NO}} {{YAZILI_1}} {{YAZILI_1_YAZIYLA}} {{PERFORMANS_1}} {{ZUMRE_BASKANI}} {{ZUMRE_UYE_1}} {{KONUSMACI_FEN_KARMA}} {{KONUSMACI_MATEMATIK_KARMA}}… Ad işaretlerinde _BUYUK = BÜYÜK HARF, _KARMA = Ad SOYAD.</p></details></div>' : '');
    if (!Z) belgelerim(aid); // sihirbazlı ailede liste yalnız seçilen belgenin sayfasında (karışık liste yok)
    await liste(aid);
    if (!yon) return;
    if (aid === 'kulup') kulupYonetimi();
    $('evY').onclick = async function () {
      var fs = Array.prototype.slice.call($('evF').files || []), d = $('evD'), b = this; if (!fs.length) { d.innerHTML = '<p class="bad">Dosya seç.</p>'; return; }
      b.disabled = true; var rapor = []; d.innerHTML = '';
      for (var i = 0; i < fs.length; i++) {
        var meta = { aile: aid, sinif: $('evS').value, brans: A.brans ? $('evB').value.trim() : '' }; if ($('evT') && $('evT').value) meta.tur = $('evT').value;
        if ($('evDn') && $('evDn').checked) meta.donustur = true;
        if (aid === 'zumre') { var kutu = document.createElement('div'); d.appendChild(kutu); await sablonYukleOnizle(fs[i], meta, kutu, function () { liste(aid); }); continue; } // FAZ 21: önce önizleme
        rapor.push(await sablonYukle(fs[i], meta));
      }
      if (rapor.length) d.innerHTML = rapor.join(''); b.disabled = false; $('evF').value = ''; liste(aid);
    };
  }
  async function liste(aid) {
    var L; try { L = await F.sablonlar.liste(); } catch (e) { var h = '<p class="bad">' + esc(e.message) + '</p>'; if ($('evL')) $('evL').innerHTML = h; if ($('evSih')) $('evSih').innerHTML = h; return; }
    var b = ben(), yon = yonetici();
    L = L.filter(function (s) { return s.aile === aid && E.gorunur(s, b, F.dersBul); }).sort(function (x, y) { return (x.sinif || '').localeCompare(y.sinif || '') || x.ad.localeCompare(y.ad, 'tr', { numeric: true }); });
    var KL = []; if (aid === 'kulup') { try { KL = await F.kulupler.liste(); } catch (e) {} }
    if ($('evSih')) sihirbaz(aid, L, KL);
    if (!$('evL')) return;
    $('evL').innerHTML = L.length ? '<table class="t2"><tbody>' + L.map(function (s) {
      return '<tr><td style="text-align:left"><a href="#/evrak/' + aid + '/' + esc(s.id) + '"><b>' + esc(s.ad) + '</b></a><br><small class="mut">' + (E.evrakSinif(s) ? E.evrakSinif(s) + '. sınıf' : 'Tüm sınıflar') + (s.brans ? ' · ' + esc(s.brans) : '') + turAdi(aid, s) + '</small></td>' +
        '<td style="white-space:nowrap"><a class="btn o" href="#/evrak/' + aid + '/' + esc(s.id) + '">Doldur</a>' + (yon ? ' <button class="btn x" data-ad="' + esc(s.id) + '">Adı</button> <button class="btn x" data-ham="' + esc(s.id) + '">Taslak</button> <button class="btn r" data-sil="' + esc(s.id) + '">Sil</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<p class="mut">' + (yon ? 'Henüz şablon yok. Aşağıdan yükle.' : 'Yönetici bu aileye henüz şablon yüklemedi.') + '</p>';
    $('evL').onclick = async function (e) {
      var t = (e.target.closest && e.target.closest('button,a,[role="button"],[data-action]')) || e.target, id; // FAZ 21: ikona/yazıya tıklansa da düğme
      try {
        if ((id = t.getAttribute('data-sil'))) { if (!confirm('Bu şablon herkes için silinsin mi?')) return; var u = await F.sablonlar.sil(id); if (u) alert(u); return liste(aid); }
        if ((id = t.getAttribute('data-ad'))) { var s = L.filter(function (x) { return x.id === id; })[0], yeni = prompt('Şablonun adı', s.ad); if (!yeni) return; await F.sablonlar.guncelle(id, { ad: yeni.trim() }); return liste(aid); }
        if ((id = t.getAttribute('data-ham'))) { var s2 = L.filter(function (x) { return x.id === id; })[0]; indirHam(new Uint8Array(await F.sablonlar.dosya(s2)), s2.dosyaAdi || s2.ad + '.docx'); }
      } catch (x) { alert(x.message); }
    };
  }

  /* ---------- yönetici: kulüpler (ekle, dış dosyadan plan/çalışma alanı çıkar, sil) ---------- */
  function planOzet(k) {
    var p = k.plan || {}, ay = Object.keys(p), n = ay.reduce(function (t, a) { return t + p[a].length; }, 0);
    return (ay.length ? ay.length + ' ayda ' + n + ' etkinlik' : 'plan yok') + ' · ' + ((k.alanlar || []).length ? k.alanlar.length + ' çalışma alanı' : 'çalışma alanı yok') + ((k.isbirligi || []).length ? ' · ' + k.isbirligi.length + ' iş birliği kulübü' : '') + (k.kaynak ? ' · kaynak: ' + esc(k.kaynak) : '');
  }
  async function kulupDosyaOku(f) {
    if (!/\.docx$/i.test(f.name)) throw new Error('Yalnız Word (.docx) okunur. Eski .doc dosyasını Word\'de açıp .docx kaydet.');
    var c = await F.evrakDocx.kulupCoz(await f.arrayBuffer());
    if (!Object.keys(c.plan).length && !c.alanlar.length && !(c.isbirligi || []).length) throw new Error(f.name + ': dosyada ay ay etkinlik tablosu ya da "Çalışma Alanı" maddeleri bulunamadı.');
    return c;
  }
  async function kulupYonetimi() {
    var KL = [];
    async function ciz() {
      try { KL = await F.kulupler.liste(); } catch (e) { $('evKD').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; return; }
      $('evKD').innerHTML = KL.length ? '<table class="t2"><tbody>' + KL.map(function (k) {
        var p = k.plan || {};
        return '<tr><td style="text-align:left"><b>' + esc(k.ad) + ' Kulübü</b><br><small class="mut">' + planOzet(k) + '</small>' +
          (Object.keys(p).length || (k.alanlar || []).length ? '<details><summary style="font-size:13px">Planı gör</summary><div style="font-size:12px;text-align:left">' +
            ((k.alanlar || []).length ? '<b>Çalışma alanları:</b><ol style="margin:2px 0">' + k.alanlar.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' : '') +
            ((k.isbirligi || []).length ? '<b>İş birliği yapılacak kulüpler:</b><ol style="margin:2px 0">' + k.isbirligi.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' : '') +
            F.kulup.AYLAR.filter(function (a) { return p[a]; }).map(function (a) { return '<b>' + a + '</b><ol style="margin:2px 0">' + p[a].map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol>'; }).join('') + '</div></details>' : '') + '</td>' +
          '<td style="white-space:nowrap"><label class="btn x" style="margin:0">Plan dosyası<input type="file" accept=".docx" data-kp="' + esc(k.id) + '" style="display:none"></label> <button class="btn x" data-ka="' + esc(k.id) + '">Adı</button> <button class="btn r" data-ks="' + esc(k.id) + '">Sil</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="mut">Henüz kulüp yok.</p>';
    }
    $('evKD').onclick = async function (e) {
      var t = (e.target.closest && e.target.closest('button,a,[role="button"],[data-action]')) || e.target, id; // FAZ 21: ikona/yazıya tıklansa da düğme
      try {
        if ((id = t.getAttribute('data-ks'))) { var k = KL.filter(function (x) { return x.id === id; })[0]; if (!confirm(k.ad + ' Kulübü listeden silinsin mi? (Evrak şablonları silinmez.)')) return; var u = await F.kulupler.sil(id); if (u) alert(u); return ciz(); }
        if ((id = t.getAttribute('data-ka'))) { var k2 = KL.filter(function (x) { return x.id === id; })[0], yeni = prompt('Kulübün adı ("Kulübü" yazmadan)', k2.ad); if (!yeni || !yeni.trim()) return; await F.kulupler.guncelle(id, { ad: yeni.trim().replace(/\s+kul[üu]b[üu]$/i, '') }); return ciz(); }
      } catch (x) { alert(x.message); }
    };
    $('evKD').onchange = async function (e) {
      var id = e.target.getAttribute('data-kp'), f = e.target.files && e.target.files[0]; if (!id || !f) return;
      try { var c = await kulupDosyaOku(f), u = await F.kulupler.guncelle(id, { plan: c.plan, alanlar: c.alanlar, isbirligi: c.isbirligi || [], kaynak: f.name }); $('evKR').innerHTML = '<div class="ok">✓ Plan güncellendi: ' + planOzet(c) + '</div>' + (u ? '<div class="bad">' + esc(u) + '</div>' : ''); ciz(); }
      catch (x) { $('evKR').innerHTML = '<div class="bad">' + esc(x.message) + '</div>'; }
    };
    $('evKF').onchange = async function () { var f = this.files && this.files[0]; if (!f || $('evKA').value.trim()) return; try { var c = await kulupDosyaOku(f); if (c.ad) $('evKA').value = c.ad; } catch (x) {} };
    $('evKE').onclick = async function () {
      var b = this, d = $('evKR'), f = ($('evKF').files || [])[0], ad = $('evKA').value.trim().replace(/\s+kul[üu]b[üu]$/i, ''), k = {};
      b.disabled = true;
      try {
        if (f) { var c = await kulupDosyaOku(f); ad = ad || c.ad; k = { plan: c.plan, alanlar: c.alanlar, isbirligi: c.isbirligi || [], kaynak: f.name }; }
        if (!ad) throw new Error('Kulüp adını yaz.');
        var r = await F.kulupler.ekle(Object.assign(k, { ad: ad }));
        d.innerHTML = '<div class="ok">✓ ' + esc(ad) + ' Kulübü eklendi · ' + planOzet(r.kulup) + '</div>' + (r.uyari ? '<div class="bad">' + esc(r.uyari) + '</div>' : '');
        $('evKA').value = ''; $('evKF').value = ''; await ciz(); liste('kulup');
      } catch (x) { d.innerHTML = '<div class="bad">' + esc(x.message) + '</div>'; } finally { b.disabled = false; }
    };
    ciz();
  }

  /* ---------- öğrenciler (Supabase: öğretmenin kendi listesi; girişsiz: e-okul yapıştırması) ---------- */
  async function ogrenciler(sube) {
    sube = String(sube || '').replace(/\s+/g, ''); if (!sube) return [];
    var kisa = sube.split('/').pop(), sinif = sube.split('/')[0];
    if (BEN && F.supa.istemci()) {
      var r = await F.supa.istemci().from('students').select('school_no, name, grade, branch').eq('teacher_id', BEN.id).eq('grade', sinif);
      if (r.error) throw new Error(r.error.message);
      return (r.data || []).filter(function (o) { var b = String(o.branch || '').replace(/\s+/g, ''); return b === sube || b === kisa || b.split('/').pop() === kisa; })
        .map(function (o) { return { no: o.school_no, ad: o.name }; }).sort(function (a, b) { return (+a.no || 0) - (+b.no || 0); });
    }
    return (S.bilgi.sinif || '').replace(/\s+/g, '') === sube ? S.ogrenciler.filter(function (o) { return o.ad; }).map(function (o) { return { no: o.no, ad: o.ad }; }) : [];
  }

  // FAZ 9: e-okul ekranına yapıştırılan notlar (S.ogrenciler[].v: s1,s2 = sınavlar, d1..d3 = ders etkinliklerine katılım) → BEP not alanları
  // Yalnız o liste bu şubeninse (S.bilgi.sinif) ve okul no eşleşirse. Dönen {YAZILI_1:.., PERFORMANS_1:..} ya da null
  function eokulNotlari(sube, no) {
    var b = String(sube || '').replace(/\s+/g, '').toLocaleUpperCase('tr'), s = String(S.bilgi.sinif || '').replace(/\s+/g, '').toLocaleUpperCase('tr');
    if (!b || b !== s) return null;
    var o = (S.ogrenciler || []).filter(function (x) { return String(x.no).trim() === String(no).trim(); })[0]; if (!o || !o.v) return null;
    var N = {}, v = o.v;
    [1, 2, 3].forEach(function (i) { if (v['s' + i] != null && String(v['s' + i]).trim() !== '') N['YAZILI_' + i] = String(v['s' + i]).trim(); if (v['d' + i] != null && String(v['d' + i]).trim() !== '') N['PERFORMANS_' + i] = String(v['d' + i]).trim(); });
    return Object.keys(N).length ? N : null;
  }
  /* ---------- tablolar: çerçeve haftaları, BEP, kulüp (js/tablo.js doldurur) ---------- */
  var TAD = { kulupSayfa: 'ayrı sayfada başlayan bölüm', yillik: 'yıllık plan haftaları', ek: 'ek açıklama satırları', dyk: 'DYK hafta-konu-kazanım', bepPlan: 'BEP yıllık plan haftaları', bepOgrenci: 'BEP öğrenci bilgileri', bepRapor: 'BEP gelişim alanları ve ✓', kulupGorev: 'kulüp görev tablosu', kulupUye: 'kulüp üye listesi', kulupSayi: 'kulüp katılımcı sayısı', katilimci: 'toplantıya katılanlar (Katılımcılar kutusundan)', ogrenciListe: 'öğrenci listesi (formdaki şubeden)',
    kulupPlan: 'kulüp etkinlikleri (aylar)', kulupAylik: 'ayın çalışmaları', kulupSonuc: 'alınan sonuçlar', kulupAlan: 'kulübün çalışma alanları' };
  var DURUM = ['—', 'Başarılı', 'Gelişti', 'Başarısız'];
  async function cerceveHaftalar(dersId, seviye) {
    var cer = await F.depo.oku('cerceve/' + dersId); if (!cer) throw new Error('Bu dersin çerçevesi yüklenmemiş (yönetici Günlük plan ekranından yükler).');
    var sh = await F.xlsx.oku(cer), ad = F.gunlukUret.sayfaBul(sh, String(seviye)); if (!ad) throw new Error('Çerçevede ' + seviye + '. sınıf sayfası yok.');
    var h = F.cerceve.oku(sh[ad]); if (!h.length) throw new Error('Çerçeve sayfasında hafta okunamadı.'); return h;
  }
  function hedefAnahtar(h) { return (/^[A-ZÇĞİÖŞÜ]{1,4}\.\d+(?:\.\d+){2,3}/.exec(h.metin) || [h.metin])[0]; }
  function satirOku(t) { return String(t || '').split('\n').map(function (l) { var p = l.split(/\s+-\s+|\t/).map(function (x) { return x.trim(); }); return p.length >= 3 ? { sinif: p[0], no: p[1], ad: p.slice(2).join(' ') } : null; }).filter(Boolean); }
  // turler: incele().tablolar; s: şablon; H: hafıza; onceki: bu şablonun kayıtlı değerleri
  // ayar: {seviye: sihirbazdan, oto: çerçeve öğretmenin branşından (yıllık plan, DYK dönem/yıl raporu), kapsam: '1'|'2'|'yil', haftaGeldi(haftalar)}
  function tabloPaneli(turler, s, H, onceki, ayar) {
    ayar = ayar || {};
    var T = F.tablo, var_ = function (t) { return turler.indexOf(t) >= 0; }, eski = onceki.__tablo || {};
    var hafta = turler.some(function (t) { return /^(yillik|ek|dyk|bepPlan|bepRapor)$/.test(t); }), kulup = turler.some(function (t) { return /^kulup/.test(t); });
    // kulüp üyeleri kulübe göre saklanır; öğrenci/görev formu yalnız Yönetmelik'te açılır (öteki evraklar kayıtlı listeyi kullanır)
    var kulupForm = kulup && ayar.kulupForm !== false, kid = ayar.kulupId || '';
    H.ortak.kulupUye = H.ortak.kulupUye || {};
    var st = { haftalar: [], hedefler: [], hata: '', uyeler: ((kid && H.ortak.kulupUye[kid]) || H.ortak.kulupUyeler || []).slice() };
    // BEP evraklarının hepsinde öğrenci Sınıf → Şube → Öğrenci ile seçilir (raporda tablo yok: seçim formdaki öğrenci adı/no/şube alanlarını doldurur)
    var bepOg = var_('bepOgrenci') || var_('bepRapor') || var_('bepPlan'), bepSec = (satirOku(eski.bepOg || '')[0]) || null;
    // FAZ 9: formda "Öğrenci adı soyadı" açılır listesi varsa (BEP raporları) öğrenci oradan seçilir; buradaki Şube/Öğrenci kutuları gösterilmez
    var formOg = bepOg && typeof ayar.formOg === 'function' ? ayar.formOg : null, bepKutu = bepOg && !formOg;
    var h = '<div class="panel" id="evTab">' + (ayar.oto ? '<h2 style="margin-top:0">Sınıf seviyesi</h2>' : '');
    if (hafta) h += '<div class="grid2"><label id="evCerL"' + (ayar.oto ? ' style="display:none"' : '') + '>Çerçeve (ders)<select id="evCer"></select></label><label>Sınıf seviyesi<select id="evSev">' + [5, 6, 7, 8].map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></label>' +
      (var_('dyk') ? '<label id="evKapL"' + (ayar.kapsam ? ' style="display:none"' : '') + '>Hangi haftalar<select id="evKap"><option value="form">Formdaki ay</option>' + E.AY_ADLARI.slice(0, 10).map(function (a) { return '<option value="ay:' + a + '">' + a + '</option>'; }).join('') + '<option value="1">1. dönem</option><option value="2">2. dönem</option><option value="yil">Tüm yıl</option></select></label>' : '') +
      (var_('bepRapor') ? '<label>Dönem<select id="evDon"><option value="1">1. dönem</option><option value="2">2. dönem</option></select></label>' : '') +
      (bepKutu ? '<label>Şube<select id="evBepSb"></select></label><label>Öğrenci<select id="evBepO"><option value="">Önce şube seç</option></select></label>' : '') + '</div><div id="evCerD" class="mut"></div>';
    else if (bepKutu) h += '<div class="grid2"><label>Sınıf<select id="evSev">' + [5, 6, 7, 8].map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></label><label>Şube<select id="evBepSb"></select></label><label>Öğrenci<select id="evBepO"><option value="">Önce şube seç</option></select></label></div>';
    if (bepKutu) h += '<div id="evBepD" class="mut" style="font-size:13px"></div>';
    if (var_('bepRapor')) h += '<details open style="margin-top:8px"><summary><b>Gelişim alanları</b> — "—" seçilen kazanım belgeye girmez</summary><div class="btns">Hepsine: ' + DURUM.map(function (d, i) { return '<button class="btn x" type="button" data-hep="' + i + '">' + d + '</button>'; }).join(' ') + '</div><div id="evHed" style="max-height:420px;overflow:auto"></div></details>';
    if (var_('bepPlan')) h += '<p class="mut" style="font-size:13px">Uzun dönemli amaçlar haftanın konularından, kısa dönemli amaçlar çerçevedeki kazanımlardan yazılır.</p>';
    if (kulupForm) h += '<h3 style="margin-bottom:4px">Kulüp üyeleri ve görevleri</h3><div class="btns satir-dug"><select id="evKSb">' + (subeler().length ? subeler() : tumSubeler('')).map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select><button class="btn x" type="button" id="evKLis">Şubeden öğrenci ekle</button></div><div id="evKL"></div><div id="evKU"></div>';
    else if (kulup) h += '<p class="mut">Kulüp üyeleri: <b>' + st.uyeler.length + '</b> öğrenci (Yönetmelik evrakında seçilen liste).' + (st.uyeler.length ? '' : ' <span class="bad">Önce bu kulübün Yönetmelik evrakını oluşturup üyeleri seç.</span>') + '</p>';
    h += '<datalist id="evSb2">' + subeler().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>';

    function hedefCiz() {
      var d = $('evHed'); if (!d) return;
      d.innerHTML = st.hedefler.length ? '<table class="t2"><tbody>' + st.hedefler.map(function (x, i) {
        return x.baslik ? '<tr><td colspan="2" style="text-align:left;background:#f1f5f9"><b>' + esc(x.metin) + '</b></td></tr>' :
          '<tr><td style="white-space:nowrap"><select data-hd="' + i + '">' + DURUM.map(function (dd, k) { return '<option value="' + k + '"' + (k === x.durum ? ' selected' : '') + '>' + dd + '</option>'; }).join('') + '</select></td><td style="text-align:left;font-size:13px">' + esc(F.cerceve && F.cerceve.anaMetin ? F.cerceve.anaMetin(x.metin) : x.metin) + '</td></tr>'; // FAZ 13: ekranda alt maddeler yok
      }).join('') + '</tbody></table>' : '<p class="bad">Bu dönem için çerçevede kazanım yok.</p>';
    }
    function hedefKur() {
      if (!$('evHed')) return; var dur = eski.durum || {};
      st.hedefler = T.hedefler(st.haftalar, +$('evDon').value).map(function (x) { var k = hedefAnahtar(x); return Object.assign({ durum: x.baslik ? 0 : (dur[k] != null ? dur[k] : 1) }, x); });
      hedefCiz();
    }
    async function yukle() {
      st.haftalar = []; st.hata = ''; var d = $('evCerD'); d.className = 'mut'; d.textContent = 'Çerçeve okunuyor...';
      try { st.haftalar = await cerceveHaftalar($('evCer').value, $('evSev').value); var n = st.haftalar.filter(function (w) { return !w.tatil; }).length; d.textContent = 'Çerçeve: ' + n + ' hafta, ' + (st.haftalar.length - n) + ' tatil satırı.'; }
      catch (e) { st.hata = e.message; d.className = 'bad'; d.textContent = e.message; }
      hedefKur(); if (ayar.haftaGeldi && st.haftalar.length) ayar.haftaGeldi(st.haftalar);
    }
    // Otomatik modda çerçeve: öğretmenin branşı (8. sınıf Sosyal → İnkılap Tarihi çerçevesi varsa o)
    var cerIds = [];
    function otoCer() {
      var v = (BEN && F.dersBul(BEN.ders)) || S.dersId || 'fen';
      if ((v === 'sosyal' || v === 'inkilap') && cerIds.length) v = $('evSev').value === '8' && cerIds.indexOf('inkilap') >= 0 ? 'inkilap' : (cerIds.indexOf('sosyal') >= 0 ? 'sosyal' : v);
      if (v === 'ingilizce' && BEN && F.programTur && F.programTur.tur(BEN.ders) === 'cydem') v = 'ingilizce_cydem'; // FAZ 7
      if (cerIds.indexOf(v) < 0 && !$('evCer').querySelector('[value="' + v + '"]')) $('evCer').insertAdjacentHTML('beforeend', '<option value="' + esc(v) + '">' + esc(v) + '</option>');
      $('evCer').value = v;
    }
    var TEKIL_GOREV = ['Başkan', 'Başkan Yardımcısı', 'Sekreter', 'Sayman'];
    function uyeCiz() {
      var d = $('evKU'); if (!d) return; var roller = ['Üye', 'Başkan'].concat(T.ROLLER.filter(function (r) { return r !== 'Başkan'; }));
      d.innerHTML = st.uyeler.length ? '<table class="t2"><thead><tr><th>Sınıf</th><th>No</th><th>Ad Soyad</th><th>Görev</th><th></th></tr></thead><tbody>' + st.uyeler.map(function (u, i) {
        // FAZ 18: tek kişilik görev (Başkan, Başkan Yardımcısı, Sekreter, Sayman) başka öğrencideyse listede görünmez
        var gor = roller.filter(function (r) { return TEKIL_GOREV.indexOf(r) < 0 || (u.gorev || 'Üye') === r || !st.uyeler.some(function (o, j) { return j !== i && o.gorev === r; }); });
        return '<tr><td>' + esc(u.sinif) + '</td><td>' + esc(u.no) + '</td><td style="text-align:left">' + esc(u.ad) + '</td><td><select data-gr="' + i + '">' + gor.map(function (r) { return '<option' + ((u.gorev || 'Üye') === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></td><td><button class="btn r" type="button" data-us="' + i + '" style="padding:2px 8px">Sil</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="mut">Henüz üye yok.</p>';
    }
    async function subedenSec(sbId, listeId, ekle) {
      var sb = $(sbId).value.trim(), d = $(listeId); if (!sb) { d.innerHTML = '<p class="bad">Şube yaz (5/A).</p>'; return; }
      var L = []; try { L = await ogrenciler(sb); } catch (e) { d.innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; return; }
      if (!L.length) { d.innerHTML = '<p class="mut">Bu şubede öğrenci bulunamadı.</p>'; return; }
      d.innerHTML = '<div style="columns:2;font-size:13px">' + L.map(function (o, i) { return '<label style="display:flex;flex-direction:row;align-items:center;gap:6px;font-weight:400;margin:2px 0"><input type="checkbox" data-sc="' + i + '" style="width:auto;margin:0"> ' + esc(o.no + ' ' + o.ad) + '</label>'; }).join('') + '</div><div class="btns"><button class="btn o" type="button">Seçilenleri ekle</button></div>';
      d.querySelector('button').onclick = function () { var sec = []; d.querySelectorAll('[data-sc]:checked').forEach(function (c) { var o = L[+c.getAttribute('data-sc')]; sec.push({ sinif: sb, no: String(o.no), ad: o.ad }); }); ekle(sec); d.innerHTML = ''; };
    }
    // BEP öğrencisi: Sınıf (seviye) -> Şube -> Öğrenci
    st.bepL = [];
    async function bepOgrenciler() {
      var sb = $('evBepSb').value, o = $('evBepO'), d = $('evBepD'); st.bepL = []; d.className = 'mut'; d.textContent = '';
      if (!sb) { o.innerHTML = '<option value="">Önce şube seç</option>'; return; }
      o.innerHTML = '<option value="">Okunuyor...</option>';
      try { st.bepL = await ogrenciler(sb); } catch (e) { d.className = 'bad'; d.textContent = e.message; }
      o.innerHTML = st.bepL.length ? '<option value="">Öğrenci seç</option>' + st.bepL.map(function (x, i) { return '<option value="' + i + '"' + (bepSec && bepSec.sinif === sb && String(bepSec.no) === String(x.no) ? ' selected' : '') + '>' + esc(x.no + ' ' + x.ad) + '</option>'; }).join('') : '<option value="">Bu şubede öğrenci yok</option>';
      if (!st.bepL.length && !d.textContent) d.textContent = sb + ' şubesinde öğrenci bulunamadı (Öğretmen Paneli\'nde öğrenci listesi olmalı).';
    }
    function bepSubeler() {
      var sev = $('evSev').value, L = subeler().filter(function (x) { return x.charAt(0) === sev; }), sb = $('evBepSb');
      var on = bepSec && bepSec.sinif.charAt(0) === sev ? bepSec.sinif : (L.length === 1 ? L[0] : '');
      if (on && L.indexOf(on) < 0) L.push(on);
      sb.innerHTML = L.length ? '<option value="">Şube seç</option>' + L.map(function (x) { return '<option' + (x === on ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') : '<option value="">' + sev + '. sınıfta şuben yok</option>';
      bepOgrenciler();
    }
    function bepBaslat() {
      if (!hafta && bepSec) $('evSev').value = bepSec.sinif.charAt(0);
      $('evBepSb').onchange = bepOgrenciler; $('evSev').addEventListener('change', bepSubeler); bepSubeler();
      $('evBepO').onchange = function () { // formda öğrenci/şube alanı varsa seçilenle dolsun
        var o = st.bepL[+this.value]; if (this.value === '' || !o) return;
        [['OGRENCI_AD', o.ad], ['OGRENCI_NO', o.no], ['SINIF', $('evBepSb').value]].forEach(function (x) { var i = app.querySelector('[data-k="' + x[0] + '"]'); if (!i) return; if (i.tagName === 'SELECT' && x[1] && ![].some.call(i.options, function (op) { return op.value === x[1]; })) i.add(new Option(x[1], x[1])); i.value = x[1]; });
      };
    }
    function baslat(formSinif) {
      if (hafta) {
        var sev = ayar.seviye || E.evrakSinif(s) || (bepSec && bepSec.sinif.charAt(0)) || (/^[5-8]/.exec(formSinif || '') || [])[0] || eski.sev || '5'; $('evSev').value = sev;
        F.depo.liste('cerceve/').then(function (ks) {
          var vars = (BEN && F.dersBul(BEN.ders)) || S.dersId || 'fen', ids = cerIds = ks.map(function (k) { return k.split('/')[1]; });
          if (!ids.length) { $('evCer').innerHTML = '<option value="' + esc(vars) + '">(çerçeve yok)</option>'; } else
            $('evCer').innerHTML = ids.map(function (id) { var dd = F.DERSLER.filter(function (x) { return x.id === id; })[0]; return '<option value="' + esc(id) + '">' + esc(dd ? dd.ad : id) + '</option>'; }).join('');
          if (ayar.oto) otoCer(); else $('evCer').value = ids.indexOf(eski.cer) >= 0 ? eski.cer : (ids.indexOf(vars) >= 0 ? vars : (ids[0] || vars));
          yukle();
        }).catch(function (e) { $('evCerD').className = 'bad'; $('evCerD').textContent = e.message; });
        $('evCer').onchange = yukle; $('evSev').onchange = function () { if (ayar.oto) otoCer(); yukle(); };
        if ($('evDon')) { $('evDon').value = ayar.donem || eski.don || '1'; $('evDon').onchange = hedefKur; }
        if ($('evKap')) { var formAy = !!app.querySelector('[data-k="AY"]'); if (!formAy) $('evKap').querySelector('[value=form]').remove(); $('evKap').value = ayar.kapsam || (eski.kap && $('evKap').querySelector('[value="' + eski.kap + '"]') ? eski.kap : (formAy ? 'form' : '1')); }
        var si = app.querySelector('[data-k="SINIF"]'); if (si) si.addEventListener('change', function () { var m = /^[5-8]/.exec(si.value); if (m && m[0] !== $('evSev').value) { $('evSev').value = m[0]; if (ayar.oto) otoCer(); yukle(); } });
      }
      if ($('evHed')) {
        $('evHed').onchange = function (e) { var i = e.target.getAttribute('data-hd'); if (i != null) st.hedefler[+i].durum = +e.target.value; };
        $('evTab').querySelectorAll('[data-hep]').forEach(function (b) { b.onclick = function () { var k = +b.getAttribute('data-hep'); st.hedefler.forEach(function (x) { if (!x.baslik) x.durum = k; }); hedefCiz(); }; });
      }
      if (bepKutu) bepBaslat();
      if (kulupForm) {
        uyeCiz();
        $('evKLis').onclick = function () { subedenSec('evKSb', 'evKL', function (sec) { sec.forEach(function (o) { if (!st.uyeler.some(function (u) { return u.sinif === o.sinif && u.no === o.no; })) st.uyeler.push(Object.assign({ gorev: 'Üye' }, o)); }); uyeCiz(); }); };
        $('evKU').onclick = function (e) { var tu = e.target.closest && e.target.closest('[data-us]'), i = tu ? tu.getAttribute('data-us') : null; if (i != null) { st.uyeler.splice(+i, 1); uyeCiz(); } };
        $('evKU').onchange = function (e) { var i = e.target.getAttribute('data-gr'); if (i != null) { st.uyeler[+i].gorev = e.target.value; uyeCiz(); } };
      }
    }
    // İndirmeden önce: tablo verisi (+ hafızaya yazılacak durum). Hata varsa {hata}.
    function veri(form) {
      var v = {}, kay = {};
      if (hafta) {
        if (!st.haftalar.length) return { hata: 'Tablolar çerçeveden dolar: ' + (st.hata || 'çerçeve okunamadı.') };
        v.haftalar = st.haftalar; v.sinif = $('evSev').value; kay.cer = $('evCer').value; kay.sev = v.sinif; v.rapor = /rapor/i.test(s.ad || '');
        if ($('evKap')) { var k = $('evKap').value; kay.kap = k;
          if (k === 'form') { if (!form.AY) return { hata: 'Hangi ayın haftaları? Formdaki "Ay" alanını doldur.' }; v.kapsam = { tur: 'ay', ay: form.AY }; }
          else if (/^ay:/.test(k)) v.kapsam = { tur: 'ay', ay: k.slice(3) }; else v.kapsam = k === 'yil' ? { tur: 'yil' } : { tur: 'donem', donem: +k };
          if (!T.sec(st.haftalar, v.kapsam).length) return { hata: 'Çerçevede seçilen ' + (v.kapsam.ay || 'dönem') + ' için hafta yok.' };
        }
      }
      if ($('evHed')) {
        kay.don = $('evDon').value; kay.durum = {}; st.hedefler.forEach(function (x) { if (!x.baslik) kay.durum[hedefAnahtar(x)] = x.durum; });
        var hd = st.hedefler.filter(function (x) { return x.baslik || x.durum; }); hd = hd.filter(function (x, i) { return !x.baslik || (hd[i + 1] && !hd[i + 1].baslik); });
        if (!hd.length) return { hata: 'BEP gelişim alanlarından en az birini işaretle.' };
        v.bep = { hedefler: hd };
      }
      if (bepOg) {
        var og;
        if (formOg) { var fo = formOg(); if (!fo) return { hata: 'Bilgiler bölümünde Sınıf / şube ve öğrenci seç.' }; og = [fo]; }
        else {
          var oi = $('evBepO').value, o = oi === '' ? null : st.bepL[+oi];
          if (!o) return { hata: 'BEP öğrencisini seç (Sınıf → Şube → Öğrenci).' };
          og = [{ sinif: $('evBepSb').value, no: String(o.no), ad: o.ad }];
        }
        kay.bepOg = og[0].sinif + ' - ' + og[0].no + ' - ' + og[0].ad;
        v.bep = Object.assign(v.bep || {}, { ogrenciler: og });
      }
      if (kulup) {
        if (kulupForm) { if (kid) H.ortak.kulupUye[kid] = st.uyeler; else H.ortak.kulupUyeler = st.uyeler; }
        var g = {};
        st.uyeler.forEach(function (u) { if (u.gorev && u.gorev !== 'Üye') (g[u.gorev] = g[u.gorev] || []).push(u); });
        v.kulup = { gorevler: g, uyeler: st.uyeler };
      }
      return { veri: v, kayit: kay };
    }
    return { html: h, baslat: baslat, veri: veri, uyeler: function () { return st.uyeler; } };
  }

  /* ---------- doldur ---------- */
  function yardimcilar() { return (BEN && BEN.yardimcilar) || []; }
  // FAZ 16: Sosyal Bilgiler öğretmeninde ders adı sınıfa göre (8 → T.C. İnkılap Tarihi ve Atatürkçülük); g: '8' ya da '8/A'
  function dersAdiSinif(ders, g) { return F.programTur && g ? F.programTur.dersAdi(ders, g) : ders; }
  function sistemDegeri(k, H, g) {
    var b = S.bilgi;
    if (k === 'MUDUR_YRD') return yardimcilar()[0] || (H && H.ortak.MUDUR_YRD) || ''; // okulun idare kaydından; yoksa eskiden elle yazılan
    return { OKUL: b.okul, YIL: b.yil, MUDUR: b.mudur, OGRETMEN: b.ogretmen, DERS_ADI: dersAdiSinif((BEN && BEN.ders) || b.ders, g) }[k] || '';
  }
  // Zümre başkanı/üyesi önerileri: aynı okulda aynı branştaki öğretmenler
  async function bransArkadaslari() {
    if (!BEN || !BEN.okulId || !F.supa.istemci()) return [];
    var r = await F.supa.istemci().from('teachers').select('full_name, subject').eq('school_id', BEN.okulId);
    var b = F.dersBul(BEN.ders); return (r.data || []).filter(function (t) { return F.dersBul(t.subject) === b; }).map(function (t) { return t.full_name; }).filter(Boolean);
  }
  var YERLER = ['Öğretmenler Odası', 'Kütüphane', 'Toplantı Salonu', 'Müdür Odası', 'Fen Bilimleri Laboratuvarı', 'Konferans Salonu'];
  function bugunISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var HARFLER = 'ABCDEFGHIJKLMN'.split('');
  function tumSubeler(sev) { var out = []; (sev ? [sev] : ['5', '6', '7', '8']).forEach(function (g) { HARFLER.forEach(function (h) { out.push(g + '/' + h); }); }); return out; }
  // Ekran başlığı dosya adı değil belgenin adı: "6. Sınıf Rehberlik 1. Dönem Sonu Raporu", "Gezi Kulübü Aylık Faaliyet Raporu"
  function belgeBaslik(aid, s, seviye, klp) {
    var Z = SIHIR[aid], tur = E.evrakTur(s, aid), t = Z && Z.turler ? (Z.turler.filter(function (x) { return x[0] === tur; })[0] || [])[1] : '';
    if (!t) return s.ad;
    var on = (seviye && aid !== 'zumre' && aid !== 'kulup' ? seviye + '. Sınıf ' : '') + (aid === 'rehberlik' ? 'Rehberlik ' : aid === 'bep' ? 'BEP ' : aid === 'dyk' ? 'DYK ' : aid === 'kulup' ? (klp ? kAd(klp.ad) + ' Kulübü ' : 'Kulüp ') : '');
    return on + t;
  }
  function kAd(a) { return E.kulupAdi ? E.kulupAdi(a) : a; }
  /* Kulüp yönetmeliği şablonla değil koddan kurulur (FEN.kulupYon): Word + PDF aynı sayfalama, kayma yok */
  async function yonetmelikUret(form, kv, uye, d, s) {
    var f = function () { for (var i = 0; i < arguments.length; i++) { var v = form[arguments[i]]; if (v != null && String(v).trim()) return String(v).trim(); } return ''; };
    var D = { okul: f('OKUL', 'OKUL_BUYUK') || (S.bilgi && S.bilgi.okul) || '', yil: f('YIL') || (S.bilgi && S.bilgi.yil) || '', ogretmen: f('OGRETMEN', 'OGRETMEN_BUYUK') || (S.bilgi && S.bilgi.ogretmen) || '',
      mudur: f('MUDUR', 'MUDUR_KARMA', 'MUDUR_BUYUK') || (S.bilgi && S.bilgi.mudur) || '', tarih: f('TOPLANTI_TARIHI', 'TARIH_1', 'DILEKCE_TARIHI'), dilekceTarihi: f('DILEKCE_TARIHI', 'TARIH_2', 'TOPLANTI_TARIHI', 'TARIH_1'),
      saat: f('SAAT', 'TOPLANTI_SAATI'), yer: f('TOPLANTI_YERI', 'SINIF', 'TOPLANTI_YERI_DA'), ogrenciSayisi: f('OGRENCI_SAYISI') };
    if (/^\d{1,2}\/[A-ZÇĞİÖŞÜ]$/i.test(D.yer)) D.yer = D.yer + ' sınıfı';
    var olc = null; try { olc = F.toplantiPdf ? await F.toplantiPdf.olcer() : null; } catch (e) { olc = null; }
    var R = F.kulupYon.bloklar(D, kv || {}, uye || {}, olc);
    if (R.eksik.length) { d.className = 'bad'; d.textContent = 'Doldur: ' + R.eksik.join(', ') + ' (dosya indirilmedi)'; return; }
    var word = await F.toplanti.wordYaz(R.bloklar), pdf = null;
    try { pdf = F.toplantiPdf ? (await F.toplantiPdf.yaz(R.bloklar)).bayt : null; } catch (e) { pdf = null; }
    var bAd = kAd(kv.ad || '') + ' Kulübü Yönetmeliği', dosAd = bAd + '.docx';
    var ozet = R.uyari.length ? '<br><span class="bad">' + R.uyari.map(esc).join('<br>') + '</span>' : '';
    indir(word, dosAd);
    d.className = 'ok'; d.innerHTML = bitisYazi('') + ozet;
    if (F.belgeler) {
      var u = await F.belgeler.uretilen({ aile: 'kulup', sablonAd: s.ad, ad: bAd, sinif: '', ders: (BEN && BEN.ders) || '', dosyaAdi: dosAd, pdfBayt: pdf || undefined }, word);
      if (u) d.innerHTML = bitisYazi(u) + ozet + '<br><span class="bad">' + F.belgeler.uyariHtml(u) + '</span>';
      belgelerim('kulup', s);
    }
  }
  // Tarih alanlarının adları belgedeki yerine göre; belge/rapor tarihi bugünle gelir
  function tarihAdlari(AL, aid) {
    var T = AL.filter(function (a) { return /^TARIH_\d+$/.test(a.anahtar); }), ad = {};
    if (aid === 'dyk' && T.length >= 3) ad = { TARIH_1: 'Kurs başlangıç tarihi', TARIH_2: 'Kurs bitiş tarihi', TARIH_3: 'Kursun sona erdiği tarih', TARIH_4: 'Rapor tarihi' };
    else if (T.length === 2) ad = { TARIH_1: 'Başlangıç tarihi', TARIH_2: 'Bitiş tarihi' };
    else if (T.length === 1) ad[T[0].anahtar] = 'Belge tarihi';
    T.forEach(function (a) { if (ad[a.anahtar]) { a.ad = ad[a.anahtar]; a.bugun = /Belge|Rapor/.test(a.ad); } });
    if (!AL.some(function (a) { return a.anahtar === 'TOPLANTI_TARIHI'; })) AL.forEach(function (a) { if (a.anahtar === 'DILEKCE_TARIHI') a.bugun = true; });
  }
  async function doldurEkrani(aid, id) {
    var A = E.aile(aid); app.innerHTML = '<p class="mut">Şablon hazırlanıyor...</p>';
    var h0 = location.hash, gitti = function () { return location.hash !== h0; }; /* yavaş yüklenen şablon başka sayfaya geçildiyse yeni sayfanın üstüne çizilmez */
    var s, buf, inc, pre = secOku(id), SL = [];
    try {
      SL = await F.sablonlar.liste(); s = SL.filter(function (x) { return x.id === id; })[0];
      if (!s || !E.gorunur(s, ben(), F.dersBul)) throw new Error('Şablon bulunamadı ya da senin branşına ait değil.');
      buf = await F.sablonlar.dosya(s); inc = await F.evrakDocx.incele(buf, null, aid);
    } catch (e) { app.innerHTML = '<div class="btns"><a class="btn x" href="#/evrak/' + aid + '">← ' + esc(A.ad) + '</a></div><p class="bad">' + esc(e.message) + '</p>'; return; }
    if (gitti()) return;
    var H = hafiza(); H.ortak = H.ortak || {}; H.sablon = H.sablon || {}; var onceki = H.sablon[id] || {};
    var AYR = {}; try { if (F.ayar && BEN) AYR = await F.ayar.oku(BEN.id); } catch (e) {}
    if (gitti()) return;
    var seviye = pre.seviye || E.evrakSinif(s) || '';
    // rehberlik/ŞÖK: aynı türün her sınıf seviyesi için ayrı şablonu var; Sınıf / şube seçimi seviyeyi de belirler (başka seviye seçilince o şablon açılır)
    var SLg = SL.filter(function (x) { return x.aile === aid && E.gorunur(x, ben(), F.dersBul) && E.evrakTur(x, aid) === E.evrakTur(s, aid); });
    var kardes = (aid === 'rehberlik' || aid === 'sok') && SLg.length > 1 ? function (g) { var c = E.sihirbazSec(SLg, aid, E.evrakTur(s, aid), String(g)); return c.length === 1 ? c[0] : null; } : null;
    var konusma = inc.konusmaci > 0, katKey = 'katilimci_' + aid, sb = subeler().filter(function (x) { return kardes ? !!kardes(x.charAt(0)) : !seviye || x.charAt(0) === seviye; });
    var oto = aid === 'yillik' || aid === 'bep' || (aid === 'dyk' && !!E.kapsamTahmin(s)); // yalnız sınıf seviyesi seçilir, çerçeve öğretmenin branşından
    // kulüp: seçilen kayıtlı kulüp (sihirbazdan ya da son seçilen); evrak türü yönetmelikse öğrenci/görev formu açılır
    var kTur = aid === 'kulup' ? E.evrakTur(s, 'kulup') : '', KL = [], klp = null;
    if (aid === 'kulup') { try { KL = await F.kulupler.liste(); } catch (e) {} klp = KL.filter(function (k) { return k.id === (pre.kulup || H.ortak.kulupId); })[0] || (KL.length === 1 ? KL[0] : null); if (gitti()) return; }
    var kUyeSay = klp && H.ortak.kulupUye && H.ortak.kulupUye[klp.id] ? H.ortak.kulupUye[klp.id].length : 0;
    var bTur = aid === 'bep' ? E.evrakTur(s, 'bep') : '';
    var yerDa = inc.isaretler.some(function (x) { return x.anahtar === 'TOPLANTI_YERI_DA'; });
    function deger(al) {
      if (/^SINAV_\d_\d$/.test(al.anahtar) && TKV && TKV.tarihler && TKV.tarihler[al.anahtar]) return TKV.tarihler[al.anahtar];
      if (al.tur === 'sinif' && pre.sube) return pre.sube;
      if (al.anahtar === 'REHBER' && AYR.rehber) return AYR.rehber;
      if (al.anahtar === 'RAPOR_NO') return E.raporNo(onceki.AY || '') || onceki.RAPOR_NO || '';
      if (al.anahtar === 'KULUP_ADI' && klp) return klp.ad;
      if (al.anahtar === 'OGRENCI_SAYISI' && aid === 'kulup' && kUyeSay) return String(kUyeSay);
      if (onceki[al.anahtar] != null && al.tur !== 'sistem' && !(al.tur === 'sinif' && seviye && String(onceki[al.anahtar]).charAt(0) !== seviye)) return onceki[al.anahtar];
      if (al.tur === 'sistem') return sistemDegeri(al.anahtar, H, seviye || S.sinifSec || S.bilgi.sinif || '');
      if (al.tur === 'sinif') { var v = pre.sube || S.sinifSec || S.bilgi.sinif || ''; if (sb.length && sb.indexOf(v) < 0) v = sb.filter(function (x) { return !seviye || x.charAt(0) === seviye; })[0] || sb[0]; return !seviye || v.charAt(0) === seviye ? v : (sb.length === 1 ? sb[0] : seviye + '/'); }
      if (al.tur === 'kalici') return H.ortak[al.anahtar] || '';
      return '';
    }
    function bag() { return ''; } // teknik "Word'de: {{...}}" açıklaması gösterilmez
    function girdi(al) {
      var v = deger(al), k = 'data-k="' + al.anahtar + '"';
      if (al.anahtar === 'MUDUR_YRD' && yardimcilar().length > 1) return '<select ' + k + ' style="background:#f1f5f9">' + yardimcilar().map(function (y) { return '<option' + (y === onceki.__yrd ? ' selected' : '') + '>' + esc(y) + '</option>'; }).join('') + '</select>';
      if (al.anahtar === 'RAPOR_NO') return '<input inputmode="numeric" ' + k + ' value="' + esc(v) + '" style="background:#f1f5f9" title="Aydan otomatik: Eylül 1 … Haziran 10">';
      if (al.anahtar === 'TOPLANTI_YERI') return '<input ' + k + ' list="evYer" value="' + esc(v) + '" placeholder="Öğretmenler Odası"><datalist id="evYer">' + YERLER.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
      if (/^ZUMRE_/.test(al.anahtar)) { var ist = /^ZUMRE_UYE_(\d+)$/.exec(al.anahtar), opt2 = ist && +ist[1] > 1 && al.anahtar !== UYE_ILK; return '<input ' + k + ' list="evZum" value="' + esc(v) + '"' + (opt2 ? ' data-istege="1" placeholder="Yoksa boş bırak"' : '') + '>'; }
      // FAZ 6: kayıtlı şubeler varsa elle yazı yok, açılır liste (yarım "5/" yazılamaz)
      // Sınıf / şube her zaman açılır liste: öğretmenin şubeleri; kayıtlı şube yoksa seviye/A–N (yarım "5/" yazılamaz). Tek seçenek kendiliğinden seçili.
      if (al.tur === 'sinif') {
        var kG = kardes ? ['5', '6', '7', '8'].filter(function (g) { return kardes(g); }) : null;
        var secs = sb.length ? sb : kG ? [].concat.apply([], kG.map(tumSubeler)) : tumSubeler(seviye), vv = secs.indexOf(v) >= 0 ? v : (secs.length === 1 ? secs[0] : '');
        var grup = !sb.length && (!seviye || (kG && kG.length > 1));
        return '<select ' + k + '>' + (secs.length > 1 ? '<option value="">Seç</option>' : '') + (grup ? ['5', '6', '7', '8'].filter(function (g) { return secs.some(function (x) { return x.charAt(0) === g; }); }).map(function (g) { return '<optgroup label="' + g + '. sınıf">' + secs.filter(function (x) { return x.charAt(0) === g; }).map(function (x) { return '<option' + (x === vv ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</optgroup>'; }).join('') : secs.map(function (x) { return '<option' + (x === vv ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('')) + '</select>';
      }
      if (al.tur === 'ay') return '<select ' + k + '><option value="">Seç</option>' + E.AY_ADLARI.slice(0, 10).concat(E.AY_ADLARI.slice(10).filter(function (a) { return a === v; })).map(function (a) { return '<option' + (a === v ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>';
      if (al.tur === 'tarih') return '<input type="date" ' + k + ' value="' + esc(v || (al.bugun ? bugunISO() : '')) + '">';
      if (al.tur === 'saat') return '<input type="time" ' + k + ' value="' + esc(v) + '">';
      if (al.tur === 'sayi' || al.tur === 'not') return '<input inputmode="numeric" ' + k + ' value="' + esc(v) + '">';
      // FAZ 9: BEP'te öğrenci elle yazılmaz: seçili Sınıf / şubenin öğrencileri (sinifDegisti doldurur)
      if (al.anahtar === 'OGRENCI_AD' && aid === 'bep') return '<select ' + k + '><option value="">' + (v ? '' : 'Önce Sınıf / şube seç') + '</option>' + (v ? '<option selected>' + esc(v) + '</option>' : '') + '</select>';
      if (al.anahtar === 'OGRENCI_AD') return '<input ' + k + ' list="evOg" value="' + esc(v) + '"><datalist id="evOg"></datalist>';
      return '<input ' + k + ' value="' + esc(v) + '"' + (al.tur === 'sistem' ? ' style="background:#f1f5f9"' : '') + '>';
    }
    var AL = inc.alanlar.filter(function (a) { return a.tur !== 'konusma'; });
    // FAZ 18: kulüpte (aylık rapor hariç) Tarih 1 ve Ay formda yok; indirirken Toplantı tarihinden doldurulur
    var KGIZ = aid === 'kulup' && kTur !== 'aylik' ? AL.filter(function (a) { return a.anahtar === 'TARIH_1' || a.anahtar === 'AY'; }).map(function (a) { return a.anahtar; }) : [];
    // FAZ 21: zümrede ayrı tarih alanı yok: Tarih N ve dilekçe tarihi Toplantı tarihinden; çerçeve/DYK tablo paneli yok
    if (aid === 'zumre' && AL.some(function (a) { return a.anahtar === 'TOPLANTI_TARIHI'; })) KGIZ = AL.filter(function (a) { return /^TARIH_\d+$/.test(a.anahtar) || a.anahtar === 'DILEKCE_TARIHI'; }).map(function (a) { return a.anahtar; });
    else if (aid === 'zumre') { var zt = AL.filter(function (a) { return /^TARIH_\d+$/.test(a.anahtar); }); if (zt.length) { zt[0].ad = 'Toplantı tarihi'; KGIZ = zt.slice(1).map(function (a) { return a.anahtar; }); KGIZ.ilk = zt[0].anahtar; } }
    // kulüp: Tarih 1 yalnız toplantı/dilekçe tarihi varsa gizlenir; yoksa "Belge tarihi" olarak sorulur (dönem/yıl sonu raporu)
    if (aid === 'kulup' && KGIZ.indexOf('TARIH_1') >= 0 && !AL.some(function (a) { return a.anahtar === 'TOPLANTI_TARIHI' || a.anahtar === 'DILEKCE_TARIHI'; })) KGIZ = KGIZ.filter(function (k) { return k !== 'TARIH_1'; });
    if (KGIZ.length) AL = AL.filter(function (a) { return KGIZ.indexOf(a.anahtar) < 0; });
    tarihAdlari(AL, aid);
    /* zümre üyeleri: şablonda olan üye işaretleri sırayla "Zümre üyesi 1, 2…" (Fen taslağında yalnız ZUMRE_UYE_2 var: öğretmenin kendisi üye sayılır) */
    var UYE_ILK = '';
    AL.filter(function (a) { return /^ZUMRE_UYE_\d+$/.test(a.anahtar); }).sort(function (a, b) { return +a.anahtar.split('_').pop() - +b.anahtar.split('_').pop(); })
      .forEach(function (a, i, L) { if (!i) UYE_ILK = a.anahtar; a.ad = L.length === 1 ? 'Zümre üyesi (diğer öğretmen)' : 'Zümre üyesi ' + (i + 1); });
    /* zümre: üyeler tek kutuda, her satır bir üye (15-20 kişi olabilir); satırlar şablondaki üye yerlerine sırayla, fazlası Word'de çoğaltılır */
    var UYELER = aid === 'zumre' ? AL.filter(function (a) { return /^ZUMRE_UYE_\d+$/.test(a.anahtar); }).map(function (a) { return a.anahtar; }).sort(function (a, b) { return +a.split('_').pop() - +b.split('_').pop(); }) : [];
    function uyeSatirlar() { var g = {}; return $('evUye') ? $('evUye').value.split(/\r?\n/).map(function (x) { return x.replace(/^\s*\d+[.)-]\s*/, '').trim(); }).filter(function (x) { var k = x.toLocaleLowerCase('tr'); if (!x || g[k]) return false; g[k] = 1; return true; }) : []; }
    // 4: zümrede sınav tarihi girilmez: ortak sınav tarihleri Öğretmen Dosyası'ndaki "Çalışma Takvimi" PDF'inden (sarı işaretli günler)
    var TKV = null;
    if (aid === 'zumre' && F.takvim && AL.some(function (a) { return /^SINAV_\d_\d$/.test(a.anahtar); })) { try { TKV = await F.takvim.sinavTarihleri(); } catch (e) { TKV = { hata: e.message }; } if (gitti()) return; }
    var TP = aid !== 'zumre' && inc.tablolar && inc.tablolar.length ? tabloPaneli(inc.tablolar, s, H, onceki, { seviye: seviye, oto: oto, kapsam: E.kapsamTahmin(s), haftaGeldi: haftaGeldi,
      kulupForm: aid !== 'kulup' || kTur === 'yonetmelik' || !kTur, kulupId: klp ? klp.id : '', donem: bTur === '1' || bTur === '2' ? bTur : '',
      formOg: aid === 'bep' && AL.some(function (a) { return a.anahtar === 'OGRENCI_AD'; }) && AL.some(function (a) { return a.anahtar === 'SINIF'; }) ? function () {
        var oi = app.querySelector('[data-k="OGRENCI_AD"]'), si = app.querySelector('[data-k="SINIF"]'); if (!oi || !oi.value || !si || !si.value) return null;
        var o = (app._og || []).filter(function (x) { return x.ad === oi.value; })[0], no = app.querySelector('[data-k="OGRENCI_NO"]');
        return { sinif: si.value.trim(), no: String(o ? o.no : (no ? no.value : '')), ad: oi.value };
      } : null }) : null;
    // Yıllık plan tarihi boşsa çerçevenin ilk haftası (yılın başı)
    function haftaGeldi(hs) {
      var t = aid === 'yillik' && app.querySelector('[data-k="TARIH_1"]'); if (!t || t.value) return;
      var w = hs.filter(function (x) { return !x.tatil; })[0], r = w && F.cerceve.tarihAraligi(w.tarih, yilBas()); if (!r) return;
      var d = r.bas; t.value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    // FAZ 6: BEP raporunda yazılı/performans notları tek satırlık tabloda; performans sayısı derse göre (2 ya da 3), değiştirilebilir
    var NOTLAR = AL.filter(function (al) { return al.tur === 'not'; }).sort(function (a, b) { var r = function (x) { var m = /^(YAZILI|PERFORMANS)_(\d+)$/.exec(x.anahtar); return m ? (m[1] === 'YAZILI' ? 0 : 10) + +m[2] : 99; }; return r(a) - r(b); });
    var notTablo = aid === 'bep' && NOTLAR.length > 0, perfVar = NOTLAR.some(function (a) { return a.anahtar === 'PERFORMANS_3'; });
    var perfSay = onceki.__perf || E.performansSayisi(F.dersBul((BEN && BEN.ders) || S.bilgi.ders || ''));
    function notPaneli() {
      return '<h3>Notlar</h3>' + (perfVar ? '<label style="max-width:260px">Performans notu sayısı<select id="evPerf"><option' + (perfSay == 2 ? ' selected' : '') + '>2</option><option' + (perfSay == 3 ? ' selected' : '') + '>3</option></select></label>' : '') +
        '<div class="scroll"><table class="t2 not-tablo"><thead><tr>' + NOTLAR.map(function (al) { return '<th data-not="' + al.anahtar + '">' + esc(al.ad.replace(/ notu$/, '')) + '</th>'; }).join('') + '</tr></thead><tbody><tr>' +
        NOTLAR.map(function (al) { return '<td data-not="' + al.anahtar + '"><input inputmode="numeric" data-k="' + al.anahtar + '" value="' + esc(deger(al)) + '"></td>'; }).join('') + '</tr></tbody></table></div>' +
        '<p id="evNotK" class="mut" style="font-size:12px;margin:2px 0 0"></p>';
    }
    function perfUygula() { var p = $('evPerf'); if (!p) return; app.querySelectorAll('[data-not="PERFORMANS_3"]').forEach(function (x) { x.style.display = p.value === '2' ? 'none' : ''; }); }
    // Bilgiler: öğretmenin doldurması gerekenler üstte; okul, müdür, öğretmen, yıl gibi sistemden dolu gelenler katlanır kutuda (özet satırıyla)
    function bilgilerHtml() {
      var gor = AL.filter(function (al) { return (!notTablo || al.tur !== 'not') && !(UYELER.length && UYELER.indexOf(al.anahtar) >= 0); }), sis = [], dol = [];
      // kendiliğinden dolan alanlar (seçilen kulübün adı, aydan rapor no) da sistem kutusuna: öğretmen yalnız gerekeni görsün
      var oto = function (al) { return (al.anahtar === 'KULUP_ADI' && klp) || al.anahtar === 'RAPOR_NO' || (al.anahtar === 'OGRENCI_SAYISI' && uyeSayiOto); };
      gor.forEach(function (al) { var v = deger(al); if (al.anahtar === 'OGRENCI_SAYISI' && (uyeSayiOto || sinifSayiOto)) { sis.push(al); return; }
        if (/^SINAV_\d_\d$/.test(al.anahtar) && v && TKV && TKV.tarihler) { sis.push(al); return; } /* takvimden geldi: formda sorulmaz */
        if (al.anahtar === 'MUDUR_YRD' && yardimcilar().length > 1) dol.push(al); else if ((al.tur === 'sistem' || al.anahtar === 'MUDUR_YRD' || oto(al) || (al.anahtar === 'REHBER' && AYR.rehber)) && (v || (al.anahtar === 'MUDUR_YRD' && yardimcilar().length))) sis.push(al); else dol.push(al); });
      var kutu = function (L) { return L.map(function (al) { return '<label>' + esc(al.ad) + bag(al) + girdi(al) + '</label>'; }).join(''); };
      var tkvNot = TKV ? (TKV.tarihler ? '<p class="takvim-not" style="color:#64748b;font-size:13px;margin:0 0 8px">Ortak sınav tarihleri "' + esc(TKV.kaynak || 'Çalışma Takvimi') + '" belgesinden alındı.</p>' : '<p class="note takvim-not">Sınav tarihleri: ' + esc(TKV.hata || 'bulunamadı') + '</p>') : '';
      var uyeKutu = UYELER.length ? '<label class="uye-kutu" style="display:block;margin-top:10px">Zümre üyeleri (her satıra bir öğretmen)' +
        '<textarea id="evUye" rows="8" style="width:100%" placeholder="Ayşe KAYA&#10;Ali DEMİR&#10;Can YILMAZ">' + esc(onceki.__uyeler != null ? onceki.__uyeler : UYELER.map(function (k) { return onceki[k] || ''; }).filter(Boolean).join('\n')) + '</textarea>' +
        '<small id="evUyeS" class="mut"></small></label>' : '';
      return '<div class="panel"><h2 style="margin-top:0">Bilgiler</h2>' + tkvNot + (dol.length ? '<div class="grid2" id="evForm">' + kutu(dol) + '</div>' : '<div id="evForm"></div>') + uyeKutu +
        (sis.length ? '<div id="evSis" class="grid2" hidden>' + kutu(sis) + '</div>' : '') +
        '<datalist id="evZum"></datalist>';
    }
    var uyeSayiOto = aid === 'kulup' && !!TP && kTur === 'yonetmelik'; // kulüp yönetmeliği: öğrenci sayısı Üyeler adımındaki listeden
    /* sınıf belgelerinde (rehberlik, ŞÖK, BEP…) öğrenci sayısı seçilen şubenin kayıtlı öğrencilerinden; formda sorulmaz */
    var sinifSayiOto = aid !== 'kulup' && aid !== 'dyk' && AL.some(function (a) { return a.anahtar === 'SINIF'; }) && AL.some(function (a) { return a.anahtar === 'OGRENCI_SAYISI'; });
    var katPanel = konusma || (A.konusma && aid !== 'zumre'); // zümrede katılımcı kutusu yok: müdür yrd. sistemden, başkan/üyeler alanlardan
    // Adım adım: (Katılımcılar) → Bilgiler → (tablolar/üyeler); indirme düğmeleri son adımda
    var kulupP = aid === 'kulup' ? '<div class="panel"><div class="grid2"><label>Kulüp' + (KL.length ? '<select id="evKul"><option value="">Seç</option>' + KL.map(function (k) { return '<option value="' + esc(k.id) + '"' + (klp && k.id === klp.id ? ' selected' : '') + '>' + esc(k.ad) + ' Kulübü</option>'; }).join('') + '</select>' : '<input disabled value="Yönetici henüz kulüp eklemedi">') + '</label></div>' +
        (klp && !Object.keys(klp.plan || {}).length && kTur !== 'yonetmelik' ? '<p class="note" style="margin-bottom:0">Bu kulübün çalışma planı sistemde yok.</p>' : '') + '</div>' : '';
    var katP = katPanel ? '<div class="panel"><h2 style="margin-top:0">Katılımcılar</h2>' +
        '<textarea id="evKat" rows="7" style="width:100%" placeholder="Her satıra bir kişi:&#10;Ayşe DEMİR - Türkçe&#10;Ali KAYA - Matematik">' + esc(H.ortak[katKey] || '') + '</textarea>' +
        (konusma ? '<label style="max-width:360px">Yazman<select id="evYaz"><option value="">Yok</option></select></label>' : '') + '<div id="evDag" class="mut"></div></div>' : '';
    var bilgiP = bilgilerHtml() + (notTablo ? notPaneli() : '') + '</div>';
    var ADIM = [];
    if (katP) { ADIM.push(['Katılımcılar', kulupP + katP]); ADIM.push(['Bilgiler', bilgiP]); } else ADIM.push(['Bilgiler', kulupP + bilgiP]);
    if (TP) ADIM.push([aid === 'kulup' ? 'Üyeler' : aid === 'bep' ? 'Gelişim alanları' : 'Tablolar', TP.html]);
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak/' + aid + '">← ' + esc(A.ad) + '</a></div><h1>' + esc(belgeBaslik(aid, s, seviye, klp)) + '</h1>' + (yonetici() ? '<p class="mut sablon-ad">Şablon: ' + esc(s.ad) + '</p>' : '') +
      (inc.isaretler.length || TP ? '' : '<div class="note">Bu taslakta işaret yok; olduğu gibi iner.</div>') +
      '<ol class="adim-yolu" id="evYol"></ol>' +
      ADIM.map(function (x, i) { return '<section class="adim" data-i="' + i + '" data-ad="' + esc(x[0]) + '">' + x[1] + '</section>'; }).join('') +
      '<div class="panel adim-alt" id="evAlt"><div class="btns" style="margin-top:0"><button class="btn x" type="button" id="evGeri">← Geri</button><button class="btn o" type="button" id="evIleri">İleri →</button>' + kdDugme('evIndir') + '</div><div id="evSon"></div></div>' + belgelerimHtml();
    // adım geçişleri: boş kalan adım (ör. içinde ayar olmayan tablo paneli) atlanır
    var adimNo = 0;
    function adimlar() { return [].filter.call(app.querySelectorAll('section.adim'), function (x) { return x.querySelector('input, select, textarea, table, button'); }); }
    function adimGoster(n) {
      var L = adimlar(); if (!L.length) return; adimNo = Math.max(0, Math.min(n, L.length - 1));
      app.querySelectorAll('section.adim').forEach(function (x) { x.hidden = L.indexOf(x) !== adimNo; });
      var alt = $('evAlt'); alt.classList.toggle('son', adimNo === L.length - 1); alt.classList.toggle('ilk', adimNo === 0);
      var yol = $('evYol'); yol.hidden = L.length < 2;
      yol.innerHTML = L.map(function (x, i) { return '<li class="' + (i === adimNo ? 'aktif' : i < adimNo ? 'bitti' : '') + '"><button type="button" data-adim="' + i + '"' + (i > adimNo ? ' disabled' : '') + '><b>' + (i + 1) + '</b>' + esc(x.getAttribute('data-ad')) + '</button></li>'; }).join('');
    }
    // İleri: bu adımdaki boş alanlar işaretlenir (belgede boş işaret kalırsa dosya zaten üretilmez)
    function adimBos() {
      var L = adimlar(), sec = L[adimNo], bos = [];
      if (!sec) return bos;
      if (sec.querySelector('#evKat') && !katOku().length) bos.push($('evKat'));
      if (sec.querySelector('#evUye') && !uyeSatirlar().length) bos.push($('evUye'));
      sec.querySelectorAll('input[data-k], select[data-k]').forEach(function (i) { if (i.closest('[hidden]') || i.offsetParent === null) return; i.style.outline = ''; if (i.hasAttribute('data-istege')) return; if (!String(i.value || '').trim()) bos.push(i); });
      return bos;
    }
    $('evIleri').onclick = function () {
      var bos = adimBos(), d = $('evSon');
      if (bos.length) { bos.forEach(function (i) { i.style.outline = '2px solid #dc2626'; }); bos[0].focus(); d.className = 'bad'; d.textContent = bos[0].id === 'evKat' ? 'Katılımcıları yaz.' : 'Kırmızı alanları doldur.'; return; }
      d.className = ''; d.textContent = ''; adimGoster(adimNo + 1); window.scrollTo(0, 0);
    };
    $('evGeri').onclick = function () { $('evSon').textContent = ''; adimGoster(adimNo - 1); window.scrollTo(0, 0); };
    $('evYol').onclick = function (e) { var b = e.target.closest && e.target.closest('[data-adim]'); if (b && !b.disabled) adimGoster(+b.getAttribute('data-adim')); };
    // indirme hatası önceki bir adımdaki alandaysa o adıma dön
    new MutationObserver(function () {
      var es = $('evSon'); if (!es || !/bad/.test(es.className)) return; // sayfadan ayrılınca alan yok
      var L = adimlar(), k = [].filter.call(app.querySelectorAll('[data-k]'), function (i) { return /dc2626|220, 38, 38/.test(i.style.outline); })[0], sx = k && k.closest('section.adim');
      if (sx && L.indexOf(sx) >= 0 && L.indexOf(sx) !== adimNo) adimGoster(L.indexOf(sx));
    }).observe($('evSon'), { childList: true, characterData: true, subtree: true, attributes: true });
    setTimeout(function () { adimGoster(0); }, 30);
    belgelerim(aid, s);
    if ($('evPerf')) { $('evPerf').onchange = perfUygula; perfUygula(); }
    // katılımcılar -> yazman listesi, zümre başkanı/üye varsayılanları, dağıtım önizlemesi
    function katOku() { return $('evKat') ? E.katilimcilar($('evKat').value) : []; }
    function katGuncelle() {
      var k = katOku(), y = $('evYaz');
      if (y) { var sec = y.value || onceki.__yazman || ''; y.innerHTML = '<option value="">Yok</option>' + k.map(function (x) { return '<option' + (x.ad === sec ? ' selected' : '') + '>' + esc(x.ad) + '</option>'; }).join(''); }
      app.querySelectorAll('[data-k^="ZUMRE_"]').forEach(function (i) { if (i.value) return; var m = /ZUMRE_(BASKANI|UYE_(\d+))/.exec(i.getAttribute('data-k')); var n = m[1] === 'BASKANI' ? 0 : +m[2]; if (k[n]) i.value = k[n].ad; });
      if ($('evDag')) $('evDag').textContent = k.length ? k.length + ' katılımcı' + (konusma ? ' · kişi başı ' + Math.floor(inc.konusmaci / k.length) + (inc.konusmaci % k.length ? '-' + Math.ceil(inc.konusmaci / k.length) : '') + ' konuşma' : '') : '';
    }
    if ($('evKat')) { $('evKat').oninput = katGuncelle; katGuncelle(); }
    if ($('evKul')) $('evKul').onchange = function () { var v = this.value; H.ortak.kulupId = v; hafizaYaz(H); secYaz(id, pre.seviye, { kulup: v }); doldurEkrani(aid, id); };
    // rapor no aydan; toplantı yerinin metindeki hâli; zümre başkanı/üye önerileri
    var ayI = app.querySelector('[data-k="AY"]'), noI = app.querySelector('[data-k="RAPOR_NO"]');
    // DYK: kursun sona erdiği tarih = bitiş tarihi; aylık raporda ay seçilince "… tarihleri arasında" ayın ilk ve son günü
    var qk = function (k) { return app.querySelector('[data-k="' + k + '"]'); };
    // dilekçe tarihi boşsa ya da toplantı tarihiyle aynıysa toplantı tarihini izler
    if (qk('TOPLANTI_TARIHI') && qk('DILEKCE_TARIHI')) { var tpo = qk('TOPLANTI_TARIHI').value; if (!qk('DILEKCE_TARIHI').value) qk('DILEKCE_TARIHI').value = tpo;
      qk('TOPLANTI_TARIHI').addEventListener('change', function () { var dk = qk('DILEKCE_TARIHI'); if (!dk.value || dk.value === tpo) dk.value = this.value; tpo = this.value; }); }
    // sistem alanı boşsa gri görünmesin (doldurulacak alan)
    app.querySelectorAll('#evForm input[style*="f1f5f9"]').forEach(function (i) { if (!i.value) i.style.background = ''; });
    if (aid === 'dyk' && qk('TARIH_2') && qk('TARIH_3')) qk('TARIH_2').addEventListener('change', function () { if (!qk('TARIH_3').value) qk('TARIH_3').value = this.value; });
    if (aid === 'dyk' && ayI && qk('TARIH_1') && qk('TARIH_2') && !qk('TARIH_3')) {
      var ayAralik = function () { var n = E.AY_ADLARI.indexOf(ayI.value); if (n < 0) return; var ayNo = (n + 8) % 12, yil = ayNo >= 8 ? yilBas() : yilBas() + 1, f2 = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        qk('TARIH_1').value = f2(new Date(yil, ayNo, 1)); qk('TARIH_2').value = f2(new Date(yil, ayNo + 1, 0)); };
      ayI.addEventListener('change', ayAralik); if (!qk('TARIH_1').value) ayAralik();
    }
    if (ayI && noI) { var noYaz = function () { var n = E.raporNo(ayI.value); if (n) noI.value = n; }; ayI.addEventListener('change', noYaz); noYaz(); }
    var yerI = app.querySelector('[data-k="TOPLANTI_YERI"]');
    if (yerI && $('evYerOn')) { var yerYaz = function () { $('evYerOn').textContent = yerI.value.trim() ? 'Metinde: "… okulumuzun ' + E.bulunma(yerI.value) + ' …"' : ''; }; yerI.addEventListener('input', yerYaz); yerYaz(); }
    if (app.querySelector('[data-k^="ZUMRE_"]') || $('evUye')) bransArkadaslari().then(function (L) {
      if ($('evZum')) $('evZum').innerHTML = L.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('');
      var ue = $('evUye'); if (ue && !ue.value.trim() && L.length) { var bI = qk('ZUMRE_BASKANI'), bA = bI ? bI.value.trim().toLocaleLowerCase('tr') : ''; ue.value = L.filter(function (x) { return x.toLocaleLowerCase('tr') !== bA; }).join('\n'); uyeSay(); }
    }).catch(function () {});
    function uyeSay() { var s = $('evUyeS'); if (s) { var n = uyeSatirlar().length; s.textContent = n ? n + ' üye' : ''; } }
    if ($('evUye')) { $('evUye').addEventListener('input', uyeSay); uyeSay(); }
    // sınıf değişince öğrenci listesi ve öğrenci sayısı
    async function sinifDegisti() {
      var si = app.querySelector('[data-k="SINIF"]'); if (!si) return; var L = [];
      var dA = app.querySelector('[data-k="DERS_ADI"]'); if (dA && si.value) dA.value = dersAdiSinif(dA.value || (BEN && BEN.ders) || S.bilgi.ders, si.value); // FAZ 16
      try { L = await ogrenciler(si.value); } catch (e) {}
      var dl = $('evOg'); if (dl) dl.innerHTML = L.map(function (o) { return '<option value="' + esc(o.ad) + '">' + esc(o.no) + '</option>'; }).join('');
      var elle = app.querySelector('input[data-k="OGRENCI_AD"][data-elle]'); // şube değişti: elle yazma kutusu yeniden listeye döner
      if (elle) { var sx = document.createElement('select'); sx.setAttribute('data-k', 'OGRENCI_AD'); elle.parentNode.replaceChild(sx, elle); ogI = sx; sx.onchange = ogDegisti; }
      var os_ = app.querySelector('select[data-k="OGRENCI_AD"]');
      if (os_) { var eskiAd = os_.value;
        os_.innerHTML = '<option value="">' + (!si.value ? 'Önce Sınıf / şube seç' : L.length ? 'Öğrenci seç' : 'Bu şubede öğrenci yok') + '</option>' + L.map(function (o) { return '<option value="' + esc(o.ad) + '"' + (o.ad === eskiAd ? ' selected' : '') + '>' + esc(o.no + ' - ' + o.ad) + '</option>'; }).join('') + (si.value ? '<option value="__elle">✎ Listede yok – adı elle yaz</option>' : '');
        if (!L.length && si.value) os_.options[0].textContent = 'Kayıtlı öğrenci yok – adı elle yaz';
        if (os_.value !== eskiAd) { var no_ = app.querySelector('[data-k="OGRENCI_NO"]'); if (no_) no_.value = ''; } }
      var os = app.querySelector('[data-k="OGRENCI_SAYISI"]'); if (os && !os.value && L.length) os.value = L.length;
      app._og = L;
    }
    var sinifI = app.querySelector('[data-k="SINIF"]');
    if (sinifI) { sinifI.onchange = function () {
      var g = this.value.charAt(0), k = kardes && /^[5-8]$/.test(g) ? kardes(g) : null; if (k && k.id === s.id) k = null;
      if (k) { secYaz(k.id, g, { sube: this.value }); app.innerHTML = '<p class="mut">' + esc(g) + '. sınıf belgesi açılıyor...</p>'; location.replace('#/evrak/' + aid + '/' + k.id); return; }
      sinifDegisti(); }; sinifDegisti(); }
    if (TP) TP.baslat(sinifI ? sinifI.value : '');
    // içinde ayar olmayan tablo paneli (yalnız başlık) gösterilmez
    setTimeout(function () { var evTab = $('evTab'); if (evTab && !evTab.querySelector('input, select, textarea, table, button')) evTab.remove(); }, 0);
    // sistem kutusunun özet satırı, içindeki değerler (rapor no gibi) değişince güncel kalsın
    var sisK = app.querySelector('details.sistem-bilgi');
    if (sisK) { var ozetYaz = function () { var sm = sisK.querySelector('summary small'); if (sm) sm.textContent = [].map.call(sisK.querySelectorAll('[data-k]'), function (i) { var v = String(i.value || '').trim(); return v && i.getAttribute('data-k') === 'RAPOR_NO' ? 'Rapor no ' + v : v; }).filter(Boolean).join(' · '); };
      sisK.parentNode.addEventListener('change', function () { setTimeout(ozetYaz, 0); }); sisK.addEventListener('input', ozetYaz); }
    var ogI = app.querySelector('[data-k="OGRENCI_AD"]');
    function ogDegisti() {
      if (ogI.value === '__elle') { // listede olmayan öğrenci: seçim kutusu yazı kutusuna döner
        var yeni = document.createElement('input'); yeni.setAttribute('data-k', 'OGRENCI_AD'); yeni.placeholder = 'Öğrencinin adı soyadı'; yeni.autocomplete = 'off'; yeni.setAttribute('data-elle', '1');
        ogI.parentNode.replaceChild(yeni, ogI); ogI = yeni; ogI.onchange = ogDegisti; ogI.focus();
        var n0 = app.querySelector('[data-k="OGRENCI_NO"]'); if (n0) n0.value = ''; return;
      }
      var o = (app._og || []).filter(function (x) { return x.ad === ogI.value; })[0], n = app.querySelector('[data-k="OGRENCI_NO"]'); if (o && n) n.value = o.no;
      // FAZ 9: e-okul ekranına yapıştırılmış notlar (aynı şube + okul no) → yazılı / performans alanları
      var si = app.querySelector('[data-k="SINIF"]'), N = o && si ? eokulNotlari(si.value, o.no) : null, d = $('evNotK');
      // önceki öğrenci için listeden gelen notlar yeni öğrenciye taşınmasın (elle yazılanlara dokunulmaz)
      (app._otoNot || []).forEach(function (k) { var i = app.querySelector('[data-k="' + k + '"]'); if (i && i.value === i.dataset.oto) i.value = ''; });
      app._otoNot = [];
      if (!N) { if (d) d.textContent = o && NOTLAR.length ? 'Bu öğrencinin kayıtlı notu yok (Ölçekler > E-Okul notları ekranına bu şubenin notları yapıştırılmamış); notları elle yaz.' : ''; return; }
      var say = 0; Object.keys(N).forEach(function (k) { var i = app.querySelector('[data-k="' + k + '"]'); if (i) { i.value = N[k]; i.dataset.oto = N[k]; app._otoNot.push(k); say++; } });
      if (d) d.textContent = say ? say + ' not e-okul listesinden geldi (' + si.value + ').' : '';
    }
    if (ogI) ogI.onchange = ogDegisti;
    $('evIndir').onclick = async function () {
      var form = {}, d = $('evSon'), b = this;
      app.querySelectorAll('input[data-k], select[data-k], textarea[data-k]').forEach(function (i) { form[i.getAttribute('data-k')] = String(i.value || '').trim(); i.style.outline = ''; });
      if (UYELER.length) {
        var us = uyeSatirlar(), bk = String(form.ZUMRE_BASKANI || '').toLocaleLowerCase('tr'), enB = +UYELER[UYELER.length - 1].split('_').pop();
        us = us.filter(function (x) { return x.toLocaleLowerCase('tr') !== bk; }); /* başkan üye listesinde de yazılmışsa iki kez sayılmaz */
        if (!us.length) { var ue = $('evUye'); ue.style.outline = '2px solid #dc2626'; ue.focus(); d.className = 'bad'; d.textContent = 'Zümre üyelerini yaz (her satıra bir öğretmen).'; return; }
        UYELER.forEach(function (k, i) { form[k] = us[i] || ''; });
        us.slice(UYELER.length).forEach(function (x, i) { form['ZUMRE_UYE_' + (enB + i + 1)] = x; });
      }
      if (uyeSayiOto && klp && 'OGRENCI_SAYISI' in form) { var tu = TP && TP.uyeler ? TP.uyeler() : [], hu = tu.length ? tu : (((hafiza().ortak || {}).kulupUye || {})[klp.id] || []); /* ekrandaki liste önce: kayıtta ancak TP.veri yazar */ if (hu.length) form.OGRENCI_SAYISI = String(hu.length); else if (!form.OGRENCI_SAYISI) { d.className = 'bad'; d.textContent = 'Üyeler adımında kulübün öğrencilerini ekle.'; return; } }
      // FAZ 16: 8. sınıf belgesinde Sosyal Bilgiler → T.C. İnkılap Tarihi ve Atatürkçülük (sınıf alanından, yoksa seçilen seviyeden)
      if (sinifSayiOto && form.SINIF) {
        var sn = 0; try { sn = (await ogrenciler(form.SINIF)).length; } catch (e) { sn = 0; }
        if (sn) form.OGRENCI_SAYISI = String(sn);
        else if (!form.OGRENCI_SAYISI) { var oi = app.querySelector('[data-k="OGRENCI_SAYISI"]'); if (oi) { var sg0 = oi.closest('#evSis'); if (sg0) sg0.hidden = false; oi.style.outline = '2px solid #dc2626'; oi.focus(); } d.className = 'bad'; d.textContent = form.SINIF + ' şubesinde kayıtlı öğrenci yok; öğrenci sayısını yaz. (dosya indirilmedi)'; return; }
      }
      if (KGIZ.length) { var kt =form.TOPLANTI_TARIHI || (KGIZ.ilk && form[KGIZ.ilk]) || form.DILEKCE_TARIHI || ''; KGIZ.forEach(function (k) { form[k] = k === 'AY' ? ayAdiTarih(kt) : kt; }); }
      var gD = (form.SINIF || '').charAt(0) || (form.SINIF_NO || '').charAt(0) || seviye || ($('evSev') ? $('evSev').value : '') || '';
      if (form.DERS_ADI) form.DERS_ADI = dersAdiSinif(form.DERS_ADI, gD); else if (gD && inc.isaretler.some(function (x) { return /^DERS_ADI/.test(x.anahtar); })) form.DERS_ADI = dersAdiSinif((BEN && BEN.ders) || S.bilgi.ders || '', gD);
      // hatırla: kalıcı alanlar herkes için, diğerleri bu şablon için
      AL.forEach(function (al) { if (al.tur === 'kalici' && form[al.anahtar]) H.ortak[al.anahtar] = form[al.anahtar]; });
      var kayit = {}; AL.forEach(function (al) { if (al.tur !== 'sistem' && al.tur !== 'kalici') kayit[al.anahtar] = form[al.anahtar]; });
      if ($('evUye')) kayit.__uyeler = $('evUye').value;
      if ($('evKat')) H.ortak[katKey] = $('evKat').value; if ($('evYaz')) kayit.__yazman = $('evYaz').value; if (form.MUDUR_YRD) kayit.__yrd = form.MUDUR_YRD;
      var perf2 = $('evPerf') && $('evPerf').value === '2'; if ($('evPerf')) kayit.__perf = +$('evPerf').value;
      if (perf2) delete form.PERFORMANS_3;
      var tv = TP ? TP.veri(form) : null; if (tv && tv.kayit) kayit.__tablo = tv.kayit;
      H.sablon[id] = kayit; hafizaYaz(H);
      if (tv && tv.hata) { d.className = 'bad'; d.textContent = tv.hata + ' (dosya indirilmedi)'; return; }
      // sihirbaz Sınıf alanına "5/" yazar: şube harfi girilmeden belge "5/ SINIFI" olurdu
      if (/\/\s*$/.test(form.SINIF || '')) { var sx = app.querySelector('[data-k="SINIF"]'); if (sx) { sx.style.outline = '2px solid #dc2626'; sx.focus(); } d.className = 'bad'; d.textContent = 'Sınıf / şube alanında şube harfini tamamla (örnek: ' + form.SINIF + 'A). Dosya indirilmedi.'; return; }
      if (aid === 'kulup' && KL.length && !klp) { d.className = 'bad'; d.textContent = 'Üstten kulübü seç. (dosya indirilmedi)'; return; }
      var kulupVeri = aid === 'kulup' ? { ad: form.KULUP_ADI || (klp && klp.ad) || '', alanlar: klp ? klp.alanlar || [] : [], isbirligi: klp ? klp.isbirligi || [] : [], plan: klp ? klp.plan || {} : {}, ay: form.AY || '' } : null;
      b.disabled = true; d.className = 'mut'; d.textContent = 'Hazırlanıyor...'; await (F.ciz ? F.ciz() : 0); // FAZ 21: önce ekran çizilsin
      try {
        if (inc.tablolar.indexOf('ogrenciListe') >= 0 && form.SINIF) { try { app._og = await ogrenciler(form.SINIF); } catch (e) { app._og = []; } }
        var dBuf = buf, ekUyari = [], ekBilgi = '';
        if (aid === 'rehberlik' && E.evrakTur(s, 'rehberlik') === 'aylik') {
          var ra = await rehberAylikBuf(buf, SL, gD, form.AY || form.AY_ADI || '');
          if (ra.hata) { d.className = 'bad'; d.textContent = ra.hata + ' (dosya indirilmedi)'; return; }
          dBuf = ra.buf; ekUyari = ra.uyari || []; ekBilgi = ra.bilgi || '';
        }
        if (kulupVeri && kulupVeri.ay) kulupVeri.haftalar = await ayHaftalari(gD, kulupVeri.ay);
        if (aid === 'kulup' && kTur === 'yonetmelik' && F.kulupYon && F.toplanti) { await yonetmelikUret(form, kulupVeri, tv ? tv.veri.kulup : null, d, s); return; }
        var r = await F.evrakDocx.doldur(dBuf, form, { katilimcilar: katOku(), yazman: $('evYaz') ? $('evYaz').value : '', ogrenciler: inc.tablolar.indexOf('ogrenciListe') >= 0 ? (app._og || []) : [], tablo: tv ? tv.veri : null, aile: aid, kulup: kulupVeri, satirSil: perf2 ? ['PERFORMANS_3'] : [], tekSayfa: aid === 'rehberlik' && /^(donem|yilsonu|aylik)$/.test(E.evrakTur(s, 'rehberlik')) });
        if (r.hata) {
          var adlar = r.eksik.map(function (k) { var t = E.taban(k).taban; if (/^SINIF_/.test(t)) t = 'SINIF'; if (t === 'DERS_OGRETMENI') t = 'DERS_ADI'; var i = app.querySelector('[data-k="' + t + '"]'); if (i) { i.style.outline = '2px solid #dc2626'; var dt = i.closest('details'); if (dt) dt.open = true; var sg = i.closest('#evSis'); if (sg) sg.hidden = false; } var a = AL.filter(function (x) { return x.anahtar === t; })[0]; return a ? a.ad : (E.alan ? (E.alan(t) || {}).ad || t : t); });
          d.className = 'bad'; d.textContent = r.hata + (adlar.length ? ' Doldur: ' + adlar.filter(function (x, i) { return adlar.indexOf(x) === i; }).join(', ') : '') + ' (dosya indirilmedi)'; return;
        }
        var sinif = form.SINIF ? form.SINIF.replace('/', '-') + '_' : (oto && $('evSev') ? $('evSev').value + '_sinif_' : '');
        if (aid === 'kulup' && kulupVeri.ad) sinif = kulupVeri.ad.replace(/[\s,]+/g, '_') + '_' + sinif;
        if (aid === 'bep' && tv && tv.veri && tv.veri.bep && tv.veri.bep.ogrenciler) { var bo = tv.veri.bep.ogrenciler[0]; sinif = bo.sinif.replace('/', '') + '_' + bo.ad.replace(/\s+/g, '_') + '_'; }
        // dosya ve kayıt adı belgenin adıyla: "6-C Rehberlik 1. Dönem Sonu Raporu" (şablon dosya adı değil)
        var bAd = belgeBaslik(aid, s, '', klp); if (aid === 'kulup' && kulupVeri.ad && bAd.indexOf(kAd(kulupVeri.ad)) < 0) bAd = kAd(kulupVeri.ad) + ' Kulübü ' + bAd.replace(/^Kulüp /, '');
        var onEk = form.SINIF ? form.SINIF.replace('/', '-') + ' ' : (oto && $('evSev') ? $('evSev').value + '. Sınıf ' : (seviye ? seviye + '. Sınıf ' : ''));
        if (aid === 'bep' && tv && tv.veri && tv.veri.bep && tv.veri.bep.ogrenciler) { var bo2 = tv.veri.bep.ogrenciler[0]; onEk = bo2.sinif.replace('/', '-') + ' ' + bo2.ad + ' '; }
        var dosAd = onEk + bAd + '.docx';
        indir(r.bytes, dosAd);
        var ozet = (ekBilgi ? '<br><span class="mut">' + esc(ekBilgi) + '</span>' : '') + (ekUyari.length ? '<br><span class="bad">' + ekUyari.map(esc).join('<br>') + '</span>' : ''); /* yalnız uyarılar gösterilir */
        if (r.tablo) { var tr = {}; r.tablo.rapor.forEach(function (x) { tr[x.tur] = tr[x.tur] || { satir: x.satir, adet: 0 }; tr[x.tur].adet++; });
          void tr; if (r.tablo.uyari.length) ozet += '<br><span class="bad">' + r.tablo.uyari.filter(function (x, i, a) { return a.indexOf(x) === i; }).map(esc).join('<br>') + '</span>'; }
        d.className = 'ok'; d.innerHTML = bitisYazi('') + ozet;
        if (F.belgeler) {
          /* AY alanı olmayan aylık raporlar (DYK aylık: "TARIH_1 - TARIH_2 arasında") ayı ilk tarihten alır; yoksa her ay aynı adla eskisinin üstüne yazılıyordu */
          var ayAd = form.AY || form.AY_ADI || (/aylık/i.test(s.ad || '') ? ayTarihten(form.TARIH_1 || form.TOPLANTI_TARIHI || form.DILEKCE_TARIHI) : ''), u = await F.belgeler.uretilen({ aile: aid, sablonAd: s.ad + (ayAd ? ' ' + ayAd : ''), ad: onEk.replace(/^(\d)-/, '$1/') + bAd + (ayAd ? ' (' + ayAd + ')' : ''), ay: ayAd, sinif: form.SINIF || '', ders: form.DERS_ADI || (BEN && BEN.ders) || '', dosyaAdi: dosAd }, r.bytes);
          if (u) d.innerHTML = bitisYazi(u) + ozet + '<br><span class="bad">' + F.belgeler.uyariHtml(u) + '</span>';
          belgelerim(aid, s);
        }
      } catch (e) { d.className = 'bad'; d.textContent = 'Oluşturulamadı: ' + e.message; } finally { b.disabled = false; if (d.scrollIntoView) d.scrollIntoView({ block: 'nearest' }); }
    };
  }

  /* ---------- FAZ 7: şablonsuz planlar (yıllık plan Excel, BEP planı ve DYK yıllık planı Word) ---------- */
  // FAZ 18: '2026-09-15' ya da '15.09.2026' → 'Eylül' (boşsa bugünün ayı)
  function ayAdiTarih(s) {
    var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], m = /^(\d{4})-(\d{1,2})/.exec(s || '') || /^\d{1,2}[.\/]\s*(\d{1,2})[.\/]/.exec(s || '');
    var n = m ? +(m.length > 2 ? m[2] : m[1]) : new Date().getMonth() + 1; return AY[n - 1] || AY[new Date().getMonth()];
  }
  function seviyeVars(g) { if (/^[5-8]$/.test(g || '')) return g; var s = subeler()[0]; return s && /^[5-8]/.test(s) ? s.charAt(0) : '5'; }
  // öğretmenin sınıftaki çerçevesi (Sosyal 8 → İnkılap; İngilizce ÇYDEM → ingilizce_cydem)
  function cerId(g) { var d = BEN ? BEN.ders : (S.bilgi.ders || S.dersId); return F.programTur ? F.programTur.cerceveId(d, g) : (F.dersBul(d) || ''); }
  /* Ayın çerçeve haftaları (tatil satırları dahil); çerçeve yoksa null */
  async function ayHaftalari(g, ay) {
    if (!ay) return null; g = /^[5-8]$/.test(g || '') ? g : seviyeVars(g);
    try { var h = F.tablo.sec(await cerceveHaftalar(cerId(g), g), { tur: 'ay', ay: ay }); return h.length ? h : null; } catch (e) { return null; }
  }
  /* Rehberlik aylık raporu: kazanımlar sınıfın kendi yıllık çalışma planından hafta hafta (başka sınıfın planı kullanılmaz) */
  async function rehberAylikBuf(buf, SL, g, ay) {
    var RA = F.rehberAylik; if (!RA) return { buf: buf };
    if (!/^[5-8]$/.test(g || '')) return { hata: 'Sınıf / şube seç.' };
    if (!ay) return { hata: 'Ay seç.' };
    var pl = (SL || []).filter(function (x) { return x.aile === 'rehberlik' && E.evrakTur(x, 'rehberlik') === 'senebasi' && E.evrakSinif(x) === g && E.gorunur(x, ben(), F.dersBul); })[0];
    if (!pl) return { hata: g + '. sınıf rehberlik yıllık çalışma planı şablonu yok; başka sınıfın kazanımı kullanılmaz.' };
    var pz = await JSZip.loadAsync(await F.sablonlar.dosya(pl)), ls = RA.maddeler(await pz.file('word/document.xml').async('string'), ay);
    var hs = await ayHaftalari(g, ay), uyari = [];
    if (!hs) { hs = RA.takvimHaftalari(ay, (BEN && BEN.yil) || (S.bilgi && S.bilgi.yil) || ''); uyari.push('Çerçeve okunamadı; haftalar takvimden, tatil haftası işaretlenmedi.'); }
    if (!ls.length) uyari.push(g + '. sınıf planında ' + ay + ' ayı için kazanım bulunamadı.');
    var z = await JSZip.loadAsync(buf), r = RA.doldur(await z.file('word/document.xml').async('string'), hs, ls);
    if (!r.adet) return { buf: buf, uyari: ['Rapor tablosunda hafta bölümü bulunamadı; kazanımlar yazılmadı.'] };
    z.file('word/document.xml', r.xml);
    var nt = hs.filter(function (h) { return h.tatil; }).length;
    return { buf: await z.generateAsync({ type: 'arraybuffer' }), uyari: uyari, bilgi: 'Kazanımlar ' + g + '. sınıf yıllık planının ' + ay + ' ayından: ' + ls.length + ' kazanım, ' + hs.length + ' hafta' + (nt ? ' (' + nt + ' tatil haftası boş)' : '') + '.' };
  }
  function dersAdi(id) {
    var k = F.programTur ? F.programTur.coz(id)[0] : id, d = F.DERSLER.filter(function (x) { return x.id === k; })[0], a = d ? d.ad : ((BEN && BEN.ders) || '');
    return a.toLocaleLowerCase('tr').replace(/(^|\s)(\S)/g, function (m, a1, b1) { return a1 + b1.toLocaleUpperCase('tr'); }).replace(/\sVe\s/g, ' ve ').replace(/^T\.c\./, 'T.C.');
  }
  async function cerceveBuf(id) { if (!id) throw new Error('Branşın kayıtlı değil; çerçeve seçilemedi (Bilgilerim\'den branşını yaz).'); var b = await F.depo.oku('cerceve/' + id); if (!b) throw new Error(dersAdi(id) + ' çerçevesi henüz yüklenmemiş (yönetici: Branşlar > Çerçeve).'); return b; }
  function sinifSecHtml(g) { return '<label>Sınıf<select id="plS">' + ['5', '6', '7', '8'].map(function (n) { return '<option' + (n === g ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>'; }
  function geriHtml() { var g = evrakGeri(); return '<div class="btns no-print"><a class="btn x" href="' + g[0] + '">← ' + g[1] + '</a></div>'; }
  function isimli(b) { var e = b.textContent; b.disabled = true; b.textContent = 'Hazırlanıyor...'; return function () { b.disabled = false; b.textContent = e; }; }
  // Ders Yıllık Planı (eski downloadPlanExcel): çerçevenin sınıf sayfası tek sayfalık Excel; müdür sistemden
  function yillikEkrani(g) {
    g = seviyeVars(g);
    // FAZ 18: yalnız Excel (PDF/Word düğmesi ve açıklama yok)
    app.innerHTML = geriHtml() + '<h1>Yıllık Plan</h1><div class="panel">' +
      '<div class="grid2">' + sinifSecHtml(g) + '<label>Onay tarihi<input id="plT" type="date"></label></div>' +
      '<div class="btns"><button class="btn g excel-tek" id="plI" data-tur="excel">' + (kayitVar() ? KAYDET_DUGME : 'Excel İndir') + '</button></div><div id="plD"></div></div>' + belgelerimHtml();
    belgelerim('yillik');
    // FAZ 15: aynı plan PDF (yatay), Word ya da Excel olarak iner; Öğretmen Dosyası'na Excel kaydedilir
    Array.prototype.forEach.call(document.querySelectorAll('[data-tur]'), function (bt) { bt.onclick = yillikIndir; });
    async function yillikIndir() {
      var tur = this.getAttribute('data-tur'), d = $('plD'), bitti = isimli(this), sv = $('plS').value, B = BEN || {}; d.className = ''; d.innerHTML = '';
      try {
        var id = cerId(sv), buf = await cerceveBuf(id), dAd = dersAdi(id);
        var r = await F.yillikExcel.uret(buf, { JSZip: root.JSZip, sinif: sv, okul: B.okul || S.bilgi.okul || '', yil: B.yil || S.bilgi.yil || '', ders: dAd, ogretmen: B.ogretmen || S.bilgi.ogretmen || '', mudur: B.mudur || S.bilgi.mudur || '', tarih: $('plT').value });
        var gor = sv + '. Sınıf ' + dAd + ' Yıllık Plan.xlsx', ad = F.dosyaAdiUzanti(gor), mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', a = document.createElement('a');
        if (tur === 'excel' && kayitVar()) { /* kaydet: listeden indirilir */ } else if (tur === 'excel') { if (F.indir && F.indir.blob) F.indir.blob(r.bytes, ad, mime); else { a.href = URL.createObjectURL(new Blob([r.bytes], { type: mime })); a.download = ad; document.body.appendChild(a); a.click(); a.remove(); } } // FAZ 19: kayıttan sonra iner
        else ad = (await F.indir.excelCevir(r.bytes, tur, gor)).ad;
        var uy = F.belgeler ? await F.belgeler.uretilen({ aile: 'yillik', ad: gor.replace(/\.xlsx$/, ''), sablonAd: 'yıllık plan', sinif: sv, ders: dAd, mime: mime, dosyaAdi: F.dosyaAdiUzanti(gor) }, r.bytes) : 'Öğretmen Dosyası açık değil.';
        d.innerHTML = '<p class="ok">' + esc(gor.replace(/\.xlsx$/, '')) + ': ' + bitisYazi(uy) + ' (çerçeve sayfası: ' + esc(r.sayfa) + ').' + '</p>' + (uy ? '<p class="bad">' + F.belgeler.uyariHtml(uy) + '</p>' : '');
        belgelerim('yillik');
      } catch (e) { d.innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; }
      bitti();
    };
  }
  // BEP Planı (öğrenci + sınıf çerçevesi) ve DYK Yıllık Planı (sınıf çerçevesi): Word koddan, şablon gerekmez
  function planEkrani(aid) {
    var bep = aid === 'bep', H = hafiza(); H.ortak = H.ortak || {};
    var g = seviyeVars(secOku('oto-' + aid).seviye), sihir = '#/evrak/' + aid;
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="' + sihir + '">← ' + (bep ? 'BEP' : 'DYK') + '</a></div><h1>' + (bep ? 'BEP Planı' : 'DYK Yıllık Planı') + '</h1>' +
      '<div class="panel">' +
      '<div class="grid2">' + sinifSecHtml(g) +
      (bep ? '<label>Şube<select id="plSb"></select></label><label>Öğrenci<select id="plO"><option value="">Önce şube seç</option></select></label><label>Rehber öğretmen<input id="plR" value="' + esc(H.ortak.REHBER || '') + '"></label>' : '') +
      '<label>Onay tarihi<input id="plT" type="date"></label></div><div id="plOD" class="mut" style="font-size:13px"></div>' +
      '<div class="btns">' + kdDugme('plI') + '</div><div id="plD"></div></div>' + belgelerimHtml();
    belgelerim(aid, { ad: bep ? 'bep planı' : 'dyk yıllık plan' });
    var OL = [];
    async function ogr() {
      var sb = $('plSb').value, o = $('plO'); OL = []; $('plOD').textContent = '';
      if (!sb) { o.innerHTML = '<option value="">Önce şube seç</option>'; return; }
      o.innerHTML = '<option value="">Okunuyor...</option>';
      try { OL = await ogrenciler(sb); } catch (e) { $('plOD').className = 'bad'; $('plOD').textContent = e.message; }
      o.innerHTML = OL.length ? '<option value="">Öğrenci seç</option>' + OL.map(function (x, i) { return '<option value="' + i + '">' + esc(x.no + ' ' + x.ad) + '</option>'; }).join('') : '<option value="">Bu şubede öğrenci yok</option>';
    }
    function sbDoldur() {
      var sv = $('plS').value, L = subeler().filter(function (x) { return x.charAt(0) === sv; });
      $('plSb').innerHTML = L.length ? (L.length > 1 ? '<option value="">Şube seç</option>' : '') + L.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') : '<option value="">' + sv + '. sınıfta şuben yok</option>';
      ogr();
    }
    if (bep) { $('plS').onchange = sbDoldur; $('plSb').onchange = ogr; sbDoldur(); }
    $('plI').onclick = async function () {
      var d = $('plD'), sv = $('plS').value, B = BEN || {}, o = null; d.innerHTML = '';
      if (bep) { o = OL[+$('plO').value]; if ($('plO').value === '' || !o) { d.innerHTML = '<p class="bad">Şube ve öğrenci seç.</p>'; return; } }
      var bitti = isimli(this);
      try {
        var id = cerId(sv), buf = await cerceveBuf(id), sh = await F.xlsx.oku(buf), sa = F.gunlukUret.sayfaBul(sh, sv);
        if (!sa) throw new Error('Çerçevede ' + sv + '. sınıf sayfası yok.');
        var haftalar = F.cerceve.oku(sh[sa]), dAd = dersAdi(id);
        var bilgi = { okul: B.okul || S.bilgi.okul || '', yil: B.yil || S.bilgi.yil || '', ders: dAd, sinif: sv, ogretmen: B.ogretmen || S.bilgi.ogretmen || '', mudur: B.mudur || S.bilgi.mudur || '', tarih: $('plT').value };
        var bytes, gor;
        if (bep) {
          bilgi.rehber = $('plR').value.trim(); bilgi.ogrenci = { ad: o.ad, no: o.no, sinif: $('plSb').value };
          if (bilgi.rehber) { H.ortak.REHBER = bilgi.rehber; hafizaYaz(H); }
          bytes = await F.planDocx.bepPlanDocx(bilgi, haftalar, root.JSZip); gor = $('plSb').value + ' ' + o.ad + ' ' + dAd + ' BEP Planı';
        } else { bytes = await F.planDocx.dykYillikDocx(bilgi, haftalar, root.JSZip); gor = sv + '. Sınıf ' + dAd + ' DYK Yıllık Planı'; }
        indir(bytes, gor + '.docx');
        var uy = F.belgeler ? await F.belgeler.uretilen({ aile: aid, ad: gor, sablonAd: bep ? 'bep planı' : 'dyk yıllık plan', sinif: bep ? $('plSb').value : sv, ders: dAd, dosyaAdi: F.dosyaAdiUzanti(gor + '.docx') }, bytes) : 'Öğretmen Dosyası açık değil.';
        d.innerHTML = '<p class="ok">' + esc(gor) + ': ' + bitisYazi(uy) + ' (' + haftalar.filter(function (w) { return !w.tatil; }).length + ' hafta, çerçeve sayfası ' + esc(sa) + ').' + '</p>' + (uy ? '<p class="bad">' + F.belgeler.uyariHtml(uy) + '</p>' : '');
        belgelerim(aid, { ad: bep ? 'bep planı' : 'dyk yıllık plan' });
      } catch (e) { d.innerHTML = '<p class="bad">Oluşturulamadı: ' + esc(e.message) + '</p>'; }
      bitti();
    };
  }

  /* ---------- nöbet ---------- */
  async function nobet() {
    var H = hafiza(); H.nobet = H.nobet || {}; var sb = subeler(), yb = yilBas(), ayS = E.AY_ADLARI.slice(0, 10);
    var simdi = new Date().getMonth() + 1, varsayilanAy = ayS.filter(function (a) { return E.ayNo(a) === simdi; })[0] || 'Eylül';
    app.innerHTML = rehberUst('Nöbet listesi') +
      '<div class="panel">' +
      '<div class="grid2"><label>Sınıf / şube' + (sb.length ? '<select id="nSb">' + sb.map(function (x) { return '<option' + (x === (S.sinifSec || S.bilgi.sinif) ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '<input id="nSb" value="' + esc(S.sinifSec || S.bilgi.sinif || '') + '" placeholder="5/A">') + '</label>' +
      '<label>Ay<select id="nAy">' + ayS.map(function (a) { return '<option' + (a === varsayilanAy ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></label></div>' +
      (function () { var t = H.nobetTatil || '29.10 Cumhuriyet Bayramı\n1.1 Yılbaşı\n23.4 Ulusal Egemenlik ve Çocuk Bayramı\n1.5 Emek ve Dayanışma Günü\n19.5 Atatürk\'ü Anma, Gençlik ve Spor Bayramı', n = t.split('\n').filter(function (x) { return x.trim(); }).length;
        return '<details class="sistem-bilgi" style="margin-top:12px"><summary><span>Resmi tatil günleri</span><small>' + n + ' gün · dinî bayramları buraya ekleyin</small><b>Değiştir</b></summary><label>Her satıra bir gün (ör. 29.10 Cumhuriyet Bayramı)<textarea id="nTat" rows="6" style="width:100%">' + esc(t) + '</textarea></label></details>'; })() +
      '<div class="btns"><button class="btn x" id="nOn">Önizle</button>' + kdDugme('nIn') + '</div><div id="nD"></div></div><div id="nOnz"></div>' + belgelerimHtml();
    belgelerim('nobet');
    async function hazirla() {
      var sube = $('nSb').value.replace(/\s+/g, ''), ay = $('nAy').value, n = E.ayNo(ay), d = $('nD'); d.className = 'mut'; d.textContent = 'Hazırlanıyor...';
      if (!/^\d+\/[A-ZÇĞİÖŞÜa-zçğıöşü]+$/.test(sube)) throw new Error('Sınıf/şubeyi 5/A biçiminde yaz.');
      var tat = E.tatilOku($('nTat').value, yb); if (tat.hatali.length) throw new Error('Okunamayan tatil satırı: ' + tat.hatali.join(' | '));
      H.nobetTatil = $('nTat').value; hafizaYaz(H);
      var og = await ogrenciler(sube); if (!og.length) throw new Error(sube + ' şubesinde öğrenci bulunamadı (Öğretmen Paneli\'nde öğrenci listesi olmalı).');
      var haftalar = [], not = '';
      try {
        var dersId = (BEN && F.dersBul(BEN.ders)) || S.dersId || 'fen', cer = await F.depo.oku('cerceve/' + dersId);
        if (!cer) { var ks = await F.depo.liste('cerceve/'); if (ks.length) cer = await F.depo.oku(ks[0]); }
        if (cer) { var sh = await F.xlsx.oku(cer), sy = F.gunlukUret.sayfaBul(sh, sube.split('/')[0]) || Object.keys(sh)[0]; haftalar = F.cerceve.oku(sh[sy]); }
      } catch (e) { not = 'Çerçeve okunamadı: ' + e.message; }
      if (!haftalar.length) not = not || 'Çerçeve yüklenmemiş: ara tatiller ve okulun açılış/kapanış günleri hesaba katılmadı.';
      var gunler = E.nobetGunleri(yb, n, haftalar, tat.liste, F.cerceve.tarihAraligi);
      // sıra: daha önce oluşturulan en yakın önceki ayın bıraktığı yerden
      var anah = yb + '|' + sube, kay = H.nobet[anah] || {}, sira = E.aySira(n);
      var onceAy = Object.keys(kay).filter(function (a) { return /^\d+$/.test(a) && E.aySira(+a) < sira; }).sort(function (x, y) { return E.aySira(+y) - E.aySira(+x); })[0];
      var bas = onceAy ? kay[onceAy] : 0;
      var r = E.nobetDagit(gunler, og, bas);
      return { sube: sube, ay: ay, n: n, gunler: r.gunler, sonraki: r.sonraki, anah: anah, not: not, og: og.length };
    }
    function onizle(x) {
      $('nOnz').innerHTML = '<div class="panel">' + (x.not ? '<div class="note">' + esc(x.not) + '</div>' : '') + '<p class="mut">' + x.og + ' öğrenci · ' + x.gunler.filter(function (g) { return !g.tatil; }).length + ' iş günü</p><table class="t2"><thead><tr><th>Tarih</th><th>Gün</th><th style="text-align:left">Nöbetçi</th></tr></thead><tbody>' +
        x.gunler.map(function (g) { return '<tr' + (g.tatil ? ' style="background:#fee2e2"' : '') + '><td>' + g.etiket + '</td><td>' + g.gun + '</td><td style="text-align:left">' + esc(g.kim) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    $('nOn').onclick = async function () { try { var x = await hazirla(); onizle(x); $('nD').textContent = ''; } catch (e) { $('nD').className = 'bad'; $('nD').textContent = e.message; } };
    $('nIn').onclick = async function () {
      try {
        var x = await hazirla(); onizle(x);
        var bytes = await F.evrakDocx.nobetDocx({ yil: S.bilgi.yil, okul: S.bilgi.okul, sinif: x.sube, ay: x.ay, ogretmen: S.bilgi.ogretmen }, x.gunler);
        H.nobet[x.anah] = H.nobet[x.anah] || {}; var sonrakiler = Object.keys(H.nobet[x.anah]).filter(function (a) { return /^\d+$/.test(a) && E.aySira(+a) > E.aySira(x.n); });
        H.nobet[x.anah][x.n] = x.sonraki; hafizaYaz(H);
        indir(bytes, x.sube.replace('/', '-') + ' ' + x.ay + ' Nöbet Listesi.docx');
        $('nD').className = 'ok'; $('nD').textContent = bitisYazi('') + (sonrakiler.length ? ' Sonraki aylar daha önce oluşturulmuş: sıra kaymasın diye onları da yeniden oluştur.' : '');
        if (F.belgeler) { var u = await F.belgeler.uretilen({ aile: 'nobet', sablonAd: x.ay + ' nöbet listesi', ad: x.sube + ' ' + x.ay + ' nöbet listesi', ay: x.ay, sinif: x.sube, dosyaAdi: x.sube.replace('/', '-') + ' ' + x.ay + ' Nöbet Listesi.docx' }, bytes); if (u) $('nD').innerHTML += ' <span class="bad">' + F.belgeler.uyariHtml(u) + '</span>';  belgelerim('nobet'); }
      } catch (e) { $('nD').className = 'bad'; $('nD').textContent = e.message; }
    };
  }

  /* ---------- Rehberlik > Oturma Planı (eski office.js openRehberSeat/saveSeats) ---------- */
  function sbSecim(id, sec) {
    var sb = subeler(); sec = sec || S.sinifSec || S.bilgi.sinif || '';
    return sb.length ? '<select id="' + id + '">' + sb.map(function (x) { return '<option' + (x === sec ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '<input id="' + id + '" value="' + esc(sec) + '" placeholder="5/A">';
  }
  function rehberUst(baslik) { return '<div class="btns no-print"><a class="btn x" href="#/evrak/rehberlik">← Rehberlik</a></div><h1>' + baslik + '</h1>'; }
  async function belgeKaydet(aile, ad, sinif, dosyaAdi, bytes) {
    if (!F.belgeler) return '';
    var u = await F.belgeler.uretilen({ aile: aile, sablonAd: ad, ad: ad, sinif: sinif, dosyaAdi: dosyaAdi }, bytes);
    belgelerim(aile); return u;
  }
  async function oturma() {
    var RB = F.rehberBelge, H = hafiza(); H.oturma = H.oturma || {};
    app.innerHTML = rehberUst('Oturma Planı') + '<div class="panel">' +
      '<div class="grid2"><label>Sınıf / şube' + sbSecim('oSb') + '</label></div>' +
      '<div class="btns"><button class="btn x" id="oNo">Numara sırasıyla yerleştir</button><button class="btn x" id="oKar">Karışık yerleştir</button><button class="btn x" id="oTem">Temizle</button></div>' +
      '<div id="oPano" class="mut">Öğrenciler okunuyor...</div><div class="btns">' + kdDugme('oIn') + '</div><div id="oD"></div></div>' + belgelerimHtml();
    belgelerim('oturma');
    var og = [], satir = 4, yer = [], sube = '';
    function kaydet() { H.oturma[sube] = { satir: satir, yer: yer.map(function (o) { return o ? String(o.no) : ''; }) }; hafizaYaz(H); }
    function ciz() {
      var kul = {}; yer.forEach(function (o) { if (o) kul[o.no] = 1; });
      function secenek(o) { return '<option value=""></option>' + og.map(function (s) { return kul[s.no] && !(o && o.no === s.no) ? '' : '<option value="' + esc(s.no) + '"' + (o && o.no === s.no ? ' selected' : '') + '>' + esc(s.no + ' ' + s.ad) + '</option>'; }).join(''); }
      var sut = '';
      for (var c = 0; c < 3; c++) {
        var s = ''; for (var r = 0; r < satir; r++) { var t = (c * satir + r) * 2; s += '<div class="sira"><select data-y="' + t + '">' + secenek(yer[t]) + '</select><select data-y="' + (t + 1) + '">' + secenek(yer[t + 1]) + '</select></div>'; }
        sut += '<div>' + s + '</div>';
      }
      var bos = og.length - Object.keys(kul).length;
      $('oPano').className = ''; $('oPano').innerHTML = '<p class="mut">' + og.length + ' öğrenci · ' + (satir * 6) + ' yer' + (bos ? ' · <b>' + bos + ' öğrenci yerleşmedi</b>' : '') + '</p><div class="oturma"><div class="on"><div class="masa">ÖĞRETMEN MASASI</div><div class="tahta">YAZI TAHTASI</div></div><div class="sutunlar">' + sut + '</div></div>';
    }
    async function yukle() {
      sube = $('oSb').value.replace(/\s+/g, ''); $('oPano').className = 'mut'; $('oPano').textContent = 'Öğrenciler okunuyor...';
      try { og = await ogrenciler(sube); } catch (e) { og = []; }
      if (!og.length) { $('oPano').className = 'bad'; $('oPano').textContent = (sube || 'Bu şube') + ' için öğrenci bulunamadı (Öğretmen Paneli\'nde öğrenci listesi olmalı).'; return; }
      satir = RB.satirSayisi(og.length); var k = H.oturma[sube];
      if (k && k.yer) { satir = Math.max(satir, k.satir || 0); yer = []; for (var i = 0; i < satir * 6; i++) yer.push(og.filter(function (s) { return String(s.no) === k.yer[i]; })[0] || null); }
      else yer = RB.sirala(og, satir);
      ciz();
    }
    $('oPano').onchange = function (e) { var t = e.target.closest('[data-y]'); if (!t) return; yer[+t.dataset.y] = og.filter(function (s) { return String(s.no) === t.value; })[0] || null; kaydet(); ciz(); };
    $('oSb').onchange = yukle;
    $('oNo').onclick = function () { if (!og.length) return; yer = RB.sirala(og, satir); kaydet(); ciz(); };
    $('oKar').onclick = function () { if (!og.length) return; yer = RB.karistir(og, satir); kaydet(); ciz(); };
    $('oTem').onclick = function () { if (!og.length) return; yer = yer.map(function () { return null; }); kaydet(); ciz(); };
    $('oIn').onclick = async function () {
      var d = $('oD'), b = this; if (!og.length) { d.className = 'bad'; d.textContent = 'Önce öğrencisi olan bir şube seç.'; return; }
      b.disabled = true; d.className = 'mut'; d.textContent = 'Hazırlanıyor...';
      try {
        var bytes = await RB.oturmaDocx({ yil: S.bilgi.yil, okul: S.bilgi.okul, ogretmen: S.bilgi.ogretmen, sinif: sube }, yer, satir), ad = sube + ' Oturma Planı', dosya = F.dosyaAdiUzanti(sube + ' Oturma Planı.docx');
        indir(bytes, dosya); var u = await belgeKaydet('oturma', ad, sube, dosya, bytes);
        d.className = u ? 'bad' : 'ok'; d.textContent = bitisYazi(u) + (u ? ' ' + u : '');
      } catch (e) { d.className = 'bad'; d.textContent = e.message; } finally { b.disabled = false; }
    };
    yukle();
  }

  /* ---------- Rehberlik > Seçim / Tutanak İşlemleri (eski office.js openRehberVote/saveVote) ---------- */
  var GOREV = [['baskan', 'Sınıf başkanı'], ['yardimci', 'Sınıf başkan yardımcısı'], ['temsilci', 'Sınıf temsilcisi']];
  async function secim() {
    var RB = F.rehberBelge, bugun = new Date(), iso = bugun.getFullYear() + '-' + String(bugun.getMonth() + 1).padStart(2, '0') + '-' + String(bugun.getDate()).padStart(2, '0');
    app.innerHTML = rehberUst('Seçim / Tutanak İşlemleri') + '<div class="panel">' +
      '<div class="grid2"><label>Sınıf / şube' + sbSecim('sSb') + '</label><label>Seçim tarihi<input type="date" id="sTar" value="' + iso + '"></label></div>' +
      '<div id="sBlok" class="mut" style="margin-top:10px">Öğrenciler okunuyor...</div><div class="btns">' + kdDugme('sIn', '⬇ Tutanağı Word indir') + '</div><div id="sD"></div></div>' + belgelerimHtml();
    belgelerim('secim');
    var og = [], sube = '', D = { baskan: [{}], yardimci: [{}], temsilci: [{}] };
    function ciz() {
      var kul = {}; GOREV.forEach(function (g) { D[g[0]].forEach(function (s) { if (s.no) kul[s.no] = 1; }); });
      $('sBlok').className = 'secim-blok'; $('sBlok').innerHTML = GOREV.map(function (g) {
        return '<div class="panel"><h3 style="margin-top:0">' + g[1] + ' adayları</h3>' + D[g[0]].map(function (s, i) {
          return '<div class="secim-satir"><select data-g="' + g[0] + '" data-i="' + i + '"><option value=""></option>' + og.map(function (o) { return kul[o.no] && String(o.no) !== String(s.no) ? '' : '<option value="' + esc(o.no) + '"' + (String(o.no) === String(s.no) ? ' selected' : '') + '>' + esc(o.no + ' ' + o.ad) + '</option>'; }).join('') + '</select>' +
            '<input type="number" min="0" placeholder="Oy" data-oy="' + g[0] + '" data-i="' + i + '" value="' + esc(s.oy == null ? '' : s.oy) + '"><button class="btn r" type="button" data-sil="' + g[0] + '" data-i="' + i + '">Sil</button></div>';
        }).join('') + '<button class="btn x" type="button" data-ekle="' + g[0] + '">+ Aday ekle</button></div>';
      }).join('');
    }
    async function yukle() {
      sube = $('sSb').value.replace(/\s+/g, ''); D = { baskan: [{}], yardimci: [{}], temsilci: [{}] };
      try { og = await ogrenciler(sube); } catch (e) { og = []; }
      if (!og.length) { $('sBlok').className = 'bad'; $('sBlok').textContent = (sube || 'Bu şube') + ' için öğrenci bulunamadı (Öğretmen Paneli\'nde öğrenci listesi olmalı).'; return; }
      ciz();
    }
    $('sBlok').onchange = function (e) {
      var t = e.target; if (t.dataset.g) { var o = og.filter(function (x) { return String(x.no) === t.value; })[0]; D[t.dataset.g][+t.dataset.i] = Object.assign(D[t.dataset.g][+t.dataset.i], { no: o ? o.no : '', ad: o ? o.ad : '' }); ciz(); }
    };
    $('sBlok').oninput = function (e) { var t = e.target; if (t.dataset.oy) D[t.dataset.oy][+t.dataset.i].oy = t.value; };
    $('sBlok').onclick = function (e) {
      var t = e.target.closest('[data-ekle],[data-sil]'); if (!t) return;
      if (t.dataset.ekle) D[t.dataset.ekle].push({}); else { D[t.dataset.sil].splice(+t.dataset.i, 1); if (!D[t.dataset.sil].length) D[t.dataset.sil].push({}); }
      ciz();
    };
    $('sSb').onchange = yukle;
    $('sIn').onclick = async function () {
      var d = $('sD'), b = this; b.disabled = true; d.className = 'mut'; d.textContent = 'Hazırlanıyor...';
      try {
        var r = await RB.secimDocx({ yil: S.bilgi.yil, okul: S.bilgi.okul, ogretmen: S.bilgi.ogretmen, sinif: sube, tarih: $('sTar').value }, D);
        var ad = sube + ' Seçim Tutanağı', dosya = F.dosyaAdiUzanti(sube + ' Seçim Tutanağı.docx');
        indir(r.bytes, dosya); var u = await belgeKaydet('secim', ad, sube, dosya, r.bytes);
        d.className = r.uyari.length || u ? 'bad' : 'ok'; d.innerHTML = bitisYazi(u) + (r.uyari.length ? '<br>' + r.uyari.map(esc).join('<br>') : '') + (u ? '<br>' + F.belgeler.uyariHtml(u) : '');
      } catch (e) { d.className = 'bad'; d.textContent = e.message; } finally { b.disabled = false; }
    };
    yukle();
  }

  F.evrakUI = { render: render, sablonYukle: sablonYukle, sablonYukleOnizle: sablonYukleOnizle, sablonHazirla: sablonHazirla, kartlarHtml: kartlarHtml };
})(typeof window !== 'undefined' ? window : globalThis);
