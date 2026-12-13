/* PDF indirme: ölçeği doğrudan tuvale çizer ve JPEG'i tek parça PDF'e gömer.
   Tarayıcının yazdırma motoruna bağlı olmadığı için PC, telefon ve tablette aynı çıkar; yazı ve tablo kaymaz. */
(function () {
  var W = 2339, H = 1654, M = 46; // A4 yatay, ~200 dpi
  var FONT = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';

  function sar(ctx, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } });
    if (cur) lines.push(cur); return lines;
  }
  function kisalt(ctx, text, maxW) {
    text = String(text || ''); if (ctx.measureText(text).width <= maxW) return text;
    while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1); return text + '…';
  }
  function sayfaCiz(d, satirlar, sayfaNo, sayfaSay) {
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000'; x.textBaseline = 'middle'; x.textAlign = 'center';
    var y = M;
    x.font = 'bold 30px ' + FONT; x.fillText(d.ust1, W / 2, y + 16); y += 40;
    x.font = 'bold 30px ' + FONT; x.fillText(d.ust2, W / 2, y + 16); y += 46;
    // seviye açıklaması
    x.font = '22px ' + FONT; x.fillText('1 ZAYIF     2 KABUL EDİLEBİLİR     3 ORTA     4 İYİ     5 ÇOK İYİ', W / 2, y + 12); y += 38;
    // sütunlar
    var n = d.olcutler.length, wS = 54, wN = 90, wA = 360, wT = 120, wC = Math.floor((W - 2 * M - wS - wN - wA - wT) / n), tabW = wS + wN + wA + n * wC + wT;
    var x0 = Math.floor((W - tabW) / 2), hG = 44, hV = d.hV || 330, hH = 40 + hG + hV;
    var rowH = d.rowH || 30, fs = Math.min(22, rowH - 6) + 'px ';
    var cx = [x0, x0 + wS, x0 + wS + wN, x0 + wS + wN + wA]; for (var i = 1; i <= n; i++) cx.push(cx[3] + i * wC); cx.push(cx[3] + n * wC + wT);
    var topY = y;
    function kutu(a, b, w, h, fill, line) { x.fillStyle = fill || '#fff'; x.fillRect(a, b, w, h); x.strokeStyle = '#334155'; x.lineWidth = 1.6; x.strokeRect(a, b, w, h); x.fillStyle = '#000'; }
    // başlık
    x.font = 'bold 21px ' + FONT;
    kutu(cx[0], topY, wS, hH, '#dbeafe'); x.fillText('SIRA', cx[0] + wS / 2, topY + hH / 2);
    kutu(cx[1], topY, wN, hH, '#dbeafe'); x.fillText('NO', cx[1] + wN / 2, topY + hH / 2);
    kutu(cx[2], topY, wA, hH, '#dbeafe'); x.fillText('ADI SOYADI', cx[2] + wA / 2, topY + hH / 2);
    kutu(cx[3], topY, n * wC, 40, '#bfdbfe'); x.fillText('Öğrencide Gözlenecek Kazanımlar', cx[3] + n * wC / 2, topY + 20);
    kutu(cx[3] + n * wC, topY, wT, hH, '#dbeafe');
    var tl = sar(x, d.notBaslik, wT - 12); tl.forEach(function (t, k) { x.fillText(t, cx[3] + n * wC + wT / 2, topY + hH / 2 + (k - (tl.length - 1) / 2) * 26); });
    // grup başlıkları
    var gi = 0;
    d.gruplar.forEach(function (g) {
      kutu(cx[3] + gi * wC, topY + 40, g.say * wC, hG, '#bfdbfe'); x.font = 'bold 19px ' + FONT;
      x.fillText(kisalt(x, g.baslik, g.say * wC - 10), cx[3] + (gi + g.say / 2) * wC, topY + 40 + hG / 2); gi += g.say;
    });
    // dikey ölçüt metinleri
    x.font = '19px ' + FONT;
    d.olcutler.forEach(function (m, k) {
      var a = cx[3] + k * wC; kutu(a, topY + 40 + hG, wC, hV, '#eff6ff');
      var ls = sar(x, m, hV - 16), maxL = Math.max(1, Math.floor((wC - 6) / 22)); ls = ls.slice(0, maxL);
      if (sar(x, m, hV - 16).length > maxL) ls[maxL - 1] = kisalt(x, ls[maxL - 1] + ' ' + sar(x, m, hV - 16).slice(maxL).join(' '), hV - 16);
      x.save(); x.translate(a + wC / 2, topY + 40 + hG + hV / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center';
      ls.forEach(function (t, j) { x.fillText(t, 0, (j - (ls.length - 1) / 2) * 22); }); x.restore();
    });
    // satırlar
    var ry = topY + hH; x.font = fs + FONT;
    satirlar.forEach(function (s) {
      x.textAlign = 'center';
      kutu(cx[0], ry, wS, rowH); x.fillText(String(s.sira), cx[0] + wS / 2, ry + rowH / 2);
      kutu(cx[1], ry, wN, rowH); x.fillText(String(s.no || ''), cx[1] + wN / 2, ry + rowH / 2);
      kutu(cx[2], ry, wA, rowH); x.textAlign = 'left'; x.fillText(kisalt(x, s.ad, wA - 14), cx[2] + 8, ry + rowH / 2); x.textAlign = 'center';
      for (var j = 0; j < n; j++) { kutu(cx[3] + j * wC, ry, wC, rowH); if (s.v) x.fillText(String(s.v[j]), cx[3] + j * wC + wC / 2, ry + rowH / 2); }
      kutu(cx[3] + n * wC, ry, wT, rowH, '#f1f5f9'); x.font = 'bold ' + fs + FONT; if (s.v) x.fillText(String(s.top), cx[3] + n * wC + wT / 2, ry + rowH / 2); x.font = fs + FONT;
      ry += rowH;
    });
    // imza
    var iy = Math.min(H - M - 40, ry + 130); x.font = '24px ' + FONT; x.textAlign = 'center'; /* adın üstünde ~1,4 cm imza yeri */
    x.fillText(d.ogretmen || '', W * 0.25, iy); x.fillText('Ders Öğretmeni', W * 0.25, iy + 32);
    x.fillText(d.mudur || '', W * 0.75, iy); x.fillText('Okul Müdürü', W * 0.75, iy + 32);
    if (sayfaSay > 1) { x.font = '18px ' + FONT; x.textAlign = 'right'; x.fillText(sayfaNo + ' / ' + sayfaSay, W - M, H - 22); }
    return c;
  }
  // JPEG sayfalarından PDF
  function pdfYap(jpegler) {
    var enc = new TextEncoder(), parts = [], len = 0, offs = [];
    function put(b) { if (typeof b === 'string') b = enc.encode(b); parts.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; put(n + ' 0 obj\n'); put(body); put('\nendobj\n'); }
    var pg = jpegler.length, kids = []; for (var i = 0; i < pg; i++) kids.push((3 + i * 3) + ' 0 R');
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pg + ' >>');
    jpegler.forEach(function (j, i) {
      var p = 3 + i * 3, c = p + 1, im = p + 2, cont = 'q 842 0 0 595 0 0 cm /Im0 Do Q';
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + c + ' 0 R >>');
      obj(c, '<< /Length ' + cont.length + ' >>\nstream\n' + cont + '\nendstream');
      offs[im] = len; put(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>\nstream\n'); put(j); put('\nendstream\nendobj\n');
    });
    var total = 3 + pg * 3, xr = len; put('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (var k = 1; k < total; k++) put(('0000000000' + offs[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    var out = new Uint8Array(len), p0 = 0; parts.forEach(function (b) { out.set(b, p0); p0 += b.length; });
    return out;
  }
  function jpegBytes(canvas) {
    var b = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
  }
  window.FEN = window.FEN || {};
  // d: {ust1, ust2, notBaslik, gruplar:[{baslik,say}], olcutler:[], satirlar:[{sira,no,ad,v,top}], ogretmen, mudur}
  window.FEN.pdfOlustur = function (d) {
    // Tek sayfaya sığdır: önce satır yüksekliği (44 -> 26), sonra ölçüt başlığı (330 -> 250) ve satır 20'ye kadar küçülür; yine sığmazsa sayfalara böl
    var N = Math.max(1, d.satirlar.length), ust = M + 124, alt = 186 + M, bos = function (hV) { return H - ust - (84 + hV) - alt; };
    d.hV = 330; d.rowH = Math.min(44, Math.floor(bos(330) / N));
    if (d.rowH < 26) { d.hV = 250; d.rowH = Math.min(26, Math.floor(bos(250) / N)); }
    var perPage = N; if (d.rowH < 20) { d.rowH = 20; perPage = Math.floor(bos(250) / 20); }
    var sayfalar = [], i;
    for (i = 0; i < Math.max(1, d.satirlar.length); i += perPage) sayfalar.push(d.satirlar.slice(i, i + perPage));
    var jp = sayfalar.map(function (s, k) { return jpegBytes(sayfaCiz(d, s, k + 1, sayfalar.length)); });
    return pdfYap(jp);
  };
  window.FEN._pdfSayfa = sayfaCiz; // test için
  window.FEN.pdfIndir = function (d, dosyaAdi) {
    var bytes = window.FEN.pdfOlustur(d), blob = new Blob([bytes], { type: 'application/pdf' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = dosyaAdi; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return bytes; // FAZ 10: Öğretmen Dosyası'na kayıt için
  };
})();
