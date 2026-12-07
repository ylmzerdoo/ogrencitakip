/* Yıllık plan Word tablosunu hafta kayıtlarına çevirir (günlük plan için veri kaynağı). */
(function (root) {
  var D = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./docx-doldur.js') : root.FEN.docx;
  function hucreler(tr) { return (tr.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(function (tc) { return D.paragraflar(tc).map(function (p) { return D.metin(p.xml).replace(/\s+/g, ' ').trim(); }).filter(Boolean); }); }
  function tekMetin(h) { return (h || []).join(' ').trim(); }
  function kazanimlar(h) { // hücre metninde kod başlangıçlarından böl (paragraf ayrımı olmasa da): "FB.5.1.1.1. metin" ...
    var t = (h || []).join(' '), out = [], re = /([A-ZÇĞİÖŞÜ]{1,4}\.\d+\.\d+\.\d+\.\d+)\.?\s*/g, idx = [], m;
    while ((m = re.exec(t))) idx.push({ kod: m[1], bas: m.index, son: re.lastIndex });
    idx.forEach(function (x, i) { var metin = t.slice(x.son, i + 1 < idx.length ? idx[i + 1].bas : t.length).replace(/\s+/g, ' ').trim(); if (!out.some(function (o) { return o.kod === x.kod; })) out.push({ kod: x.kod, metin: metin }); });
    return out; }
  function parse(xml) {
    var trs = xml.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || [], hafta = [], ek = {}, mod = '', tatiller = [];
    trs.forEach(function (tr) {
      var h = hucreler(tr), c0 = tekMetin(h[0]);
      if (/^AY$/i.test(c0) && /HAFTA/i.test(tekMetin(h[1]))) { mod = 'plan'; return; }
      if (/^KOD$/i.test(c0) && /HAFTA/i.test(tekMetin(h[1]))) { mod = 'ek'; return; }
      if (h.length === 1 && /TATİL/i.test(c0)) { tatiller.push(c0); return; }
      if (mod === 'plan' && h.length >= 8) {
        var hm = /(\d+)\.\s*Hafta\s*:?\s*(.*)$/i.exec(tekMetin(h[1])); if (!hm) return;
        var k = tekMetin(h[8]), kod = (/Ek açıklama kodu:\s*(\d+-\d{2})/i.exec(k) || [])[1] || null;
        hafta.push({ ay: c0, hafta: +hm[1], tarih: hm[2].trim(), saat: tekMetin(h[2]), unite: h[3], konu: h[4], kazanim: kazanimlar(h[5]), surec: h[6], olcme: tekMetin(h[7]).replace(/SINAV HAFTALARI\(.*?\)/i, '').trim(), sinavHaftasi: /SINAV HAFTALARI/i.test(tekMetin(h[7])), gunler: k.replace(/Ek açıklama kodu:\s*\d+-\d{2}/i, '').trim(), ekKod: kod });
      } else if (mod === 'ek' && h.length >= 7) { ek[c0] = { sdb: h[3], degerler: h[4], okuryazarlik: h[5], farklilastirma: tekMetin(h[6]), notlar: tekMetin(h[7]) }; }
    });
    hafta.forEach(function (w) { if (w.ekKod && ek[w.ekKod]) w.ek = ek[w.ekKod]; });
    return { hafta: hafta, ek: ek, tatiller: tatiller };
  }
  var api = { parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { yillik: api });
})(typeof window !== 'undefined' ? window : globalThis);
