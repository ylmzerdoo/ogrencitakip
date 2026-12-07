/* Hesap çekirdeği: Excel'deki "...Veri" sayfalarının birebir karşılığı. */
(function (root) {
  // Excel'de her sayfada aynı karışık eşik sırası kullanılıyor (H,I,J,K,L,N,...).
  var ESIK = [0, 1, 2, 13, 4, 17, 6, 7, 8, 9, 10, 19, 12, 3, 14, 15, 16, 5, 18, 11];

  // 0-100 notu 20 ölçüte (her biri 0-5) dağıtır; toplam = not.
  function dagit20(not) {
    var d = Math.round(Number(not));
    if (!isFinite(d) || d <= 0) return null;
    if (d > 100) d = 100;
    var taban = d > 80 ? 4 : d > 60 ? 3 : d > 40 ? 2 : d > 20 ? 1 : 0;
    var kalan = d === 100 ? 20 : d > 80 ? d - 80 : d > 60 ? d - 60 : d > 40 ? d - 40 : d > 20 ? d - 20 : d;
    return ESIK.map(function (k) { return kalan - k > 0 ? taban + 1 : taban; });
  }

  // Dinleme/konuşma: 10 ölçüt, her adımda kalanı kalan ölçüt sayısına böler (ROUND).
  function dagit10(not) {
    var d = Math.round(Number(not));
    if (!isFinite(d) || d <= 0) return null;
    var out = [], kalan = d;
    for (var i = 0; i < 10; i++) {
      var v = xlRound(kalan / (10 - i));
      out.push(v); kalan -= v;
    }
    return out;
  }
  // Excel ROUND: .5 yukarı yuvarlanır (JS Math.round da pozitifte aynı).
  function xlRound(x) { return Math.round(x); }

  // Hücre metnini nota çevirir: "85", "85,5", "85.5" -> sayı; diğerleri (G, M, boş) -> null
  function notaCevir(t) {
    if (t === null || t === undefined) return null;
    var s = String(t).replace(/ /g, ' ').trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    var n = parseFloat(s);
    return n >= 0 && n <= 100 ? n : null;
  }

  var api = { ESIK: ESIK, dagit20: dagit20, dagit10: dagit10, notaCevir: notaCevir };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, api);
})(typeof window !== 'undefined' ? window : globalThis);
