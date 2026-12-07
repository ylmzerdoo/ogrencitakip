/* Ünite düzeyindeki madde listesinden (zenginleştirme, destekleme, öğrenme kanıtları) haftanın konusuna ait olanları seçer. */
(function (root) {
  var STOP = /^(ve|ile|bir|bu|da|de|için|gibi|göre|olan|ünite|konu|ünitesi)$/i;
  function kok(w) { return w.toLocaleLowerCase('tr').replace(/[’'`´].*$/, ''); }
  function terimler(konu) { // "Gökyüzündeki Komşumuz: Ay" -> ["ay"] ; ":" yoksa tüm anlamlı kelimeler
    var s = String(konu || ''); var parca = s.indexOf(':') >= 0 ? s.split(':').pop() : s;
    return parca.split(/[^A-Za-zÇĞİÖŞÜçğıöşüÂâ’']+/).filter(function (w) { return w && !STOP.test(w); }).map(kok).filter(function (w, i, a) { return a.indexOf(w) === i; }); }
  function kelimeler(t) { return String(t).toLocaleLowerCase('tr').split(/[^a-zçğıöşüâ]+/).filter(Boolean); }
  // maddeler: [string]; konu: yıllık plandaki konu (dizi ya da metin)
  function sec(maddeler, konu, opt) {
    opt = opt || {}; var k = Array.isArray(konu) ? konu.join(' : ') : konu, ter = terimler(k);
    // "Dünya’mız" gibi ek almış terimler: kelime başı eşleşmesi (≥4 harf), kısa terimler (Ay) tam kelime
    function eslesir(madde) { var kw = kelimeler(madde); return ter.some(function (t) { var tk = kok(t); return kw.some(function (w) { return tk.length < 4 ? w === tk : (w.indexOf(tk.replace(/mız|miz|muz|müz$/, '')) === 0); }); }); }
    var secili = maddeler.filter(eslesir);
    return { secili: secili.length ? secili : (opt.hepsiYoksa === false ? [] : maddeler), eslesen: secili.length > 0, terimler: ter };
  }
  var api = { sec: sec, terimler: terimler };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { secim: api });
})(typeof window !== 'undefined' ? window : globalThis);
