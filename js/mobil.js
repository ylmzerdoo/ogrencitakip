/* FENOMENAL mobil uygulama köprüsü (iOS/Android Capacitor kabuğu).
   Uygulamanın içindeki web görünümü (WKWebView) <a download href="blob:..."> indirmelerini yapamaz.
   Kabukta (window.Capacitor yerel platformdaysa) indirme bağlantıları ve blob açan window.open
   yakalanır: dosya önbellek klasörüne yazılır, iOS/Android paylaşım penceresi açılır
   ("Dosyalar'a Kaydet", Word, Pages, Mail...). Normal tarayıcıda hiçbir şeyi değiştirmez. */
(function (root) {
  var C = root.Capacitor;
  function yerelMi() { try { return !!(C && C.isNativePlatform && C.isNativePlatform()); } catch (e) { return false; } }
  var FEN = root.FEN = root.FEN || {};
  FEN.mobil = { yerel: yerelMi(), platform: (C && C.getPlatform && C.getPlatform()) || 'web' };
  if (!FEN.mobil.yerel) return;
  document.documentElement.classList.add('uygulama', 'uygulama-' + FEN.mobil.platform);

  function eklenti(ad) { return (C.Plugins && C.Plugins[ad]) || null; }
  function base64(buf) {
    var b = new Uint8Array(buf), s = '', P = 0x8000;
    for (var i = 0; i < b.length; i += P) s += String.fromCharCode.apply(null, b.subarray(i, i + P));
    return btoa(s);
  }
  function guvenliAd(ad) { return String(ad || 'belge').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'belge'; }
  var mesgul = false;
  async function paylas(url, ad) {
    if (mesgul) return; mesgul = true;
    try {
      var FS = eklenti('Filesystem'), SH = eklenti('Share');
      if (!FS || !SH) throw new Error('Paylaşım eklentisi yok');
      var r = await fetch(url), buf = await r.arrayBuffer();
      var yaz = await FS.writeFile({ path: guvenliAd(ad), data: base64(buf), directory: 'CACHE', recursive: true });
      await SH.share({ title: ad, files: [yaz.uri] });
    } catch (e) {
      if (!/cancel|iptal|abort/i.test(String(e && e.message))) { console.warn('mobil paylaşım', e); alert('Dosya açılamadı: ' + (e && e.message || e)); }
    } finally { mesgul = false; }
  }
  FEN.mobil.paylas = paylas;

  /* a.download + blob:/data: → paylaşım (a.click() belgeye eklenmeden de çağrılıyor: prototip üzerinden) */
  var eskiClick = HTMLAnchorElement.prototype.click;
  function yakala(a) { var h = a.getAttribute('href') || ''; return a.hasAttribute('download') && /^(blob:|data:)/.test(h) ? h : ''; }
  HTMLAnchorElement.prototype.click = function () {
    var h = yakala(this); if (h) { paylas(h, this.getAttribute('download') || 'belge'); return; }
    return eskiClick.apply(this, arguments);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a'); if (!a) return;
    var h = yakala(a); if (h) { e.preventDefault(); paylas(h, a.getAttribute('download') || 'belge'); }
  }, true);

  /* window.open: önce boş pencere açılıp sonra blob adresi veriliyor (Öğretmen Dosyası) → paylaşım */
  var eskiOpen = root.open;
  root.open = function (u) {
    if (u && !/^(about:blank)?$/.test(String(u))) {
      if (/^(blob:|data:)/.test(u)) { paylas(u, 'belge'); return null; }
      return eskiOpen.apply(root, arguments);
    }
    var sahte = { closed: false, close: function () { this.closed = true; }, focus: function () {}, document: { write: function () {}, close: function () {}, title: '' } };
    sahte.location = {}; Object.defineProperty(sahte.location, 'href', { set: function (v) { if (/^(blob:|data:)/.test(v)) paylas(v, 'belge'); else eskiOpen.call(root, v, '_blank'); }, get: function () { return 'about:blank'; } });
    return sahte;
  };
})(typeof window !== 'undefined' ? window : globalThis);
