/* Çerçeveden yıllık plan (Excel) — eski script.js downloadPlanExcel/retitlePlan/planContentEnd.
   Çerçeve Excel'inin o sınıfa ait sayfası olduğu gibi alınır (tablo bozulmaz), başlıktaki yıl/okul düzeltilir,
   alttaki eski imza/tarih satırları atılır, yerine öğretmen + "UYGUNDUR" müdür imza bloğu eklenir; diğer sayfalar çıkarılır. */
(function (root) {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function coz(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function basligiDuzelt(t, sinif, okul, yil) {
    if (!/YILLIK PLAN/i.test(t)) return t;
    if (!new RegExp(sinif + '\\s*\\.\\s*SINIF', 'i').test(t)) return t;
    var n = yil ? t.replace(/20\d{2}\s*[-–]\s*20\d{2}/, yil) : t;
    if (okul && n.toLocaleUpperCase('tr').indexOf(okul.toLocaleUpperCase('tr')) < 0)
      n = n.replace(/(?:İLKOKUL|ORTAOKUL)?\s*(\d)\s*\.\s*SINIF/i, function (m, s) { return s === String(sinif) ? ' ' + okul.toLocaleUpperCase('tr') + ' ' + s + '.SINIF' : m; });
    return n.replace(/\s*TASLAK\s+ÇERÇEVE\s*/gi, ' ').replace(/\s{2,}/g, ' ').trim();
  }
  function paylasilan(xml) { var L = []; String(xml || '').replace(/<si\b[^>]*>([\s\S]*?)<\/si>/g, function (m, a) { var b = []; a.replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, function (x, t) { b.push(t); }); L.push(coz(b.join(''))); }); return L; }
  function hucreMetni(c, S) {
    var t = (c.match(/\bt="([^"]+)"/) || [])[1] || '';
    if (t === 'inlineStr' || c.indexOf('<is>') >= 0) { var b = []; c.replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, function (x, y) { b.push(y); }); return coz(b.join('')); }
    var v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || ''; return t === 's' ? (S[+v] || '') : v;
  }
  function imzaMi(t) { var c = String(t || '').replace(/\s+/g, ' ').trim(); if (!c || c.length > 80) return false; if (/kazanım|hafta|ünite|konu|saat|açıklama|süreç/i.test(c)) return false; return /öğretmen|ogretmen|müdür|mudur|uygundur|imza|ad soyad/i.test(c); }
  function tarihMi(t) { return /^\d{1,2}\s*[./]\s*\d{1,2}\s*[./]\s*\d{2,4}$/.test(String(t || '').replace(/\s+/g, ' ').trim()); }
  // tablonun son içerik satırı (alttaki imza/tarih satırları sayılmaz)
  function icerikSonu(sheet, S) {
    var rows = [];
    sheet.replace(/<row\b([^>]*)>([\s\S]*?)<\/row>/g, function (m, at, ic) {
      var n = +((at.match(/\br="(\d+)"/) || [])[1] || 0); if (!n || n > 400) return;
      var T = []; ic.replace(/<c\b[^>]*>[\s\S]*?<\/c>/g, function (c) { var t = hucreMetni(c, S).replace(/\s+/g, ' ').trim(); if (t) T.push(t); });
      if (T.length) rows.push({ n: n, imza: T.every(imzaMi) || tarihMi(T.join(' ')) });
    });
    var son = 0, imzaGordu = false;
    rows.forEach(function (r) { if (son && r.n - son > 40) return; if (r.imza) { if (son) imzaGordu = true; return; } if (imzaGordu && r.n - son < 18) return; imzaGordu = false; son = r.n; });
    return son;
  }
  function sinifSayfasi(ad, sinif) { var m = String(ad).match(/([3-8])(?!\d)/); return !!m && m[1] === String(sinif); }

  /* opt: { JSZip, sinif, okul, yil, ders, ogretmen, mudur, tarih ('2026-09-08' ya da '08.09.2026') } -> { bytes, sayfa } */
  async function uret(buf, opt) {
    var JSZip = opt.JSZip || root.JSZip, z = await JSZip.loadAsync(buf);
    var wbXml = await z.file('xl/workbook.xml').async('string'), rels = await z.file('xl/_rels/workbook.xml.rels').async('string');
    var tags = wbXml.match(/<sheet\b[^>]*\/>/g) || [], idx = -1, rid = '', ad = '';
    tags.forEach(function (t, i) { var n = coz((t.match(/\bname="([^"]+)"/) || [])[1] || ''); if (idx < 0 && sinifSayfasi(n, opt.sinif) && !/state="hidden"/.test(t)) { idx = i; ad = n; rid = (t.match(/r:id="([^"]+)"/) || [])[1] || ''; } });
    if (idx < 0) throw new Error(opt.sinif + '. sınıf sayfası çerçevede yok.');
    var rel = rels.match(new RegExp('<Relationship\\b[^>]*Id="' + rid + '"[^>]*>')), hedef = rel ? (rel[0].match(/Target="([^"]+)"/) || [])[1] : '';
    var yol = hedef.replace(/^\//, ''); if (yol.indexOf('xl/') !== 0) yol = 'xl/' + yol.replace(/^\.\.\//, '');
    if (!z.file(yol)) throw new Error('Çerçeve sayfası okunamadı.');
    var ssDosya = z.file('xl/sharedStrings.xml'), ss = ssDosya ? await ssDosya.async('string') : '';
    if (ss) ss = ss.replace(/<t([^>]*)>([^<]*)<\/t>/g, function (m, at, t) { var y = basligiDuzelt(coz(t), opt.sinif, opt.okul, opt.yil); return y === coz(t) ? m : '<t' + at + '>' + esc(y) + '</t>'; });
    var S = paylasilan(ss), sh = await z.file(yol).async('string');
    // sayfadaki satır içi yazılardaki başlık da düzeltilir
    sh = sh.replace(/(<is>[\s\S]*?<t[^>]*>)([^<]*)(<\/t>)/g, function (m, a, t, b) { return a + esc(basligiDuzelt(coz(t), opt.sinif, opt.okul, opt.yil)) + b; });
    var son = icerikSonu(sh, S);
    if (son) {
      sh = sh.replace(/<row\b[^>]*\br="(\d+)"[^>]*\/>/g, function (m, n) { return +n > son ? '' : m; });
      sh = sh.replace(/<row\b[^>]*\br="(\d+)"[^>]*>[\s\S]*?<\/row>/g, function (m, n) { return +n > son ? '' : m; });
      sh = sh.replace(/<mergeCell ref="[A-Z]+\d+:[A-Z]+\d+"\/>/g, function (m) { return (m.match(/\d+/g) || []).some(function (n) { return +n > son; }) ? '' : m; });
    }
    var sonSut = (sh.match(/<dimension ref="[A-Z]+\d+:([A-Z]+)\d+"/) || [])[1] || 'N';
    var st = await z.file('xl/styles.xml').async('string'), sayi = +((st.match(/<cellXfs count="(\d+)"/) || [])[1] || 0), sol = sayi, orta = sayi + 1;
    st = st.replace(/<cellXfs count="\d+"/, '<cellXfs count="' + (sayi + 2) + '"').replace('</cellXfs>',
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs>');
    var tarih = String(opt.tarih || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, function (m, y, a, g) { return g + '/' + a + '/' + y; }) || '..../..../20....';
    var bas = son + 2, B = [
      [String(opt.ders || 'DERS').toLocaleUpperCase('tr') + ' ÖĞRETMENİ', orta], ['', sol], ['Ad Soyad: ' + (opt.ogretmen || ''), sol], ['İmza: ........................................................', sol],
      ['', orta], ['UYGUNDUR', orta], [tarih, orta], [opt.mudur || '', orta], ['Okul Müdürü', orta]];
    var ek = B.map(function (b, i) { var r = bas + i; return '<row r="' + r + '" ht="22" customHeight="1"><c r="A' + r + '" t="inlineStr" s="' + b[1] + '"><is><t xml:space="preserve">' + esc(b[0]) + '</t></is></c></row>'; }).join('');
    sh = sh.indexOf('</sheetData>') >= 0 ? sh.replace('</sheetData>', ek + '</sheetData>') : sh.replace(/<sheetData\b[^>]*\/>/, '<sheetData>' + ek + '</sheetData>');
    var bitis = bas + B.length - 1;
    sh = sh.replace(/<dimension ref="([A-Z]+\d+:[A-Z]+)(\d+)"/, function (m, h) { return '<dimension ref="' + h + bitis + '"'; });
    var bir = B.map(function (b, i) { return '<mergeCell ref="A' + (bas + i) + ':' + sonSut + (bas + i) + '"/>'; }).join('');
    if (sh.indexOf('<mergeCells') >= 0) { sh = sh.replace('</mergeCells>', bir + '</mergeCells>'); sh = sh.replace(/<mergeCells count="\d+"/, '<mergeCells count="' + (sh.match(/<mergeCell\b/g) || []).length + '"'); }
    else sh = sh.replace('</sheetData>', '</sheetData><mergeCells count="' + B.length + '">' + bir + '</mergeCells>');
    // yalnız bu sayfa kalır; ona ait tanımlı adlar (yazdırma alanı imzaya kadar uzatılır)
    wbXml = wbXml.replace(/<sheets>[\s\S]*?<\/sheets>/, '<sheets>' + tags[idx] + '</sheets>');
    wbXml = wbXml.replace(/<definedNames>[\s\S]*?<\/definedNames>/, function (blk) {
      var k = (blk.match(/<definedName\b[^>]*>[\s\S]*?<\/definedName>/g) || []).filter(function (t) { return (t.match(/localSheetId="(\d+)"/) || [])[1] === String(idx); }).map(function (t) {
        t = t.replace(/localSheetId="\d+"/, 'localSheetId="0"');
        return /Print_Area/i.test(t) ? t.replace(/(\$[A-Z]+\$)(\d+)(\s*<\/definedName>)/, function (m, c) { return c + bitis + '</definedName>'; }) : t;
      });
      return k.length ? '<definedNames>' + k.join('') + '</definedNames>' : '';
    });
    /* İnceleme turu: yıllık plan 5 sayfa yazdırılıyor, başlık satırları 2. sayfadan sonra yoktu → yazdırma başlığı (ilk ay satırından öncekiler) */
    if (!/Print_Titles/.test(wbXml)) {
      var ilkAy = 0, rre = /<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g, rm;
      while (!ilkAy && (rm = rre.exec(sh))) {
        var yz = []; rm[2].replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (m, at, ic) { ic = ic || ''; var v = (ic.match(/<v>([^<]*)<\/v>/) || [])[1]; if (/t="s"/.test(at) && v != null) yz.push(S[+v] || ''); else yz.push(coz((ic.match(/<t[^>]*>([^<]*)<\/t>/) || [])[1] || '')); return m; });
        if (yz.some(function (t) { return /^\s*(EYLÜL|SEPTEMBER|EYLUL)\b/i.test(String(t)); })) ilkAy = +rm[1];
      }
      if (ilkAy >= 3 && ilkAy <= 10) {
        var pt = '<definedName name="_xlnm.Print_Titles" localSheetId="0">\'' + esc(ad.replace(/'/g, "''")) + '\'!$1:$' + (ilkAy - 1) + '</definedName>';
        wbXml = /<definedNames>/.test(wbXml) ? wbXml.replace('</definedNames>', pt + '</definedNames>') : wbXml.replace('</sheets>', '</sheets><definedNames>' + pt + '</definedNames>');
      }
    }
    wbXml = /activeTab="/.test(wbXml) ? wbXml.replace(/activeTab="\d+"/, 'activeTab="0"') : wbXml.replace('<workbookView ', '<workbookView activeTab="0" ');
    wbXml = wbXml.replace(/\sfirstSheet="\d+"/, '');
    if (ss) z.file('xl/sharedStrings.xml', ss);
    z.file('xl/styles.xml', st); z.file(yol, sh); z.file('xl/workbook.xml', wbXml);
    if (z.file('xl/calcChain.xml')) { z.remove('xl/calcChain.xml'); var ct = await z.file('[Content_Types].xml').async('string'); z.file('[Content_Types].xml', ct.replace(/<Override[^>]*calcChain[^>]*\/>/, '')); var wr = rels.replace(/<Relationship\b[^>]*calcChain[^>]*\/>/, ''); z.file('xl/_rels/workbook.xml.rels', wr); }
    return { bytes: await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }), sayfa: ad, satir: son };
  }
  var api = { uret: uret, basligiDuzelt: basligiDuzelt, icerikSonu: icerikSonu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { yillikExcel: api });
})(typeof window !== 'undefined' ? window : globalThis);
