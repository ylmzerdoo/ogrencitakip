/* Günlük plan üretici: yıllık plan haftası + öğretim programı ünite bölümleri -> plan nesnesi -> docx.
   Şablon, programdaki bölüm sırasını izler; etiketler program.js'deki KANON sözlüğünden gelir (yeni sürümde yalnız sözlük genişler). */
(function (root) {
  var P = (root.FEN && root.FEN.program) || (typeof require !== 'undefined' ? require('./program.js') : null);
  var S = (root.FEN && root.FEN.secim) || (typeof require !== 'undefined' ? require('./secim.js') : null);
  /* öğrenme çıktısı kodu: FB.5.1.1 · "TT 7.9.1" · "BTY6.4.2" · Türkçe T.D.5.3 · İngilizce ENG.5.1.L1 ("ENG7.1. L2" da). KB/SDB/OB… beceri kodları çıktı değildir */
  var KOD = /^((?!KB|SDB|OB|[A-ZÇĞİÖŞÜ]+AB)(?:T\.\s?[DOKY]\.\s?\d+\.\d+|ENG\.?\s?\d+\.\s?\d+\.\s?[A-Z]{1,2}\s?\d+|[A-ZÇĞİÖŞÜ]{2,5}[. ]{0,2}\d+\.\d+\.\d+(?:\.\d+)?))\.?(?!\d)\s*(.*)$/;
  function kodDuz(k) { return String(k).replace(/\s+/g, ' ').replace(/([A-ZÇĞİÖŞÜ]) (?=\d)/, '$1.').replace(/\s/g, '').replace(/^([A-ZÇĞİÖŞÜ]{2,5})(?=\d)/, '$1.'); }
  function tr(s) { return s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); }
  function temiz(l) { return l.replace(/^[>D□■•]\s+/, '').replace(/^\s*[^\wÇĞİÖŞÜçğıöşü(]+\s*/, '').trim(); }
  var ETIKET = {}; P.KANON.forEach(function (k) { k[1].forEach(function (e) { ETIKET[e] = k[0]; }); });
  function lev(a, b) { var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; } for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  function etiketBul(l) { // OCR hatalarına dayanıklı: ≥12 harfli etiketlerde en çok 2 harf farkı
    var t = tr(temiz(l)); if (ETIKET[t]) return ETIKET[t]; if (t.length < 12 || t.length > 60) return null;
    var en = null, ed = 3; Object.keys(ETIKET).forEach(function (e) { if (e.length >= 12 && Math.abs(e.length - t.length) <= 2) { var x = lev(t, e); if (x < ed) { ed = x; en = ETIKET[e]; } } }); return en; }
  // düz (OCR / tek sütun) metin: etiket satırı bölüm başlatır
  function duzBol(metin) {
    var bol = [], cur = null;
    metin.split('\n').forEach(function (ham) {
      var l = ham.trim(); if (!l) return;
      if (/^https?:\/\//.test(l) || /^\d{1,2}\.\d{1,2}\.\d{4}\s+\d/.test(l) || /Güncelleme tarihi/.test(l)) return;
      var tur = etiketBul(l);
      if (tur && !/^baslik_/.test(tur)) { cur = { tur: tur, ad: temiz(l), satir: [] }; bol.push(cur); return; }
      if (/^baslik_/.test(tur || '')) return;
      if (cur) cur.satir.push(l);
    });
    return bol;
  }
  var GURULTU = /Öğretmen Yansıtmaları|karekod|akıllı\s*cihaz/i;
  function madde(satirlar) { // boş satır yok; cümle sonu noktalama ile biten satırdan sonra yeni madde
    var out = [], b = '';
    satirlar.filter(function (l) { return !GURULTU.test(l); }).forEach(function (l) { b = b ? b + ' ' + l : l; if (/[.!?]$/.test(l)) { out.push(b); b = ''; } });
    if (b) out.push(b); return out;
  }
  function ciktilar(satir) { // [{bolum, kod, metin, surec[]}]
    var out = [], bolum = '', cur = null;
    satir.forEach(function (l) {
      var m = /^(\d+)\.\s*Bölüm\s*:\s*(.+)$/i.exec(l);
      if (m) { bolum = m[2].trim(); cur = null; return; }
      var k = KOD.exec(l);
      if (k) { cur = { bolum: bolum, kod: kodDuz(k[1]), metin: k[2], surec: [], _s: false }; out.push(cur); return; }
      if (!cur) return;
      if (/^[a-zçğıö<0]\)\s/.test(l) || /^[o<0]\s+\S/.test(l)) { cur.surec.push(l.replace(/^[a-zçğıö<o0]\)?\s*/, '')); cur._s = true; return; }
      if (cur._s && cur.surec.length) cur.surec[cur.surec.length - 1] += ' ' + l; else cur.metin += ' ' + l;
    });
    out.forEach(function (c) { delete c._s; c.metin = c.metin.replace(/\s+/g, ' ').trim(); c.surec = c.surec.map(function (s, i) { return 'abcçdefgğh'.charAt(i) + ') ' + s; }); });
    return out;
  }
  function uygulamalar(satir, kodlar) { // kod başlığına göre {kod: metin}; başlıkla aynı satırda metin de olabilir (Beden: "BES.5.1.1. Öğrencilerin …")
    var o = {}, cur = null;
    satir.forEach(function (l) { var k = KOD.exec(l), kd = k && kodDuz(k[1]); if (k && (!k[2] || (kodlar && kodlar.indexOf(kd) >= 0 && /^[A-ZÇĞİÖŞÜ]/.test(k[2])))) { cur = kd; o[cur] = (o[cur] || []).concat(k[2] || []); } else if (cur) o[cur].push(l); });
    Object.keys(o).forEach(function (k) { o[k] = o[k].join(' '); }); return o;
  }
  function uniteKur(bolumler) { // bolumler: [{tur,satir[]}]
    var u = { ham: {}, ciktilar: [], uyg: {} };
    bolumler.forEach(function (b) { u.ham[b.tur] = (u.ham[b.tur] || []).concat(b.satir); });
    u.ciktilar = ciktilar(u.ham.cikti || []); u.uyg = uygulamalar(u.ham.uygulama || [], u.ciktilar.map(function (c) { return c.kod; }));
    u.uygGenel = Object.keys(u.uyg).length ? '' : (u.ham.uygulama || []).join('\n'); /* Türkçe: uygulamalar koda göre değil, tema için yazılmış */
    ['zengin', 'destek', 'on', 'kopru', 'kabul'].forEach(function (t) { u[t] = madde(u.ham[t] || []); });
    u.kanit = (u.ham.kanit || []).join(' ').split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ])/).map(function (x) { return x.trim(); }).filter(Boolean);
    ['alan', 'kavramsal', 'egilim', 'sdb', 'deger', 'okuryazarlik', 'disiplin', 'beceri_iliski', 'kavram', 'ders_saati'].forEach(function (t) { u[t] = (u.ham[t] || []).join(' '); });
    u.icerik = u.ham.icerik || []; u.paylastir = atamaKur(u); ['zengin', 'destek', 'on', 'kopru', 'kabul', 'kanit'].forEach(function (t) { u['_a_' + t] = u.paylastir(u[t], t === 'kanit'); }); return u;
  }
  // Bu haftanın kazanımlarında geçip ünitenin diğer kazanımlarında geçmeyen ayırt edici kelimeler (ör. Ay haftasında: dolanma, evre)
  var GENEL = /^(bilim|yapab|oluşt|belir|kayde|değer|ilgil|hakkı|özell|model|çıkar|bilgi|nitel|hared|harek|yapıs|topla|ulaş|kulla|doğru)/;
  function kel(t) { return String(t).toLocaleLowerCase('tr').split(/[^a-zçğıöşüâ]+/).filter(function (w) { return w.length >= 5 && !GENEL.test(w); }).map(function (w) { return w.slice(0, 5); }); }
  function ayirtEdici(bu, hepsi) {
    var buKod = bu.map(function (c) { return c.kod; }), bunlar = {}, digerleri = {};
    hepsi.forEach(function (c) { var m = kel(c.metin); m.forEach(function (w) { if (buKod.indexOf(c.kod) >= 0) bunlar[w] = 1; else digerleri[w] = 1; }); });
    return Object.keys(bunlar).filter(function (w) { return !digerleri[w]; });
  }
  // Anahtar kavramlar: virgülle ayrılmış ünite listesinden, haftanın kazanım+süreç+uygulama metninde tüm kelimeleri geçenleri tutar
  function kelimeSet(t) { return String(t).toLocaleLowerCase('tr').replace(/[’'`´][a-zçğıöşü]*/g, '').split(/[^a-zçğıöşüâ]+/).filter(Boolean); }
  function var_mi(w, set) { return set.some(function (x) { return w.length < 4 ? x === w : (x.indexOf(w.slice(0, 4)) === 0 && (w.length < 6 || x.length >= 5)); }); }
  function kavramSec(metin, kanit) {
    var set = kelimeSet(kanit), liste = String(metin).split(/\s*,\s*/).filter(Boolean);
    var sec = liste.filter(function (k) { var ws = kelimeSet(k).filter(function (w) { return !/^(ve|ile|bir)$/.test(w); }); return ws.length && ws.every(function (w) { return var_mi(w, set); }); });
    return sec.length ? sec.join(', ') : metin;
  }
  // Kodsuz ünite listelerini kazanımlara paylaştırır: her madde, kelime ağırlığı (az kazanımda geçen kelime ağır) en yüksek olan kazanım(lar)a gider.
  function kok5(w) { return w.length < 5 ? w : w.slice(0, 5); }
  function govdeSet(t) { var o = {}; kelimeSet(t).forEach(function (w) { if (w.length >= 2 && !/^(ve|ile|bir|bu|için|gibi|olan)$/.test(w)) o[kok5(w)] = 1; }); return o; }
  function atamaKur(u) {
    var kodlar = [], kanit = {};
    u.ciktilar.forEach(function (c) { if (kodlar.indexOf(c.kod) < 0) { kodlar.push(c.kod); kanit[c.kod] = ''; } kanit[c.kod] += ' ' + c.bolum + ' ' + c.metin + ' ' + c.surec.join(' ') + ' ' + (u.uyg[c.kod] || ''); });
    var ev = {}, df = {}, N = kodlar.length, bs = {};
    u.ciktilar.forEach(function (c) { bs[c.kod] = govdeSet(c.bolum); });
    kodlar.forEach(function (k) { ev[k] = govdeSet(kanit[k]); Object.keys(ev[k]).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });
    return function (liste, ardil) { // -> her madde için kod dizisi ([] = genel, her haftada); ardil: eşleşmeyen cümle önceki cümlenin kazanımını alır
      return liste.map(function (m) {
        var ws = govdeSet(m), sk = {}, en = 0;
        kodlar.forEach(function (k) { var t = 0; Object.keys(ws).forEach(function (w) { if (ev[k][w] && df[w] < N) t += Math.log(N / df[w]) * (bs[k][w] ? 3 : 1); }); sk[k] = t; if (t > en) en = t; });
        return en === 0 ? null : kodlar.filter(function (k) { return sk[k] >= en * 0.85; });
      }).map(function (a, i, hepsi) { if (a) return a; return (ardil && i > 0) ? (function f(j) { return hepsi[j] === null && j > 0 ? f(j - 1) : (hepsi[j] || []); })(i - 1) : []; });
    };
  }
  function filtre(liste, atama, kodlar) { return liste.filter(function (m, i) { return !atama[i].length || atama[i].some(function (k) { return kodlar.indexOf(k) >= 0; }); }); }
  // yillikHafta: yillik.js çıktısındaki bir hafta; u: uniteKur çıktısı
  function hafta(yh, u, opt) {
    opt = opt || {}; var kodlar = (yh.kazanim || []).map(function (k) { return k.kod.replace(/\.$/, ''); });
    var cik = u.ciktilar.filter(function (c) { return kodlar.indexOf(c.kod) >= 0; });
    var konu = (yh.konu || []).join(' : '), ay = cik.length ? cik[0].bolum : konu;
    var anahtar = konu || ay; var ek = ayirtEdici(cik, u.ciktilar); var T = anahtar.split(':').pop() + ' ' + ek.join(' ');
    function sc(liste, genel) { var r = S.sec(liste, T, { hepsiYoksa: false }).secili; return genel && liste.length && r.indexOf(liste[0]) < 0 ? [liste[0]].concat(r) : r; }
    var z = { secili: sc(u.zengin), eslesen: true }, d = { secili: sc(u.destek), eslesen: true };
    var ic0 = u.icerik.filter(function (x) { return S.sec([x], anahtar, { hepsiYoksa: false }).eslesen; });
    return {
      hafta: yh.hafta, ay: yh.ay, tarih: yh.tarih, saat: yh.saat, unite: (yh.unite || []).join(' '), konu: konu,
      kazanimlar: (yh.kazanim || []).map(function (k) { return { kod: k.kod, metin: k.metin }; }),
      surec: cik.map(function (c) { return { kod: c.kod, surec: c.surec }; }),
      uygulama: kodlar.map(function (k) { return u.uyg[k] ? { kod: k, metin: u.uyg[k] } : null; }).filter(Boolean),
      icerik: ic0.length ? ic0 : [ay], aramaTerimleri: S.terimler(T), ders_saati: u.ders_saati,
      alan: u.alan, kavramsal: u.kavramsal, egilim: u.egilim, sdb: u.sdb, deger: u.deger, okuryazarlik: u.okuryazarlik, disiplin: u.disiplin, beceri_iliski: u.beceri_iliski,
      kavram: kavramSec(u.kavram, (yh.kazanim || []).map(function (k) { return k.metin; }).concat(cik.map(function (c) { return c.surec.join(' '); }), kodlar.map(function (k) { return u.uyg[k] || ''; })).join(' ')), kabul: filtre(u.kabul, u._a_kabul, kodlar), on: filtre(u.on, u._a_on, kodlar), kopru: filtre(u.kopru, u._a_kopru, kodlar), kanit: filtre(u.kanit, u._a_kanit, kodlar),
      zengin: filtre(u.zengin, u._a_zengin, kodlar), destek: filtre(u.destek, u._a_destek, kodlar), zenginEslesen: true, destekEslesen: true,
      uyari: [].concat(!cik.length ? ['Kazanım kodu programda bulunamadı: ' + kodlar.join(', ')] : [], kodlar.some(function (k) { return !u.uyg[k]; }) ? ['Bazı kazanımların uygulama metni bulunamadı'] : [])
    };
  }
  // ---- Çerçeve birincil kaynak: w = cerceve.oku() haftası; u = uniteKur() (yoksa null) ----
  var CK = /^([A-ZÇĞİÖŞÜ]{1,4}\.\d+(?:\.\d+){2,3}|T\.[DOKY]\.\d+\.\d+|E(?:NG\.)?\d+\.\d+\.[A-Z]{1,2}\d+)\.?\s*(.*)$/;
  /* Türkçe ve İngilizce kazanım hücresi: İngilizce kodlar aynı satırda art arda olabilir, beceri başlıkları (Listening…) atılır, "a) …" satırları süreç bileşenidir */
  function dilBol(t) {
    var s = String(t || ''); if (!/(^|\s)(T\.[DOKY]\.\d+\.\d|E(NG\.)?\d+\.\d+\.[A-Z])/.test(s)) return { ham: s, surec: {} };
    var ham = [], surec = {}, cur = '', alt = false;
    s.replace(/\s+(?=E(?:NG\.)?\d+\.\d+\.[A-Z]{1,2}\d+)/g, '\n').split(/\n+/).forEach(function (l) {
      l = l.trim(); if (!l || /^(listening|spoken interaction|spoken production|speaking|reading|writing|dinleme|dinleme\/izleme|okuma|konuşma|yazma)$/i.test(l)) return;
      var m = CK.exec(l); if (m) { cur = m[1]; alt = false; ham.push(l); surec[cur] = surec[cur] || []; return; }
      if (cur && /^[a-zçğıöşü]\)\s/.test(l)) { alt = true; surec[cur].push(l); return; }
      if (alt && surec[cur].length) surec[cur][surec[cur].length - 1] += ' ' + l; else ham.push(l);
    });
    Object.keys(surec).forEach(function (k) { if (!surec[k].length) delete surec[k]; });
    return { ham: ham.join('\n'), surec: surec };
  }
  /* bir haftada 5'ten çok kazanım varsa (İngilizce: temanın 20+ çıktısı her hafta) uygulama metinleri toplam 9000 karaktere, cümle sonundan kısaltılır */
  function uygKisalt(L) {
    var top = L.reduce(function (a, x) { return a + x.metin.length; }, 0); if (L.length <= 5 || top <= 9000) return L;
    return L.map(function (x) { var sinir = Math.max(160, Math.floor(x.metin.length * 9000 / top)), c = x.metin.replace(/([.!?]) +(?=[A-ZÇĞİÖŞÜ])/g, '$1 \n').split('\n'), o = ''; for (var i = 0; i < c.length && (!o || (o + c[i]).length <= sinir); i++) o += c[i]; return { kod: x.kod, metin: o.trim() }; });
  }
  function jac(a, b) { var A = Object.keys(govdeSet(a)), B = govdeSet(b), i = 0; A.forEach(function (x) { if (B[x]) i++; }); var n = A.length + Object.keys(B).length - i; return n ? i / n : 0; }
  function satirBirlestir(t) { var out = []; String(t || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (l) { if (CK.test(l) || !out.length) out.push(l); else out[out.length - 1] += ' ' + l; }); return out; }
  function surecCerceve(t) { // "FB.5.1.1.\na) ...\nb) ..." -> {kodC: [a) ..., b) ...]}
    var o = {}, cur = null; String(t || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (l) { var m = /^([A-ZÇĞİÖŞÜ]{1,4}\.\d+(?:\.\d+){2,3})\.?$/.exec(l); if (m) { cur = m[1]; o[cur] = []; } else if (cur) { if (/^[a-zçğıö]\)\s/.test(l) || !o[cur].length) o[cur].push(l); else o[cur][o[cur].length - 1] += ' ' + l; } }); return o; }
  function farkBol(t) { var z = [], d = [], mod = null; String(t || '').split(/\n/).forEach(function (l) { l = l.trim(); if (!l) return; if (/^zenginleştirme\s*:?$/i.test(l)) { mod = z; return; } if (/^destekleme\s*:?$/i.test(l)) { mod = d; return; } if (/^farklılaştırma kapsamındaki/i.test(l)) { mod = null; return; } if (mod) { if (/^[-–•]/.test(l) || !mod.length) mod.push(l.replace(/^[-–•]\s*/, '')); else mod[mod.length - 1] += ' ' + l; } }); return { zengin: z, destek: d }; }
  /* FAZ 6: aynı Farklılaştırma hücresini paylaşan haftalar (Excel'de ünite boyunca birleşik hücre) maddeleri bölüşür.
     Her madde, bloktaki haftaların konu + kazanım + süreç metinlerine (bloğun hepsinde geçen kelimeler sayılmaz) en çok benzeyen hafta(lar)a gider;
     hiçbir haftaya benzemeyen genel madde (ör. "eğitsel dijital içerikler") bloğun her haftasında kalır. Sonuç w.farkSec = {zengin, destek}. */
  function farkPaylastir(haftalar) {
    var bloklar = [], son = null;
    function nz(t) { return String(t).replace(/\s+/g, ' ').trim(); } // birleşik hücrenin ilk satırı boşlukça farklı okunabiliyor
    haftalar.forEach(function (w) { if (w.tatil) return; if (!w.fark) { son = null; return; } if (son && son.anahtar === nz(w.fark)) son.ws.push(w); else bloklar.push(son = { fark: w.fark, anahtar: nz(w.fark), ws: [w] }); });
    bloklar.forEach(function (b) {
      var f = farkBol(b.fark), N = b.ws.length;
      if (N < 2) { b.ws[0].farkSec = f; return; }
      var ev = b.ws.map(function (w) { return govdeSet([w.konu, w.kazanimHam, w.surecHam].join(' ')); }), df = {};
      ev.forEach(function (s) { Object.keys(s).forEach(function (k) { df[k] = (df[k] || 0) + 1; }); });
      function dagit(liste) {
        var sec = b.ws.map(function () { return []; }), puan = [];
        liste.forEach(function (m) {
          // tek ortak kelime ("kullan" gibi) yetmez: en az 2 ayırt edici kelime yoksa madde geneldir, her haftaya gider
          var ws = govdeSet(m), sk = ev.map(function (s) { var t = 0, n = 0; Object.keys(ws).forEach(function (k) { if (s[k] && df[k] < N) { t += Math.log(N / df[k]); n++; } }); return n >= 2 ? t / Math.sqrt(Object.keys(s).length) : 0; }), en = Math.max.apply(null, sk);
          sk.forEach(function (t, i) { if (en === 0 || t >= en * 0.6) sec[i].push(m); }); puan.push(sk);
        });
        // hiç madde almayan hafta boş kalmasın: kendisine en yakın madde(ler) (benzerlik > 0) verilir
        // (yoksa bloğun her haftasında geçen kelimeler de sayılarak, en az 2 ortak kelime)
        sec.forEach(function (s, i) { if (s.length || !liste.length) return; var en = Math.max.apply(null, puan.map(function (p) { return p[i]; })); if (en > 0) { liste.forEach(function (m, j) { if (puan[j][i] === en) s.push(m); }); return; }
          var ort = liste.map(function (m) { var n = 0; Object.keys(govdeSet(m)).forEach(function (k) { if (ev[i][k]) n++; }); return n; }), eo = Math.max.apply(null, ort);
          if (eo >= 2) liste.forEach(function (m, j) { if (ort[j] === eo) s.push(m); }); });
        return sec;
      }
      var z = dagit(f.zengin), d = dagit(f.destek);
      b.ws.forEach(function (w, i) { w.farkSec = { zengin: z[i], destek: d[i] }; });
    });
    return haftalar;
  }
  function haftaC(w, u, opt) {
    var dil = dilBol(w.kazanimHam), kz = satirBirlestir(dil.ham).map(function (l) { var m = CK.exec(l); return m ? { kodC: m[1], metin: m[2].trim() } : null; }).filter(Boolean), sc = Object.assign({}, dil.surec, surecCerceve(w.surecHam)), uy = [];
    if (dil.ham !== w.kazanimHam) kz = kz.filter(function (k, i) { return kz.findIndex(function (x) { return x.kodC === k.kodC; }) === i; });
    var prog = u ? u.ciktilar.reduce(function (a, c) { if (!a.some(function (x) { return x.kod === c.kod; })) a.push(c); return a; }, []) : [];
    kz.forEach(function (k) { var best = null, bs = 0; prog.forEach(function (c) { var sk = jac(k.metin, c.metin); if (sk > bs) { bs = sk; best = c; } }); var kp = k.kodC.split('.'), sira = kp.length === 4 ? +kp[3] : 0, oto = sira && prog.length && prog[0].kod.split('.').length === 5 && prog.filter(function (c) { return c.kod.split('.')[2] === kp[2]; })[sira - 1];
      var ayni = prog.filter(function (c) { return c.kod === k.kodC; })[0], sa = ayni ? jac(k.metin, ayni.metin) : 0;
      if (ayni && sa >= 0.3) { best = ayni; bs = sa; k.nasil = 'kod'; } else if (best && bs >= 0.6) { k.nasil = 'metin'; } else if (oto) { best = oto; k.nasil = 'sıra'; bs = Math.max(bs, 0.45); } else if (best && bs >= 0.45) { k.nasil = 'metin'; } else best = null;
      k.kod = best ? best.kod : k.kodC; k.eslesti = !!best; k.skor = bs; k.metinProg = best; });
    var kodlar = kz.filter(function (k) { return k.eslesti; }).map(function (k) { return k.kod; }), uyari = [];
    kz.forEach(function (k) { if (u && !k.eslesti) uyari.push(k.kodC + ' kazanımı programda bulunamadı (benzerlik ' + k.skor.toFixed(2) + ')'); });
    // farkSec (farkPaylastir) varsa maddeler zaten bu haftaya göre seçilmiştir; programla ikinci kez süzülmez
    var f = w.farkSec || farkBol(w.fark), pz = u && !w.farkSec ? u.paylastir(f.zengin) : [], pd = u && !w.farkSec ? u.paylastir(f.destek) : [];
    function fl(l, a) { return !u || w.farkSec ? l : l.filter(function (m, i) { return !a[i].length || a[i].some(function (x) { return kodlar.indexOf(x) >= 0; }); }); }
    var P = u || {};
    return { hafta: w.hafta, ay: w.ay, tarih: w.tarih, saat: w.saat, unite: w.unite, konu: w.konu, icerik: w.konu, ders_saati: P.ders_saati || '',
      kazanimlar: kz.map(function (k) { return { kod: k.kod, metin: k.metin }; }),
      surec: kz.map(function (k) { var ls = sc[k.kodC] || (k.metinProg && kz.length <= 12 ? k.metinProg.surec : []); return { kod: k.kod, surec: ls }; }).filter(function (s) { return s.surec.length || kz.length <= 12; }),
      uygulama: u && u.uygGenel ? u.uygGenel.split('\n').map(function (x) { return { kod: '', metin: x }; }) : uygKisalt(kodlar.map(function (k) { return u.uyg[k] ? { kod: k, metin: u.uyg[k] } : null; }).filter(Boolean)),
      alan: P.alan || '', kavramsal: P.kavramsal || '', egilim: P.egilim || '', sdb: w.sdb.replace(/\n+/g, ', '), deger: w.deger.replace(/\n+/g, ', '), okuryazarlik: w.okuryazarlik.replace(/\n+/g, ', '),
      disiplin: P.disiplin || '', beceri_iliski: P.beceri_iliski || '',
      kavram: u ? kavramSec(P.kavram, kz.map(function (k) { return k.metin; }).concat(kz.map(function (k) { return (sc[k.kodC] || []).join(' '); }), kodlar.map(function (k) { return u.uyg[k] || ''; })).join(' ')) : '',
      kabul: u ? filtre(u.kabul, u._a_kabul, kodlar) : [], on: u ? filtre(u.on, u._a_on, kodlar) : [], kopru: u ? filtre(u.kopru, u._a_kopru, kodlar) : [],
      kanit: w.kanit ? w.kanit.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean) : [], zengin: fl(f.zengin, pz), destek: fl(f.destek, pd), gun: w.gun, uyari: uyari };
  }
  // ---- program PDF metni -> saklanacak kayıt ----
  function bolumlerLayout(metin) { return P.ayristir(metin).filter(function (b) { return b.tur !== 'diger' && !/^baslik_/.test(b.tur); }).map(function (b) { return { tur: b.tur, satir: b.metin.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) }; }); }
  function bolumlerDuz(metin) { return duzBol(metin).map(function (b) { return { tur: b.tur, satir: b.satir }; }); }
  function metaOku(metin) { // "Fen Bilimleri Dersi 7.Sınıf 1. Ünite: Uzay Çağı Teması - ..." (büyük/küçük harf ve İ/ı farkından bağımsız)
    var o = String(metin).replace(/\s+/g, ' ').slice(0, 900), t = o.toLocaleLowerCase('tr'), m = /([a-zçğıöşü ]+?)\s+dersi\s+(\d)\s*\.\s*s[ıi]n[ıi]f\s+(.*?)\s*(?:-\s*türkiye yüzyılı|$)/.exec(t);
    if (!m) return null; var bas = m.index + m[0].indexOf(m[3]), kalan = o.substr(bas, m[3].length), kl = m[3];
    var ders = o.substr(m.index, m[1].length).trim().replace(/^ortaokul\s+/i, '').trim(), u = /^(\d+)\s*\.\s*(ünite|tema|öğrenme alanı)\s*:\s*(.+)$/.exec(kl);
    var baslik = u ? kalan.slice(kalan.indexOf(':') + 1).trim() : kalan; baslik = baslik.replace(/\s+Teması$/i, '').trim();
    return { dersAd: ders, sinif: m[2], no: u ? u[1] : '', tur: u ? u[2] : '', baslik: baslik };
  }
  var api = { bolumlerLayout: bolumlerLayout, bolumlerDuz: bolumlerDuz, metaOku: metaOku, haftaC: haftaC, farkPaylastir: farkPaylastir, duzBol: duzBol, uniteKur: uniteKur, hafta: hafta, ciktilar: ciktilar, madde: madde };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { gunluk: api });
})(typeof window !== 'undefined' ? window : globalThis);
