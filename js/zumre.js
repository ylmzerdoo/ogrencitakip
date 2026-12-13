/* Zümre tutanağı yapısı (FEN.zumre). Sabit metin yok: gündem, görüşme ve kararlar YÜKLENEN DOSYANIN kendi yapısından okunur.
   Taslak düzeni (yönetici taslakları, bütün branşlar): dilekçe (toplantı yeri/tarihi, GÜNDEM MADDELERİ, UYGUNDUR) → tutanak (yine GÜNDEM
   MADDELERİ, "GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ", "ALINAN KARARLAR", imza).
   coz(xml)       → { gundem:[{no,metin}], gundemBloklari:[...], gorusme:[{no,baslik,gundemNo,govde,konusmaYeri}], karar:[{no,metin,gundemNo}], sorunlar:[{bolum,mesaj}] }
   dagit(xml, kisiler) → görüşmesi (gövdesi) olan maddelere konuşmacıları eşit dağıtır; yalnız o maddelerin gövdesindeki ad işaretlerini değiştirir.
   yapistir(xml, bolum, metin) → bulunamayan bölümü yapıştırılan numaralı listeyle yazar (yalnız o bölüm; biçim taslaktaki madde paragrafından).
   Madde sayısı sınırsız (20, 50, 100...). Bölümlerin madde sayıları birbirinden farklı olabilir; içerik uydurulmaz, boş numaralı satır eklenmez. */
