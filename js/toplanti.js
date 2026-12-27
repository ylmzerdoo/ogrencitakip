/* Toplantı belgeleri (FEN.toplanti): zümre (sonra ŞÖK) dilekçe + tutanak, ŞABLONSUZ dizgi.
   Yönetici Word taslağını yükler → ayristir() → MODEL (JSON): dilekçe metni, gündem, görüşmeler (gündem no'ya bağlı),
   kararlar (kendi numarası). Öğretmen yalnız toplantı bilgilerini girer → bloklar() → aynı bloklardan Word (wordYaz) ve
   PDF (toplanti-pdf.js). Word ve PDF aynı kurallarla dizilir:
     - satır yüksekliği SABİT (exact, yazı boyu × 1,15), Times New Roman / Tinos (aynı harf genişlikleri)
     - dilekçe ve tutanak ve kararlar yeni sayfada; bir görüşme maddesi (başlık + bütün blokları) sayfaya sığıyorsa bölünmez
     - tablo satırı kesilmez, sığan tablo bütün; imza bloğu + UYGUNDUR/müdür bütün
   Model yazıları düz metindir; işaretler: {{YIL}} {{OKUL}} {{DERS}} {{TARIH}} {{SAAT}} {{YER}} {{YER_DA}} {{MUDUR}}
   {{MUDUR_YRD}} {{BASKAN}} {{KONUSMACI}} (konuşmacılar katılımcılara eşit dağıtılır). */
