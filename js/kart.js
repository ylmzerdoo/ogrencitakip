/* FAZ 14: açıklamasız, ikonlu kartlar ve geniş tablolar için yatay kaydırma (tüm paneller: yönetici, öğretmen, öğrenci).
   Ekranlar kartları kendi HTML'iyle çizer; bu dosya #app'teki değişikliği izler (MutationObserver) ve her yeni karta:
     - başlığına uygun sade SVG ikon ekler (başlıktaki emoji atılır),
     - açıklama <small>'ını kaldırır; yalnız kısa durum etiketi (<small class="etiket">: "3 şube", "12 içerik · %40") kalır.
   .tile.sb (şube kutusu), .tile.ekle (form kutusu), .tile.sayi (puan kutusu) ikon almaz.
   Kendi kaydırıcısı olmayan tablolar <div class="tablo-kay"> içine alınır (küçük ekranda tablo kendi içinde kayar, sayfa kaymaz). */
(function () {
  'use strict';
  function s(d) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I = {
    belge: s('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>'),
    takvim: s('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
    gun: s('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><rect x="7" y="13" width="4" height="4" rx="1"/>'),
    olcek: s('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/>'),
    canta: s('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'),
    klasor: s('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    kisi: s('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    grup: s('<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"/>'),
    pusula: s('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
    bayrak: s('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
    yildiz: s('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    yapboz: s('<path d="M10 3h4v3a2 2 0 1 0 4 0V3h0v7h-3a2 2 0 1 0 0 4h3v7h-7v-3a2 2 0 1 0-4 0v3H3v-7h3a2 2 0 1 0 0-4H3V3z"/>'),
    kitapArti: s('<path d="M4 4h10a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3z"/><path d="M4 18a3 3 0 0 1 3-3h10M10 7v5M7.5 9.5h5"/>'),
    saat: s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    sinif: s('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10M12 16v4M7 9h6"/>'),
    kitap: s('<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/>'),
    hedef: s('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'),
    quiz: s('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>'),
    grafik: s('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    artiEksi: s('<path d="M7 4v6M4 7h6M14 17h6"/><path d="M19 5L5 19"/>'),
    yukle: s('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>'),
    terazi: s('<path d="M12 3v18M7 21h10M5 7h14"/><path d="M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>'),
    okul: s('<path d="M3 10l9-6 9 6"/><path d="M5 10v10h14V10M10 20v-5h4v5"/>'),
    katman: s('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
    tablo: s('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>'),
    oturma: s('<rect x="3" y="4" width="7" height="6" rx="1"/><rect x="14" y="4" width="7" height="6" rx="1"/><rect x="3" y="14" width="7" height="6" rx="1"/><rect x="14" y="14" width="7" height="6" rx="1"/>'),
    secim: s('<path d="M4 12l5 5L20 6"/><rect x="2" y="2" width="20" height="20" rx="3"/>'),
    yazi: s('<path d="M4 7V5h16v2M12 5v14M9 19h6"/>'),
    dunya: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    dil: s('<path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c0 4-3 7-7 9"/><path d="M13 21l4-9 4 9M14.5 18h5"/>'),
    hesap: s('<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18h.01M12 18h.01"/>'),
    erlen: s('<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>'),
    hilal: s('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    sunum: s('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10 8l4 2-4 2z"/>'),
    rapor: s('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 17v-3M12 17v-5M15 17v-2"/>'),
    arti: s('<path d="M12 5v14M5 12h14"/>'),
    kalp: s('<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>')
  };
  // başlık (küçük harf) → ikon; özelden genele, ilk eşleşen kazanır
  var KURAL = [
    [/ders kesim/, 'rapor'], [/yazılı teslim/, 'tablo'], [/yaz tatili/, 'gun'], [/yıl sonu evrak/, 'canta'], [/belirli gün/, 'bayrak'], [/değerler/, 'kalp'], [/okullar|öğretmenler/, 'okul'], [/branşlar/, 'katman'], [/yıllık plan/, 'takvim'], [/günlük plan/, 'gun'],
    [/ders içi katılım|proje ölçe/, 'olcek'], [/idari/, 'canta'], [/öğretmen dosyası/, 'klasor'], [/bilgilerim/, 'kisi'],
    [/rehberlik/, 'pusula'], [/zümre/, 'grup'], [/kulüp/, 'yildiz'], [/^bep\b|\bbep\b/, 'yapboz'], [/^dyk\b|destekleme/, 'kitapArti'],
    [/nöbet/, 'saat'], [/şök|öğretmenler kurulu/, 'grup'], [/oturma/, 'oturma'], [/seçim|tutanak/, 'secim'],
    [/simülasyon|deney/, 'erlen'], [/canlandırma/, 'bayrak'], [/ders içerik|içerikler/, 'sunum'], [/kazanım/, 'hedef'], [/quiz/, 'quiz'], [/etkinlik|ölçek/, 'grafik'], [/artı|eksi/, 'artiEksi'],
    [/eba|dosya yükle|yükle/, 'yukle'], [/mevzuat/, 'terazi'], [/çerçeve/, 'tablo'], [/program/, 'kitap'], [/ünite|bölüm/, 'katman'],
    [/ilerleme/, 'grafik'], [/rapor/, 'rapor'], [/plan/, 'takvim'], [/sınıf|şube/, 'sinif'],
    [/türkçe/, 'yazi'], [/sosyal|inkılap/, 'dunya'], [/din kültürü|^din\b/, 'hilal'], [/ingilizce|yabancı dil|almanca/, 'dil'],
    [/matematik/, 'hesap'], [/fen/, 'erlen'], [/dönem|yıl sonu|başı/, 'takvim'], [/ekle/, 'arti']
  ];
  var EMOJI = /^[\s←-⇿⌀-➿⬀-⯿️‍]*(?:[\ud83c-\ud83e][\udc00-\udfff][️‍\s]*)*/;
  function baslikMetni(t) { var x = ''; t.childNodes.forEach(function (n) { if (n.nodeType === 3 || (n.nodeType === 1 && n.tagName !== 'SMALL' && !n.classList.contains('t-ik'))) x += n.textContent; }); return x.replace(/\s+/g, ' ').trim(); }
  function ikonBul(baslik) {
    var b = baslik.toLocaleLowerCase('tr');
    for (var i = 0; i < KURAL.length; i++) if (KURAL[i][0].test(b)) return I[KURAL[i][1]];
    return I.belge;
  }
  var DURUM = /^(\d|%|boş|bos|kayıt yok|yok|hazır|yüklenmedi|yüklendi|var\b)|\b(dosya|içerik|şube|öğrenci|belge|ölçek|ünite|bölüm|hafta)\b/i;
  function kart(t) {
    if (t.getAttribute('data-kart')) return; t.setAttribute('data-kart', '1'); // FAZ 18: data-k evrak formunun alan adı, çakışıyordu
    // açıklamalar: yalnız durum etiketi kalır
    // FAZ 17: sayı/durum rozetleri de atılır ("8 dosya", "Boş", "0 içerik", "3 şube", "%40"); yalnız ad gibi ayırt edici etiket kalır
    Array.prototype.slice.call(t.querySelectorAll('small')).forEach(function (sm) { if (!sm.classList.contains('etiket') || (DURUM.test(sm.textContent.trim()) && !sm.classList.contains('kalici'))) sm.remove(); /* kalici: istenen durum (pasif kartta "Henüz içerik yok") */ });
    if (t.classList.contains('sb') || t.classList.contains('ekle') || t.classList.contains('sayi')) return;
    // baştaki emoji (öğrenci ders kartları 📘 vb.) atılır, ikon eklenir
    var ilk = t.firstChild; if (ilk && ilk.nodeType === 3) { var y = ilk.textContent.replace(EMOJI, ''); if (y !== ilk.textContent) ilk.textContent = y; }
    var ik = document.createElement('span'); ik.className = 't-ik'; ik.innerHTML = ikonBul(baslikMetni(t));
    t.insertBefore(ik, t.firstChild);
    // başlık metnini tek kutuya al (flex düzende metin + etiket alt alta)
    var bas = document.createElement('span'); bas.className = 't-bas';
    Array.prototype.slice.call(t.childNodes).forEach(function (n) { if (n === ik || (n.nodeType === 1 && (n.tagName === 'SMALL' || n.classList.contains('cubuk') || n.tagName === 'BUTTON' || n.tagName === 'INPUT'))) return; bas.appendChild(n); });
    if (bas.textContent.trim()) t.insertBefore(bas, ik.nextSibling);
  }
  function tablo(tb) {
    if (tb.getAttribute('data-kart') || tb.closest('.scroll, .tablo-kay, .sheet')) return; tb.setAttribute('data-kart', '1');
    var p = tb.parentNode; if (!p) return;
    var w = document.createElement('div'); w.className = 'tablo-kay'; p.insertBefore(w, tb); w.appendChild(tb);
  }
  // FAZ 17: sayfa/bölüm başlığının hemen altındaki uzun açıklama paragrafı kaldırılır (kimliği olan, içinde
  // form/bağlantı/düğme bulunan ya da durum bildiren kısa paragraflar kalır)
  var DURUM_P = /yükleniyor|okunuyor|hazırlanıyor|açılıyor|bağlanıyor/i;
  function aciklamaSil(kok) {
    (kok || document).querySelectorAll('h1 + p.mut, h2 + p.mut, h1 + .btns + p.mut').forEach(function (p) {
      if (p.id || p.querySelector('[id], input, select, button, a') || DURUM_P.test(p.textContent) || p.textContent.trim().length < 45) return;
      p.remove();
    });
  }
  function tara(kok) {
    aciklamaSil(kok);
    (kok || document).querySelectorAll('.tile:not([data-kart])').forEach(kart);
    (kok || document).querySelectorAll('main table:not([data-kart])').forEach(tablo);
  }
  var bekle = 0;
  function basla() {
    var app = document.getElementById('app') || document.body; tara(app);
    new MutationObserver(function () { if (bekle) return; bekle = 1; (window.requestAnimationFrame || setTimeout)(function () { bekle = 0; tara(app); }); }).observe(app, { childList: true, subtree: true });
  }
  window.FEN = window.FEN || {};
  window.FEN.kart = { tara: tara, ikonBul: ikonBul, ikonlar: I };
  // FAZ 17: giriş ekranı sekmeleri (sol öğrenci, sağ öğretmen), ikonlu
  var GIK = {
    ogrenci: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M22 10v6"/></svg>',
    ogretmen: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="12" rx="2"/><path d="M7 21l5-6 5 6"/><path d="M7 8h6M7 11h4"/></svg>'
  };
  window.FEN.girisSekme = function (aktif) {
    return '<div class="giris-sec"><a href="#/ogrenci"' + (aktif === 'ogrenci' ? ' class="on"' : '') + '>' + GIK.ogrenci + '<span>Öğrenci girişi</span></a>' +
      '<a href="#/ana"' + (aktif === 'ogretmen' ? ' class="on"' : '') + '>' + GIK.ogretmen + '<span>Öğretmen girişi</span></a></div>';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
