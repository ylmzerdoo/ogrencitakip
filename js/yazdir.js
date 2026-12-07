/* Yazdır / PDF.
   - Sayfa yönü: geniş tablolar (.yazdir, .sheet) A4 YATAY, ".dikey" işaretli alanlar (öğrenci karneleri) A4 DİKEY.
     @page kuralı yazdırmadan hemen önce <style id="sayfaYonu"> ile yazılır; hiçbir yerde transform: rotate ile sayfa döndürülmez.
   - Yatayda alan tek sayfaya sığdırılır (sıkı biçim body.baski + zoom). Dikeyde yalnız genişliğe sığdırılır, uzun karne birden çok sayfaya geçer.
   - Dosya adı: Chrome "PDF olarak kaydet" kutusuna document.title'ı koyar. Yazdırılan alandaki [data-dosya] (yoksa sayfa başlığı)
     document.title'a yazılır, yazdırma bitince eski başlık geri gelir.
   FEN.yazdir() düğmelerden çağrılır; Ctrl+P'de beforeprint aynı hazırlığı yapar. FEN.dosyaAdi(...) indirme adlarında da kullanılır. */
(function () {
  var YATAY = { w: 1040, h: 690, css: '@page{size:A4 landscape;margin:10mm}' },   // 277x190 mm ≈ 1047x718 px (pay bırakıldı)
      DIKEY = { w: 710, h: 1030, css: '@page{size:A4 portrait;margin:10mm}' };    // 190x277 mm ≈ 718x1047 px
  var hedefler = [], eskiBaslik = null, hazir = false;
  function gorunur(el) { return el.offsetParent !== null || el.getClientRects().length > 0; }
  var TR = { 'ç': 'c', 'Ç': 'C', 'ğ': 'g', 'Ğ': 'G', 'ı': 'i', 'İ': 'I', 'ö': 'o', 'Ö': 'O', 'ş': 's', 'Ş': 'S', 'ü': 'u', 'Ü': 'U', 'â': 'a', 'Â': 'A', 'î': 'i', 'û': 'u' };
  // "5/A", "İrem Dinç", "Fen Bilimleri", "Karnesi" → 5A_Irem_Dinc_Fen_Bilimleri_Karnesi
  function dosyaAdi() {
    var parca = Array.prototype.slice.call(arguments).filter(function (x) { return x != null && String(x).trim() !== ''; });
    return parca.map(function (p) {
      return String(p).replace(/<[^>]*>/g, ' ').replace(/&#?[A-Za-z0-9]+;/g, ' ').replace(/[çÇğĞıİöÖşŞüÜâÂîû]/g, function (c) { return TR[c]; })
        .replace(/(\d)\s*[\/.\-]\s*([A-Za-z])(?![A-Za-z])/g, '$1$2')       // 5/A, 5-A, 5. A → 5A
        .replace(/[^A-Za-z0-9\-]+/g, '_').replace(/_+/g, '_').replace(/^[_\-]+|[_\-]+$/g, '');
    }).filter(Boolean).join('_').replace(/_+/g, '_').slice(0, 150);
  }
  // uzantılı ad, okunur: dosyaAdiUzanti('5/A İrem Karnesi.docx') → "5-A İrem Karnesi.docx" (Türkçe harf ve boşluk kalır)
  function dosyaAdiUzanti(ad) { var m = String(ad || '').match(/^(.*?)(\.[A-Za-z0-9]{2,5})?$/); return (okunurAd(String(m[1]).replace(/_+/g, ' ')) || 'dosya') + (m[2] || ''); }
  // FAZ 11: okunur ad (Türkçe harf ve boşluk kalır): okunurAd('5/A', 'Etkinlik 1 - Güneş Modeli', 'Analitik Rubrik')
  //   → "5-A - Etkinlik 1 - Güneş Modeli - Analitik Rubrik". Windows'ta yasak \ / : * ? " < > | atılır, "5/A" → "5-A";
  //   bir parça öncekinin tamamıyla başlıyorsa (ölçek adı etkinlik adını içeriyorsa) önceki tekrar yazılmaz.
  function okunurAd() {
    var p = Array.prototype.slice.call(arguments).map(function (x) {
      return String(x == null ? '' : x).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#?[A-Za-z0-9]+;/g, ' ')
        .replace(/(\d)\s*\/\s*([A-Za-zÇĞİÖŞÜçğıöşü])/g, '$1-$2').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[.\- ]+|[. ]+$/g, '');
    }).filter(Boolean), out = [];
    p.forEach(function (x) { var o = out[out.length - 1]; if (o && x.toLocaleLowerCase('tr').indexOf(o.toLocaleLowerCase('tr')) === 0) out[out.length - 1] = x; else out.push(x); });
    return out.join(' - ').slice(0, 150).trim();
  }
  function stil(css) {
    var s = document.getElementById('sayfaYonu');
    if (!s) { s = document.createElement('style'); s.id = 'sayfaYonu'; document.head.appendChild(s); }
    s.textContent = css;
  }
  function hazirla(ad, yon) {
    if (hazir) return; hazir = true;
    document.body.classList.add('baski');
    hedefler = Array.prototype.filter.call(document.querySelectorAll('.yazdir, .sheet'), gorunur);
    var ilk = hedefler[0], dikey = yon ? yon === 'dikey' : !!(ilk && ilk.closest('.dikey'));
    var S = dikey ? DIKEY : YATAY; stil(S.css);
    var dd = ilk && (ilk.hasAttribute('data-dosya') ? ilk : ilk.querySelector('[data-dosya]'));
    var etiket = ad || (dd && dd.getAttribute('data-dosya'));
    if (!etiket) { var h = document.querySelector('main h1, #app h1'); etiket = dosyaAdi(h ? h.textContent : '', 'Fenomenal'); }
    eskiBaslik = document.title; document.title = etiket;
    hedefler.forEach(function (el) {
      el.style.zoom = ''; el.style.width = S.w + 'px';
      var h = el.scrollHeight, w = el.scrollWidth, z = Math.min(1, S.w / w, dikey ? 1 : S.h / h);
      for (var k = 0; k < 3 && z < 1; k++) { // küçülünce yerleşim biraz değişebilir: yeniden ölç
        el.style.zoom = String(Math.floor(z * 1000) / 1000);
        if (dikey) break;
        var h2 = el.scrollHeight; if (h2 * z <= S.h) break; z = Math.min(z, S.h / h2) * 0.99;
      }
    });
  }
  function bitir() {
    if (!hazir) return; hazir = false;
    document.body.classList.remove('baski');
    hedefler.forEach(function (el) { el.style.zoom = ''; el.style.width = ''; }); hedefler = [];
    if (eskiBaslik != null) { document.title = eskiBaslik; eskiBaslik = null; }
    stil(YATAY.css);
  }
  window.addEventListener('beforeprint', function () { hazirla(); });
  window.addEventListener('afterprint', bitir);
  window.FEN = window.FEN || {};
  window.FEN.dosyaAdi = dosyaAdi;
  window.FEN.dosyaAdiUzanti = dosyaAdiUzanti;
  window.FEN.okunurAd = okunurAd;
  // ad: dosya adı (verilmezse alandaki data-dosya), yon: 'dikey' | 'yatay' (verilmezse alandan)
  window.FEN.yazdir = function (ad, yon) {
    hazirla(ad, yon);
    try { window.print(); } finally { setTimeout(bitir, 0); } // print() iletişim kutusu kapanana dek bekler; afterprint gelmeyen tarayıcılar için de geri al
  };
})();
