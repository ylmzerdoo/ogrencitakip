/* Ortak sınav tarihleri (FEN.takvim): Öğretmen Dosyası / İdari evraktaki "Çalışma Takvimi" PDF'i.
   MEB takviminde ortak sınav günleri yazıyla değil, ay tablolarında SARI zeminle işaretli. Sayfa pdf.js ile çizilir, her gün sayısının
   hücre zemini okunur; sarı günler art arda dönemlere toplanır: 1. dönem (Eylül–Ocak) 1. ve 2. sınav, 2. dönem (Şubat–Haziran) 1. ve 2. sınav.
   sinavlar(buf)        → { tarihler: {SINAV_1_1: '26.10.2026 - 06.11.2026', ...}, donemler: [[bas, son], ...], gunler: n }
   sinavTarihleri()     → öğretmenin belgelerinde / yöneticinin paylaştıklarında adı "çalışma takvimi" geçen PDF'i bulur ve okur. */
(function (root) {
  var F = root.FEN;
  var AYLAR = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];
  function UP(s) { return String(s || '').toLocaleUpperCase('tr-TR').replace(/\s+/g, ''); }
  function sariMi(r, g, b) { return r > 200 && g > 190 && b < 150 && Math.abs(r - g) < 70; }
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function yaz(d) { return iki(d.getDate()) + '.' + iki(d.getMonth() + 1) + '.' + d.getFullYear(); }

  async function sayfaGunleri(page, pdfjs) {
    var vp = page.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    var cx = c.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: cx, viewport: vp }).promise;
    var tc = await page.getTextContent(), it = tc.items.filter(function (i) { return i.str && i.str.trim(); });
    function kutu(i) { var p = vp.convertToViewportPoint(i.transform[4], i.transform[5]), h = Math.abs(i.transform[3] || i.height || 8) * 2, w = (i.width || h * .6) * 2; return { x: p[0], y: p[1], w: w, h: h }; }
    // ay başlıkları ("EKİM/2026"; parçalıysa yan yana birleşir)
    var bas = [];
    it.forEach(function (i, k) {
      var s = UP(i.str), n = it[k + 1] ? UP(it[k + 1].str) : '', m = /^([A-ZÇĞİÖŞÜ]+)\/(20\d\d)$/.exec(s) || /^([A-ZÇĞİÖŞÜ]+)\/?$/.exec(s) && /^\/?(20\d\d)$/.exec(n) && [null, s.replace('/', ''), n.replace('/', '')];
      if (!m) return; var a = AYLAR.indexOf(m[1]); if (a < 0) return; var b = kutu(i); bas.push({ ay: a, yil: +m[2], x: b.x + b.w / 2, y: b.y });
    });
    if (!bas.length) return [];
    var gunler = [], px = function (x, y) { x = Math.max(0, Math.min(c.width - 1, Math.round(x))); y = Math.max(0, Math.min(c.height - 1, Math.round(y))); var d = cx.getImageData(x, y, 1, 1).data; return d; };
    it.forEach(function (i) {
      if (!/^\d{1,2}$/.test(i.str.trim())) return; var g = +i.str.trim(); if (g < 1 || g > 31) return;
      var b = kutu(i), ust = bas.filter(function (h) { return h.y < b.y - 2; }); if (!ust.length) return;
      // aynı sütundaki (yatayda en yakın) en yakın üst başlık
      var en = null; ust.forEach(function (h) { var dx = Math.abs(h.x - (b.x + b.w / 2)), dy = b.y - h.y; var puan = dx * 3 + dy; if (!en || puan < en.p) en = { h: h, p: puan }; });
      var h = en.h, orta = b.y - b.h * .35, nok = [[b.x - 4, orta], [b.x + b.w + 4, orta], [b.x + b.w / 2, b.y - b.h - 3], [b.x - 2, b.y + 3], [b.x + b.w + 2, b.y - b.h]];
      var sari = nok.filter(function (q) { var d = px(q[0], q[1]); return sariMi(d[0], d[1], d[2]); }).length;
      if (sari >= 3) gunler.push(new Date(h.yil, h.ay, g));
    });
    return gunler;
  }
  async function sinavlar(buf) {
    var pdfjs = await F.pdfMetin.yukle(), doc = await pdfjs.getDocument({ data: buf.slice ? buf.slice(0) : buf }).promise, G = [];
    for (var s = 1; s <= doc.numPages; s++) G = G.concat(await sayfaGunleri(await doc.getPage(s), pdfjs));
    var tek = {}; G = G.filter(function (d) { var k = +d; if (tek[k]) return false; tek[k] = 1; return true; }).sort(function (a, b) { return a - b; });
    if (!G.length) throw new Error('Takvimde sarı işaretli ortak sınav günü bulunamadı.');
    var D = []; G.forEach(function (d) { var son = D[D.length - 1]; if (son && (d - son[1]) / 864e5 <= 7) son[1] = d; else D.push([d, d]); });
    var t = {}, say = { 1: 0, 2: 0 }, fazla = [];
    D.forEach(function (p) { var ay = p[0].getMonth(), dn = ay >= 8 || ay === 0 ? 1 : ay >= 1 && ay <= 6 ? 2 : 0; if (!dn) return; if (++say[dn] > 2) { fazla.push(yaz(p[0])); return; } t['SINAV_' + dn + '_' + say[dn]] = +p[0] === +p[1] ? yaz(p[0]) : yaz(p[0]) + ' - ' + yaz(p[1]); });
    return { tarihler: t, donemler: D.map(function (p) { return [yaz(p[0]), yaz(p[1])]; }), gunler: G.length, fazla: fazla };
  }
  var onb = {};
  var YEDEK = { '2026-2027': { SINAV_1_1: '26.10.2026 - 05.11.2026', SINAV_1_2: '29.12.2026 - 08.01.2027', SINAV_2_1: '29.03.2027 - 09.04.2027', SINAV_2_2: '01.06.2027 - 11.06.2027' } };
  function yilAnahtar() { var d = new Date(), y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return y + '-' + (y + 1); }
  async function sinavTarihleri() {
    if (!F.belgeler) throw new Error('Öğretmen Dosyası açık değil.');
    var L = (await F.belgeler.liste()).concat(await F.belgeler.ortaklar(false).catch(function () { return []; }));
    var k = L.filter(function (x) { var a = (x.ad || '') + ' ' + (x.dosyaAdi || ''); return /çal[ıi]şma\s*takvim/i.test(a) && (/pdf/i.test(x.mime || '') || /\.pdf$/i.test(x.dosyaAdi || '')); })
      .sort(function (a, b) { return String(b.zaman || '').localeCompare(String(a.zaman || '')); })[0];
    if (!k) { /* PDF yüklenmemişse: MEB 2026-2027 çalışma takviminin ortak sınav haftaları (takvimin sarı günlerinden okunmuş hâli) */
      var y = YEDEK[yilAnahtar()]; if (y) return { tarihler: Object.assign({}, y), kaynak: 'MEB ' + yilAnahtar() + ' Çalışma Takvimi', yedek: true };
      throw new Error('Öğretmen Dosyası\'nda "Çalışma Takvimi" PDF\'i yok: yükleyince ortak sınav tarihleri buradan alınır; şimdilik elle yaz.');
    }
    var anah = k.id + '|' + (k.zaman || ''); if (onb[anah]) return onb[anah];
    var b = await F.belgeler.dosya(k); if (!b) throw new Error('"' + k.ad + '" dosyası okunamadı.');
    var r = await sinavlar(b); r.kaynak = k.ad; onb[anah] = r; return r;
  }
  F.takvim = { sinavlar: sinavlar, sinavTarihleri: sinavTarihleri };
})(typeof window !== 'undefined' ? window : globalThis);
