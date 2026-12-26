/* FAZ 15: yazdırma penceresi yok; her çıktı doğrudan "PDF İndir" ve "Word İndir" ile iner (FEN.indir).
   - Ekrandaki belge alanı (.yazdir / .sheet): PDF = alan sayfa düzeninde resme çizilir (SVG foreignObject → tuval → JPEG sayfalar),
     geniş tablolar A4 YATAY (sığarsa tek sayfaya küçültülür, sığmazsa satır aralarından bölünür), .dikey alanlar A4 DİKEY.
     Word = aynı alan tablolarıyla .docx'e çevrilir (başlık satırı her sayfada, dikey başlık yazısı Word'de de dikey).
   - Word (.docx) üreten ekranlar: her "Word indir" düğmesinin yanına "PDF İndir" eklenir; aynı belge üretilir ve
     tarayıcıda Word sayfa düzeniyle (kağıt boyu, kenar boşlukları, tablolar, birleşik hücreler, numaralar, üst/alt bilgi) PDF'e çizilir.
   - Excel (yıllık plan): tablo hücre biçimleriyle HTML'e çevrilir, oradan PDF ve Word.
   - Dosya adı okunur: "5-A - Etkinlik 1 - Güneş Modeli - Analitik Rubrik.pdf" (alanın data-dosya'sı, yoksa sayfa başlığı).
   PDF'teki yazı resimdir (seçilemez); Word dönüşümünde Word'ün satır kırma/sayfa sonu kararları tarayıcıdakinden biraz farklı olabilir. */
