/* FAZ 7: şablonsuz plan Word'leri (FEN.planDocx). Yönetici taslağı gerekmez; belge koddan, A4 yatay kurulur.
   - BEP Planı (eski office.js bepFillPlan / bepLong / bepShort): seçilen öğrenci + sınıfın çerçeve haftaları.
     Sütunlar: Ay | Tarih | Uzun dönemli amaç (haftanın konuları + kazanım fiili) | Kısa dönemli amaçlar (kazanımlar) | Ölçüt (4/5 80% · 5/5 100% sırayla) | Değerlendirme (Yeterli / Yetersiz) | Sıra.
     Tatil haftası tek hücrede tatilin adı.
   - DYK Yıllık Planı (eski dykFillXml / dykColKey): sınıfın çerçeve haftaları. Sütunlar: Ay | Hafta ("N. HAFTA", tatil sayılmaz) | Tarih | Ders saati (2) | Ünite / Konu | Kazanımlar.
   Haftalar, konular, kazanımlar FEN.tablo (sec, bepUzun, kazanimSatir, tatilTarih) ile; tablo.js'in doldurduğu taslaklarla aynı metin. */
(function (root) {
  'use strict';
  function T() { var t = root.FEN && root.FEN.tablo; if (!t) throw new Error('tablo.js yüklenmedi.'); return t; }
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function UP(s) { return String(s || '').toLocaleUpperCase('tr-TR'); }
  function run(t, o) {
    o = o || {};
    return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.bold ? '<w:b/>' : '') +
      '<w:sz w:val="' + (o.size || 18) + '"/><w:szCs w:val="' + (o.size || 18) + '"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  }
  function p(t, o) {
    o = o || {};
    var body = String(t == null ? '' : t).replace(/\r/g, '').split('\n').map(function (l, i) { return (i ? '<w:r><w:br/></w:r>' : '') + run(l, o); }).join('');
    return '<w:p><w:pPr><w:jc w:val="' + (o.align || 'left') + '"/><w:spacing w:before="0" w:after="' + (o.after == null ? 0 : o.after) + '" w:line="240" w:lineRule="auto"/></w:pPr>' + body + '</w:p>';
  }
  var KENAR = '<w:tcBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tcBorders>';
  var KENARSIZ = '<w:tcBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/></w:tcBorders>';
  function hucre(ic, o) {
    o = o || {};
    return '<w:tc><w:tcPr><w:tcW w:w="' + (o.w || 1000) + '" w:type="dxa"/>' + (o.span > 1 ? '<w:gridSpan w:val="' + o.span + '"/>' : '') + (o.kenarsiz ? KENARSIZ : KENAR) +
      (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + '<w:vAlign w:val="' + (o.dikey || 'center') + '"/></w:tcPr>' + (ic || '<w:p/>') + '</w:tc>';
  }
  function satir(hucreler, o) { o = o || {}; return '<w:tr><w:trPr><w:cantSplit/>' + (o.baslik ? '<w:tblHeader/>' : '') + '</w:trPr>' + hucreler.join('') + '</w:tr>'; }
  function tablo(satirlar, gen, kenarsiz) {
    return '<w:tbl><w:tblPr><w:tblW w:w="' + gen.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/>' +
      '<w:tblCellMar><w:left w:w="57" w:type="dxa"/><w:right w:w="57" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      gen.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + satirlar.join('') + '</w:tbl>' + (kenarsiz ? '' : '');
  }
  // A4 yatay; kullanılabilir genişlik 16838 - 2*720 = 15398
  var GENIS = 15398;
  function belgeXml(govde, dikey) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + govde +
      '<w:sectPr>' + (dikey ? '<w:pgSz w:w="11906" w:h="16838"/>' : '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>') + '<w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  }
  async function paketle(govde, JSZip, dikey) {
    var Z = JSZip || root.JSZip; if (!Z) throw new Error('JSZip yüklenmedi (sayfayı yenile).');
    var z = new Z();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/document.xml', (typeof window !== 'undefined' && window.FEN && window.FEN.evrakDocx && window.FEN.evrakDocx.dizgi ? window.FEN.evrakDocx.dizgi : function (x) { return x; })(belgeXml(govde, dikey)));
    return await z.generateAsync({ type: 'uint8array' });
  }
  function tarihYaz(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(t || '…../…../20…'); }
  function bos(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  // imza bloğu: [[unvan, ad], ...] yan yana; onay: {mudur, tarih} → ortada "UYGUNDUR"
  // FAZ 9: tek kişilik imza (DYK Kurs Öğretmeni) sayfanın sağ üçte birine; müdür onayı ortada kalır
  function imzalar(kisiler, onay) {
    /* 2026-12-26 DYK: öğretmen solda, UYGUNDUR + müdür sağda AYNI satırda (satır bölünmez; müdür tek başına sonraki sayfaya düşmez) */
    if (onay && onay.yan && kisiler.length === 1) {
      var wy = Math.floor(GENIS / 3), k = kisiler[0], bosP = p('', { after: 0 });
      var sol = p('', { after: 240 }) + p('', { after: 240 }) + bosP + p(k[1] || '', { align: 'center', size: 20 }) + p(k[0], { align: 'center', size: 20, bold: true });
      /* müdür onayı bitişik satırlar, imza boşluğu UYGUNDUR'un üstünde */
      var sag = p('', { after: 480 }) + p('UYGUNDUR', { align: 'center', bold: true, size: 20 }) + p(tarihYaz(onay.tarih), { align: 'center', size: 20 }) + p(onay.mudur || '', { align: 'center', size: 20 }) + p('Okul Müdürü', { align: 'center', bold: true, size: 20 });
      return p('', { after: 200 }) + tablo([satir([hucre(sol, { w: wy, kenarsiz: true, dikey: 'bottom' }), hucre('', { w: wy, kenarsiz: true }), hucre(sag, { w: wy, kenarsiz: true, dikey: 'bottom' })])], [wy, wy, wy]);
    }
    var tek = kisiler.length === 1, n = tek ? 3 : (kisiler.length || 1), w = Math.floor(GENIS / n);
    var hucreler = kisiler.map(function (k) { return hucre(p(k[1] || '', { align: 'center', size: 20 }) + p(k[0], { align: 'center', size: 20, bold: true }), { w: w, kenarsiz: true }); });
    if (tek) hucreler = [hucre('', { w: w, kenarsiz: true }), hucre('', { w: w, kenarsiz: true })].concat(hucreler);
    var h = p('', { after: 200 }) + tablo([satir(hucreler)], hucreler.map(function () { return w; }));
    if (onay) h += p('', { after: 600 }) + p('UYGUNDUR', { align: 'center', bold: true, size: 20 }) + p(tarihYaz(onay.tarih), { align: 'center', size: 20 }) +
      p(onay.mudur || '', { align: 'center', size: 20 }) + p('Okul Müdürü', { align: 'center', bold: true, size: 20 });
    return h;
  }
  function baslikSatir(adlar, gen) { return satir(adlar.map(function (a, i) { return hucre(p(a, { align: 'center', bold: true }), { w: gen[i], fill: 'D9D9D9' }); }), { baslik: true }); }
  function tatilSatir(w, gen) {
    var t = T(), ad = bos(w.aciklama) || 'TATİL';
    return satir([hucre(p(ad, { align: 'center', bold: true }), { w: GENIS, span: gen.length, fill: 'F2F2F2' })]);
  }
  function haftaSec(haftalar, kapsam) { var h = T().sec(haftalar || [], kapsam || { tur: 'yil' }); while (h.length && h[h.length - 1].tatil) h.pop(); return h; }

  /* FAZ 9: her haftanın BEP amaçları. Çerçevede kazanımı/konusu olmayan ders haftaları ("OKUL TEMELLİ PLANLAMA", "LABORATUVAR GÜVENLİĞİ",
     yarıyıl/ara tatil dönüşü, yıl sonu) boş kalmasın: uzun ve kısa dönemli amaç ayrı ayrı en yakın ÖNCEKİ dolu haftadan (pekiştirme), yoksa SONRAKİ dolu haftadan alınır.
     Dönen dizi h ile aynı sırada; tatil satırları için boş. */
  function bepAmaclar(h) {
    var t = T(), A = h.map(function (w) { return w.tatil ? null : { uzun: bos(t.bepUzun(w)) ? t.bepUzun(w) : '', kisa: bos(t.kazanimSatir(w)) ? t.kazanimSatir(w) : '' }; });
    ['uzun', 'kisa'].forEach(function (k) {
      A.forEach(function (a, i) {
        if (!a || a[k]) return;
        var j, bul = '';
        for (j = i - 1; j >= 0 && !bul; j--) if (A[j] && A[j][k] && !A[j][k + 'Dolgu']) bul = A[j][k];
        for (j = i + 1; j < A.length && !bul; j++) if (A[j] && A[j][k] && !A[j][k + 'Dolgu']) bul = A[j][k];
        if (bul) { a[k] = bul; a[k + 'Dolgu'] = true; }
      });
    });
    return A.map(function (a) { return a || { uzun: '', kisa: '' }; });
  }
  /* ---------- BEP planı ---------- */
  // b: {okul, yil, ders, ogretmen, rehber, mudur, tarih, ogrenci:{ad, no, sinif}}
  function bepPlanXml(b, haftalar) {
    var t = T(), h = haftaSec(haftalar), o = b.ogrenci || {};
    if (!h.some(function (w) { return !w.tatil; })) throw new Error('Çerçevede hafta bulunamadı.');
    if (!o.ad) throw new Error('Öğrenci seç.');
    var gen = [1000, 1500, 4000, 5500, 1100, 900, 900, 498];
    var bas = '<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' +
      ['AY', 'TARİH', 'UZUN DÖNEMLİ AMAÇ', 'KISA DÖNEMLİ AMAÇLAR', 'ÖLÇÜT'].map(function (a, i) { return '<w:tc><w:tcPr><w:tcW w:w="' + gen[i] + '" w:type="dxa"/><w:vMerge w:val="restart"/>' + KENAR + '<w:shd w:val="clear" w:color="auto" w:fill="D9D9D9"/><w:vAlign w:val="center"/></w:tcPr>' + p(a, { align: 'center', bold: true }) + '</w:tc>'; }).join('') +
      '<w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/><w:gridSpan w:val="2"/>' + KENAR + '<w:shd w:val="clear" w:color="auto" w:fill="D9D9D9"/><w:vAlign w:val="center"/></w:tcPr>' + p('DEĞERLENDİRME', { align: 'center', bold: true }) + '</w:tc>' +
      '<w:tc><w:tcPr><w:tcW w:w="' + gen[7] + '" w:type="dxa"/><w:vMerge w:val="restart"/>' + KENAR + '<w:shd w:val="clear" w:color="auto" w:fill="D9D9D9"/><w:vAlign w:val="center"/></w:tcPr>' + p('S.', { align: 'center', bold: true }) + '</w:tc></w:tr>';
    var bas2 = '<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' + [0, 1, 2, 3, 4].map(function (i) { return '<w:tc><w:tcPr><w:tcW w:w="' + gen[i] + '" w:type="dxa"/><w:vMerge/>' + KENAR + '</w:tcPr><w:p/></w:tc>'; }).join('') +
      hucre(p('Yeterli', { align: 'center', bold: true }), { w: gen[5], fill: 'D9D9D9' }) + hucre(p('Yetersiz', { align: 'center', bold: true }), { w: gen[6], fill: 'D9D9D9' }) +
      '<w:tc><w:tcPr><w:tcW w:w="' + gen[7] + '" w:type="dxa"/><w:vMerge/>' + KENAR + '</w:tcPr><w:p/></w:tc></w:tr>';
    var rows = [bas, bas2], sira = 0, oncekiAy = '', AM = bepAmaclar(h);
    h.forEach(function (w, i) {
      if (w.tatil) { rows.push(tatilSatir(w, gen)); return; }
      sira++;
      var ay = UP(w.ay || ''), ayYaz = ay !== oncekiAy ? ay : ''; oncekiAy = ay;
      rows.push(satir([hucre(p(ayYaz, { align: 'center', bold: true }), { w: gen[0] }), hucre(p((w.hafta ? w.hafta + '. Hafta\n' : '') + (w.tarih || ''), { align: 'center' }), { w: gen[1] }),
        hucre(p(AM[i].uzun), { w: gen[2] }), hucre(p(AM[i].kisa), { w: gen[3] }), hucre(p(sira % 2 ? '4/5 80%' : '5/5 100%', { align: 'center' }), { w: gen[4] }),
        hucre('', { w: gen[5] }), hucre('', { w: gen[6] }), hucre(p(String(sira), { align: 'center' }), { w: gen[7] })]));
    });
    var bilgiGen = [2200, 5499, 2200, 5499];
    var bilgi = tablo([
      satir([hucre(p('ADI SOYADI', { bold: true }), { w: bilgiGen[0], fill: 'F2F2F2' }), hucre(p(UP(o.ad)), { w: bilgiGen[1] }), hucre(p('DERSİ', { bold: true }), { w: bilgiGen[2], fill: 'F2F2F2' }), hucre(p(b.ders || ''), { w: bilgiGen[3] })]),
      satir([hucre(p('SINIFI', { bold: true }), { w: bilgiGen[0], fill: 'F2F2F2' }), hucre(p(o.sinif || ''), { w: bilgiGen[1] }), hucre(p('DERS ÖĞRETMENİ', { bold: true }), { w: bilgiGen[2], fill: 'F2F2F2' }), hucre(p(b.ogretmen || ''), { w: bilgiGen[3] })]),
      satir([hucre(p('NUMARASI', { bold: true }), { w: bilgiGen[0], fill: 'F2F2F2' }), hucre(p(String(o.no || '')), { w: bilgiGen[1] }), hucre(p('EĞİTİM-ÖĞRETİM YILI', { bold: true }), { w: bilgiGen[2], fill: 'F2F2F2' }), hucre(p(b.yil || ''), { w: bilgiGen[3] })])
    ], bilgiGen);
    var baslik = p(UP(bos(b.okul)), { align: 'center', bold: true, size: 24 }) +
      p(UP(bos((b.yil ? b.yil + ' EĞİTİM-ÖĞRETİM YILI ' : '') + (b.ders || '') + ' DERSİ')), { align: 'center', bold: true, size: 24 }) +
      p('BİREYSELLEŞTİRİLMİŞ EĞİTİM PROGRAMI (BEP) PLANI', { align: 'center', bold: true, size: 24, after: 160 });
    return baslik + bilgi + p('', { after: 120 }) + tablo(rows, gen) +
      imzalar([['Ders Öğretmeni', b.ogretmen], ['Rehber Öğretmen', b.rehber], ['Veli', '']], { mudur: b.mudur, tarih: b.tarih });
  }

  /* ---------- DYK yıllık planı ---------- */
  // b: {okul, yil, ders, sinif (5..8), ogretmen, mudur, tarih}
  function dykYillikXml(b, haftalar) {
    var t = T(), h = haftaSec(haftalar);
    if (!h.some(function (w) { return !w.tatil; })) throw new Error('Çerçevede hafta bulunamadı.');
    var gen = [1100, 1300, 1700, 900, 3600, 6798];
    var rows = [baslikSatir(['AY', 'HAFTA', 'TARİH', 'DERS SAATİ', 'ÜNİTE / KONU', 'KAZANIMLAR'], gen)], sira = 0, oncekiAy = '';
    h.forEach(function (w) {
      if (w.tatil) { rows.push(tatilSatir(w, gen)); return; }
      sira++;
      var ay = UP(w.ay || ''), ayYaz = ay !== oncekiAy ? ay : ''; oncekiAy = ay;
      var uk = [bos(String(w.unite || '').replace(/\n+/g, ' ')), String(w.konu || '').trim()].filter(Boolean).join('\n');
      rows.push(satir([hucre(p(ayYaz, { align: 'center', bold: true }), { w: gen[0] }), hucre(p(sira + '. HAFTA', { align: 'center' }), { w: gen[1] }), hucre(p(w.tarih || '', { align: 'center' }), { w: gen[2] }),
        hucre(p('2', { align: 'center' }), { w: gen[3] }), hucre(p(uk), { w: gen[4] }), hucre(p(t.kazanimSatir(w)), { w: gen[5] })]));
    });
    var baslik = p(UP(bos(b.okul)), { align: 'center', bold: true, size: 24 }) +
      p(UP(bos((b.yil ? b.yil + ' EĞİTİM-ÖĞRETİM YILI ' : '') + (b.sinif ? b.sinif + '. SINIF ' : '') + (b.ders || '') + ' DERSİ')), { align: 'center', bold: true, size: 24 }) +
      p('DESTEKLEME VE YETİŞTİRME KURSU YILLIK PLANI', { align: 'center', bold: true, size: 24, after: 160 });
    return baslik + tablo(rows, gen) + imzalar([['Kurs Öğretmeni', b.ogretmen]], { mudur: b.mudur, tarih: b.tarih, yan: true });
  }

  /* FAZ 10: sınıf listesi (A4 dikey). b: {okul, yil, ogretmen, ders, baslik?}; subeler: [{sube:'5/A', ogrenciler:[{no, ad}]}]. Her şube ayrı sayfada. */
  var DIK = 11906 - 1440;
  function sinifListesiXml(b, subeler) {
    subeler = (subeler || []).filter(function (s) { return s && s.sube; });
    if (!subeler.length) throw new Error('Şube yok.');
    var gen = [900, 1500, 5200, DIK - 900 - 1500 - 5200];
    return subeler.map(function (s, si) {
      var L = (s.ogrenciler || []).slice().sort(function (a, c) { return (parseInt(a.no, 10) || 0) - (parseInt(c.no, 10) || 0); });
      var bas = (si ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '') +
        p(UP(b.okul || ''), { align: 'center', bold: true, size: 24 }) + p((b.yil ? b.yil + ' ' : '') + 'EĞİTİM-ÖĞRETİM YILI', { align: 'center', bold: true, size: 22 }) +
        p(UP(s.sube) + ' SINIFI ' + (b.baslik || 'ÖĞRENCİ LİSTESİ'), { align: 'center', bold: true, size: 22, after: 160 });
      var sat = [satir(['SIRA', 'OKUL NO', 'ADI SOYADI', 'AÇIKLAMA'].map(function (a, i) { return hucre(p(a, { align: 'center', bold: true, size: 20 }), { w: gen[i], fill: 'D9D9D9' }); }), { baslik: true })]
        .concat(L.map(function (o, i) { return satir([hucre(p(String(i + 1), { align: 'center', size: 20 }), { w: gen[0] }), hucre(p(String(o.no || ''), { align: 'center', size: 20 }), { w: gen[1] }), hucre(p(o.ad || '', { size: 20 }), { w: gen[2] }), hucre('', { w: gen[3] })]); }));
      return bas + tablo(sat, gen) + p('Mevcut: ' + L.length + ' öğrenci', { size: 20, after: 0 }) +
        p('', { after: 240 }) + p(b.ogretmen || '', { align: 'right', size: 20 }) + p((b.ders ? b.ders + ' ' : '') + 'Öğretmeni', { align: 'right', bold: true, size: 20 });
    }).join('');
  }

  var API = { sinifListesiXml: sinifListesiXml, sinifListesiDocx: function (b, s, JSZip) { return paketle(sinifListesiXml(b, s), JSZip, true); }, bepPlanXml: bepPlanXml, dykYillikXml: dykYillikXml, belgeXml: belgeXml, tarihYaz: tarihYaz, bepAmaclar: bepAmaclar,
    bepPlanDocx: function (b, h, JSZip) { return paketle(bepPlanXml(b, h), JSZip); },
    dykYillikDocx: function (b, h, JSZip) { return paketle(dykYillikXml(b, h), JSZip); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { planDocx: API });
})(typeof window !== 'undefined' ? window : globalThis);
