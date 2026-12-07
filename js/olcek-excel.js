/* Excel ölçek şablonu doldurma (eski script.js "Proje ölçeği": projePrefill + projeApplyStudents + projeBakeBytes).
   Şablon (ör. "DERS İÇİ ÖLÇEK 1.DÖNEM TASLAK.xlsx") yerinde değiştirilir, düzeni bozulmaz:
   - Anasayfa: E5 yıl, H6 dönem, E7 okul, E8 müdür, E9 unvan, E10 ders, E11 öğretmen, E12 öğretmen unvanı, E13 sınıf
   - Eokul (ya da derse uygun YDKEokul / DinEokul / GorselEokul ...): başlık satırındaki "Okul No, Adı Soyadı, 1.Sınav ..." sütunlarına
     öğrenciler ve e-okul notları yazılır (önceki veri silinir).
   - workbook calcPr fullCalcOnLoad=1: Excel dosyayı açınca tüm ölçek sayfalarını formüllerle yeniden hesaplar.
   Saf işlevler + JSZip; tarayıcıda ve testte aynı. */
(function (root) {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function norm(s) { return String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]/g, ''); }
  function harf(n) { var s = ''; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function sutun(a) { var m = /^([A-Z]+)/.exec(a), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return n - 1; }
  function satirNo(a) { return +/(\d+)$/.exec(a)[1]; }
  function xmlCoz(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }

  // workbook.xml + rels -> [{ad, yol}]
  function sayfalar(wbXml, rels) {
    var out = [];
    wbXml.replace(/<sheet\b[^>]*>/g, function (tag) {
      var ad = (tag.match(/\bname="([^"]+)"/) || [])[1], id = (tag.match(/r:id="([^"]+)"/) || [])[1]; if (!ad || !id) return;
      var rel = rels.match(new RegExp('<Relationship\\b[^>]*Id="' + id + '"[^>]*>')); if (!rel) return;
      var t = (rel[0].match(/Target="([^"]+)"/) || [])[1]; if (!t) return;
      t = t.replace(/^\//, ''); if (t.indexOf('xl/') !== 0) t = 'xl/' + t.replace(/^\.\.\//, '');
      out.push({ ad: xmlCoz(ad), yol: t });
    });
    return out;
  }
  function paylasilan(xml) { var S = []; String(xml || '').replace(/<si>([\s\S]*?)<\/si>/g, function (m, a) { S.push(xmlCoz(a.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').replace(/<[^>]+>/g, ''))); }); return S; }
  // sayfadaki hücre metinleri {A1: 'yazı'} (yalnız değerli hücreler)
  function hucreler(xml, S) {
    var o = {};
    xml.replace(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (m, a, at, ic) {
      ic = ic || ''; var v = (ic.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      if (/t="s"/.test(at) && v != null) o[a] = S[+v] || '';
      else if (/t="inlineStr"/.test(at)) o[a] = xmlCoz((ic.match(/<t[^>]*>([\s\S]*?)<\/t>/) || ['', ''])[1]);
      else if (v != null) o[a] = xmlCoz(v);
    });
    return o;
  }
  // tek hücreye değer yaz (stil korunur; satır/hücre yoksa sırasına eklenir). deger '' ise hücre değeri silinir.
  function hucreYaz(xml, adr, deger) {
    var r = satirNo(adr), c = sutun(adr), sayi = deger !== '' && deger != null && /^-?\d+(\.\d+)?$/.test(String(deger));
    function yeni(at) {
      var st = (at.match(/\ss="\d+"/) || [''])[0];
      if (deger === '' || deger == null) return '<c r="' + adr + '"' + st + '/>';
      return sayi ? '<c r="' + adr + '"' + st + '><v>' + deger + '</v></c>' : '<c r="' + adr + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + esc(deger) + '</t></is></c>';
    }
    var hre = new RegExp('<c r="' + adr + '"([^>]*?)(?:/>|>[\\s\\S]*?</c>)');
    var rre = new RegExp('<row r="' + r + '"[^>]*?(?:/>|>[\\s\\S]*?</row>)');
    var rm = rre.exec(xml);
    if (rm) {
      var row = rm[0], hm = hre.exec(row), yeniRow;
      if (hm) yeniRow = row.replace(hm[0], yeni(hm[1]));
      else {
        if (/\/>$/.test(row)) row = row.replace(/\/>$/, '></row>');
        var konum = -1; row.replace(/<c r="([A-Z]+)\d+"/g, function (m, h, i) { if (konum < 0 && sutun(h + '1') > c) konum = i; return m; });
        yeniRow = konum >= 0 ? row.slice(0, konum) + yeni('') + row.slice(konum) : row.replace(/<\/row>$/, yeni('') + '</row>');
        yeniRow = yeniRow.replace(/\sspans="[^"]*"/, '');
      }
      return xml.slice(0, rm.index) + yeniRow + xml.slice(rm.index + rm[0].length);
    }
    if (deger === '' || deger == null) return xml;
    var yr = '<row r="' + r + '">' + yeni('') + '</row>', yer = -1;
    xml.replace(/<row r="(\d+)"/g, function (m, n, i) { if (yer < 0 && +n > r) yer = i; return m; });
    if (yer >= 0) return xml.slice(0, yer) + yr + xml.slice(yer);
    if (/<sheetData\/>/.test(xml)) return xml.replace('<sheetData/>', '<sheetData>' + yr + '</sheetData>');
    return xml.replace('</sheetData>', yr + '</sheetData>');
  }

  // e-okul sütun başlığı -> alan kimliği (profiller.js alan id'leri)
  var BASLIK = [
    [/^okulno|^no$/, 'no'], [/adisoyadi|adsoyad|soyad/, 'ad'],
    [/^1sinav/, 's1'], [/^2sinav/, 's2'], [/^1proje/, 'p1'], [/^2proje/, 'p2'],
    [/^1ders/, 'd1'], [/^2ders/, 'd2'], [/^3ders/, 'd3'],
    [/^1dinleme/, 'din1'], [/^2dinleme/, 'din2'], [/^1konusma/, 'kon1'], [/^2konusma/, 'kon2'],
    [/urun/, 'urun'], [/^1degerlendirme/, 'e1'], [/^2degerlendirme/, 'e2']
  ];
  function baslikAlan(t) { var n = norm(t); if (/ort|puan/.test(n) && !/^okul/.test(n)) return null; for (var i = 0; i < BASLIK.length; i++) if (BASLIK[i][0].test(n)) return BASLIK[i][1]; return null; }
  // Eokul sayfasının düzeni: başlık satırı (Okul No geçen), sütun -> alan; iki satırlı başlıkta (dil: "1.Sınav | 1.Dinleme") alt satır da okunur
  function eokulDuzen(h) {
    var bas = null;
    Object.keys(h).forEach(function (a) { if (/^okulno$/.test(norm(h[a])) && (!bas || satirNo(a) < bas.r)) bas = { r: satirNo(a), c: sutun(a) }; });
    if (!bas) return null;
    var cols = {}, son = bas.r;
    Object.keys(h).forEach(function (a) {
      var r = satirNo(a); if (r !== bas.r && r !== bas.r + 1) return;
      var al = baslikAlan(h[a]); if (!al) return;
      if (r === bas.r + 1) son = bas.r + 1;
      var c = sutun(a); if (!cols[c] || r === bas.r + 1) cols[c] = al;
    });
    return { baslik: bas.r, ilk: son + 1, sutunlar: cols };
  }
  var DERS_ON = { ingilizce: 'ydk', almanca: 'ydk', arapca: 'ydk', din: 'din', gorsel: 'gorsel', tekno: 'tekta' };
  function bicim(v) { if (v == null || v === '') return ''; var n = Number(v); return isFinite(n) ? String(Math.round(n * 100) / 100) : String(v); }

  /* opt: { JSZip, bilgi: {yil, donem ('1'|'2'), okul, mudur, mudurUnvan, ders, ogretmen, unvan, sinif}, ogrenciler: [{no, ad, v:{s1,...}}], eokulAd? }
     -> { bytes, sayfa (yazılan Eokul sayfası), yazilan (öğrenci sayısı), sutunlar: [alan], uyari: [] } */
  async function doldur(buf, opt) {
    var JSZip = opt.JSZip || root.JSZip, z = await JSZip.loadAsync(buf), uyari = [];
    var wbXml = await z.file('xl/workbook.xml').async('string'), rels = await z.file('xl/_rels/workbook.xml.rels').async('string');
    var S = z.file('xl/sharedStrings.xml') ? paylasilan(await z.file('xl/sharedStrings.xml').async('string')) : [];
    var SY = sayfalar(wbXml, rels), b = opt.bilgi || {};
    function bul(re) { return SY.filter(function (s) { return re.test(norm(s.ad)); }); }
    var buyuk = function (s) { return String(s || '').trim().toLocaleUpperCase('tr'); };
    // Anasayfa
    var ana = bul(/^anasayfa$/)[0];
    if (ana && z.file(ana.yol)) {
      var ax = await z.file(ana.yol).async('string');
      [['E5', b.yil], ['H6', b.donem === '2' ? '2.DÖNEM' : '1.DÖNEM'], ['E7', b.okul], ['E8', b.mudur], ['E9', b.mudurUnvan || 'OKUL MÜDÜRÜ'], ['E10', b.ders], ['E11', b.ogretmen], ['E12', b.unvan || (b.ders ? b.ders + ' ÖĞRETMENİ' : '')], ['E13', b.sinif]]
        .forEach(function (p) { if (String(p[1] || '').trim()) ax = hucreYaz(ax, p[0], buyuk(p[1])); });
      z.file(ana.yol, ax);
    } else uyari.push('Şablonda "Anasayfa" sayfası yok: okul/öğretmen başlıkları yazılmadı.');
    // Eokul sayfası: verilen ad, yoksa öğrencilerin notlarıyla en çok sütunu eşleşen
    var adaylar = bul(/eokul/), ogr = opt.ogrenciler || [], alanVar = {};
    ogr.forEach(function (o) { Object.keys(o.v || {}).forEach(function (k) { if (o.v[k] != null && o.v[k] !== '') alanVar[k] = 1; }); });
    var sec = null, enIyi = -1;
    for (var i = 0; i < adaylar.length; i++) {
      var s = adaylar[i]; if (!z.file(s.yol)) continue;
      var x = await z.file(s.yol).async('string'), d = eokulDuzen(hucreler(x, S)); if (!d) continue;
      var al = Object.keys(d.sutunlar).map(function (c) { return d.sutunlar[c]; }), puan = al.filter(function (a) { return alanVar[a]; }).length * 10 + al.length;
      if (opt.eokulAd && s.ad === opt.eokulAd) puan += 1000;
      // derse özel e-okul sayfası (şablondaki adlandırma): dil → YDKEokul, din → DinEokul, görsel → GorselEokul, teknoloji → TekTaEokul; diğerleri → Eokul
      var on = DERS_ON[opt.ders] || null, sn = norm(s.ad);
      if (on ? sn.indexOf(on) === 0 : sn === 'eokul') puan += 500;
      if (puan > enIyi) { enIyi = puan; sec = { s: s, x: x, d: d }; }
    }
    if (!sec) throw new Error('Şablonda e-okul sayfası bulunamadı (başlığında "Okul No" olan "Eokul" sayfası olmalı).');
    var x2 = sec.x, d2 = sec.d, cs = Object.keys(sec.d.sutunlar).map(Number);
    // eski veriyi temizle (başlığın altındaki, bu sütunlardaki tüm değerler)
    var h2 = hucreler(x2, S);
    Object.keys(h2).forEach(function (a) { if (satirNo(a) >= d2.ilk && cs.indexOf(sutun(a)) >= 0) x2 = hucreYaz(x2, a, ''); });
    // öğrenci satırları: ölçek sayfalarının formüllerinin okuduğu satırlar (bu şablonda e-okul düzeni gereği 5, 7, 9 ... 83 = 40 öğrenci);
    // formülde bulunamazsa başlığın altından art arda
    var noSut = cs.filter(function (c) { return d2.sutunlar[c] === 'no'; })[0], satirlar = [];
    if (noSut != null) {
      var adRe = sec.s.ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), fre = new RegExp("(?:^|[^A-Za-z0-9_İıĞğÜüŞşÖöÇç])'?" + adRe + "'?!\\$?" + harf(noSut) + '\\$?(\\d+)', 'g'), gor = {};
      for (var j = 0; j < SY.length; j++) {
        if (SY[j].yol === sec.s.yol || !z.file(SY[j].yol)) continue;
        var fx = await z.file(SY[j].yol).async('string');
        fx.replace(/<f\b[^>]*>([\s\S]*?)<\/f>/g, function (m, f) { xmlCoz(f).replace(fre, function (mm, n) { if (+n >= d2.ilk) gor[+n] = 1; return mm; }); return m; });
      }
      satirlar = Object.keys(gor).map(Number).sort(function (a, b) { return a - b; });
    }
    if (satirlar.length < 2) satirlar = ogr.map(function (o, k) { return d2.ilk + k; });
    if (ogr.length > satirlar.length) uyari.push('Şablonda ' + satirlar.length + ' öğrencilik yer var; ' + (ogr.length - satirlar.length) + ' öğrenci yazılamadı.');
    ogr.slice(0, satirlar.length).forEach(function (o, k) {
      cs.forEach(function (c) {
        var al = d2.sutunlar[c], v = al === 'no' ? o.no : al === 'ad' ? o.ad : bicim((o.v || {})[al]);
        if (v !== '' && v != null) x2 = hucreYaz(x2, harf(c) + satirlar[k], al === 'ad' ? String(v).trim() : v);
      });
    });
    z.file(sec.s.yol, x2);
    // Excel açılışta yeniden hesaplasın; eski hesap zinciri atılır (formüller aynı, sıra Excel'ce yeniden kurulur)
    wbXml = /<calcPr\b/.test(wbXml) ? wbXml.replace(/<calcPr\b[^>]*\/?>/, '<calcPr calcId="191029" fullCalcOnLoad="1"/>') : wbXml.replace('</workbook>', '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
    z.file('xl/workbook.xml', wbXml);
    var eks = Object.keys(alanVar).filter(function (a) { return cs.map(function (c) { return d2.sutunlar[c]; }).indexOf(a) < 0; });
    if (eks.length) uyari.push('Şablonun "' + sec.s.ad + '" sayfasında şu notların sütunu yok, yazılmadı: ' + eks.join(', '));
    var bytes = await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    return { bytes: bytes, sayfa: sec.s.ad, yazilan: Math.min(ogr.length, satirlar.length), satirlar: satirlar.slice(0, ogr.length), sutunlar: cs.map(function (c) { return d2.sutunlar[c]; }), uyari: uyari };
  }
  // yüklemede şablonu tanı: Anasayfa + Eokul var mı, hangi Eokul sayfaları
  async function incele(buf, JSZip) {
    JSZip = JSZip || root.JSZip; var z;
    try { z = await JSZip.loadAsync(buf); } catch (e) { throw new Error('Excel dosyası açılamadı (bozuk ya da .xlsx değil).'); }
    if (!z.file('xl/workbook.xml')) throw new Error('Bu bir Excel (.xlsx) dosyası değil.');
    var SY = sayfalar(await z.file('xl/workbook.xml').async('string'), await z.file('xl/_rels/workbook.xml.rels').async('string'));
    return { anasayfa: SY.some(function (s) { return norm(s.ad) === 'anasayfa'; }), eokul: SY.filter(function (s) { return /eokul/.test(norm(s.ad)); }).map(function (s) { return s.ad; }), sayfa: SY.length };
  }
  var api = { doldur: doldur, incele: incele, hucreYaz: hucreYaz, eokulDuzen: eokulDuzen, hucreler: hucreler, sayfalar: sayfalar, baslikAlan: baslikAlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { olcekExcel: api });
})(typeof window !== 'undefined' ? window : globalThis);