(function (root) {
  'use strict';
  var F = root.FEN = root.FEN || {};
  var OLCEK_V = 2;                                 // ~192 dpi (Word şablonu → PDF); ekran alanları 3 (~288 dpi)
  var A4 = { w: 794, h: 1123 }, KENAR = 38;        // px (96 dpi), 10 mm kenar
  var DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  function xe(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function he(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function bekle(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // okunur dosya adı + uzantı
  function adYap(ad, uz) {
    var a = String(ad || '').replace(/\.(pdf|docx?|xlsx?|ods)$/i, '');
    a = F.okunurAd ? F.okunurAd(a) : a.replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    return (a || 'belge') + uz;
  }
  function tikla(bytes, ad, mime) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: mime || 'application/octet-stream' })); a.download = ad;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  // FAZ 19: önce bulut kaydı (Öğretmen Dosyası), sonra indirme: mobilde indirme ekranı açılınca sekme arka plana düşüp yarım kalan
  // yükleme "Buluta kaydedilmedi" veriyordu. Aynı akışta hemen ardından başlatılan kayıt sıraya girer, indirme onu bekler (en çok 60 sn).
  function blobIndir(bytes, ad, mime) {
    return new Promise(function (bitti) {
      setTimeout(async function () {
        try { if (F.belgeler && F.belgeler.bosta) await Promise.race([F.belgeler.bosta(), new Promise(function (r) { setTimeout(r, 60000); })]); } catch (e) {}
        tikla(bytes, ad, mime); bitti();
      }, 0);
    });
  }

  /* ================= PDF dosyası (JPEG sayfalar) ================= */
  function pdfYap(sayfalar) {
    var enc = new TextEncoder(), parts = [], len = 0, offs = [];
    function put(b) { if (typeof b === 'string') b = enc.encode(b); parts.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; put(n + ' 0 obj\n'); put(body); put('\nendobj\n'); }
    var pg = sayfalar.length, kids = []; for (var i = 0; i < pg; i++) kids.push((3 + i * 3) + ' 0 R');
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pg + ' >>');
    sayfalar.forEach(function (s, i) {
      var p = 3 + i * 3, c = p + 1, im = p + 2, W = (s.ptW).toFixed(2), H = (s.ptH).toFixed(2), cont = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + c + ' 0 R >>');
      obj(c, '<< /Length ' + cont.length + ' >>\nstream\n' + cont + '\nendstream');
      offs[im] = len; put(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + s.pxW + ' /Height ' + s.pxH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + s.jpeg.length + ' >>\nstream\n'); put(s.jpeg); put('\nendstream\nendobj\n');
    });
    var total = 3 + pg * 3, xr = len; put('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (var k = 1; k < total; k++) put(('0000000000' + offs[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    var out = new Uint8Array(len), p0 = 0; parts.forEach(function (b) { out.set(b, p0); p0 += b.length; });
    return out;
  }
  function jpeg(canvas) { var b = atob(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

  /* ================= HTML → resim (SVG foreignObject) ================= */
  var cssOnbellek = null;
  function sayfaCss() {
    if (cssOnbellek != null) return cssOnbellek;
    var s = '';
    Array.prototype.forEach.call(document.styleSheets, function (sh) {
      try { Array.prototype.forEach.call(sh.cssRules || [], function (r) { if (!/^@media print/.test(r.cssText) && r.type !== 3 && r.type !== 5) s += r.cssText + '\n'; }); } catch (e) {}
    });
    return (cssOnbellek = s);
  }
  function svgResim(xhtml, w, h, y0, olc, stil) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.ceil(w * olc) + '" height="' + Math.ceil(h * olc) + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<foreignObject x="0" y="0" width="' + w + '" height="' + h + '"><div xmlns="http://www.w3.org/1999/xhtml" style="width:' + w + 'px;height:' + h + 'px;overflow:hidden;background:#fff;margin:0;padding:0">' +
      (stil ? '<style>' + he(stil) + '</style>' : '') + '<div style="margin-top:' + (-y0) + 'px">' + xhtml + '</div></div></foreignObject></svg>';
    return new Promise(function (ok, hata) {
      var img = new Image(); img.onload = function () { ok(img); }; img.onerror = function () { hata(new Error('Sayfa resme çizilemedi.')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  // görünmez kapsayıcı (ölçmek için belgeye eklenir)
  function kapsayici(gen, sinif) {
    var dis = document.createElement('div'); dis.setAttribute('aria-hidden', 'true');
    dis.style.cssText = 'position:fixed;left:-30000px;top:0;pointer-events:none;z-index:-1'; // visibility:hidden değil: Word dönüşümü görünür öğeleri okur
    var ic = document.createElement('div'); ic.className = sinif || ''; ic.style.cssText = 'width:' + gen + 'px;background:#fff;color:#0f172a';
    dis.appendChild(ic); document.body.appendChild(dis); return { dis: dis, ic: ic };
  }
  function ust(el) { return el.getBoundingClientRect().top; }
  // sayfa kesim yerleri: satır ve paragraf altları; .sayfa-kes zorunlu
  /* .tek alanda ilk .sayfa-kes'e kadarki kısım tek sayfaya sığdırılır, sonrası normal akar (bölüm raporu: tablo + rapor metni) */
  /* kesme .sayfa-kes'in ALTINDAN (kopyada 40 px pay): çizilen SVG düzeni DOM ölçümünden ~20 px aşağı kayabiliyor, imza 1. sayfada kalsın */
  function ilkKes(ic) { var z = ic.querySelector('.sayfa-kes'); return z ? z.getBoundingClientRect().bottom - ust(ic) : 0; }
  /* çizilen resimdeki yazısız piksel satırları (ölçek 0,5; 8000 px'lik parçalarla). Döner f(y): y'nin üstündeki 4 px boş mu */
  async function bosSatirlar(xhtml, W, H, stil) {
    var S = 0.5, ink = new Uint8Array(Math.ceil(H * S) + 2), P = 8000;
    for (var y0 = 0; y0 < H; y0 += P) {
      var h = Math.min(P, H - y0), img = await svgResim(xhtml, W, h, y0, S, stil), c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
      var d = x.getImageData(0, 0, c.width, c.height).data, ofs = Math.round(y0 * S);
      for (var r = 0; r < c.height; r++) { for (var q = 0; q < c.width; q += 2) { var i = (r * c.width + q) * 4; if (d[i] < 170 || d[i + 1] < 170 || d[i + 2] < 170) { ink[ofs + r] = 1; break; } } }
    }
    /* 8 px boşluk: paragraf ve tablo satırı arası (aynı paragrafın iki satırı arası ~5 px, kesim yeri sayılmaz) */
    return function (y) { var r = Math.floor(y * S); for (var k = r - 4; k <= r; k++) if (k >= 0 && ink[k]) return false; return true; };
  }
  function kesimler(ic, toplam, sayfaH, bas, bos) {
    var t0 = ust(ic), aday = [], zor = [];
    Array.prototype.forEach.call(ic.querySelectorAll('tr, p, li, h1, h2, h3, h4, .bas, .dp, .imza, img'), function (e) { var r = e.getBoundingClientRect(); if (r.height) aday.push(r.bottom - t0); });
    Array.prototype.forEach.call(ic.children, function (e) { aday.push(e.getBoundingClientRect().bottom - t0); });
    Array.prototype.forEach.call(ic.querySelectorAll('.sayfa-kes'), function (e) { zor.push(e.getBoundingClientRect().top - t0); });
    aday.sort(function (a, b) { return a - b; }); zor.sort(function (a, b) { return a - b; });
    var out = [], y0 = bas || 0, g = 0;
    while (zor.length && zor[0] <= y0 + 1) zor.shift();
    while (y0 < toplam - 1 && g++ < 500) {
      var lim = y0 + sayfaH, z = zor.filter(function (v) { return v > y0 + 1 && v < lim; })[0], kes;
      if (z != null) kes = z;
      else if (lim >= toplam) kes = toplam;
      else { var a = aday.filter(function (v) { return v > y0 + sayfaH * 0.25 && v <= lim; }); kes = a.length ? a[a.length - 1] : lim; }
      /* çizim DOM ölçümünden birkaç px kayabilir: kesimi yukarı doğru ilk yazısız satıra çek (satır ortadan bölünmesin) */
      if (bos && kes < toplam && !bos(kes)) { for (var yy = Math.floor(kes) - 1; yy > y0 + sayfaH * 0.25; yy--) if (bos(yy)) { kes = yy; break; } }
      out.push([y0, kes]); y0 = kes;
      while (zor.length && zor[0] <= y0 + 1) zor.shift();
    }
    return out.length ? out : [[0, Math.max(1, toplam)]];
  }
  /* ic: ölçülmüş içerik kapsayıcısı. sayfa {w,h,m:{t,r,b,l}} px. opt {tek: tek sayfaya küçült, stil, ustBilgi, altBilgi (ic elemanları)} */
  async function pdfCiz(ic, sayfa, opt) { return pdfYap(await pdfSayfalar(ic, sayfa, opt)); }
  async function pdfSayfalar(ic, sayfa, opt) {
    opt = opt || {};
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
    var m = sayfa.m, icW = sayfa.w - m.l - m.r, icH = sayfa.h - m.t - m.b;
    var W = Math.max(icW, ic.scrollWidth); if (W > icW + 1) { ic.style.width = W + 'px'; await bekle(0); }
    var olc = icW / W, H = Math.max(1, ic.scrollHeight), dilim, OLCEK = opt.olcek || OLCEK_V, olcS = null, z0 = opt.tek === 'zorla' ? ilkKes(ic) : 0;
    var xs = new XMLSerializer(), xhtml = xs.serializeToString(ic), stil = opt.stil == null ? sayfaCss() : opt.stil;
    var tekSayfa = !(z0 > 1) && (opt.tek === 'zorla' || (opt.tek && H * olc <= icH * 1.35)), cok = z0 > 1 ? H - z0 > icH / olc : !tekSayfa && H > icH / olc;
    var bos = null; if (cok) { try { bos = await bosSatirlar(xhtml, W, H, stil); } catch (e) { bos = null; } }
    if (z0 > 1) {
      /* ilk parça tek sayfaya küçültülür, kalan sayfalar tam genişlikte akar (sayfa başına ölçek) */
      var o1 = Math.min(olc, icH / z0), kalan = kesimler(ic, H, icH / olc, z0, bos);
      /* 2026-12-18 'zorla': .sayfa-kes'ten sonrası (bölüm raporu değerlendirme yazısı) da tek sayfaya küçültülür (en çok 0,5 kat) */
      if (opt.tek === 'zorla' && kalan.length > 1 && (H - z0) * olc * 0.5 <= icH && !(Array.prototype.some.call(ic.querySelectorAll('.sayfa-kes'), function (e) { return e.getBoundingClientRect().top - ust(ic) > z0 + 1; }))) kalan = [[z0, H + 40]]; /* +40: çizim ölçümden ~20 px aşağı kayar, son satır kırpılmasın */
      dilim = [[0, z0]].concat(kalan); olcS = [o1].concat(kalan.map(function (k) { return Math.max(olc * 0.5, Math.min(olc, icH / Math.max(1, k[1] - k[0]))); }));
    }
    else if (tekSayfa) { olc = Math.min(olc, icH / H); dilim = [[0, H]]; } /* FAZ 17: 'zorla' = her zaman tek sayfa */
    else dilim = kesimler(ic, H, icH / olc, 0, bos);
    var ub = opt.ustBilgi ? { x: xs.serializeToString(opt.ustBilgi.ic), h: opt.ustBilgi.ic.scrollHeight, y: opt.ustBilgi.y } : null;
    var ab = opt.altBilgi ? { x: xs.serializeToString(opt.altBilgi.ic), h: opt.altBilgi.ic.scrollHeight, y: opt.altBilgi.y } : null;
    var out = [];
    for (var i = 0; i < dilim.length; i++) {
      var y0 = dilim[i][0], y1 = dilim[i][1], c = document.createElement('canvas'); c.width = Math.round(sayfa.w * OLCEK); c.height = Math.round(sayfa.h * OLCEK);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      var img = await svgResim(xhtml, W, Math.max(1, y1 - y0), y0, (olcS ? olcS[i] : olc) * OLCEK, stil);
      x.drawImage(img, m.l * OLCEK, m.t * OLCEK, img.width, img.height);
      if (ub && ub.h) { var u = await svgResim(ub.x, icW, ub.h, 0, OLCEK, stil); x.drawImage(u, m.l * OLCEK, ub.y * OLCEK, u.width, u.height); }
      if (ab && ab.h) { var a = await svgResim(ab.x, icW, ab.h, 0, OLCEK, stil); x.drawImage(a, m.l * OLCEK, (sayfa.h - ab.y - ab.h) * OLCEK, a.width, a.height); }
      out.push({ jpeg: jpeg(c), pxW: c.width, pxH: c.height, ptW: sayfa.w * 0.75, ptH: sayfa.h * 0.75 });
      if (F.indir && F.indir._izle) F.indir._izle.push(out[out.length - 1].jpeg); // test: sayfa resimleri
    }
    return out;
  }

  /* ================= ekran alanı → PDF ================= */
  function alanBul(btn) {
    var s = btn && btn.getAttribute('data-alan');
    if (s) { var e = document.querySelector(s); if (e) return e; }
    var kok = (btn && btn.closest('.panel, main')) || document;
    var L = Array.prototype.filter.call(kok.querySelectorAll('.yazdir, .sheet'), function (el) { return el.offsetParent !== null || el.getClientRects().length; });
    if (!L.length && kok !== document) L = Array.prototype.filter.call(document.querySelectorAll('#app .yazdir, #app .sheet'), function (el) { return el.getClientRects().length; });
    return L[0] || null;
  }
  function alanAdi(el, ad) {
    if (ad) return ad;
    var d = el && (el.hasAttribute('data-dosya') ? el : el.querySelector('[data-dosya]'));
    if (d && d.getAttribute('data-dosya')) return d.getAttribute('data-dosya');
    var h = document.querySelector('#app h1'); return (h ? h.textContent : '') || 'Belge';
  }
  function dikeyMi(el) { return !!(el && (el.classList.contains('dikey') || el.closest('.dikey'))); }
  // canlı alanın kopyası: form değerleri yazıya, düğmeler ve no-print atılır, kaydırma kapları açılır
  function kopyaHazirla(el) {
    var c = el.cloneNode(true), ia = el.querySelectorAll('input, select, textarea'), ib = c.querySelectorAll('input, select, textarea');
    Array.prototype.forEach.call(ib, function (k, i) {
      var o = ia[i]; if (!o) return; var t;
      if (o.tagName === 'SELECT') t = o.selectedIndex >= 0 ? o.options[o.selectedIndex].text : '';
      else if (o.type === 'checkbox' || o.type === 'radio') t = o.checked ? '☑' : '☐';
      else t = o.value;
      var s = document.createElement('span'); s.textContent = t; s.className = 'deger'; k.parentNode.replaceChild(s, k);
    });
    Array.prototype.forEach.call(c.querySelectorAll('.no-print, button, script, [data-indir]'), function (k) { k.remove(); });
    Array.prototype.forEach.call(c.querySelectorAll('.scroll, .tablo-kay'), function (k) { k.style.maxHeight = 'none'; k.style.overflow = 'visible'; });
    Array.prototype.forEach.call(c.querySelectorAll('.ekranda-gizli'), function (k) { k.classList.remove('ekranda-gizli'); });
    Array.prototype.forEach.call(c.querySelectorAll('.sayfa-kes'), function (k) { k.style.height = '40px'; });
    Array.prototype.forEach.call(c.querySelectorAll('img'), function (k, i) {
      var o = el.querySelectorAll('img')[i];
      try { if (o && o.complete && o.naturalWidth && !/^data:/.test(k.src)) { var cv = document.createElement('canvas'); cv.width = o.naturalWidth; cv.height = o.naturalHeight; cv.getContext('2d').drawImage(o, 0, 0); k.src = cv.toDataURL('image/png'); } } catch (e) { k.remove(); }
    });
    c.style.zoom = ''; c.style.width = ''; c.style.maxWidth = 'none';
    return c;
  }
  /* FAZ 17: AKILLI A4. Yazı Word çıktısıyla aynı (Calibri). Yön kendiliğinden: .dikey → dikey; .tek (quiz, etkinlik ölçeği,
     analiz raporu) → iki yönde de ölçülür, tek sayfaya hangi yönde daha büyük sığıyorsa o; diğerleri dikey genişliğe sığmıyorsa yatay.
     .tek alanlar KESİN TEK SAYFA: önce sıkı düzen (satır yüksekliği, hücre dolgusu, yazı boyu kademeli küçülür), kalan fark ölçekle. */
  var YAZI = "Calibri,Carlito,'Segoe UI',Arial,sans-serif";
  var SIKI = ['', 'pdf-s1', 'pdf-s2', 'pdf-s3'];
  var SIKI_CSS = '.indir-alan .pdf-s1 table td,.indir-alan .pdf-s1 table th{padding:3px 6px!important;line-height:1.2!important}' +
    '.indir-alan .pdf-s2{font-size:12.5px!important}.indir-alan .pdf-s2 table td,.indir-alan .pdf-s2 table th{padding:2px 5px!important;line-height:1.12!important;font-size:12.5px!important}.indir-alan .pdf-s2 .rz{padding:0 5px!important}' +
    '.indir-alan .pdf-s3{font-size:11px!important}.indir-alan .pdf-s3 table td,.indir-alan .pdf-s3 table th{padding:1px 4px!important;line-height:1.05!important;font-size:11px!important}.indir-alan .pdf-s3 .rz{padding:0 4px!important}.indir-alan .pdf-s3 .imza{margin-top:10px!important}.indir-alan .pdf-s3 h3,.indir-alan .pdf-s3 p{margin:4px 0!important}';
  function tekMi(el) { return !!(el && (el.classList.contains('tek') || el.closest('.tek'))); }
  function sayfaOl(dik) { var s = dik ? { w: A4.w, h: A4.h } : { w: A4.h, h: A4.w }; s.m = { t: KENAR, r: KENAR, b: KENAR, l: KENAR }; return s; }
  // kopyayı verilen genişlikte kurar; .tek'te sığana kadar sıkılaştırır. Döner {k, W, H, olc, sayfa}
  async function kur(el, dik, tek) {
    var sayfa = sayfaOl(dik), icW = sayfa.w - 2 * KENAR, icH = sayfa.h - 2 * KENAR;
    var k = kapsayici(icW, 'indir-alan'); k.ic.style.font = '14px/1.35 ' + YAZI;
    var st = document.createElement('style'); st.textContent = SIKI_CSS; k.dis.appendChild(st);
    var c = kopyaHazirla(el); k.ic.appendChild(c);
    var W, H, olc;
    for (var i = 0; i < (tek ? SIKI.length : 1); i++) {
      if (i) c.classList.add(SIKI[i]);
      await bekle(0); W = Math.max(icW, k.ic.scrollWidth); H = Math.max(1, (tek && ilkKes(k.ic)) || k.ic.scrollHeight); olc = Math.min(icW / W, icH / H);
      if (olc >= 0.999 && W <= icW + 1) break;
    }
    return { k: k, W: W, H: H, olc: Math.min(icW / W, icH / H), genis: W > icW + 1, sayfa: sayfa };
  }
  async function yonBul(el, opt) {
    if (opt.dikey != null) return !!opt.dikey;
    if (dikeyMi(el)) return true;
    var tek = tekMi(el), d = await kur(el, true, tek), y = null;
    try {
      if (!tek) return !d.genis;                    // dikey genişliğe sığıyorsa dikey (yazı/evrak), değilse yatay (çizelge)
      y = await kur(el, false, true);
      return d.olc >= y.olc;                         // tek sayfada hangi yönde daha büyük kalıyorsa
    } finally { d.k.dis.remove(); if (y) y.k.dis.remove(); }
  }
  /* 2026-12-26: ekranda gizlenen belge başlığı (.bas.ekranda-gizli, telefonda not girerken yer kaplamasın) belgeye yine girsin:
     çıktı hazırlanırken body.belge-cikti sınıfı gizlemeyi kaldırır. */
  async function belgeKipi(fn, el, opt) { var b = document.body, vardi = b.classList.contains('belge-cikti'); b.classList.add('belge-cikti'); try { return await fn(el, opt); } finally { if (!vardi) b.classList.remove('belge-cikti'); } }
  function alanPdf(el, opt) { return belgeKipi(alanPdfIc, el, opt); }
  function alanWord(el, opt) { return belgeKipi(alanWordIc, el, opt); }
  async function alanPdfIc(el, opt) {
    opt = opt || {};
    if (!el) throw new Error('İndirilecek belge alanı bulunamadı.');
    var tek = tekMi(el), dik = await yonBul(el, opt), r = await kur(el, dik, tek);
    try { var bytes = pdfYap(await pdfSayfalar(r.k.ic, r.sayfa, { tek: tek ? 'zorla' : !dik, olcek: 3, stil: sayfaCss() + SIKI_CSS })); } finally { r.k.dis.remove(); }
    var ad = adYap(alanAdi(el, opt.ad), '.pdf'); if (opt.indirme !== false) blobIndir(bytes, ad, 'application/pdf');
    return { bytes: bytes, ad: ad, dikey: dik };
  }

  /* ================= ekran alanı → Word (.docx) ================= */
  function renk(c) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c || ''); if (!m || (m[4] != null && +m[4] < 0.2)) return null; return [m[1], m[2], m[3]].map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function gizli(e) { if (e.nodeType !== 1) return false; if (/^(SCRIPT|STYLE|BUTTON|TEMPLATE|NOSCRIPT|svg)$/i.test(e.tagName) || e.classList.contains('no-print') || e.hasAttribute('data-indir')) return true; var cs = getComputedStyle(e); return cs.display === 'none' || cs.visibility === 'hidden'; }
  function blokMu(e) { var d = getComputedStyle(e).display; return /^(block|flex|grid|list-item|table|flow-root)$/.test(d) || /^(P|DIV|H[1-6]|LI|UL|OL|TABLE|SECTION|HEADER|FOOTER|TR)$/.test(e.tagName) && d !== 'inline' && d !== 'inline-block'; }
  function runXml(t, el) {
    if (!t) return '';
    var cs = getComputedStyle(el), r = '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>';
    if ((+cs.fontWeight || 400) >= 600) r += '<w:b/>';
    if (cs.fontStyle === 'italic') r += '<w:i/>';
    if (/underline/.test(cs.textDecorationLine || cs.textDecoration || '')) r += '<w:u w:val="single"/>';
    var c = renk(cs.color); if (c && c !== '000000' && c !== '0F172A') r += '<w:color w:val="' + c + '"/>';
    var hp = Math.round(parseFloat(cs.fontSize || '14') * 0.75 * 2); hp = Math.max(12, Math.min(SIK_HP ? SIK_HP + (/^H[1-3]$/.test(el.tagName) || el.closest('.bas') ? 4 : 0) : 40, hp)); r += '<w:sz w:val="' + hp + '"/><w:szCs w:val="' + hp + '"/>';
    return t.split('\n').map(function (p, i) { return (i ? '<w:r><w:rPr>' + r + '</w:rPr><w:br/></w:r>' : '') + (p ? '<w:r><w:rPr>' + r + '</w:rPr><w:t xml:space="preserve">' + xe(p) + '</w:t></w:r>' : ''); }).join('');
  }
  function jcAl(el) { var a = getComputedStyle(el).textAlign; return /center/.test(a) ? 'center' : /right|end/.test(a) ? 'right' : /justify/.test(a) ? 'both' : 'left'; }
  var SIK_HP = 0; // FAZ 17: .tek alanın Word'ünde en büyük yazı boyu (yarım punto); 0 = sınırsız
  function pXml(runs, jc, hucre) { return '<w:p><w:pPr><w:spacing w:before="0" w:after="' + (hucre || SIK_HP ? 0 : 80) + '" w:line="240" w:lineRule="auto"/><w:jc w:val="' + jc + '"/></w:pPr>' + runs + '</w:p>'; }
  // el içindeki blokları Word paragraf/tablosuna çevirir
  function bloklar(el, hucre, gen) {
    var out = [], buf = '', jc = jcAl(el);
    function bosalt() { if (buf.replace(/<[^>]+>/g, '').trim() || /<w:br\/>/.test(buf)) out.push(pXml(buf, jc, hucre)); buf = ''; }
    function yuru(n) {
      Array.prototype.forEach.call(n.childNodes, function (k) {
        if (k.nodeType === 3) { var t = k.nodeValue.replace(/[ \t\r\n]+/g, ' '); if (t.trim() || (buf && t === ' ')) buf += runXml(t, k.parentNode); return; }
        if (k.nodeType !== 1 || gizli(k)) return;
        var tg = k.tagName;
        /* 2026-12-18: sonrası (bölüm raporu değerlendirme yazısı) de tek sayfa: yazı boyu yazının uzunluğuna göre (12 → 8 nk), paragraf arası 0 */
        if (k.classList.contains('sayfa-kes')) { bosalt(); out.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'); var kalanYazi = 0, sx = k.nextElementSibling; while (sx) { kalanYazi += (sx.textContent || '').length; sx = sx.nextElementSibling; } SIK_HP = tekMi(el) ? (kalanYazi > 4500 ? 16 : kalanYazi > 3000 ? 18 : kalanYazi > 1800 ? 20 : 24) : 0; return; }
        if (tg === 'BR') { buf += '<w:r><w:br/></w:r>'; return; }
        if (tg === 'IMG') return;
        if (tg === 'INPUT') { buf += runXml(k.type === 'checkbox' || k.type === 'radio' ? (k.checked ? '☑' : '☐') : k.value, k); return; }
        if (tg === 'SELECT') { buf += runXml(k.selectedIndex >= 0 ? k.options[k.selectedIndex].text : '', k); return; }
        if (tg === 'TEXTAREA') { buf += runXml(k.value, k); return; }
        if (tg === 'TABLE') { bosalt(); out.push(tabloXml(k, gen)); if (hucre) out.push('<w:p/>'); return; }
        /* Evrak düzeltme turu: ekranda yan yana duran kutular (flex) Word'de alt alta düşüyordu.
           İmza kutuları (.imza) → kenarlıksız tablo, her imzacı kendi sütununda, adın üstünde imza boşluğu;
           kısa öğelerden oluşan yan yana dizi (not kodları "1 ZAYIF  2 …") → tek satır. */
        if (blokMu(k) && yanYanaMi(k)) {
          bosalt();
          var cocuk = Array.prototype.filter.call(k.children, function (c) { return !gizli(c); });
          if (k.classList.contains('imza') || /müdür|öğretmen|başkan/i.test(k.textContent) && cocuk.length <= 4) { out.push(imzaTablo(cocuk, gen)); return; }
          var tek = cocuk.map(function (c) { var b = '', eski = buf; buf = ''; yuru(c); b = buf; buf = eski; return b; }).join('<w:r><w:t xml:space="preserve">     </w:t></w:r>');
          out.push(pXml(tek, jcAl(k) === 'left' && /center/.test(getComputedStyle(k).justifyContent) ? 'center' : jcAl(k), hucre)); return;
        }
        if (blokMu(k)) { bosalt(); var ic = bloklar(k, hucre, gen); out = out.concat(ic); return; }
        yuru(k);
      });
    }
    yuru(el); bosalt();
    return out;
  }
  function yanYanaMi(k) {
    var cs = getComputedStyle(k); if (!/flex/.test(cs.display) || /column/.test(cs.flexDirection)) return false;
    var c = Array.prototype.filter.call(k.children, function (e) { return !gizli(e); });
    return c.length >= 2 && c.length <= 8 && !k.querySelector('table, img, input, select, textarea') && c.every(function (e) { return e.textContent.replace(/\s+/g, ' ').trim().length <= 80; });
  }
  function imzaTablo(cocuk, gen) {
    var n = cocuk.length, w = Math.floor(gen / n), bos = '<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="560" w:lineRule="exact"/></w:pPr></w:p>';
    var nil = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="nil"/>'; }).join('');
    return '<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0"/></w:pPr></w:p><w:tbl><w:tblPr><w:tblW w:w="' + (w * n) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + nil + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' +
      cocuk.map(function () { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' +
      cocuk.map(function (c) { var ic = bloklar(c, true, w).map(function (p) { return p.replace(/<w:jc w:val="\w+"\/>/, '<w:jc w:val="center"/>'); }).join(''); return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/></w:tcPr>' + bos + (ic || '<w:p/>') + '</w:tc>'; }).join('') + '</w:tr></w:tbl><w:p/>';
  }
  function tabloXml(tb, gen) {
    var rows = Array.prototype.filter.call(tb.rows, function (r) { return !gizli(r) && !(r.closest('table') !== tb); });
    // ızgara: rowspan/colspan
    var dolu = [], hucreler = [], nc = 0;
    rows.forEach(function (r, ri) {
      dolu[ri] = dolu[ri] || []; var col = 0, L = [];
      Array.prototype.forEach.call(r.cells, function (c) {
        if (gizli(c)) return;
        while (dolu[ri][col]) { L.push({ devam: dolu[ri][col] }); col += dolu[ri][col].cs; }
        var cs = Math.max(1, c.colSpan || 1), rs = Math.max(1, c.rowSpan || 1), h = { el: c, col: col, cs: cs, rs: rs };
        L.push(h);
        for (var a = 1; a < rs; a++) { dolu[ri + a] = dolu[ri + a] || []; dolu[ri + a][col] = h; }
        col += cs;
      });
      while (dolu[ri][col]) { L.push({ devam: dolu[ri][col] }); col += dolu[ri][col].cs; }
      hucreler.push(L); nc = Math.max(nc, col);
    });
    if (!nc) return '';
    var gw = []; for (var i = 0; i < nc; i++) gw[i] = 0;
    hucreler.forEach(function (L) { L.forEach(function (h) { if (h.el && h.cs === 1) gw[h.col] = Math.max(gw[h.col], h.el.getBoundingClientRect().width); }); });
    var bil = gw.filter(Boolean), ort = bil.length ? bil.reduce(function (a, b) { return a + b; }, 0) / bil.length : 60;
    gw = gw.map(function (v) { return v || ort; });
    var top = gw.reduce(function (a, b) { return a + b; }, 0), tw = Math.min(gen, Math.round(top * 15)), k = tw / top;
    gw = gw.map(function (v) { return Math.max(200, Math.round(v * k)); });
    var bd = function (n) { return '<w:' + n + ' w:val="single" w:sz="4" w:space="0" w:color="64748B"/>'; };
    var x = '<w:tbl><w:tblPr><w:tblW w:w="' + gw.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(bd).join('') + '</w:tblBorders>' +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="57" w:type="dxa"/><w:right w:w="57" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + gw.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>';
    rows.forEach(function (r, ri) {
      var bas = r.parentNode && r.parentNode.tagName === 'THEAD', dikeyH = 0;
      var hx = hucreler[ri].map(function (h) {
        var g = h.devam || h, wsum = 0; for (var a = 0; a < g.cs; a++) wsum += gw[g.col + a] || 0;
        var pr = '<w:tcW w:w="' + wsum + '" w:type="dxa"/>' + (g.cs > 1 ? '<w:gridSpan w:val="' + g.cs + '"/>' : '');
        if (h.devam) return '<w:tc><w:tcPr>' + pr + '<w:vMerge/></w:tcPr><w:p/></w:tc>';
        var cs = getComputedStyle(h.el), f = renk(cs.backgroundColor), dik = /vertical/.test(cs.writingMode) || Array.prototype.some.call(h.el.querySelectorAll('*'), function (e) { return /vertical/.test(getComputedStyle(e).writingMode); });
        if (dik) dikeyH = Math.max(dikeyH, h.el.getBoundingClientRect().height);
        pr += (h.rs > 1 ? '<w:vMerge w:val="restart"/>' : '') + (f && f !== 'FFFFFF' ? '<w:shd w:val="clear" w:color="auto" w:fill="' + f + '"/>' : '') + (dik ? '<w:textDirection w:val="btLr"/>' : '') + '<w:vAlign w:val="center"/>';
        var ic = bloklar(h.el, true, wsum); if (!ic.length) ic = ['<w:p/>']; if (/<\/w:tbl>$/.test(ic[ic.length - 1])) ic.push('<w:p/>');
        return '<w:tc><w:tcPr>' + pr + '</w:tcPr>' + ic.join('') + '</w:tc>';
      }).join('');
      x += '<w:tr><w:trPr>' + (bas ? '<w:tblHeader/>' : '') + '<w:cantSplit/>' + (dikeyH ? '<w:trHeight w:val="' + Math.round(Math.min(dikeyH, 260) * 15) + '" w:hRule="atLeast"/>' : '') + '</w:trPr>' + hx + '</w:tr>';
    });
    return x + '</w:tbl>';
  }
  async function docxPaketle(govde, dikey) {
    var Z = root.JSZip; if (!Z) throw new Error('JSZip yüklenmedi (sayfayı yenile).');
    var z = new Z(), sect = dikey ? '<w:pgSz w:w="11906" w:h="16838"/>' : '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>';
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    var dz = root.FEN && root.FEN.evrakDocx && root.FEN.evrakDocx.dizgi ? root.FEN.evrakDocx.dizgi : function (x) { return x; }; /* kural 4+6 */
    z.file('word/document.xml', dz('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + govde +
      '<w:sectPr>' + sect + '<w:pgMar w:top="567" w:right="567" w:bottom="567" w:left="567" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>'));
    return await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }
  async function alanWordIc(el, opt) {
    opt = opt || {};
    if (!el) throw new Error('İndirilecek belge alanı bulunamadı.');
    // FAZ 17: yön PDF ile aynı kuralla; .tek alanda yazı boyu satır sayısına göre küçülür (tek sayfaya sığsın)
    var dik = await yonBul(el, opt), gen = dik ? 11906 - 1134 : 16838 - 1134;
    var satir = el.querySelectorAll('tbody tr').length;
    SIK_HP = tekMi(el) ? (satir > 30 ? (dik ? 18 : 16) : satir > 20 ? 20 : 22) : 0;
    try { var govde = bloklar(el, false, gen).join('') || '<w:p/>'; } finally { SIK_HP = 0; }
    var bytes = await docxPaketle(govde, dik), ad = adYap(alanAdi(el, opt.ad), '.docx');
    if (opt.indirme !== false) blobIndir(bytes, ad, DOCX);
    return { bytes: bytes, ad: ad };
  }

  /* ================= Excel (.xlsx) → HTML tablo ================= */
  function sutunNo(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n; }
  function xdec(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function argb(v) { return v && v.length >= 6 ? '#' + v.slice(-6) : null; }
  async function excelHtml(bytes) {
    var z = await root.JSZip.loadAsync(bytes), wb = await z.file('xl/workbook.xml').async('string');
    var rels = await z.file('xl/_rels/workbook.xml.rels').async('string'), sh = (wb.match(/<sheet\b[^>]*\/>/g) || []).filter(function (t) { return !/state="hidden"/.test(t); })[0];
    var rid = (sh.match(/r:id="([^"]+)"/) || [])[1], rel = rels.match(new RegExp('<Relationship\\b[^>]*Id="' + rid + '"[^>]*>'))[0], hedef = (rel.match(/Target="([^"]+)"/) || [])[1].replace(/^\//, '');
    if (hedef.indexOf('xl/') !== 0) hedef = 'xl/' + hedef;
    var x = await z.file(hedef).async('string'), ssF = z.file('xl/sharedStrings.xml'), ss = [];
    if (ssF) (await ssF.async('string')).replace(/<si\b[^>]*>([\s\S]*?)<\/si>/g, function (m, a) { var b = []; a.replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, function (q, t) { b.push(xdec(t)); }); ss.push(b.join('')); });
    var st = z.file('xl/styles.xml') ? await z.file('xl/styles.xml').async('string') : '';
    function blok(ad) { var m = new RegExp('<' + ad + '\\b[^>]*>([\\s\\S]*?)</' + ad + '>').exec(st); return m ? m[1] : ''; }
    var fontlar = (blok('fonts').match(/<font\b[\s\S]*?<\/font>|<font\/>/g) || []).map(function (f) { return { b: /<b\/>|<b val="1"/.test(f), i: /<i\/>/.test(f), sz: +((f.match(/<sz val="([\d.]+)"/) || [])[1] || 11), c: argb((f.match(/<color rgb="([0-9A-Fa-f]+)"/) || [])[1]) }; });
    var dolgu = (blok('fills').match(/<fill\b[\s\S]*?<\/fill>|<fill\/>/g) || []).map(function (f) { return /patternType="solid"/.test(f) ? argb((f.match(/<fgColor rgb="([0-9A-Fa-f]+)"/) || [])[1]) : null; });
    var cerc = (blok('borders').match(/<border\b[\s\S]*?<\/border>|<border\/>/g) || []).map(function (b) { var o = {}; ['left', 'right', 'top', 'bottom'].forEach(function (s) { o[s] = new RegExp('<' + s + ' style="').test(b); }); return o; });
    var xf = (blok('cellXfs').match(/<xf\b[^>]*\/>|<xf\b[^>]*>[\s\S]*?<\/xf>/g) || []).map(function (t) { var a = (t.match(/<alignment\b[^>]*\/?>/) || [''])[0]; return { f: +((t.match(/fontId="(\d+)"/) || [])[1] || 0), d: +((t.match(/fillId="(\d+)"/) || [])[1] || 0), b: +((t.match(/borderId="(\d+)"/) || [])[1] || 0), h: (a.match(/horizontal="(\w+)"/) || [])[1], v: (a.match(/vertical="(\w+)"/) || [])[1], w: /wrapText="1"/.test(a), r: +((a.match(/textRotation="(\d+)"/) || [])[1] || 0) }; });
    var genis = {}; (x.match(/<col\b[^>]*\/>/g) || []).forEach(function (c) { var mn = +(c.match(/min="(\d+)"/) || [])[1], mx = +(c.match(/max="(\d+)"/) || [])[1], w = +((c.match(/width="([\d.]+)"/) || [])[1] || 8.43), hid = /hidden="1"/.test(c); for (var i = mn; i <= Math.min(mx, 200); i++) genis[i] = hid ? 0 : Math.round(w * 7 + 5); });
    var bir = {}, kapali = {}; (x.match(/<mergeCell ref="[A-Z]+\d+:[A-Z]+\d+"\/>/g) || []).forEach(function (m) { var p = /([A-Z]+)(\d+):([A-Z]+)(\d+)/.exec(m), c1 = sutunNo(p[1]), r1 = +p[2], c2 = sutunNo(p[3]), r2 = +p[4]; bir[r1 + ':' + c1] = { cs: c2 - c1 + 1, rs: r2 - r1 + 1 }; for (var r = r1; r <= r2; r++) for (var c = c1; c <= c2; c++) if (r !== r1 || c !== c1) kapali[r + ':' + c] = 1; });
    var satir = [], maxC = 0;
    x.replace(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g, function (m, at, ic) {
      var r = +((at.match(/\br="(\d+)"/) || [])[1] || 0); if (!r || /hidden="1"/.test(at)) return;
      var ht = +((at.match(/\bht="([\d.]+)"/) || [])[1] || 15), H = {};
      (ic || '').replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (q, ca, cc) {
        var ref = (ca.match(/\br="([A-Z]+)\d+"/) || [])[1]; if (!ref) return; var c = sutunNo(ref); maxC = Math.max(maxC, c);
        var t = (ca.match(/\bt="(\w+)"/) || [])[1], s = +((ca.match(/\bs="(\d+)"/) || [])[1] || 0), v = '';
        if (t === 'inlineStr') { var b = []; (cc || '').replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, function (y, z2) { b.push(xdec(z2)); }); v = b.join(''); }
        else { var vv = ((cc || '').match(/<v>([\s\S]*?)<\/v>/) || [])[1]; v = vv == null ? '' : t === 's' ? (ss[+vv] || '') : xdec(vv); }
        H[c] = { v: v, s: s };
      });
      satir.push({ r: r, ht: ht, H: H });
    });
    var dim = (x.match(/<dimension ref="[A-Z]+\d+:([A-Z]+)\d+"/) || [])[1]; if (dim) maxC = Math.min(Math.max(maxC, 1), sutunNo(dim)) || maxC;
    var top = 0, cols = ''; for (var c = 1; c <= maxC; c++) { var w = genis[c] != null ? genis[c] : 64; top += w; cols += '<col style="width:' + w + 'px"/>'; }
    var dikey = !/orientation="landscape"/.test(x) && top < 760;
    var html = '<table style="border-collapse:collapse;table-layout:fixed;width:' + top + 'px;font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000"><colgroup>' + cols + '</colgroup>' + satir.map(function (R) {
      var tds = '';
      for (var c = 1; c <= maxC; c++) {
        if (kapali[R.r + ':' + c]) continue;
        var h = R.H[c] || { v: '', s: 0 }, f = xf[h.s] || {}, fo = fontlar[f.f] || {}, bg = dolgu[f.d], bo = cerc[f.b] || {}, b = bir[R.r + ':' + c] || { cs: 1, rs: 1 };
        if (genis[c] === 0 && b.cs === 1) continue;
        var css = 'padding:1px 3px;overflow:hidden;font-size:' + (fo.sz || 11) + 'pt;' + (fo.b ? 'font-weight:700;' : '') + (fo.i ? 'font-style:italic;' : '') + (fo.c && fo.c !== '#000000' ? 'color:' + fo.c + ';' : '') +
          (bg ? 'background:' + bg + ';' : '') + ['left', 'right', 'top', 'bottom'].map(function (s) { return bo[s] ? 'border-' + s + ':1px solid #000;' : ''; }).join('') +
          'text-align:' + ({ center: 'center', right: 'right', centerContinuous: 'center', justify: 'justify' }[f.h] || (/^-?\d+([.,]\d+)?$/.test(h.v) ? 'right' : 'left')) + ';vertical-align:' + ({ center: 'middle', top: 'top' }[f.v] || 'bottom') + ';' +
          (f.w || /\n/.test(h.v) ? 'white-space:pre-wrap;' : 'white-space:nowrap;');
        var ic = he(h.v);
        if (f.r === 90 || f.r === 255 || f.r === 180) ic = '<div style="writing-mode:vertical-rl;' + (f.r === 90 ? 'transform:rotate(180deg);' : '') + 'margin:0 auto;white-space:pre-wrap">' + ic + '</div>';
        tds += '<td' + (b.cs > 1 ? ' colspan="' + b.cs + '"' : '') + (b.rs > 1 ? ' rowspan="' + b.rs + '"' : '') + ' style="' + css + '">' + ic + '</td>';
      }
      return '<tr style="height:' + Math.round(R.ht * 4 / 3) + 'px">' + tds + '</tr>';
    }).join('') + '</table>';
    return { html: html, dikey: dikey, genislik: top };
  }
  // Excel baytları → PDF / Word (yıllık plan)
  async function excelCevir(bytes, tur, ad) {
    var e = await excelHtml(bytes), dik = e.dikey, sayfa = dik ? { w: A4.w, h: A4.h } : { w: A4.h, h: A4.w }; sayfa.m = { t: KENAR, r: KENAR, b: KENAR, l: KENAR };
    var k = kapsayici(sayfa.w - 2 * KENAR); k.ic.innerHTML = '<div class="yazdir' + (dik ? ' dikey' : '') + '">' + e.html + '</div>';
    try {
      if (tur === 'pdf') { var b = await pdfCiz(k.ic, sayfa, { tek: false, stil: '' }); var a = adYap(ad, '.pdf'); blobIndir(b, a, 'application/pdf'); return { bytes: b, ad: a }; }
      return await alanWord(k.ic.firstChild, { ad: ad, dikey: dik });
    } finally { k.dis.remove(); }
  }

  /* ================= Word (.docx) → HTML (Word sayfa düzeniyle) ================= */
  function E(el, ad) { if (!el) return null; for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (c.localName === ad) return c; return null; }
  function EE(el, ad) { var r = []; if (!el) return r; for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (c.localName === ad) r.push(c); return r; }
  function A(el, ad) { if (!el) return null; var v = el.getAttribute('w:' + ad); return v == null ? el.getAttribute(ad) : v; }
  function acik(el) { if (!el) return undefined; var v = A(el, 'val'); return !(v === '0' || v === 'false' || v === 'off' || v === 'none'); }
  function tw(v) { return v == null || v === '' ? null : (+v) / 15; } // twip → px
  function ayr(xml) { return new DOMParser().parseFromString(xml, 'application/xml'); }
  function rOku(rPr, o) {
    o = Object.assign({}, o || {}); if (!rPr) return o;
    ['b', 'i', 'strike', 'caps', 'smallCaps', 'vanish'].forEach(function (k) { var e = E(rPr, k); if (e) o[k] = acik(e); });
    var u = E(rPr, 'u'); if (u) o.u = acik(u);
    var sz = E(rPr, 'sz'); if (sz && A(sz, 'val')) o.sz = +A(sz, 'val');
    var c = E(rPr, 'color'); if (c && A(c, 'val') && A(c, 'val') !== 'auto') o.color = '#' + A(c, 'val');
    var f = E(rPr, 'rFonts'); if (f) { var fn = A(f, 'ascii') || A(f, 'hAnsi') || (A(f, 'asciiTheme') ? (/major/.test(A(f, 'asciiTheme')) ? '@major' : '@minor') : null); if (fn) o.font = fn; }
    var hl = E(rPr, 'highlight'); if (hl) o.hl = A(hl, 'val');
    var sh = E(rPr, 'shd'); if (sh && A(sh, 'fill') && A(sh, 'fill') !== 'auto') o.shd = '#' + A(sh, 'fill');
    var va = E(rPr, 'vertAlign'); if (va) o.va = A(va, 'val');
    return o;
  }
  function pOku(pPr, o) {
    o = Object.assign({}, o || {}); if (!pPr) return o;
    var jc = E(pPr, 'jc'); if (jc) o.jc = A(jc, 'val');
    var s = E(pPr, 'spacing'); if (s) { ['before', 'after', 'line', 'lineRule'].forEach(function (k) { if (A(s, k) != null) o[k] = A(s, k); }); if (A(s, 'beforeAutospacing') === '1') o.before = 280; if (A(s, 'afterAutospacing') === '1') o.after = 280; }
    var ind = E(pPr, 'ind'); if (ind) { var l = A(ind, 'left') != null ? A(ind, 'left') : A(ind, 'start'), r = A(ind, 'right') != null ? A(ind, 'right') : A(ind, 'end'); if (l != null) o.indL = +l; if (r != null) o.indR = +r; if (A(ind, 'firstLine') != null) { o.first = +A(ind, 'firstLine'); o.hang = 0; } if (A(ind, 'hanging') != null) { o.hang = +A(ind, 'hanging'); o.first = 0; } }
    var np = E(pPr, 'numPr'); if (np) { o.numId = A(E(np, 'numId'), 'val'); o.ilvl = +(A(E(np, 'ilvl'), 'val') || 0); }
    var pb = E(pPr, 'pageBreakBefore'); if (pb) o.pbb = acik(pb);
    var cs = E(pPr, 'contextualSpacing'); if (cs) o.ctx = acik(cs);
    var sh = E(pPr, 'shd'); if (sh && A(sh, 'fill') && A(sh, 'fill') !== 'auto') o.shd = '#' + A(sh, 'fill');
    var bd = E(pPr, 'pBdr'); if (bd) { o.bdr = {}; ['top', 'bottom', 'left', 'right'].forEach(function (k) { var e = E(bd, k); if (e && A(e, 'val') !== 'nil' && A(e, 'val') !== 'none') o.bdr[k] = cizgi(e); }); }
    return o;
  }
  function cizgi(e) { var v = A(e, 'val'); if (!e || v === 'nil' || v === 'none') return 'none'; var w = Math.max(1, Math.round((+(A(e, 'sz') || 4)) / 8 * 1.333)), c = A(e, 'color'); return (v === 'double' ? Math.max(3, w * 3) + 'px double ' : w + 'px ' + (/dash/.test(v) ? 'dashed ' : /dot/.test(v) ? 'dotted ' : 'solid ')) + (c && c !== 'auto' ? '#' + c : '#000'); }
  var VURGU = { yellow: '#ffff00', green: '#00ff00', cyan: '#00ffff', magenta: '#ff00ff', blue: '#0000ff', red: '#ff0000', darkBlue: '#000080', darkCyan: '#008080', darkGreen: '#008000', darkMagenta: '#800080', darkRed: '#800000', darkYellow: '#808000', darkGray: '#808080', lightGray: '#c0c0c0', black: '#000000' };
  var ROMA = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
  function roma(n) { var s = ''; ROMA.forEach(function (r) { while (n >= r[0]) { s += r[1]; n -= r[0]; } }); return s; }
  function harf(n) { var s = ''; while (n > 0) { n--; s = String.fromCharCode(97 + n % 26) + s; n = Math.floor(n / 26); } return s; }
  function numBicim(n, f) { switch (f) { case 'lowerLetter': return harf(n); case 'upperLetter': return harf(n).toUpperCase(); case 'lowerRoman': return roma(n); case 'upperRoman': return roma(n).toUpperCase(); case 'decimalZero': return (n < 10 ? '0' : '') + n; case 'none': return ''; default: return String(n); } }
  function madde(t) { return String(t || '').replace(/[]/g, function (c) { return { '': '•', '': '▪', '': '❖', '': '➢', '': '✓', '': '□', '': '■', '': '❑', '': '◆', '': '➔', '': '➔' }[c]; }); }

  async function docxHtml(bytes) {
    var z = await root.JSZip.loadAsync(bytes);
    async function oku(ad) { var f = z.file(ad); return f ? await f.async('string') : ''; }
    var doc = ayr(await oku('word/document.xml')), body = doc.getElementsByTagName('w:body')[0];
    var relX = await oku('word/_rels/document.xml.rels'), rels = {};
    relX.replace(/<Relationship\b[^>]*>/g, function (m) { var id = (m.match(/Id="([^"]+)"/) || [])[1], t = (m.match(/Target="([^"]+)"/) || [])[1]; if (id) rels[id] = t; return m; });
    // tema yazı tipleri
    var tema = await oku('word/theme/theme1.xml'), minor = ((tema.match(/<a:minorFont>[\s\S]*?<a:latin typeface="([^"]*)"/) || [])[1]) || 'Calibri', major = ((tema.match(/<a:majorFont>[\s\S]*?<a:latin typeface="([^"]*)"/) || [])[1]) || 'Calibri Light';
    // stiller
    var stX = await oku('word/styles.xml'), stD = stX ? ayr(stX) : null, ST = {}, varsP = null, defR = { sz: 20, font: 'Times New Roman' }, defP = {};
    if (stD) {
      var dd = stD.getElementsByTagName('w:docDefaults')[0];
      if (dd) { var rd = dd.getElementsByTagName('w:rPrDefault')[0], pd = dd.getElementsByTagName('w:pPrDefault')[0]; defR = rOku(rd && E(rd, 'rPr'), { sz: 20, font: 'Times New Roman' }); defP = pOku(pd && E(pd, 'pPr'), {}); }
      Array.prototype.forEach.call(stD.getElementsByTagName('w:style'), function (s) {
        var id = A(s, 'styleId'); ST[id] = { tur: A(s, 'type'), temel: A(E(s, 'basedOn'), 'val'), pPr: E(s, 'pPr'), rPr: E(s, 'rPr'), tblPr: E(s, 'tblPr') };
        if (A(s, 'type') === 'paragraph' && A(s, 'default') === '1') varsP = id;
      });
    }
    function stilZinciri(id, g) { var L = []; g = g || 0; while (id && ST[id] && g++ < 20) { L.unshift(ST[id]); id = ST[id].temel; } return L; }
    function stilP(id, o) { stilZinciri(id).forEach(function (s) { o = pOku(s.pPr, o); }); return o; }
    function stilR(id, o) { stilZinciri(id).forEach(function (s) { o = rOku(s.rPr, o); }); return o; }
    function stilTbl(id) { var t = null; stilZinciri(id).forEach(function (s) { if (s.tblPr) t = s.tblPr; }); return t; }
    // numaralandırma
    var nuX = await oku('word/numbering.xml'), ABS = {}, NUM = {}, SAY = {};
    if (nuX) {
      var nd = ayr(nuX);
      Array.prototype.forEach.call(nd.getElementsByTagName('w:abstractNum'), function (a) { var L = {}; EE(a, 'lvl').forEach(function (l) { var pp = E(l, 'pPr'), ind = pp && E(pp, 'ind'); L[+A(l, 'ilvl')] = { fmt: A(E(l, 'numFmt'), 'val'), text: A(E(l, 'lvlText'), 'val') || '', start: +(A(E(l, 'start'), 'val') || 1), indL: ind ? +(A(ind, 'left') || A(ind, 'start') || 0) : 0, hang: ind ? +(A(ind, 'hanging') || 0) : 0 }; }); ABS[A(a, 'abstractNumId')] = L; });
      Array.prototype.forEach.call(nd.getElementsByTagName('w:num'), function (n) { NUM[A(n, 'numId')] = A(E(n, 'abstractNumId'), 'val'); });
    }
    function numara(p) {
      if (!p.numId || p.numId === '0' || !NUM[p.numId]) return null;
      var L = ABS[NUM[p.numId]] || {}, lv = L[p.ilvl] || { fmt: 'bullet', text: '•', start: 1 }, c = SAY[p.numId] = SAY[p.numId] || [];
      for (var i = 0; i <= p.ilvl; i++) if (c[i] == null) c[i] = (L[i] ? L[i].start : 1) - 1;
      c[p.ilvl]++; c.length = p.ilvl + 1;
      var t = lv.fmt === 'bullet' ? madde(lv.text) || '•' : lv.text.replace(/%(\d)/g, function (m, d) { var k = +d - 1; return numBicim(c[k] != null ? c[k] : 1, L[k] ? L[k].fmt : 'decimal'); });
      return { t: t, indL: lv.indL, hang: lv.hang };
    }
    function fontAd(f) { return f === '@minor' ? minor : f === '@major' ? major : f || minor; }
    function satirCarpan(f) { return /calibri|cambria|aptos/i.test(f) ? 1.22 : /arial|verdana|tahoma|segoe/i.test(f) ? 1.15 : 1.15; }
    function rCss(o) {
      var f = fontAd(o.font).replace(/['"<>&]/g, ''), s = 'font-family:\'' + f + '\',' + (/times|cambria|georgia|garamond|book/i.test(f) ? 'serif' : 'Calibri,Arial,sans-serif') + ';font-size:' + ((o.sz || 20) / 2) * (o.va && o.va !== 'baseline' ? 0.65 : 1) + 'pt;';
      if (o.b) s += 'font-weight:700;'; if (o.i) s += 'font-style:italic;';
      var d = []; if (o.u) d.push('underline'); if (o.strike) d.push('line-through'); if (d.length) s += 'text-decoration:' + d.join(' ') + ';';
      if (o.color) s += 'color:' + o.color + ';'; if (o.caps) s += 'text-transform:uppercase;'; if (o.smallCaps) s += 'font-variant:small-caps;';
      if (o.hl && VURGU[o.hl]) s += 'background:' + VURGU[o.hl] + ';'; else if (o.shd) s += 'background:' + o.shd + ';';
      if (o.va === 'superscript') s += 'vertical-align:super;'; else if (o.va === 'subscript') s += 'vertical-align:sub;';
      return s;
    }
    async function resim(rid, w, h) {
      var t = rels[rid]; if (!t) return '';
      var yol = t.indexOf('/') === 0 ? t.slice(1) : 'word/' + t.replace(/^\.\//, ''), f = z.file(yol); if (!f) return '';
      var ext = (yol.match(/\.(\w+)$/) || [])[1] || 'png', mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml' }[ext.toLowerCase()] || 'image/png';
      if (/emf|wmf/i.test(ext)) return '';
      return '<img src="data:' + mime + ';base64,' + (await f.async('base64')) + '" style="width:' + Math.round(w) + 'px;height:' + Math.round(h) + 'px;vertical-align:bottom"/>';
    }
    // run içeriği (metin, sekme, satır/sayfa sonu, resim, metin kutusu)
    async function runIc(r, ro, parca) {
      var css = rCss(ro), out = '';
      if (ro.vanish) return;
      for (var k = r.firstElementChild; k; k = k.nextElementSibling) {
        var n = k.localName;
        if (n === 't') out += he(k.textContent);
        else if (n === 'tab') out += '\t';
        else if (n === 'noBreakHyphen') out += '‑';
        else if (n === 'sym') { var ch = A(k, 'char'); if (ch) out += madde(String.fromCharCode(parseInt(ch, 16))); }
        else if (n === 'br' || n === 'cr') { if (A(k, 'type') === 'page') { if (out) parca.ekle('<span style="' + css + '">' + out + '</span>'); out = ''; parca.kes(); } else out += '<br/>'; }
        else if (n === 'drawing' || n === 'pict' || n === 'AlternateContent' || n === 'object') { if (out) parca.ekle('<span style="' + css + '">' + out + '</span>'); out = ''; parca.ekle(await nesne(k)); }
      }
      if (out) parca.ekle('<span style="' + css + '">' + out + '</span>');
    }
    // çizim / VML / metin kutusu
    async function nesne(k) {
      var tx = k.getElementsByTagName('w:txbxContent')[0];
      var ext = k.getElementsByTagName('wp:extent')[0], w = ext ? +ext.getAttribute('cx') / 9525 : 0, h = ext ? +ext.getAttribute('cy') / 9525 : 0;
      if (tx) { var ic = await bloklarX(tx, {}); return '<div style="display:inline-block;vertical-align:top;' + (w ? 'width:' + Math.round(w) + 'px;' : 'width:100%;') + '">' + ic + '</div>'; }
      var bl = k.getElementsByTagName('a:blip')[0]; if (bl) return await resim(bl.getAttribute('r:embed'), w || 100, h || 100);
      var vi = k.getElementsByTagName('v:imagedata')[0]; if (vi) { var shp = vi.parentNode, st = (shp && shp.getAttribute('style')) || '', pw = /width:([\d.]+)pt/.exec(st), ph = /height:([\d.]+)pt/.exec(st); return await resim(vi.getAttribute('r:id'), pw ? +pw[1] * 4 / 3 : 100, ph ? +ph[1] * 4 / 3 : 100); }
      return '';
    }
    async function paragraf(p, ctx) {
      var pPr = E(p, 'pPr'), sid = pPr && A(E(pPr, 'pStyle'), 'val') || varsP;
      // Word: tablo stili belge varsayılanının üstüne biner; paragraf stili "Normal" (varsayılan) ise tablo stili onu da ezer
      var po, ro0;
      if (sid === varsP) { po = pOku(pPr, Object.assign(stilP(sid, Object.assign({}, defP)), ctx.tabloP || {})); ro0 = Object.assign(stilR(sid, Object.assign({}, defR)), ctx.tabloR || {}); }
      else { po = pOku(pPr, stilP(sid, Object.assign({}, defP, ctx.tabloP || {}))); ro0 = stilR(sid, Object.assign({}, defR, ctx.tabloR || {})); }
      var markR = rOku(pPr && E(pPr, 'rPr'), ro0);
      var num = numara(po), parcalar = [], cur = '', kesSonra = false, onceKes = !!po.pbb;
      var parca = { ekle: function (h) { cur += h; }, kes: function () { parcalar.push(cur); cur = ''; } };
      async function yuru(el) {
        for (var k = el.firstElementChild; k; k = k.nextElementSibling) {
          var n = k.localName;
          if (n === 'r') { var rPr = E(k, 'rPr'), rs = rPr && A(E(rPr, 'rStyle'), 'val'); await runIc(k, rOku(rPr, rs ? stilR(rs, ro0) : ro0), parca); }
          else if (n === 'hyperlink' || n === 'ins' || n === 'smartTag' || n === 'customXml' || n === 'fldSimple' || n === 'moveTo' || n === 'dir' || n === 'bdo') await yuru(k);
          else if (n === 'sdt') await yuru(E(k, 'sdtContent') || k);
        }
      }
      await yuru(p);
      parcalar.push(cur);
      // bölüm sonu (pPr/sectPr) üst düzeyde bölümlere ayrılırken işlenir (her bölüm kendi sayfa boyu/yönüyle)
      var f = fontAd(markR.font), fs = (markR.sz || 20) / 2;
      var lh = po.lineRule === 'exact' || po.lineRule === 'atLeast' ? (+po.line / 20) + 'pt' : String(((+po.line || 240) / 240) * satirCarpan(f));
      var indL = po.indL != null ? po.indL : num ? num.indL : 0, hang = po.hang != null ? po.hang : num ? num.hang : 0, first = po.first || 0;
      var jc = { center: 'center', right: 'right', end: 'right', both: 'justify', distribute: 'justify' }[po.jc] || 'left';
      var bas = ctx.ilk && ctx.hucre ? 0 : tw(po.before) || 0, son = tw(po.after) || 0;
      var css = 'margin:0;padding:' + bas + 'px ' + (tw(po.indR) || 0) + 'px ' + son + 'px ' + (tw(indL) || 0) + 'px;text-indent:' + ((first ? tw(first) : -(tw(hang) || 0))) + 'px;text-align:' + jc + ';line-height:' + lh + ';white-space:pre-wrap;tab-size:48px;-moz-tab-size:48px;' + rCss(markR) +
        (po.shd ? 'background:' + po.shd + ';' : '') + (po.bdr ? Object.keys(po.bdr).map(function (k) { return 'border-' + k + ':' + po.bdr[k] + ';'; }).join('') : '');
      var no = num ? '<span style="display:inline-block;min-width:' + Math.max(0, tw(hang) || 0) + 'px;text-indent:0">' + he(num.t) + '\t</span>' : '';
      var html = parcalar.map(function (ic, i) { return (i ? '<div class="sayfa-kes"></div>' : '') + '<div class="dp" style="' + css + '">' + (i ? '' : no) + (ic.replace(/<[^>]+>/g, '').replace(/​/g, '') || /<img|<div/.test(ic) ? ic : '​') + '</div>'; }).join('');
      return (onceKes ? '<div class="sayfa-kes"></div>' : '') + html + (kesSonra ? '<div class="sayfa-kes"></div>' : '');
    }
    async function tablo(t, ctx) {
      var tp = E(t, 'tblPr'), sid = tp && A(E(tp, 'tblStyle'), 'val'), stp = sid ? stilTbl(sid) : null;
      var tStil = sid ? stilZinciri(sid) : [], tabloP = {}, tabloR = {};
      tStil.forEach(function (s) { tabloP = pOku(s.pPr, tabloP); tabloR = rOku(s.rPr, tabloR); });
      var tb = (tp && E(tp, 'tblBorders')) || (stp && E(stp, 'tblBorders')), B = {};
      ['top', 'left', 'bottom', 'right', 'insideH', 'insideV', 'start', 'end'].forEach(function (k) { var e = tb && E(tb, k); if (e) B[k] = cizgi(e); });
      B.left = B.left || B.start; B.right = B.right || B.end;
      var mar = (tp && E(tp, 'tblCellMar')) || (stp && E(stp, 'tblCellMar')), ml = 7.2, mr = 7.2, mt = 0, mb = 0;
      if (mar) { var q = function (k, d) { var e = E(mar, k); return e && A(e, 'w') != null ? tw(A(e, 'w')) : d; }; ml = q('left', q('start', ml)); mr = q('right', q('end', mr)); mt = q('top', 0); mb = q('bottom', 0); }
      var grid = EE(E(t, 'tblGrid'), 'gridCol').map(function (g) { return tw(A(g, 'w')) || 0; }), top = grid.reduce(function (a, b) { return a + b; }, 0);
      var jc = tp && A(E(tp, 'jc'), 'val'), ind = tp && tw(A(E(tp, 'tblInd'), 'w'));
      var satirlar = EE(t, 'tr'), M = [];
      satirlar.forEach(function (tr, ri) {
        var trPr = E(tr, 'trPr'), col = +(trPr && A(E(trPr, 'gridBefore'), 'val') || 0), L = [];
        if (col) L.push({ bos: true, col: 0, cs: col });
        var hcs = EE(tr, 'tc'); EE(tr, 'sdt').forEach(function (s) { hcs = hcs.concat(EE(E(s, 'sdtContent'), 'tc')); });
        hcs.forEach(function (tc) {
          var pr = E(tc, 'tcPr'), cs = +(pr && A(E(pr, 'gridSpan'), 'val') || 1), vm = pr && E(pr, 'vMerge'), h = { tc: tc, pr: pr, col: col, cs: cs, rs: 1 };
          if (vm && A(vm, 'val') !== 'restart') { h.devam = true; for (var u = ri - 1; u >= 0; u--) { var o = M[u].filter(function (x) { return x.col === col && !x.devam && !x.bos; })[0]; if (o) { o.rs++; break; } } }
          L.push(h); col += cs;
        });
        M.push(L);
      });
      var son = satirlar.length - 1, html = '<table style="border-collapse:collapse;table-layout:fixed;width:' + Math.round(top) + 'px;' + (jc === 'center' ? 'margin-left:auto;margin-right:auto;' : ind ? 'margin-left:' + ind + 'px;' : '') + '"><colgroup>' + grid.map(function (g) { return '<col style="width:' + g + 'px"/>'; }).join('') + '</colgroup>';
      for (var ri = 0; ri < satirlar.length; ri++) {
        var trPr = E(satirlar[ri], 'trPr'), th = trPr && E(trPr, 'trHeight'), hh = th ? tw(A(th, 'val')) : 0;
        html += '<tr' + (hh ? ' style="height:' + hh + 'px"' : '') + '>';
        for (var ci = 0; ci < M[ri].length; ci++) {
          var h = M[ri][ci]; if (h.devam) continue;
          if (h.bos) { html += '<td colspan="' + h.cs + '" style="border:none"></td>'; continue; }
          var pr = h.pr, cb = pr && E(pr, 'tcBorders'), son2 = h.col + h.cs >= grid.length, alt = ri + h.rs - 1 >= son;
          function kenar(k, ic, dis) { var e = cb && (E(cb, k) || (k === 'left' && E(cb, 'start')) || (k === 'right' && E(cb, 'end'))); if (e) return cizgi(e); return (dis ? B[ic[1]] : B[ic[0]]) || 'none'; }
          var css = 'border-top:' + kenar('top', ['insideH', 'top'], ri === 0) + ';border-bottom:' + kenar('bottom', ['insideH', 'bottom'], alt) + ';border-left:' + kenar('left', ['insideV', 'left'], h.col === 0) + ';border-right:' + kenar('right', ['insideV', 'right'], son2) + ';';
          var sh = pr && E(pr, 'shd'); if (sh && A(sh, 'fill') && A(sh, 'fill') !== 'auto') css += 'background:#' + A(sh, 'fill') + ';';
          var va = pr && A(E(pr, 'vAlign'), 'val'); css += 'vertical-align:' + (va === 'center' ? 'middle' : va === 'bottom' ? 'bottom' : 'top') + ';';
          var tm = pr && E(pr, 'tcMar'), pl = ml, prr = mr; if (tm) { var e1 = E(tm, 'left') || E(tm, 'start'), e2 = E(tm, 'right') || E(tm, 'end'); if (e1) pl = tw(A(e1, 'w')); if (e2) prr = tw(A(e2, 'w')); }
          css += 'padding:' + mt + 'px ' + prr + 'px ' + mb + 'px ' + pl + 'px;overflow:hidden;';
          var td = pr && A(E(pr, 'textDirection'), 'val'), ic = await bloklarX(h.tc, { hucre: true, tabloP: tabloP, tabloR: tabloR });
          if (td === 'btLr') ic = '<div style="writing-mode:vertical-rl;transform:rotate(180deg);margin:0 auto">' + ic + '</div>';
          else if (td === 'tbRl' || td === 'tbRlV') ic = '<div style="writing-mode:vertical-rl;margin:0 auto">' + ic + '</div>';
          html += '<td' + (h.cs > 1 ? ' colspan="' + h.cs + '"' : '') + (h.rs > 1 ? ' rowspan="' + h.rs + '"' : '') + ' style="' + css + '">' + ic + '</td>';
        }
        html += '</tr>';
      }
      return html + '</table>';
    }
    async function bloklarX(kap, ctx) {
      var out = '', ilk = true;
      for (var k = kap.firstElementChild; k; k = k.nextElementSibling) {
        var n = k.localName;
        if (n === 'p') { out += await paragraf(k, Object.assign({}, ctx, { ilk: ilk })); ilk = false; }
        else if (n === 'tbl') { out += await tablo(k, ctx); ilk = false; }
        else if (n === 'sdt') out += await bloklarX(E(k, 'sdtContent') || k, ctx);
        else if (n === 'customXml') out += await bloklarX(k, ctx);
      }
      return out;
    }
    // bölümler: paragraf içindeki sectPr bir bölümü bitirir (kendi sayfa boyu/yönü/kenarı); gövdenin sectPr'ı son bölüm
    function sayfaAl(sp) {
      var ps = sp && E(sp, 'pgSz'), pm = sp && E(sp, 'pgMar');
      function pmA(k, d) { var v = pm && A(pm, k); return v == null || v === '' ? d : Math.abs(tw(v)); }
      return { w: (ps && tw(A(ps, 'w'))) || A4.w, h: (ps && tw(A(ps, 'h'))) || A4.h, m: { t: pmA('top', 96), r: pmA('right', 96), b: pmA('bottom', 96), l: pmA('left', 96) }, ustY: pmA('header', 48), altY: pmA('footer', 48) };
    }
    async function bilgi(sp, tur) {
      if (!sp) return null;
      var L = EE(sp, tur + 'Reference'); if (!L.length) return null; // yoksa önceki bölümünki sürer
      var ref = L.filter(function (r) { return A(r, 'type') === 'default'; })[0] || L[0];
      var t = rels[ref.getAttribute('r:id')]; if (!t) return '';
      var x = await oku('word/' + t.replace(/^\//, '')); if (!x) return '';
      var hd = ayr(x).documentElement; SAY = {}; return await bloklarX(hd, {});
    }
    var bolumler = [], cur = '', ilk = true;
    async function bolumBitir(sp) {
      var o = bolumler[bolumler.length - 1], u = await bilgi(sp, 'header'), a = await bilgi(sp, 'footer');
      bolumler.push({ html: cur, sayfa: sayfaAl(sp), ust: u == null ? (o ? o.ust : '') : u, alt: a == null ? (o ? o.alt : '') : a }); cur = '';
    }
    for (var k = body.firstElementChild; k; k = k.nextElementSibling) {
      var n = k.localName;
      if (n === 'p') {
        cur += await paragraf(k, { ilk: ilk }); ilk = false;
        var pp = E(k, 'pPr'), ss = pp && E(pp, 'sectPr');
        if (ss) {
          // sonraki bölüm "continuous" ise sayfa kesilmez: Word aynı sayfada sürdürür (boyut aynıysa birleştir)
          await bolumBitir(ss);
        }
      }
      else if (n === 'tbl') { cur += await tablo(k, {}); ilk = false; }
      else if (n === 'sdt') cur += await bloklarX(E(k, 'sdtContent') || k, {});
      else if (n === 'customXml') cur += await bloklarX(k, {});
    }
    var spSon = E(body, 'sectPr'); await bolumBitir(spSon);
    // continuous bölüm: önceki bölümle aynı sayfa boyundaysa ona eklenir
    var tipler = []; for (var k2 = body.firstElementChild; k2; k2 = k2.nextElementSibling) { var p2 = k2.localName === 'p' && E(k2, 'pPr'), s2 = p2 && E(p2, 'sectPr'); if (s2) tipler.push(A(E(s2, 'type'), 'val')); }
    tipler.push(spSon ? A(E(spSon, 'type'), 'val') : null);
    var birlesik = [];
    bolumler.forEach(function (b, i) {
      var o = birlesik[birlesik.length - 1];
      if (o && tipler[i] === 'continuous' && o.sayfa.w === b.sayfa.w && o.sayfa.h === b.sayfa.h) o.html += b.html;
      else birlesik.push(b);
    });
    birlesik = birlesik.filter(function (b, i) { return i === birlesik.length - 1 || b.html.replace(/<[^>]+>|​/g, '').trim() || /<img|<table/.test(b.html); });
    var s0 = birlesik[birlesik.length - 1];
    return { bolumler: birlesik, html: birlesik.map(function (b) { return b.html; }).join('<div class="sayfa-kes"></div>'), ust: s0.ust, alt: s0.alt, sayfa: s0.sayfa };
  }
  function doluMu(h) { return !!(h && (h.replace(/<[^>]+>|​/g, '').trim() || /<img/.test(h))); }
  /* ================= FAZ 19: Word → PDF, eski sitenin çalışan yolu (office.js, git 328eec6) =================
     docx-preview Word'ü kendi sayfa/bölüm kurallarıyla (Word'ün kaydettiği sayfa sonları, bölüm sonları, sayfa boyu/yönü,
     üst/alt bilgi) <section> sayfalarına böler; her sayfa html2canvas ile resme çevrilir, sabit A4 (bölümün kendi boyu) olarak
     PDF'e yazılır. Sayfadan taşan bölüm satır/paragraf altlarından kesilir (yazı ortadan bölünmez); içeriksiz sayfa atlanır.
     Kütüphaneler yalnız PDF istenince jsdelivr'den yüklenir (eski sitede de oradandı); yüklenemezse FAZ 15 motoru. */
  var CDN_DP = 'https://cdn.jsdelivr.net/npm/docx-preview@0.3.6/dist/docx-preview.min.js', CDN_H2C = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js', BETIK = {};
  function betik(u, hazir) {
    if (hazir()) return Promise.resolve();
    return BETIK[u] || (BETIK[u] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = u; s.async = true;
      s.onload = function () { hazir() ? ok() : no(new Error('PDF aracı yüklenemedi')); };
      s.onerror = function () { delete BETIK[u]; s.remove(); no(new Error('PDF aracı yüklenemedi (internet bağlantısı?)')); };
      document.head.appendChild(s);
    }));
  }
  function pdfAraclari() { return Promise.all([betik(CDN_DP, function () { return root.docx && root.docx.renderAsync; }), betik(CDN_H2C, function () { return root.html2canvas; })]); }
  /* PDF'e giden kopya (Word çıktısına dokunulmaz):
     - FAZ 21: sayfa başında → sayfa sonu, art arda olanlar teke
     - yüzen tablo (tblpPr): docx-preview yanına yazı akıtıyordu (rehberlik aylık raporunda imza satırı tablonun sağında harf harf) → akış içi tablo
     - üst/alt bilgideki SAYFA alanı: docx-preview her sayfaya aynı sayıyı yazıyordu → yer tutucu, çizerken gerçek sayfa no */
  var SNO = '#SAYFA#';
  function alanSayfa(x) {
    x = x.replace(/<w:fldSimple\b[^>]*w:instr="\s*PAGE\b[^"]*"[^>]*>[\s\S]*?<\/w:fldSimple>/g, '<w:r><w:t>' + SNO + '</w:t></w:r>');
    return x.replace(/<w:r\b(?:(?!<\/w:r>)[\s\S])*?<w:fldChar w:fldCharType="begin"\/>[\s\S]*?<w:fldChar w:fldCharType="end"\/>\s*<\/w:r>/g, function (m) {
      var ins = (m.match(/<w:instrText\b[^>]*>([^<]*)<\/w:instrText>/g) || []).map(function (s) { return s.replace(/<[^>]+>/g, ''); }).join('').trim();
      if (!/^PAGE\b/.test(ins) || (m.match(/fldCharType="begin"/g) || []).length > 1) return m;
      var rp = (/<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>/.exec(m.slice(m.lastIndexOf('fldCharType="separate"'))) || [''])[0];
      return '<w:r>' + rp + '<w:t>' + SNO + '</w:t></w:r>';
    });
  }
  /* 2026-12-26: kenar boşluğundan taşan tablo (rehberlik yıllık planı: 10632 twip genişlik, tblInd -601, yazı alanı 9072).
     Word tabloyu sayfanın kenarlarına taşırır; docx-preview eksi girintiyi yok sayıp tabloyu sağdan kesiyordu.
     PDF kopyasında sol/sağ kenar boşluğu tablo sığacak kadar daraltılır, tablo girintisi sıfırlanır (tablo genişliği Word'dekiyle aynı). */
  function genisTablo(y) {
    var sp = /<w:sectPr\b[\s\S]*?<\/w:sectPr>/g.exec(y); if (!sp || (y.match(/<w:sectPr\b/g) || []).length > 1) return y;
    var pg = /<w:pgSz\b[^>]*w:w="(\d+)"/.exec(sp[0]), ml = /<w:pgMar\b[^>]*w:left="(\d+)"/.exec(sp[0]), mr = /<w:pgMar\b[^>]*w:right="(\d+)"/.exec(sp[0]);
    if (!pg || !ml || !mr) return y;
    var PW = +pg[1], TW = PW - ml[1] - mr[1], W = 0;
    var re =/<w:tblPr>([\s\S]*?)<\/w:tblPr>\s*<w:tblGrid>([\s\S]*?)<\/w:tblGrid>/g, m;
    while ((m = re.exec(y))) { var g = (m[2].match(/w:w="(\d+)"/g) || []).reduce(function (a, s) { return a + +s.replace(/\D/g, ''); }, 0), tw = /<w:tblW w:w="(\d+)" w:type="dxa"/.exec(m[1]); W = Math.max(W, g, tw ? +tw[1] : 0); }
    if (!(W > TW + 20) || W > PW - 300) return y;
    var yeni = Math.floor((PW - W) / 2) - 20;
    y = y.replace(/<w:tblInd w:w="-\d+" w:type="dxa"\/>/g, '<w:tblInd w:w="0" w:type="dxa"/>');
    return y.replace(sp[0], sp[0].replace(/(<w:pgMar\b[^>]*w:left=")\d+/, '$1' + yeni).replace(/(<w:pgMar\b[^>]*w:right=")\d+/, '$1' + yeni));
  }
  async function docxTemizle(bytes) {
    var T = F.evrakDocx && (F.evrakDocx.pdfKirilma || F.evrakDocx.sayfaSonuTemizle), Z = root.JSZip;
    if (!Z) return bytes;
    try {
      var z = await Z.loadAsync(bytes), f = z.file('word/document.xml'); if (!f) return bytes; var x = await f.async('string'), y = T ? T(x) : x, deg = false;
      y = y.replace(/<w:tblpPr\b[^>]*\/>/g, '');
      y = genisTablo(y);
      if (y !== x) { z.file('word/document.xml', y); deg = true; }
      var ad = Object.keys(z.files).filter(function (n) { return /^word\/(header|footer)\d*\.xml$/.test(n); });
      for (var i = 0; i < ad.length; i++) { var h = await z.file(ad[i]).async('string'), h2 = alanSayfa(h); if (h2 !== h) { z.file(ad[i], h2); deg = true; } }
      return deg ? await z.generateAsync({ type: 'uint8array' }) : bytes;
    } catch (e) { return bytes; }
  }
  // çizilecek alandaki sayfa no yer tutucuları (ilk seferde span'a sarılır, sonra her sayfada yeniden yazılır)
  function sayfaNoYaz(el, n) {
    var w = el.ownerDocument.createTreeWalker(el, 4), t, L = [];
    while ((t = w.nextNode())) if (t.nodeValue.indexOf(SNO) >= 0) L.push(t);
    L.forEach(function (t) { var p = t.parentNode, parca = t.nodeValue.split(SNO); for (var i = 0; i < parca.length; i++) { if (i) { var s = el.ownerDocument.createElement('span'); s.className = 'pdf-sno'; p.insertBefore(s, t); } if (parca[i]) p.insertBefore(el.ownerDocument.createTextNode(parca[i]), t); } p.removeChild(t); });
    Array.prototype.forEach.call(el.querySelectorAll('.pdf-sno'), function (s) { s.textContent = String(n); });
  }
  function sayfaBos(sec) { var b = sec.querySelector('article') || sec; return !b.textContent.replace(/[\s​ ]/g, '') && !b.querySelector('img, svg, canvas, table'); }
  function ptPx(v, yedek) { var m = /([\d.]+)\s*(pt|px)?/.exec(v || ''); if (!m) return yedek; return m[2] === 'px' ? +m[1] : +m[1] * 96 / 72; }
  // sayfadan taşan bölümün kesim yerleri: satır, paragraf, tablo, resim altları (bölüm üstüne göre px)
  /* ad: bolumKesimler (eskiden 'kesimler'di ve aynı kapsamdaki ekran alanı kesimler(ic, toplam, sayfaH)'i eziyordu → ekran PDF'i sayfalara bölünemiyordu) */
  function bolumKesimler(sec) {
    var r0 = sec.getBoundingClientRect().top, out = [];
    Array.prototype.forEach.call(sec.querySelectorAll('article p, article tr, article > table, article img, article > div, article li, article h1, article h2, article h3'), function (e) {
      if (e.closest('tr') && e.tagName !== 'TR') return; // hücre içindeki paragraf satırı bölmesin
      var b = e.getBoundingClientRect(); if (b.height > 0) out.push(Math.round(b.bottom - r0));
    });
    var B = imzaBloklari(sec, r0); // FAZ 21: imza bloğunun içinden kesilmez ("UYGUNDUR" bir sayfada, "Okul Müdürü" ötekinde kalmasın)
    return out.sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return (!i || v !== a[i - 1]) && !B.some(function (r) { return v > r[0] + 1 && v < r[1] - 1; }); });
  }
  // FAZ 21: birlikte kalacak aralıklar [üst, alt] (bölüm üstüne göre px): UYGUNDUR → müdür adı/unvanı; imza unvanı + üstündeki ad/tarih satırları; küçük imza tabloları
  var IMZA_UNVAN = /(müdürü|müdür\s*yardımcısı|müdür\s*yrd\.?|danışman\s+öğretmen|rehber\s+öğretmen|zümre\s+başkanı|sınıf\s+öğretmeni|öğretmeni|başkanı|üyesi|sekreter|sayman|veli)\s*$/i;
  function baslikMi(e, t) {
    if (!t || t.length > 100 || /[.,;]$/.test(t) || (t.match(/[A-Za-zÇĞİÖŞÜçğıöşü]/g) || []).length < 3) return false;
    if (t === t.toLocaleUpperCase('tr')) return true;
    var sp = Array.prototype.filter.call(e.querySelectorAll('span'), function (s) { return !s.children.length && s.textContent.trim(); });
    return (sp.length ? sp : [e]).every(function (s) { return +gcs(s).fontWeight >= 600; });
  }
  function imzaBloklari(sec, r0) {
    var els = Array.prototype.filter.call(sec.querySelectorAll('article p, article table'), function (e) { return e.tagName === 'TABLE' ? !e.parentElement.closest('table') : !e.closest('table'); });
    var kutu = function (e) { var b = e.getBoundingClientRect(); return [Math.round(b.top - r0), Math.round(b.bottom - r0)]; };
    var yazi = function (e) { return (e.textContent || '').replace(/[\s\u200b\u00a0]+/g, ' ').trim(); };
    var H = sec.offsetWidth > 1000 ? 794 : 1123, out = [];
    els.forEach(function (e, i) {
      var t = yazi(e);
      if (e.tagName === 'TABLE') {
        var k = kutu(e); if (k[1] - k[0] < H * 0.35 && t.length < 600 && /müdür|öğretmen|başkan|danışman|imza|uygundur/i.test(t)) out.push(k);
        return;
      }
      if (!t || t.length > 90) return;
      var bas = -1, son = -1;
      if (/UYGUNDUR|ONAYLANMIŞTIR|^OLUR$/i.test(t)) { // aşağıya doğru müdür satırına kadar
        bas = i; son = i; for (var j = i + 1, n = 0; j < els.length && n < 6; j++) { var tj = yazi(els[j]); if (!tj) continue; n++; if (els[j].tagName === 'TABLE' || tj.length > 90) break; son = j; if (/müdür/i.test(tj)) break; }
        for (var u = i - 1; u >= 0; u--) { var tu = yazi(els[u]); if (!tu) continue; if (els[u].tagName !== 'TABLE' && tu.length < 40 && /\d{2,4}\s*$|\.{2,}\s*\/|\/\s*20\d\d/.test(tu)) bas = u; break; } // üstündeki tarih satırı
      } else if (IMZA_UNVAN.test(t)) { // unvan + üstündeki en çok 2 kısa satır (ad, tarih/imza)
        son = i; bas = i; for (var u2 = i - 1, n2 = 0; u2 >= 0 && n2 < 2; u2--) { var tu2 = yazi(els[u2]); if (!tu2) continue; if (els[u2].tagName === 'TABLE' || tu2.length > 60) break; bas = u2; n2++; }
      }
      var sonTablo = false; for (var s1 = i + 1; s1 < els.length; s1++) { if (!yazi(els[s1])) continue; sonTablo = els[s1].tagName === 'TABLE'; break; }
      var maddeBas = sonTablo && t.length <= 100 && !/[.,;]$/.test(t); /* KURAL 6: tablodan önceki madde/başlık satırı tabloyla birlikte */
      if (bas < 0 && (baslikMi(e, t) || maddeBas)) { // başlık sonrakinin ilk satırıyla birlikte (Word'deki "sonrakiyle birlikte"): sayfa sonunda yalnız kalmasın
        for (var s2 = i + 1; s2 < els.length; s2++) { var n3 = els[s2]; if (!yazi(n3)) continue;
          var bk = kutu(e), nk = n3.tagName === 'TABLE' ? kutu(n3.querySelector('tr') || n3) : kutu(n3), alt2 = Math.min(nk[1], nk[0] + 48);
          if (alt2 - bk[0] > 0 && alt2 - bk[0] < H * 0.3) out.push([bk[0], alt2]); break; }
        return;
      }
      if (bas < 0 || son < 0) return;
      var a = kutu(els[bas])[0], b = kutu(els[son])[1]; if (b - a > 0 && b - a < H * 0.4) out.push([a, b]);
    });
    return out;
  }
  // FAZ 21: çizilen sayfada içerik var mı (alt bilgi şeridi hariç); bembeyaz sayfa PDF'e eklenmez
  function tuvalBos(c, altPay) {
    try {
      // tam çözünürlükte (küçültünce tek harflik sayfa beyaz görünür), 2 pikselde bir
      var ch = Math.max(1, c.height - Math.round(c.height * (altPay || 0))), d = c.getContext('2d').getImageData(0, 0, c.width, ch).data, W4 = c.width * 4;
      for (var y = 0; y < ch; y += 2) for (var i = y * W4; i < (y + 1) * W4; i += 8) if (d[i] < 200 || d[i + 1] < 200 || d[i + 2] < 200) return false;
      return true;
    } catch (e) { return false; }
  }
  // html2canvas her çağrıda belgeyi kopyalar: hedef sayfa dışındaki her şey (site, diğer Word sayfaları) kopyaya alınmaz → hızlı
  // bölümdeki son görünür içeriğin altı (sondaki boş paragraflar ayrı boş sayfa açmasın)
  function icerikSon(sec) {
    var r0 = sec.getBoundingClientRect().top, m = 0;
    Array.prototype.forEach.call(sec.querySelectorAll('article p, article tr, article img, article table, article li, article h1, article h2, article h3'), function (e) {
      if (!e.textContent.replace(/[\s​ ]/g, '') && !e.querySelector('img, svg') && e.tagName !== 'IMG') return;
      var b = e.getBoundingClientRect(); if (b.height > 0) m = Math.max(m, b.bottom - r0);
    });
    return Math.round(m);
  }
  // html2canvas yazı yönünü (writing-mode) desteklemez: dikey hücre yazısı döndürülmüş yatay yazıya çevrilir (btLr: -90°, tbRl: 90°)
  function dikeyDuzelt(sec) {
    Array.prototype.forEach.call(sec.querySelectorAll('td, th, p, div'), function (el) {
      var cs = gcs(el); if (!/^(vertical|sideways)/.test(cs.writingMode)) return;
      if (el.parentElement && /^(vertical|sideways)/.test(gcs(el.parentElement).writingMode)) return;
      var ters = /^matrix\(-1/.test(cs.transform) || cs.writingMode === 'sideways-lr', hucre = /^T[DH]$/.test(el.tagName);
      var pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, ptp = parseFloat(cs.paddingTop) || 0, pbt = parseFloat(cs.paddingBottom) || 0;
      var w = Math.max(8, el.clientWidth - pl - pr), h = Math.max(8, el.clientHeight - ptp - pbt);
      var kut = document.createElement('div'), ic2 = document.createElement('div');
      while (el.firstChild) ic2.appendChild(el.firstChild);
      el.style.writingMode = 'horizontal-tb'; el.style.transform = 'none'; if (hucre) el.style.height = el.clientHeight + 'px';
      kut.style.cssText = 'position:relative;width:' + w + 'px;height:' + h + 'px;overflow:visible;';
      ic2.style.cssText = 'position:absolute;left:50%;top:50%;width:' + h + 'px;text-align:center;transform:translate(-50%,-50%) rotate(' + (ters ? -90 : 90) + 'deg);';
      kut.appendChild(ic2); el.appendChild(kut);
    });
  }
  // alt bilgi Word'de alt kenar boşluğundadır; docx-preview akışa koyar → bölüm altına sabitlenir (sayfa boyu hesabını şişirmez)
  function altBilgiSabitle(sec) {
    var fo = sec.querySelector(':scope > footer'); if (!fo || !fo.textContent.replace(/[\s​ ]/g, '') && !fo.querySelector('img')) { if (fo) fo.style.display = 'none'; return null; }
    var cs = gcs(sec); sec.style.position = 'relative';
    fo.style.cssText += ';position:absolute;left:' + cs.paddingLeft + ';right:' + cs.paddingRight + ';bottom:' + Math.max(4, ((parseFloat(cs.paddingBottom) || 48) - fo.offsetHeight) / 2) + 'px;margin:0;';
    return fo;
  }
  function gcs(e) { return (e.ownerDocument.defaultView || root).getComputedStyle(e); }
  async function cizH2c(el, olcek, w, h) {
    var ic = el.ownerDocument.getElementById('pdfIc');
    return root.html2canvas(el, { scale: olcek, backgroundColor: '#ffffff', logging: false, useCORS: true, width: w, height: h, windowWidth: Math.max(w + 40, 1200), scrollX: 0, scrollY: 0, imageTimeout: 8000,
      ignoreElements: function (n) {
        if (n === el || n.contains(el) || el.contains(n)) return false;
        return !!(ic && ic.contains(n) && (n.matches('section.docx') || (n.parentNode === ic && n.tagName === 'DIV'))); // diğer sayfalar
      } });
  }
  /* Numaralı listeler: docx-preview "1-", "a." gibi numaraları CSS sayacıyla (::before counter()) çizer; html2canvas
     sayaçları resme aktarmaz → PDF'te numaralar kayboluyor, girintiler kayıyordu (ŞÖK gündem maddeleri).
     Kurallar okunur, sayaçlar belge sırasıyla hesaplanır, numara paragrafın başına gerçek yazı olarak konur. */
  function romen(n, kucuk) { var r = '', d = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; d.forEach(function (x) { while (n >= x[0]) { r += x[1]; n -= x[0]; } }); return kucuk ? r.toLowerCase() : r; }
  function harf(n, buyuk) { var s = ''; while (n > 0) { n--; s = String.fromCharCode(97 + (n % 26)) + s; n = Math.floor(n / 26); } return buyuk ? s.toUpperCase() : s; }
  function sayacBicim(n, t) {
    switch (t) { case 'lower-alpha': case 'lower-latin': return harf(n); case 'upper-alpha': case 'upper-latin': return harf(n, true);
      case 'lower-roman': return romen(n, true); case 'upper-roman': return romen(n); case 'decimal-leading-zero': return (n < 10 ? '0' : '') + n; default: return String(n); }
  }
  function ciftler(s) { var o = [], p = String(s || '').trim().split(/\s+/); for (var i = 0; i < p.length; i++) { if (!p[i] || p[i] === 'none') continue; var ad = p[i], v = /^-?\d+$/.test(p[i + 1] || '') ? +p[++i] : null; o.push([ad, v]); } return o; }
  function cssMetin(s) { return s.replace(/\\([0-9a-fA-F]{1,6})\s?/g, function (m, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/\\(.)/g, '$1'); }
  // numbering.xml: numId → abstractNumId (docx-preview kuralları abstract numarasıyla, paragraf sınıfını numId ile yazıyor)
  // numbering.xml'den liste tanımları: docx-preview bazı listelere (lvlOverride'lı w:num gibi) hiç kural üretmiyor → numara ve girinti buradan
  var NUM_FMT = { decimal: 'decimal', lowerLetter: 'lower-alpha', upperLetter: 'upper-alpha', lowerRoman: 'lower-roman', upperRoman: 'upper-roman', decimalZero: 'decimal-leading-zero' };
  async function numBilgi(bytes) {
    var B = { num: {}, abs: {}, baglam: [] };
    try {
      var z = await root.JSZip.loadAsync(bytes), f = z.file('word/numbering.xml'); if (!f) return B;
      var d = new DOMParser().parseFromString(await f.async('string'), 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      var at = function (e, ad) { return e ? (e.getAttributeNS(W, ad) || e.getAttribute('w:' + ad)) : null; }, bir = function (e, ad) { return e ? e.getElementsByTagNameNS(W, ad)[0] || null : null; };
      Array.prototype.forEach.call(d.getElementsByTagNameNS(W, 'abstractNum'), function (a) {
        var L = {};
        Array.prototype.forEach.call(a.getElementsByTagNameNS(W, 'lvl'), function (v) {
          var ind = bir(v, 'ind'), b = bir(bir(v, 'rPr'), 'b');
          L[at(v, 'ilvl')] = { start: +(at(bir(v, 'start'), 'val') || 1), fmt: at(bir(v, 'numFmt'), 'val') || 'decimal', text: at(bir(v, 'lvlText'), 'val') || '',
            left: +(at(ind, 'left') || at(ind, 'start') || 0), hang: +(at(ind, 'hanging') || 0), bold: !!b && at(b, 'val') !== '0' && at(b, 'val') !== 'false' };
        });
        B.abs[at(a, 'abstractNumId')] = L;
      });
      Array.prototype.forEach.call(d.getElementsByTagNameNS(W, 'num'), function (n) {
        var o = {}; Array.prototype.forEach.call(n.getElementsByTagNameNS(W, 'lvlOverride'), function (v) { var s = bir(v, 'startOverride'); if (s) o[at(v, 'ilvl')] = +at(s, 'val'); });
        B.num[at(n, 'numId')] = { abs: at(bir(n, 'abstractNumId'), 'val'), over: o };
      });
      // contextualSpacing: aynı stildeki art arda paragraflar arasında boşluk yok (Word ayarı; docx-preview uygulamıyor)
      var sf = z.file('word/styles.xml'); if (sf) { var sd = new DOMParser().parseFromString(await sf.async('string'), 'application/xml'); B.baglam = Array.prototype.filter.call(sd.getElementsByTagNameNS(W, 'style'), function (s) { var c = bir(bir(s, 'pPr'), 'contextualSpacing'); return c && at(c, 'val') !== '0' && at(c, 'val') !== 'false'; }).map(function (s) { return 'docx_' + String(at(s, 'styleId') || '').toLowerCase(); }); }
    } catch (e) {}
    return B;
  }
  function numaraYaz(fd, ic, NB) {
    var kur = {}, set = {}, deger = {}, sayac = {}; NB = NB || { num: {}, abs: {} };
    Array.prototype.forEach.call(fd.styleSheets, function (sh) { var rs; try { rs = sh.cssRules; } catch (e) { return; }
      Array.prototype.forEach.call(rs || [], function (r) { if (!r.style) return; var sel = r.selectorText || '', st = r.style;
        if (st.counterReset && st.counterReset !== 'none' && /:root|html|body|docx/.test(sel)) ciftler(st.counterReset).forEach(function (c) { deger[c[0]] = c[1] == null ? 0 : c[1]; });
        var m = /^p\.(docx-num-\d+-\d+)(::?before)?$/.exec(sel); if (!m) return;
        if (m[2]) kur[m[1]] = { icerik: st.content || '', artis: st.counterIncrement || '', fw: st.fontWeight, ff: st.fontFamily, fs: st.fontSize, renk: st.color };
        else if (st.counterSet && st.counterSet !== 'none') set[m[1]] = ciftler(st.counterSet); }); });
    var stl = fd.createElement('style'); stl.textContent = 'p[class*="docx-num-"]::before{content:none !important}'; fd.head.appendChild(stl);
    var gw = fd.defaultView;
    Array.prototype.forEach.call(ic.querySelectorAll('p'), function (p) {
      var cls = Array.prototype.filter.call(p.classList, function (c) { return kur[c] || set[c]; })[0], k = null, yazi = '', sekme = true;
      if (cls) {
        (set[cls] || []).forEach(function (c) { deger[c[0]] = c[1] == null ? 0 : c[1]; });
        k = kur[cls]; if (!k) return;
        ciftler(k.artis).forEach(function (c) { deger[c[0]] = (deger[c[0]] || 0) + (c[1] == null ? 1 : c[1]); });
        var re = /"((?:[^"\\]|\\.)*)"|counter\(\s*([\w-]+)\s*(?:,\s*([\w-]+))?\s*\)/g, mm;
        while ((mm = re.exec(k.icerik))) yazi += mm[2] ? sayacBicim(deger[mm[2]] || 0, mm[3]) : cssMetin(mm[1]);
        sekme = /\t/.test(yazi);
      } else {
        var nm = Array.prototype.map.call(p.classList, function (c) { return /^docx-num-(\d+)-(\d+)$/.exec(c); }).filter(Boolean)[0]; if (!nm) return;
        var nu = NB.num[nm[1]], L = nu && NB.abs[nu.abs], lv = +nm[2], tn = L && L[lv]; if (!tn) return;
        var c = sayac[nm[1]] || (sayac[nm[1]] = []), bas = function (i) { return nu.over[i] != null ? nu.over[i] : (L[i] ? L[i].start : 1); };
        c[lv] = c[lv] == null ? bas(lv) : c[lv] + 1; for (var j = lv + 1; j < 9; j++) c[j] = null;
        yazi = tn.fmt === 'none' ? '' : tn.fmt === 'bullet' ? (!tn.text || /[\uE000-\uF8FF]/.test(tn.text) ? '•' : tn.text)
          : tn.text.replace(/%(\d)/g, function (m, d) { var i = +d - 1; return sayacBicim(c[i] == null ? bas(i) : c[i], NUM_FMT[(L[i] || tn).fmt] || 'decimal'); });
        var ps = p.style; // paragrafın kendi girintisi yoksa listeninki (Word'de de böyle)
        if (!ps.marginLeft && !ps.marginInlineStart && !ps.paddingLeft && !ps.paddingInlineStart) ps.marginLeft = (tn.left / 20) + 'pt';
        if (!ps.textIndent) ps.textIndent = (-tn.hang / 20) + 'pt';
        k = { fw: tn.bold ? 'bold' : '' };
      }
      yazi = yazi.replace(/[\t\s]+$/, '').replace(/\t/g, ' '); if (!yazi) return;
      var ti = parseFloat(gw.getComputedStyle(p).textIndent) || 0, sp = fd.createElement('span');
      sp.textContent = yazi + (ti < 0 && sekme ? '' : '\u00a0');
      sp.style.cssText = 'display:inline-block;text-indent:0;white-space:pre;' + (ti < 0 ? 'min-width:' + (-ti) + 'px;' : '') + (k.fw ? 'font-weight:' + k.fw + ';' : '') + (k.ff ? 'font-family:' + k.ff + ';' : '') + (k.fs ? 'font-size:' + k.fs + ';' : '') + (k.renk ? 'color:' + k.renk + ';' : '');
      p.insertBefore(sp, p.firstChild);
      if (ti < 0 && sp.offsetWidth > -ti + 1) sp.style.paddingRight = '0.3em'; // numara girintiden uzunsa yazıya yapışmasın
    });
    (NB.baglam || []).forEach(function (sc) { if (!/^docx_[\w-]+$/.test(sc)) return; Array.prototype.forEach.call(ic.querySelectorAll('p.' + sc), function (p) { var s = p.nextElementSibling; if (s && s.tagName === 'P' && s.classList.contains(sc)) { p.style.marginBottom = '0'; s.style.marginTop = '0'; } }); });
  }
  /* Satır aralığı: docx-preview Word'ün "tek/1,15/çoklu" aralığını yazı boyunun katı yazar (line-height:1). Word ise bunu yazı tipinin
     doğal satır yüksekliğiyle çarpar (Calibri ≈1,22; Times/Arial ≈1,15). Fark: PDF'te satırlar sık, hücrede son satırın alt
     harfleri çizgiye değiyordu, sayfa kırılımları Word'den farklıydı. Birimsiz satır yükseklikleri yazı tipine göre çarpılır
     (pt ile verilmiş "tam" aralıklara dokunulmaz). */
  function satirAraligi(fd, ic) {
    var gw = fd.defaultView, ilk = ic.querySelector('section.docx p'), ff = ilk ? gw.getComputedStyle(ilk).fontFamily : '';
    var k = /calibri|carlito/i.test(ff) ? 1.22 : /cambria|candara|corbel|constantia|segoe/i.test(ff) ? 1.17 : 1.15;
    var carp = function (v) { return /^\s*[\d.]+\s*$/.test(v || '') ? String(Math.round(parseFloat(v) * k * 1000) / 1000) : null; };
    Array.prototype.forEach.call(fd.styleSheets, function (sh) { var rs; try { rs = sh.cssRules; } catch (e) { return; }
      var degisti = false;
      Array.prototype.forEach.call(rs || [], function (r) { if (r.style && r.style.lineHeight) { var y = carp(r.style.lineHeight); if (y) { r.style.lineHeight = y; degisti = true; } } });
      /* html2canvas belgeyi kopyalarken <style> yazısını kopyalar, CSSOM değişikliğini değil: ölçülen sayfa (aralıklı) ile çizilen sayfa (sık) farklı oluyordu
         → satırlar üst üste biniyor, kesim satırın ortasına düşüyordu. Değişen kurallar <style> yazısına geri yazılır. */
      if (degisti && sh.ownerNode && sh.ownerNode.tagName === 'STYLE') { var tx = Array.prototype.map.call(rs, function (r) { return r.cssText; }).join('\n'); sh.ownerNode.textContent = tx; } });
    Array.prototype.forEach.call(ic.querySelectorAll('[style*="line-height"]'), function (e) { var y = carp(e.style.lineHeight); if (y) e.style.lineHeight = y; });
    /* Word'de satır yüksekliğini satırdaki yazılar belirler; HTML'de paragrafın kendi yazı boyu da ("strut") satırı büyütür.
       docx-preview paragrafa stilin boyunu (ör. 12 pt) verir, yazılar 8 pt olsa da satır 12 pt'lik açılıyordu (tablolar uzuyordu).
       Yazısı olan paragrafın boyu içindeki en büyük yazının boyuna indirilir. */
    Array.prototype.forEach.call(ic.querySelectorAll('section.docx p'), function (p) {
      var pf = parseFloat(gw.getComputedStyle(p).fontSize) || 0, en = 0, w = fd.createTreeWalker(p, 4), t;
      while ((t = w.nextNode())) if (t.nodeValue.replace(/[\s​ ]/g, '')) en = Math.max(en, parseFloat(gw.getComputedStyle(t.parentNode).fontSize) || 0);
      if (en && en < pf - 0.5) p.style.fontSize = en + 'px';
    });
    return k;
  }
  /* Sekmeler: docx-preview sekmeyi "word-spacing" ile genişletilmiş bir boşlukla çizer; html2canvas word-spacing'i
     uygulamaz → PDF'te sekme daralıyor, imzadaki sağ sütun ("Müdür BEY", "Okul Müdürü") sola kayıyordu.
     Ekrandaki gerçek genişlik ölçülüp sekme o genişlikte bir kutuya çevrilir. */
  function sekmeSabitle(ic) {
    var L = Array.prototype.map.call(ic.querySelectorAll('.docx-tab-stop'), function (s) { return [s, s.getBoundingClientRect().width]; });
    L.forEach(function (x) { var s = x[0]; s.style.wordSpacing = '0'; s.style.display = 'inline-block'; s.style.width = Math.max(0, x[1]) + 'px'; s.style.whiteSpace = 'pre'; s.textContent = ''; });
  }
  async function docxPdfBayt(bytes) {
    try { await pdfAraclari(); } catch (e) { console.warn(e.message + ' → yedek PDF motoru'); return docxPdfBaytEski(bytes); }
    bytes = await docxTemizle(bytes); var harita = await numBilgi(bytes);
    // FAZ 19: Word sayfaları ayrı, gizli bir çerçevede (iframe) dizilir: sitenin CSS'i (mobil kuralları dahil) ve ekran genişliği belgeyi etkilemez → masaüstü ve telefonda aynı sayfalar
    var host = document.createElement('iframe'); host.setAttribute('aria-hidden', 'true'); host.tabIndex = -1;
    host.style.cssText = 'position:fixed;left:-30000px;top:0;width:2400px;height:1600px;border:0;visibility:visible;pointer-events:none;'; document.body.appendChild(host);
    var fd = host.contentDocument; fd.open(); fd.write('<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff;color:#000;-webkit-text-size-adjust:100%;text-size-adjust:100%}section.docx tr{text-align:start!important}</style></head><body><div id="pdfIc"></div></body></html>'); fd.close();
    var ic = fd.getElementById('pdfIc');
    var olcek = (root.innerWidth || 1200) < 700 ? 1.6 : 2, tum = [];
    try {
      await root.docx.renderAsync(new Blob([bytes]), ic, ic, { className: 'docx', inWrapper: false, breakPages: true, ignoreLastRenderedPageBreak: true, ignoreWidth: false, ignoreHeight: false, ignoreFonts: false, experimental: true, trimXmlDeclaration: true, useBase64URL: true, renderHeaders: true, renderFooters: true, renderFootnotes: true, renderEndnotes: true });
      if (fd.fonts && fd.fonts.ready) { try { await fd.fonts.ready; } catch (e) {} }
      try { satirAraligi(fd, ic); } catch (e) { console.warn('satır aralığı: ' + e.message); }
      try { numaraYaz(fd, ic, harita); } catch (e) { console.warn('numara: ' + e.message); }
      await bekle(60);
      // docx-preview sekme genişliklerini çizimden yarım saniye kadar sonra hesaplar: hepsi hesaplanana kadar beklenir (en çok 2 sn)
      var tabs = ic.querySelectorAll('.docx-tab-stop');
      for (var tb = 0; tabs.length && tb < 20 && Array.prototype.some.call(tabs, function (s) { return !s.style.wordSpacing; }); tb++) await bekle(100);
      try { sekmeSabitle(ic); } catch (e) { console.warn('sekme: ' + e.message); }
      var secs = Array.prototype.slice.call(ic.querySelectorAll('section.docx'));
      if (!secs.length) throw new Error('Word sayfaları okunamadı');
      for (var i = 0; i < secs.length; i++) {
        var sec = secs[i]; if (sayfaBos(sec)) continue;
        dikeyDuzelt(sec); var alt = altBilgiSabitle(sec);
        var cs = gcs(sec), W = Math.round(sec.offsetWidth), H0 = Math.round(ptPx(sec.style.minHeight || cs.minHeight, W > 1000 ? 794 : 1123));
        // sayfadan geniş tablo/içerik: sayfa genişliğine sığacak kadar küçültülür (sağdan kesilmez); f = küçültme oranı
        var Wc = Math.max(W, Math.ceil(sec.scrollWidth)), f = Wc / W, H = Math.round(H0 * f); if (f > 1) sec.style.width = Wc + 'px';
        var pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0, top = Math.min(Math.round(sec.offsetHeight), icerikSon(sec) + pb + 2);
        var sayfaPt = { ptW: W * 0.75, ptH: H0 * 0.75 };
        if (top <= H + 2) { // tek sayfa: tam sayfa boyunda çiz
          sec.style.height = H + 'px'; sec.style.overflow = 'hidden'; sayfaNoYaz(sec, tum.length + 1);
          var c = await cizH2c(sec, olcek / f, Wc, H); if (tuvalBos(c, pb / H)) continue; tum.push(Object.assign({ jpeg: jpeg(c), pxW: c.width, pxH: c.height }, sayfaPt)); continue;
        }
        if (top <= H * 1.15) { // az taşan sayfa (Word'ün sıkı satır aralığı tek sayfaya sığdırır): eski sitedeki gibi küçültülerek tek sayfa
          sec.style.height = top + 'px'; sec.style.overflow = 'hidden'; sayfaNoYaz(sec, tum.length + 1); if (alt) alt.style.bottom = Math.max(4, (pb - alt.offsetHeight) / 2) + 'px';
          var cc = await cizH2c(sec, olcek / f, Wc, top), sc = H / top, pc = document.createElement('canvas'); pc.width = Math.round(W * olcek); pc.height = Math.round(H0 * olcek);
          var gx = pc.getContext('2d'); gx.fillStyle = '#fff'; gx.fillRect(0, 0, pc.width, pc.height); gx.drawImage(cc, Math.round(pc.width * (1 - sc) / 2), 0, Math.round(pc.width * sc), pc.height);
          tum.push(Object.assign({ jpeg: jpeg(pc), pxW: pc.width, pxH: pc.height }, sayfaPt)); continue;
        }
        // taşan bölüm: kesim yerlerinden sayfalara (ilk sayfa üst boşluğuyla, sonrakiler üst kenar boşluğu bırakılarak); alt bilgi her sayfanın altında
        var K = bolumKesimler(sec), son = top - pb, bas = 0, k = 0;
        while (bas < son - 2 && k < 200) {
          var ust = k ? pt : 0, avail = H - pb - ust, sinir = bas + avail, e = 0, s = 1;
          K.forEach(function (v) { if (v > bas + 4 && v <= sinir) e = v; });
          if (!e) e = Math.min(sinir, son);
          if (sinir >= son) e = son;
          else { /* KURAL 6: yalnız bir-iki satırlık kuyruk sonraki sayfaya taşacaksa bu sayfa en çok %8 küçültülerek sığdırılır */
            var uz = bas + avail * 1.08, ext = 0;
            if (son <= uz) ext = son; else K.forEach(function (v) { if (!ext && v > sinir && v <= uz) ext = v; });
            if (ext && e > bas + 4 && ext - e <= 80) { e = ext; s = avail / (e - bas); var hk = root.FEN && root.FEN.indir && root.FEN.indir._olcek; if (hk) hk.push(+s.toFixed(3)); }
          }
          var hk2 = root.FEN && root.FEN.indir && root.FEN.indir._kes; if (hk2) hk2.push({ bas: bas, e: e, sinir: sinir, son: son, K: K.slice(), tr: Array.prototype.map.call(sec.querySelectorAll('tr'), function (r) { var b = r.getBoundingClientRect(), r0 = sec.getBoundingClientRect().top; return [Math.round(b.top - r0), Math.round(b.bottom - r0), r.textContent.slice(0, 20)]; }) });
          var sayfa = document.createElement('div'), kes = document.createElement('div'), kop = sec.cloneNode(true);
          sayfa.style.cssText = 'position:relative;width:' + Wc + 'px;height:' + H + 'px;overflow:hidden;background:#fff;';
          kes.style.cssText = 'position:absolute;left:0;top:' + ust + 'px;width:' + Wc + 'px;height:' + Math.ceil((e - bas) * s) + 'px;overflow:hidden;';
          kop.style.cssText += ';position:absolute;left:0;top:' + (-bas * s) + 'px;margin:0;height:auto;overflow:visible;' + (s < 1 ? 'transform:scale(' + s.toFixed(4) + ');transform-origin:50% 0;' : '');
          var kf = kop.querySelector('footer'); if (kf && alt) kf.style.display = 'none';
          kes.appendChild(kop); sayfa.appendChild(kes);
          if (alt) { var af = alt.cloneNode(true); af.style.bottom = Math.max(4, (pb - alt.offsetHeight) / 2) + 'px'; sayfa.appendChild(af); }
          ic.appendChild(sayfa); sayfaNoYaz(sayfa, tum.length + 1);
          try { var c2 = await cizH2c(sayfa, olcek / f, Wc, H); if (!tuvalBos(c2, pb / H)) tum.push(Object.assign({ jpeg: jpeg(c2), pxW: c2.width, pxH: c2.height }, sayfaPt)); } finally { sayfa.remove(); }
          bas = e; k++;
        }
      }    } catch (e) {
      console.warn('docx-preview PDF: ' + e.message + ' → yedek PDF motoru');
      host.remove(); return docxPdfBaytEski(bytes);
    }
    host.remove();
    if (!tum.length) throw new Error('PDF\'e yazılacak sayfa bulunamadı.');
    return pdfYap(tum);
  }
  async function docxPdfBaytEski(bytes) {
    var d = await docxHtml(bytes), tum = [];
    for (var i = 0; i < d.bolumler.length; i++) {
      var b = d.bolumler[i], s = b.sayfa, icW = s.w - s.m.l - s.m.r;
      var k = kapsayici(icW), u = null, a = null; k.ic.style.color = '#000'; k.ic.innerHTML = b.html;
      try {
        if (doluMu(b.ust)) { u = kapsayici(icW); u.ic.innerHTML = b.ust; }
        if (doluMu(b.alt)) { a = kapsayici(icW); a.ic.innerHTML = b.alt; }
        await bekle(30);
        tum = tum.concat(await pdfSayfalar(k.ic, s, { stil: '', ustBilgi: u ? { ic: u.ic, y: s.ustY || 48 } : null, altBilgi: a ? { ic: a.ic, y: s.altY || 48 } : null }));
      } finally { k.dis.remove(); if (u) u.dis.remove(); if (a) a.dis.remove(); }
    }
    return pdfYap(tum);
  }
  async function docxPdf(bytes, ad, indirme) {
    var b = await docxPdfBayt(bytes), n = adYap(String(ad || '').replace(/_/g, ' '), '.pdf'); if (indirme !== false) blobIndir(b, n, 'application/pdf'); return { bytes: b, ad: n };
  }

  /* ================= ortak indirme + "PDF İndir" ikizi ================= */
  var pdfIstek = 0, ikizCagri = false;
  // Word üreten ekranlar indirmeyi buradan yapar: "PDF İndir" ile tetiklendiyse aynı belge PDF olarak iner
  async function dosya(bytes, ad, mime) {
    var docxMi = /wordprocessingml/.test(mime || '') || /\.docx$/i.test(ad || '');
    if (pdfIstek && Date.now() - pdfIstek < 180000 && docxMi) {
      pdfIstek = 0;
      try { return await docxPdf(bytes, ad); } catch (e) { alert('PDF oluşturulamadı: ' + e.message + '\nWord dosyası indiriliyor.'); }
    }
    pdfIstek = 0;
    var n = docxMi ? adYap(String(ad || '').replace(/_/g, ' '), '.docx') : (F.dosyaAdiUzanti ? F.dosyaAdiUzanti(ad) : ad);
    blobIndir(bytes, n, mime || (docxMi ? DOCX : ''));
    return { bytes: bytes, ad: n };
  }
  // FAZ 21: bir kare çizimini bekler (düğmenin 'Hazırlanıyor' durumu ekrana çıksın, sonra ağır iş)
  // bir kare bekle (düğmedeki "Hazırlanıyor" görünsün); sekme arka plandaysa kare gelmez → 120 ms sonra yine devam
  function ciz() { return new Promise(function (r) { var bitti = false; function son() { if (!bitti) { bitti = true; setTimeout(r, 0); } } if (window.requestAnimationFrame) requestAnimationFrame(son); setTimeout(son, 120); }); }
  F.ciz = ciz;
  var WORD_RE = /word\s*(i|İ)ndir/i;
  function ikizle(kok) {
    Array.prototype.forEach.call((kok || document).querySelectorAll('button:not([data-ikiz]):not([data-indir])'), function (b) {
      if (!WORD_RE.test(b.textContent)) return;
      b.setAttribute('data-ikiz', '1'); b.textContent = 'Word İndir';
      var p = document.createElement('button'); p.type = 'button'; p.className = 'btn g'; p.textContent = 'PDF İndir'; p.setAttribute('data-ikiz', 'pdf');
      p.onclick = function () {
        if (b.disabled || p.disabled) return; pdfIstek = Date.now(); ikizCagri = true;
        // FAZ 21: PDF düğmesi de Word düğmesi işi bitene kadar 'Hazırlanıyor...' ve kapalı
        var y = p.textContent, bitti = function () { p.disabled = false; p.textContent = y; p.classList.remove('yukleniyor'); };
        p.disabled = true; p.textContent = 'Hazırlanıyor...'; p.classList.add('yukleniyor');
        try { b.click(); } finally { ikizCagri = false; }
        if (!b.disabled) { setTimeout(function () { if (!b.disabled) bitti(); else izle(); }, 60); } else izle();
        function izle() { var o = new MutationObserver(function () { if (!b.disabled) { o.disconnect(); bitti(); } }); o.observe(b, { attributes: true, attributeFilter: ['disabled'] }); }
      };
      b.addEventListener('click', function () { if (!ikizCagri) pdfIstek = 0; }, true);
      b.parentNode.insertBefore(p, b);
    });
  }
  // data-indir="pdf|word" düğmeleri (ekrandaki belge alanı)
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-indir]'); if (!b) return;
    e.preventDefault();
    var tur = b.getAttribute('data-indir'), el = alanBul(b), y = b.textContent; b.disabled = true; b.textContent = 'Hazırlanıyor...';
    await ciz(); // FAZ 21: düğme durumu çizilmeden ağır iş başlamasın
    try {
      var r = tur === 'word' ? await alanWord(el, { ad: b.getAttribute('data-ad') || null }) : await alanPdf(el, { ad: b.getAttribute('data-ad') || null });
      if (b.getAttribute('data-kaydet') && F.indir.kaydet) F.indir.kaydet(r, tur, el, b);
    } catch (x) { alert((tur === 'word' ? 'Word' : 'PDF') + ' oluşturulamadı: ' + x.message); }
    finally { b.disabled = false; b.textContent = y; }
  });
  function dugmeler(ek) { return '<button type="button" class="btn g" data-indir="pdf"' + (ek || '') + '>PDF İndir</button><button type="button" class="btn o" data-indir="word"' + (ek || '') + '>Word İndir</button>'; }
  var bekl = 0;
  function basla() {
    var app = document.getElementById('app') || document.body; ikizle(app);
    new MutationObserver(function () { if (bekl) return; bekl = 1; setTimeout(function () { bekl = 0; ikizle(app); }, 0); }).observe(app, { childList: true, subtree: true });
  }
  F.indir = { _numaraYaz: function (fd, ic, nb) { return numaraYaz(fd, ic, nb); }, _numBilgi: function (b) { return numBilgi(b); }, _pdfEski: function (b) { return docxPdfBaytEski(b); }, _pdfYeni: function (b) { return docxPdfBayt(b); }, blob: blobIndir, dosya: dosya, alanPdf: alanPdf, alanWord: alanWord, docxPdf: docxPdf, docxHtml: docxHtml, excelHtml: excelHtml, excelCevir: excelCevir, dugmeler: dugmeler, adYap: adYap, pdfYap: pdfYap, ikizle: ikizle, _pdfIste: function () { pdfIstek = Date.now(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})(window);