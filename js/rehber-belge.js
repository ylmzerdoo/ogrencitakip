/* Rehberlik (sınıf) > Oturma Planı ve Seçim / Tutanak İşlemleri: sıfırdan Word üretir (şablon gerekmez).
   Eski kaynak: eski-site/office.js openRehberSeat/saveSeats (3 sütun, sıra başına 2 öğrenci, öğretmen masası + yazı tahtası)
   ve openRehberVote/saveVote (sınıf başkanı + başkan yardımcısı tutanağı, sınıf temsilcisi tutanağı; oy dökümü, yazıyla oy).
   Eski koddan farklar: sıra sayısı sınıf mevcuduna göre artar (eski 24 öğrenciyle sınırlıydı); eşit oyda kazanan yazılmaz, uyarı verilir;
   metin XML'e kaçışlı yazılır (eskide "&" dosyayı bozabiliyordu). Saf işlevler node ile de çalışır; paketleme JSZip ister. */
(function (root) {
  'use strict';
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function run(t, o) {
    o = o || {};
    return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.bold ? '<w:b/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') +
      '<w:sz w:val="' + (o.size || 22) + '"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  }
  function p(t, o) {
    o = o || {};
    var satir = String(t == null ? '' : t).split('\n'), body = satir.map(function (l, i) { return (i ? '<w:r><w:br/></w:r>' : '') + run(l, o); }).join('');
    return '<w:p><w:pPr><w:jc w:val="' + (o.align || 'left') + '"/><w:spacing w:before="0" w:after="' + (o.after == null ? 80 : o.after) + '"/></w:pPr>' + body + '</w:p>';
  }
  var KENAR = '<w:tcBorders><w:top w:val="single" w:sz="8" w:space="0" w:color="1F2937"/><w:left w:val="single" w:sz="8" w:space="0" w:color="1F2937"/><w:bottom w:val="single" w:sz="8" w:space="0" w:color="1F2937"/><w:right w:val="single" w:sz="8" w:space="0" w:color="1F2937"/></w:tcBorders>';
  function hucre(ic, o) { o = o || {}; return '<w:tc><w:tcPr><w:tcW w:w="' + (o.w || 1800) + '" w:type="dxa"/>' + KENAR + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + ic + '</w:tc>'; }
  function bosluk(w) { return '<w:tc><w:tcPr><w:tcW w:w="' + (w || 400) + '" w:type="dxa"/><w:tcBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/></w:tcBorders></w:tcPr><w:p/></w:tc>'; }
  function tablo(satirlar, genislikler) { return '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:jc w:val="center"/></w:tblPr><w:tblGrid>' + genislikler.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + satirlar.join('') + '</w:tbl>'; }

  var BIR = ['', 'BİR', 'İKİ', 'ÜÇ', 'DÖRT', 'BEŞ', 'ALTI', 'YEDİ', 'SEKİZ', 'DOKUZ'], ON = ['', 'ON', 'YİRMİ', 'OTUZ', 'KIRK', 'ELLİ', 'ALTMIŞ', 'YETMİŞ', 'SEKSEN', 'DOKSAN'];
  function yaziyla(v) {
    var n = parseInt(v, 10); if (isNaN(n) || n < 0) return '';
    if (n === 0) return 'SIFIR'; if (n < 100) return (ON[Math.floor(n / 10)] + ' ' + BIR[n % 10]).trim(); if (n === 100) return 'YÜZ'; return String(n);
  }
  function tarihYaz(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (iso || ''); }
  function yilYaz(y) { y = String(y || '').trim(); return y ? (/YILI/i.test(y) ? y : y + ' EĞİTİM-ÖĞRETİM YILI') : ''; }

  /* ---------- oturma planı ---------- */
  // sira sayısı: 3 sütun, sütun başına satır; her sıra 2 öğrenci. Mevcuda göre en az 4 satır.
  function satirSayisi(mevcut) { return Math.max(4, Math.ceil((mevcut || 0) / 6)); }
  // yerler[i] (i = (sütun * satır + satırNo) * 2 + 0|1) → öğrenci {no, ad} ya da null
  function sirala(ogrenciler, satir) {
    var y = []; for (var i = 0; i < satir * 6; i++) y.push(null);
    // numara sırası: önden arkaya, soldan sağa (satır satır)
    var k = 0; for (var r = 0; r < satir; r++) for (var c = 0; c < 3; c++) for (var s = 0; s < 2; s++) { var o = ogrenciler[k++]; y[(c * satir + r) * 2 + s] = o || null; }
    return y;
  }
  function karistir(ogrenciler, satir, rnd) {
    var a = ogrenciler.slice(); rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return sirala(a, satir);
  }
  function oturmaXml(bilgi, yerler, satir) {
    var b = p(yilYaz(bilgi.yil), { align: 'center', bold: true, size: 26 }) + p(String(bilgi.okul || '').toLocaleUpperCase('tr-TR'), { align: 'center', bold: true, size: 24 }) +
      p(bilgi.sinif + ' SINIFI OTURMA PLANI', { align: 'center', bold: true, size: 28, after: 200 });
    b += tablo(['<w:tr>' + hucre(p('ÖĞRETMEN MASASI', { align: 'center', bold: true, size: 18, color: '9A3412', after: 40 }) + p(bilgi.ogretmen || '', { align: 'center', bold: true, size: 18, after: 0 }), { w: 2400, fill: 'FFF7ED' }) +
      bosluk(400) + hucre(p('YAZI TAHTASI', { align: 'center', bold: true, size: 28, color: 'FFFFFF', after: 0 }), { w: 7000, fill: '1F2937' }) + '</w:tr>'], [2400, 400, 7000]) + p(' ', { after: 160 });
    var rows = [];
    for (var r = 0; r < satir; r++) {
      var cs = '';
      for (var c = 0; c < 3; c++) {
        var t = (c * satir + r) * 2, a = yerler[t], d = yerler[t + 1];
        if (c) cs += bosluk(400);
        cs += hucre(p(a ? a.ad : ' ', { align: 'center', bold: true, size: 20, after: 40 }) + p(d ? d.ad : ' ', { align: 'center', bold: true, size: 20, after: 40 }), { w: 3000 });
      }
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cs + '</w:tr>');
      if (r < satir - 1) rows.push('<w:tr><w:trPr><w:trHeight w:val="140"/></w:trPr>' + bosluk(3000) + bosluk(400) + bosluk(3000) + bosluk(400) + bosluk(3000) + '</w:tr>');
    }
    b += tablo(rows, [3000, 400, 3000, 400, 3000]) + p(' ', { after: 500 });
    b += p(bilgi.sinif + ' Sınıf Rehber Öğretmeni', { align: 'right', size: 22, after: 0 }) + p(bilgi.ogretmen || '', { align: 'right', bold: true, size: 22 });
    return b;
  }

  /* ---------- seçim tutanağı ---------- */
  // satırlar: [{no, ad, oy}] → kazanan (en çok oy; eşitlikte null + esit:true)
  function kazanan(satirlar) {
    var L = (satirlar || []).filter(function (s) { return s && s.ad; }); if (!L.length) return null;
    var en = -1, kim = []; L.forEach(function (s) { var v = parseInt(s.oy, 10) || 0; if (v > en) { en = v; kim = [s]; } else if (v === en) kim.push(s); });
    return kim.length === 1 ? { ad: kim[0].ad, no: kim[0].no, oy: en } : { esit: true, adlar: kim.map(function (s) { return s.ad; }), oy: en };
  }
  function oyTablosu(L) {
    var bas = '<w:tr>' + [['S.No', 700], ['Adı Soyadı', 3800], ['Numarası', 1400], ['Aldığı Oy', 1400], ['Yazıyla', 2000]].map(function (h) { return hucre(p(h[0], { align: 'center', bold: true, size: 20, after: 0 }), { w: h[1], fill: 'FFEDD5' }); }).join('') + '</w:tr>';
    var g = L.map(function (s, i) {
      return '<w:tr>' + hucre(p(String(i + 1), { align: 'center', after: 0 }), { w: 700 }) + hucre(p(s.ad, { after: 0 }), { w: 3800 }) + hucre(p(String(s.no || ''), { align: 'center', after: 0 }), { w: 1400 }) +
        hucre(p(String(s.oy == null ? '' : s.oy), { align: 'center', after: 0 }), { w: 1400 }) + hucre(p(yaziyla(s.oy), { align: 'center', after: 0 }), { w: 2000 }) + '</w:tr>';
    });
    return tablo([bas].concat(g), [700, 3800, 1400, 1400, 2000]);
  }
  // durum: {baskan:[{no,ad,oy}], yardimci:[...], temsilci:[...]}; bilgi: {yil, okul, sinif, ogretmen, tarih(ISO)}
  function secimMetni(sinif, durum) {
    var kb = kazanan(durum.baskan), ky = kazanan(durum.yardimci), kt = kazanan(durum.temsilci), parca = [], uyari = [];
    function ekle(k, gorev) { if (!k) return; if (k.esit) { uyari.push(gorev + ' için oylar eşit (' + k.adlar.join(', ') + ', ' + k.oy + ' oy): ikinci tur oylaması yapılmalı.'); return; } parca.push(k.oy + ' (' + yaziyla(k.oy).toLocaleLowerCase('tr-TR') + ') oyla ' + k.ad + ' sınıf ' + gorev); }
    ekle(kb, 'başkanı'); ekle(ky, 'başkan yardımcısı');
    var bm = parca.length ? 'Okulumuz ' + sinif + ' sınıfı öğrencileri arasında yapılan oylama sonucunda ' + parca.join(', ') + ' seçilmiştir.' : '';
    var tm = '';
    if (kt && kt.esit) uyari.push('Sınıf temsilcisi için oylar eşit (' + kt.adlar.join(', ') + '): ikinci tur oylaması yapılmalı.');
    else if (kt) tm = 'Okulumuz ' + sinif + ' sınıfı öğrencileri arasında yapılan oylama sonucunda ' + kt.oy + ' (' + yaziyla(kt.oy).toLocaleLowerCase('tr-TR') + ') oyla ' + kt.ad + ' sınıf temsilcisi seçilmiştir.';
    return { baskanMetin: bm, temsilciMetin: tm, uyari: uyari };
  }
  function secimXml(bilgi, durum) {
    var L1 = (durum.baskan || []).concat(durum.yardimci || []).filter(function (s) { return s.ad; }), L2 = (durum.temsilci || []).filter(function (s) { return s.ad; });
    var m = secimMetni(bilgi.sinif, durum), b = '';
    function kapak(baslik, giris, tbl, sonuc) {
      return p(yilYaz(bilgi.yil), { align: 'center', bold: true, size: 26 }) + p(String(bilgi.okul || '').toLocaleUpperCase('tr-TR') + (bilgi.okul && !/MÜDÜRLÜĞÜ$/i.test(bilgi.okul) ? ' MÜDÜRLÜĞÜ' : ''), { align: 'center', bold: true, size: 24 }) +
        p(baslik, { align: 'center', bold: true, size: 28, after: 240 }) + p(giris, { size: 22, after: 200, align: 'both' }) + tbl + p(' ', { after: 120 }) + p(sonuc, { size: 22, after: 240, align: 'both' }) +
        p(' ', { after: 300 }) + p(tarihYaz(bilgi.tarih), { align: 'right', size: 22 }) + p(bilgi.ogretmen || '', { align: 'right', bold: true, size: 22, after: 0 }) + p(bilgi.sinif + ' Sınıf Rehber Öğretmeni', { align: 'right', size: 22 });
    }
    var yv = (durum.yardimci || []).some(function (s) { return s.ad; }), gr = yv ? 'sınıf başkanı ve başkan yardımcısı' : 'sınıf başkanı'; // yardımcı adayı yoksa başlıkta da yok
    if (L1.length) b += kapak(gr.toLocaleUpperCase('tr-TR') + ' SEÇİM TUTANAĞI', 'Okulumuz ' + bilgi.sinif + ' sınıfı öğrencileri arasında ' + gr + ' seçimi yapılmıştır. Oyların sayımı yapılarak oy dökümü aşağıya çıkarılmıştır.', oyTablosu(L1), m.baskanMetin);
    if (L2.length) { if (b) b += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; b += kapak('SINIF TEMSİLCİSİ SEÇİM TUTANAĞI', 'Okulumuz ' + bilgi.sinif + ' sınıfı öğrencileri arasında sınıf temsilcisi seçimi yapılmıştır. Oyların sayımı yapılarak oy dökümü aşağıya çıkarılmıştır.', oyTablosu(L2), m.temsilciMetin); }
    return { xml: b, uyari: m.uyari, bos: !L1.length && !L2.length };
  }

  /* ---------- Word paketi (A4 dikey) ---------- */
  function belgeXml(govde) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + govde +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  }
  async function paketle(govde) {
    var Z = root.JSZip; if (!Z) throw new Error('JSZip yüklenmedi (sayfayı yenile).');
    var z = new Z();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/document.xml', (typeof window !== 'undefined' && window.FEN && window.FEN.evrakDocx && window.FEN.evrakDocx.dizgi ? window.FEN.evrakDocx.dizgi : function (x) { return x; })(belgeXml(govde)));
    return await z.generateAsync({ type: 'uint8array' });
  }

  var API = { yaziyla: yaziyla, tarihYaz: tarihYaz, satirSayisi: satirSayisi, sirala: sirala, karistir: karistir, oturmaXml: oturmaXml, kazanan: kazanan, secimMetni: secimMetni, secimXml: secimXml, belgeXml: belgeXml,
    oturmaDocx: function (bilgi, yerler, satir) { return paketle(oturmaXml(bilgi, yerler, satir)); },
    secimDocx: async function (bilgi, durum) { var r = secimXml(bilgi, durum); if (r.bos) throw new Error('En az bir öğrenci seç.'); return { bytes: await paketle(r.xml), uyari: r.uyari }; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { rehberBelge: API });
})(typeof window !== 'undefined' ? window : globalThis);
