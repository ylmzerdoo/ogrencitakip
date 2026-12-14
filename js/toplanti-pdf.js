/* Toplantı belgesi PDF'i (FEN.toplantiPdf): toplanti.bloklar() çıktısını Word'e GİTMEDEN doğrudan çizer.
   Word ile aynı kurallar: Tinos (Times New Roman ile aynı harf genişlikleri), sabit satır yüksekliği (boy × 1,15),
   aynı kenar boşlukları/girintiler, iki yana yaslama, birlikte (keepNext) zincirleri, bölünmeyen paragraf (keepLines),
   dul/yetim satır (en az 2), kesilmeyen tablo satırı, sığan tablo bütün, bölünen tabloda başlık satırı tekrar.
   Yazı seçilebilir. Kütüphane ve yazı tipi vendor/ altından ilk kullanımda yüklenir.
   yaz(bloklar) → { bayt: Uint8Array, sayfa, yerler: [{blok, sayfa}] } ; sayfala(bloklar, olc) yalnız yerleşim (test). */
(function (root) {
  var F = root.FEN = root.FEN || {};
  var KOK = (function () { try { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/js\/toplanti-pdf\.js.*$/, '') : ''; } catch (e) { return ''; } })();
  function betik(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { no(new Error(u + ' yüklenemedi')); }; document.head.appendChild(s); }); }
  var hazir = null;
  function yukle() {
    if (hazir) return hazir;
    hazir = (async function () {
      if (!root.PDFLib) await betik(KOK + 'vendor/pdf-lib.min.js');
      if (!root.fontkit) await betik(KOK + 'vendor/fontkit.umd.min.js');
      var r = await Promise.all([fetch(KOK + 'vendor/font/Tinos-Regular.ttf'), fetch(KOK + 'vendor/font/Tinos-Bold.ttf')]);
      if (!r[0].ok || !r[1].ok) throw new Error('PDF yazı tipi yüklenemedi.');
      return { n: await r[0].arrayBuffer(), b: await r[1].arrayBuffer() };
    })();
    hazir.catch(function () { hazir = null; });
    return hazir;
  }

  /* ---------- ölçü ve satır kırma ---------- */
  function lhOf(boy) { return Math.round(boy * 1.15 * 20) / 20; }
  // yazı parçalarını kelimelere ayırır; tireden sonra da kırılabilir (Word gibi)
  function kelimeler(parca) {
    var K = [];
    parca.forEach(function (p) {
      String(p.m || '').split(/(\s+)/).forEach(function (s) {
        if (!s) return;
        if (/^\s+$/.test(s)) { if (K.length) K[K.length - 1].bosluk = true; return; }
        var seg = s.split(/(?<=-)(?=[^\s-])/);
        seg.forEach(function (g, i) { K.push({ s: g, b: !!p.b, bosluk: false, bitisik: i < seg.length - 1 }); });
      });
    });
    return K;
  }
  // satırlar: [{k:[kelime], gen}]; olc(s, kalin, boy) → genişlik
  function satirla(b, gen, olc) {
    var K = kelimeler(b.parca), L = [], sat = [], w = 0, bosW = olc(' ', false, b.boy);
    var ilk = b.asili ? 0 : (b.ilk || 0);
    function limit() { return gen - (L.length === 0 ? ilk : 0); }
    K.forEach(function (k) {
      k.w = olc(k.s, k.b, b.boy);
      var ara = sat.length && sat[sat.length - 1].bosluk ? bosW : 0, yeni = w + ara + k.w;
      // Word (iki yana yaslı): satır boşlukları %25'e kadar sıkışır; taşma son kelimenin yarısından azsa kelime satırda kalır
      // (Word'de ölçüldü: 4 boşluk sayısı × kısa/uzun son kelime × 14 taşma + zümre metinleri; sınır %23,7 ile %26,5 arası)
      var sik = false;
      if (sat.length && yeni > limit() + 0.01 && b.hiza === 'iki') {
        var aralik = sat.filter(function (x) { return x.bosluk; }).length, tasma = yeni - limit();
        sik = aralik > 0 && tasma <= Math.min(0.25 * aralik * bosW, 0.5 * k.w);
      }
      if (sat.length && yeni > limit() + 0.01 && !sik) { L.push({ k: sat, gen: w }); sat = []; w = 0; ara = 0; }
      if (!sat.length && k.w > limit()) { // tek kelime satırdan uzun: harf harf böl
        var parca = '';
        for (var i = 0; i < k.s.length; i++) { var t = parca + k.s[i]; if (olc(t, k.b, b.boy) > limit() && parca) { L.push({ k: [{ s: parca, b: k.b, w: olc(parca, k.b, b.boy), bosluk: false }], gen: olc(parca, k.b, b.boy) }); parca = k.s[i]; } else parca = t; }
        k = { s: parca, b: k.b, bosluk: k.bosluk, bitisik: k.bitisik, w: olc(parca, k.b, b.boy) }; ara = 0;
      }
      sat.push(k); w += ara + k.w;
    });
    if (sat.length || !L.length) L.push({ k: sat, gen: w });
    return L;
  }
  var KENAR_PAY = 0.5; // 4 yarım punto kenarlık (toplanti.js tabloWord w:sz="4")
  function pYuk(b, satirSay) { return (b.once || 0) + satirSay * lhOf(b.boy) + (b.sonra || 0); }

  /* ---------- yerleşim ---------- */
  // bir bloğun ölçüsü (satırlar, yükseklik); Word için de bölünmeme kararında kullanılır
  function olcBlok(b, olc, SAY) {
    var HU = F.toplanti.HUCRE;
    if (b.t === 'resim') { b._y = (b.once || 0) + b.yuk + (b.sonra || 0); return b._y; }
    if (b.t === 'p') { var g = SAY.icGen - (b.sol || 0) - (b.asili ? b.asili.gen : 0); b._s = satirla(b, g, olc); b._g = g; b._y = pYuk(b, b._s.length); }
    else {
        b._r = b.satirlar.map(function (r) {
          var ci = 0, yuk = 0;
          r._h = r.h.map(function (h) {
            var w = 0; for (var k = 0; k < h.span; k++) w += b.gen[ci + k] || 0; ci += h.span;
            var ic = h.ic.map(function (p) { var g = w - 2 * HU.yan - (p.sol || 0) - (p.asili ? p.asili.gen : 0); p._s = satirla(p, g, olc); p._g = g; p._y = pYuk(p, p._s.length); return p; });
            var hy = ic.reduce(function (a, p) { return a + p._y; }, 0) + HU.ust + HU.alt; if (hy > yuk) yuk = hy;
            return { w: w, ic: ic, h: h, hy: hy };
          });
          r._y = yuk + (b.kenar ? KENAR_PAY : 0); return r._y; // Word kenarlık kalınlığını satır yüksekliğine ekler
        });
        b._y = (b.once || 0) + b._r.reduce(function (a, v) { return a + v; }, 0) + (b.kenar ? KENAR_PAY : 0) + Math.max(b.sonra || 0, 1);
    }
    return b._y;
  }
  function yukseklik(L, olc) { var SAY = F.toplanti.SAYFA; return L.reduce(function (a, b) { return a + olcBlok(b, olc, SAY); }, 0); }
  function sayfala(B, olc, S) {
    var T = F.toplanti, SAY0 = S || T.SAYFA, curS = SAY0;
    var sayfalar = [[]], sayfaS = [SAY0], y = 0, yerler = [];
    function yeni() { sayfalar.push([]); sayfaS.push(curS); y = 0; }
    function kalan() { return curS.icYuk - y; }
    // bölüm (b.bolum 'yatay'|'dikey'): o bloktan başlayarak sayfa boyu/yönü değişir; her blok kendi bölümünün genişliğiyle ölçülür
    function bolumS(v) { return v === 'yatay' ? (T.SAYFA_Y || SAY0) : SAY0; }
    var olS = SAY0; B.forEach(function (b) { if (b.bolum) olS = bolumS(b.bolum); olcBlok(b, olc, olS); });
    function basSay(b) { var n = 0; while (n < b.satirlar.length - 1 && b.satirlar[n].baslik) n++; return n; }
    // zincir için gereken yükseklik (sonuncunun yalnız başı: tabloda başlık satırları + ilk satır)
    /* 4 satırdan kısa paragraf bölünmez (dul/yetim 2+2): başlığın zinciri onun tamamını ister, yoksa başlık sayfa sonunda yalnız kalır */
    function bas(b) { if (b.t === 'resim') return b._y; if (b.t === 'p') return b.satirBirlikte || b._s.length < 4 ? b._y - (b.satirBirlikte ? 0 : (b.sonra || 0)) : (b.once || 0) + 2 * lhOf(b.boy); if (b.butun) return b._y; var t = b.once || 0; for (var q = 0; q <= basSay(b) && q < b._r.length; q++) t += b._r[q]; return t; }
    function zincir(i) { var t = 0, j = i; while (j < B.length - 1 && B[j].birlikte) { t += B[j]._y; j++; } var s = B[j]; return t + bas(s) - (s.t === 'p' && s.satirBirlikte ? (s.sonra || 0) : 0); }
    for (var i = 0; i < B.length; i++) {
      var b = B[i];
      if (b.bolum) { curS = bolumS(b.bolum); if (sayfalar[sayfalar.length - 1].length || y > 0) yeni(); else sayfaS[sayfaS.length - 1] = curS; }
      if (b.yeniSayfa && (sayfalar[sayfalar.length - 1].length || i > 0) && y > 0) yeni();
      // zincir başı: sığmıyorsa ve boş sayfaya sığıyorsa yeni sayfa
      var onceki = i ? B[i - 1] : null;
      // Word gibi: zincir kalan yere sığmıyorsa yeni sayfadan başlar (sayfadan uzun maddeler toplanti.bloklar'da zaten zincir değil)
      // Word: bölünebilen (keepLines'sız, 4+ satır) paragraf zinciri bölerek başlar: son satırları sonrakiyle yeni sayfaya geçer
      function bolunur(x) { return x.t === 'p' && !x.satirBirlikte && x._s.length >= 4 && Math.floor((kalan() - (x.once || 0) + 0.01) / lhOf(x.boy)) >= 2; }
      if (!(onceki && onceki.birlikte)) { var z = zincir(i); if (z > kalan() + 0.01 && y > 0 && !(b.birlikte && bolunur(b))) yeni(); }
      yerler.push({ blok: i, sayfa: sayfalar.length });
      if (b.t === 'resim') {
        if (y > 0 && b._y > kalan() + 0.01) { yeni(); yerler[yerler.length - 1].sayfa = sayfalar.length; }
        sayfalar[sayfalar.length - 1].push({ t: 'i', b: b, y: y + (b.once || 0) }); y += b._y; continue;
      }
      if (b.t === 'p') {
        var once = y === 0 && sayfalar.length > 1 && !b.yeniSayfa ? 0 : (b.once || 0), lh = lhOf(b.boy), n = b._s.length, top = once + n * lh + (b.sonra || 0);
        // keepNext + bölünebilir: bütün paragraf sığsa da sonraki bloğun başı sığmıyorsa son satırlar (en az 2) onunla yeni sayfaya
        if (b.birlikte && !b.satirBirlikte && i < B.length - 1 && top + zincir(i + 1) > kalan() + 0.01 && bolunur(b)) {
          var k = Math.min(Math.floor((kalan() - once + 0.01) / lh), n - 2);
          if (k >= 2) {
            sayfalar[sayfalar.length - 1].push({ t: 'p', b: b, y: y + once, s0: 0, s1: k }); yeni();
            sayfalar[sayfalar.length - 1].push({ t: 'p', b: b, y: 0, s0: k, s1: n }); y = (n - k) * lh + (b.sonra || 0); continue;
          }
        }
        // Word gibi: paragraf sonrası boşluk sayfa altına taşabilir (sığma denetimine girmez)
        if (top - (b.sonra || 0) <= kalan() + 0.01) { sayfalar[sayfalar.length - 1].push({ t: 'p', b: b, y: y + once, s0: 0, s1: n }); y += top; continue; }
        // bölünecek: bütün paragraf boş sayfaya sığıyorsa ve bölünmemeli ya da 4 satırdan kısa → yeni sayfa
        var sigan = Math.floor((kalan() - once + 0.01) / lh);
        if ((b.satirBirlikte && b._y <= curS.icYuk) || n < 4 || sigan < 2) { if (y > 0) yeni(); }
        var s0 = 0;
        while (s0 < n) {
          var on = y === 0 ? 0 : once; sigan = Math.floor((kalan() - on + 0.01) / lh);
          var kal = n - s0, al = Math.min(sigan, kal);
          if (al < kal && kal - al < 2) al = kal - 2; // sonraki sayfada en az 2 satır
          if (al < 2 && kal >= 2 && y > 0) { yeni(); continue; }
          if (al <= 0) { yeni(); continue; }
          sayfalar[sayfalar.length - 1].push({ t: 'p', b: b, y: y + on, s0: s0, s1: s0 + al });
          y += on + al * lh; s0 += al;
          if (s0 < n) yeni(); else y += b.sonra || 0;
        }
        continue;
      }
      // tablo
      if (b.once) y += b.once;
      var nb = basSay(b);
      for (var r = 0; r < b.satirlar.length; r++) {
        var ry = b._r[r];
        // başlık satırları ilk veri satırıyla birlikte (Word: tblHeader + cantSplit); yeni sayfada başlık tekrarlanır
        var gerek = r < nb ? b._r.slice(r, nb + 1).reduce(function (a, v) { return a + v; }, 0) : ry;
        if (gerek > kalan() + 0.01 && y > 0) {
          yeni();
          if (r >= nb) for (var hr = 0; hr < nb; hr++) { sayfalar[sayfalar.length - 1].push({ t: 'r', b: b, r: hr, y: y }); y += b._r[hr]; }
        }
        sayfalar[sayfalar.length - 1].push({ t: 'r', b: b, r: r, y: y }); y += ry;
      }
      y += (b.kenar ? KENAR_PAY : 0) + Math.max(b.sonra || 0, 1);
    }
    return { sayfalar: sayfalar, sayfaS: sayfaS, yerler: yerler };
  }

  /* ---------- çizim ---------- */
  async function yaz(B) {
    var fon = await yukle(), L = root.PDFLib, T = F.toplanti, SAY = T.SAYFA, HU = T.HUCRE;
    var doc = await L.PDFDocument.create(); doc.registerFontkit(root.fontkit);
    // alt küme gömme (subset) bu yazı tipinde harfleri bozuyor: tam gömülür
    var fN = await doc.embedFont(fon.n, { subset: false }), fB = await doc.embedFont(fon.b, { subset: false });
    function olc(s, kalin, boy) { return (kalin ? fB : fN).widthOfTextAtSize(s, boy); }
    var y = sayfala(B, olc), siyah = L.rgb(0, 0, 0);
    function paragrafCiz(pg, b, x0, top, s0, s1) {
      var lh = lhOf(b.boy), asc = b.boy * 0.891, desc = b.boy * 0.216, taban = (lh + asc - desc) / 2; // satır içinde ortalanmış taban çizgisi
      var xs = x0 + (b.sol || 0) + (b.asili ? b.asili.gen : 0);
      for (var i = s0; i < s1; i++) {
        var sat = b._s[i], yy = SAY.yuk - (top + (i - s0) * lh + taban), son = i === b._s.length - 1;
        var x = xs + (i === 0 && !b.asili ? (b.ilk || 0) : 0), gen = b._g - (i === 0 && !b.asili ? (b.ilk || 0) : 0), bos = gen - sat.gen;
        if (i === 0 && b.asili) pg.drawText(b.asili.no, { x: x0 + (b.sol || 0), y: yy, size: b.boy, font: b.parca[0] && b.parca[0].b ? fB : fN, color: siyah });
        var ara = 0, bosSay = 0; sat.k.forEach(function (k, j) { if (j < sat.k.length - 1 && k.bosluk) bosSay++; });
        if (b.hiza === 'orta') x += bos / 2; else if (b.hiza === 'sag') x += bos; else if (b.hiza === 'iki' && bosSay && (!son || bos < 0)) ara = bos / bosSay; /* sıkışan satır (son satır da) */
        var bw = olc(' ', false, b.boy);
        sat.k.forEach(function (k, j) {
          pg.drawText(k.s, { x: x, y: yy, size: b.boy, font: k.b ? fB : fN, color: siyah });
          x += k.w + (j < sat.k.length - 1 && k.bosluk ? bw + ara : 0);
        });
      }
    }
    var resimler = [];
    for (var si0 = 0; si0 < y.sayfalar.length; si0++) for (var oi = 0; oi < y.sayfalar[si0].length; oi++) { var oo = y.sayfalar[si0][oi]; if (oo.t === 'i' && !oo.b._pdf) { oo.b._pdf = await doc.embedJpg(oo.b.veri); resimler.push(oo.b); } }
    y.sayfalar.forEach(function (ogeler, si) {
      SAY = y.sayfaS[si] || T.SAYFA; /* paragrafCiz de bu sayfanın boyunu kullanır */
      var pg = doc.addPage([SAY.gen, SAY.yuk]);
      ogeler.forEach(function (o) {
        if (o.t === 'i') return pg.drawImage(o.b._pdf, { x: SAY.sol + (SAY.icGen - o.b.gen) / 2, y: SAY.yuk - SAY.ust - o.y - o.b.yuk, width: o.b.gen, height: o.b.yuk });
        if (o.t === 'p') return paragrafCiz(pg, o.b, SAY.sol, SAY.ust + o.y, o.s0, o.s1);
        var b = o.b, r = b.satirlar[o.r], ry = b._r[o.r], top = b.gen.reduce(function (a, v) { return a + v; }, 0), x = SAY.sol + (SAY.icGen - top) / 2, ust = SAY.ust + o.y;
        r._h.forEach(function (h) {
          if (h.h.dolgu) pg.drawRectangle({ x: x, y: SAY.yuk - ust - ry, width: h.w, height: ry, color: L.rgb(parseInt(h.h.dolgu.slice(0, 2), 16) / 255, parseInt(h.h.dolgu.slice(2, 4), 16) / 255, parseInt(h.h.dolgu.slice(4, 6), 16) / 255) });
          if (b.kenar) pg.drawRectangle({ x: x, y: SAY.yuk - ust - ry, width: h.w, height: ry, borderColor: siyah, borderWidth: 0.5 });
          var icY = h.ic.reduce(function (a, p) { return a + p._y; }, 0), yy = ust + HU.ust + (ry - HU.ust - HU.alt - icY) / 2; // dikey ortalı
          h.ic.forEach(function (p) { paragrafCiz(pg, p, x + HU.yan, yy + (p.once || 0), 0, p._s.length); yy += p._y; });
          x += h.w;
        });
      });
    });
    resimler.forEach(function (b) { delete b._pdf; });
    var bayt = await doc.save();
    return { bayt: bayt, sayfa: y.sayfalar.length, yerler: y.yerler };
  }

  // ölçer: Word belgesinin bölünmeme kararı da aynı ölçüyle verilir
  var olcerP = null;
  function olcer() {
    if (olcerP) return olcerP;
    olcerP = (async function () {
      var fon = await yukle(), L = root.PDFLib, doc = await L.PDFDocument.create(); doc.registerFontkit(root.fontkit);
      var fN = await doc.embedFont(fon.n, { subset: false }), fB = await doc.embedFont(fon.b, { subset: false });
      return function (s, kalin, boy) { return (kalin ? fB : fN).widthOfTextAtSize(s, boy); };
    })();
    olcerP.catch(function () { olcerP = null; });
    return olcerP;
  }
  F.toplantiPdf = { yaz: yaz, sayfala: sayfala, satirla: satirla, yukle: yukle, olcer: olcer, yukseklik: yukseklik };
})(typeof window !== 'undefined' ? window : globalThis);
