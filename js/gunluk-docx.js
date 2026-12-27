/* Plan nesnesinden (gunluk.js) Word dosyası kurar: etiket | değer tabloları, programdaki bölüm sırasıyla. */
(function (root) {
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function par(t, o) { o = o || {}; return '<w:p><w:pPr><w:spacing w:before="20" w:after="20"/>' + (o.ort ? '<w:jc w:val="center"/>' : '') + '</w:pPr>' + String(t == null ? '' : t).split('\n').map(function (l, i) { return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>' + (o.b ? '<w:b/>' : '') + '<w:sz w:val="' + (o.sz || 20) + '"/></w:rPr>' + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + esc(l) + '</w:t></w:r>'; }).join('') + '</w:p>'; }
  function hucre(t, w, o) { o = o || {}; var ps = Array.isArray(t) ? t.map(function (x) { return par(x, o); }).join('') : par(t, o); if (!ps) ps = par('', o); /* Word: hücrede en az bir paragraf olmalı (yoksa 'dosya bozuk') */ return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.gri ? '<w:shd w:val="clear" w:color="auto" w:fill="D9D9D9"/>' : '') + '</w:tcPr>' + ps + '</w:tc>'; }
  // tblGrid zorunlu: sütun genişlikleri ilk satırın hücrelerinden
  function izgara(r) { var m, w = [], re = /<w:tcW w:w="(\d+)"/g; while ((m = re.exec(r))) w.push(m[1]); return '<w:tblGrid>' + w.map(function (x) { return '<w:gridCol w:w="' + x + '"/>'; }).join('') + '</w:tblGrid>'; }
  /* İnceleme turu: tablolar arasındaki boşluk 6 punto (tam satır imzayı 2. sayfaya taşıyordu); birlikte:true → son satır sonraki tabloyla (imza) aynı sayfada */
  var ARA = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/><w:rPr><w:sz w:val="8"/></w:rPr></w:pPr></w:p>';
  function birlikte(r) { return r.replace(/<w:pPr>/g, '<w:pPr><w:keepNext/>'); }
  function tablo(satirlar, o) { o = o || {}; if (o.birlikte && satirlar.length) satirlar = satirlar.slice(0, -1).concat(birlikte(satirlar[satirlar.length - 1])); var B = '<w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>';
    return '<w:tbl><w:tblPr><w:tblW w:w="10200" w:type="dxa"/><w:tblBorders>' + B + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>' + izgara(satirlar[0] || '') + satirlar.map(function (r) { return '<w:tr>' + (o.bolunmez ? '<w:trPr><w:cantSplit/></w:trPr>' : '') + r + '</w:tr>'; }).join('') + '</w:tbl>' + (o.birlikte ? birlikte(ARA) : ARA); }
  function sat(etiket, deger) { return hucre(etiket, 2600, { b: 1, gri: 1 }) + hucre(deger, 7600); }
  function govde(p, ust) {
    var h = [], pr = [];
    h.push(par(ust.baslik, { b: 1, ort: 1, sz: 24 })); h.push(par(p.hafta + '. HAFTA  (' + (p.tarih || '') + ')', { b: 1, ort: 1 }));
    h.push(tablo([sat('DERSİN ADI', ust.ders), sat('SINIF', ust.sinif), sat('ÜNİTE/TEMA ADI/NO', p.unite), sat('İÇERİK ÇERÇEVESİ', p.icerik), sat('ÖNERİLEN SÜRE', p.saat), sat('DERS SAATİ (ÜNİTE)', p.ders_saati)]));
    h.push(tablo([sat('ALAN BECERİLERİ', p.alan), sat('KAVRAMSAL BECERİLER', p.kavramsal), sat('EĞİLİMLER', p.egilim), sat('SOSYAL-DUYGUSAL ÖĞRENME BECERİLERİ', p.sdb), sat('DEĞERLER', p.deger), sat('OKURYAZARLIK BECERİLERİ', p.okuryazarlik), sat('DİSİPLİNLER ARASI İLİŞKİLER', p.disiplin), sat('BECERİLER ARASI İLİŞKİLER', p.beceri_iliski)]));
    var kz = p.kazanimlar.map(function (k) { return k.kod + ' ' + k.metin; });
    var sr = []; p.surec.forEach(function (s) { sr.push(s.kod); s.surec.forEach(function (x) { sr.push(x); }); });
    h.push(tablo([sat('ÖĞRENME ÇIKTILARI', kz), sat('SÜREÇ BİLEŞENLERİ', sr), sat('ANAHTAR KAVRAMLAR', p.kavram), sat('TEMEL KABULLER', p.kabul), sat('ÖN DEĞERLENDİRME SÜRECİ', p.on), sat('KÖPRÜ KURMA', p.kopru),
      sat('ÖĞRENME-ÖĞRETME UYGULAMALARI', p.uygulama.map(function (u) { return (u.kod ? u.kod + ': ' : '') + u.metin; })), sat('ZENGİNLEŞTİRME', p.zengin), sat('DESTEKLEME', p.destek), sat('ÖĞRENME KANITLARI (ÖLÇME VE DEĞERLENDİRME)', p.kanit)], { birlikte: true }));
    h.push(tablo([hucre(ust.ogretmen + '\n' + (ust.dersOgretmenUnvan || 'Ders Öğretmeni'), 5100, { ort: 1 }) + hucre('UYGUNDUR\n' + ust.mudur + '\nOkul Müdürü', 5100, { ort: 1 })], { bolunmez: true }));
    return h.join('');
  }
  async function docx(JSZip, planlar, ust) {
    var z = new JSZip(); z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    var br = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    var body = planlar.map(function (p) { return govde(p, ust); }).join(br);
    z.file('word/document.xml', (typeof window !== 'undefined' && window.FEN && window.FEN.evrakDocx && window.FEN.evrakDocx.dizgi ? window.FEN.evrakDocx.dizgi : function (x) { return x; })('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="850" w:bottom="720" w:left="850" w:header="400" w:footer="400"/></w:sectPr></w:body></w:document>')); /* kural 4+6: satır bölünmez, yalnız satır kalmaz */
    return z.generateAsync({ type: 'uint8array' });
  }
  var api = { docx: docx }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { gunlukDocx: api });
})(typeof window !== 'undefined' ? window : globalThis);
