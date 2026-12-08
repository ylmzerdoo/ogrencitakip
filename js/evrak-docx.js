/* Evrak Word işlemleri: işaretli taslağı okur/doldurur (biçime dokunmaz), ((...)) işaretlerini çevirir, nöbet listesi kurar.
   Gövde, üst bilgi ve alt bilgi parçalarının hepsine bakar. Boş işaret kalırsa dosya üretmez. */
(function (root) {
  var nodeda = typeof require !== 'undefined' && typeof module !== 'undefined';
  var D = nodeda ? require('./docx-doldur.js') : root.FEN.docx, I = nodeda ? require('./isaretle.js') : root.FEN.isaret,
    K = nodeda ? require('./konusma.js') : root.FEN.konusma, E = nodeda ? require('./evrak.js') : root.FEN.evrak, T = nodeda ? require('./tablo.js') : root.FEN.tablo,
    KU = nodeda ? require('./kulup.js') : root.FEN.kulup, DN = nodeda ? require('./donustur.js') : root.FEN.donustur;
  var PARCA = /^word\/(document|header\d*|footer\d*)\.xml$/;
  function Z(J) { return J || root.JSZip; }
  async function ac(buffer, JSZip) {
    var zip = await Z(JSZip).loadAsync(buffer), adlar = Object.keys(zip.files).filter(function (n) { return PARCA.test(n); }).sort(function (a, b) { return a === 'word/document.xml' ? -1 : b === 'word/document.xml' ? 1 : a < b ? -1 : 1; });
    if (adlar.indexOf('word/document.xml') < 0) throw new Error('Bu dosya Word (.docx) değil ya da bozuk.');
    var xml = {}; for (var i = 0; i < adlar.length; i++) xml[adlar[i]] = await zip.file(adlar[i]).async('string');
    return { zip: zip, adlar: adlar, xml: xml };
  }
  function tumXml(d) { return d.adlar.map(function (n) { return d.xml[n]; }); }
  // aile: zümre/ŞÖK/kulüp taslaklarında tarih ve toplantı yeri işaretleri yerine göre adlandırılır (evrak.uyarla)
  function uyarla(d, aile) {
    if (aile) d.adlar.forEach(function (n) { d.xml[n] = E.uyarla(d.xml[n], aile); });
    var ZU = nodeda ? null : root.FEN.zumre;
    var DN = nodeda ? null : root.FEN.donustur;
    /* zümre: dönüştürücüden önce yüklenmiş şablonlarda kalan paylaşım notu, klavye karalaması (DKJHNKDJHD), tek harf satırı her doldurmada atılır */
    if (aile === 'zumre' && DN && DN.temizle) d.xml['word/document.xml'] = DN.temizle(d.xml['word/document.xml']).xml;
    if (aile === 'zumre' && ZU && ZU.bosluk) d.xml['word/document.xml'] = ZU.bosluk(d.xml['word/document.xml']).xml; /* başka okulun tutanağındaki ____ yerleri */
    return d;
  }
  async function incele(buffer, JSZip, aile) {
    var d = uyarla(await ac(buffer, JSZip), aile), x = tumXml(d), metin = x.map(function (s) { return D.paragraflar(s).map(function (p) { return D.metin(p.xml); }).join('\n'); }).join('\n');
    var is = E.isaretler(x);
    var bozuk = (metin.match(/\{\{[^{}\n]{0,60}\}?\}?/g) || []).filter(function (k) { return !/^\{\{[A-Z0-9_]+\}\}$/.test(k); }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    return { bozuk: bozuk, isaretler: is, alanlar: E.alanlar(is), tablolar: T.turler(d.xml['word/document.xml']), elle: (metin.match(/\(\([^)]*\)\)/g) || []).length, konusmaci: is.filter(function (k) { return /^KONUSMACI_(?!SINIF_REHBER|ZUMRE)/.test(k.anahtar); }).reduce(function (t, k) { return t + k.adet; }, 0) }; // konuşma yeri sayısı
  }
  async function paketle(d) {
    d.adlar.forEach(function (n) { d.zip.file(n, d.xml[n], { createFolders: false }); });
    return d.zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  }
  // form: taban anahtar -> değer; opt: {katilimcilar:[{ad,brans}], yazman, ogrenciler:[{no,ad}] (şube), tablo: tablo.doldur verisi (çerçeve haftaları, BEP, kulüp)}
  async function doldur(buffer, form, opt, JSZip) {
    opt = opt || {}; var d = uyarla(await ac(buffer, JSZip), opt.aile), atama = [], sayilar = null, tablo = null;
    var satirli = /\{\{SATIR_/.test(d.xml['word/document.xml']); // katılımcı / öğrenci satırları her zaman doldurulur (taslaktaki işaret kalmasın)
    if ((opt.tablo || satirli) && T.turler(d.xml['word/document.xml']).length) {
      var tv = Object.assign({}, opt.tablo || {}, { katilimcilar: opt.katilimcilar || [], ogrenciler: opt.ogrenciler || [], haric: [form.OGRETMEN, form.MUDUR_YRD, form.REHBER, form.MUDUR] });
      tablo = T.doldur(d.xml['word/document.xml'], tv); d.xml['word/document.xml'] = tablo.xml;
    }
    // kulüp: plan tabloları, aylık rapor, çalışma alanları kulübün kaydından (js/kulup.js)
    if (opt.kulup && KU) {
      var kr = KU.doldur(d.xml['word/document.xml'], opt.kulup); d.xml['word/document.xml'] = kr.xml;
      if (kr.rapor.length || kr.uyari.length) { tablo = tablo || { rapor: [], uyari: [] }; tablo.rapor = tablo.rapor.concat(kr.rapor); tablo.uyari = tablo.uyari.concat(kr.uyari); }
      // FAZ 6: yönetmelikte her bölüm/ek yeni sayfada; Yönetim Kurulu imzalarında görevlilerin adları
      if (/SOSYAL KULÜPLER YÖNETMELİĞİ/.test(D.paragraflar(d.xml['word/document.xml']).map(function (p) { return D.metin(p.xml); }).join('\n'))) {
        var sb = KU.sayfaBol(d.xml['word/document.xml']), im = KU.imza(sb.xml, (opt.tablo && opt.tablo.kulup && opt.tablo.kulup.gorevler) || {});
        d.xml['word/document.xml'] = im.xml; tablo = tablo || { rapor: [], uyari: [] };
        if (sb.adet) tablo.rapor.push({ tur: 'kulupSayfa', satir: sb.adet + 1 });
        if (im.eksik.length) tablo.uyari.push('Yönetim Kurulu imzasında ad yok (görev seçilmedi): ' + im.eksik.filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ') + '.');
      }
    }
    var konusmaVar = /\{\{KONUSMACI_(?!SINIF_REHBER|ZUMRE)/.test(D.paragraflar(d.xml['word/document.xml']).map(function (p) { return D.metin(p.xml); }).join(''));
    if (konusmaVar) {
      if (!(opt.katilimcilar || []).length) return { hata: 'Bu taslakta konuşmacı yerleri var: katılımcı listesini gir.', eksik: [] };
      var r = K.dagit(d.xml['word/document.xml'], opt.katilimcilar, { yazman: opt.yazman || '' });
      d.xml['word/document.xml'] = r.xml; atama = r.atama; sayilar = r.sayilar;
    }
    // 2: zümre: görüşmesi olan maddelere zümre öğretmenleri eşit dağıtılır (gündem/görüşme/karar dosyanın kendi yapısından, js/zumre.js)
    var ZU = nodeda ? null : root.FEN.zumre;
    if (opt.aile === 'zumre' && ZU && !konusmaVar) {
      var zk = [], gor = {}; ['ZUMRE_BASKANI'].concat(Object.keys(form).filter(function (k) { return /^ZUMRE_UYE_\d+$/.test(k); }).sort(function (a, b) { return +a.split('_').pop() - +b.split('_').pop(); }))
        .forEach(function (k) { var ad = String(form[k] || '').trim(); if (ad && !gor[ad.toLocaleLowerCase('tr')]) { gor[ad.toLocaleLowerCase('tr')] = 1; zk.push({ ad: ad, rol: k }); } });
      var bosUye = Object.keys(form).filter(function (k) { return /^ZUMRE_UYE_\d+$/.test(k) && +k.split('_').pop() > 1 && !String(form[k] || '').trim(); });
      if (bosUye.length && ZU.uyeSil) d.xml['word/document.xml'] = ZU.uyeSil(d.xml['word/document.xml'], bosUye); /* boş bırakılan üye satırları */
      if (zk.length > 1 || (zk.length && /\{\{KONUSMACI_ZUMRE\}\}/.test(d.xml['word/document.xml']))) { var zr = ZU.dagit(d.xml['word/document.xml'], zk); d.xml['word/document.xml'] = zr.xml; atama = zr.atama; sayilar = zr.sayilar; }
    }
    // FAZ 6: kullanılmayan not satırları (2 performanslı derste {{PERFORMANS_3}} satırı) tablodan çıkarılır
    if (opt.satirSil && opt.satirSil.length) d.xml['word/document.xml'] = satirSil(d.xml['word/document.xml'], opt.satirSil);
    var is = E.isaretler(tumXml(d)), dm = E.degerler(form, is), eksik = E.eksikler(is, dm);
    if (eksik.length) return { hata: 'Eksik bilgi var.', eksik: eksik };
    d.adlar.forEach(function (n) { d.xml[n] = I.doldurIsaretli(d.xml[n], dm).xml; });
    var kalan = []; d.adlar.forEach(function (n) { (D.paragraflar(d.xml[n]).map(function (p) { return D.metin(p.xml); }).join(' ').match(/\{\{[^{}\n]{0,60}\}?\}?/g) || []).forEach(function (k) { if (kalan.indexOf(k) < 0) kalan.push(k); }); });
    if (kalan.length) return { hata: 'Doldurulamayan yerler kaldı: ' + kalan.join(', '), eksik: [] };
    d.adlar.forEach(function (n) { d.xml[n] = d.xml[n].replace(/<w:highlight\b[^>]*\/>/g, ''); }); // taslaktan kalma sarı vurgu (ör. "2026-2027")
    var adSon = {}; /* doldurulan kişi adlarının son kelimesi: "Ayşe Kaya’ın" → "Kaya’nın" */
    Object.keys(form).filter(function (k) { return /^(OGRETMEN|MUDUR|MUDUR_YRD|REHBER|YAZMAN|ZUMRE_BASKANI|ZUMRE_UYE_\d+|DANISMAN)$/.test(k); }).map(function (k) { return form[k]; })
      .concat((opt.katilimcilar || []).map(function (k) { return k && k.ad; })).forEach(function (v) { var w = String(v || '').trim().split(/\s+/).pop(); if (w && w.length > 1) adSon[w.toLocaleLowerCase('tr')] = 1; });
    d.xml['word/document.xml'] = dizgi(imzaBirlikte(imzaSekme(ekUyumu(sayfaSonuTemizle(d.xml['word/document.xml']), adSon)))); // FAZ 19 + FAZ 21 (imza blokları bölünmez): boş bölümlerin bıraktığı art arda sayfa sonları
    return { bytes: await paketle(d), atama: atama, sayilar: sayilar, degerler: dm, tablo: tablo ? { rapor: tablo.rapor, uyari: tablo.uyari } : null };
  }
  /* FAZ 19: gövdenin üst düzey öğelerinde art arda zorunlu sayfa sonu ve aralarındaki boş paragraf yığınları boş sayfa bırakır.
     İçeriksiz (yazısız, resimsiz) paragraf + sayfa sonu = "kesme". İki içerik arasında birden çok kesme varsa yalnız ilki kalır
     (aradaki boş paragraflar da gider); kesmeden sonra bölüm sonu (sectPr, yeni sayfa) geliyorsa kesme silinir; belge sonundaki kesme silinir. */
  function ustOgeler(g) {
    var out = [], i = 0;
    while (i < g.length) {
      var j = g.indexOf('<', i); if (j < 0) { out.push(g.slice(i)); break; }
      if (j > i) out.push(g.slice(i, j));
      var m = /^<([\w:]+)/.exec(g.slice(j, j + 40)); if (!m) { out.push(g.slice(j)); break; }
      var ad = m[1], re = new RegExp('<(/?)' + ad.replace(':', '\\:') + '(?=[\\s>/])[^>]*?(/?)>', 'g'), dd = 0, son = g.length, x; re.lastIndex = j;
      while ((x = re.exec(g))) { if (x[1]) { dd--; if (!dd) { son = re.lastIndex; break; } } else if (x[2]) { if (!dd) { son = re.lastIndex; break; } } else dd++; }
      out.push(g.slice(j, son)); i = son;
    }
    return out;
  }
  function sayfaSonuTemizle(xml) {
    var b0 = xml.indexOf('<w:body>'), b1 = xml.lastIndexOf('</w:body>'); if (b0 < 0 || b1 < 0) return xml;
    var L = ustOgeler(xml.slice(b0 + 8, b1)), sil = {}, kesme = -1, bos = [];
    function icerikli(s) { return /<w:t(?:\s[^>]*)?>[^<]*\S/.test(s) || /<(w:drawing|w:pict|w:object|mc:AlternateContent|w:fldSimple|m:oMath)\b/.test(s); }
    function kesmeMi(s) { return /<w:br\b[^>]*w:type="page"/.test(s) || /<w:pageBreakBefore(?![^>]*w:val="(?:0|false)")[^>]*\/>/.test(s); }
    var PBB = /<w:pageBreakBefore(?![^>]*w:val="(?:0|false)")[^>]*\/>/;
    // FAZ 21: yazıdan sonra paragrafın sonunda sayfa sonu var mı (sonrasında yazı yok)
    function sonuKirik(s) { var k = s.lastIndexOf('w:type="page"'); if (k < 0) return false; var re = /<w:t(?:\s[^>]*)?>[^<]*\S[^<]*<\/w:t>/g, m, y = -1; while ((m = re.exec(s))) y = m.index; return k > y; }
    var bekleyen = null; // içerikten sonra henüz kullanılmamış sayfa sonu: 'kesme' (boş paragraf), 'ic' (yazının sonundaki kırılma), 'bolum' (yeni sayfa bölümü)
    /* Boş satır dizileri (taslaktaki art arda Enter): sayfa sonundan / "sayfa başında" başlıktan / yeni sayfa bölümünden hemen önce
       hiçbir işe yaramaz, yalnız sayfayı taşırıp boş sayfa bırakır → silinir. Başka yerde en çok 2 boş satır kalır
       (imza ya da tarih alt sayfaya tek başına taşmasın). */
    var dizi = [], ENCOK = 2;
    function diziSil(hepsi) { dizi.slice(hepsi ? 0 : ENCOK).forEach(function (k) { sil[k] = 1; }); dizi = []; }
    for (var i = 0; i < L.length; i++) {
      var s = L[i]; if (!/^<w:(p|tbl|sdt)\b/.test(s)) continue;
      var p = /^<w:p\b/.test(s), bolum = p && /<w:sectPr\b/.test(s), dolu = !p || icerikli(s), surekli = bolum && /<w:type w:val="continuous"\/>/.test(s);
      if (dolu) diziSil(p && PBB.test(s));
      else if (bolum) diziSil(!surekli);
      else if (kesmeMi(s)) diziSil(true);
      else if (kesme < 0 && !/<w:keepNext\b/.test(s)) dizi.push(i);
      if (dolu) {
        // FAZ 21: bekleyen sayfa sonundan sonra "sayfa başında" (pageBreakBefore) başlayan bölüm başlığı → iki kırılma = boş sayfa
        if (p && bekleyen && PBB.test(s)) {
          if (bekleyen === 'kesme' && kesme >= 0) { sil[kesme] = 1; bos.forEach(function (k) { sil[k] = 1; }); }
          else { L[i] = s = s.replace(PBB, ''); }
        }
        kesme = -1; bos = []; bekleyen = bolum && !surekli ? 'bolum' : (p && sonuKirik(s) ? 'ic' : null); continue;
      }
      if (bolum) { if (kesme >= 0 && !surekli) { sil[kesme] = 1; bos.forEach(function (k) { sil[k] = 1; }); } kesme = -1; bos = []; if (!surekli) bekleyen = 'bolum'; continue; }
      if (kesmeMi(s)) {
        if (kesme >= 0) { sil[i] = 1; bos.forEach(function (k) { sil[k] = 1; }); bos = []; }
        else if (bekleyen === 'ic' || bekleyen === 'bolum') { sil[i] = 1; } // zaten yeni sayfadayız
        else { kesme = i; bos = []; bekleyen = 'kesme'; }
        continue;
      }
      if (kesme >= 0) bos.push(i);
    }
    if (kesme >= 0) { sil[kesme] = 1; bos.forEach(function (k) { sil[k] = 1; }); } // belge sonu: son sayfa boş kalmasın
    dizi.slice(1).forEach(function (k) { sil[k] = 1; }); // belge sonundaki boş satırlardan biri kalır (tablodan sonra paragraf gerekir)
    /* İnceleme turu (8-A ŞÖK): tabloyu bölüm sonu paragrafı izliyor. Tablo sayfayı doldurunca bu (yazısız) paragraf yeni sayfaya taşar = boş sayfa.
       Yazısız bölüm paragrafı tablonun hemen ardındaysa 1 punto, aralıksız olur; ardından gelen yazısız yeni sayfa bölümü (boş bölüm) silinir. */
    var onceki = null;
    for (var j = 0; j < L.length; j++) {
      if (sil[j] || !/^<w:(p|tbl|sdt)\b/.test(L[j])) continue;
      // yazısız: yalnız boşluk olan yazı da (icerikli'deki [^<]*\S boşluktan sonraki "<"yi yazı sayıyor)
      var t = L[j], tp = /^<w:p\b/.test(t), tb = tp && /<w:sectPr\b/.test(t) && !/<w:t(?:\s[^>]*)?>[^<]*[^\s<]/.test(t) && !/<(w:drawing|w:pict|w:object|mc:AlternateContent|w:fldSimple|m:oMath)\b/.test(t);
      if (tb && onceki && onceki.tur === 'tbl') L[j] = kucukParagraf(t);
      else if (tb && onceki && onceki.bolum && !/<w:type w:val="continuous"\/>/.test(t) && !/<w:headerReference|<w:footerReference/.test(t.slice(t.indexOf('<w:sectPr')))) sil[j] = 1;
      onceki = { tur: tp ? 'p' : 'tbl', bolum: tp && /<w:sectPr\b/.test(t) };
    }
    if (!Object.keys(sil).length && L.join('') === xml.slice(b0 + 8, b1)) return xml;
    return xml.slice(0, b0 + 8) + L.filter(function (s, i) { return !sil[i]; }).join('') + xml.slice(b1);
  }
  // Yazısız paragrafı (bölüm sonu taşıyan) en küçük yüksekliğe indirir: koşular silinir, satır 1 punto, aralık 0
  function kucukParagraf(p) {
    var a = p.indexOf('<w:pPr'), b = p.indexOf('</w:pPr>'); if (a < 0 || b < 0) return p;
    var pp = p.slice(a, b + 8).replace(/<w:spacing\b[^>]*\/>/g, '').replace(/<w:rPr>[\s\S]*?<\/w:rPr>/, '');
    var ic = '<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>', r = '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>';
    pp = pp.replace(/<w:(ind|contextualSpacing|mirrorIndents|suppressOverlap|jc|textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|sectPr)\b/, function (m) { return ic + m; }) // şema sırası: spacing, ind/jc'den önce
      .replace(/<w:sectPr\b/, r + '<w:sectPr');
    var bas = p.slice(0, p.indexOf('>') + 1);
    return bas + pp + '</w:p>';
  }
  /* FAZ 21: PDF (docx-preview) "sayfa başında" (pageBreakBefore) özelliğini tanımıyor, yalnız <w:br w:type="page"/> ile sayfa açıyor.
     PDF'e giden kopyada gövdedeki bu paragrafların önüne tek bir sayfa sonu paragrafı konur (belgenin ilk içeriğinden önce konmaz),
     sonra sayfaSonuTemizle art arda gelenleri teke indirir. Word çıktısına dokunulmaz. */
  function pdfKirilma(xml) {
    var b0 = xml.indexOf('<w:body>'), b1 = xml.lastIndexOf('</w:body>'); if (b0 < 0 || b1 < 0) return xml;
    var PBB = /<w:pageBreakBefore(?![^>]*w:val="(?:0|false)")[^>]*\/>/, L = ustOgeler(xml.slice(b0 + 8, b1)), icerik = false, degisti = false;
    for (var i = 0; i < L.length; i++) {
      var s = L[i]; if (!/^<w:(p|tbl|sdt)\b/.test(s)) continue;
      if (/^<w:p\b/.test(s) && PBB.test(s)) { L[i] = s.replace(PBB, ''); if (icerik) L[i] = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' + L[i]; degisti = true; }
      if (!/^<w:p\b/.test(s) || /<w:t(?:\s[^>]*)?>[^<]*\S/.test(s) || /<w:drawing\b|<w:pict\b/.test(s)) icerik = true;
    }
    return sayfaSonuTemizle(degisti ? xml.slice(0, b0 + 8) + L.join('') + xml.slice(b1) : xml);
  }
  /* FAZ 21: imza blokları Word'de de bölünmesin: "UYGUNDUR"dan müdür satırına kadar ve imza unvanının üstündeki ad/tarih satırları
     "sonrakiyle birlikte" (keepNext) olur. Yalnız gövdenin üst düzey kısa paragrafları; biçime başka dokunulmaz. */
  /* İmza satırları taslakta boşlukla hizalı ("Ad SOYAD              Ad SOYAD"): ad uzayınca sağdaki ad alt satıra kayıyordu.
     İki sütun arasındaki boşluk dizisi sekmeye çevrilir, paragrafa sabit bir sol sekme durağı (yazı alanının %60'ı) eklenir:
     sağ sütun her imza satırında aynı yerden başlar. Yalnız gövdenin üst düzey, tek boşluk aralıklı, ortalanmamış kısa paragrafları. */
  var PPR_SONRA = ['suppressAutoHyphens', 'kinsoku', 'wordWrap', 'overflowPunct', 'topLinePunct', 'autoSpaceDE', 'autoSpaceDN', 'bidi', 'adjustRightInd', 'snapToGrid', 'spacing', 'ind', 'contextualSpacing', 'mirrorIndents', 'suppressOverlap', 'jc', 'textDirection', 'textAlignment', 'textboxTightWrap', 'outlineLvl', 'divId', 'cnfStyle', 'rPr', 'sectPr', 'pPrChange'];
  function imzaSekme(xml) {
    var b0 = xml.indexOf('<w:body>'), b1 = xml.lastIndexOf('</w:body>'); if (b0 < 0 || b1 < 0) return xml;
    var sec = xml.slice(xml.lastIndexOf('<w:sectPr', b1)), num = function (re, v) { var m = re.exec(sec); return m ? +m[1] : v; };
    var pos = Math.round((num(/<w:pgSz\b[^>]*\bw:w="(\d+)"/, 11906) - num(/<w:pgMar\b[^>]*\bw:left="(\d+)"/, 1417) - num(/<w:pgMar\b[^>]*\bw:right="(\d+)"/, 1417)) * 0.6);
    if (!(pos > 1500)) return xml;
    // taslakta aradaki boşluk sekmelerle karışık olabilir ("Danışman Öğretmen⇥⇥⇥⇥   Deneme MÜDÜR"): sekme tek karakter sayılır
    var L = ustOgeler(xml.slice(b0 + 8, b1)), degisti = false, TRE = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g, AC = '<w:t xml:space="preserve">';
    L.forEach(function (s, i) {
      if (!/^<w:p\b/.test(s) || /<w:tabs>|<w:sectPr\b|<w:numPr>|<w:txbx|<w:drawing|<w:pict/.test(s) || /<w:jc w:val="(center|right|end|both|distribute)"/.test(s)) return;
      var T = '', mm; TRE.lastIndex = 0; while ((mm = TRE.exec(s))) T += mm[1] == null ? '\t' : mm[1];
      var m = /^( *)([^\s].*?[^\s]|[^\s])([ \t]{2,})([^\s].*?)\s*$/.exec(T);
      if (!m || /\t| {4,}/.test(m[2]) || /\t| {4,}/.test(m[4]) || m[2].length > 50 || m[4].length > 50 || /:$/.test(m[2]) || /^[:;.,]/.test(m[4])) return;
      if ((m[3].match(/\t/g) || []).length * 4 + (m[3].match(/ /g) || []).length < 8) return;
      var g0 = m[1].length + m[2].length, g1 = g0 + m[3].length, o = 0, kondu = false;
      // boşluk dizisi birden çok yazı parçasına bölünmüş olabilir: hepsinden silinir, sekme dizinin başladığı parçaya konur
      var y = s.replace(TRE, function (all, ic) {
        if (ic == null) { var t0 = o; o++; if (t0 < g0 || t0 >= g1) return all; if (!kondu && t0 === g0) { kondu = true; return all; } return ''; }
        var a = o, b = o + ic.length; o = b;
        if (b <= g0 || a >= g1) return all;
        var on = ic.slice(0, Math.max(0, g0 - a)), son = ic.slice(Math.max(0, g1 - a));
        if (!kondu && g0 >= a && g0 < b) { kondu = true; return (on ? AC + on + '</w:t>' : '') + '<w:tab/>' + (son ? AC + son + '</w:t>' : ''); }
        return AC + on + son + '</w:t>';
      });
      if (!kondu) return;
      var tab = '<w:tabs><w:tab w:val="left" w:pos="' + pos + '"/></w:tabs>';
      if (/<w:pPr\/>/.test(y)) y = y.replace('<w:pPr/>', '<w:pPr>' + tab + '</w:pPr>');
      else if (/<w:pPr(?:\s[^>]*)?>/.test(y)) {
        var p0 = y.search(/<w:pPr(?:\s[^>]*)?>/), p1 = y.indexOf('</w:pPr>', p0), ic = y.slice(p0, p1), en = -1;
        PPR_SONRA.forEach(function (n) { var k = ic.search(new RegExp('<w:' + n + '\\b')); if (k > 0 && (en < 0 || k < en)) en = k; });
        y = en > 0 ? y.slice(0, p0 + en) + tab + y.slice(p0 + en) : y.slice(0, p1) + tab + y.slice(p1);
      } else y = y.replace(/^(<w:p\b[^>]*>)/, '$1<w:pPr>' + tab + '</w:pPr>');
      L[i] = y; degisti = true;
    });
    return degisti ? xml.slice(0, b0 + 8) + L.join('') + xml.slice(b1) : xml;
  }
  /* Kesme işaretinden sonraki ek doldurulan ada uymaz: taslakta "{{OGRETMEN_KARMA}}’ dır" → "Deneme FEN’ dır". Ek ünlü ve ünsüz
     uyumuyla yeniden yazılır, araya giren boşluk atılır ("Deneme FEN’dir", "Ayşe KAYA’dır", "Ahmet ÖZTÜRK’tür"). Yazı birden çok
     parçaya bölünmüş olabilir: paragrafın yazısı birleştirilip değişen aralık parçalara geri dağıtılır. */
  /* adlar: doldurulan kişi adlarının son kelimeleri (küçük harf). Hâl ekleri (’ın, ’a, ’ı, ’da, ’dan) yalnız bu kelimelerde
     ve TÜMÜ BÜYÜK kelimelerde (soyadı) düzeltilir: "Kemal’in" gibi kurala uymayan özel adlara dokunulmaz. -dır eki her yerde. */
  var V4 = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }, KALIN = /[aıou]/;
  function halEki(w, tur) {
    var u = (w.match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || [''])[0]; if (!u) return null;
    var sesli = /[aeıioöuü]$/.test(w), sert = /[çfhkpsşt]$/.test(w), v2 = KALIN.test(u) ? 'a' : 'e', v4 = V4[u];
    switch (tur) {
      case 'dir': return (sert ? 't' : 'd') + v4 + 'r';
      case 'in': return (sesli ? 'n' : '') + v4 + 'n';
      case 'e': return (sesli ? 'y' : '') + v2;
      case 'i': return (sesli ? 'y' : '') + v4;
      case 'de': return (sert ? 't' : 'd') + v2;
      case 'den': return (sert ? 't' : 'd') + v2 + 'n';
    }
    return null;
  }
  function ekTuru(ek) {
    if (/^[dt][ıiuü]r$/.test(ek)) return 'dir';
    if (/^[dt][ae]n$/.test(ek)) return 'den';
    if (/^[dt][ae]$/.test(ek)) return 'de';
    if (/^n?[ıiuü]n$/.test(ek)) return 'in';
    if (/^y?[ae]$/.test(ek)) return 'e';
    if (/^y?[ıiuü]$/.test(ek)) return 'i';
    return '';
  }
  function ekUyumu(xml, adlar) {
    adlar = adlar || {};
    var TRE = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, EK = /([A-Za-zÇĞİÖŞÜçğıöşü]+)([’']) ?([a-zçğıöşü]{1,3})(?![a-zçğıöşü])/g;
    return xml.replace(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g, function (p) {
      if (p.indexOf('’') < 0 && p.indexOf("'") < 0) return p;
      var T = '', m; TRE.lastIndex = 0; while ((m = TRE.exec(p))) T += m[1];
      var deg = []; EK.lastIndex = 0;
      while ((m = EK.exec(T))) {
        var tur = ekTuru(m[3]); if (!tur) continue;
        var w = m[1].toLocaleLowerCase('tr');
        if (tur !== 'dir' && !(m[1].length >= 3 && m[1] === m[1].toLocaleUpperCase('tr') && /[AEIİOÖUÜ]/.test(m[1].slice(-2))) && !adlar[w]) continue;
        var ek = halEki(w, tur); if (!ek) continue;
        var a = m.index + m[1].length + 1;
        if (T.slice(a, m.index + m[0].length) !== ek) deg.push([a, m.index + m[0].length, ek]);
      }
      for (var d = deg.length - 1; d >= 0; d--) {
        var g0 = deg[d][0], g1 = deg[d][1], s = deg[d][2], o = 0, kondu = false;
        p = p.replace(TRE, function (all, ic) {
          var a = o, b = o + ic.length; o = b;
          if (b <= g0 || a >= g1 || (a === b)) return all;
          var on = ic.slice(0, Math.max(0, g0 - a)), son = ic.slice(Math.max(0, g1 - a));
          if (!kondu) { kondu = true; return '<w:t xml:space="preserve">' + on + s + son + '</w:t>'; }
          return '<w:t xml:space="preserve">' + on + son + '</w:t>';
        });
      }
      return p;
    });
  }
  function imzaBirlikte(xml) {
    var b0 = xml.indexOf('<w:body>'), b1 = xml.lastIndexOf('</w:body>'); if (b0 < 0 || b1 < 0) return xml;
    var L = ustOgeler(xml.slice(b0 + 8, b1)), P = [], degisti = false;
    L.forEach(function (s, i) { if (/^<w:p\b/.test(s) && !/<w:sectPr\b/.test(s)) P.push({ i: i, t: D.metin(s).replace(/\s+/g, ' ').trim() }); else if (/^<w:tbl\b/.test(s)) P.push({ i: i, tablo: true }); });
    var UNVAN = /(müdürü|müdür\s*yardımcısı|müdür\s*yrd\.?|danışman\s+öğretmen|rehber\s+öğretmen|zümre\s+başkanı|sınıf\s+öğretmeni|öğretmeni|başkanı)\s*$/i;
    function tut(k) { var s = L[k]; if (/<w:keepNext\b/.test(s)) return; degisti = true;
      if (/^<w:p\b[^>]*>\s*<w:pPr\/>/.test(s)) { L[k] = s.replace('<w:pPr/>', '<w:pPr><w:keepNext/></w:pPr>'); return; }
      if (/<w:pPr>/.test(s) || /<w:pPr\s/.test(s)) L[k] = /<w:pStyle\b[^>]*\/>/.test(s) ? s.replace(/(<w:pStyle\b[^>]*\/>)/, '$1<w:keepNext/>') : s.replace(/(<w:pPr(?:\s[^>]*)?>)/, '$1<w:keepNext/>');
      else L[k] = s.replace(/^(<w:p\b[^>]*>)/, '$1<w:pPr><w:keepNext/></w:pPr>'); }
    P.forEach(function (x, j) {
      if (x.tablo || !x.t || x.t.length > 90) return;
      if (/UYGUNDUR|ONAYLANMIŞTIR/i.test(x.t)) {
        var u = j - 1; while (u >= 0 && !P[u].tablo && !P[u].t) u--;
        if (u >= 0 && !P[u].tablo && P[u].t.length < 40 && /\/\s*20\d\d|\.{2,}\s*\/|\b\d{1,2}[.\/]\d{1,2}[.\/]20\d\d\b/.test(P[u].t)) {
          /* İnceleme turu (Gezi yönetmelik): tarihin üstündeki imza (Danışman Öğretmen) da onay bloğuyla birlikte: sayfaya sığmazsa
             "Uygundur / Müdür" yeni sayfaya tek başına düşmesin, imzalar birlikte geçsin. */
          var w = u - 1; while (w >= 0 && w > u - 4 && !P[w].tablo && !P[w].t) w--;
          if (w >= 0 && !P[w].tablo && w > u - 4 && UNVAN.test(P[w].t)) u = w;
          for (var a = u; a < j; a++) tut(P[a].i);
        }
        for (var k = j, n = 0; k < P.length - 1 && n < 6; k++) { if (P[k].tablo) break; if (P[k].t) n++; if (k > j && /müdür/i.test(P[k].t)) break; if (P[k + 1].tablo || (P[k + 1].t || '').length > 90) break; tut(P[k].i); }
      } else if (UNVAN.test(x.t)) {
        // nokta ile biten cümle ("olmasına karar verilmiştir.") imzanın parçası değil: zincire girerse tablonun son satırını da çekiyordu
        for (var v = j - 1, m = 0; v >= 0 && m < 2; v--) { if (P[v].tablo || P[v].t.length > 60 || (P[v].t.length > 15 && /[.:;]$/.test(P[v].t))) break; tut(P[v].i); if (P[v].t) m++; }
      }
    });
    /* Tablonun hemen altındaki imza: tablo sayfayı doldurunca imza sonraki sayfaya tek başına düşüyordu (kulüp yıl sonu).
       Tablonun son satırı ve aradaki boş satırlar da "sonrakiyle birlikte" olur: son satır imzayla birlikte geçer. */
    P.forEach(function (x, j) {
      if (!x.tablo) return;
      var k = j + 1; while (k < P.length && !P[k].tablo && !P[k].t) k++;
      if (k >= P.length || P[k].tablo || P[k].t.length > 60 || !/<w:keepNext\b/.test(L[P[k].i])) return;
      for (var b = j + 1; b < k; b++) tut(P[b].i);
      var tb = L[x.i], r0 = tb.lastIndexOf('<w:tr '), r1 = tb.lastIndexOf('<w:tr>'); r0 = Math.max(r0, r1); if (r0 < 0) return;
      var son = tb.slice(r0); if (/<w:tbl\b/.test(son)) return; // iç içe tablo: dokunma
      var y = son.replace(/<w:p\b(?:[^>]*[^\/])?>(?:(?!<\/w:p>)[\s\S])*?<\/w:p>/g, function (p) {
        if (/<w:keepNext\b/.test(p)) return p;
        if (/<w:pPr\/>/.test(p)) return p.replace('<w:pPr/>', '<w:pPr><w:keepNext/></w:pPr>');
        if (/<w:pPr>|<w:pPr\s/.test(p)) return /<w:pStyle\b[^>]*\/>/.test(p) ? p.replace(/(<w:pStyle\b[^>]*\/>)/, '$1<w:keepNext/>') : p.replace(/(<w:pPr(?:\s[^>]*)?>)/, '$1<w:keepNext/>');
        return p.replace(/^(<w:p\b[^>]*>)/, '$1<w:pPr><w:keepNext/></w:pPr>');
      });
      if (y !== son) { L[x.i] = tb.slice(0, r0) + y; degisti = true; }
    });
    return degisti ? xml.slice(0, b0 + 8) + L.join('') + xml.slice(b1) : xml;
  }
  /* Kural 4 + 6 (bütün üretilen Word belgeleri):
     - tablo satırı sayfa arasında bölünmez (her satıra cantSplit; satır sayfaya hiç sığmıyorsa Word yine böler);
     - paragraflarda dul/yetim satır denetimi (widowControl): sayfa sonunda ya da başında paragrafın tek satırı yalnız kalmaz;
     - madde başlığı sayfa sonunda yalnız kalmaz (keepNext): BÜYÜK ya da kalın kısa başlık altındaki ilk öğeyle, numaralı kısa madde
       başlığı altındaki yazı/tabloyla birlikte geçer (art arda kısa madde listeleri zincirlenmez). */
  function pprEkle(p, ad) {
    if (new RegExp('<w:' + ad + '\\b').test(p)) return p;
    var m = /^<w:p\b[^>]*>/.exec(p); if (!m || /\/>$/.test(m[0])) return p;
    var bas = m[0], geri = p.slice(bas.length);
    if (/^<w:pPr\/>/.test(geri)) geri = '<w:pPr></w:pPr>' + geri.slice(8);
    var o = /^<w:pPr(?:\s[^>]*)?>/.exec(geri);
    if (!o) return bas + '<w:pPr><w:' + ad + '/></w:pPr>' + geri;
    var ic = geri.slice(o[0].length), kapa = ic.indexOf('</w:pPr>'); if (kapa < 0 || ic.slice(0, kapa).indexOf('<w:pPr') >= 0) return p;
    var on = ad === 'keepNext' ? (/^<w:pStyle\b[^>]*\/>/.exec(ic) || [''])[0] : /^(?:<w:(?:pStyle|keepNext|keepLines|pageBreakBefore|framePr)\b[^>]*\/>)*/.exec(ic)[0];
    return bas + o[0] + ic.slice(0, on.length) + '<w:' + ad + '/>' + ic.slice(on.length);
  }
  function dizgi(xml) {
    var b0 = xml.indexOf('<w:body>'), b1 = xml.lastIndexOf('</w:body>'); if (b0 < 0 || b1 < 0) return xml;
    var g = xml.slice(b0 + 8, b1).replace(/<w:cantSplit\b[^>]*\/>/g, '');
    g = g.replace(/<w:tr\b([^>]*)>(\s*<w:tblPrEx>[\s\S]*?<\/w:tblPrEx>)?(\s*<w:trPr\/>|\s*<w:trPr>)?/g, function (a, at, ex, tp) {
      if (/\/$/.test(at)) return a;
      return '<w:tr' + at + '>' + (ex || '') + (tp && !/\/>/.test(tp) ? '<w:trPr><w:cantSplit/>' : '<w:trPr><w:cantSplit/></w:trPr>');
    });
    var L = ustOgeler(g), P = [];
    L.forEach(function (s, i) { if (/^<w:p\b/.test(s)) P.push({ i: i, t: D.metin(s).replace(/\s+/g, ' ').trim() }); else if (/^<w:(tbl|sdt)\b/.test(s)) P.push({ i: i, tablo: true }); });
    var KES = /<w:br\b[^>]*w:type="page"|<w:sectPr\b|<w:pageBreakBefore(?![^>]*w:val="(?:0|false)")/;
    function maddeMi(t, s) { return /<w:numPr>/.test(s) || /^(\d{1,2}|[IVX]{1,4})\s*[.)-]\s*\S/.test(t) || /^[a-zçğıöşü]\)\s/.test(t); }
    function guclu(t, s) { return t.length >= 3 && ((t === t.toLocaleUpperCase('tr') && /[A-ZÇĞİÖŞÜ]{3}/.test(t)) || /<w:b\/>|<w:b w:val="(?:1|true|on)"\/>/.test(s)); }
    function govdeMi(t) { return t.length > 100 || /[.!?;]$/.test(t); }
    P.forEach(function (x, j) {
      if (x.tablo) return;
      var s = pprEkle(L[x.i], 'widowControl'), t = x.t;
      if (t && t.length <= 100 && !/[.,;]$/.test(t) && !KES.test(s)) {
        var k = j + 1; while (k < P.length && !P[k].tablo && !P[k].t && !KES.test(L[P[k].i])) k++;
        var sonraki = k < P.length ? P[k] : null, kesik = sonraki && !sonraki.tablo && KES.test(L[sonraki.i]);
        var birlikte = sonraki && !kesik && (k - j <= 3) && (maddeMi(t, s) ? (sonraki.tablo || govdeMi(sonraki.t)) : guclu(t, s));
        if (birlikte) { s = pprEkle(s, 'keepNext'); for (var b = j + 1; b < k; b++) L[P[b].i] = pprEkle(L[P[b].i], 'keepNext'); }
      }
      L[x.i] = s;
    });
    return xml.slice(0, b0 + 8) + L.join('') + xml.slice(b1);
  }
  // İçinde verilen işaretlerden biri ({{ANAHTAR}} ya da {{ANAHTAR_...}}) geçen tablo satırlarını siler (iç içe tablo içermeyen satırlar)
  function satirSil(xml, anahtarlar) {
    return xml.replace(/<w:tr[ >](?:(?!<w:tr[ >])[\s\S])*?<\/w:tr>/g, function (tr) {
      var m = tr.replace(/<[^>]+>/g, '');
      return anahtarlar.some(function (k) { return m.indexOf('{{' + k + '}}') >= 0 || m.indexOf('{{' + k + '_') >= 0; }) ? '' : tr;
    });
  }
  // Yönetici yüklemesi: ((...)) işaretlerini {{ANAHTAR}}'a çevirir (biçim aynı kalır)
  async function elleCevir(buffer, JSZip) {
    var d = await ac(buffer, JSZip), sayac = {}, coz = [], bicim = true, degisti = false;
    d.adlar.forEach(function (n) {
      if (!D.paragraflar(d.xml[n]).some(function (p) { return D.metin(p.xml).indexOf('((') >= 0; })) return; // Word "((" işaretini parçalara bölse de metinde görünür
      var r = E.elleIsaretle(d.xml[n]); d.xml[n] = r.xml; degisti = true; bicim = bicim && r.bicimAyni; coz = coz.concat(r.cozulmeyen);
      Object.keys(r.sayac).forEach(function (k) { sayac[k] = (sayac[k] || 0) + r.sayac[k]; });
    });
    return { bytes: degisti ? await paketle(d) : null, sayac: sayac, cozulmeyen: coz, bicimAyni: bicim };
  }
  // Başka okulun/branşın/kulübün Word'ünü işaretli taslağa çevirir (js/donustur.js). opt: {aile, kulupAd}
  // Dönen: {bytes, sayac, roller:{ad: anahtar}, brans, kulupAd}
  async function donustur(buffer, opt, JSZip) {
    opt = opt || {}; var d = await ac(buffer, JSZip), silinen = [], sinav = 0;
    // FAZ 21: zümre: paylaşım notları, karalamalar, afiş görselleri silinir; sınav tablosundaki tarihler SINAV_<dönem>_<n> olur
    if (opt.aile === 'zumre') { var tm = DN.temizle(d.xml['word/document.xml']); d.xml['word/document.xml'] = tm.xml; silinen = tm.silinen;
      var st = DN.sinavTablosu(d.xml['word/document.xml'], opt.tur === '2b' || opt.tur === 'ys' ? 2 : 1); d.xml['word/document.xml'] = st.xml; sinav = st.adet; }
    var doc = d.xml['word/document.xml'];
    var metinler = D.paragraflar(doc).map(function (p) { return D.metin(p.xml); });
    var ortak = { aile: opt.aile, roller: DN.rolleriBul(metinler, opt.aile), tarihler: [] };
    if (opt.aile === 'zumre') ortak.brans = DN.bransBul(metinler.join('\n'));
    if (opt.aile === 'kulup') ortak.kulupAd = opt.kulupAd || (KU ? KU.coz(doc).ad : '');
    var sayac = {};
    d.adlar.forEach(function (n) {
      var r = DN.isaretle(d.xml[n], ortak); d.xml[n] = r.xml;
      Object.keys(r.sayac).forEach(function (k) { sayac[k] = (sayac[k] || 0) + r.sayac[k]; });
    });
    if (sinav) sayac.SINAV = sinav;
    return { bytes: Object.keys(sayac).length || silinen.length ? await paketle(d) : null, sayac: sayac, roller: ortak.roller, brans: ortak.brans || '', kulupAd: ortak.kulupAd || '', silinen: silinen };
  }
  // Dış kulüp dosyasından kulüp bilgisi (ad, çalışma alanları, aylık plan)
  async function kulupCoz(buffer, JSZip) { var d = await ac(buffer, JSZip); return KU.coz(d.xml['word/document.xml']); }

  /* ---------- nöbet listesi (şablonsuz, eski sitedeki düzen) ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function par(t, o) { o = o || {}; return '<w:p><w:pPr><w:spacing w:before="0" w:after="' + (o.after == null ? 80 : o.after) + '"/>' + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>' + (o.b ? '<w:b/>' : '') + '<w:sz w:val="' + (o.sz || 22) + '"/></w:rPr><w:t xml:space="preserve">' + esc(t) + '</w:t></w:r></w:p>'; }
  function hucre(t, w, o) { o = o || {}; return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + '</w:tcPr>' + par(t, { jc: o.jc || 'center', b: o.b, sz: 20, after: 0 }) + '</w:tc>'; }
  async function nobetDocx(ust, gunler, JSZip) {
    var B = '<w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>';
    var satir = function (a, b, c, o) { return '<w:tr>' + hucre(a, 2200, o) + hucre(b, 2200, o) + hucre(c, 4800, Object.assign({}, o, { jc: o && o.bas ? 'center' : 'left' })) + '</w:tr>'; };
    var tablo = '<w:tbl><w:tblPr><w:tblW w:w="9200" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + B + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>' +
      satir('Tarih', 'Gün', 'Nöbetçi öğrenci', { b: 1, fill: 'FFEDD5', bas: 1 }) + gunler.map(function (g) { return satir(g.etiket, g.gun, g.kim, g.tatil ? { fill: 'FEE2E2', b: 1 } : {}); }).join('') + '</w:tbl>';
    var govde = par((ust.yil ? ust.yil + ' ' : '') + 'EĞİTİM-ÖĞRETİM YILI', { jc: 'center', b: 1, sz: 26 }) + par(String(ust.okul || '').toLocaleUpperCase('tr'), { jc: 'center', b: 1, sz: 24 }) +
      par(ust.sinif + ' SINIFI ' + String(ust.ay || '').toLocaleUpperCase('tr') + ' AYI NÖBET LİSTESİ', { jc: 'center', b: 1, sz: 26, after: 200 }) + tablo + par(' ', { after: 280 }) +
      par(ust.ogretmen || '', { jc: 'right', b: 1, after: 0 }) + par('Sınıf Rehber Öğretmeni', { jc: 'right', b: 1 });
    var z = new (Z(JSZip))();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/document.xml', dizgi('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + govde + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="1134" w:bottom="850" w:left="1134" w:header="400" w:footer="400"/></w:sectPr></w:body></w:document>'));
    return z.generateAsync({ type: 'uint8array' });
  }
  var API = { incele: incele, doldur: doldur, elleCevir: elleCevir, donustur: donustur, kulupCoz: kulupCoz, nobetDocx: nobetDocx, satirSil: satirSil, sayfaSonuTemizle: sayfaSonuTemizle, imzaBirlikte: imzaBirlikte, dizgi: dizgi, imzaSekme: imzaSekme, ekUyumu: ekUyumu, pdfKirilma: pdfKirilma };
  if (nodeda && module.exports) module.exports = API; else root.FEN = Object.assign(root.FEN || {}, { evrakDocx: API });
})(typeof window !== 'undefined' ? window : globalThis);
