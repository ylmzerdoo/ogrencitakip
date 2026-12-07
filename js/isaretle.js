/* Taslakta değişecek yerleri {{ANAHTAR}} ile işaretler (biçime dokunmaz) ve işaretli taslağı doldurur. */
(function (root) {
  var D = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./docx-doldur.js') : root.FEN.docx;
  var TRL = function (s) { return s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase(); };
  var STOP = /^(YILI|ÖĞRETİM|EĞİTİM|VE|SINIFI|MÜDÜRLÜĞÜNE|OKULUN|ADI|TARİH|ÖĞRETMENLER|KURULU|İLE|SAYILI|DÖNEM|TOPLANTI)$/;
  // Tanınan kişiler: [desen (küçük harf, Türkçe), anahtar, yedek ad]
  var KISILER = [
    [/erdoğan\s+yılmaz/, 'OGRETMEN'], [/sinan\s+kolçeli+k/, 'MUDUR'], [/mehmet\s+şirin\s+gümüş/, 'MUDUR'],
    [/gülsüm\s+[ıi]ntibay/, 'REHBER'], [/elvan\s+kılıç/, 'ZUMRE_BASKANI'], [/yunus\s+kaya/, 'ZUMRE_UYE_1'], [/ümit\s+işcan/, 'ZUMRE_UYE_2']
  ];
  function stil(m) { // yazım biçimine göre anahtar eki
    var up = m.toLocaleUpperCase('tr'); if (m === up) return '_BUYUK';
    var tk = m.split(/\s+/); if (tk.length > 1 && tk[tk.length - 1] === tk[tk.length - 1].toLocaleUpperCase('tr') && tk[0] !== tk[0].toLocaleUpperCase('tr')) return '_KARMA';
    return '';
  }
  function eslesmeler(P, tarihler, opt) {
    var out = [], m, re, low = TRL(P);
    // okul
    re = /(?:[…_.]{3,}|\.{2,})\s*O[R]?\.?TAOKULU|…{2,}\.?\s*OKULU|_{3,}\s*O[R]?TAOKULU|[…_.]{3,}\s*OKULU/g;
    while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'OKUL_BUYUK']);
    re = /O[Rr]?[Tt]?[Rr]?[Aa][Oo][Kk][Uu][Ll][Uu]/g;
    while ((m = re.exec(P))) {
      var end = m.index + m[0].length, st = m.index, up = m[0] === m[0].toUpperCase();
      var pre = P.slice(0, m.index), tk = pre.split(/(\s+)/), pos = m.index, bas = m.index;
      for (var i = tk.length - 1; i >= 0; i--) {
        var t = tk[i]; if (/^\s*$/.test(t)) { pos -= t.length; continue; }
        var ok = up ? /^[A-ZÇĞİÖŞÜ][A-ZÇĞİÖŞÜ'’]+$/.test(t) && !STOP.test(t) : /^[A-ZÇĞİÖŞÜ][a-zçğıöşü'’]+$/.test(t) && !/^(Eğitim|Öğretim|Yılı)$/.test(t);
        if (!ok) break; pos -= t.length; bas = pos;
      }
      if (out.some(function (o) { return o[0] < end && bas < o[1]; })) continue;
      out.push([bas, end, up ? 'OKUL_BUYUK' : 'OKUL']);
    }
    // yıl
    re = /20\d\d\s*[-–\/]\s*20\d\d|(?:20_{2}|…|\.{2,}|_{2,})\s*[-–]\s*(?:20_{2}|…|\.{2,}|_{2,})(?=\s*EĞİTİM)/g;
    while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'YIL']);
    // sınıf  (5/B, 5/__, 5/....., 7 / A)
    re = /\b[5-8]\s*\/\s*(?:[A-ZÇĞİÖŞÜ](?![A-Za-zÇĞİÖŞÜçğıöşü])|_+|\.{2,})/g;
    while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'SINIF']);
    re = /^\s*(\d)\.SINIF\s*:\s*(\d[A-ZÇĞİÖŞÜ])\s*$/;
    if ((m = re.exec(P))) { var a = P.indexOf(m[1]), b = P.indexOf(m[2], a + 1); out.push([a, a + 1, 'SINIF_NO']); out.push([b, b + m[2].length, 'SINIF_KISA']); }
    // kişiler
    KISILER.forEach(function (k) {
      var r = new RegExp(k[0].source, 'g'), mm;
      while ((mm = r.exec(low))) { var s = mm.index, e = s + mm[0].length; out.push([s, e, k[1] + stil(P.slice(s, e))]); }
    });
    // tarih
    re = /\b\d{1,2}\s*[\/.]\s*\d{1,2}\s*[\/.]\s*20\d\d\b|(?:\.{2,}|…+|_+)\s*\/\s*(?:\.{2,}|…+|_+)\s*\/\s*(?:20)?(?:\.{1,}|…+|_+|\d{2,4})/g;
    while ((m = re.exec(P))) {
      var norm = m[0].replace(/\s+/g, ''), idx = tarihler.indexOf(norm); if (idx < 0) { tarihler.push(norm); idx = tarihler.length - 1; }
      out.push([m.index, m.index + m[0].length, 'TARIH_' + (idx + 1)]);
    }
    // yazıyla tarih (yalnız DYK raporlarında): "20 Ocak 2023", "01-31 Mart 2026"
    if (opt && opt.metinTarih) {
      re = /\b\d{1,2}(?:\s*[-–]\s*\d{1,2})?\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+20\d\d\b/g;
      while ((m = re.exec(P))) { var nm = m[0].replace(/\s+/g, ' '), ix = tarihler.indexOf(nm); if (ix < 0) { tarihler.push(nm); ix = tarihler.length - 1; } out.push([m.index, m.index + m[0].length, 'TARIH_' + (ix + 1)]); }
    }
    // saat
    re = /(saat[i]?\s*:?\s*)(\d{1,2}[:.]\d{2})/gi;
    while ((m = re.exec(P))) out.push([m.index + m[1].length, m.index + m[0].length, 'SAAT']);
    // ---- ikinci geçiş: içerik alanları (aileye göre) ----
    var kl = opt && opt.kl, AYLAR = 'Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık';
    if (kl === 'kulup') {
      re = /BİLİM,\s*FEN\s+VE\s+TEKNOLOJİ(?=\s+KULÜB)/g; while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'KULUP_ADI_BUYUK']);
      re = /Bilim,\s*Fen\s+ve\s+Teknoloji(?=\s+[Kk]ulüb)/g; while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'KULUP_ADI']);
      re = /^\s*\(?\s*(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Eylül|Ekim|Kasım|Aralık|OCAK|ŞUBAT|MART|NİSAN|MAYIS|HAZİRAN|EYLÜL|EKİM|KASIM|ARALIK)\s*\)?\s*$/;
      if ((m = re.exec(P))) { var ay0 = P.indexOf(m[1]); out.push([ay0, ay0 + m[1].length, m[1] === m[1].toLocaleUpperCase('tr') ? 'AY_BUYUK' : 'AY']); }
      re = /(\bile\s+)(\d{1,2}[:.]\d{2})(?=\s+arasında)/g; while ((m = re.exec(P))) out.push([m.index + m[1].length, m.index + m[0].length, 'SAAT_BITIS']);
    }
    if (kl === 'dyk') {
      re = /(KURS AÇILAN DERSİN ADI\s*:\s*)(.+?)\s*$/; if ((m = re.exec(P))) out.push([m[1].length, m[1].length + m[2].length, 'DERS_ADI']);
      re = /(KURSA KATILAN ÖĞRENCİ SAYILARI\s*:\s*)(\d+)/; if ((m = re.exec(P))) out.push([m[1].length, m[1].length + m[2].length, 'OGRENCI_SAYISI']);
      re = /(başarı durumları\s*%\s*)(\d+)/; if ((m = re.exec(P))) out.push([m[1].length, m[1].length + m[2].length, 'BASARI_YUZDE']);
      re = /^(\s*)(OCAK|ŞUBAT|MART|NİSAN|MAYIS|HAZİRAN|EYLÜL|EKİM|KASIM|ARALIK)(\s+AYI\b)/; if ((m = re.exec(P))) out.push([m[1].length, m[1].length + m[2].length, 'AY_BUYUK']);
      re = /(\d)\.\s*Sınıf\s+T\.\s*C\.\s+(.+?)(?=\s+dersinde)/; if ((m = re.exec(P))) { var q1 = P.indexOf(m[2]); out.push([m.index, m.index + 1, 'SINIF_NO']); out.push([q1, q1 + m[2].length, 'DERS_ADI']); }
      re = /^(\s*)(Fen Bilimleri)(\s+Öğretmeni\s*)$/; if ((m = re.exec(P))) out.push([m[1].length, m[1].length + m[2].length, 'DERS_ADI']);
    }
    if (kl === 'zumre' || kl === 'sok') {
      re = /(Branşı\s*:\s*)(Fen Bilimleri)/; if ((m = re.exec(P))) out.push([m[1].length, m[1].length + m[2].length, 'DERS_ADI']);
      re = /\bFen Bilimleri(?=\s+(?:Öğretmeni|öğretmeni|öğretmenleri|ve Teknolojileri))/g; while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'DERS_ADI']);
      re = /\bFen Bilimleri(?=\s+Dersi)/g; while ((m = re.exec(P))) out.push([m.index, m.index + m[0].length, 'DERS_ADI']);
    }
    if (kl === 'zumre' && /^\s*\d{1,2}[:.]\d{2}\s*$/.test(P)) { var h0 = P.search(/\d/); out.push([h0, P.trimEnd().length, 'SAAT']); }
    if (kl === 'bep') {
      re = /^\s*\/\s*[.…_]{3,}\s*\/\s*20[.…_\d]*\s*$/; if ((m = re.exec(P))) { var nt = '/.....' + '/20'; var ix2 = tarihler.indexOf('IMZA'); if (ix2 < 0) { tarihler.push('IMZA'); ix2 = tarihler.length - 1; } var h1 = P.indexOf('/'); out.push([h1, P.trimEnd().length, 'TARIH_' + (ix2 + 1)]); }
    }
    // çakışmaları ele: uzun olan kalsın
    out.sort(function (x, y) { return x[0] - y[0] || (y[1] - y[0]) - (x[1] - x[0]); });
    var res = []; out.forEach(function (o) { var son = res[res.length - 1]; if (!son || o[0] >= son[1]) res.push(o); }); return res;
  }
  // docx XML'ini işaretler. Dönen: {xml, sayac:{ANAHTAR:adet}, tarihler:[...]}
  function isaretle(xml, opt) {
    var ps = D.paragraflar(xml), tarihler = [], sayac = {}, cikti = '', son = 0;
    var kuyruk = [], orijinal = [], metinler = ps.map(function (p) { return D.metin(p.xml); });
    ps.forEach(function (p, pi) {
      var t = D.metin(p.xml); if (!t.trim() || /\{\{/.test(t)) return;
      var tt = t.trim().toLocaleUpperCase('tr'), ms;
      if (kuyruk.length) { var kk = kuyruk.shift(); ms = [[0, t.length, kk]]; }
      else {
        var lm = /^(\d)\.(YAZILI|PERFORMANS|PEROFRMANS|PERFORMANS \(SÖZLÜ\)|PEROFRMANS \(SÖZLÜ\))/.exec(tt);
        if (/^\d\.\s*YAZILI NOTU$/.test(tt)) { var n = tt.charAt(0); kuyruk = ['YAZILI_' + n, 'YAZILI_' + n + '_YAZIYLA']; }
        else if (/^\d\.\s*PE[A-Z]*MANS\s*\(SÖZLÜ\)\s*NOTU$/.test(tt)) { var n2 = tt.charAt(0); kuyruk = ['PERFORMANS_' + n2, 'PERFORMANS_' + n2 + '_YAZIYLA']; }
        var bm = /^(.*Adı-Soyadı\s*:\s*)(.+?)(\s*Sınıfı\s*:\s*)(\d\/[A-ZÇĞİÖŞÜ])(\s*No\s*:\s*)(\d+)\s*$/.exec(t);
        ms = bm ? [[bm[1].length, bm[1].length + bm[2].length, 'OGRENCI_AD'], [bm[1].length + bm[2].length + bm[3].length, bm[1].length + bm[2].length + bm[3].length + bm[4].length, 'SINIF'], [t.length - bm[6].length, t.length, 'OGRENCI_NO']] : eslesmeler(t, tarihler, opt);
      }
      if (!ms.length) {
        // imza satırı: tek başına bir ad ve hemen altında unvan -> öğretmen / müdür
        var sade = t.trim();
        if (sade.length < 40 && /^[A-ZÇĞİÖŞÜa-zçğıöşü'’]+(?:\s+[A-ZÇĞİÖŞÜa-zçğıöşü'’]+){1,3}$/.test(sade)) {
          var nx = ''; for (var q = pi + 1; q < metinler.length; q++) if (metinler[q].trim()) { nx = metinler[q].trim(); break; }
          var anahtar = /^(okul müdürü|müdür)$/i.test(nx) ? 'MUDUR' : /^((ders|fen bilimleri|sınıf|rehber|danışman|kurs)\s+)?öğretmeni?$|^(fen bilimleri|ders|sınıf|danışman)\s+öğretmeni?$/i.test(nx) ? 'OGRETMEN' : '';
          if (anahtar) { var a0 = t.indexOf(sade); ms = [[a0, a0 + sade.length, anahtar + stil(sade)]]; }
        }
      }
      if (!ms.length) return;
      ms.forEach(function (m) { orijinal.push({ key: m[2], text: t.slice(m[0], m[1]) }); });
      var yeni = p.xml; ms.slice().sort(function (x, y) { return y[0] - x[0]; }).forEach(function (m) { yeni = D.degistir(yeni, m[0], m[1], '{{' + m[2] + '}}'); sayac[m[2]] = (sayac[m[2]] || 0) + 1; });
      p.yeni = yeni;
    });
    ps.forEach(function (p) { cikti += xml.slice(son, p.start) + (p.yeni || p.xml); son = p.end; }); cikti += xml.slice(son);
    orijinal.sort(function () { return 0; });
    return { xml: cikti, sayac: sayac, tarihler: tarihler, orijinal: orijinal };
  }
  // {{ANAHTAR}} yerlerini değerlerle doldurur (bölünmüş yazılara dayanıklı)
  function doldurIsaretli(xml, degerler) {
    var ps = D.paragraflar(xml), bulunmayan = {}, kullanilan = {}, cikti = '', son = 0, sira = 0;
    ps.forEach(function (p) {
      var t = D.metin(p.xml); if (t.indexOf('{{') < 0) return;
      var re = /\{\{([A-Z0-9_]+)\}\}/g, m, ms = [];
      while ((m = re.exec(t))) ms.push([m.index, m.index + m[0].length, m[1], sira++]);
      var yeni = p.xml;
      ms.reverse().forEach(function (x) {
        var v = typeof degerler === 'function' ? degerler(x[2], x[3]) : degerler[x[2]]; if (v === undefined || v === null || v === '') { bulunmayan[x[2]] = (bulunmayan[x[2]] || 0) + 1; return; }
        yeni = D.degistir(yeni, x[0], x[1], String(v)); kullanilan[x[2]] = (kullanilan[x[2]] || 0) + 1;
      });
      p.yeni = yeni;
    });
    ps.forEach(function (p) { cikti += xml.slice(son, p.start) + (p.yeni || p.xml); son = p.end; }); cikti += xml.slice(son);
    return { xml: cikti, bulunmayan: bulunmayan, kullanilan: kullanilan };
  }
  // Ad değerlerinden türev biçimler (ÖĞRETMEN_BUYUK, _KARMA ...)
  function degerUret(b) {
    var v = {}; function ad(anahtar, ham) {
      if (!ham) return; ham = String(ham).replace(/\s+/g, ' ').trim(); var tk = ham.split(' ');
      var title = tk.map(function (w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); }).join(' ');
      v[anahtar] = title; v[anahtar + '_BUYUK'] = ham.toLocaleUpperCase('tr');
      v[anahtar + '_KARMA'] = tk.length > 1 ? tk.slice(0, -1).map(function (w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); }).join(' ') + ' ' + tk[tk.length - 1].toLocaleUpperCase('tr') : title;
    }
    ad('OGRETMEN', b.ogretmen); ad('MUDUR', b.mudur); ad('REHBER', b.rehber); ad('ZUMRE_BASKANI', b.zumreBaskani); ad('ZUMRE_UYE_1', b.zumreUye1); ad('ZUMRE_UYE_2', b.zumreUye2);
    if (b.okul) { v.OKUL = b.okul; v.OKUL_BUYUK = String(b.okul).toLocaleUpperCase('tr'); }
    if (b.yil) v.YIL = b.yil;
    if (b.dersAdi) { v.DERS_ADI = b.dersAdi; v.DERS_ADI_BUYUK = String(b.dersAdi).toLocaleUpperCase('tr'); v.DERS_OGRETMENI = b.dersAdi + ' Öğretmeni'; }
    ad('MUDUR_YRD', b.mudurYrd); ad('YAZMAN', b.yazman); ad('KONUSMACI_SINIF_REHBER', b.sinifRehber || b.ogretmen);
    Object.keys(b.konusmacilar || {}).forEach(function (k) { ad('KONUSMACI_' + k, b.konusmacilar[k]); });
    if (b.raporNo !== undefined) v.RAPOR_NO = b.raporNo; if (b.saglikOgrenciler) v.SAGLIK_OGRENCILER = b.saglikOgrenciler;
    if (b.kulupAdi) { v.KULUP_ADI = b.kulupAdi; v.KULUP_ADI_BUYUK = String(b.kulupAdi).toLocaleUpperCase('tr'); }
    if (b.ay) { v.AY = b.ay; v.AY_BUYUK = String(b.ay).toLocaleUpperCase('tr'); }
    if (b.ogrenciSayisi !== undefined) v.OGRENCI_SAYISI = b.ogrenciSayisi;
    if (b.basariYuzde !== undefined) v.BASARI_YUZDE = b.basariYuzde;
    if (b.saatBitis) v.SAAT_BITIS = b.saatBitis;
    if (b.sinif) { v.SINIF = b.sinif.replace(/\s+/g, ''); var mm = v.SINIF.match(/^(\d)\/?([A-ZÇĞİÖŞÜa-z]+)$/); if (mm) { v.SINIF_NO = mm[1]; v.SINIF_KISA = mm[1] + mm[2].toUpperCase(); } }
    (b.tarihler || []).forEach(function (t, i) { if (t) v['TARIH_' + (i + 1)] = t; }); if (b.saat) v.SAAT = b.saat;
    return v;
  }
  var api = { isaretle: isaretle, doldurIsaretli: doldurIsaretli, degerUret: degerUret, eslesmeler: eslesmeler, stil: stil };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { isaret: api });
})(typeof window !== 'undefined' ? window : globalThis);
