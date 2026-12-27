/* Kulüp evrakı (saf; tarayıcı ve node). Eski office.js kulup* mantığının yeni sisteme uyarlanmışı:
   - coz(xml): herhangi bir okulun / kulübün Word dosyasından (yönetmelik, iç tüzük, yıllık plan) kulüp adı, çalışma alanları
     ve AY -> etkinlikler planı çıkarılır (eski kulupGuessTitle, kulupAreaLines, kulupCollectPlan).
   - doldur(xml, kulup): sistemin standart (işaretli) kulüp taslaklarında kulübe özgü yerler doldurulur:
       * "AYLAR | ... FAALİYETLER" tabloları: her satırın ay(lar)ına plandaki etkinlikler ("GERÇEKLEŞTİRİLEN" başlıklıda geçmiş zaman)
         (ay hücresinde {{AY_BUYUK}} işareti varsa sırayla EYLÜL, EKİM... yazılır: her satıra aynı ay gelmesin)
       * aylık rapor: "FAALİYET TARİHİ | YAPILAN ÇALIŞMALAR" tablosu ve "ALINAN SONUÇLAR" paragrafları seçilen ayın etkinlikleriyle
       * yönetmelik: "... ÇALIŞMA ALANI" başlığının altındaki maddeler kulübün çalışma alanlarıyla
     Satır / paragraf biçimi taslaktan kopyalanır; plan yoksa taslaktaki yazılar kalır. */