(function (root) {
  var F = root.FEN = root.FEN || {};
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
  function bos(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  var TURLER = { '1b': '1. Dönem Başı', '2b': '2. Dönem Başı', ys: 'Sene Sonu' };
  var TOPLANTI_NO = { '1b': '1', '2b': '2', ys: '3' };

  /* ---------- yazı işaretleri ---------- */
  var ROL_YRD = /(müdür\s+yardımcısı|müdür\s+yrd\.?|md\.?\s*yrd\.?)\s*$/i, ROL_BSK = /(zümre\s+başkanı|başkan(ı)?)\s*$/i;
  // Word taslağındaki işaretleri modelin işaretlerine çevirir; tarih işareti dilekçe dışında elle doldurulacak yer olur
  /* İnternet taslaklarındaki yer tutucular: "Öğretmen1", "ÖĞRETMEN 2" kişi işareti olur (rolü aşağıda), birden çoğu
     "Öğretmen2, Öğretmen3 ve Öğretmen4’ün" → "zümre öğretmenlerinin"; yıl, tarih, saat, okul adı, öğretmenler odası işaret olur */
  var YER_TUT = '(?:Öğretmen|ÖĞRETMEN)\\s?\\d{1,2}(?!\\d)';
  function cogulEk(ek) {
    ek = String(ek || '').toLocaleLowerCase('tr');
    if (!ek) return 'i';
    if (/^n?[ıiuü]n$/.test(ek)) return 'inin';
    if (/^[yn]?[ae]$/.test(ek)) return 'ine';
    if (/^[yn]?[ıiuü]$/.test(ek)) return 'ini';
    if (/^n?[dt][ae]n$/.test(ek)) return 'inden';
    if (/^n?[dt][ae]$/.test(ek)) return 'inde';
    if (/^y?l[ae]$/.test(ek)) return 'iyle';
    return 'i';
  }
  function yerTutucu(s, yer) {
    s = s.replace(new RegExp('([.!?;])(?=' + YER_TUT + ')', 'g'), '$1 ');
    s = s.replace(new RegExp(YER_TUT + '(?:\\s*,\\s*' + YER_TUT + ')*\\s+ve\\s+' + YER_TUT + '(?:\\s*[’\']\\s*([a-zçğıöşü]{1,4}))?', 'g'), function (a, ek) { return 'zümre öğretmenler' + cogulEk(ek); });
    s = s.replace(new RegExp('(' + YER_TUT + ')\\s*:\\s*(\\S+)', 'g'), function (a, k, w) { return k + ', ' + kucukBas(w); });
    s = s.replace(/(okul\s+müdürü\s+)Okul\s+Müdürü/gi, '$1{{MUDUR}}');
    /* görüşmede numara korunur: aynı paragrafta "Öğretmen1 … Öğretmen2 …" iki ayrı kişi olur ({{KONUSMACI_1}}, {{KONUSMACI_2}});
       "zümre başkanı Öğretmen1" görüşmede unvanını branş öğretmenliğine bırakır (konuşmalar eşit dağıtılır) */
    if (yer === 'gorusme') {
      s = s.replace(new RegExp('(?:(?:[A-ZÇĞİÖŞÜ][a-zçğıöşü]+\\s+(?:[Bb]ilimleri|[Bb]ilgiler)|Türkçe|Matematik|İngilizce|Din Kültürü(?:\\s+ve\\s+Ahlak\\s+Bilgisi)?)\\s+)?[Zz]ümre\\s+[Bb]aşkanı\\s+(' + YER_TUT + ')', 'g'), '{{DERS}} Öğretmeni $1');
      s = s.replace(new RegExp(YER_TUT, 'g'), function (a) { return '\u0003KON' + a.replace(/\D/g, '') + '\u0003'; });
    }
    s = s.replace(new RegExp(YER_TUT, 'g'), '{{ZUMRE_UYE_1}}');
    s = s.replace(/\b20\d\d\s*[-–\/]\s*20\d\d\b/g, '{{YIL}}');
    s = s.replace(/(?:[A-ZÇĞİÖŞÜ][a-zçğıöşü]+\s+){2,4}(?:İmam\s+Hatip\s+)?(?:Ortaokulu|İlkokulu|Lisesi)\b/g, '{{OKUL}}');
    // toplantının tarihi ("… tarihinde / günü"; yarım yazılmış "/02/2026", "…..02.2026", "/ / 20" de) işaret olur, "… tarihli" yazı tarihi kalır
    s = s.replace(/(^|\s)[\d.…_\/ ]*[\/.…][\d.…_\/ ]*(?=\s+(tarihinde|günü)\b)/gi, function (a, b) { return /\d|[\/_…]/.test(a) ? b + '\u0003TARIH\u0003' : a; });
    s = s.replace(/(saat\s+)\d{1,2}[:.]\d{2}(?:\s*[’']\s*[a-zçğıöşü]{1,3}(?![a-zçğıöşü]))?/gi, '$1{{SAAT}}').replace(/\bsaat\s*[.…_]*\s*[’']\s*[a-zçğıöşü]{1,3}(?![a-zçğıöşü])/gi, 'saat {{SAAT}}').replace(/\bsaat\s+(?=(aşağıdaki|okulumuz|öğretmenler|\{\{YER))/gi, 'saat {{SAAT}} ');
    s = s.replace(/[Öö]ğretmenler\s+[Oo]dası\s*[’']?\s*nda\b/g, '{{YER_DA}}').replace(/[Öö]ğretmenler\s+[Oo]dasında\b/g, '{{YER_DA}}');
    return s;
  }
  // Word satır sonu (<w:br/>) ile ayrılmış maddeler ayrı paragraf okunur ("1- Açılış<br/>2- …", "3- Başlık<br/>Görüşme yazısı")
  function brBol(xml) {
    return String(xml).replace(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g, function (p) {
      if (!/<w:br\/>/.test(p)) return p;
      var ppr = (/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(p) || [''])[0].replace(/<w:numPr>[\s\S]*?<\/w:numPr>/, '');
      return p.replace(/<w:br\/>/g, '</w:r></w:p><w:p>' + ppr + '<w:r>');
    });
  }
  function normMetin(s, yer) {
    s = String(s || '').replace(/\(\(\s*([^()]*?)\s*\)\)/g, '$1');
    s = yerTutucu(s, yer);
    s = s.replace(/\{\{\s*([A-Z_0-9]+?)(_BUYUK|_KARMA|_YAZIYLA)?\s*\}\}/g, function (a, k, b, i, tum) {
      var once = tum.slice(Math.max(0, i - 40), i);
      if (/^OKUL/.test(k)) return '{{OKUL}}';
      if (k === 'YIL') return '{{YIL}}';
      if (k === 'DERS_ADI' || k === 'DERS') return '{{DERS}}';
      if (k === 'SAAT') return '{{SAAT}}';
      if (/^TARIH/.test(k) || k === 'TOPLANTI_TARIHI' || k === 'DILEKCE_TARIHI') return yer === 'dilekce' ? '{{TARIH}}' : '__.__.____';
      if (k === 'MUDUR') return '{{MUDUR}}';
      if (k === 'MUDUR_YRD') return '{{MUDUR_YRD}}';
      if (k === 'SINIF' || /^TOPLANTI_YERI/.test(k)) return '{{YER}}';
      if (/^SINAV_\d_\d$/.test(k)) return '{{' + k + '}}';
      // başkan da konuşmacıdır: yalnız "zümre başkanı …" diye rolüyle anılan yer başkanın adı olur
      if (k === 'ZUMRE_BASKANI' && yer !== 'gorusme') return '{{BASKAN}}';
      if (k === 'OGRETMEN' || k === 'ZUMRE_BASKANI' || /^ZUMRE_UYE/.test(k) || /^KONUSMACI/.test(k)) {
        if (ROL_YRD.test(once)) return '{{MUDUR_YRD}}';
        if (ROL_BSK.test(once)) return '{{BASKAN}}';
        return '{{KONUSMACI}}';
      }
      return a;
    });
    // görüşmede "Fen bilimleri Zümre Başkanı X … belirtti" = konuşan kişi: konuşmalar eşit dağıtılsın diye konuşmacı yeri olur
    // (konuşmacı başkan da olabilir; unvan "<Ders> Öğretmeni" her kişide doğru)
    s = bosYer(s, 'zumre', yer === 'gorusme');
    if (yer === 'gorusme') s = s.replace(/(?:(?:\{\{DERS\}\}(?:\s+[Dd]ersi)?|[A-ZÇĞİÖŞÜ][a-zçğıöşü]+\s+(?:[Bb]ilimleri|[Bb]ilgiler)|Türkçe|Matematik|İngilizce)\s+)?Zümre\s+Başkanı\s+\{\{BASKAN\}\}/gi, '{{DERS}} Öğretmeni {{KONUSMACI}}');
    s = s.replace(/okulumuzun\s+\{\{YER\}\}\s+sınıfında/gi, 'okulumuzun {{YER_DA}}').replace(/\{\{YER\}\}\s+sınıfında/gi, '{{YER_DA}}');
    s = s.replace(/\u0003TARIH\u0003/g, '{{TARIH}}').replace(/\u0003KON(\d+)\u0003/g, '{{KONUSMACI_$1}}');
    // "Modeli’ nin", "LGS ’den" → "Modeli’nin", "LGS’den" (işaretten sonraki ek doldururken ada uydurulur)
    s = s.replace(/([^\s’'])\s*([’'])\s+([a-zçğıöşü]{1,4})(?![a-zçğıöşüA-ZÇĞİÖŞÜ])/g, '$1’$3').replace(/([^\s’'])\s+([’'])([a-zçğıöşü]{1,4})(?![a-zçğıöşüA-ZÇĞİÖŞÜ])/g, '$1’$3');
    return s.replace(/[ \t ]+/g, ' ').trim();
  }

  /* ---------- boşluklar, karalamalar, konuşan ----------
     "____", "......", "-----" yerine göre: unvanın ardında kişi işareti, cümle başında / "tarafından" ya da virgülden önce
     konuşan, başka yerde silinir. Tarih boşluğu (__.__.____) dokunulmaz. */
  var BOS_RE = /_{2,}|\.{4,}|…{2,}|(?:\.\s){3,}\.?|-{4,}/g, TARIH_BOS = /_{1,2}\s*\.\s*_{1,2}\s*\.\s*_{2,4}/g;
  function bosYer(s, aile, konusma) {
    var T = [], sok = aile === 'sok';
    s = String(s || '').replace(TARIH_BOS, function (a) { T.push(a); return '\u0001' + (T.length - 1) + '\u0002'; });
    s = s.replace(BOS_RE, function (a, i, tum) {
      var once = tum.slice(Math.max(0, i - 60), i), sonra = tum.slice(i + a.length);
      if (/(müdür\s+yard[ıi]mc[ıi]s[ıi]|müdür\s+yrd\.?|md\.?\s*yrd\.?)\s*:?\s*$/i.test(once)) return '{{MUDUR_YRD}}';
      if (/(okul\s+)?müdürü?\s*:?\s*$/i.test(once)) return '{{MUDUR}}';
      if (/zümre\s+başkanı\s*:?\s*$/i.test(once)) return sok ? '{{KON_BOS}}' : '{{BASKAN}}';
      if (sok && /okul\s+rehber(lik)?\s+öğretmeni\s*$/i.test(once)) return '{{OKUL_REHBER}}';
      if (sok && /(sınıf|şube)\s+(rehber\s+)?öğretmeni\s*$/i.test(once)) return '{{SINIF_REHBERI}}';
      if (!konusma) return '';
      if (/öğretmen(i|imiz)?\s*:?\s*$/i.test(once)) return sok ? '{{KON_BOS}}' : '{{KONUSMACI}}';
      if (/(^|[.!?:;]\s*)$/.test(once) || /^\s*(,|’|'|tarafından)/.test(sonra)) return sok ? '{{KON_BOS}}' : '{{KONUSMACI}}';
      return '';
    });
    s = s.replace(/\u0001(\d+)\u0002/g, function (a, k) { return T[+k]; });
    return s.replace(/[ \t ]{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,;:]+/, '').trim();
  }
  // sesli harfsiz 5+ BÜYÜK harf (klavye karalaması "DKJHNKDJHD")
  function karalamaMi(w) { return /^[A-ZÇĞİÖŞÜ]{5,}$/.test(w) && !/[AEIİOÖUÜ]/.test(w); }
  function karalamaSil(s) { return String(s || '').split(/(\s+)/).filter(function (w) { return !karalamaMi(w.trim()); }).join('').replace(/\s{2,}/g, ' ').trim(); }
  // görüşmeye karışmış başlık / imza artığı ("2026-2027 EĞİTİM ÖĞRETİM YILI", "… ORTAOKULU", "Fen Bilimleri DERSİ", "S")
  function artikMi(s) {
    var t = bos(s); if (!t || t.length <= 2 || /^[\W_]+$/.test(t)) return true;
    if (t.length < 130 && !/[.!?;]$/.test(t)) {
      if (/EĞİTİM[\s-]*ÖĞRETİM\s+YILI/i.test(t)) return true;
      if (/(ORTAOKULU|OKULU|LİSESİ|DERSİ|ZÜMRESİ|MÜDÜRLÜĞÜNE)\s*$/.test(t)) return true;
      if (/^(\{\{(OKUL|YIL|DERS|MUDUR)\}\}\s*)+$/.test(t)) return true;
    }
    return false;
  }
  /* görüşmenin SONUNA kaynak Word'ün imza bloğu ve kararlar sayfasının başlığı karışıyordu ("Sos Bil. Öğret.", "/09/2026",
     "Okul Müdürü", "… ZÜMRE ÖĞRETMENLER KURULU TOPLANTISI"): sondan geriye yalnız böyle satırlar atılır */
  var UNVAN_SATIR = /^(okul\s+)?(müdür(ü|\s+yrd\.?|\s+yardımcısı)?|zümre\s+başkanı|zümre\s+öğretmen(leri)?|(sınıf\s+|okul\s+)?rehber\s+öğretmeni|üye|başkan|yazman|katılımcılar?|imza|uygundur)$/i;
  function satirArtik(s) {
    var t = bos(s).replace(/[.:,;\s]+$/, ''); if (!t || artikMi(t)) return true;
    if (/(EĞİTİM[\s-]*ÖĞRETİM\s+YILI|ZÜMRE\s+ÖĞRETMENLER\s+KURULU|TOPLANTI(SI|\s+TUTANAĞI))/.test(t) && (t.match(/[a-zçğıöşü]/g) || []).length <= (t.match(/[A-ZÇĞİÖŞÜ]/g) || []).length * 0.15) return true;
    if (/^[\d\s./\-_…]*$/.test(t) || /^[_.…\s]*\d{1,2}?[./]+[_.\d\s]*[./]\s*\d{4}$/.test(t)) return true;
    if (UNVAN_SATIR.test(t)) return true;
    if (/^(\S+\s+){0,3}Öğret\.?$/i.test(t) || /^((\S+\s+){0,3}Öğret(\.|menİ?|meni)?\s*){2,}$/i.test(t)) return true;
    if (/^(\{\{[A-Z_0-9]+\}\}\s*)+$/.test(t)) return true;
    if (t.split(/\s+/).every(function (w) { var x = w.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, ''); return x.length >= 4 && !/[aeıioöuüAEIİOÖUÜ]/.test(x); })) return true;
    if (t.length < 40 && !/[.!?;:]/.test(t) && /^([A-ZÇĞİÖŞÜ][a-zçğıöşü]+|[A-ZÇĞİÖŞÜ]{2,})(\s+([A-ZÇĞİÖŞÜ][a-zçğıöşü]+|[A-ZÇĞİÖŞÜ]{2,})){1,3}$/.test(t)) return true;
    return false;
  }
  function sonArtik(b) {
    if (b.t === 'p') return satirArtik(b.m);
    if (b.t === 'l') return b.m.every(satirArtik);
    if (b.t === 'tablo') return (b.s || []).every(function (r) { return r.every(function (c) { return String(c || '').split('\n').every(satirArtik); }); });
    return false;
  }
  var KONUSAN_VAR = /\{\{(KONUSMACI(_\d+)?|KONUSAN(_[A-Z]+)?|BASKAN|MUDUR_YRD|SINIF_REHBERI|OKUL_REHBER|MUDUR)\}\}/;
  var OZEL_AD = /^(Atatürk|Türkiye|Türk|Türkçe|Maarif|Millî|Milli|Cumhuriyet|İstiklal|Fen|Matematik|İngilizce|Sosyal|Din|Beden|Görsel|Müzik|Bakanlık|Kur’an|Kuran|Allah|Peygamber)/;
  function kucukBas(s) {
    var w = (/^\S+/.exec(s) || [''])[0];
    if (!w || /^[\d{(“"'‘]/.test(w) || OZEL_AD.test(w) || (w.length > 1 && w === w.toLocaleUpperCase('tr') && /[A-ZÇĞİÖŞÜ]/.test(w))) return s;
    return w.charAt(0).toLocaleLowerCase('tr') + s.slice(1);
  }
  var PASIF_KOK = /(söylen|vurgulan|okun|açıklan|isten|planlan|tamamlan|uygulan|izlen|gözlen|beklen|aktarıl|paylaşıl|tartışıl|görüşül|konuşul|kararlaştırıl|hatırlatıl|değinil|anlatıl|belirtil|sunul|öneril|edil|veril|yapıl|alın|bulunul|getiril|incelen|değerlendiril|bildiril|duyurul)(dı|di|du|dü|mıştır|miştir|muştur|müştür|maktadır|mektedir)$/;
  var PASIF_DEGIL = /^(bildi|buldu|kıldı|sildi|oldu|geldi|aldı|kaldı|doldu|öldü|güldü|böldü|bildirdi)$/;
  function pasifMi(w) { w = w.replace(/m[ae](?=(dı|di|du|dü|mıştır|miştir|muştur|müştür)$)/, ''); return PASIF_KOK.test(w) || (/(ıl|il|ul|ül)(dı|di|du|dü|mıştır|miştir|muştur|müştür)$/.test(w) && !PASIF_DEGIL.test(w)); }
  function aktifMi(w) { return /(dı|di|du|dü|tı|ti|tu|tü)$/.test(w) || /m[ıiuü]şt[ıiuü]r$/.test(w); }
  // bir katılımcı söylemiş gibi: "X tarafından …" (edilgen), "X, …" (etken geçmiş), "X, … şeklinde görüş bildirdi." (diğer)
  function soyletir(s, aile) {
    var sok = aile === 'sok', X = sok ? '{{KONUSAN}}' : '{{DERS}} Öğretmeni {{KONUSMACI}}';
    /* "<Branş> öğretmeni …" diye adsız başlayan cümle: ad unvanın ardına girer */
    var mb = new RegExp('^(' + BRANS_RE + ')\\s+[Öö]ğretmeni\\s+(?!\\{\\{)', 'i').exec(s);
    if (mb) {
      if (!sok) return '{{DERS}} Öğretmeni {{KONUSMACI}} ' + s.slice(mb[0].length);
      var k = bransAnahtar(mb[1].replace(/\{\{DERS\}\}/, ''));
      return '{{KONUSAN' + (k ? '_' + k : '') + '}} ' + s.slice(mb[0].length);
    }
    if (sok && /^(şube|sınıf)\s+rehber\s+öğretmeni\s+(?!\{\{)/i.test(s)) return s.replace(/^(\S+\s+rehber\s+öğretmeni)\s+/i, '$1 {{SINIF_REHBERI}} ');
    /* ilk cümle tek yan cümleli ve edilgense "X tarafından …"; cümle sonu: rakamdan sonra olmayan nokta */
    var m = /^([\s\S]*?[^\d\s.!?])([.!?])(?=\s+[A-ZÇĞİÖŞÜ“"‘{]|\s*$)/.exec(s);
    if (m && !/[,;:—–]/.test(m[1])) {
      var son = (m[1].toLocaleLowerCase('tr').match(/[a-zçğıöşü]+$/) || [''])[0];
      if (pasifMi(son)) return X + ' tarafından ' + kucukBas(m[1]) + m[2] + s.slice(m[0].length);
    }
    return X + ' söz alarak; ' + kucukBas(s);
  }  // modeli belgeye hazırlar (kaydedilmiş eski modellere de uygulanır; ikinci kez uygulamak bir şey değiştirmez):
  // boşluk/karalama/artık satır temizliği, her görüşmede en az bir konuşan
  function hazirla(m) {
    if (!m || !Array.isArray(m.gorusme)) return m;
    var a = m.aile === 'sok' ? 'sok' : 'zumre', yaz = function (s, k) { var r = karalamaSil(bosYer(s, a, k)); return a === 'sok' ? konSok(r) : r; };
    m.gundem = (m.gundem || []).map(function (g) { return yaz(g, false); });
    m.karar = (m.karar || []).map(function (k) { return { m: yaz(k.m, false), alt: (k.alt || []).map(function (x) { return yaz(x, false); }).filter(function (x) { return !artikMi(x); }) }; }).filter(function (k) { return k.m && !artikMi(k.m); });
    m.gorusme.forEach(function (g) {
      g.bloklar = g.bloklar.map(function (b) {
        if (b.t === 'p') return { t: 'p', m: yaz(b.m, true) };
        if (b.t === 'l') return { t: 'l', m: b.m.map(function (x) { return yaz(x, true); }).filter(function (x) { return !artikMi(x); }) };
        return b;
      }).filter(function (b) { return b.t === 'tablo' || (b.t === 'p' ? !artikMi(b.m) : b.m.length); });
      while (g.bloklar.length && sonArtik(g.bloklar[g.bloklar.length - 1])) g.bloklar.pop();
      var hepsi = g.bloklar.map(function (b) { return b.t === 'p' ? b.m : b.t === 'l' ? b.m.join(' ') : ''; }).join(' ');
      if (KONUSAN_VAR.test(hepsi)) return;
      for (var i = 0; i < g.bloklar.length; i++) {
        var b = g.bloklar[i];
        if (b.t === 'p' && b.m.length >= 15) { b.m = soyletir(b.m, a); return; }
        if (b.t === 'l' && b.m.length && b.m[0].length >= 15) { b.m[0] = soyletir(b.m[0], a); return; }
      }
    });
    if (a === 'zumre') sinavEkle(m);
    return m;
  }
  /* Zümre: taslakta sınav tarihi yeri yoksa (internet taslakları) dönemin sınav tarihleri görüşmeye ve kararlara eklenir.
     1b → 1. dönem, 2b → 2. dönem; yıl sonunda gelecek sınav yok. Değerler takvimden (F.takvim: Çalışma Takvimi PDF'i ya da MEB ortak sınav haftaları). İki kez uygulanınca değişmez. */
  var SINAV_RE = /sınav|yazılı/i;
  function sinavEkle(m) {
    var d = m.tur === '1b' ? 1 : m.tur === '2b' ? 2 : 0; if (!d) return;
    var hepsi = JSON.stringify([m.gorusme, m.karar]); if (/\{\{SINAV_/.test(hepsi)) return;
    var a1 = '{{SINAV_' + d + '_1}}', a2 = '{{SINAV_' + d + '_2}}';
    var gi = -1; (m.gundem || []).some(function (g, i) { if (SINAV_RE.test(g) && !/LGS|merkezi|mazeret|bursluluk/i.test(g)) { gi = i + 1; return true; } return false; });
    var gor = gi > 0 ? m.gorusme.filter(function (g) { return g.g === gi; })[0] : null;
    var cumle = d + '. dönem ortak yazılı sınavlarından birincisinin ' + a1 + ', ikincisinin ' + a2 + ' tarihleri arasında yapılacağı Çalışma Takvimi doğrultusunda zümreye bildirildi.';
    if (gor) gor.bloklar.push({ t: 'p', m: cumle });
    var kar = { m: 'Zümre, ' + d + '. dönem 1. ortak yazılı sınavın ' + a1 + ', 2. ortak yazılı sınavın ' + a2 + ' tarihleri arasında yapılmasını kararlaştırdı.', alt: [] };
    var ki = -1; (m.karar || []).forEach(function (k, i) { if (ki < 0 && SINAV_RE.test(k.m) && !/mazeret/i.test(k.m)) ki = i; });
    m.karar = m.karar || []; if (ki >= 0) m.karar.splice(ki + 1, 0, kar); else m.karar.push(kar);
  }

  /* ---------- Word taslağından model ---------- */
  function tablolar(xml) { // üst düzey tablo aralıkları
    var out = [], re = /<w:tbl>|<w:tbl\s|<\/w:tbl>/g, m, d = 0, bas = -1;
    while ((m = re.exec(xml))) { if (m[0] === '</w:tbl>') { d--; if (d === 0) out.push([bas, m.index + 8]); } else { if (d === 0) bas = m.index; d++; } }
    return out;
  }
  function tabloSatirlar(txml) {
    var D = F.docx, S = [];
    (txml.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).forEach(function (tr) {
      var H = (tr.match(/<w:tc>[\s\S]*?<\/w:tc>|<w:tc [\s\S]*?<\/w:tc>/g) || []).map(function (tc) { return D.paragraflar(tc).map(function (p) { return bos(D.metin(p.xml)); }).filter(Boolean).join('\n'); });
      if (H.some(Boolean)) S.push(H);
    });
    return S;
  }
  function ayristir(xml, meta) {
    meta = meta || {};
    if (meta.aile === 'sok') return ayristirSok(xml, meta);
    xml = brBol(xml);
    var Z = F.zumre, y = Z.coz(xml), I = y._ic, P = I.P, T = tablolar(xml);
    function tabloNo(x) { for (var k = 0; k < T.length; k++) if (x.p.start >= T[k][0] && x.p.start < T[k][1]) return k; return -1; }
    // dilekçe metni: ilk gündem başlığından önceki, "toplantı" geçen uzun paragraf
    var gb0 = I.gB.length ? I.gB[0] : P.length, dilekce = '';
    for (var i = 0; i < gb0; i++) if (P[i].s.length > 80 && /toplant/i.test(P[i].s) && tabloNo(P[i]) < 0) { dilekce = normMetin(P[i].s, 'dilekce'); break; }
    var gundem = y.gundem.map(function (g) { return normMetin(bos(g.metin).replace(/[,;]\s*$/, ''), 'gundem'); });
    // görüşmeler: gövde paragrafları → blok (paragraf / madde listesi / tablo)
    var gorusme = I.gorusme.map(function (g) {
      var B = [], tSon = -1;
      g.govde.forEach(function (j) {
        var x = P[j], tn = tabloNo(x);
        if (tn >= 0) { if (tn !== tSon) { B.push({ t: 'tablo', s: tabloSatirlar(xml.slice(T[tn][0], T[tn][1])).map(function (r) { return r.map(function (c) { return normMetin(c, 'gorusme'); }); }) }); tSon = tn; } return; }
        if (!x.s) return;
        var m = normMetin(x.s, 'gorusme');
        if (x.num) { var son = B[B.length - 1]; if (son && son.t === 'l') son.m.push(m); else B.push({ t: 'l', m: [m] }); }
        else B.push({ t: 'p', m: m });
      });
      return { g: g.gundemNo, bloklar: B };
    }).filter(function (g) { return g.g != null; });
    // kararlar: karar başlığından sonra ilk numaralı liste madde, başka numaralılar alt madde; kısa düz satır (imza) biter
    var karar = [];
    if (I.kB >= 0) {
      var key = null;
      for (var j = I.kB + 1; j < P.length; j++) {
        var x = P[j]; if (!x.s) continue;
        if (tabloNo(x) >= 0) { if (karar.length) break; continue; }
        var num = x.num ? x.num.id + ':' + x.num.lv : (x.yno ? 'y' : null);
        if (num) { if (key === null) key = num; if (num === key) karar.push({ m: normMetin(x.s.replace(/^\s*\d{1,3}\s*[.)\-–]\s*/, ''), 'karar'), alt: [] }); else if (karar.length) karar[karar.length - 1].alt.push(normMetin(x.s, 'karar')); continue; }
        if (!karar.length) continue;
        if (x.s.length < 60 || /\{\{(MUDUR|ZUMRE|OGRETMEN)/.test(x.s)) break;
        karar[karar.length - 1].alt.push(normMetin(x.s, 'karar'));
      }
    }
    var model = { surum: 1, aile: meta.aile || 'zumre', tur: meta.tur || '1b', ad: meta.ad || '', brans: meta.brans || '', dilekce: dilekce || VARSAYILAN_DILEKCE, gundem: gundem, gorusme: gorusme, karar: karar };
    model = hazirla(model);
    return { model: model, sorunlar: denetle(model), bulunan: { gundem: gundem.length, gorusme: gorusme.length, karar: karar.length, dilekce: !!dilekce } };
  }
  var VARSAYILAN_DILEKCE = '{{YIL}} Eğitim-Öğretim Yılı {{DONEM}} {{DERS}} Dersi Zümre Öğretmenler Kurulu toplantımızı {{TARIH}} günü saat {{SAAT}}\'te okulumuzun {{YER_DA}} aşağıda adları belirtilen öğretmenlerin katılımı ve aşağıdaki gündem maddelerine göre yapmak istiyoruz.';

  /* ---------- denetim ---------- */
  var BILINEN = { YIL: 1, OKUL: 1, DERS: 1, TARIH: 1, SAAT: 1, YER: 1, YER_DA: 1, MUDUR: 1, MUDUR_YRD: 1, BASKAN: 1, KONUSMACI: 1, DONEM: 1, NO: 1 };
  var BILINEN_SOK = { YIL: 1, OKUL: 1, DERS: 1, TARIH: 1, SAAT: 1, YER: 1, YER_DA: 1, MUDUR: 1, MUDUR_YRD: 1, KONUSMACI: 1, KONUSAN: 1, DONEM: 1, NO: 1, SINIF: 1, SINIF_REHBERI: 1, OKUL_REHBER: 1, SAGLIK: 1 };
  function yazilar(m) {
    var L = [['Dilekçe', m.dilekce]];
    m.gundem.forEach(function (g, i) { L.push(['Gündem ' + (i + 1), g]); });
    m.gorusme.forEach(function (g) { g.bloklar.forEach(function (b) { (b.t === 'p' ? [b.m] : b.t === 'l' ? b.m : [].concat.apply([], b.s)).forEach(function (s) { L.push(['Görüşme ' + g.g, s]); }); }); });
    m.karar.forEach(function (k, i) { [k.m].concat(k.alt || []).forEach(function (s) { L.push(['Karar ' + (i + 1), s]); }); });
    return L;
  }
  function denetle(m) {
    var S = [], n = m.gundem.length, L0;
    function ek(tur, bolum, mesaj) { S.push({ tur: tur, bolum: bolum, mesaj: mesaj }); }
    if (!n) ek('hata', 'gundem', 'Gündem maddesi yok.');
    if (!bos(m.dilekce)) ek('hata', 'dilekce', 'Dilekçe metni boş.');
    var gor = {};
    m.gorusme.forEach(function (g, i) {
      if (!(g.g >= 1 && g.g <= n)) ek('hata', 'gorusme', (i + 1) + '. görüşme, olmayan bir gündem maddesine (' + g.g + ') bağlı.');
      else if (gor[g.g]) ek('hata', 'gorusme', g.g + '. gündem maddesinin iki görüşmesi var.');
      gor[g.g] = 1;
      if (!g.bloklar.length || !g.bloklar.some(function (b) { return b.t === 'p' ? bos(b.m) : b.t === 'l' ? b.m.some(bos) : b.s.length; })) ek('hata', 'gorusme', g.g + '. maddenin görüşmesinde yazı yok.');
      if (i && m.gorusme[i - 1].g > g.g) ek('uyari', 'gorusme', g.g + '. maddenin görüşmesi sırası dışında (önceki: ' + m.gorusme[i - 1].g + ').');
    });
    var yok = []; for (var k = 1; k <= n; k++) if (!gor[k]) yok.push(k);
    if (n && yok.length) ek('bilgi', 'gorusme', 'Görüşmesi olmayan gündem maddeleri: ' + yok.join(', ') + ' (tutanakta yalnız gündemde yazılır).');
    if (!m.karar.length) ek('uyari', 'karar', 'Alınan karar yok.');
    var kon = 0, bil = {}, BL = m.aile === 'sok' ? BILINEN_SOK : BILINEN;
    if (m.aile === 'sok') { L0 = yazilar(m); L0.push(['Giriş', m.giris || '']); }
    (m.aile === 'sok' ? L0 : yazilar(m)).forEach(function (y) {
      (y[1].match(/\{\{([A-Z_0-9]+)\}\}/g) || []).forEach(function (t) { var k = t.slice(2, -2); if (/^(KONUSMACI|KONUSAN)/.test(k)) kon++; if (!BL[k] && !/^SINAV_[12]_[12]$/.test(k) && !(m.aile !== 'sok' && /^KONUSMACI_\d+$/.test(k)) &&!(m.aile === 'sok' && /^KONUSAN_[A-Z]+$/.test(k))) bil[k + '|' + y[0]] = 1; });
      if (/__\.__\.____/.test(y[1])) ek('uyari', 'yazi', y[0] + ': elle yazılması gereken tarih var (__.__.____).');
      var ad = /\b[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}\s+[A-ZÇĞİÖŞÜ]{3,}\b/.exec(y[1]);
      if (ad && !/^(Fen|Türk|Milli|Millî|Sosyal|Din|Beden|Görsel)\b/.test(ad[0]) && !/\s(LGS|TÜBİTAK|MEB|BEP|RAM|DYK|EBA|ODTÜ|TEOG|ABİDE|PISA|TIMSS)$/.test(ad[0])) ek('uyari', 'yazi', y[0] + ': gerçek kişi adı olabilir: "' + ad[0] + '" (konuşmacı işaretiyle değiştir).');
    });
    Object.keys(bil).forEach(function (k) { var p = k.split('|'); ek('hata', 'yazi', p[1] + ': tanınmayan işaret {{' + p[0] + '}}.'); });
    if (!kon && m.gorusme.length) ek('bilgi', 'gorusme', 'Görüşmelerde konuşmacı yeri (' + (m.aile === 'sok' ? '{{KONUSAN}}' : '{{KONUSMACI}}') + ') yok; konuşma dağıtılmaz.');
    return S;
  }

  /* ---------- değerler, ad ekleri, konuşmacı dağıtımı ---------- */
  function karmaAd(ad) {
    var tk = bos(ad).split(' ').filter(Boolean); if (!tk.length) return '';
    var c = function (w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); };
    return tk.length > 1 ? tk.slice(0, -1).map(c).join(' ') + ' ' + UP(tk[tk.length - 1]) : c(tk[0]);
  }
  function tarihYaz(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] : String(t || ''); }
  // ad + kesme + ek: ek adın son sesine uyar ("Ayşe KAYA ’nın" → "Ayşe KAYA’nın", "Can'ın" → "Can’ın")
  function ekUydur(ad, ek) {
    var w = ad.toLocaleLowerCase('tr'), sesli = w.match(/[aeıioöuü]/g), v = sesli ? sesli[sesli.length - 1] : 'e', son = w.slice(-1), unlu = /[aeıioöuü]/.test(son);
    var dort = 'aı'.indexOf(v) >= 0 ? 'ı' : 'ei'.indexOf(v) >= 0 ? 'i' : 'ou'.indexOf(v) >= 0 ? 'u' : 'ü', iki = 'aıou'.indexOf(v) >= 0 ? 'a' : 'e', sert = /[fstkçşhp]/.test(son);
    var e = ek.toLocaleLowerCase('tr');
    if (/^n?[ıiuü]n$/.test(e)) return (unlu ? 'n' : '') + dort + 'n';
    if (/^y?[ae]$/.test(e)) return (unlu ? 'y' : '') + iki;
    if (/^y?[ıiuü]$/.test(e)) return (unlu ? 'y' : '') + dort;
    if (/^[dt][ae]$/.test(e)) return (sert ? 't' : 'd') + iki;
    if (/^[dt][ae]n$/.test(e)) return (sert ? 't' : 'd') + iki + 'n';
    if (/^[dt][ıiuü]r$/.test(e)) return (sert ? 't' : 'd') + dort + 'r';
    if (/^y?l[ae]$/.test(e)) return (unlu ? 'y' : '') + 'l' + iki;
    return ek;
  }
  // işaretleri doldurur; kişi adlarından sonra gelen "’ek" düzeltilir. eksik: doldurulamayan işaretler
  function doldurMetin(s, D, kon, eksik) {
    return String(s || '').replace(/\{\{([A-Z_0-9]+)\}\}(\s*([’'])\s*([a-zçğıöşü]{1,3})(?![a-zçğıöşü]))?/g, function (a, k, ekV, kes, ek) {
      var v, kisi = false;
      if (/^(KONUSMACI|KONUSAN)/.test(k)) { v = kon ? kon(k) : null; kisi = true; } else { v = D[k]; kisi = /^(BASKAN|MUDUR|MUDUR_YRD|SINIF_REHBERI|OKUL_REHBER)$/.test(k); }
      if (v == null || v === '') { if (eksik) eksik[k] = 1; return a; }
      if (!ekV) return v;
      return v + (kisi ? '’' + ekUydur(v, ek) : '’' + ek);
    });
  }
  // değerler: form (öğretmen) + sistem → işaret değerleri
  function degerler(m, f) {
    var der = f.ders || '', yer = bos(f.yer);
    var D = { YIL: f.yil || '', OKUL: f.okul || '', DERS: der, TARIH: tarihYaz(f.tarih), SAAT: f.saat || '', YER: yer,
      YER_DA: yer ? (F.evrak && F.evrak.bulunma ? F.evrak.bulunma(yer) : yer + 'nda') : '', MUDUR: karmaAd(f.mudur), MUDUR_YRD: karmaAd(f.mudurYrd),
      BASKAN: karmaAd(f.baskan), DONEM: TURLER[m.tur] || '', NO: f.no || TOPLANTI_NO[m.tur] || '1' };
    Object.keys(f.sinav || {}).forEach(function (k) { if (/^SINAV_[12]_[12]$/.test(k) && f.sinav[k]) D[k] = f.sinav[k]; });
    return D;
  }
  // konuşmacı sırası: görüşme paragrafı başına bir kişi, en az konuşmuş olana (başkanın rol yerleri de sayılır)
  function konusmaci(kisiler, sayac) {
    return function (haric) {
      if (!kisiler.length) return '';
      var L = kisiler.filter(function (k) { return !haric || !haric[k]; }); if (!L.length) L = kisiler;
      var en = L[0]; L.forEach(function (k) { if ((sayac[k] || 0) < (sayac[en] || 0)) en = k; });
      sayac[en] = (sayac[en] || 0) + 1;
      return en;
    };
  }

  /* ---------- bloklar (Word ve PDF için ortak) ---------- */
  // p: {t:'p', parca:[{m, b}], hiza:'sol'|'orta'|'sag'|'iki', boy, ilk, sol, asili:{no, gen}, once, sonra, birlikte, satirBirlikte, yeniSayfa}
  // tablo: {t:'tablo', gen:[pt], kenar, satirlar:[{baslik, h:[{ic:[p], dolgu, span}]}], butun, birlikte, once, sonra}
  var SAYFA = { gen: 595.3, yuk: 841.9, ust: 56.7, alt: 56.7, sol: 56.7, sag: 56.7 };
  SAYFA.icGen = SAYFA.gen - SAYFA.sol - SAYFA.sag; SAYFA.icYuk = SAYFA.yuk - SAYFA.ust - SAYFA.alt;
  // yatay A4 (ŞÖK öğrenci değerlendirme tablosu), 1,5 cm kenar
  var SAYFA_Y = { gen: 841.9, yuk: 595.3, ust: 42.5, alt: 42.5, sol: 42.5, sag: 42.5 };
  SAYFA_Y.icGen = SAYFA_Y.gen - SAYFA_Y.sol - SAYFA_Y.sag; SAYFA_Y.icYuk = SAYFA_Y.yuk - SAYFA_Y.ust - SAYFA_Y.alt;
  var BOY = 12, ASILI = 21.3;
  function P(m, o) { o = o || {}; var b = { t: 'p', parca: [{ m: String(m == null ? '' : m), b: !!o.b }], hiza: o.hiza || 'iki', boy: o.boy || BOY, ilk: o.ilk || 0, sol: o.sol || 0, once: o.once || 0, sonra: o.sonra == null ? 0 : o.sonra, birlikte: !!o.birlikte, satirBirlikte: !!o.satirBirlikte, yeniSayfa: !!o.yeniSayfa }; if (o.asili) b.asili = o.asili; if (o.bolum) b.bolum = o.bolum; return b; }
  function H(ic, o) { o = o || {}; return { ic: Array.isArray(ic) ? ic : [ic], dolgu: o.dolgu || '', span: o.span || 1 }; }
  // bir grup bloğu bütün tutar (son bloğa kadar hepsi sonrakiyle birlikte, paragraflar bölünmez)
  function butun(B) { B.forEach(function (b, i) { if (b.t === 'p') { b.satirBirlikte = true; if (i < B.length - 1) b.birlikte = true; } else { b.butun = true; if (i < B.length - 1) b.birlikte = true; } }); return B; }

  // görüşmeler: her madde (başlık + bütün blokları) bir grup; sığıyorsa bölünmez. yaz: tablo hücresi, pyaz: paragraf
  function gorusmeBloklari(m, yaz, pyaz, gruplar) {
    var B = [], G = SAYFA.icGen;
    m.gorusme.slice().sort(function (a, b) { return a.g - b.g; }).forEach(function (g) {
      var mad = [P(pyaz(m.gundem[g.g - 1] || ''), { asili: { no: g.g + '.', gen: ASILI }, b: true, sonra: 3 })];
      g.bloklar.forEach(function (b) {
        if (b.t === 'p') mad.push(P(pyaz(b.m), { sonra: 4 }));
        else if (b.t === 'l') b.m.forEach(function (s, i) { mad.push(P(pyaz(s), { asili: { no: '•', gen: 14 }, sol: 14, sonra: i === b.m.length - 1 ? 4 : 0 })); });
        else if (b.t === 'tablo' && b.s.length) {
          var n = Math.max.apply(null, b.s.map(function (r) { return r.length; })), w = G / n;
          mad.push({ t: 'tablo', gen: new Array(n).fill(w), kenar: true, sonra: 6,
            satirlar: b.s.map(function (r, ri) { var h = r.map(function (c) { return H(P(yaz(c), { hiza: 'orta', boy: 10, b: ri === 0 }), { dolgu: ri === 0 ? 'D9D9D9' : '' }); }); while (h.length < n) h.push(H(P(''))); return { baslik: ri === 0, h: h }; }) });
        }
      });
      mad[mad.length - 1].sonra = Math.max(mad[mad.length - 1].sonra || 0, 8);
      gruplar.push(mad); B = B.concat(butun(mad));
    });
    return B;
  }
  // bir sayfadan uzun madde bütün tutulamaz: başlık + ilk paragraf birlikte, gerisi akar (dul/yetim satır kuralı kalır)
  function gevset(gruplar, olc) {
    if (olc && F.toplantiPdf && F.toplantiPdf.yukseklik) gruplar.forEach(function (g) {
      if (F.toplantiPdf.yukseklik(g, olc) <= SAYFA.icYuk - 2) return;
      // başlığın kendisi de bölünmez (keepLines) ve ilk paragrafla birlikte kalır
      g.forEach(function (b, i) { if (b.t === 'p') { b.satirBirlikte = i === 0; b.birlikte = i === 0; } else { b.butun = false; b.birlikte = false; } });
    });
  }

  // olc (isteğe bağlı, toplantiPdf.olcer()): sayfadan uzun madde zincir olmaktan çıkar (Word ve PDF'te aynı karar)
  function bloklar(m, f, olc) {
    m = hazirla(JSON.parse(JSON.stringify(m)));
    if (m.aile === 'sok') return bloklarSok(m, f, olc);
    var D = degerler(m, f), eksik = {}, gruplar = [];
    var uyeler = (f.uyeler || []).map(karmaAd).filter(Boolean), bsk = D.BASKAN, yrd = D.MUDUR_YRD;
    uyeler = uyeler.filter(function (u, i, a) { return u !== bsk && a.indexOf(u) === i; });
    var kisiler = [bsk].concat(uyeler).filter(Boolean), sayac = {}, kon = konusmaci(kisiler, sayac);
    // başkanın rolüyle konuştuğu paragraflar ("Zümre başkanı X … dedi") önceden sayılır; dağıtım onu da dengeler
    if (bsk) m.gorusme.forEach(function (g) { g.bloklar.forEach(function (b) { (b.t === 'p' ? [b.m] : b.t === 'l' ? b.m : []).forEach(function (s) { if (/\{\{BASKAN\}\}/.test(s)) sayac[bsk] = (sayac[bsk] || 0) + 1; }); }); });
    function yaz(s) { return doldurMetin(s, D, kon, eksik); }
    var B = [], G = SAYFA.icGen;
    var der = UP(D.DERS), okulU = UP(D.OKUL);
    // --- dilekçe ---
    /* dilekçe TEK SAYFA: gündem uzunsa yazı boyu küçülür (12 → 8,5 nk); onay bloğu son gündem maddesiyle birlikte.
       PDF ölçücüsü (olc) varsa gerçek yükseklik ölçülür (Word ile aynı satır kırma), yoksa kaba tahmin */
    var katilan = [yrd].concat(kisiler).filter(Boolean), dil = yaz(m.dilekce), gun = m.gundem.map(yaz);
    function dilekce(dB) {
      var L = [P(okulU + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: dB < 12 ? 12 : 18 }),
        P(dil, { ilk: 35.4, sonra: 4, boy: dB }),
        P('Gereğini bilgilerinize arz ederim.', { ilk: 35.4, sonra: 8, boy: dB }),
        { t: 'tablo', gen: [130, G - 130], kenar: true, butun: true, sonra: dB < 12 ? 8 : 12, satirlar: [{ h: [H(P('KATILIM SAĞLAYACAKLAR', { hiza: 'sol', b: true, boy: Math.min(11, dB) })), H(P(katilan.join(' – '), { hiza: 'sol', boy: Math.min(11, dB) }))] }] },
        { t: 'tablo', gen: [G / 2, G / 2], kenar: false, butun: true, sonra: dB < 12 ? 6 : 12, satirlar: [{ h: [H(P('', { boy: dB })), H([P(bsk, { hiza: 'orta', boy: dB }), P(D.DERS + ' Zümre Başkanı', { hiza: 'orta', boy: dB })])] }] },
        P('GÜNDEM MADDELERİ', { hiza: 'orta', b: true, sonra: 4, birlikte: true, boy: dB })];
      gun.forEach(function (g, i) { L.push(P(g, { asili: { no: (i + 1) + '.', gen: ASILI }, sonra: 0, satirBirlikte: true, boy: dB, birlikte: i === gun.length - 1 })); });
      return L.concat(butun([P(tarihYaz(f.dilekceTarihi || f.tarih), { hiza: 'orta', once: dB < 12 ? 8 : 12, boy: dB }), P('UYGUNDUR', { hiza: 'orta', b: true, once: 4, boy: dB }), P(D.MUDUR, { hiza: 'orta', once: dB < 12 ? 24 : 30, boy: dB }), P('Okul Müdürü', { hiza: 'orta', b: true, boy: dB })]));
    }
    function satir(s, boy, girinti) { return Math.max(1, Math.ceil(String(s || '').length * 0.5 * boy / (G - (girinti || 0)))); }
    var BOYLAR = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5], dL = null;
    for (var bi = 0; bi < BOYLAR.length && !dL; bi++) {
      var dB = BOYLAR[bi], aday = dilekce(dB), h;
      if (olc && F.toplantiPdf && F.toplantiPdf.yukseklik) h = F.toplantiPdf.yukseklik(aday, olc);
      else { var lh = dB * 1.15; h = 60 + satir(dil, dB, 35) * lh + 3 * lh + 70; gun.forEach(function (g) { h += satir(g, dB, ASILI) * lh; }); h += 4 * lh + 30; }
      if (h <= SAYFA.icYuk - 4 || bi === BOYLAR.length - 1) dL = aday;
    }
    B = B.concat(dL);
    // --- tutanak ---
    var bas = [D.YIL + ' EĞİTİM-ÖĞRETİM YILI', okulU, der + ' DERSİ ' + UP(D.DONEM) + ' ZÜMRE ÖĞRETMENLERİ TOPLANTI TUTANAĞI'];
    bas.forEach(function (s, i) { B.push(P(s, { hiza: 'orta', b: true, yeniSayfa: i === 0, birlikte: true, sonra: i === 2 ? 12 : 0 })); });
    var bilgi = [['TOPLANTI TARİHİ', D.TARIH], ['SAAT', D.SAAT], ['TOPLANTI YERİ', D.YER], ['KATILANLAR', katilan.join(' – ')], ['TOPLANTI NO', D.NO]];
    B.push({ t: 'tablo', gen: [130, G - 130], kenar: true, butun: true, sonra: 12, satirlar: bilgi.map(function (r) { return { h: [H(P(r[0], { hiza: 'sol', b: true, boy: 11 })), H(P(r[1], { hiza: 'sol', boy: 11 }))] }; }) });
    B.push(P('GÜNDEM MADDELERİ', { hiza: 'sol', b: true, sonra: 6, birlikte: true }));
    m.gundem.forEach(function (g, i) { B.push(P(yaz(g), { asili: { no: (i + 1) + '.', gen: ASILI }, satirBirlikte: true, sonra: i === m.gundem.length - 1 ? 12 : 0 })); });
    B.push(P('GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ', { hiza: 'orta', b: true, sonra: 6, birlikte: true }));
    // konuşma: paragraf başına bir konuşmacı; başkan rol yerleri başkanın sayacına
    B = B.concat(gorusmeBloklari(m, yaz, paragrafYaz, gruplar));
    function paragrafYaz(s) { // paragrafta her ayrı konuşmacı işaretine ({{KONUSMACI}}, {{KONUSMACI_2}} …) ayrı kişi
      var es = {}, kul = {};
      (s.match(/\{\{KONUSMACI(?:_\d+)?\}\}/g) || []).forEach(function (t) { var k = t.slice(2, -2); if (!es[k]) { es[k] = kon(kul); kul[es[k]] = 1; } });
      return doldurMetin(s, D, function (k) { return es[k] || null; }, eksik);
    }
    // --- kararlar ---
    var kb = [D.YIL + ' EĞİTİM-ÖĞRETİM YILI', okulU, der + ' DERSİ ' + UP(D.DONEM) + ' ZÜMRE TOPLANTISI ALINAN KARARLAR'];
    kb.forEach(function (s, i) { B.push(P(s, { hiza: 'orta', b: true, yeniSayfa: i === 0, birlikte: true })); });
    B.push(P('KARAR TARİHİ: ' + D.TARIH, { hiza: 'sag', b: true, once: 6, sonra: 12, birlikte: true }));
    m.karar.forEach(function (k, i) {
      var kk = [P(yaz(k.m), { asili: { no: (i + 1) + '.', gen: ASILI }, sonra: (k.alt || []).length ? 0 : 4 })];
      (k.alt || []).forEach(function (a, j) { kk.push(P(yaz(a), { asili: { no: '•', gen: 14 }, sol: ASILI, sonra: j === k.alt.length - 1 ? 4 : 0 })); });
      gruplar.push(kk); B = B.concat(butun(kk));
    });
    gevset(gruplar, olc);
    // --- imzalar: 3'lü ızgara, ad üstünde imza boşluğu; UYGUNDUR/müdür aynı blokta ---
    /* 2026-12-26: tek satır, resmî protokol sırası (soldan sağa makam artar): üyeler, zümre başkanı, müdür yardımcısı */
    var imz = [];
    uyeler.forEach(function (u) { imz.push([u, D.DERS + ' Öğretmeni']); });
    if (bsk) imz.push([bsk, 'Zümre Başkanı']);
    if (yrd) imz.push([yrd, 'Müdür Yardımcısı']);
    var IB = [], nS = Math.max(imz.length, 1), w3 = G / nS, satirlar = [], ib = nS <= 4 ? 11 : nS <= 6 ? 10 : 9;
    if (imz.length) satirlar.push({ h: imz.map(function (k) { return H([P('', { once: 0, sonra: 0, boy: BOY }), P('', { boy: BOY }), P(k[0], { hiza: 'orta', boy: ib }), P(k[1], { hiza: 'orta', boy: ib, b: true })]); }) });
    // imzalar yeni sayfaya yalnız düşmesin: son karar imza bloğuyla birlikte
    for (var s = B.length - 1; s >= 0 && B[s].t === 'p' && B[s].asili; s--) { B[s].birlikte = true; if (B[s].asili.no !== '•') break; }
    IB.push(P('', { once: 12 }));
    if (satirlar.length) IB.push({ t: 'tablo', gen: new Array(nS).fill(w3), kenar: false, sonra: 6, satirlar: satirlar });
    IB = IB.concat([P('UYGUNDUR', { hiza: 'orta', b: true, once: 12 }), P(D.TARIH, { hiza: 'orta' }), P(D.MUDUR, { hiza: 'orta', once: 36 }), P('Okul Müdürü', { hiza: 'orta', b: true })]);
    B = B.concat(butun(IB));
    return { bloklar: B, eksik: Object.keys(eksik), sayac: sayac, kisiler: kisiler };
  }

  /* ================= ŞÖK (şube öğretmenler kurulu) =================
     Model: {aile:'sok', tur:'1b'|'1b-8'|'2b'|'2b-8'|'ys'|'ys-8', dilekce, giris, gundem[], gorusme[], karar[], ogrenci:{basliklar[10], ornek[[8 yazı]]}}
     İşaretler: {{SINIF}} şube, {{SINIF_REHBERI}} belgeyi hazırlayan sınıf rehber öğretmeni, {{OKUL_REHBER}}, {{SAGLIK}},
     {{KONUSAN}} / {{KONUSAN_<BRANŞ>}} = "<kişinin branşı> Öğretmeni <Ad>" (katılımcılara eşit; eşitlikte branşı tutan), {{KONUSMACI}} yalnız ad. */
  var SOK_DONEM = { '1b': '1. Dönem', '2b': '2. Dönem', ys: 'Sene Sonu' };
  var SOK_NO = { '1b': '1', '2b': '2', ys: '3' };
  function sokTur(t) { return String(t || '1b').replace(/-8$/, ''); }
  /* 2026-12-26 ŞÖK öğrenci değerlendirmesi seçimle: her sütun için [etiket, tabloya yazılan cümle]; ilk seçenek varsayılan.
     Çözüm sütununda '' = başarıya göre kendiliğinden. sokDeg(secim) → tablonun 8 değerlendirme hücresi. */
  var SOK_SECIM = [
    { k: 'kis', ad: 'Kişilik', s: [['Aktif, dürüst', 'Aktif, dürüst, iyi huylu birisidir.'], ['Sakin, saygılı', 'Sakin ve saygılı bir öğrencidir.'], ['Sessiz, içine kapanık', 'Sessiz, içine kapanık, saygılı bir öğrencidir.'], ['Dışa dönük, sosyal', 'Dışa dönük, sosyal bir öğrencidir.'], ['Çekingen', 'Çekingen bir öğrencidir; kendini ifade etmekte zorlanır.'], ['Hareketli', 'Hareketli, enerjik bir öğrencidir.'], ['Lider', 'Liderlik özellikleri olan, sorumluluk alan bir öğrencidir.'], ['Davranış sorunu', 'Davranış problemleri olan birisidir.']] },
    { k: 'bes', ad: 'Beslenme', s: [['Dikkat eder', 'Beslenme durumuna dikkat eder.'], ['Normal', 'Beslenme durumu normaldir.'], ['Düzensiz', 'Beslenme düzeni düzensizdir.'], ['Yetersiz', 'Beslenmesi yetersizdir.']] },
    { k: 'sag', ad: 'Sağlık', s: [['Şikâyeti yok', 'Şikâyeti yoktur.'], ['Takipte', 'Sağlık durumu takip edilmektedir.'], ['Kronik rahatsızlık', 'Kronik rahatsızlığı vardır.'], ['Sağlık sorunu var', 'Sağlık sorunu vardır.']] },
    { k: 'sos', ad: 'Sosyal ilişkiler', s: [['İyi', 'Arkadaşları ile ilişkileri iyidir.'], ['Çok iyi', 'Arkadaşları ile ilişkileri pek iyidir, sevilen birisidir.'], ['Orta', 'Arkadaşları ile ilişkileri normaldir.'], ['Zayıf', 'Arkadaş ilişkilerinde sorun yaşamaktadır.']] },
    { k: 'eko', ad: 'Ekonomik', s: [['Orta', 'Ekonomik durumu normaldir.'], ['İyi', 'Ekonomik durumu iyidir.'], ['Kötü', 'Ekonomik durumu zayıftır.']] },
    { k: 'bas', ad: 'Başarı', s: [['Orta', 'Başarı durumu normaldir.'], ['İyi', 'Ders başarısı iyidir.'], ['Kötü', 'Ders başarısı düşüktür.']] },
    { k: 'coz', ad: 'Çözüm', s: [['Başarıya göre', ''], ['Daha çok ders çalışmalı', 'Daha çok ders çalışmalı.'], ['Başarısını sürdürmeli', 'Mevcut başarısını sürdürmeli.'], ['Destekleme kursuna katılmalı', 'Destekleme ve yetiştirme kursuna katılmalı.'], ['Rehberlik servisine yönlendirilmeli', 'Rehberlik servisine yönlendirilmeli.'], ['Veli ile görüşülmeli', 'Veli ile görüşülmeli.'], ['Sosyal etkinliklere katılmalı', 'Sosyal etkinliklere katılması sağlanmalı.']] },
    { k: 'gor', ad: 'Görevli', s: [['—', ''], ['Sınıf Rehber Öğretmeni', 'Sınıf Rehber Öğretmeni'], ['Okul Rehber Öğretmeni', 'Okul Rehber Öğretmeni'], ['Ders Öğretmenleri', 'Ders Öğretmenleri'], ['Okul İdaresi', 'Okul İdaresi']] }];
  function sokDeg(sec) {
    sec = sec || {};
    var d = SOK_SECIM.map(function (c) { var i = +sec[c.k] || 0; return (c.s[i] || c.s[0])[1]; });
    if (!d[6]) { var b = +sec.bas || 0; d[6] = b === 1 ? 'Mevcut başarısını sürdürmeli.' : b === 2 ? 'Destekleme ve yetiştirme kursuna katılmalı.' : 'Daha çok ders çalışmalı.'; }
    return d;
  }
  var SOK_BASLIK = ['Okul No', 'Öğrencinin Adı Soyadı', 'Kişilik durumu değerlendirmesi', 'Beslenme durumu değerlendirmesi', 'Sağlık durumu değerlendirmesi', 'Sosyal ilişkiler değerlendirmesi', 'Ekonomik durumu değerlendirmesi', 'Başarı durumu değerlendirmesi', 'Problemin çözümü için ne yapılacağı', 'Görevli personel, birim'];
  var VARSAYILAN_SOK_DILEKCE = '{{TARIH}} tarihinde saat {{SAAT}}’de {{SINIF}} sınıfı {{DONEM}} Şube Öğretmenler Kurulu (ŞÖK) toplantısının aşağıda belirtilen gündem maddeleri esas alınarak yapılması istenmektedir.';
  var VARSAYILAN_SOK_GIRIS = '{{OKUL}} {{SINIF}} sınıfı şube öğretmenleri, 2089 sayılı Tebliğler Dergisi’nde yayımlanan eğitim ve öğretim çalışmalarının planlı yürütülmesine ilişkin yönerge gereğince yukarıda belirtilen yer, tarih ve saatte toplanarak tespit ettiği gündem maddelerini görüşüp aşağıdaki kararları almıştır.';
  // branş anahtarı: ilk kelimenin ASCII büyük yazımı (Türkçe → TURKCE, Din Kültürü… → DIN); Sosyal/İnkılap → SOSYAL
  function bransAnahtar(s) {
    var k = bos(s).toLocaleLowerCase('tr'); if (!k) return '';
    if (/sosyal|inkılap|inkilap/.test(k)) return 'SOSYAL';
    return k.split(/[\s.,/-]+/)[0].replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z]/g, '').toUpperCase();
  }
  function anahtarUyar(a, b) { if (!a || !b) return false; var n = Math.min(a.length, b.length, 5); return n >= 3 && a.slice(0, n) === b.slice(0, n); }
  var BRANS_RE = 'Din Kültürü ve Ahl[âa]k Bilgisi|Beden Eğitimi(?: ve Spor)?|Görsel Sanatlar|Sosyal [Bb]ilgiler|Fen (?:ve Teknoloji|[Bb]ilimleri)|Teknoloji ve Tasarım|Bilişim Teknolojileri(?: ve Yazılım)?|Müzik|Türkçe|Matematik|İngilizce|Almanca|Arapça|\\{\\{DERS\\}\\}';
  var UNVAN_KON = new RegExp('(' + BRANS_RE + ')\\s+[Öö]ğretmeni\\s*,?\\s*\\{\\{KON_([A-Z_]*)\\}\\}', 'gi');
  function konSok(s) {
    s = s.replace(UNVAN_KON, function (a, br, key) { var k = (key && key !== 'BOS' ? key : '') || bransAnahtar(br.replace(/\{\{DERS\}\}/, '')); return '{{KONUSAN' + (k ? '_' + k : '') + '}}'; });
    /* branşı tanınmayan "… öğretmeni ____" yalnız ad; unvansız boş konuşmacı yeri unvanıyla birlikte yazılır */
    s = s.replace(/([Öö]ğretmen(?:i|imiz)?)\s*,?\s*\{\{KON_BOS\}\}/g, '$1 {{KONUSMACI}}').replace(/\{\{KON_BOS\}\}/g, '{{KONUSAN}}');
    return s.replace(/\{\{KON_([A-Z_]*)\}\}/g, '{{KONUSMACI}}');
  }
  function normSok(s, yer) {    s = String(s || '').replace(/\(\(\s*([^()]*?)\s*\)\)/g, '$1');
    s = s.replace(/\{\{\s*([A-Z_0-9]+?)(_BUYUK|_KARMA|_YAZIYLA)?\s*\}\}/g, function (a, k, b, i, tum) {
      var once = tum.slice(Math.max(0, i - 40), i);
      if (/^OKUL/.test(k)) return '{{OKUL}}';
      if (k === 'YIL') return '{{YIL}}';
      if (k === 'DERS_ADI' || k === 'DERS') return '{{DERS}}';
      if (k === 'SAAT') return '{{SAAT}}';
      if (/^TARIH/.test(k) || k === 'TOPLANTI_TARIHI' || k === 'DILEKCE_TARIHI') return '{{TARIH}}';
      if (k === 'MUDUR') return '{{MUDUR}}';
      if (k === 'MUDUR_YRD') return '{{MUDUR_YRD}}';
      if (k === 'SINIF' || k === 'SINIF_NO' || k === 'SUBE') return '{{SINIF}}';
      if (/^TOPLANTI_YERI/.test(k)) return '{{YER}}';
      if (k === 'REHBER') return '{{OKUL_REHBER}}';
      if (/^SAGLIK/.test(k)) return '{{SAGLIK}}';
      if (k === 'OGRETMEN' || k === 'KONUSMACI_SINIF_REHBER' || k === 'SINIF_REHBER' || k === 'SINIF_REHBERI') return ROL_YRD.test(once) ? '{{MUDUR_YRD}}' : '{{SINIF_REHBERI}}';
      if (/^KONUSMACI_/.test(k)) return '{{KON_' + k.slice(10) + '}}';
      if (k === 'KONUSMACI' || k === 'KONUSAN') return '{{KON_}}';
      if (/^KONUSAN_/.test(k)) return '{{KON_' + k.slice(8) + '}}';
      return a;
    });
    // "<Branş> öğretmeni {{KONUSMACI_X}}" → {{KONUSAN_X}}: unvan, konuşan kişinin branşıyla yazılır
    s = bosYer(s, 'sok', yer === 'gorusme');
    s = konSok(s);

    if (yer === 'gorusme') s = s.replace(/öğretmenler\s+odasında/gi, '{{YER_DA}}');
    // taslağa elle yazılmış şube ("8-A sınıf rehber öğretmeni") → {{SINIF}}
    s = s.replace(/(^|[\s(])[5-8]\s*[-/]\s*[A-ZÇĞIİÖŞÜ](?=\s+(?:[Ss]ınıf|[Şş]ube|SINIF|ŞUBE)|[\s,.;:’']*$)/g, '$1{{SINIF}}');
    s = s.replace(/([^\s’'])\s*([’'])\s+([a-zçğıöşü]{1,4})(?![a-zçğıöşüA-ZÇĞİÖŞÜ])/g, '$1’$3').replace(/([^\s’'])\s+([’'])([a-zçğıöşü]{1,4})(?![a-zçğıöşüA-ZÇĞİÖŞÜ])/g, '$1’$3');
    return s.replace(/[ \t ]+/g, ' ').trim();
  }
  var DUR = { 've': 1, 'ile': 1, 'için': 1, 'olan': 1, 'bir': 1, 'bu': 1, 'da': 1, 'de': 1 };
  function kelimeSet(s) { var o = {}; bos(s).toLocaleLowerCase('tr').split(/[^a-zçğıöşüâîû0-9]+/).forEach(function (w) { if (w.length >= 3 && !DUR[w]) o[w.slice(0, 7)] = 1; }); return o; }
  function benzer(a, b) { var A = kelimeSet(a), Bk = kelimeSet(b), na = Object.keys(A).length, nb = Object.keys(Bk).length, o = 0; if (!na || !nb) return 0; Object.keys(A).forEach(function (w) { if (Bk[w]) o++; }); return o / Math.min(na, nb); }
  var NO_RE = /^\s*(\d{1,2})\s*[-.)–]\s*(?=\S)/;
  function ayristirSok(xml, meta) {
    var Z = F.zumre, y = Z.coz(xml), I = y._ic, P = I.P, T = tablolar(xml);
    function tabloNo(x) { for (var k = 0; k < T.length; k++) if (x.p.start >= T[k][0] && x.p.start < T[k][1]) return k; return -1; }
    // gündem: tutanaktaki liste (son gündem bloğu; dilekçedeki liste bazı taslaklarda eksik/yanlış)
    var bl = I.bloklar, son = bl.length ? bl[bl.length - 1] : null, ham = son ? son.maddeler.map(function (g) { return bos(g.metin).replace(/[,;]\s*$/, ''); }) : [];
    var gundem = ham.map(function (g) { return normSok(g, 'gundem'); }), n = gundem.length;
    var gb0 = I.gB.length ? I.gB[0] : P.length, dilekce = '', giris = '';
    for (var i = 0; i < gb0; i++) if (P[i].s.length > 80 && /toplant/i.test(P[i].s) && tabloNo(P[i]) < 0) { dilekce = normSok(P[i].s, 'dilekce'); break; }
    P.forEach(function (x) { if (!giris && x.s.length > 80 && /2089|kararları almıştır/i.test(x.s) && tabloNo(x) < 0) giris = normSok(x.s, 'giris'); });
    // karar başlığı: tablo dışındaki SON "… ALINAN KARARLAR" satırı
    var kB = -1; P.forEach(function (x, j) { if (x.s && tabloNo(x) < 0 && !x.num && /ALINAN\s+KARARLAR\s*:?\s*$/i.test(x.s)) kB = j; });
    // görüşmeler: tutanak gündeminden sonra, ilk tabloya / karar başlığına kadar. Başlık = "N- …" (N sıradaki maddelerden, metni benzer) ya da gündem maddesine çok benzeyen kısa satır
    var g0 = son && son.maddeler.length ? son.maddeler[son.maddeler.length - 1].pi + 1 : (I.gB.length ? I.gB[I.gB.length - 1] + 1 : 0);
    var gorusme = [], akt = null, cur = 0;
    for (var j = g0; j < P.length; j++) {
      var x = P[j]; if (kB >= 0 && j >= kB) break;
      if (tabloNo(x) >= 0) break;
      if (!x.s || /^GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ/i.test(x.s)) continue;
      var no = NO_RE.exec(x.s), metin = x.s.replace(NO_RE, ''), gi = 0;
      if (x.s.length < 400) {
        if (no && +no[1] > cur && +no[1] <= n && benzer(metin, ham[+no[1] - 1]) >= 0.4) gi = +no[1];
        else if (metin.length <= (ham[cur] || '').length * 1.5 + 40) { var en = 0, eb = 0; for (var k = cur + 1; k <= n; k++) { var sc = benzer(metin, ham[k - 1]); if (sc > eb) { eb = sc; en = k; } } if (eb >= 0.75) gi = en; }
      }
      if (gi) { akt = { g: gi, bloklar: [] }; gorusme.push(akt); cur = gi; continue; }
      if (!akt) continue;
      var m = normSok(x.s, 'gorusme'); if (!m) continue;
      if (x.num) { var sn = akt.bloklar[akt.bloklar.length - 1]; if (sn && sn.t === 'l') sn.m.push(m); else akt.bloklar.push({ t: 'l', m: [m] }); }
      else akt.bloklar.push({ t: 'p', m: m });
    }
    gorusme = gorusme.filter(function (g) { return g.bloklar.length; });
    var karar = [];
    if (kB >= 0) {
      var key = null;
      for (var q = kB + 1; q < P.length; q++) {
        var z = P[q]; if (!z.s) continue;
        if (tabloNo(z) >= 0) { if (karar.length) break; continue; }
        var num = z.num ? z.num.id + ':' + z.num.lv : (z.yno ? 'y' : null);
        if (num) { if (key === null) key = num; if (num === key) karar.push({ m: normSok(z.s.replace(/^\s*\d{1,3}\s*[.)\-–]\s*/, ''), 'karar'), alt: [] }); else if (karar.length) karar[karar.length - 1].alt.push(normSok(z.s, 'karar')); continue; }
        if (!karar.length) continue;
        if (z.s.length < 60 || /\{\{(MUDUR|OGRETMEN)/.test(z.s)) break;
        karar[karar.length - 1].alt.push(normSok(z.s, 'karar'));
      }
    }
    // öğrenci değerlendirme tabloları: "Okul No" başlıklı tablolardaki satırların değerlendirme yazıları (örnek, sırayla dağıtılır)
    var basliklar = null, ornek = [];
    T.forEach(function (t) {
      var R = tabloSatirlar(xml.slice(t[0], t[1])), h = -1;
      R.forEach(function (r, ri) { if (h < 0 && /okul\s*no/i.test(r[0] || '') && /ad/i.test(r[1] || '')) h = ri; });
      if (h < 0) return;
      if (!basliklar) basliklar = R[h].map(function (c) { return bos(c.replace(/\n/g, ' ')); });
      R.slice(h + 1).forEach(function (r) {
        var e = r.slice(2).map(function (c) { return /\{\{/.test(c) ? '' : bos(c.replace(/\n/g, ' ')).replace(/^[.\s]+$/, ''); });
        while (e.length < 8) e.push(''); ornek.push(e.slice(0, 8));
      });
    });
    var model = { surum: 1, aile: 'sok', tur: meta.tur || '1b', ad: meta.ad || '', dilekce: dilekce || VARSAYILAN_SOK_DILEKCE, giris: giris || VARSAYILAN_SOK_GIRIS,
      gundem: gundem, gorusme: gorusme, karar: karar, ogrenci: { basliklar: basliklar && basliklar.length === 10 ? basliklar : SOK_BASLIK.slice(), ornek: ornek } };
    model = hazirla(model);
    return { model: model, sorunlar: denetle(model), bulunan: { gundem: n, gorusme: gorusme.length, karar: karar.length, dilekce: !!dilekce, ogrenci: ornek.length } };
  }
  function degerlerSok(m, f) {
    var t = sokTur(m.tur), yer = bos(f.yer);
    return { YIL: f.yil || '', OKUL: f.okul || '', DERS: f.ders || '', TARIH: tarihYaz(f.tarih), SAAT: f.saat || '', YER: yer,
      YER_DA: yer ? (F.evrak && F.evrak.bulunma ? F.evrak.bulunma(yer) : yer + 'nda') : '', MUDUR: karmaAd(f.mudur), MUDUR_YRD: karmaAd(f.mudurYrd),
      SINIF: bos(f.sinif), SINIF_REHBERI: karmaAd(f.rehber), OKUL_REHBER: karmaAd(f.okulRehber), SAGLIK: bos(f.saglik) || 'sağlık sorunu olanların',
      DONEM: SOK_DONEM[t] || '', NO: f.no || SOK_NO[t] || '1' };
  }
  function bransTam(b) { var a = F.evrak && F.evrak.bransAdi ? F.evrak.bransAdi(b) : null; return a || bos(b); }
  function unvanYaz(k) { return k.brans ? bransTam(k.brans) + ' Öğretmeni' : 'Öğretmen'; }
  // konuşan seçimi: en az konuşmuş olanlardan; eşitlikte branşı tutan; aynı paragrafta başka kişi (yetiyorsa)
  function konusanSecici(kisiler, sayac) {
    return function (key, haric) {
      var A = kisiler.filter(function (k) { return haric.indexOf(k) < 0; }); if (!A.length) A = kisiler; if (!A.length) return null;
      var min = Math.min.apply(null, A.map(function (k) { return sayac[k.ad] || 0; })), E = A.filter(function (k) { return (sayac[k.ad] || 0) === min; });
      var s = E.filter(function (k) { return anahtarUyar(k.key, key); })[0] || E[0];
      sayac[s.ad] = (sayac[s.ad] || 0) + 1; return s;
    };
  }
  function bloklarSok(m, f, olc) {
    var D = degerlerSok(m, f), eksik = {}, gruplar = [], uyari = [];
    var rehber = D.SINIF_REHBERI, yrd = D.MUDUR_YRD, gor = {};
    var kisiler = (f.katilimcilar || []).map(function (k) { return { ad: karmaAd(k.ad), brans: bos(k.brans), key: bransAnahtar(k.brans) }; })
      .filter(function (k) { if (!k.ad || k.ad === rehber || k.ad === yrd || gor[k.ad]) return false; gor[k.ad] = 1; return true; });
    var sayac = {}, sec = konusanSecici(kisiler, sayac);
    // paragraf içinde aynı işaret aynı kişi, farklı işaretler farklı kişi
    function pyaz(s) {
      var yerel = {}, kul = [];
      return doldurMetin(s, D, function (k) {
        if (yerel[k]) return yerel[k];
        var p = sec(k.replace(/^(KONUSAN|KONUSMACI)_?/, ''), kul); if (!p) return '';
        kul.push(p); yerel[k] = /^KONUSAN/.test(k) ? unvanYaz(p) + ' ' + p.ad : p.ad; return yerel[k];
      }, eksik);
    }
    var B = [], G = SAYFA.icGen, okulU = UP(D.OKUL), sinU = UP(D.SINIF), donU = UP(D.DONEM);
    var dTar = tarihYaz(f.dilekceTarihi || f.tarih);
    // --- dilekçe ---
    B.push(P(okulU + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: 24 }));
    B.push(P(pyaz(m.dilekce), { ilk: 35.4, sonra: 6 }));
    B.push(P('Bilgilerinize sunar, gereğinin yapılmasını arz ederim.', { ilk: 35.4, sonra: 18 }));
    B.push({ t: 'tablo', gen: [G / 2, G / 2], kenar: false, butun: true, sonra: 18, satirlar: [{ h: [H(P('')), H([P(dTar, { hiza: 'orta' }), P(rehber, { hiza: 'orta', once: 24 }), P(D.SINIF + ' Sınıfı Rehber Öğretmeni', { hiza: 'orta' })])] }] });
    B.push(P('GÜNDEM MADDELERİ', { hiza: 'orta', b: true, sonra: 6, birlikte: true }));
    m.gundem.forEach(function (g, i) { B.push(P(pyaz(g), { asili: { no: (i + 1) + '.', gen: ASILI }, satirBirlikte: true })); });
    B = B.concat(butun([P('UYGUNDUR', { hiza: 'orta', b: true, once: 24 }), P(dTar, { hiza: 'orta' }), P(D.MUDUR, { hiza: 'orta', once: 36 }), P('Okul Müdürü', { hiza: 'orta', b: true })]));
    // --- tutanak ---
    [D.YIL + ' EĞİTİM-ÖĞRETİM YILI', okulU, sinU + ' SINIFI', donU + ' ŞUBE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI'].forEach(function (s, i) { B.push(P(s, { hiza: 'orta', b: true, yeniSayfa: i === 0, birlikte: true, sonra: i === 3 ? 12 : 0 })); });
    var bilgi = [['Toplantı No', D.NO], ['Toplantı Tarihi', D.TARIH], ['Toplantı Saati', D.SAAT], ['Toplantı Yeri', D.YER]];
    B.push({ t: 'tablo', gen: [110, G - 110], kenar: false, butun: true, sonra: 12, satirlar: bilgi.map(function (r) { return { h: [H(P(r[0], { hiza: 'sol', b: true })), H(P(': ' + r[1], { hiza: 'sol' }))] }; }) });
    B.push(P(pyaz(m.giris || VARSAYILAN_SOK_GIRIS), { ilk: 35.4, sonra: 12 }));
    B.push(P('GÜNDEM MADDELERİ', { hiza: 'sol', b: true, sonra: 6, birlikte: true }));
    m.gundem.forEach(function (g, i) { B.push(P(pyaz(g), { asili: { no: (i + 1) + '.', gen: ASILI }, satirBirlikte: true, sonra: i === m.gundem.length - 1 ? 12 : 0 })); });
    B.push(P('GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ', { hiza: 'orta', b: true, sonra: 6, birlikte: true }));
    B = B.concat(gorusmeBloklari(m, pyaz, pyaz, gruplar));
    gevset(gruplar, olc);
    // --- öğrenci değerlendirme tablosu (yatay sayfa) ---
    var og = (f.ogrenciler || []).filter(function (o) { return o && (o.ad || o.no); }), orn = ((m.ogrenci || {}).ornek || []).filter(function (r) { return r.some(bos); });
    var bas = ((m.ogrenci || {}).basliklar || SOK_BASLIK).slice(0, 10); while (bas.length < 10) bas.push(SOK_BASLIK[bas.length]);
    var YG = SAYFA_Y.icGen, orta = (YG - 38 - 110 - 70) / 7, gen = [38, 110, orta, orta, orta, orta, orta, orta, orta, 70];
    var hp = function (s, o) { return P(s, Object.assign({ hiza: 'orta', boy: 9 }, o || {})); };
    var TS = [
      { baslik: true, h: [H(hp(D.YIL + ' EĞİTİM-ÖĞRETİM YILI ' + okulU + ' ' + sinU + ' SINIFI ' + donU + ' ŞUBE ÖĞRETMENLER KURULU TOPLANTI TUTANAĞI', { b: true, boy: 10 }), { span: 10 })] },
      { baslik: true, h: [H(hp('SINIF / ŞUBE: ' + D.SINIF, { b: true, hiza: 'sol', boy: 10 }), { span: 5 }), H(hp('Toplantı Tarihi: ' + D.TARIH, { b: true, hiza: 'sol', boy: 10 }), { span: 5 })] },
      { baslik: true, h: bas.map(function (s) { return H(hp(s, { b: true, boy: 8 }), { dolgu: 'D9D9D9' }); }) }];
    if (!og.length) { uyari.push('Şubede kayıtlı öğrenci yok: değerlendirme tablosu boş satırla çıktı.'); og = [{ no: '', ad: '' }]; }
    og.forEach(function (o, i) {
      // öğretmenin formda seçtiği değerlendirme (o.deg: 8 yazı) önce gelir; seçilmeyen hücreye örnek yazı
      var e0 = orn.length ? orn[i % orn.length] : [], e = Array.isArray(o.deg) ? o.deg.map(function (s, c) { return bos(s) ? s : (e0[c] || ''); }) : e0;
      TS.push({ h: [H(hp(String(o.no || ''))), H(hp(UP(o.ad || ''), { hiza: 'sol' }))].concat([0, 1, 2, 3, 4, 5, 6, 7].map(function (c) { return H(hp(pyaz(e[c] || ''), { hiza: 'sol', boy: 8 })); })) });
    });
    B.push({ t: 'tablo', bolum: 'yatay', gen: gen, kenar: true, sonra: 6, satirlar: TS });
    // --- alınan kararlar + imzalar: TEK TABLO, tek sayfa (dikey sayfa) ---
    /* Yazılar bir kez üretilir (konuşan dağıtımı sayaçlı); sığana kadar yazı boyu ve satır payı küçülür (12 → 8,5 nk).
       En küçük boyda da sığmazsa her karar kendi satırında, tablo sayfalara akar. */
    var KR = m.karar.map(function (k) { return { m: pyaz(k.m), alt: (k.alt || []).map(pyaz) }; }), IM = [];
    if (yrd) IM.push(['Okul Müdür Yardımcısı', yrd]);
    IM.push([D.SINIF + ' Sınıfı Rehber Öğretmeni' + (D.DERS ? ' (' + D.DERS + ')' : ''), rehber]);
    kisiler.forEach(function (k) { IM.push([unvanYaz(k), k.ad]); });
    if (D.OKUL_REHBER && D.OKUL_REHBER !== rehber) IM.push(['Okul Rehber Öğretmeni', D.OKUL_REHBER]);
    function kararTablo(kb, akar) {
      var sb = Math.min(11, kb), pay = kb >= 12 ? 5 : kb >= 11 ? 4 : kb >= 10 ? 3 : 2, ka = kb >= 11 ? 4 : 2;
      var kp = function (t, o) { return P(t, Object.assign({ hiza: 'sol', boy: sb, once: pay, sonra: pay }, o || {})); };
      var bp = function (t) { return P(t, { hiza: 'orta', b: true, boy: kb }); };
      var S = [{ h: [H([bp(D.YIL + ' EĞİTİM-ÖĞRETİM YILI ' + okulU), bp(sinU + ' SINIFI'), bp(donU + ' ŞUBE ÖĞRETMENLER KURULU ALINAN KARARLAR')], { span: 3, dolgu: 'D9D9D9' })] }];
      var KP = KR.map(function (k, i) {
        return [P(k.m, { asili: { no: (i + 1) + '.', gen: ASILI }, boy: kb, sonra: k.alt.length ? 0 : ka })]
          .concat(k.alt.map(function (a, j) { return P(a, { asili: { no: '•', gen: 14 }, sol: ASILI, boy: kb, sonra: j === k.alt.length - 1 ? ka : 0 }); }));
      });
      if (akar) KP.forEach(function (x) { S.push({ h: [H(x, { span: 3 })] }); });
      else if (KP.length) S.push({ h: [H([].concat.apply([], KP), { span: 3 })] });
      S.push({ h: [H(kp('Görevi', { b: true }), { dolgu: 'D9D9D9' }), H(kp('Adı Soyadı', { b: true }), { dolgu: 'D9D9D9' }), H(kp('İmza', { b: true, hiza: 'orta' }), { dolgu: 'D9D9D9' })] });
      IM.forEach(function (r) { S.push({ h: [H(kp(r[0])), H(kp(r[1])), H(kp(''))] }); });
      var L = [{ t: 'tablo', bolum: 'dikey', gen: [200, 160, G - 360], kenar: true, sonra: 6, satirlar: S },
        P('UYGUNDUR', { hiza: 'orta', b: true, once: kb >= 11 ? 14 : 8, boy: kb }), P(D.TARIH, { hiza: 'orta', boy: kb }), P(D.MUDUR, { hiza: 'orta', once: kb >= 11 ? 36 : 28, boy: kb }), P('Okul Müdürü', { hiza: 'orta', b: true, boy: kb })];
      butun(L);
      if (akar) { L[0].butun = false; L[0].birlikte = true; }
      return L;
    }
    function kararYuk(L, kb) {
      if (olc && F.toplantiPdf && F.toplantiPdf.yukseklik) return F.toplantiPdf.yukseklik(L, olc);
      var lh = kb * 1.15, sat = function (s, gen) { return Math.max(1, Math.ceil(String(s || '').length * 0.5 * kb / gen)); }, h = 11 * lh + 90;
      KR.forEach(function (k) { [k.m].concat(k.alt).forEach(function (s) { h += sat(s, G - 34) * lh + 2; }); });
      IM.forEach(function (r) { h += sat(r[0], 185) * lh + 10; }); return h;
    }
    var KB = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5], KL = null;
    for (var kbi = 0; kbi < KB.length && !KL; kbi++) { var adayK = kararTablo(KB[kbi]); if (kararYuk(adayK, KB[kbi]) <= SAYFA.icYuk - 6) KL = adayK; }
    B = B.concat(KL || kararTablo(10, true));
    if (!rehber) eksik.SINIF_REHBERI = 1;
    return { bloklar: B, eksik: Object.keys(eksik), sayac: sayac, kisiler: kisiler.map(function (k) { return k.ad; }), uyari: uyari };
  }

  /* ---------- Word ---------- */
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function tw(pt) { return Math.round(pt * 20); }
  var HIZA_W = { sol: 'left', orta: 'center', sag: 'right', iki: 'both' };
  function satirAraligi(boy) { return Math.round(boy * 1.15 * 20); }
  function pWord(b, tabloIci) {
    var ind = '';
    if (b.asili) ind = '<w:ind w:left="' + tw((b.sol || 0) + b.asili.gen) + '" w:hanging="' + tw(b.asili.gen) + '"/>';
    else if (b.sol || b.ilk) ind = '<w:ind w:left="' + tw(b.sol || 0) + '"' + (b.ilk ? ' w:firstLine="' + tw(b.ilk) + '"' : '') + '/>';
    var pPr = '<w:pPr>' + (b.birlikte ? '<w:keepNext/>' : '') + (b.satirBirlikte ? '<w:keepLines/>' : '') + (b.yeniSayfa ? '<w:pageBreakBefore/>' : '') + '<w:widowControl/>' +
      (b.asili ? '<w:tabs><w:tab w:val="left" w:pos="' + tw((b.sol || 0) + b.asili.gen) + '"/></w:tabs>' : '') +
      '<w:spacing w:before="' + tw(b.once || 0) + '" w:after="' + tw(b.sonra || 0) + '" w:line="' + satirAraligi(b.boy) + '" w:lineRule="exact"/>' + ind +
      '<w:jc w:val="' + HIZA_W[b.hiza || 'iki'] + '"/><w:rPr><w:sz w:val="' + Math.round(b.boy * 2) + '"/></w:rPr>' + (b._sect || '') + '</w:pPr>';
    var rpr = function (kalin) { return '<w:rPr>' + (kalin ? '<w:b/><w:bCs/>' : '') + '<w:sz w:val="' + Math.round(b.boy * 2) + '"/><w:szCs w:val="' + Math.round(b.boy * 2) + '"/></w:rPr>'; };
    var runs = '';
    if (b.asili) runs += '<w:r>' + rpr(b.parca[0] && b.parca[0].b) + '<w:t xml:space="preserve">' + x(b.asili.no) + '</w:t></w:r><w:r>' + rpr(false) + '<w:tab/></w:r>';
    b.parca.forEach(function (r) { if (r.m) runs += '<w:r>' + rpr(r.b) + '<w:t xml:space="preserve">' + x(r.m) + '</w:t></w:r>'; });
    return '<w:p>' + pPr + runs + '</w:p>';
  }
  var KENAR = '<w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/>';
  function tabloWord(t) {
    var top = t.gen.reduce(function (a, b) { return a + b; }, 0), n = t.satirlar.length;
    var s = '<w:tbl><w:tblPr><w:tblW w:w="' + tw(top) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblBorders>' +
      (t.kenar ? KENAR + '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>' : '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>') +
      '</w:tblBorders><w:tblCellMar><w:top w:w="' + tw(HUCRE.ust) + '" w:type="dxa"/><w:left w:w="' + tw(HUCRE.yan) + '" w:type="dxa"/><w:bottom w:w="' + tw(HUCRE.alt) + '" w:type="dxa"/><w:right w:w="' + tw(HUCRE.yan) + '" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      t.gen.map(function (w) { return '<w:gridCol w:w="' + tw(w) + '"/>'; }).join('') + '</w:tblGrid>';
    t.satirlar.forEach(function (r, ri) {
      // bütün tablo: son satır dışındaki bütün paragraflar sonrakiyle birlikte (Word'de tablo bölünmez)
      var tut = (t.butun && ri < n - 1) || (t.birlikte && ri === n - 1) || (r.baslik && ri < n - 1); // başlık satırı ilk veri satırıyla
      s += '<w:tr><w:trPr><w:cantSplit/>' + (r.baslik ? '<w:tblHeader/>' : '') + '</w:trPr>';
      var ci = 0;
      r.h.forEach(function (h) {
        var w = 0; for (var k = 0; k < h.span; k++) w += t.gen[ci + k] || 0; ci += h.span;
        s += '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/>' + (h.span > 1 ? '<w:gridSpan w:val="' + h.span + '"/>' : '') + (h.dolgu ? '<w:shd w:val="clear" w:color="auto" w:fill="' + h.dolgu + '"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' +
          h.ic.map(function (p) { var q = Object.assign({}, p); if (tut) q.birlikte = true; return pWord(q, true); }).join('') + '</w:tc>';
      });
      s += '</w:tr>';
    });
    return s + '</w:tbl>' + (t.sonra ? '' : '');
  }
  var HUCRE = { ust: 2, alt: 2, yan: 5.4 };
  // tablodan sonraki boşluk Word'de küçük boş paragrafla (PDF de aynı yüksekliği bırakır)
  function aralikWord(pt, birlikte, sect) { return '<w:p><w:pPr>' + (birlikte ? '<w:keepNext/>' : '') + '<w:spacing w:before="0" w:after="0" w:line="' + tw(pt) + '" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr>' + (sect || '') + '</w:pPr></w:p>'; }
  // bölüm özellikleri (sayfa boyu/yönü, kenar boşlukları); bölümün son paragrafına ya da gövde sonuna yazılır
  function sectWord(S) {
    return '<w:sectPr><w:pgSz w:w="' + tw(S.gen) + '" w:h="' + tw(S.yuk) + '"' + (S.gen > S.yuk ? ' w:orient="landscape"' : '') + '/><w:pgMar w:top="' + tw(S.ust) + '" w:right="' + tw(S.sag) + '" w:bottom="' + tw(S.alt) + '" w:left="' + tw(S.sol) + '" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>';
  }
  function bolumS(v) { return v === 'yatay' ? SAYFA_Y : SAYFA; }
  /* resim bloğu {t:'resim', veri: JPEG baytları, gen, yuk (punto)}: ortalı satır içi resim */
  function resimWord(b, sect, R) {
    R.push(b.veri);
    var n = R.length, cx = Math.round(b.gen * 12700), cy = Math.round(b.yuk * 12700);
    return '<w:p><w:pPr>' + (b.birlikte ? '<w:keepNext/>' : '') + (b.yeniSayfa ? '<w:pageBreakBefore/>' : '') + '<w:spacing w:before="' + tw(b.once || 0) + '" w:after="' + tw(b.sonra || 0) + '" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>' + (sect || '') + '</w:pPr>' +
      '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + n + '" name="Resim ' + n + '"/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="' + n + '" name="resim' + n + '.jpeg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdR' + n + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }
  function govdeWord(B, R) {
    var s = '', cur = SAYFA;
    R = R || [];
    B.forEach(function (b, i) {
      if (b.bolum) cur = bolumS(b.bolum);
      var sonr = B[i + 1], sect = sonr && sonr.bolum ? sectWord(cur) : ''; // sonraki blok yeni bölüm: bu bölüm burada biter
      if (b.t === 'resim') { s += resimWord(b, sect, R); return; }
      if (b.t === 'p') { var q = sect ? Object.assign({}, b, { _sect: sect }) : b; s += pWord(q); }
      else {
        if (b.once) s += aralikWord(b.once, true);
        s += tabloWord(b);
        s += aralikWord(Math.max(b.sonra || 0, 1), b.birlikte && !sect, sect);
      }
    });
    return { xml: s, son: cur };
  }
  var STIL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr>' +
    '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
  var AYAR = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="709"/><w:autoHyphenation w:val="false"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>';
  async function wordYaz(B, JSZip) {
    var Z = JSZip || root.JSZip; if (!Z) throw new Error('JSZip yüklenmedi (sayfayı yenile).');
    var z = new Z();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/styles.xml', STIL); z.file('word/settings.xml', AYAR);
    var R = [], g = govdeWord(B, R);
    z.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
      R.map(function (v, i) { return '<Relationship Id="rIdR' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/resim' + (i + 1) + '.jpeg"/>'; }).join('') + '</Relationships>');
    R.forEach(function (v, i) { z.file('word/media/resim' + (i + 1) + '.jpeg', v); });
    z.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + g.xml + sectWord(g.son) + '</w:body></w:document>');
    return await z.generateAsync({ type: 'uint8array' });
  }

  /* ---------- düzenleme metni (yönetici ekranı) ----------
     Gündem: her satır bir madde (baştaki "1." atılır). Görüşme: her satır bir paragraf; "• " ya da "- " ile başlayan satırlar madde listesi;
     " | " içeren satırlar tablo satırı (ilki başlık). Kararlar: her satır bir karar; "• "/"- " ile başlayan satır önceki kararın alt maddesi. */
  var MADDE = /^\s*[•\-–*]\s+/, NUMARA = /^\s*\d{1,2}\s*[.)-]\s*/;
  function satirlar(s) { return String(s || '').replace(/\r/g, '').split('\n').map(function (x) { return x.replace(/\s+$/, ''); }); }
  var metin = {
    gundem: function (m) { return m.gundem.join('\n'); },
    gundemOku: function (s) { return satirlar(s).map(function (x) { return bos(x.replace(NUMARA, '')); }).filter(Boolean); },
    gorusme: function (g) {
      return g.bloklar.map(function (b) {
        if (b.t === 'p') return b.m;
        if (b.t === 'l') return b.m.map(function (x) { return '• ' + x; }).join('\n');
        return b.s.map(function (r) { return r.map(function (c) { return bos(c).replace(/\|/g, '/'); }).join(' | '); }).join('\n');
      }).join('\n');
    },
    gorusmeOku: function (s) {
      var B = [];
      satirlar(s).forEach(function (x) {
        if (!bos(x)) return;
        var son = B[B.length - 1];
        if (MADDE.test(x)) { var t = bos(x.replace(MADDE, '')); if (son && son.t === 'l') son.m.push(t); else B.push({ t: 'l', m: [t] }); return; }
        if (/\s\|\s/.test(x)) { var r = x.split('|').map(bos); if (son && son.t === 'tablo') son.s.push(r); else B.push({ t: 'tablo', s: [r] }); return; }
        B.push({ t: 'p', m: bos(x) });
      });
      return B;
    },
    karar: function (m) { return m.karar.map(function (k) { return [k.m].concat((k.alt || []).map(function (a) { return '• ' + a; })).join('\n'); }).join('\n'); },
    kararOku: function (s) {
      var K = [];
      satirlar(s).forEach(function (x) {
        if (!bos(x)) return;
        if (MADDE.test(x) && K.length) { K[K.length - 1].alt.push(bos(x.replace(MADDE, ''))); return; }
        K.push({ m: bos(x.replace(NUMARA, '').replace(MADDE, '')), alt: [] });
      });
      return K;
    },
    // ŞÖK öğrenci değerlendirme örnekleri: her satır bir öğrenci örneği, 8 sütun " | " ile (kişilik | beslenme | sağlık | sosyal | ekonomik | başarı | çözüm | görevli)
    ogrenci: function (m) { return ((m.ogrenci || {}).ornek || []).map(function (r) { return r.map(function (c) { return bos(c).replace(/\|/g, '/'); }).join(' | '); }).join('\n'); },
    ogrenciOku: function (s) { return satirlar(s).filter(function (x) { return bos(x); }).map(function (x) { var r = x.split('|').map(bos); while (r.length < 8) r.push(''); return r.slice(0, 8); }); }
  };

  F.toplanti = { hazirla: hazirla, bosYer: bosYer, soyletir: soyletir, artikMi: artikMi, SAYFA_Y: SAYFA_Y, SOK_DONEM: SOK_DONEM, SOK_BASLIK: SOK_BASLIK, SOK_SECIM: SOK_SECIM, sokDeg: sokDeg, sokTur: sokTur, normSok: normSok, bransAnahtar: bransAnahtar, benzer: benzer,
    VARSAYILAN_SOK_DILEKCE: VARSAYILAN_SOK_DILEKCE, VARSAYILAN_SOK_GIRIS: VARSAYILAN_SOK_GIRIS,
    TURLER: TURLER, SAYFA: SAYFA, HUCRE: HUCRE, normMetin: normMetin, ayristir: ayristir, denetle: denetle, degerler: degerler, bloklar: bloklar, wordYaz: wordYaz,
    ekUydur: ekUydur, doldurMetin: doldurMetin, karmaAd: karmaAd, tarihYaz: tarihYaz, VARSAYILAN_DILEKCE: VARSAYILAN_DILEKCE, metin: metin,
    P: P, H: H, butun: butun };
})(typeof window !== 'undefined' ? window : globalThis);
