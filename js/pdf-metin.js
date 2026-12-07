/* PDF metin katmanını okur ve iki sütunlu MEB program sayfasını program.js'in beklediği satır biçimine çevirir
   (etiket sütunu 6. karakterden, değer sütunu 40. karakterden). Metin katmanı yoksa {bos:true} döner (OCR gerekir). */
(function (root) {
  var lib = null;
  // vendor/ klasörü bu dosyanın (js/) bir üstünde: sayfa hangi klasörde olursa olsun doğru yol
  var BURASI = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  async function yukle() {
    if (lib) return lib;
    var taban = new URL(BURASI ? '../vendor/pdfjs/' : 'vendor/pdfjs/', BURASI || document.baseURI).href;
    lib = await import(taban + 'pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = taban + 'pdf.worker.min.mjs'; return lib;
  }
  function satirla(items) { // y'ye göre satırlara böl
    var L = [];
    items.filter(function (i) { return i.str && i.str.trim(); }).forEach(function (i) {
      var y = i.transform[5], x = i.transform[4], h = L.filter(function (l) { return Math.abs(l.y - y) < 3; })[0];
      if (!h) { h = { y: y, it: [] }; L.push(h); } h.it.push({ x: x, w: i.width, s: i.str });
    });
    L.sort(function (a, b) { return b.y - a.y; });
    L.forEach(function (l) { l.it.sort(function (a, b) { return a.x - b.x; }); });
    return L;
  }
  function birles(it) { var t = '', son = null; it.forEach(function (i) { if (son !== null && i.x - son > 1.2 && !/\s$/.test(t)) t += ' '; t += i.s; son = i.x + i.w; }); return t.replace(/\s+/g, ' ').trim(); }
  function bolmeNoktasi(sayfalar) { // değer sütununun x başlangıcı: bir satırda ilk öğeden sonra 20pt'den büyük boşlukla başlayan öğelerin en sık x'i
    var say = {};
    sayfalar.forEach(function (L) { L.forEach(function (l) { for (var k = 1; k < l.it.length; k++) { if (l.it[k].x - (l.it[k - 1].x + l.it[k - 1].w) > 20 && l.it[0].x < 160) { var b = Math.round(l.it[k].x / 4) * 4; say[b] = (say[b] || 0) + 1; break; } } }); });
    var en = 0, x = 0; Object.keys(say).forEach(function (k) { if (say[k] > en) { en = say[k]; x = +k; } });
    return en >= 3 ? x : 0;
  }
  async function oku(buf) {
    var pdfjs = await yukle(), doc = await pdfjs.getDocument({ data: buf.slice(0) }).promise, sayfalar = [], toplam = 0;
    for (var p = 1; p <= doc.numPages; p++) { var tc = await (await doc.getPage(p)).getTextContent(); var L = satirla(tc.items); toplam += L.length; sayfalar.push(L); }
    if (toplam < 5) return { bos: true, metin: '', sayfa: doc.numPages };
    var bn = bolmeNoktasi(sayfalar), out = [];
    sayfalar.forEach(function (L) {
      L.forEach(function (l) {
        if (!bn) { out.push(birles(l.it)); return; }
        var sol = l.it.filter(function (i) { return i.x < bn - 6; }), sag = l.it.filter(function (i) { return i.x >= bn - 6; });
        var a = birles(sol), b = birles(sag);
        out.push(('      ' + a).padEnd(40, ' ') + (a ? '' : '') + b);
        if (a.length > 33 && b) out[out.length - 1] = ('      ' + a.slice(0, 33)).padEnd(40, ' ') + b; // taşan etiket: yalnız ilk 33 karakter
      });
      out.push('');
    });
    return { bos: false, metin: out.join('\n'), sayfa: doc.numPages, bolundu: !!bn };
  }
  var api = { oku: oku, yukle: yukle }; root.FEN = Object.assign(root.FEN || {}, { pdfMetin: api });
})(typeof window !== 'undefined' ? window : globalThis);
