/* FAZ 21: düğmelerde anında tepki (bütün ekranlar için tek yerde).
   - Basıldığı anda .basili sınıfı (CSS :active iOS'ta dokunmada geç gelir), bırakınca kalkar.
   - Çift tıklama koruması: aynı düğmeye 450 ms içinde ikinci gerçek tıklama ve meşgul (aria-busy) düğmeye tıklama yutulur.
     Programla yapılan tıklamalar (PDF İndir → Word düğmesi) ve form alanları (dosya seçici, onay kutusu) etkilenmez.
   - Yükleniyor: tıklanan düğme kısa süre içinde disabled olursa .yukleniyor (dönen simge) eklenir, açılınca kalkar.
   İkon/yazıya tıklama: css/app.css FAZ 21 bloğu düğme içindeki öğelere pointer-events:none verir (tıklama düğmeye düşer). */
(function () {
  'use strict';
  var DUGME = 'button, .btn, [role="button"], [data-action]';
  var FORM = /^(INPUT|SELECT|TEXTAREA|OPTION)$/;
  function dugme(e) { var t = e.target; if (!t || !t.closest || FORM.test(t.tagName)) return null; return t.closest(DUGME); }
  document.addEventListener('touchstart', function () {}, { passive: true }); // iOS Safari'de :active
  document.addEventListener('pointerdown', function (e) {
    var b = dugme(e); if (!b || b.disabled) return;
    b.classList.add('basili');
    var kaldir = function () { setTimeout(function () { b.classList.remove('basili'); }, 90); document.removeEventListener('pointerup', kaldir, true); document.removeEventListener('pointercancel', kaldir, true); };
    document.addEventListener('pointerup', kaldir, true); document.addEventListener('pointercancel', kaldir, true);
  }, { capture: true, passive: true });
  var son = null, sonT = 0;
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return;
    var b = dugme(e); if (!b) return;
    var simdi = Date.now();
    if (b.getAttribute('aria-busy') === 'true' || (b === son && simdi - sonT < 450)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    son = b; sonT = simdi;
  }, true);
  // tıklanan düğme 1,5 sn içinde kapatılırsa (iş başladı) yükleniyor göstergesi
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      var b = m.target; if (b.tagName !== 'BUTTON') return;
      if (b.disabled) { if (b === son && Date.now() - sonT < 1500) { b.classList.add('yukleniyor'); b.setAttribute('aria-busy', 'true'); } }
      else if (b.classList.contains('yukleniyor')) { b.classList.remove('yukleniyor'); b.removeAttribute('aria-busy'); }
    });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['disabled'], subtree: true });
  window.FEN = window.FEN || {};
  window.FEN.dokun = { _son: function () { return son; } };
})();