(function (root) {
  var nodeda = typeof require !== 'undefined' && typeof module !== 'undefined';
  var T = nodeda ? require('./tablo.js') : root.FEN.tablo;
  var AYLAR = ['EYLÜL', 'EKİM', 'KASIM', 'ARALIK', 'OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS'];
  var UP = function (s) { return String(s == null ? '' : s).toLocaleUpperCase('tr'); };
  var bosluk = function (s) { return String(s == null ? '' : s).replace(/[\s ]+/g, ' ').trim(); };
  var HARF = 'A-ZÇĞİÖŞÜa-zçğıöşü';
  var duz = function (x) { return bosluk(T.metin(x)); };

  /* ---------- yardımcılar ---------- */
  // Yazıda geçen ay adları (takvim sırasıyla)
  function aylar(s) { var u = UP(s); return AYLAR.filter(function (a) { return new RegExp('(^|[^' + HARF + '])' + a + '(?![' + HARF + '])').test(u); }); }
  function ayEtiketiMi(s) {
    var t = bosluk(s), hs = aylar(t); if (!hs.length) return false;
    var kalan = UP(t); hs.forEach(function (a) { kalan = kalan.split(a).join(' '); });
    return kalan.replace(/20\d\d/g, ' ').replace(/AYI|HAFTA(SI)?|DÖNEM/g, ' ').replace(/[\d.\-–—\/()]+/g, ' ').replace(/\s+/g, '').length < 4;
  }
  var BAS = /^(?:\d{1,2}\s*[.)-]\s*|[a-zçğıöşü]\s*[.)]\s+|[-–•▪●■◦*]\s*)/;
  function sade(l) { return bosluk(String(l || '').replace(BAS, '')); }
  // Bir hücredeki satırlar: paragraflar, numaralı maddeler aynı paragrafta olsa da ayrılır ("1. ... 2. ...")
  function maddeler(satirlar) {
    var out = [];
    satirlar.forEach(function (l) {
      String(l || '').split(/\s+(?=\d{1,2}\s*[.)]\s+[^\d\s])/).forEach(function (p) { var c = sade(p); if (c && c.length > 2 && out.indexOf(c) < 0) out.push(c); });
    });
    return out;
  }
  function paragrafYazilari(x) { return T.ust(x, 'w:p').map(function (p) { return bosluk(T.metin(p.xml)); }).filter(Boolean); }
  var KUCUK = /^(ve|ile|veya|de|da|için)$/i;
  function baslik(s) { // "BİLİM-FEN VE TEKNOLOJİ" -> "Bilim-Fen ve Teknoloji"
    return bosluk(s).split(' ').map(function (w, i) {
      if (i && KUCUK.test(w)) return w.toLocaleLowerCase('tr');
      return w.split(/([-–])/).map(function (p) { return p.length > 1 ? p.charAt(0).toLocaleUpperCase('tr') + p.slice(1).toLocaleLowerCase('tr') : p; }).join('');
    }).join(' ');
  }

  /* ---------- dış dosyadan kulüp bilgisi ---------- */
  function adTemizle(s) {
    s = bosluk(s).replace(/^.*(?:YILI|Yılı|OKULU|Okulu|ORTAOKULU|Ortaokulu|MÜDÜRLÜĞÜ|Müdürlüğü)\s+/, '').replace(/^[\s:.\-–]+|[\s:.\-–]+$/g, '').replace(/\s+(SOSYAL|Sosyal)$/, '');
    s = s.replace(/^(?:SOSYAL\s+KULÜBÜN\s+ADI|Kulübün\s+adı|KULÜBÜN\s+ADI)\s*:?\s*/i, '');
    if (s.length < 3 || s.length > 60 || /[{}()]/.test(s)) return '';
    return s === UP(s) ? baslik(s) : s;
  }
  function adBul(satirlar) {
    var metin = satirlar.join('\n'), m, desen = [
      /Kulübün\s+adı\s*:?\s*([^\n]{3,60}?)\s+Kulübü(?:dür|’dür|'dür)?\b/i,
      /KULÜBÜN\s+ADI\s*:\s*([^\n]{3,60}?)\s+KULÜBÜ/,
      /([^\n]{3,60}?)\s+(?:Kulübü|KULÜBÜ)\s+(?:İç\s+Tüz|İÇ\s+TÜZ|Yönetmeli|YÖNETMELİ|Yıllık|YILLIK|Çalışma|ÇALIŞMA|Dönem|DÖNEM|Yıl\s+Sonu|YIL\s+SONU|Aylık|AYLIK|Sene\s+Başı|SENE\s+BAŞI)/,
      /^([^\n]{3,60}?)\s+(?:Kulübü|KULÜBÜ)\s*$/m,
      /^([^\n]{3,60}?)\s+(?:Kulübünün|KULÜBÜNÜN)\s+(?:Çalışma|ÇALIŞMA|İş|İŞ)/m]; // FAZ 21
    for (var i = 0; i < desen.length; i++) if ((m = desen[i].exec(metin))) { var a = adTemizle(m[1]); if (a) return a; }
    return '';
  }
  var ALAN_DUR = /tutacağı|defter ve dosya|sorumlu olduğu|iş ?birliği yapacağı|yürürlük|^madde\b|bölüm(?![a-zçğıöşü])|^toplum hizmeti|görevli öğrenci|paydaşlarla/i;
  function alanBul(satirlar) {
    var bas = -1; satirlar.forEach(function (l, i) { if (bas < 0 && /ÇALIŞMA ALAN|FAALİYET ALAN/.test(UP(l)) && l.length < 120) bas = i; });
    if (bas < 0) return [];
    var out = [];
    for (var i = bas + 1; i < satirlar.length && out.length < 12; i++) {
      var l = satirlar[i]; if (ALAN_DUR.test(l)) break;
      if (/:\s*$/.test(l) || /şunlardır|şu alanlarda|kapsamında yürüt/i.test(l)) continue;
      var c = sade(l); if (c.length >= 15 && out.indexOf(c) < 0) out.push(c);
    }
    return out;
  }
  // FAZ 21: "... Kulübünün İş Birliği Yapacağı Diğer Eğitici Kulüpler" altındaki kulüp adları
  var IB_BAS = /İŞ\s*BİRLİĞİ\s+YAPACAĞI|İŞBİRLİĞİ\s+YAPACAĞI/, IB_DUR = /tutacağı|defter ve dosya|sorumlu olduğu|çalışma alan|yürürlük|^madde\b|bölüm(?![a-zçğıöşü])|görevli öğrenci|toplum hizmeti|danışman/i;
  function isbirligiBul(satirlar) {
    var bas = -1; satirlar.forEach(function (l, i) { if (bas < 0 && IB_BAS.test(UP(l)) && l.length < 160) bas = i; });
    if (bas < 0) return [];
    var out = [];
    for (var i = bas + 1; i < satirlar.length && out.length < 15; i++) {
      var l = satirlar[i]; if (IB_DUR.test(l) || IB_BAS.test(UP(l))) break;
      if (/:\s*$/.test(l)) continue;
      String(l).split(/\s*[,;]\s*|\s+(?=\d{1,2}\s*[.)]\s)/).forEach(function (p) { var c = sade(p).replace(/[.]+$/, ''); if (c.length >= 3 && c.length <= 80 && out.indexOf(c) < 0) out.push(c); });
    }
    return out;
  }
  var BASLIK_SATIR = /^(AYLAR|AY|SÜRE|AMAÇ|HAFTA|HAFTALAR|TARİH|ETKİNLİKLER|YAPILACAK ETKİNLİKLER|YAPILACAK ÇALIŞMALAR|GERÇEKLEŞTİRİLEN FAALİYETLER|FAALİYETLER|AÇIKLAMA|SORUMLULAR|BELİRLİ GÜN VE HAFTALAR)$/;
  function planBul(xml) {
    var plan = {};
    function ekle(ay, ls) { plan[ay] = plan[ay] || []; ls.forEach(function (l) { if (!ayEtiketiMi(l) && !BASLIK_SATIR.test(UP(l)) && plan[ay].indexOf(l) < 0) plan[ay].push(l); }); }
    T.ust(xml, 'w:tbl').forEach(function (t) {
      var simdiki = null;
      T.satirlar(t.xml).forEach(function (r) {
        var cs = T.hucreler(r.xml); if (cs.length < 2) return;
        var yazilar = cs.map(function (c) { return paragrafYazilari(c.xml); }), ayK = -1;
        for (var k = 0; k < Math.min(3, cs.length - 1); k++) if (yazilar[k].length && ayEtiketiMi(yazilar[k].join(' '))) { ayK = k; break; }
        var hs = ayK >= 0 ? aylar(yazilar[ayK].join(' ')) : [];
        if (!hs.length) { // dikey birleşik ay hücresinin devamı
          if (!simdiki || !/<w:vMerge\/>|<w:vMerge w:val="continue"\/>/.test(r.xml)) { simdiki = null; return; }
          hs = simdiki; ayK = 0;
        }
        var en = [];
        yazilar.forEach(function (y, k) { if (k === ayK || ayEtiketiMi(y.join(' '))) return; if (y.join(' ').length > en.join(' ').length) en = y; });
        var ls = maddeler(en); simdiki = hs.slice(-1);
        if (hs.length === 1) ekle(hs[0], ls);
        else { var n = Math.max(1, Math.ceil(ls.length / hs.length)); hs.forEach(function (a, i) { ekle(a, ls.slice(i * n, (i + 1) * n)); }); }
      });
    });
    Object.keys(plan).forEach(function (k) { if (!plan[k].length) delete plan[k]; });
    return plan;
  }
  // xml: dış dosyanın word/document.xml'i. Dönen: {ad, alanlar:[...], plan:{EYLÜL:[...]}}
  function coz(xml) {
    var satirlar = paragrafYazilari(xml);
    return { ad: adBul(satirlar), alanlar: alanBul(satirlar), plan: planBul(xml), isbirligi: isbirligiBul(satirlar) };
  }

  /* ---------- plan maddesini geçmiş zamana çevirme (rapor) ---------- */
  var KURAL = [
    [/yapılacak(?:tır)?/gi, 'yapıldı'], [/edilecek(?:tir)?/gi, 'edildi'], [/hazırlanacak(?:tır)?/gi, 'hazırlandı'], [/anlatılacak(?:tır)?/gi, 'anlatıldı'],
    [/oluşturulacak(?:tır)?/gi, 'oluşturuldu'], [/seçilecek(?:tir)?/gi, 'seçildi'], [/verilecek(?:tir)?/gi, 'verildi'], [/sergilenecek(?:tir)?/gi, 'sergilendi'],
    [/yayınlanacak(?:tır)?/gi, 'yayınlandı'], [/değerlendirilecek(?:tir)?/gi, 'değerlendirildi'], [/kurulacak(?:tır)?/gi, 'kuruldu'], [/toplanacak(?:tır)?/gi, 'toplandı'],
    [/belirlenecek(?:tir)?/gi, 'belirlendi'], [/sağlanacak(?:tır)?/gi, 'sağlandı'], [/tamamlanacak(?:tır)?/gi, 'tamamlandı'], [/uygulanacak(?:tır)?/gi, 'uygulandı'],
    [/incelenecek(?:tir)?/gi, 'incelendi'], [/paylaşılacak(?:tır)?/gi, 'paylaşıldı'], [/eklenecek(?:tir)?/gi, 'eklendi'], [/düzenlenecek(?:tir)?/gi, 'düzenlendi'],
    [/gerçekleştirilecek(?:tir)?/gi, 'gerçekleştirildi'], [/kutlanacak(?:tır)?/gi, 'kutlandı'], [/okunacak(?:tır)?/gi, 'okundu'], [/izlenecek(?:tir)?/gi, 'izlendi'],
    [/yapılması/gi, 'yapıldı'], [/edilmesi/gi, 'edildi'], [/hazırlanması/gi, 'hazırlandı'], [/anlatılması/gi, 'anlatıldı'], [/oluşturulması/gi, 'oluşturuldu'],
    [/seçilmesi/gi, 'seçildi'], [/verilmesi/gi, 'verildi'], [/sergilenmesi/gi, 'sergilendi'], [/yayınlanması/gi, 'yayınlandı'], [/değerlendirilmesi/gi, 'değerlendirildi'],
    [/kurulması/gi, 'kuruldu'], [/toplanması/gi, 'toplandı'], [/belirlenmesi/gi, 'belirlendi'], [/sağlanması/gi, 'sağlandı'], [/tamamlanması/gi, 'tamamlandı'],
    [/uygulanması/gi, 'uygulandı'], [/incelenmesi/gi, 'incelendi'], [/paylaşılması/gi, 'paylaşıldı'], [/eklenmesi/gi, 'eklendi'], [/düzenlenmesi/gi, 'düzenlendi'],
    [/gerçekleştirilmesi/gi, 'gerçekleştirildi'], [/kutlanması/gi, 'kutlandı'],
    [/amaçlanır/gi, 'amaçlandı'], [/hazırlanır/gi, 'hazırlandı'], [/anlatılır/gi, 'anlatıldı'], [/oluşturulur/gi, 'oluşturuldu'], [/seçilir/gi, 'seçildi'], [/verilir/gi, 'verildi'],
    [/sergilenir/gi, 'sergilendi'], [/yayınlanır/gi, 'yayınlandı'], [/değerlendirilir/gi, 'değerlendirildi'], [/kurulur/gi, 'kuruldu'], [/toplanır/gi, 'toplandı'],
    [/belirlenir/gi, 'belirlendi'], [/sağlanır/gi, 'sağlandı'], [/başlanır/gi, 'başlandı'], [/tamamlanır/gi, 'tamamlandı'], [/uygulanır/gi, 'uygulandı'],
    [/incelenir/gi, 'incelendi'], [/paylaşılır/gi, 'paylaşıldı'], [/eklenir/gi, 'eklendi'], [/düzenlenir/gi, 'düzenlendi'], [/gerçekleştirilir/gi, 'gerçekleştirildi'],
    [/yapılır/gi, 'yapıldı'], [/edilir/gi, 'edildi']];
  function yapildi(l) {
    var t = sade(l).replace(/[\s.,;:]+$/, ''); if (!t) return '';
    /* kazanım maddesi "…alışkanlığı edinebilme" → "…alışkanlığı edinmeye yönelik çalışmalar yapıldı." */
    var yb = /^(.*\S)\s+([A-Za-zÇĞİÖŞÜçğıöşü]+?)y?(abilme|ebilme)$/.exec(t);
    if (yb) return yb[1] + ' ' + yb[2] + (yb[3] === 'abilme' ? 'maya' : 'meye') + ' yönelik çalışmalar yapıldı.';
    /* belirli gün/hafta adı: "Dünya AIDS Günü (1 Aralık)" → "… ile ilgili etkinlikler yapıldı." */
    if (/(Günü|Haftası|Günleri|Bayramı|Yılı)\s*(\([^)]*\))?$/.test(t) && !/m[ae]s[ıi]\b/.test(t)) return t + ' ile ilgili etkinlikler yapıldı.';
    if (/(yapıldı|edildi|alındı|olundu|landı|lendi|uldu|üldü|ndı|ndi|ıldı|ildi|tı|ti|dı|di)\s*$/i.test(t)) return t + '.';
    // "üyelerinin belirlenmesi" -> "üyeleri belirlendi", "planın hazırlanması" -> "plan hazırlandı"
    var y = t.replace(/(\S+)(\s+\S+m[ae]s[ıi])(?=[\s.,;]|$)/g, function (m, a, b) {
      if (/l[ae]r[ıi]n$/.test(a)) a = a.slice(0, -2); else if (/([ıiuü])n\1n$/.test(a)) a = a.slice(0, -3); // yapı-nın, kutu-nun (plan-ın değil)
      else if (/[aeoö]n[ıiuü]n$/.test(a)) a = a.slice(0, -2); else if (/[^aeıioöuü][ıiuü]n$/.test(a) && a.length > 4 && !/^(bugün|düğün|dün)$/i.test(a)) a = a.slice(0, -2).replace(/b$/, 'p').replace(/d$/, 't').replace(/c$/, 'ç').replace(/ğ$/, 'k');
      return a + b;
    });
    var tamlayanYok = y === t;
    // fiil yalnız cümle/yan cümle sonunda çekimlenir: "gezilecek yerlere" (sıfat-fiil) "gezildi yerlere" olmaz
    var SON = '(?=[.,;:!]|\\s*$|\\s+(?:ve|veya|ile|ya da)\\s)';
    KURAL.forEach(function (k) { y = y.replace(new RegExp(k[0].source + SON, 'gi'), k[1]); });
    // "…çalışmaların öğrencilere aktarılması" → "…çalışmalar öğrencilere aktarıldı": sondaki -ması'nın tamlayanı uzaktaysa da yalın olur
    if (/m[ae]s[ıi]\s*$/.test(t) && tamlayanYok) {
      var ks = y.split(' '); // son çoğul tamlayan: "isimlerinin" → "isimleri", "yazıların" → "yazılar"
      for (var q = ks.length - 2; q >= 0; q--) {
        /* "alanların görev ve sorumlulukları hakkında": tamlayanın kendi tamlananı (iyelikli) varsa yalın olmaz */
        if (/n$/.test(ks[q]) && ks.slice(q + 1, Math.min(ks.length - 1, q + 4)).some(function (w) { return /(l[ae]r[ıi]|[aeıioöuü]s[ıiuü])$/.test(w); })) break;
        if (/l[ae]r[ıi]n[ıi]n$/.test(ks[q])) { ks[q] = ks[q].slice(0, -3); break; }
        if (/l[ae]r[ıi]n$/.test(ks[q])) { ks[q] = ks[q].slice(0, -2); break; }
      }
      y = ks.join(' ');
    }
    // kalan gelecek zaman: "çalışılacaktır" -> "çalışıldı" (ses uyumuyla)
    // "-ması/-mesi" yalnız cümle sonundaysa fiildir ("panonun hazırlanması"); ortada isimdir ("değerlendirmesi yapılacak" → "değerlendirmesi yapıldı")
    var gecmisYap = function (m, kok) {
      var u = (kok.match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['a'])[0], v = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[u];
      return kok + (/[çfhkpsşt]$/.test(kok) ? 't' : 'd') + v;
    };
    y = y.replace(/([A-Za-zÇĞİÖŞÜçğıöşü]+?)(?:acak|ecek)(?:t[ıi]r)?(?=[.,;:!]|\s*$|\s+(?:ve|veya|ile|ya da)\s)/g, gecmisYap);
    y = y.replace(/([A-Za-zÇĞİÖŞÜçğıöşü]+?)(?:mas[ıi]|mes[ıi])(?:t[ıi]r)?(?=[.,;]?\s*$)/, gecmisYap);
    if (y === t) y = t + ' yapıldı';
    return bosluk(y).replace(/\.$/, '') + '.';
  }

  /* ---------- taslağı doldurma ---------- */
  function paraYaz(pxml, yazi) { var x = T.hucreYaz('<w:tc>' + pxml + '</w:tc>', yazi); return x.slice(6, -7); }
  var numarali = function (s) { return /^\s*\d{1,2}\s*[.)]\s*\S/.test(s); };
  function numarala(ls) { return ls.map(function (l, i) { return (i + 1) + '. ' + sade(l); }); }
  // "AYLAR | FAALİYETLER" tablosu
  function planTablo(tbl, plan, gecmis, sira) {
    var rs = T.satirlar(tbl), bas = -1, var_ = Object.keys(plan || {}).length > 0, adet = 0, isler = [], eylul = false;
    rs.forEach(function (r, i) { if (bas < 0 && /\bAYLAR\b|^AY\b/.test(UP(duz(r.xml)))) bas = i; });
    if (bas < 0) return { xml: tbl, adet: 0, sira: sira };
    for (var i = bas + 1; i < rs.length; i++) {
      var cs = T.hucreler(rs[i].xml); if (cs.length < 2) continue;
      var et = T.metin(cs[0].xml), hs = aylar(et), d = {};
      if (!hs.length && /\{\{AY(_BUYUK)?\}\}/.test(et) && sira < AYLAR.length) { hs = [AYLAR[sira]]; d[0] = /_BUYUK/.test(et) ? hs[0] : baslik(hs[0]); }
      if (!hs.length) continue;
      sira = AYLAR.indexOf(hs[hs.length - 1]) + 1;
      // FAZ 6: "EYLÜL EKİM" gibi birleşik satır her ay için ayrı satıra bölünür (satır biçimi kopyalanır)
      if (hs.length > 1) {
        var hk2 = 1, uz = -1; for (var k2 = 1; k2 < cs.length; k2++) { var n2 = duz(cs[k2].xml).length; if (n2 > uz) { uz = n2; hk2 = k2; } }
        var mevcut = paragrafYazilari(cs[hk2].xml), buyuk = UP(bosluk(T.metin(cs[0].xml))) === bosluk(T.metin(cs[0].xml)), parca = Math.max(1, Math.ceil(mevcut.length / hs.length)), r0 = rs[i];
        var yeniXml = hs.map(function (a, ai) {
          var dd = {}, ls; dd[0] = buyuk ? a : baslik(a);
          // aynı satırdan kopyalanan aylar aynı Word listesini (numId) paylaşır: numara aydan aya sürüyordu (Ekim "2."den başlıyordu).
          // Bölünen satırlarda liste numarası kaldırılır, her ayın maddeleri 1'den yazıyla numaralanır.
          var otoNum = /<w:numPr>/.test(cs[hk2].xml);
          if (var_) { ls = (plan[a] || []).map(function (l) { return gecmis ? yapildi(l) : sade(l); }); if (otoNum || numarali(mevcut[0] || '')) ls = numarala(ls); }
          if (var_ && a === 'EYLÜL' && !ls.length && plan.__eylul && gecmis) { ls = mevcut.filter(function (l) { return /öğrenci seçimi|tanışma toplantısı/i.test(l); }); eylul = ls.length > 0; if (otoNum || numarali(mevcut[0] || '')) ls = numarala(ls); }
          if (!var_) ls = mevcut.slice(ai * parca, (ai + 1) * parca); // plansız kulüp: taslaktaki yazılar aylara bölünür
          dd[hk2] = ls.length ? ls.join('\n') : '—';
          var sx = T.satirYaz(r0.xml, dd);
          return otoNum ? numsuz(sx) : sx;
        }).join('');
        if (var_) adet += hs.length;
        isler.push({ r: r0, xml: yeniXml }); continue;
      }
      if (var_) {
        var hk = 1, enUzun = -1; for (var k = 1; k < cs.length; k++) { var n = duz(cs[k].xml).length; if (n > enUzun) { enUzun = n; hk = k; } }
        var ls = []; hs.forEach(function (a) { (plan[a] || []).forEach(function (l) { ls.push(gecmis ? yapildi(l) : sade(l)); }); });
        // tek aylık satırlar da aynı Word listesini paylaşabilir (Aralık "7."den başlıyordu): liste numarası yazıya çevrilir
        var oto1 = /<w:numPr>/.test(cs[hk].xml);
        if (oto1 || numarali(paragrafYazilari(cs[hk].xml)[0] || '')) ls = numarala(ls);
        d[hk] = ls.length ? ls.join('\n') : '—'; adet++;
        if (oto1) { isler.push({ r: rs[i], xml: numsuz(T.satirYaz(rs[i].xml, d)) }); continue; }
      }
      if (Object.keys(d).length) isler.push({ r: rs[i], d: d });
    }
    for (var j = isler.length - 1; j >= 0; j--) tbl = tbl.slice(0, isler[j].r.start) + (isler[j].xml != null ? isler[j].xml : T.satirYaz(isler[j].r.xml, isler[j].d)) + tbl.slice(isler[j].r.end);
    return { xml: tbl, adet: adet, sira: sira, eylul: eylul };
  }
  // Aylık rapor: "FAALİYET TARİHİ | YAPILAN ÇALIŞMALAR" — veri satırları seçilen ayın etkinlikleri olur (ilk veri satırı örnek)
  /* haftalar (çerçeveden, tatil dahil): etkinlikler tatil olmayan haftalara sırayla dağıtılır, FAALİYET TARİHİ o haftanın tarihi */
  var AYS = ['eylül', 'ekim', 'kasım', 'aralık', 'ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos'];
  var AY_GUN = [30, 31, 30, 31, 31, 28, 31, 30, 31, 30, 31, 31];
  /* okul yılı içindeki gün sırası (Eylül 1 = 1); ay sınırında uzaklık doğru ölçülsün diye gerçek gün sayılarıyla */
  function gunSira(g, ay) { var i = AYS.indexOf(String(ay || '').toLocaleLowerCase('tr')); if (i < 0) return -1; var t = +g; for (var k = 0; k < i; k++) t += AY_GUN[k]; return t; }
  /* "2-6 Kasım", "29 Eylül-3 Ekim" → [baş, son] okul yılı sırası */
  function haftaAraligi(t) {
    var m = /(\d{1,2})\s*([A-Za-zÇĞİÖŞÜçğıöşü]+)?\s*[-–]\s*(\d{1,2})\s*([A-Za-zÇĞİÖŞÜçğıöşü]+)/.exec(String(t || '')); if (!m) return null;
    var b = gunSira(m[1], m[2] || m[4]), s = gunSira(m[3], m[4]); return b < 0 || s < 0 ? null : [b, s];
  }
  /* etkinlik yazısındaki ilk tarih: "Atatürk Haftası (10-16 Kasım)" → 10 Kasım */
  /* etkinlik yazısındaki tarih aralığı: "(12-18 Aralık)" → [12 Ara, 18 Ara], "(29 Ekim-4 Kasım)", "(24 Kasım)" → tek gün */
  var AYA = '(Eylül|Ekim|Kasım|Aralık|Ocak|Şubat|Mart|Nisan|Mayıs|Haziran)';
  function etkinlikAraligi(t) {
    t = String(t || '');
    var m = new RegExp('(\\d{1,2})(?:\\s*' + AYA + ')?\\s*[-–]\\s*(\\d{1,2})\\s*' + AYA, 'i').exec(t);
    if (m) { var b = gunSira(m[1], m[2] || m[4]), s = gunSira(m[3], m[4]); if (b >= 0 && s >= b) return [b, s]; }
    m = new RegExp('(\\d{1,2})\\s*' + AYA, 'i').exec(t); if (!m) return null;
    var g = gunSira(m[1], m[2]); return g < 0 ? null : [g, g];
  }
  /* ls: etkinlik yazıları. Dönen: [{i: yazının sırası, tarih}] hafta sırasıyla; tarihi yazan etkinlik o haftaya (tatil değilse), diğerleri tatil olmayan haftalara eşit */
  function haftaTarihleri(ls, haftalar) {
    var n = ls.length; if (!haftalar || !haftalar.length) return [];
    var acik = []; haftalar.forEach(function (h, i) { if (!h.tatil) acik.push(i); });
    if (!acik.length) return [];
    var ar = haftalar.map(function (h) { return haftaAraligi(h.tarih); }), yer = [];
    for (var i = 0; i < n; i++) {
      var k = acik[Math.min(acik.length - 1, Math.floor(i * acik.length / n))], e = etkinlikAraligi(ls[i]);
      /* en çok örtüşen açık hafta; hiçbiriyle örtüşmüyorsa (hafta sonu / tatil / ay kenarı) en yakın açık hafta (en çok 6 gün) */
      if (e) {
        var puan = -7;
        acik.forEach(function (j) { if (!ar[j]) return; var o = Math.min(e[1], ar[j][1]) - Math.max(e[0], ar[j][0]); if (o > puan) { puan = o; k = j; } });
      }
      yer.push({ i: i, k: k });
    }
    yer.sort(function (a, b) { return a.k - b.k || a.i - b.i; });
    return yer.map(function (y) { var h = haftalar[y.k]; return { i: y.i, tarih: h.tarih ? String(h.tarih).replace(/\s+/g, ' ').trim() : (y.k + 1) + '. Hafta' }; });
  }
  function aylikTablo(tbl, ls, haftalar) {
    var rs = T.satirlar(tbl); if (rs.length < 2 || !ls.length) return { xml: tbl, adet: 0 };
    var cs = T.hucreler(rs[1].xml); if (cs.length < 2) return { xml: tbl, adet: 0 };
    var hk = cs.length - 1, num = numarali(paragrafYazilari(cs[hk].xml)[0] || '');
    var sira = haftaTarihleri(ls, haftalar), tar = [];
    if (sira.length) { ls = sira.map(function (y) { return ls[y.i]; }); tar = sira.map(function (y) { return y.tarih; }); }
    var yaz = num ? numarala(ls) : ls.map(sade);
    var yeni = yaz.map(function (l, i) { var d = {}; d[hk] = l; for (var k = 0; k < hk; k++) d[k] = k === 0 && tar[i] ? tar[i] : ''; return T.satirYaz(rs[1].xml, d); }).join('');
    return { xml: tbl.slice(0, rs[1].start) + yeni + tbl.slice(rs[rs.length - 1].end), adet: ls.length };
  }
  // Başlıktan sonraki madde paragraflarını yeni maddelerle değiştirir (biçim ilk maddeden; fazlası kopyalanır, artan silinir)
  function paragrafBlok(xml, basRe, durRe, ls, harfli) {
    var ps = T.ust(xml, 'w:p'), h = -1;
    ps.forEach(function (p, i) { if (h < 0 && basRe.test(bosluk(T.metin(p.xml)))) h = i; });
    if (h < 0 || !ls.length) return { xml: xml, adet: 0 };
    var yuvalar = [];
    for (var i = h + 1; i < ps.length; i++) {
      var t = bosluk(T.metin(ps[i].xml)); if (durRe.test(t)) break;
      if (!t) { if (yuvalar.length) break; continue; }
      if (/:\s*$/.test(t) && !yuvalar.length) continue; // "Kulüp şu alanlarda faaliyetlerde bulunur:"
      yuvalar.push(ps[i]);
    }
    if (!yuvalar.length) return { xml: xml, adet: 0 };
    var ilk = bosluk(T.metin(yuvalar[0].xml)), num = numarali(ilk), harf = harfli || /^[a-zçğıöşü]\s*[.)]\s/.test(ilk);
    var yaz = ls.map(function (l, i) { return num ? (i + 1) + '. ' + sade(l) : harf ? String.fromCharCode(97 + i) + '. ' + sade(l) : sade(l); });
    var parcalar = yaz.map(function (l, i) { return paraYaz((yuvalar[i] || yuvalar[yuvalar.length - 1]).xml, l); });
    var a = yuvalar[0].start, b = yuvalar[yuvalar.length - 1].end, ara = xml.slice(a, b);
    // yuvalar arasında başka şey (boş paragraf, bölüm sonu) yoksa topluca değiştir; varsa yalnız yuvaları
    var sadeceYuva = yuvalar.every(function (y, i) { return !i || xml.slice(yuvalar[i - 1].end, y.start).replace(/\s+/g, '') === ''; });
    if (sadeceYuva) return { xml: xml.slice(0, a) + parcalar.join('') + xml.slice(b), adet: ls.length };
    var out = xml;
    for (var j = yuvalar.length - 1; j >= 0; j--) {
      var ek = j === yuvalar.length - 1 ? parcalar.slice(j).join('') : (parcalar[j] || '');
      out = out.slice(0, yuvalar[j].start) + ek + out.slice(yuvalar[j].end);
    }
    void ara; return { xml: out, adet: ls.length };
  }
  /* "İŞ BİRLİĞİ YAPACAĞI … KULÜPLER" listesinde kulübün kendisi olmaz: kendi adı ({{KULUP_ADI}} işareti ya da adın yazılı hâli) ve
     aynı kulübün ikinci kez yazılışı (büyük/küçük harf farkı) paragrafıyla silinir. */
  function kendiniAt(xml, ad) {
    var ps = T.ust(xml, 'w:p'), h = -1, kul = function (s) { return bosluk(s).toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]+/g, ' ').replace(/\s*kul[üu]b[üu]\s*$/, '').trim(); };
    ps.forEach(function (p, i) { if (h < 0 && /İŞ\s*BİRLİĞİ\s+YAPACAĞI|İş\s*[Bb]irliği\s+[Yy]apacağı/.test(bosluk(T.metin(p.xml)))) h = i; });
    if (h < 0) return xml;
    var kendi = kul(String(ad || '')), gor = {}, sil = [];
    for (var i = h + 1; i < ps.length; i++) {
      var t = bosluk(T.metin(ps[i].xml)); if (IB_DUR.test(t)) break;
      if (!t) { if (Object.keys(gor).length) break; continue; }
      if (/:\s*$/.test(t)) continue;
      var k = kul(t.replace(/^\s*(\d+|[a-zçğıöşü])\s*[.)]\s*/i, ''));
      if (/\{\{\s*KULUP_ADI/.test(t) || (kendi && k === kendi) || gor[k]) sil.push(ps[i]); else gor[k] = 1;
    }
    for (var j = sil.length - 1; j >= 0; j--) xml = xml.slice(0, sil[j].start) + xml.slice(sil[j].end);
    return xml;
  }
  /* Plan yazısında kapanmamış parantez: "Öğretmenler Günü (24 Kasım Mahallî Kurtuluş Günleri" → "(24 Kasım) Mahallî…";
     tarih yoksa satır sonunda kapatılır (sondaki noktadan önce). */
  var AY_RE = '(?:Eylül|Ekim|Kasım|Aralık|Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos)';
  var PAR_TARIH = new RegExp('\\((\\s*\\d{1,2}(?:\\s+' + AY_RE + ')?(?:\\s*[-–]\\s*\\d{1,2})?\\s+' + AY_RE + ')(?=[^)]*$)', 'i');
  function parantezKapat(l) {
    l = String(l); var ac = (l.match(/\(/g) || []).length, ka = (l.match(/\)/g) || []).length;
    if (ac <= ka) return l;
    var m = PAR_TARIH.exec(l);
    if (m && l.slice(m.index + m[0].length).trim()) return l.slice(0, m.index + m[0].length) + ')' + l.slice(m.index + m[0].length);
    return l.replace(/\s*([.!]?)\s*$/, ')$1');
  }
  function parantez(plan) { var o = {}; Object.keys(plan).forEach(function (k) { o[k] = Array.isArray(plan[k]) ? plan[k].map(parantezKapat) : plan[k]; }); return o; }
  /* Plan dosyasında kulüp adı BÜYÜK yazılmışsa ("GEZİ Kulübü internet sayfası") cümle içinde başlık biçimine çevrilir ("Gezi Kulübü"). */
  function adDuzelt(plan, ad) {
    // kulüp adı kayıtta "Gezi" de olsa plan dosyasında "GEZİ kulübü" yazılmış olabilir: BÜYÜK yazılışı aranır
    var a = String(ad || '').replace(/\s+kul[üu]b[üu]\s*$/i, '').trim(), U = a.toLocaleUpperCase('tr');
    if (!a || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(a)) return plan;
    var bas = function (w) { return w.charAt(0) + w.slice(1).toLocaleLowerCase('tr'); };
    var yeni = a !== U ? a : a.split(' ').map(function (w, i) { var k = w.toLocaleLowerCase('tr'); return i && /^(ve|ile|veya)$/.test(k) ? k : w.split('-').map(bas).join('-'); }).join(' ');
    if (yeni === U) return plan;
    var re = new RegExp(U.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s+[Kk]ul[üu]b)', 'g'), o = {};
    Object.keys(plan).forEach(function (k) { o[k] = Array.isArray(plan[k]) ? plan[k].map(function (l) { return String(l).replace(re, yeni); }) : plan[k]; });
    return o;
  }
  /* Liste numarası (numPr) kaldırılan paragraf listenin girintisini (Liste Paragrafı stili / ind) korumasın: Ocak maddeleri sağa kaymıştı.
     Numara yazıyla verildiği için girinti sıfırlanır; diğer aylardaki gibi hücrenin solundan başlar. */
  function numsuz(x) {
    return x.replace(/<w:pPr>((?:(?!<\/w:pPr>)[\s\S])*?)<w:numPr>[\s\S]*?<\/w:numPr>((?:(?!<\/w:pPr>)[\s\S])*?)<\/w:pPr>/g, function (m, a, b) {
      var ic = (a + b).replace(/<w:pStyle w:val="(?:ListeParagraf|ListParagraph)[^"]*"\/>/, '').replace(/<w:ind\b[^>]*\/>/g, '');
      var ind = '<w:ind w:left="0" w:firstLine="0"/>', k = ic.search(/<w:(contextualSpacing|mirrorIndents|suppressOverlap|jc|textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|rPr|sectPr|pPrChange)\b/);
      return '<w:pPr>' + (k < 0 ? ic + ind : ic.slice(0, k) + ind + ic.slice(k)) + '</w:pPr>';
    }).replace(/<w:numPr>[\s\S]*?<\/w:numPr>/g, '');
  }
  /* 2026-12-27: dönem / yıl sonu / aylık rapor. Taslakta imzalar boşluk karakteriyle hizalı: ad uzayınca "Okul Müdürü" satıra sığmayıp bölünüyordu.
     İki sütunlu kenarlıksız tabloya çevrilir: imza boşluğu üstte; tarih, ad, unvan bitişik. */
  function imzaTablosu(xml) {
    var son = xml.lastIndexOf('</w:tbl>'); if (son < 0) return { xml: xml, adet: 0 }; son += 8;
    var kuy = xml.slice(son), ps = T.ust(kuy, 'w:p').map(function (p) { return { start: p.start, end: p.end, m: bosluk(T.metin(p.xml)) }; }), ui = -1;
    ps.forEach(function (p, i) { if (ui < 0 && /Danışman Öğretmen/i.test(p.m) && /Okul Müdürü/i.test(p.m)) ui = i; });
    if (ui < 0) return { xml: xml, adet: 0 };
    var a = ui, b = ui, tum = ps[ui].m;
    if (ui > 0 && /\{\{(OGRETMEN|MUDUR)/.test(ps[ui - 1].m)) { a = ui - 1; tum += ' ' + ps[a].m; }
    if (ui + 1 < ps.length && /\{\{(OGRETMEN|MUDUR)/.test(ps[ui + 1].m)) { b = ui + 1; tum += ' ' + ps[b].m; }
    var ogr = /\{\{OGRETMEN(_KARMA|_BUYUK)?\}\}/.exec(tum), mud = /\{\{MUDUR(_KARMA|_BUYUK)?\}\}/.exec(tum), tarih = '';
    if (!ogr || !mud) return { xml: xml, adet: 0 };
    if (a > 0 && /^\{\{[A-Z0-9_]*TARIH[A-Z0-9_]*\}\}$/.test(ps[a - 1].m)) { a--; tarih = ps[a].m; }
    while (a > 0 && !ps[a - 1].m) a--;
    while (b + 1 < ps.length && !ps[b + 1].m && kuy.slice(ps[b + 1].start, ps[b + 1].end).indexOf('<w:sectPr') < 0) b++;
    /* yazı tipi taslaktaki imza satırınınki (aylık rapor Times, dönem raporu Calibri) */
    var rp = '<w:rPr>' + (/<w:rFonts[^>]*minorHAnsi/.test(kuy.slice(ps[ui].start, ps[ui].end)) ? '<w:rFonts w:asciiTheme="minorHAnsi" w:hAnsiTheme="minorHAnsi" w:cstheme="minorHAnsi"/>' : '') + '<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>', w = 4820;
    var par = function (t, once, bagli) { return '<w:p><w:pPr>' + (bagli ? '<w:keepNext/>' : '') + '<w:spacing w:before="' + (once || 0) + '" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>' + rp + '</w:pPr>' + (t ? '<w:r>' + rp + '<w:t xml:space="preserve">' + t + '</w:t></w:r>' : '') + '</w:p>'; };
    var hucre = function (ls) { return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/></w:tcPr>' + ls.map(function (t, i) { return par(t, 0, i < ls.length - 1); }).join('') + '</w:tc>'; };
    var sol = [ogr[0], 'Danışman Öğretmen'], sag = [mud[0], 'Okul Müdürü']; if (tarih) { sol.unshift('\u00a0'); sag.unshift(tarih); }
    var nil = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (k) { return '<w:' + k + ' w:val="nil"/>'; }).join('');
    var tb = par('', 480, true) + '<w:tbl><w:tblPr><w:tblW w:w="' + 2 * w + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + nil + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid><w:gridCol w:w="' + w + '"/><w:gridCol w:w="' + w + '"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' + hucre(sol) + hucre(sag) + '</w:tr></w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';
    return { xml: xml.slice(0, son) + kuy.slice(0, ps[a].start) + tb + kuy.slice(ps[b].end), adet: 1 };
  }
  /* AYLAR tablosu: bütün aylar aynı yazı boyunda, tablo + imza tek sayfaya sığacak en büyük boy (12 → 8 nk) */
  function ayTabloBoy(tbl) {
    var rs = T.satirlar(tbl); if (rs.length < 3) return tbl;
    var veri = rs.slice(1).map(function (r) { var c = T.hucreler(r.xml); return c.length ? T.ust(c[c.length - 1].xml, 'w:p').map(function (p) { return bosluk(T.metin(p.xml)); }) : []; });
    var boy = 12, sat = 1134, liste = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8];
    for (var i = 0; i < liste.length; i++) {
      boy = liste[i]; sat = boy >= 11 && veri.length <= 5 ? 1134 : veri.length <= 5 ? 900 : 780;
      var h = veri.reduce(function (t, ls) { return t + Math.max(sat / 20, ls.reduce(function (n, l) { return n + Math.max(1, Math.ceil(l.length * boy * 0.45 / 405)); }, 0) * boy * 1.24) + 1; }, 0);
      if (h <= 530) break;
    }
    var hp = String(Math.round(boy * 2)), ayHp = String(Math.min(24, Math.round(boy * 2) + 2, sat < 900 ? 18 : sat < 1134 ? 20 : 24));
    var boyla = function (x, v) {
      return x.replace(/<w:(?:sz|szCs)\b[^>]*\/>/g, '').replace(/<w:rPr>([\s\S]*?)<\/w:rPr>/g, function (m, ic) {
        var ek = '<w:sz w:val="' + v + '"/><w:szCs w:val="' + v + '"/>', y = /<w:(highlight|u|effect|bdr|shd|fitText|vertAlign|rtl|cs|em|lang|eastAsianLayout|specVanish|oMath|rPrChange)\b/.exec(ic);
        return '<w:rPr>' + (y ? ic.slice(0, y.index) + ek + ic.slice(y.index) : ic + ek) + '</w:rPr>';
      }).replace(/<w:r(\s[^>]*)?>(?!\s*<w:rPr)/g, function (m) { return m + '<w:rPr><w:sz w:val="' + v + '"/><w:szCs w:val="' + v + '"/></w:rPr>'; });
    };
    for (var j = rs.length - 1; j >= 1; j--) {
      var cs = T.hucreler(rs[j].xml), r = rs[j].xml;
      for (var k = cs.length - 1; k >= 0; k--) r = r.slice(0, cs[k].start) + boyla(cs[k].xml, k ? hp : ayHp) + r.slice(cs[k].end);
      r = r.replace(/<w:trHeight\b[^>]*\/>/, '<w:trHeight w:val="' + sat + '"/>');
      tbl = tbl.slice(0, rs[j].start) + r + tbl.slice(rs[j].end);
    }
    /* hücre kenar payı açıkça yazılır (site PDF'inde yazı çizgiye yapışıyordu) */
    return hucrePayi(tbl);
  }
  function hucrePayi(tbl) { return /<w:tblCellMar>/.test(tbl) ? tbl : tbl.replace(/(<w:tblLook\b)/, '<w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar>$1'); }
  // kulup: {ad, alanlar, plan, ay ('Ekim')}. Dönen: {xml, rapor:[{tur, satir}], uyari:[]}
  function doldur(xml, kulup) {
    kulup = kulup || {};
    var plan = parantez(adDuzelt(kulup.plan || {}, kulup.ad)), var_ = Object.keys(plan).length > 0, rapor = [], uyari = [], sira = 0;
    var im = imzaTablosu(xml); xml = im.xml;
    /* aylık: "Rapor Tarihi: 18.01.2027" sağda satıra sığmıyordu, sekme durağı sola alınır */
    if (im.adet) xml = xml.replace(/<w:p\b(?:(?!<\/w:p>)[\s\S])*?<\/w:p>/g, function (m) { return /Rapor Tarihi/.test(m) && /Rapor No/.test(m) ? m.replace(/(<w:tab w:val="left" w:pos=")(\d+)"/, function (q, a, b) { return a + Math.min(+b, 6900) + '"'; }) : m; });
    if (var_ && !(plan['EYLÜL'] || []).length) plan.__eylul = 1; /* planda Eylül yok: taslağın Eylül maddeleri */
    var tl = T.ust(xml, 'w:tbl'), yeni = {};
    tl.forEach(function (t, i) {
      var rs = T.satirlar(t.xml), bas = UP(rs.slice(0, 2).map(function (r) { return duz(r.xml); }).join(' '));
      if (/\bAYLAR\b/.test(bas) && /FAALİYET|ETKİNLİK|ÇALIŞMA/.test(bas)) {
        var r = planTablo(t.xml, plan, /GERÇEKLEŞTİRİLEN|YAPILAN/.test(bas), sira); sira = r.sira; yeni[i] = im.adet ? ayTabloBoy(r.xml) : r.xml;
        if (r.eylul) uyari.push('Kulübün planında Eylül ayı yok; Eylül satırına kulüp seçimi ve tanışma toplantısı yazıldı.');
        if (r.adet) rapor.push({ tur: 'kulupPlan', satir: r.adet });
      } else if (/FAALİYET TARİHİ/.test(bas) && /YAPILAN ÇALIŞMA/.test(bas)) {
        var ay = UP(kulup.ay || ''), ls = plan[ay] || [];
        if (var_ && !ls.length && ay) {
          /* planda bu ay yok: taslağın örnek satırları (kulüp seçimi, tanıtım toplantısı…) geçmiş zaman + hafta tarihiyle yazılır */
          ls = T.satirlar(t.xml).slice(1).map(function (r) { var c = T.hucreler(r.xml); return c.length ? paragrafYazilari(c[c.length - 1].xml).join(' ').trim() : ''; }).filter(function (s) { return s && !/YAPILAN ÇALIŞMA/i.test(s); });
          uyari.push('Kulübün planında ' + kulup.ay + ' ayı için etkinlik yok; aylık rapor tablosuna taslağın örnek çalışmaları yazıldı.');
        }
        var r2 = aylikTablo(t.xml, ls.map(yapildi), kulup.haftalar); /* "YAPILAN ÇALIŞMALAR": geçmiş zaman */ yeni[i] = hucrePayi(r2.xml); if (r2.adet) rapor.push({ tur: 'kulupAylik', satir: r2.adet });
      }
    });
    var out = xml; Object.keys(yeni).map(Number).sort(function (a, b) { return b - a; }).forEach(function (i) { out = out.slice(0, tl[i].start) + yeni[i] + out.slice(tl[i].end); });
    if (var_ && kulup.ay && (plan[UP(kulup.ay)] || []).length) {
      var s = paragrafBlok(out, /ALINAN SONUÇLAR/i, /\{\{|Danışman\s+Öğretmen|Okul\s+Müdürü/i, plan[UP(kulup.ay)].map(yapildi));
      out = s.xml; if (s.adet) rapor.push({ tur: 'kulupSonuc', satir: s.adet });
    }
    if ((kulup.alanlar || []).length) {
      var a = paragrafBlok(out, /ÇALIŞMA ALANI/i, ALAN_DUR, adDuzelt({ l: kulup.alanlar }, kulup.ad).l);
      out = a.xml; if (a.adet) rapor.push({ tur: 'kulupAlan', satir: a.adet });
    }
    if ((kulup.isbirligi || []).length) { // FAZ 21
      var ib = paragrafBlok(out, /İŞ\s*BİRLİĞİ\s+YAPACAĞI|İş\s*[Bb]irliği\s+[Yy]apacağı/, IB_DUR, kulup.isbirligi);
      out = ib.xml; if (ib.adet) rapor.push({ tur: 'kulupIsbirligi', satir: ib.adet });
    }
    out = kendiniAt(out, kulup.ad);
    /* İnceleme turu (Gezi aylık, Eylül planı yok): taslağın örnek yazısında kalan "Bilim, Fen ve Teknoloji Kulübü" başka kulüpte o kulübün adı olur */
    var kAd = String(kulup.ad || '').replace(/\s+kul[üu]b[üu]\s*$/i, '').trim();
    if (kAd && !/bilim/i.test(kAd)) {
      var kYaz = kAd !== UP(kAd) ? kAd : kAd.split(' ').map(function (w, i) { var k = w.toLocaleLowerCase('tr'); return i && /^(ve|ile|veya)$/.test(k) ? k : w.split('-').map(function (x) { return x.charAt(0) + x.slice(1).toLocaleLowerCase('tr'); }).join('-'); }).join(' ');
      out = out.replace(/(<w:t(?:\s[^>]*)?>)([^<]*)/g, function (m, a, b) { return a + b.replace(/Bilim,?\s*-?\s*Fen ve Teknoloji [Kk]ulübü|Bilim ve [Ff]en [Tt]eknoloji [Kk]ulübü/g, kYaz + ' Kulübü'); });
    }
    if (!var_ && /\bAYLAR\b|FAALİYET TARİHİ/.test(UP(tl.map(function (t) { return duz(t.xml); }).join(' '))) && !/bilim/i.test(kulup.ad || ''))
      uyari.push((kulup.ad ? kulup.ad.replace(/\s*Kulübü\s*$/i, '') + ' Kulübü' : 'Bu kulüp') + ' için çalışma planı sistemde yok: etkinlik tabloları taslaktaki örnek yazılarla kaldı. Yönetici, Evrak > Kulüp > Kulüpler bölümünden kulübün plan dosyasını yükleyebilir.');
    return { xml: out, rapor: rapor, uyari: uyari };
  }
  /* ---------- FAZ 6: yönetmelik bölümleri ayrı sayfada, Yönetim Kurulu imzalarında adlar ---------- */
  // Tablo dışındaki gövde paragrafları [{start,end,xml,metin}]
  function govdeParagraflari(xml) {
    var tl = T.ust(xml, 'w:tbl'), re = /<w:p[ >][\s\S]*?<\/w:p>/g, m, out = [];
    while ((m = re.exec(xml))) {
      var s = m.index, ic = tl.some(function (t) { return s > t.start && s < t.end; });
      if (ic) { var t0 = tl.filter(function (t) { return s > t.start && s < t.end; })[0]; re.lastIndex = t0.end; continue; }
      out.push({ start: s, end: s + m[0].length, xml: m[0], metin: bosluk(T.metin(m[0])) });
    }
    return out;
  }
  // Word'de pPr içindeki öğe sırası katıdır: pageBreakBefore, pStyle/keepNext/keepLines'tan sonra gelir
  function sayfaBasi(px) {
    if (/<w:pageBreakBefore\b/.test(px)) return px;
    if (/<w:pPr\s*\/>/.test(px)) return px.replace(/<w:pPr\s*\/>/, '<w:pPr><w:pageBreakBefore/></w:pPr>');
    if (/<w:pPr>/.test(px)) return px.replace(/<w:pPr>((?:<w:pStyle\b[^>]*\/>)?(?:<w:keepNext\b[^>]*\/>)?(?:<w:keepLines\b[^>]*\/>)?)/, '<w:pPr>$1<w:pageBreakBefore/>');
    return px.replace(/^(<w:p(?:\s[^>]*)?>)/, '$1<w:pPr><w:pageBreakBefore/></w:pPr>');
  }
  var BOLUM_BAS = [/^EK\s*[–-]\s*\d+/i, /SOSYAL KULÜPLER YÖNETMELİĞİ$/, /ÇALIŞMA TAKVİMİ$/];
  var BOLUM_ALT = /(TOPLANTI (KARAR )?TUTANAĞI|GÖREVLİ ÖĞRENCİ LİSTESİ(DİR)?)$/; // başlığın üst satırı (yıl / okul adı) da başlığa dahil
  function sayfaBol(xml) {
    var ps = govdeParagraflari(xml), dolu = ps.filter(function (p) { return p.metin; }), hedef = [];
    dolu.forEach(function (p, i) {
      var u = UP(p.metin), h = -1;
      if (BOLUM_BAS.some(function (re) { return re.test(u); })) h = i;
      else if (BOLUM_ALT.test(u)) h = i > 0 && dolu[i - 1].metin.length < 100 && !/[.:]$/.test(dolu[i - 1].metin) && !BOLUM_ALT.test(UP(dolu[i - 1].metin)) ? i - 1 : i;
      if (h > 0 && hedef.indexOf(dolu[h]) < 0) hedef.push(dolu[h]); // ilk paragraf (belgenin başı) hariç
    });
    hedef.sort(function (a, b) { return b.start - a.start; }).forEach(function (p) { xml = xml.slice(0, p.start) + sayfaBasi(p.xml) + xml.slice(p.end); });
    return { xml: xml, adet: hedef.length };
  }
  // "_____  _____" çizgisinin altındaki "Başkan  Başkan Yardımcısı" / "Sekreter  Sayman" satırları: çizgiler görevlilerin adlarıyla değişir
  function imza(xml, gorevler) {
    gorevler = gorevler || {}; var ps = govdeParagraflari(xml), dolu = ps.filter(function (p) { return p.metin; }), isler = [], eksik = [];
    function ad(rol) { return (gorevler[rol] || []).map(function (o) { return o.ad; }).filter(Boolean).join(', '); }
    dolu.forEach(function (p, i) {
      var u = UP(p.metin).replace(/\s+/g, ' '), roller = null;
      if (/^BAŞKAN BAŞKAN YARDIMCISI$/.test(u)) roller = ['Başkan', 'Başkan Yardımcısı'];
      else if (/^SEKRETER SAYMAN$/.test(u)) roller = ['Sekreter', 'Sayman'];
      if (!roller || i === 0 || !/_{3,}/.test(dolu[i - 1].metin)) return;
      var k = 0, cizgi = dolu[i - 1];
      var yeni = cizgi.xml.replace(/(<w:t(?:\s[^>]*)?>)([^<]*)(<\/w:t>)/g, function (m, a, ic, b) {
        return a + ic.replace(/_{3,}/g, function (c) {
          var n = ad(roller[k++] || ''); if (!n) { eksik.push(roller[k - 1]); return c; }
          n = esc(n); var bos = Math.max(0, c.length - n.length); return ' '.repeat(Math.floor(bos / 2)) + n + ' '.repeat(Math.ceil(bos / 2));
        }) + b;
      });
      if (yeni !== cizgi.xml) isler.push({ p: cizgi, xml: yeni.replace(/<w:t>/g, '<w:t xml:space="preserve">') });
    });
    isler.sort(function (a, b) { return b.p.start - a.p.start; }).forEach(function (x) { xml = xml.slice(0, x.p.start) + x.xml + xml.slice(x.p.end); });
    return { xml: xml, adet: isler.length, eksik: eksik };
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var API = { imzaTablosu: imzaTablosu, ayTabloBoy: ayTabloBoy, isbirligiBul: isbirligiBul, sayfaBol: sayfaBol, imza: imza, coz: coz, doldur: doldur, yapildi: yapildi, aylar: aylar, ayEtiketiMi: ayEtiketiMi, maddeler: maddeler, baslik: baslik, AYLAR: AYLAR, haftaTarihleri: haftaTarihleri, aylikTablo: aylikTablo, parantezKapat: parantezKapat,
    planHazirla: function (plan, ad) { return parantez(adDuzelt(plan || {}, ad)); } };
  if (nodeda && module.exports) module.exports = API; else root.FEN = Object.assign(root.FEN || {}, { kulup: API });
})(typeof window !== 'undefined' ? window : globalThis);
