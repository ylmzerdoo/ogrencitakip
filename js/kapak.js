/* FAZ 10: Öğretmen Dosyası kapağı (FEN.kapak). Yöneticinin yüklediği "1.Kapak.docx" işaretsiz, sabit metinli bir Word:
     "YATIKSIRT ORTAOKULU" / "2023-2024 EĞİTİM ÖĞRETİM YILI" / "ÖĞRETMEN DOSYASI" / "Fen Bilimleri Öğretmeni" / "Erdoğan YILMAZ"
   İndirilirken paragraflar tanınır ve indiren öğretmenin bilgisiyle değiştirilir (dosyanın kendisi değişmez):
     - "… OKULU / ORTAOKULU / İLKOKULU / LİSESİ" ile biten paragraf → okul adı (büyük yazılmışsa büyük)
     - "2023-2024" gibi yıl aralığı → sistemdeki eğitim-öğretim yılı (paragrafın kalanı korunur)
     - "… Öğretmeni" ile biten paragraf → "<branş> Öğretmeni"; ardından gelen ilk dolu paragraf → öğretmen adı (Ad SOYAD)
     - {{OKUL}} {{YIL}} {{DERS_ADI}} {{OGRETMEN}} işaretleri varsa onlar da doldurulur.
   Paragraf metni birden çok run'a bölünmüş olabilir ("202|3|-202|4"): yeni metin ilk metin run'ına yazılır (biçimi o run'dan), diğerleri boşaltılır.
   Metin kutusu (mc:AlternateContent) Word'de iki kopya tutar; ikisi de aynı kurallarla değişir. */
(function (root) {
  'use strict';
  var YIL_RE = /(19|20)\d{2}\s*[-–\/]\s*(19|20)\d{2}/;
  function xe(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function xd(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function buyukMu(s) { var h = String(s).replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, ''); return h.length > 2 && h === h.toLocaleUpperCase('tr'); }
  function UP(s) { return String(s || '').toLocaleUpperCase('tr'); }
  // "erdoğan yılmaz" → "Erdoğan YILMAZ" (kapaktaki biçim)
  function adBicim(ad) {
    var p = String(ad || '').replace(/\s+/g, ' ').trim().split(' '); if (!p[0]) return '';
    var son = p.pop();
    return p.map(function (w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); }).concat([UP(son)]).join(' ');
  }
  // "Yabancı Dil (İngilizce) - Çoklu Yabancı Dil (ÇYDEM)" → "Yabancı Dil (İngilizce)"; "Fen" → "Fen Bilimleri" ders listesinden
  function bransAd(b) {
    var s = String(b || '').replace(/\s*-\s*Çoklu Yabancı Dil.*$/i, '').trim();
    var F = root.FEN; if (F && F.dersBul && F.DERSLER) { var id = F.dersBul(s), d = F.DERSLER.filter(function (x) { return x.id === id; })[0]; if (d && d.ad && s.length < 5) s = d.ad; }
    return s;
  }
  // paragraftaki metin run'larını yeni metinle değiştir
  function paragrafYaz(p, yeni) {
    var ilk = true;
    return p.replace(/<w:t(\s[^>]*)?>([^<]*)<\/w:t>|<w:t\/>/g, function (m) {
      if (ilk) { ilk = false; return '<w:t xml:space="preserve">' + xe(yeni) + '</w:t>'; }
      return '<w:t xml:space="preserve"></w:t>';
    });
  }
  function paragrafMetni(p) { var s = ''; p.replace(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, function (m, t) { s += xd(t); return m; }); return s; }

  /* o: {okul, yil, brans, ogretmen}. Dönen {xml, degisen:[...]} */
  function doldur(xml, o) {
    o = o || {};
    var okul = String(o.okul || '').trim(), yil = String(o.yil || '').trim(), brans = bransAd(o.brans), ad = adBicim(o.ogretmen), degisen = [], adBekle = false;
    // iç içe paragraf yok sayılır (metin kutusu paragrafı kendi <w:p>'si); en içteki paragraflar işlenir
    var out = xml.replace(/<w:p[ >](?:(?!<w:p[ >])[\s\S])*?<\/w:p>/g, function (p) {
      var t = paragrafMetni(p), tt = t.replace(/\s+/g, ' ').trim(); if (!tt) return p;
      var y = t, kim = '';
      if (/\{\{\s*(OKUL|YIL|DERS_ADI|OGRETMEN)\s*\}\}/.test(t)) {
        y = t.replace(/\{\{\s*OKUL\s*\}\}/g, okul).replace(/\{\{\s*YIL\s*\}\}/g, yil).replace(/\{\{\s*DERS_ADI\s*\}\}/g, brans).replace(/\{\{\s*OGRETMEN\s*\}\}/g, ad); kim = 'işaret';
      } else if (adBekle && ad) {
        y = t.replace(tt, ad); kim = 'ad'; adBekle = false;
      } else if (okul && /(ORTAOKULU|İLKOKULU|LİSESİ|OKULU|Ortaokulu|İlkokulu|Lisesi|Okulu)\s*$/.test(tt) && !/DOSYASI/i.test(tt)) {
        y = t.replace(tt, buyukMu(tt) ? UP(okul) : okul); kim = 'okul';
      } else if (yil && YIL_RE.test(t)) {
        y = t.replace(YIL_RE, yil); kim = 'yıl';
      } else if (/öğretmeni\s*$/i.test(tt) && !/DOSYASI/i.test(tt) && tt.length < 60) {
        if (brans) { y = t.replace(tt, (buyukMu(tt) ? UP(brans + ' Öğretmeni') : brans + ' Öğretmeni')); kim = 'branş'; }
        adBekle = true;
      }
      if (!kim || y === t) return p;
      degisen.push(kim + ': ' + tt + ' → ' + y.replace(/\s+/g, ' ').trim());
      return paragrafYaz(p, y);
    });
    return { xml: out, degisen: degisen };
  }
  function kapakMi(k) { if (!k) return false; return /kapak/i.test((k.ad || '') + ' ' + (k.dosyaAdi || '')) && (/\.docx$/i.test(k.dosyaAdi || '') || /wordprocessingml/i.test(k.mime || '')); }
  // docx baytları → doldurulmuş docx baytları (üst/alt bilgi de)
  async function docx(bytes, o, JSZip) {
    var z = await (JSZip || root.JSZip).loadAsync(bytes), ad = Object.keys(z.files).filter(function (n) { return /^word\/(document|header\d*|footer\d*)\.xml$/.test(n); }), D = [];
    for (var i = 0; i < ad.length; i++) { var r = doldur(await z.file(ad[i]).async('string'), o); D = D.concat(r.degisen); z.file(ad[i], r.xml); }
    return { bytes: await z.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' }), degisen: D };
  }
  var API = { doldur: doldur, docx: docx, kapakMi: kapakMi, adBicim: adBicim, bransAd: bransAd };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { kapak: API });
})(typeof window !== 'undefined' ? window : globalThis);
