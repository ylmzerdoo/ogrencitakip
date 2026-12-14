/* Akıllı PDF soru kırpma (FAZ 5). Eski kaynak: eski-site/script.js openBatchPdfCropperModal (yalnız kutu çiziyordu, soru metni "N. Soru" kalıyordu).
   Yeni: öğretmen PDF sayfasında soru alanını çizer →
     1) alandaki pdf.js metin katmanı (getTextContent) okunur: soru numarası atılır, soru kökü, öncüller (I, II, III…) ve A-E şıkları ayrılır (düzenlenebilir);
     2) metin dışı mürekkep (şekil, grafik, tablo, resim) aranır, varsa yalnız o kısım sorunun görseli olur; öğretmen "Şekil alanı" kipinde elle de seçebilir;
     3) metin katmanı yoksa (taranmış PDF) tüm alan görsel olur.
   Saf kısım (satirlar, ayristir, sekilBul) DOM'suz test edilir (test/kirp.test.html). Arayüz: FEN.soruKirp.ac(dosya, {anahtar}) → Promise<sorular|null>. */
(function (root) {
  'use strict';
  /* ---------- saf: metin ---------- */
  // ogeler: [{str, x, y (üst), w, h}] (sayfa pikselinde, y aşağı doğru) → satır metinleri (yukarıdan aşağı)
  function satirlar(ogeler) {
    var L = (ogeler || []).filter(function (o) { return o && String(o.str || '').trim() !== ''; }).slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); });
    var out = [];
    L.forEach(function (o) {
      var ort = o.y + o.h / 2, s = out.filter(function (r) { return Math.abs(r.orta - ort) <= Math.max(3, Math.min(r.h, o.h) * 0.55); })[0];
      if (!s) { s = { orta: ort, h: o.h, y: o.y, ogeler: [] }; out.push(s); }
      s.ogeler.push(o);
    });
    out.sort(function (a, b) { return a.y - b.y; });
    return out.map(function (s) {
      var og = s.ogeler.sort(function (a, b) { return a.x - b.x; }), t = '', son = null;
      og.forEach(function (o) {
        if (son) { var bosluk = o.x - (son.x + son.w); if (bosluk > Math.max(1.5, o.h * 0.18) && !/\s$/.test(t) && !/^\s/.test(o.str)) t += bosluk > o.h * 2.5 ? '   ' : ' '; }
        t += o.str; son = o;
      });
      return t.replace(/\s+$/, '');
    });
  }
  var ROMA =/^\s*(I{1,3}|IV|V|VI{0,3})\s*[\.\)\-]\s+/;
  // satır listesinden soru: {numara, soru, siklar:[{key,text}]}. Şık sırası A, B, C, D (E) sırayla bulunmalı.
  function ayristir(satir) {
    var metin = (satir || []).join('\n');
    // şık işaretlerini sırayla ara: A'dan başla, her biri bir öncekinden sonra
    var yer = [], harfler = ['A', 'B', 'C', 'D', 'E'], bas = 0;
    for (var i = 0; i < harfler.length; i++) {
      var re = new RegExp('(^|[\\s])' + harfler[i] + '\\s*[\\)\\.]\\s*', 'g'); re.lastIndex = bas; var m = null, k;
      while ((k = re.exec(metin))) { if (k.index >= bas) { m = k; break; } }
      /* yedek: A ve B bulunduysa sonraki şık başka yazıya yapışmış olabilir ("ONLINEC)"); yalnız "X)" biçimi, küçük harf/rakam ardı değil */
      if (!m && i >= 2) { var re2 = new RegExp('([^a-zçğıöşü0-9\\s])' + harfler[i] + '\\)\\s*', 'g'); re2.lastIndex = bas; while ((k = re2.exec(metin))) { if (k.index >= bas) { m = k; break; } } }
      if (!m) break;
      // "A." gibi şık; ancak cümle içindeki "A." (ör. "A. Einstein") için en az B de bulunmalı (aşağıda denetlenir)
      yer.push({ key: harfler[i], i: m.index + m[1].length, son: m.index + m[0].length }); bas = m.index + m[0].length;
    }
    if (yer.length < 2) yer = [];
    var kok = yer.length ? metin.slice(0, yer[0].i) : metin, siklar = yer.map(function (y, j) { return { key: y.key, text: metin.slice(y.son, j + 1 < yer.length ? yer[j + 1].i : metin.length).replace(/\s+/g, ' ').trim() }; });
    // soru numarası: "12." "12)" "Soru 12" "12-" başta
    var numara = null, nm = /^\s*(?:soru\s*)?(\d{1,3})\s*[\.\)\-:]\s*/i.exec(kok); if (nm) { numara = +nm[1]; kok = kok.slice(nm[0].length); }
    // kök: satırlar birleşir; öncül (I., II., …) ve madde işaretli satırlar yeni satırda kalır
    var kokSatir = kok.split('\n'), sonuc = [];
    kokSatir.forEach(function (l) {
      var t = l.replace(/\s+/g, ' ').trim(); if (!t) return;
      var once = sonuc[sonuc.length - 1];
      if (!sonuc.length || ROMA.test(t) || /^[•\-–·▪]\s/.test(t)) sonuc.push(t);
      else if (ROMA.test(once) && /^[A-ZÇĞİÖŞÜ]/.test(t) && /[.!?]$/.test(once)) sonuc.push(t); // öncüllerden sonra gelen soru cümlesi
      else sonuc[sonuc.length - 1] = /[a-zçğıöşü]-$/.test(once) ? once.slice(0, -1) + t : once + ' ' + t; // satır sonu tirelemesi birleşir
    });
    return { numara: numara, soru: sonuc.join('\n'), siklar: siklar };
  }

  /* ---------- saf: şekil arama ---------- */
  // murekkep(x, y) → bool; alan {w, h}; metinKutular: [{x,y,w,h}] (alan içinde). Döner: {x,y,w,h} ya da null
  function sekilBul(w, h, murekkep, metinKutular, ayar) {
    ayar = ayar || {}; var pay = ayar.pay || 3, enAz = ayar.enAzYukseklik || 36, boslukBirlestir = ayar.birlestir || 14;
    var maske = new Uint8Array(w * h);
    (metinKutular || []).forEach(function (k) {
      /* alt pay: ğ, y, ş gibi harflerin kuyrukları taban çizgisinin altına iner (yazı boyunun ~%35'i) */
      for (var y = Math.max(0, Math.floor(k.y - pay)); y < Math.min(h, Math.ceil(k.y + k.h * 1.35 + pay)); y++)
        for (var x = Math.max(0, Math.floor(k.x - pay)); x < Math.min(w, Math.ceil(k.x + k.w + pay)); x++) maske[y * w + x] = 1;
    });
    var satir = new Int32Array(h);
    for (var y2 = 0; y2 < h; y2++) { var n = 0; for (var x2 = 0; x2 < w; x2++) if (!maske[y2 * w + x2] && murekkep(x2, y2)) n++; satir[y2] = n; }
    var esik = Math.max(2, Math.round(w * 0.004)), parcalar = [], cur = null;
    for (var y3 = 0; y3 < h; y3++) {
      if (satir[y3] >= esik) { if (cur && y3 - cur.son <= boslukBirlestir) cur.son = y3; else { cur = { bas: y3, son: y3 }; parcalar.push(cur); } }
    }
    var en = null;
    parcalar.forEach(function (p) {
      var yuk = p.son - p.bas + 1; if (yuk < enAz) return;
      var sol = w, sag = -1, top = 0;
      for (var y = p.bas; y <= p.son; y++) for (var x = 0; x < w; x++) if (!maske[y * w + x] && murekkep(x, y)) { if (x < sol) sol = x; if (x > sag) sag = x; top++; }
      if (sag - sol < 24 || top < 150) return;
      var alan = (sag - sol + 1) * yuk; if (!en || alan > en.alan) en = { x: sol, y: p.bas, w: sag - sol + 1, h: yuk, alan: alan };
    });
    if (!en) return null;
    var p2 = 6; return { x: Math.max(0, en.x - p2), y: Math.max(0, en.y - p2), w: Math.min(w, en.x + en.w + p2) - Math.max(0, en.x - p2), h: Math.min(h, en.y + en.h + p2) - Math.max(0, en.y - p2) };
  }

  /* yatay yazı mı: çapraz/dikey filigran ("… ONLINE") metne karışmasın; açı 5 dereceden küçükse yatay */
  function duzMu(tr) { if (!tr) return true; var a = tr[0], b = tr[1]; if (!a && !b) return true; return Math.abs(Math.atan2(b, a)) < 5 * Math.PI / 180; }
  /* şekil resim olarak alındıysa içindeki yazılar (tablo hücreleri vb.) köke tekrar yazılmaz; şıklar şeklin içindeyse eski şıklar kalır */
  function sekilsizAyristir(ogeler, sekil) {
    var tum = ayristir(satirlar(ogeler));
    if (!sekil) return tum;
    var dis = (ogeler || []).filter(function (o) { var cx = o.x + o.w / 2, cy = o.y + o.h / 2; return !(cx >= sekil.x && cx <= sekil.x + sekil.w && cy >= sekil.y && cy <= sekil.y + sekil.h); });
    if (dis.length === (ogeler || []).length) return tum;
    var y = ayristir(satirlar(dis));
    if (y.siklar.length < tum.siklar.length) y.siklar = tum.siklar;
    if (y.numara == null) y.numara = tum.numara;
    return y;
  }
  var API = { satirlar: satirlar, ayristir: ayristir, sekilBul: sekilBul, duzMu: duzMu, sekilsizAyristir: sekilsizAyristir };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  var F = root.FEN = root.FEN || {};

  /* ---------- arayüz ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var OLCEK = 2; // sayfa çizim ölçeği (görsel kalitesi)
  function kirpCanvas(src, r) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(r.w)); c.height = Math.max(1, Math.round(r.h)); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); return c; }
  // görsel en çok 1000 px genişlikte JPEG
  function blobYap(c) {
    var k = Math.min(1, 1000 / c.width), d = c;
    if (k < 1) { d = document.createElement('canvas'); d.width = Math.round(c.width * k); d.height = Math.round(c.height * k); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); }
    return new Promise(function (ok) { d.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.88); });
  }

  // dosya: PDF File/Blob. opt.anahtar: {numara: harf}. Döner: Promise<[{number, page, question, options, correct, cropBox, kaynak:'kirp2', _blob, _onizleme}] | null>
  F.soruKirp = Object.assign(API, {
    ac: async function (dosya, opt) {
      opt = opt || {};
      var lib = await F.pdfMetin.yukle(), doc = await lib.getDocument({ data: new Uint8Array(await dosya.arrayBuffer()) }).promise;
      var N = doc.numPages, sayfa = 1, sayfalar = {}, sorular = (opt.onceki || []).slice(), aktif = -1, kip = 'soru';
      var m = document.createElement('div'); m.className = 'kirp-ekran no-print';
      m.innerHTML = '<div class="kirp-ust"><button class="btn x" data-k="geri">◀</button><b id="kSay">Sayfa 1 / ' + N + '</b><button class="btn x" data-k="ileri">▶</button>' +
        '<span class="kirp-kip"><button class="btn o" data-kip="soru">▭ Soru alanı çiz</button><button class="btn x" data-kip="sekil">🖼 Şekil alanı çiz</button></span>' +
        '<span id="kDur" class="mut" style="flex:1"></span><button class="btn x" data-k="iptal">İptal</button><button class="btn g" data-k="tamam">Soruları kaydet</button></div>' +
        '<div class="kirp-govde"><div class="kirp-sol"><canvas id="kCan"></canvas></div><div class="kirp-sag" id="kList"></div></div>';
      document.body.appendChild(m);
      var can = m.querySelector('#kCan'), ctx = can.getContext('2d');
      function dur(t) { m.querySelector('#kDur').textContent = t; }

      async function sayfaHazirla(n) {
        if (sayfalar[n]) return sayfalar[n];
        var p = await doc.getPage(n), vp = p.getViewport({ scale: OLCEK }), c = document.createElement('canvas');
        c.width = Math.floor(vp.width); c.height = Math.floor(vp.height); await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        var tc = await p.getTextContent(), og = tc.items.map(function (it) {
          var t = lib.Util.transform(vp.transform, it.transform), h = Math.hypot(t[2], t[3]) || Math.abs(t[3]) || 10;
          return { str: it.str, x: t[4], y: t[5] - h, w: (it.width || 0) * OLCEK, h: h, duz: duzMu(it.transform) };
        }).filter(function (o) { return o.str && o.str.trim() && o.duz; });
        return (sayfalar[n] = { c: c, og: og });
      }
      function ciz(gecici) {
        var s = sayfalar[sayfa]; if (!s) return;
        can.width = s.c.width; can.height = s.c.height; ctx.drawImage(s.c, 0, 0);
        sorular.forEach(function (q, i) {
          if (q.page !== sayfa || !q._kutu) return; var b = q._kutu, ak = i === aktif;
          ctx.save(); ctx.lineWidth = ak ? 4 : 2.5; ctx.strokeStyle = ak ? '#ea580c' : '#059669'; ctx.fillStyle = ak ? 'rgba(234,88,12,.10)' : 'rgba(5,150,105,.08)';
          ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h);
          if (q._sekil) { var f = q._sekil; ctx.setLineDash([8, 5]); ctx.strokeStyle = '#7c3aed'; ctx.strokeRect(b.x + f.x, b.y + f.y, f.w, f.h); ctx.setLineDash([]); }
          ctx.fillStyle = ak ? '#ea580c' : '#059669'; ctx.fillRect(b.x, Math.max(0, b.y - 28), 92, 28); ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial'; ctx.fillText((i + 1) + '. soru', b.x + 8, Math.max(20, b.y - 8)); ctx.restore();
        });
        if (gecici && gecici.w > 4 && gecici.h > 4) { ctx.save(); ctx.setLineDash([8, 5]); ctx.lineWidth = 3; ctx.strokeStyle = kip === 'sekil' ? '#7c3aed' : '#ef4444'; ctx.strokeRect(gecici.x, gecici.y, gecici.w, gecici.h); ctx.restore(); }
      }
      async function git(n) { if (n < 1 || n > N) return; sayfa = n; dur('Sayfa açılıyor...'); await sayfaHazirla(n); m.querySelector('#kSay').textContent = 'Sayfa ' + n + ' / ' + N; ciz(); dur(kip === 'soru' ? 'Bir sorunun tamamını (kök + şıklar + şekil) içine alan kutu çiz.' : 'Aktif sorunun şeklini içine alan kutu çiz.'); }

      // kutudaki metin ve şekil → soru
      async function isle(kutu) {
        var s = sayfalar[sayfa], ic = s.og.filter(function (o) { var cx = o.x + o.w / 2, cy = o.y + o.h / 2; return cx >= kutu.x && cx <= kutu.x + kutu.w && cy >= kutu.y && cy <= kutu.y + kutu.h; });
        var bolge = kirpCanvas(s.c, kutu), q = { page: sayfa, _kutu: kutu, kaynak: 'kirp2', cropBox: { xRatio: kutu.x / s.c.width, yRatio: kutu.y / s.c.height, wRatio: kutu.w / s.c.width, hRatio: kutu.h / s.c.height } };
        if (!ic.length) { // taranmış: tüm alan görsel
          q.question = ''; q.options = ['A', 'B', 'C', 'D'].map(function (k) { return { key: k, text: '' }; }); q._sekil = { x: 0, y: 0, w: kutu.w, h: kutu.h }; q._tam = true;
        } else {
          var a = ayristir(satirlar(ic)); q.number = a.numara; q.question = a.soru; q.options = a.siklar.length >= 2 ? a.siklar : ['A', 'B', 'C', 'D'].map(function (k) { return { key: k, text: '' }; });
          var px = bolge.getContext('2d').getImageData(0, 0, bolge.width, bolge.height).data, W = bolge.width;
          var mur = function (x, y) { var i = (y * W + x) * 4; return px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11 < 200; };
          var yerel = ic.map(function (o) { return { str: o.str, x: o.x - kutu.x, y: o.y - kutu.y, w: o.w, h: o.h }; });
          q._sekil = sekilBul(bolge.width, bolge.height, mur, yerel, { enAzYukseklik: 18 * OLCEK });
          if (q._sekil) { a = sekilsizAyristir(yerel, q._sekil); q.number = a.numara; q.question = a.soru; if (a.siklar.length >= 2) q.options = a.siklar; }
        }
        await gorselYap(q); return q;
      }
      async function gorselYap(q) {
        q._blob = null; q._onizleme = '';
        if (!q._sekil) return;
        var s = sayfalar[q.page] || await sayfaHazirla(q.page), b = q._kutu, f = q._sekil, c = kirpCanvas(s.c, { x: b.x + f.x, y: b.y + f.y, w: f.w, h: f.h });
        q._blob = await blobYap(c); q._onizleme = c.toDataURL('image/jpeg', 0.8);
      }
      function liste() {
        var el = m.querySelector('#kList');
        el.innerHTML = '<p class="mut" style="margin-top:0">' + sorular.length + ' soru. Metinler PDF\'ten okundu; yanlışsa düzelt. Doğru cevap anahtardan gelir.</p>' + sorular.map(function (q, i) {
          return '<div class="kirp-s' + (i === aktif ? ' on' : '') + '" data-i="' + i + '"><div class="gb"><b>' + (i + 1) + '. soru</b><small class="mut">s.' + q.page + (q._tam ? ' · taranmış: görsel' : q._sekil ? ' · şekilli' : '') + '</small>' +
            '<span><button class="btn x" data-sec="' + i + '">Seç</button> <button class="btn r" data-sil="' + i + '">Sil</button></span></div>' +
            (q._onizleme ? '<img src="' + q._onizleme + '" alt=""><div><button class="btn x" data-sekilsil="' + i + '">Görseli kaldır</button></div>' : '') +
            '<label>Soru metni<textarea rows="3" data-q="' + i + '" data-f="question">' + esc(q.question) + '</textarea></label>' +
            q.options.map(function (o, j) { return '<label class="kirp-sik"><b>' + o.key + ')</b><input data-q="' + i + '" data-o="' + j + '" value="' + esc(o.text) + '"></label>'; }).join('') +
            '<label class="kirp-sik"><b>Doğru</b><select data-q="' + i + '" data-f="correct"><option value="">—</option>' + q.options.map(function (o) { return '<option' + (o.key === q.correct ? ' selected' : '') + '>' + o.key + '</option>'; }).join('') + '</select></label></div>';
        }).join('');
      }
      m.querySelector('#kList').oninput = function (e) {
        var t = e.target, i = t.getAttribute('data-q'); if (i == null) return; var q = sorular[+i];
        if (t.hasAttribute('data-o')) q.options[+t.getAttribute('data-o')].text = t.value; else q[t.getAttribute('data-f')] = t.value;
      };
      m.querySelector('#kList').onclick = async function (e) {
        var t = (e.target.closest && e.target.closest('button,a,[role="button"],[data-action]')) || e.target, i;
        if ((i = t.getAttribute('data-sil')) != null) { sorular.splice(+i, 1); aktif = Math.min(aktif, sorular.length - 1); liste(); ciz(); return; }
        if ((i = t.getAttribute('data-sekilsil')) != null) { var q = sorular[+i]; q._sekil = null; q._tam = false; await gorselYap(q); liste(); ciz(); return; }
        if ((i = t.getAttribute('data-sec')) != null) { aktif = +i; if (sorular[aktif].page !== sayfa) await git(sorular[aktif].page); liste(); ciz(); }
      };
      // çizim
      var cizim = null;
      function konum(e) { var r = can.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return { x: (p.clientX - r.left) * can.width / r.width, y: (p.clientY - r.top) * can.height / r.height }; }
      can.onpointerdown = function (e) { var p = konum(e); cizim = { x0: p.x, y0: p.y, r: null }; can.setPointerCapture && can.setPointerCapture(e.pointerId); };
      can.onpointermove = function (e) { if (!cizim) return; var p = konum(e); cizim.r = { x: Math.min(cizim.x0, p.x), y: Math.min(cizim.y0, p.y), w: Math.abs(p.x - cizim.x0), h: Math.abs(p.y - cizim.y0) }; ciz(cizim.r); };
      can.onpointerup = async function () {
        var r = cizim && cizim.r; cizim = null; if (!r || r.w < 20 || r.h < 20) { ciz(); return; }
        r = { x: Math.max(0, r.x), y: Math.max(0, r.y), w: Math.min(can.width - Math.max(0, r.x), r.w), h: Math.min(can.height - Math.max(0, r.y), r.h) };
        if (kip === 'sekil') {
          var q = sorular[aktif]; if (!q || q.page !== sayfa) { dur('Önce bu sayfadaki bir soruyu seç (listede "Seç").'); ciz(); return; }
          var b = q._kutu, x0 = Math.max(b.x, r.x), y0 = Math.max(b.y, r.y), x1 = Math.min(b.x + b.w, r.x + r.w), y1 = Math.min(b.y + b.h, r.y + r.h);
          if (x1 - x0 < 10 || y1 - y0 < 10) { dur('Şekil alanı sorunun kutusunun içinde olmalı.'); ciz(); return; }
          q._sekil = { x: x0 - b.x, y: y0 - b.y, w: x1 - x0, h: y1 - y0 }; q._tam = false; await gorselYap(q); liste(); ciz(); dur('Şekil güncellendi.'); return;
        }
        dur('Soru okunuyor...');
        var yeni = await isle(r);
        var an = opt.anahtar || {}, sira = sorular.length + 1; yeni.number = sira; if (an[sira]) yeni.correct = an[sira];
        sorular.push(yeni); aktif = sorular.length - 1; liste(); ciz();
        dur(yeni.question ? 'Soru okundu' + (yeni._sekil ? ' (şekil bulundu)' : '') + '. Sıradaki soruyu çiz.' : 'Metin bulunamadı: alan görsel olarak alındı.');
      };
      m.querySelector('.kirp-kip').onclick = function (e) {
        var b = e.target.closest('[data-kip]'); if (!b) return; kip = b.getAttribute('data-kip');
        m.querySelectorAll('[data-kip]').forEach(function (x) { x.className = 'btn ' + (x === b ? 'o' : 'x'); }); git(sayfa);
      };
      return new Promise(function (ok) {
        m.querySelector('.kirp-ust').addEventListener('click', function (e) {
          var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
          if (k === 'geri') git(sayfa - 1); else if (k === 'ileri') git(sayfa + 1);
          else if (k === 'iptal') { if (!sorular.length || confirm('Kırpılan sorular silinsin mi?')) { m.remove(); ok(null); } }
          else if (k === 'tamam') {
            if (!sorular.length) { dur('Henüz soru çizmedin.'); return; }
            sorular.forEach(function (q, i) { q.number = i + 1; });
            m.remove(); ok(sorular);
          }
        });
        git(1).then(function () { liste(); });
      });
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