(function (root) {
  var nodeda = typeof require !== 'undefined' && typeof module !== 'undefined';
  var D = nodeda ? require('./docx-doldur.js') : root.FEN.docx;
  function UP(s) { return String(s || '').toLocaleUpperCase('tr-TR').replace(/\s+/g, ' ').trim(); }
  function norm(s) { return String(s || '').toLocaleLowerCase('tr-TR').replace(/\{\{[^}]*\}\}/g, ' ').replace(/[^a-zçğıöşü0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  var DOLGU = { ve: 1, ile: 1, için: 1, bir: 1, bu: 1, da: 1, de: 1, nin: 1, nın: 1, ın: 1, in: 1, ilgili: 1, olarak: 1, yılı: 1 };
  function kelimeler(s) { return norm(s).split(' ').filter(function (w) { return w.length > 2 && !DOLGU[w]; }).map(function (w) { return w.slice(0, 6); }); }
  function benzer(a, b) { // ortak kelime kökü oranı (kısa olana göre)
    var A = kelimeler(a), B = kelimeler(b); if (!A.length || !B.length) return 0;
    var n = 0, kul = {}; A.forEach(function (w) { var i = B.findIndex(function (x, j) { return !kul[j] && x === w; }); if (i >= 0) { kul[i] = 1; n++; } });
    return n / Math.min(A.length, B.length);
  }
  function numara(pxml) {
    var m = /<w:numPr>([\s\S]*?)<\/w:numPr>/.exec(pxml); if (!m) return null;
    var id = /w:numId w:val="(\d+)"/.exec(m[1]), lv = /w:ilvl w:val="(\d+)"/.exec(m[1]);
    if (id && id[1] === '0') return null; // numId 0 = numarasız
    return { id: id ? id[1] : '?', lv: lv ? +lv[1] : 0 };
  }
  var YAZI_NO = /^\s*(\d{1,3})\s*[.)\-–]\s*(?=\S)/;
  function parcala(xml) {
    return D.paragraflar(xml).map(function (p, i) { var t = D.metin(p.xml); return { i: i, p: p, t: t, s: t.replace(/\s+/g, ' ').trim(), num: numara(p.xml), yno: (YAZI_NO.exec(t) || [])[1] || null }; });
  }
  // başlık tanıma (büyük harfe çevrilmiş kısa paragraflar)
  function gundemBasMi(s) { var u = UP(s).replace(/[:.]+$/, ''); return u.length <= 40 && /^GÜNDEM( MADDELERİ| MADDELER| KONULARI)?$/.test(u); }
  function gorusmeBasMi(s) { var u = UP(s); return u.length <= 90 && /GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ|GÜNDEMİN GÖRÜŞÜLMESİ|MADDELERİN GÖRÜŞÜLMESİ|^GÖRÜŞMELER\b|TOPLANTININ AKIŞI|GÖRÜŞÜLEN KONULAR|^GÜNDEM MADDELERİ VE GÖRÜŞMELER/.test(u); }
  function kararBasMi(s) { var u = UP(s); return u.length <= 140 && /ALINAN KARARLAR|^KARARLAR\b|KARAR(LAR)?:?$/.test(u) && !/KARAR TARİHİ/.test(u); }
  function maddeMi(x) { return !!(x.num || x.yno); }
  function anahtar(x) { return x.num ? 'n' + x.num.id + ':' + x.num.lv : 'y'; }
  function temizMetin(s) { return s.replace(YAZI_NO, '').trim(); }

  // bir başlıktan sonraki numaralı liste: ilk numaralı paragrafın listesi (numId+düzey) madde, başka listeler alt satır
  function liste(P, bas, bitis) {
    var L = [], key = null, bosluk = 0;
    for (var j = bas + 1; j < bitis; j++) {
      var x = P[j]; if (!x.s) { if (L.length && ++bosluk > 3) break; continue; }
      if (!maddeMi(x)) { if (L.length) break; if (j - bas > 6) break; continue; } // başlık ile liste arasında en çok birkaç satır
      bosluk = 0; if (key === null) key = anahtar(x);
      if (anahtar(x) === key) L.push({ pi: j, metin: temizMetin(x.s), yno: x.yno });
      else if (L.length) L[L.length - 1].alt = (L[L.length - 1].alt || 0) + 1;
    }
    return { maddeler: L, key: key, son: L.length ? L[L.length - 1].pi : bas };
  }

  function coz(xml) {
    var P = parcala(xml), sorun = [];
    var gB = [], goB = -1, kB = -1;
    // başlık numaralı madde olamaz; karar başlığı BÜYÜK harfle ya da yalnız "Alınan Kararlar" ("Bir önceki toplantıda alınan kararlar," gündem maddesidir)
    function kararBas(x) { return !maddeMi(x) && kararBasMi(x.s) && (x.s === UP(x.s) || /^(alınan\s+)?kararlar\s*:?$/i.test(x.s)); }
    P.forEach(function (x, j) { if (!x.s || maddeMi(x)) return; if (gorusmeBasMi(x.s)) { if (goB < 0) goB = j; } else if (gundemBasMi(x.s)) gB.push(j); else if (kararBas(x) && goB >= 0 && kB < 0) kB = j; });
    if (kB < 0) P.forEach(function (x, j) { if (kB < 0 && x.s && kararBas(x) && j > (goB >= 0 ? goB : (gB[gB.length - 1] || 0))) kB = j; });
    // gündem blokları (dilekçe + tutanak); asıl liste görüşmeden önceki son blok
    var bloklar = gB.map(function (b) { var l = liste(P, b, goB > b ? goB : (kB > b ? kB : P.length)); return { bas: b, maddeler: l.maddeler }; }).filter(function (b) { return b.maddeler.length; });
    var asil = bloklar.filter(function (b) { return goB < 0 || b.bas < goB; }).pop() || bloklar[bloklar.length - 1] || null;
    var gundem = asil ? asil.maddeler.map(function (m, k) { return { no: +(m.yno || k + 1), metin: m.metin, pi: m.pi }; }) : [];
    if (!gB.length) sorun.push({ bolum: 'gundem', mesaj: '"GÜNDEM MADDELERİ" başlığı bulunamadı.' });
    else if (!gundem.length) sorun.push({ bolum: 'gundem', mesaj: '"GÜNDEM MADDELERİ" başlığının altında numaralı madde bulunamadı (' + (gB[0] + 1) + '. paragraf).' });
    if (bloklar.length > 1) { var say = bloklar.map(function (b) { return b.maddeler.length; }); if (say.some(function (n) { return n !== say[0]; })) sorun.push({ bolum: 'gundem', uyari: true, mesaj: 'Dilekçedeki ve tutanaktaki gündem listelerinin madde sayıları farklı: ' + say.join(' / ') + '.' }); }

    // görüşmeler: başlıktan karar başlığına kadar; madde başı = ilk numaralı listenin paragrafları ya da gündem maddesine çok benzeyen kısa paragraf
    var gorusme = [];
    if (goB < 0) sorun.push({ bolum: 'gorusme', mesaj: '"GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ" başlığı bulunamadı.' });
    else {
      var son = kB > goB ? kB : P.length;
      /* sıkı: aynı listedeki numaralı paragraf yalnız henüz eşleşmemiş bir gündem maddesine benziyorsa (ya da yazılı numarası boş bir
         gündem maddesininse) madde başıdır; benzemeyen numaralı satır ("SINIFLAR", "Öğretim programının;", sayfa başlığı) önceki maddenin
         gövdesidir. Eşleşme sırayı izler (aynı benzerlikte sonraki madde). Görüşme başlıkları gündemden çok farklı yazılmışsa (sıkı eşleşme
         azsa) gevşek: listedeki her numaralı paragraf madde başı. */
      var gorusmeBul = function (siki) {
        var G = [], key = null, kul = {}, sonGi = -1;
        function esle(s, esik) {
          var A = kelimeler(s), C = []; if (!A.length) return -1;
          gundem.forEach(function (g, gi) { if (kul[gi]) return; var B = kelimeler(g.metin); if (!B.length) return; var b = benzer(s, g.metin); if (b >= esik && b * Math.min(A.length, B.length) / Math.max(A.length, B.length) >= .25) C.push({ gi: gi, b: b }); });
          if (!C.length) return -1;
          var ileri = C.filter(function (c) { return c.gi > sonGi; }), H = ileri.length ? ileri : C, en = Math.max.apply(null, H.map(function (c) { return c.b; }));
          return H.filter(function (c) { return c.b >= en * .85; })[0].gi;
        }
        for (var j = goB + 1; j < son; j++) {
          var x = P[j]; if (!x.s) continue;
          var bas = false, gi = -1;
          if (maddeMi(x)) {
            if (key === null && (!gundem.length || !G.length || esle(x.s, .3) >= 0)) key = anahtar(x);
            if (anahtar(x) === key) {
              if (!siki || !gundem.length) bas = true;
              else {
                gi = esle(x.s, .4);
                if (gi < 0 && x.yno) gundem.forEach(function (m, k) { if (gi < 0 && !kul[k] && m.no === +x.yno) gi = k; });
                bas = gi >= 0 || !G.length;
              }
            }
          }
          if (!bas && x.s.length <= 220 && gundem.length) { // numarasız başlık: henüz eşleşmemiş bir gündem maddesine çok benziyor
            gi = esle(x.s, .75); if (gi >= 0 && x.s.length <= gundem[gi].metin.length * 1.6 + 25) bas = true; else gi = -1;
          }
          if (bas) { if (gi >= 0) { kul[gi] = 1; sonGi = gi; } G.push({ pi: j, baslik: temizMetin(x.s), govde: [], yno: x.yno, gi: gi }); continue; }
          if (G.length) G[G.length - 1].govde.push(j);
        }
        return { G: G, kul: kul };
      };
      var sk = gorusmeBul(true), gv = gorusmeBul(false), eslesen = sk.G.filter(function (g) { return g.gi >= 0; }).length;
      var secim = !gundem.length || eslesen >= Math.min(gundem.length, gv.G.length) * .5 ? sk : gv, kul = secim.kul;
      gorusme = secim.G;
      // gündem maddesiyle eşleme: sıkıda bulunan; kalanlar metin benzerliği, sonra yazılı numara
      gorusme.forEach(function (g, k) {
        if (g.gi >= 0) { g.gundemNo = gundem[g.gi].no; g.no = g.gundemNo; return; }
        var en = -1, eb = 0; gundem.forEach(function (m, gi) { if (kul[gi]) return; var b = benzer(g.baslik, m.metin); if (b > eb) { eb = b; en = gi; } });
        if (eb >= .4) { kul[en] = 1; g.gundemNo = gundem[en].no; }
        else if (g.yno && gundem.some(function (m) { return m.no === +g.yno; })) { g.gundemNo = +g.yno; }
        else g.gundemNo = null;
        g.no = g.gundemNo || k + 1;
      });
      if (!gorusme.length) sorun.push({ bolum: 'gorusme', mesaj: '"' + P[goB].s.slice(0, 60) + '" başlığının altında madde bulunamadı (' + (goB + 1) + '. paragraf).' });
      var eslesmeyen = gorusme.filter(function (g) { return g.gundemNo == null; });
      if (eslesmeyen.length) sorun.push({ bolum: 'gorusme', uyari: true, mesaj: eslesmeyen.length + ' görüşme maddesi gündemdeki bir maddeye eşlenemedi: ' + eslesmeyen.slice(0, 3).map(function (g) { return '"' + g.baslik.slice(0, 40) + '"'; }).join(', ') + '.' });
      var gorusmesiz = gundem.filter(function (m) { return !gorusme.some(function (g) { return g.gundemNo === m.no; }); });
      if (gundem.length && gorusmesiz.length && gorusme.length) sorun.push({ bolum: 'gorusme', uyari: true, bilgi: true, mesaj: 'Görüşmesi olmayan gündem maddeleri: ' + gorusmesiz.map(function (m) { return m.no; }).join(', ') + ' (konuşmacı verilmez).' });
    }
    // kararlar
    var karar = [];
    if (kB < 0) sorun.push({ bolum: 'karar', mesaj: '"ALINAN KARARLAR" başlığı bulunamadı.' });
    else {
      var lk = liste(P, kB, P.length);
      karar = lk.maddeler.map(function (m, k) {
        var en = -1, eb = 0; gundem.forEach(function (g, gi) { var b = benzer(m.metin, g.metin); if (b > eb) { eb = b; en = gi; } });
        var ref = /(\d{1,3})\s*\.?\s*(?:gündem\s+)?madde/i.exec(m.metin);
        return { no: k + 1, metin: m.metin, pi: m.pi, gundemNo: ref ? +ref[1] : eb >= .5 ? gundem[en].no : null };
      });
      if (!karar.length) sorun.push({ bolum: 'karar', mesaj: '"' + P[kB].s.slice(0, 60) + '" başlığının altında numaralı karar bulunamadı (' + (kB + 1) + '. paragraf).' });
    }
    gorusme.forEach(function (g) { g.konusmaYeri = g.govde.some(function (j) { return ADRE().test(P[j].t); }); });
    return { gundem: gundem.map(function (g) { return { no: g.no, metin: g.metin }; }), gundemBloklari: bloklar.map(function (b) { return b.maddeler.length; }),
      gorusme: gorusme.map(function (g) { return { no: g.no, baslik: g.baslik, gundemNo: g.gundemNo, govde: g.govde.length, konusmaYeri: g.konusmaYeri }; }),
      karar: karar.map(function (k) { return { no: k.no, metin: k.metin, gundemNo: k.gundemNo }; }),
      sorunlar: sorun, _ic: { P: P, gorusme: gorusme, karar: karar, bloklar: bloklar, goB: goB, kB: kB, gB: gB } };
  }
  function ozet(y) {
    var hata = y.sorunlar.filter(function (s) { return !s.uyari; }), uy = y.sorunlar.filter(function (s) { return s.uyari && !s.bilgi; });
    return { metin: y.gundem.length + ' gündem maddesi, ' + y.gorusme.length + ' görüşme, ' + y.karar.length + ' karar bulundu', hata: hata, uyari: uy,
      bilgi: y.sorunlar.filter(function (s) { return s.bilgi; }), basarisiz: hata.map(function (s) { return s.bolum; }).filter(function (b, i, a) { return a.indexOf(b) === i; }) };
  }

  /* ---------- konuşma dağıtımı ---------- */
  // görüşme gövdesindeki ad işaretleri (konuşan kişi): öğretmen, zümre başkanı/üyesi, konuşmacı
  function ADRE() { return /\{\{(OGRETMEN|ZUMRE_BASKANI|ZUMRE_UYE_\d+|KONUSMACI_[A-Z_]+?)(_KARMA|_BUYUK)?\}\}/g; }
  function karma(ad) { var tk = String(ad).replace(/\s+/g, ' ').trim().split(' '), c = function (w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); }; return tk.length > 1 ? tk.slice(0, -1).map(c).join(' ') + ' ' + tk[tk.length - 1].toLocaleUpperCase('tr') : c(tk[0]); }
  function bicim(ad, b) { return b === '_BUYUK' ? String(ad).toLocaleUpperCase('tr-TR') : b === '_KARMA' ? karma(ad) : ad; }
  // kisiler: [{ad, rol:'ZUMRE_BASKANI'|'ZUMRE_UYE_1'|...}] (en az 2 kişi). Eşit: her kişi ⌊n/k⌋ ya da ⌈n/k⌉ madde.
  function dagit(xml, kisiler) {
    if (/\{\{KONUSMACI_ZUMRE\}\}/.test(xml)) return dagitYer(xml, kisiler);
    var y = coz(xml), I = y._ic, slot = I.gorusme.filter(function (g) { return g.govde.some(function (j) { return ADRE().test(I.P[j].t); }); });
    var n = kisiler.length, sayi = kisiler.map(function () { return 0; }), atama = [];
    if (n < 2 || !slot.length) return { xml: xml, atama: [], sayilar: null, slot: slot.length };
    var yeni = {};
    slot.forEach(function (g, k) {
      var kisi = kisiler[k % n]; sayi[k % n]++; atama.push({ madde: g.no, kisi: kisi.ad });
      g.govde.forEach(function (j) {
        var x = I.P[j], t = x.t, re = ADRE(), m, ops = [];
        while ((m = re.exec(t))) {
          ops.push([m.index, m.index + m[0].length, bicim(kisi.ad, m[2] || '')]);
          // "zümre başkanı X" denen yerde konuşan başkan değilse unvan "öğretmeni" olur
          var once = t.slice(0, m.index), u = /zümre\s+başkanı\s*$/i.exec(once);
          if (u && kisi.rol !== 'ZUMRE_BASKANI') ops.push([u.index, u.index + u[0].length, 'öğretmeni ']);
        }
        if (!ops.length) return;
        var px = x.p.xml; ops.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (o) { px = D.degistir(px, o[0], o[1], o[2]); }); yeni[j] = px;
      });
    });
    var out = '', son = 0; I.P.forEach(function (x, j) { out += xml.slice(son, x.p.start) + (yeni[j] || x.p.xml); son = x.p.end; }); out += xml.slice(son);
    return { xml: out, atama: atama, sayilar: sayi, slot: slot.length };
  }

  /* ---------- yedek: yapıştırılan liste ---------- */
  // "1. ...\n2. ..." → [{no, baslik, satirlar:[...]}]: numaralı satır yeni madde, numarasız satırlar bir önceki maddenin devamı
  function bol(metin) {
    var L = [];
    String(metin || '').split(/\r?\n/).forEach(function (sat) {
      var s = sat.replace(/\s+/g, ' ').trim(); if (!s) return;
      var m = /^(\d{1,3})\s*[.)\-–]\s*(.*)$/.exec(s);
      if (m) L.push({ no: +m[1], baslik: m[2].trim(), satirlar: [] });
      else if (L.length) L[L.length - 1].satirlar.push(s);
      else L.push({ no: 1, baslik: s, satirlar: [] });
    });
    return L.filter(function (x) { return x.baslik || x.satirlar.length; });
  }
  function xmlKac(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // örnek paragrafın biçimi (pPr + ilk run'ın rPr) ile yeni paragraf
  function kopya(ornek, metin, numsuz) {
    var pPr = (/<w:pPr>[\s\S]*?<\/w:pPr>|<w:pPr\/>/.exec(ornek) || [''])[0], rPr = (/<w:r\b[^>]*>\s*(<w:rPr>[\s\S]*?<\/w:rPr>)/.exec(ornek) || ['', ''])[1];
    if (numsuz) pPr = pPr.replace(/<w:numPr>[\s\S]*?<\/w:numPr>/, '');
    var ac = (/^<w:p\b[^>]*>/.exec(ornek) || ['<w:p>'])[0];
    return ac + pPr + '<w:r>' + rPr + '<w:t xml:space="preserve">' + xmlKac(metin) + '</w:t></w:r></w:p>';
  }
  // bolum: 'gundem' | 'gorusme' | 'karar'. Var olan maddelerin yerine yazar; madde yoksa başlığın hemen altına (taslaktaki ilk numaralı paragrafın biçimiyle)
  function yapistir(xml, bolum, metin) {
    var y = coz(xml), I = y._ic, P = I.P, M = bol(metin); if (!M.length) throw new Error('Yapıştırılan metinde madde yok.');
    var ilkNum = P.filter(function (x) { return x.num; })[0], duz = P.filter(function (x) { return x.s && !x.num && x.s.length > 40; })[0];
    var sil = {}, ekle = {}; // ekle[j] = j. paragraftan SONRA yazılacak xml
    function yaz(sonra, xmlParca) { ekle[sonra] = (ekle[sonra] || '') + xmlParca; }
    if (bolum === 'gundem') {
      var bl = I.gB.map(function (b) { return { bas: b, l: liste(P, b, I.goB > b ? I.goB : (I.kB > b ? I.kB : P.length)).maddeler }; });
      if (!bl.length) throw new Error('"GÜNDEM MADDELERİ" başlığı yok: önce taslağa başlığı yazın.');
      bl.forEach(function (b) {
        var ornek = b.l.length ? P[b.l[0].pi].p.xml : ilkNum ? ilkNum.p.xml : P[b.bas].p.xml, sonra = b.l.length ? b.l[b.l.length - 1].pi : b.bas;
        b.l.forEach(function (m) { sil[m.pi] = 1; });
        yaz(sonra, M.map(function (m) { return kopya(ornek, m.baslik); }).join(''));
      });
    } else if (bolum === 'gorusme') {
      if (I.goB < 0) throw new Error('"GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ" başlığı yok: önce taslağa başlığı yazın.');
      var g = I.gorusme, ornekB = g.length ? P[g[0].pi].p.xml : ilkNum ? ilkNum.p.xml : P[I.goB].p.xml;
      var ornekG = g.length && g[0].govde.length ? P[g[0].govde[0]].p.xml : duz ? duz.p.xml : ornekB;
      var sonG = g.length ? (g[g.length - 1].govde.length ? g[g.length - 1].govde[g[g.length - 1].govde.length - 1] : g[g.length - 1].pi) : I.goB;
      g.forEach(function (x) { sil[x.pi] = 1; x.govde.forEach(function (j) { sil[j] = 1; }); });
      yaz(sonG, M.map(function (m) { return kopya(ornekB, m.baslik) + m.satirlar.map(function (s) { return kopya(ornekG, s, true); }).join(''); }).join(''));
    } else if (bolum === 'karar') {
      if (I.kB < 0) throw new Error('"ALINAN KARARLAR" başlığı yok: önce taslağa başlığı yazın.');
      var k = I.karar, ornekK = k.length ? P[k[0].pi].p.xml : ilkNum ? ilkNum.p.xml : P[I.kB].p.xml, sonK = k.length ? k[k.length - 1].pi : I.kB;
      k.forEach(function (x) { sil[x.pi] = 1; });
      yaz(sonK, M.map(function (m) { return kopya(ornekK, [m.baslik].concat(m.satirlar).join(' ')); }).join(''));
    } else throw new Error('Bilinmeyen bölüm: ' + bolum);
    var out = '', son = 0;
    P.forEach(function (x, j) { out += xml.slice(son, x.p.start) + (sil[j] ? '' : x.p.xml) + (ekle[j] || ''); son = x.p.end; }); out += xml.slice(son);
    return { xml: out, madde: M.length };
  }
  /* ---------- boş doldurma yerleri (başka okulun hazır tutanağı, ör. Türkçe zümresi) ----------
     "Müdür Yardımcısı ____" → {{MUDUR_YRD}}, "Okul Müdürü ____" → {{MUDUR}}, "Zümre Başkanı ____" → {{ZUMRE_BASKANI}};
     "Türkçe Öğretmeni ____": tek başına kısa satırsa (katılımcı listesi) sıradaki {{ZUMRE_UYE_n}}, cümle içindeyse konuşma yeri
     {{KONUSMACI_ZUMRE}} (dagitYer eşit dağıtır). Kısa "Zümre Başkanı Ad SOYAD" satırındaki başka okulun adı da işaret olur.
     Noktalı tarih yerlerine ("…../06/2026") ve etiketi tanınmayan çizgilere dokunulmaz. */
  var AD_RE = /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]+(\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]+)*\s+[A-ZÇĞİÖŞÜ]{2,}$/;
  function bosluk(xml) {
    var ps = D.paragraflar(xml), out = '', son = 0, uye = 0, say = { konusma: 0, uye: 0, rol: 0 }, yeni = {};
    ps.forEach(function (p, j) {
      var t = D.metin(p.xml), ops = [], m, re = /_{4,}|-{4,}/g; /* alt çizgi ya da tire boşluğu */
      if (/_{4,}|-{4,}/.test(t)) {
        var cizgi = (t.match(/_{4,}|-{4,}/g) || []).length, kisa = cizgi === 1 && t.replace(/\{\{[^}]*\}\}/g, 'X').replace(/_{4,}|-{4,}/g, '').replace(/\s+/g, ' ').trim().length <= 40;
        while ((m = re.exec(t))) {
          var on = t.slice(Math.max(0, m.index - 45), m.index), k = null;
          if (/müdür\s+yardımcısı\s*$/i.test(on)) k = 'MUDUR_YRD';
          else if (/müdürü?\s*$/i.test(on)) k = 'MUDUR';
          else if (/zümre\s+başkanı\s*$/i.test(on)) k = 'ZUMRE_BASKANI';
          else if (/öğretmen(i|leri)\s*$/i.test(on) || (/yazman/i.test(t) && /(_{4,}|-{4,})\s*ve\s*$/.test(on))) k = kisa ? 'ZUMRE_UYE_' + (++uye) : 'KONUSMACI_ZUMRE';
          if (!k) continue;
          ops.push([m.index, m.index + m[0].length, '{{' + k + '}}']);
          if (k === 'KONUSMACI_ZUMRE') say.konusma++; else if (/^ZUMRE_UYE/.test(k)) say.uye++; else say.rol++;
        }
      } else if (t.length <= 60 && /^\s*zümre\s+başkanı\s+\S/i.test(t)) {
        var ad = t.replace(/^\s*zümre\s+başkanı\s+/i, '').trim();
        if (AD_RE.test(ad)) { var b = t.lastIndexOf(ad); ops.push([b, b + ad.length, '{{ZUMRE_BASKANI}}']); say.rol++; }
      }
      if (!ops.length) return;
      var px = p.xml; ops.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (o) { px = D.degistir(px, o[0], o[1], o[2]); }); yeni[j] = px;
    });
    if (!Object.keys(yeni).length) return { xml: xml, sayi: say };
    ps.forEach(function (p, j) { out += xml.slice(son, p.start) + (yeni[j] || p.xml); son = p.end; }); out += xml.slice(son);
    return { xml: out, sayi: say };
  }
  // {{KONUSMACI_ZUMRE}} yerleri: her yer sıradaki en az konuşmuş kişiye (başkanın kendi "Zümre Başkanı {{ZUMRE_BASKANI}}, ..." cümleleri de sayılır);
  // aynı paragrafta aynı kişi iki kez verilmez (kişi sayısı yetiyorsa). Tek kişi de olabilir.
  function dagitYer(xml, kisiler) {
    var n = kisiler.length, sayi = kisiler.map(function () { return 0; }), atama = [], ps = D.paragraflar(xml), yeni = {}, slot = 0, son = -1;
    if (!n) return { xml: xml, atama: [], sayilar: null, slot: 0 };
    var bi = -1; kisiler.forEach(function (k, i) { if (k.rol === 'ZUMRE_BASKANI' && bi < 0) bi = i; });
    ps.forEach(function (p, j) {
      var t = D.metin(p.xml);
      if (bi >= 0 && t.length > 80) sayi[bi] += (t.match(/\{\{ZUMRE_BASKANI\}\}/g) || []).length;
      if (t.indexOf('{{KONUSMACI_ZUMRE}}') < 0) return;
      var re = /\{\{KONUSMACI_ZUMRE\}\}/g, m, ops = [], bu = [];
      while ((m = re.exec(t))) {
        var sec = -1;
        for (var d = 1; d <= n; d++) { var i = (son + d) % n; if (bu.indexOf(i) >= 0 && bu.length < n) continue; if (sec < 0 || sayi[i] < sayi[sec]) sec = i; }
        sayi[sec]++; son = sec; bu.push(sec); slot++;
        atama.push({ madde: slot, kisi: kisiler[sec].ad });
        ops.push([m.index, m.index + m[0].length, kisiler[sec].rol ? '{{' + kisiler[sec].rol + '}}' : kisiler[sec].ad]); /* rol işareti: ad, diğer yerlerdeki gibi biçimlenir */
      }
      var px = p.xml; ops.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (o) { px = D.degistir(px, o[0], o[1], o[2]); }); yeni[j] = px;
    });
    var out = '', s = 0; ps.forEach(function (p, j) { out += xml.slice(s, p.start) + (yeni[j] || p.xml); s = p.end; }); out += xml.slice(s);
    return { xml: out, atama: atama, sayilar: sayi, slot: slot };
  }
  // Boş bırakılan zümre üyesi (ZUMRE_UYE_n, n≥2) yerleri: kısa satır (katılımcı/imza) silinir (tablo hücresindeyse yalnız yazısı boşalır),
  // cümle içindeki işaret kaldırılır.
  function uyeSil(xml, anahtarlar) {
    if (!anahtarlar.length) return xml;
    var re = new RegExp('\\{\\{(' + anahtarlar.join('|') + ')(_KARMA|_BUYUK)?\\}\\}', 'g'), ps = D.paragraflar(xml), yeni = {}, out = '', son = 0;
    ps.forEach(function (p, j) {
      var t = D.metin(p.xml); re.lastIndex = 0; if (!re.test(t)) return;
      var kalan = t.replace(re, '').replace(/\{\{[^}]*\}\}/g, 'X').replace(/\s+/g, ' ').trim();
      var once = xml.slice(0, p.start), hucre = once.lastIndexOf('<w:tc>') > once.lastIndexOf('</w:tc>') || once.lastIndexOf('<w:tc ') > once.lastIndexOf('</w:tc>');
      if (kalan.length <= 40) { yeni[j] = hucre || /<w:sectPr/.test(p.xml) ? D.degistir(p.xml, 0, t.length, '') : ''; return; }
      var ops = [], m; re.lastIndex = 0; while ((m = re.exec(t))) ops.push([m.index, m.index + m[0].length]);
      var px = p.xml; ops.reverse().forEach(function (o) { px = D.degistir(px, o[0], o[1], ''); }); yeni[j] = px;
    });
    ps.forEach(function (p, j) { out += xml.slice(son, p.start) + (j in yeni ? yeni[j] : p.xml); son = p.end; }); out += xml.slice(son);
    return out;
  }
  /* Şablondaki üye yeri yetmezse (15-20 kişilik zümre): son üye işaretinin bulunduğu kısa satır (katılımcı/imza listesi) ya da
     tablo satırı her yeni üye için biçimiyle kopyalanır, kopyada işaret yeni anahtarla değişir. Cümle içindeki işaret kopyalanmaz. */
  function anahtarDegis(frag, kaynak, yeni) {
    var re = new RegExp('\\{\\{' + kaynak + '(?=[}_])', 'g'), ps = D.paragraflar(frag), out = '', son = 0;
    ps.forEach(function (p) {
      var t = D.metin(p.xml), px = p.xml, ops = [], m; re.lastIndex = 0;
      while ((m = re.exec(t))) ops.push(m.index + 2);
      ops.reverse().forEach(function (i) { px = D.degistir(px, i, i + kaynak.length, yeni); });
      out += frag.slice(son, p.start) + px; son = p.end;
    });
    return out + frag.slice(son);
  }
  function uyeCogalt(xml, kaynak, yeniler) {
    if (!yeniler || !yeniler.length) return xml;
    var re = new RegExp('\\{\\{' + kaynak + '(_KARMA|_BUYUK)?\\}\\}'), ps = D.paragraflar(xml), ekle = [], satirIci = {};
    function kisa(t) { return t.replace(re, '').replace(/\{\{[^}]*\}\}/g, 'X').replace(/\s+/g, ' ').trim().length <= 40; } /* cümle içi değil */
    function cok(t) { return (t.match(/\{\{[^}]*\}\}/g) || []).length > 1; }
    /* 1) "Müdür Yrd. – Başkan – Öğretmen – Üye" gibi yan yana liste: yeni üyeler aynı satıra eklenir (satır tekrarlanmaz) */
    ps.forEach(function (p, j) {
      var t = D.metin(p.xml), m = re.exec(t); if (!m || !kisa(t) || !cok(t)) return;
      var ayr = /\s[–-]\s*\{\{/.test(t) || /\}\}\s*[–-]/.test(t) ? ' – ' : ', ', ek = yeniler.map(function (y) { return ayr + '{{' + y + (m[1] || '') + '}}'; }).join('');
      satirIci[j] = D.degistir(p.xml, m.index + m[0].length, m.index + m[0].length, ek);
    });
    if (Object.keys(satirIci).length) { var o = '', s0 = 0; ps.forEach(function (p, j) { o += xml.slice(s0, p.start) + (j in satirIci ? satirIci[j] : p.xml); s0 = p.end; }); xml = o + xml.slice(s0); ps = D.paragraflar(xml); }
    /* 2) tek başına üye satırı (alt alta liste, imza) ya da tablo satırı: kopyalanır */
    ps.forEach(function (p) {
      var t = D.metin(p.xml), m = re.exec(t); if (!m || !kisa(t) || cok(t)) return;
      var once = xml.slice(0, p.start), tcA = Math.max(once.lastIndexOf('<w:tc>'), once.lastIndexOf('<w:tc ')), tcK = once.lastIndexOf('</w:tc>');
      if (tcA > tcK) { /* tablo hücresi: satır kopyalanır */
        var trA = Math.max(once.lastIndexOf('<w:tr>'), once.lastIndexOf('<w:tr ')), trK = xml.indexOf('</w:tr>', p.end);
        if (trA < 0 || trK < 0) return; trK += 7;
        if (!ekle.some(function (e) { return e.bas === trA; })) ekle.push({ bas: trA, son: trK });
      } else if (!/<w:sectPr/.test(p.xml)) ekle.push({ bas: p.start, son: p.end });
    });
    ekle.sort(function (a, b) { return b.bas - a.bas; }).forEach(function (e) {
      var parca = xml.slice(e.bas, e.son), kop = yeniler.map(function (y) { return anahtarDegis(parca, kaynak, y); }).join('');
      xml = xml.slice(0, e.son) + kop + xml.slice(e.son);
    });
    return xml;
  }
  var api = { coz: coz, ozet: ozet, dagit: dagit, dagitYer: dagitYer, bosluk: bosluk, uyeSil: uyeSil, uyeCogalt: uyeCogalt, yapistir: yapistir, bol: bol, benzer: benzer };
  if (nodeda && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { zumre: api });
})(typeof window !== 'undefined' ? window : globalThis);
