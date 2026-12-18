/* Eski sitenin çerçeve (Excel) haftasını, günlük plan üreticisinin hafta biçimine çevirir.
   Girdi: parsePlanSheet'in ürettiği öğe {no,label,ay,saat,unite,konu,kazanim,surec,gun,holiday}. */
(function (root) {
  function kazanimBol(t) {
    var s = String(t || ''), re = /([A-ZÇĞİÖŞÜ]{1,4}\.\d+(?:\.\d+){2,3})\.?\s*/g, idx = [], m, out = [];
    while ((m = re.exec(s))) idx.push({ kod: m[1], bas: m.index, son: re.lastIndex });
    idx.forEach(function (x, i) { if (out.some(function (o) { return o.kod === x.kod; })) return; out.push({ kod: x.kod, metin: s.slice(x.son, i + 1 < idx.length ? idx[i + 1].bas : s.length).replace(/\s+/g, ' ').trim() }); });
    return out;
  }
  /* FAZ 13: ekranda yalnız ana (kodlu) kazanım. "Kuvveti ölçer. a) Dinamometre ... b) ..." → "Kuvveti ölçer."
     Alt maddeler a) b) c) ç) ... ilk görüldüğü yerden kesilir; ham veri (kazanimHam, kazanimBol) değişmez, Word/günlük plan aynı kalır. */
  var ALT_RE = /(^|\s)[a-zçğıöşü]\)\s/;
  function anaMetin(m) {
    var s = String(m || ''), x = ALT_RE.exec(s);
    if (x) s = s.slice(0, x.index + x[1].length);
    return s.replace(/\s+/g, ' ').replace(/\s*:\s*$/, '').trim();
  }
  // Satır satır ana metin: "a) …" alt madde satırları (ve onların devam satırları) atılır, satır içindeki "a) …" kesilir,
  // kodla başlamayan satır bir önceki maddenin devamıdır ("… çözümleme" + "yapabilme"). Türkçe "T.D.5.3." gibi kodları da tanır.
  var KOD_BAS = /^([A-ZÇĞİÖŞÜ]{1,4}(?:\.[A-ZÇĞİÖŞÜ]{1,4})*\.\d+(?:\.\d+){1,3})\.?\s*/;
  function satirlar(t) {
    var out = [], alt = false;
    String(t || '').split(/\n+/).forEach(function (l) {
      l = l.replace(/\s+/g, ' ').trim(); if (!l) return;
      var m = KOD_BAS.exec(l);
      if (m) { alt = false; out.push({ kod: m[1], metin: anaMetin(l.slice(m[0].length)) }); return; }
      if (/^\(?[a-zçğıöşü][).]\s/.test(l)) { alt = true; return; }
      // hücrede alt maddelerden sonra kalmış kopuk son sözcük ("… çözümleme" a) b) "yapabilme") ana maddeye eklenir
      if (alt && /^[a-zçğıöşü]+(?: [a-zçğıöşü]+){0,2}$/.test(l) && out.length && out[out.length - 1].kod && !/[.!?:]$/.test(out[out.length - 1].metin)) { out[out.length - 1].metin += ' ' + l; return; }
      if (alt) return;
      var a = anaMetin(l); if (!a) return;
      if (out.length && !/[.!?:]$/.test(out[out.length - 1].metin) && /^[a-zçğıöşü]/.test(a)) out[out.length - 1].metin += ' ' + a; else out.push({ kod: '', metin: a });
      if (ALT_RE.test(l)) alt = true;
    });
    return out.filter(function (x) { return x.kod || x.metin; });
  }
  // ekranda gösterilecek düz metin (konu, ünite, süreç bileşenleri): yalnız kod kalan satırlar atılır
  function anaSatirlar(t) { return satirlar(t).filter(function (x) { return x.metin; }).map(function (x) { return (x.kod ? x.kod + '. ' : '') + x.metin; }).join('\n'); }
  // kodlu ana kazanımlar [{kod, metin}]; kod yoksa satırlar (alt madde satırları atılır) → [{kod:'', metin}]
  function kazanimAna(t) {
    var k = kazanimBol(t);
    if (k.length) return k.map(function (x) { return { kod: x.kod, metin: anaMetin(x.metin) }; });
    return satirlar(t).filter(function (x) { return x.metin; });
  }
  // çerçevedeki ay yazım yanlışları ekranda/Word'de düzgün görünsün ("21-25 Eylü" → "21-25 Eylül")
  function ayDuzelt(s) { return String(s).replace(/\bEylü(?!l)/g, 'Eylül').replace(/\bEkm\b/g, 'Ekim').replace(/\bAğu\b/g, 'Ağustos'); }
  function tarihEtiketi(label) { var s = String(label || ''); var c = s.indexOf(':') >= 0 ? s.split(':').slice(1).join(':').trim() : ''; return ayDuzelt(c || s); }
  function hafta(item) {
    if (item.holiday) return { tatil: true, aciklama: item.label || item.text || 'Tatil', ay: item.ay };
    return { hafta: parseInt(item.no, 10), ay: item.ay, tarih: tarihEtiketi(item.label), saat: item.saat, unite: [item.unite], konu: item.konu ? [item.konu] : [],
      kazanim: kazanimBol(item.kazanim), surecAciklama: item.surec, gunler: item.gun, sinavHaftasi: /sınav/i.test(item.text || '') };
  }
  // Çerçeve sayfasını (sheet_to_json header:1 satırları) haftalara okur; ünite bazlı birleşik hücreleri ünite boyunca taşır.
  function U(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLocaleUpperCase('tr-TR'); }
  function oku(rows) {
    // Başlık satırı: HAFTA (Türkçe), WEEK (İngilizce), WOCHE (Almanca)
    var h = -1, i; for (i = 0; i < Math.min(rows.length, 10); i++) if ((rows[i] || []).some(function (c) { var u = U(c); return u === 'HAFTA' || u === 'WEEK' || u === 'WOCHE'; })) { h = i; break; }
    if (h < 0) return [];
    var hd = rows[h].map(U);
    function col(f) { for (var c = 0; c < hd.length; c++) if (f(hd[c])) return c; return -1; }
    function ilk() { for (var k = 0; k < arguments.length; k++) if (arguments[k] >= 0) return arguments[k]; return -1; }
    var C = { ay: col(function (x) { return x === 'AY' || x === 'MONTH' || x === 'MONAT'; }), hafta: col(function (x) { return x === 'HAFTA' || x === 'WEEK' || x === 'WOCHE'; }),
      saat: col(function (x) { return x.indexOf('DERS') >= 0 || x.indexOf('CLASS') >= 0 || x.indexOf('UNTERRICHTS') >= 0; }),
      // ünite: ÜNİTE / TEMA / ÖĞRENME ALANI / THEME / UNIT / LEKTION (branşa göre değişir)
      unite: ilk(col(function (x) { return x.indexOf('ÜNİTE') >= 0 || x.indexOf('UNITE') >= 0; }), col(function (x) { return x === 'TEMA' || x === 'ÖĞRENME ALANI' || x === 'THEME' || x.indexOf('UNIT') === 0 || x === 'LEKTION'; })),
      konu: ilk(col(function (x) { return x.indexOf('KONU') >= 0; }), col(function (x) { return x.indexOf('İÇERİK ÇERÇEVESİ') === 0 || x === 'CONTENT FRAME' || x === 'INHALTSRAHMEN'; })),
      kaz: col(function (x) { return (x.indexOf('ÖĞRENME ÇIK') >= 0 || x === 'KAZANIM' || x === 'LEARNING OUTCOMES' || x === 'LERNERGEBNISSE' || x.indexOf('LEARNING SKILLS') === 0) && x.indexOf('SÜREÇ') < 0; }),
      surec: col(function (x) { return x.indexOf('SÜREÇ') >= 0 || x === 'PROZESSKOMPONENTEN'; }),
      kanit: col(function (x) { return x.indexOf('ÖLÇME') >= 0 || x.indexOf('ASSESSMENT') >= 0 || x.indexOf('BEWERTUNG') === 0; }), sdb: col(function (x) { return x.indexOf('SOSYAL') >= 0 || x.indexOf('SOCIAL') >= 0 || x.indexOf('SOZIAL') >= 0; }),
      deger: col(function (x) { return x.indexOf('DEĞERLER') >= 0 || x === 'VALUES' || x === 'WERTE'; }),
      oku: col(function (x) { return x.indexOf('OKURYAZARLIK') >= 0 || x.indexOf('LITERACY') >= 0 || x === 'BILDUNGSKOMPETENZEN'; }), gun: col(function (x) { return x.indexOf('BELİRLİ') >= 0 || x.indexOf('NATIONAL') === 0 || x.indexOf('NATIONALE') === 0; }),
      fark: col(function (x) { return x.indexOf('FARKLILAŞTIRMA') >= 0 || x.indexOf('ZENGİNLEŞTİRME') >= 0 || x === 'DIFFERENTIATION' || x === 'DIFFERENZIERUNG'; }) };
    // Türkçe 5-7: kazanımlar tek sütunda değil, dil becerisi sütunlarında (Dinleme/İzleme, Okuma, Konuşma, Yazma)
    var kazSut = C.kaz >= 0 ? [C.kaz] : hd.map(function (x, c) { return /^(DİNLEME|OKUMA|KONUŞMA|YAZMA)/.test(x) ? c : -1; }).filter(function (c) { return c >= 0; });
    // Türkçe 8: "KAZANIM" başlığının altında ikinci başlık satırı DİNLEME/İZLEME, KONUŞMA, OKUMA, YAZMA sütunlarına bölünür (yalnız ilki okunuyordu)
    var alt = (rows[h + 1] || []).map(U).map(function (x, c) { return /^(DİNLEME|OKUMA|KONUŞMA|YAZMA)/.test(x) ? c : -1; }).filter(function (c) { return c >= 0; });
    if (alt.length >= 2) kazSut = alt;
    // Birleştirilmiş hücre (ör. tema birkaç haftaya yayılmış): boş hücre birleşimin sol üst değerini alır (yalnız ünite/konu/kazanım/süreç sütunları)
    // FAZ 6: farklılaştırma, kanıt ve programlar arası bileşen sütunları da birleşimden okunur (önceki bloğun yazısı taşınmasın)
    var dolu = {}; [C.unite, C.konu, C.surec, C.fark, C.kanit, C.sdb, C.deger, C.oku].concat(kazSut).forEach(function (c) { if (c >= 0) dolu[c] = 1; });
    var BR = (rows.birlesik || []).filter(function (m) { return m.r2 > m.r1 && m.r1 > h; });
    function cell(r, c, ri) {
      var v = c < 0 ? '' : String(r[c] == null ? '' : r[c]).replace(/[ \t]+\n/g, '\n').replace(/\n\s*\n+/g, '\n').trim();
      if (!v && ri != null && dolu[c]) for (var k = 0; k < BR.length; k++) { var m = BR[k]; if (ri > m.r1 && ri <= m.r2 && c >= m.c1 && c <= m.c2) { var s = rows[m.r1] || []; return String(s[m.c1] == null ? '' : s[m.c1]).replace(/[ \t]+\n/g, '\n').trim(); } }
      return v;
    }
    function birlesikte(ri, c) { return c >= 0 && BR.some(function (m) { return ri >= m.r1 && ri <= m.r2 && c >= m.c1 && c <= m.c2; }); }
    function kazCell(r, ri) { return kazSut.map(function (c) { return cell(r, c, ri); }).filter(Boolean).join('\n'); }
    var out = [], ay = '', tas = {}, onceki = null;
    for (i = h + 1; i < rows.length; i++) {
      var r = rows[i] || [], hf = cell(r, C.hafta), m = /(\d{1,2})\s*\.?\s*(?:Hafta|Week|Woche)/i.exec(hf) || /(?:Week|Woche)\s*(\d{1,2})/i.exec(hf);
      if (!m) { var line = r.map(function (x) { return String(x || '').trim(); }).filter(Boolean).join(' ');         // tatil yazısı tek hücrede olur; aynı satırın başka sütununda uzun not olabilir (Fen 7: Farklılaştırma notu), satırın tamamına bakılmaz
        var th = r.map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); }).filter(function (x) { return /TATİL|BAYRAM|HOLIDAY|BREAK|EID |FERIEN|OPFERFEST/i.test(x) && x.length < 180; })[0];
        if (!th && /TATİL|BAYRAM|HOLIDAY/i.test(line) && line.length < 180) th = line;
        if (th) {
          // arka arkaya iki tatil satırı aynı takvim haftasıdır (ör. ara tatil haftasındaki Ramazan Bayramı): tek satır olur, ara tatil önce yazılır
          var son = out[out.length - 1], yeni = th.slice(0, 160);
          if (son && son.tatil) son.aciklama = /ARA TATİL|YARIYIL|SÖMESTR|BREAK|SEMESTER|FERIEN/i.test(yeni) && !/ARA TATİL|YARIYIL|SÖMESTR|BREAK|SEMESTER|FERIEN/i.test(son.aciklama) ? yeni + ' / ' + son.aciklama : son.aciklama + ' / ' + yeni;
          else out.push({ tatil: true, aciklama: yeni, ay: ay });
        } continue; }
      if (cell(r, C.ay)) ay = cell(r, C.ay);
      var w = { hafta: +m[1], ay: ay, tarih: tarihEtiketi(hf.replace(/\n/g, ' ')), saat: cell(r, C.saat), unite: cell(r, C.unite, i).replace(/\s+/g, ' '), konu: cell(r, C.konu, i), kazanimHam: kazCell(r, i), surecHam: cell(r, C.surec, i),
        kanit: cell(r, C.kanit, i), sdb: cell(r, C.sdb, i), deger: cell(r, C.deger, i), okuryazarlik: cell(r, C.oku, i), gun: cell(r, C.gun), fark: cell(r, C.fark, i) };
      var yeni = w.unite && (!onceki || w.unite !== onceki.unite), SUT = { sdb: C.sdb, deger: C.deger, okuryazarlik: C.oku, fark: C.fark, kanit: C.kanit };
      // boş hücre önceki haftanınkini yalnız birleşik hücre bilgisi yoksa alır (birleşimin içindeki boş hücre o bloğa aittir, önceki bloğa değil)
      ['sdb', 'deger', 'okuryazarlik', 'fark', 'kanit'].forEach(function (k) { if (w[k]) tas[k] = w[k]; else if (birlesikte(i, SUT[k])) tas[k] = ''; else if (!yeni && tas[k]) w[k] = tas[k]; else if (yeni) tas[k] = ''; });
      if (!w.unite && onceki) w.unite = '';
      if (w.unite) onceki = w; out.push(w);
    }
    ayTarihten(out);
    return out;
  }
  /* AY sütunu birleşik hücre olunca yalnız ilk satırda yazılı; sonraki ay yazısına kadar eski ay taşınıyordu
     (Sosyal 5'te Aralık 10 hafta). Haftanın tarihi sütundaki ayı içermiyorsa ay tarihten (aralığın ortası) alınır;
     tatil satırı kendi yazısındaki tarihten, yoksa önceki haftadan bir hafta sonrasından. */
  var AY_AD = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];
  function ayTarihten(out) {
    var onceBas = null;
    out.forEach(function (w) {
      var a = tarihAraligi(w.tatil ? w.aciklama : w.tarih, 2026), sut = ayNo(String(w.ay || '').trim());
      if (a) {
        var m1 = a.bas.getMonth() + 1, m2 = a.bit.getMonth() + 1;
        if (sut !== m1 && sut !== m2) w.ay = AY_AD[new Date((a.bas.getTime() + a.bit.getTime()) / 2).getMonth()];
        if (!w.tatil) onceBas = a.bas;
      } else if (w.tatil && onceBas) {
        var m = new Date(onceBas.getTime() + 7 * 86400000).getMonth() + 1;
        if (sut !== m) w.ay = AY_AD[m - 1];
        onceBas = new Date(onceBas.getTime() + 7 * 86400000);
      }
      var n = ayNo(String(w.ay || '').trim());
      if (n) w.ay = AY_AD[n - 1];
    });
  }
  var AYLAR = { ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6, temmuz: 7, ağustos: 8, eylül: 9, ekim: 10, kasım: 11, aralık: 12, january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    januar: 1, februar: 2, märz: 3, mai: 5, juni: 6, juli: 7, oktober: 10, dezember: 12 };
  // tam ad; yoksa ilk üç harf (dosyalardaki yazım yanlışları: Eylü, Nowember, Dezemeber)
  function ayNo(t) { var s = String(t).toLocaleLowerCase('tr'); if (AYLAR[s]) return AYLAR[s]; var u = s.slice(0, 3).replace(/w/g, 'v'); if (u.length < 3) return 0; for (var k in AYLAR) if (k.slice(0, 3) === u) return AYLAR[k]; return 0; }
  // "21-25 Eylül" / "28 Eylül-2 Ekim" -> {bas: Date, bit: Date}; baslangicYili: eğitim yılının başladığı yıl (2026)
  function tarihAraligi(etiket, yil) {
    var t = String(etiket || '').toLocaleLowerCase('tr').replace(/(\d)\./g, '$1'), y =function (a) { return a >= 9 ? yil : yil + 1; }, d = function (g, a) { return new Date(y(a), a - 1, g, 12); };
    var c = /(\d{1,2})\s*([a-zçğıöşüä]+)\s*[-–\/]\s*(\d{1,2})\s*([a-zçğıöşüä]+)/.exec(t);
    if (c && ayNo(c[2]) && ayNo(c[4])) return { bas: d(+c[1], ayNo(c[2])), bit: d(+c[3], ayNo(c[4])) };
    var s = /(\d{1,2})\s*[-–\/]\s*(\d{1,2})\s*([a-zçğıöşüä]+)/.exec(t);
    if (s && ayNo(s[3])) return { bas: d(+s[1], ayNo(s[3])), bit: d(+s[2], ayNo(s[3])) };
    return null;
  }
  function suAnkiHafta(haftalar, yil, simdi) { var now = simdi || new Date(), son = null; for (var i = 0; i < haftalar.length; i++) { var w = haftalar[i]; if (w.tatil) continue; var a = tarihAraligi(w.tarih, yil); if (!a) continue; var bit = new Date(a.bit.getTime() + 2 * 86400000); if (now >= a.bas && now <= bit) return w.hafta; if (a.bas <= now) son = w.hafta; } return son; }
  var api = { hafta: hafta, kazanimBol: kazanimBol, kazanimAna: kazanimAna, anaMetin: anaMetin, anaSatirlar: anaSatirlar, oku: oku, tarihAraligi: tarihAraligi, suAnkiHafta: suAnkiHafta };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { cerceve: api });
})(typeof window !== 'undefined' ? window : globalThis);
