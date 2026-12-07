/* Evrak aileleri: saf mantık (tarayıcı ve node). Word'e dokunmaz; docx-doldur.js / isaretle.js / konusma.js ile birlikte çalışır.
   - Aile tanımları ve görünürlük (ŞÖK, kulüp, rehberlik, BEP, DYK herkese; zümre, yıllık, aylık plan yalnız o branşa)
   - Taslaktaki {{ANAHTAR}} işaretlerinden form alanları ve bağlam (Word'deki cümle)
   - Form değerlerinden tüm yazım biçimleri (_BUYUK, _KARMA, _YAZIYLA)
   - Yöneticinin Word'de ((...)) ile işaretlediği yerleri {{ANAHTAR}}'a çevirme (eski tools-elle.js)
   - Nöbet listesi: günler (çerçeve + resmi tatil) ve sıralı dağıtım */
(function (root) {
  var nodeda = typeof require !== 'undefined' && typeof module !== 'undefined';
  var D = nodeda ? require('./docx-doldur.js') : root.FEN.docx;

  var AILELER = [
    { id: 'rehberlik', ad: 'Rehberlik', aciklama: 'Çalışma planı, dönem/yıl sonu ve aylık raporlar', herkes: true },
    { id: 'sok', ad: 'ŞÖK', aciklama: 'Şube öğretmenler kurulu tutanakları', herkes: true, konusma: true },
    { id: 'zumre', ad: 'Zümre', aciklama: 'Zümre toplantı tutanakları', brans: true, konusma: true },
    { id: 'kulup', ad: 'Kulüp', aciklama: 'Yönetmelik, plan, aylık ve dönem raporları', herkes: true },
    { id: 'bep', ad: 'BEP', aciklama: 'BEP planı ve değerlendirme raporları', herkes: true },
    { id: 'dyk', ad: 'DYK', aciklama: 'Destekleme ve yetiştirme kursu raporları', herkes: true },
    { id: 'yillik', ad: 'Yıllık plan', aciklama: 'Branşa göre', brans: true },
    { id: 'aylik', ad: 'Aylık plan / rapor', aciklama: 'Branşa göre', brans: true },
    { id: 'diger', ad: 'Diğer', aciklama: 'Öteki evraklar', herkes: true }
  ];
  function aile(id) { return AILELER.filter(function (a) { return a.id === id; })[0] || null; }
  // Dosya adından aile tahmini (yönetici toplu yüklerken varsayılan seçim)
  function aileTahmin(ad) {
    var u = String(ad || '').toLocaleUpperCase('tr').replace(/_/g, ' ');
    if (/BEP/.test(u)) return 'bep';
    if (/DYK|DESTEKLEME/.test(u)) return 'dyk';
    if (/Z\s?MRE|ZÜMRE/.test(u)) return 'zumre';
    if (/\bÖK\b|\s{2,}K\b|ŞÖK|SÖK|ŞUBE ÖĞRETMEN/.test(u) || /   K\.DOCX$/.test(String(ad || '').toUpperCase())) return 'sok';
    if (/KUL\s?P|KULÜP|B L M FEN|TOPLUM H ZMET/.test(u)) return 'kulup';
    if (/YILLIK PLAN/.test(u)) return 'yillik';
    if (/AYLIK PLAN/.test(u)) return 'aylik';
    if (/REHBERL/.test(u)) return 'rehberlik';
    return 'diger';
  }
  // Görünürlük: yönetici hepsini görür; branş aileleri yalnız aynı branşa
  function gorunur(s, ben, dersBul) {
    if (!s) return false; if (ben && ben.admin) return true;
    var a = aile(s.aile) || aile('diger');
    if (!a.brans) return true;
    var bul = dersBul || function (x) { return String(x || '').toLocaleLowerCase('tr').trim(); }, kok = function (x) { x = bul(x); return x === 'inkilap' ? 'sosyal' : x; }; // 8. sınıf İnkılap = Sosyal branşı
    return !!s.brans && !!ben && kok(s.brans) === kok(ben.ders);
  }
  function sinifUyar(s, sinif) { return !s.sinif || !sinif || String(s.sinif) === String(sinif).charAt(0); }

  /* ---------- işaretler ---------- */
  var ISIM = /^(OGRETMEN|MUDUR|REHBER|MUDUR_YRD|YAZMAN|ZUMRE_BASKANI|ZUMRE_UYE_\d+|KONUSMACI_[A-Z_]+)$/;
  function taban(k) {
    if (/_YAZIYLA$/.test(k)) return { taban: k.replace(/_YAZIYLA$/, ''), bicim: 'yaziyla' };
    if (/^TOPLANTI_YERI_DA$/.test(k)) return { taban: 'TOPLANTI_YERI', bicim: 'da' }; // "Öğretmenler Odasında"
    var m = /^(.*?)_(BUYUK|KARMA)$/.exec(k); if (m && m[1] !== 'ZUMRE_UYE') return { taban: m[1], bicim: m[2] === 'BUYUK' ? 'buyuk' : 'karma' };
    return { taban: k, bicim: '' };
  }
  // Belge parçalarının (document, header, footer) XML'lerinden işaret listesi ve bağlam
  function isaretler(xmller) {
    var out = [], gor = {};
    (Array.isArray(xmller) ? xmller : [xmller]).forEach(function (xml) {
      D.paragraflar(xml).forEach(function (p) {
        var t = D.metin(p.xml), re = /\{\{([A-Z0-9_]+)\}\}/g, m;
        while ((m = re.exec(t))) {
          if (/^SATIR_/.test(m[1])) continue; // tablo satırı işaretleri (tablo.js doldurur), form alanı değil
          if (gor[m[1]]) { gor[m[1]].adet++; continue; }
          var bas = Math.max(0, m.index - 70), son = Math.min(t.length, re.lastIndex + 50);
          var baglam = (bas ? '…' : '') + t.slice(bas, son).replace(/\s+/g, ' ').trim() + (son < t.length ? '…' : '');
          gor[m[1]] = { anahtar: m[1], baglam: baglam, adet: 1 }; out.push(gor[m[1]]);
        }
      });
    });
    return out;
  }
  // Form alanı tanımı (taban anahtara göre)
  var AY_ADLARI = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos'];
  function alan(t) {
    var S = { OKUL: ['Okul', 'sistem'], YIL: ['Eğitim-öğretim yılı', 'sistem'], MUDUR: ['Okul müdürü', 'sistem'], OGRETMEN: ['Öğretmen', 'sistem'], DERS_ADI: ['Ders', 'sistem'],
      SINIF: ['Sınıf / şube', 'sinif'], SINIF_NO: ['Sınıf / şube', 'sinif'], SINIF_KISA: ['Sınıf / şube', 'sinif'],
      REHBER: ['Okul rehber öğretmeni', 'kalici'], MUDUR_YRD: ['Müdür yardımcısı', 'sistem'], KULUP_ADI: ['Kulüp adı', 'kalici'],
      TOPLANTI_TARIHI: ['Toplantı tarihi', 'tarih'], DILEKCE_TARIHI: ['Dilekçe tarihi', 'tarih'], TOPLANTI_YERI: ['Toplantı yeri', 'kalici'],
      ZUMRE_BASKANI: ['Zümre başkanı', 'katilimci'], YAZMAN: ['Yazman', 'katilimci'],
      SAAT: ['Başlangıç saati', 'saat'], SAAT_BITIS: ['Bitiş saati', 'saat'], AY: ['Ay', 'ay'],
      OGRENCI_SAYISI: ['Öğrenci sayısı', 'sayi'], BASARI_YUZDE: ['Başarı yüzdesi', 'sayi'], RAPOR_NO: ['Rapor no (aydan otomatik)', 'sayi'],
      SAGLIK_OGRENCILER: ['Sağlık sorunu olan öğrenciler', 'metin'], OGRENCI_AD: ['Öğrenci adı soyadı', 'ogrenci'], OGRENCI_NO: ['Öğrenci no', 'ogrenci'] };
    if (S[t]) return { ad: S[t][0], tur: S[t][1] };
    var m;
    if ((m = /^TARIH_(\d+)$/.exec(t))) return { ad: 'Tarih ' + m[1], tur: 'tarih' };
    if ((m = /^ZUMRE_UYE_(\d+)$/.exec(t))) return { ad: 'Zümre üyesi ' + m[1], tur: 'katilimci' };
    if ((m = /^SINAV_(\d)_(\d)$/.exec(t))) return { ad: m[1] + '. dönem ' + m[2] + '. yazılı tarihleri', tur: 'metin' };
    if ((m = /^(YAZILI|PERFORMANS)_(\d+)$/.exec(t))) return { ad: m[2] + '. ' + (m[1] === 'YAZILI' ? 'yazılı' : 'performans') + ' notu', tur: 'not' };
    if (/^KONUSMACI_/.test(t)) return { ad: 'Konuşmacı', tur: 'konusma' };
    if (t === 'DERS_OGRETMENI') return { ad: 'Ders', tur: 'sistem' };
    return { ad: t.replace(/_/g, ' ').toLocaleLowerCase('tr'), tur: 'metin' };
  }
  // İşaret listesinden form alanları (tekrarsız, taban anahtar)
  function alanlar(isaretListesi) {
    var out = [], gor = {};
    isaretListesi.forEach(function (x) {
      var tb = taban(x.anahtar).taban; if (tb === 'DERS_OGRETMENI') tb = 'DERS_ADI';
      if (/^SINIF_(NO|KISA)$/.test(tb)) tb = 'SINIF';
      if (tb === 'KONUSMACI_SINIF_REHBER') tb = 'OGRETMEN';
      if (gor[tb]) { if (gor[tb].baglamlar.indexOf(x.baglam) < 0 && gor[tb].baglamlar.length < 2) gor[tb].baglamlar.push(x.baglam); return; }
      var a = alan(tb); gor[tb] = { anahtar: tb, ad: a.ad, tur: a.tur, baglamlar: [x.baglam] }; out.push(gor[tb]);
    });
    var sira = { sistem: 0, sinif: 1, kalici: 2, katilimci: 3, ogrenci: 4, not: 5, ay: 6, tarih: 7, saat: 8, sayi: 9, metin: 10, konusma: 11 };
    var sk = function (k) { return { TOPLANTI_TARIHI: '0', DILEKCE_TARIHI: '1' }[k] || k; };
    return out.sort(function (a, b) { return (sira[a.tur] - sira[b.tur]) || (sk(a.anahtar) < sk(b.anahtar) ? -1 : 1); });
  }

  /* ---------- değerler ---------- */
  function buyuk(s) { return String(s).toLocaleUpperCase('tr'); }
  function bas(w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); }
  function title(s) { return String(s).replace(/\s+/g, ' ').trim().split(' ').map(bas).join(' '); }
  /* Kulüp adı cümle içinde yazılır ("… GEZİ Kulübünün" değil "Gezi Kulübünün"): sonundaki "Kulübü" atılır; tümü BÜYÜK girilmişse
     her kelime (tireli parçalar da) baş harfi büyük, bağlaçlar küçük olur. Karışık yazılmış ad olduğu gibi kalır. */
  function kulupAdi(s) {
    var t = String(s || '').replace(/\s+/g, ' ').trim().replace(/\s+kul[üu]b[üu]\s*$/i, '');
    if (!/[A-ZÇĞİÖŞÜa-zçğıöşü]/.test(t) || t !== buyuk(t)) return t;
    return t.split(' ').map(function (w, i) { var k = w.toLocaleLowerCase('tr'); return i && /^(ve|ile|ya|veya|de|da)$/.test(k) ? k : w.split('-').map(function (p) { return p ? bas(p) : p; }).join('-'); }).join(' ');
  }
  function karma(s) { var tk = String(s).replace(/\s+/g, ' ').trim().split(' '); return tk.length > 1 ? tk.slice(0, -1).map(bas).join(' ') + ' ' + buyuk(tk[tk.length - 1]) : bas(tk[0]); }
  var BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  function sayiYazi(n) {
    var x = parseInt(n, 10); if (isNaN(x) || x < 0 || x > 999) return '';
    if (x === 0) return 'Sıfır';
    var y = Math.floor(x / 100), o = Math.floor(x % 100 / 10), b = x % 10;
    var s = [y ? (y > 1 ? BIR[y] + ' ' : '') + 'yüz' : '', ON[o], BIR[b]].filter(Boolean).join(' ');
    return bas(s);
  }
  function tarihTR(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] : String(v || ''); }
  function saatTR(v) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? (m[1].length < 2 ? '0' : '') + m[1] + '.' + m[2] : String(v || ''); }
  // form: taban anahtar -> ham değer. Dönen: taslaktaki her işaret için yazılacak değer
  function degerler(form, isaretListesi) {
    var f = Object.assign({}, form), out = {};
    function ham(tb) {
      if (tb === 'DERS_OGRETMENI') return f.DERS_ADI ? f.DERS_ADI + ' Öğretmeni' : '';
      if (tb === 'KONUSMACI_SINIF_REHBER') return f.OGRETMEN;
      if (/^TARIH_\d+$/.test(tb) || tb === 'TOPLANTI_TARIHI' || tb === 'DILEKCE_TARIHI') return tarihTR(f[tb]);
      if (tb === 'RAPOR_NO') return f.RAPOR_NO || raporNo(f.AY);
      if (tb === 'KULUP_ADI') return kulupAdi(f.KULUP_ADI); // taslaklarda ardından "Kulübü" yazılı: "Bilim Kulübü" girilse de iki kez yazılmaz
      if (tb === 'SAAT' || tb === 'SAAT_BITIS') return saatTR(f[tb]);
      if (tb === 'SINIF' || tb === 'SINIF_NO' || tb === 'SINIF_KISA') {
        var s = String(f.SINIF || '').replace(/\s+/g, ''), m = /^(\d+)\/?([A-ZÇĞİÖŞÜa-zçğıöşü]+)?$/.exec(s);
        if (tb === 'SINIF') return s; if (!m) return '';
        return tb === 'SINIF_NO' ? m[1] : m[1] + buyuk(m[2] || '');
      }
      return f[tb];
    }
    isaretListesi.forEach(function (x) {
      var k = x.anahtar || x, t = taban(k), v = ham(t.taban);
      if (v === undefined || v === null || String(v).trim() === '') return;
      v = String(v).replace(/\s+/g, ' ').trim();
      if (t.bicim === 'yaziyla') v = sayiYazi(v);
      else if (t.bicim === 'da') v = bulunma(v);
      else if (t.bicim === 'buyuk') v = buyuk(v);
      else if (t.bicim === 'karma') v = ISIM.test(t.taban) ? karma(v) : v;
      else if (ISIM.test(t.taban)) v = title(v);
      if (v !== '') out[k] = v;
    });
    return out;
  }
  // Boş kalan işaretler (konuşmacılar dağıtımla dolar)
  function eksikler(isaretListesi, degerMap) {
    return isaretListesi.map(function (x) { return x.anahtar; }).filter(function (k) { return !/^KONUSMACI_(?!SINIF_REHBER)/.test(k) && (degerMap[k] == null || degerMap[k] === ''); });
  }
  // Branş adının düzgün yazımı ("İNGİLİZCE" -> "İngilizce", "fen" -> "Fen Bilimleri"); tanınmazsa null
  var BRANS_ADLARI = [[/^din\b|din\s+kült|dkab/, 'Din Kültürü ve Ahlak Bilgisi'], [/^fen\b|fen\s+(bilimleri|ve\s+teknoloji)/, 'Fen Bilimleri'], [/sosyal/, 'Sosyal Bilgiler'], [/inkılap|inkilap/, 'T.C. İnkılap Tarihi ve Atatürkçülük'],
    [/görsel|resim/, 'Görsel Sanatlar'], [/beden/, 'Beden Eğitimi ve Spor'], [/^türkçe|türkçe\b/, 'Türkçe'], [/matematik/, 'Matematik'], [/müzik/, 'Müzik'], [/ingilizce|yabancı\s+dil/, 'İngilizce'],
    [/almanca/, 'Almanca'], [/arapça/, 'Arapça'], [/teknoloji\s+ve\s+tasarım|tek\.?\s*tas/, 'Teknoloji ve Tasarım'], [/bilişim/, 'Bilişim Teknolojileri ve Yazılım'], [/kuran|kur'an|kur’an/, 'Kur\'an-ı Kerim'],
    [/peygamber/, 'Peygamberimizin Hayatı'], [/rehber/, 'Rehber Öğretmen'], [/özel\s+eğitim/, 'Özel Eğitim'], [/sınıf\s+öğretmen/, 'Sınıf Öğretmeni'], [/müdür\s+yard|müdür\s+yrd/, 'Müdür Yardımcısı'], [/^müdür$|okul\s+müdürü/, 'Okul Müdürü']];
  function bransAdi(s) {
    var k = String(s || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr'); if (!k) return null;
    for (var i = 0; i < BRANS_ADLARI.length; i++) if (BRANS_ADLARI[i][0].test(k)) return BRANS_ADLARI[i][1];
    return null;
  }
  // Katılımcının branşı: bilinen branş düzgün yazılır ("öğretmeni" eki atılır; tablo ve metin onu kendisi ekler), bilinmeyen BÜYÜK HARF yazı başlık biçimine çevrilir
  function bransDuz(s) {
    var b = String(s || '').replace(/\s+/g, ' ').trim(); if (!b) return '';
    var sade = b.replace(/\s+öğretmen(i|leri)?\s*$/i, '').replace(/\s+ÖĞRETMEN(İ|LERİ)?\s*$/, '').trim(), a = bransAdi(sade || b);
    if (a) return a;
    return b === buyuk(b) ? title(b) : b;
  }
  // "Ad Soyad - Branş" satırları. Tire boşluksuz da olabilir ("Pınar BURGİ-İNGİLİZCE"): sağ yan bilinen bir branşsa ayrılır
  // (bilinmeyen sağ yan ayrılmaz: "Ayşe YILMAZ-KAYA" çift soyadlı bir kişidir).
  function katilimciSatir(l) {
    l = String(l || '').replace(/[  ]+/g, ' ').trim(); if (!l) return null;
    var p = l.split(/\s+[-–—]\s+|\s*\t\s*|\s*;\s*|\s*,\s*|\s*\|\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (p.length < 2) { var m = /^(.+)[-–—](.+)$/.exec(l); if (m && bransAdi(m[2].replace(/\s+öğretmen\w*$/i, ''))) p = [m[1].trim(), m[2].trim()]; }
    if (!p.length) return null;
    return { ad: p[0].replace(/[-–—]+$/, '').trim(), brans: bransDuz(p.slice(1).join(' ')) };
  }
  function katilimcilar(metin) {
    return String(metin || '').split(/\r?\n/).map(katilimciSatir).filter(function (k) { return k && k.ad; });
  }

  // Bulunma eki: "Öğretmenler Odası" -> "Öğretmenler Odasında", "Kütüphane" -> "Kütüphanede", "Fen Laboratuvar" -> "Fen Laboratuvarda"
  function bulunma(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim(); if (!s) return s;
    var low = s.toLocaleLowerCase('tr'), son = low.slice(-1), sv = low.match(/[aeıioöuü]/g), v = sv ? sv[sv.length - 1] : 'a';
    var a = 'eiöü'.indexOf(v) >= 0 ? 'e' : 'a', ek;
    if ('aeıioöuü'.indexOf(son) >= 0) ek = ('ıiuü'.indexOf(son) >= 0 ? 'n' : '') + 'd' + a; // iyelik (Odası) -> nda
    else ek = ('çfhkpsşt'.indexOf(son) >= 0 ? 't' : 'd') + a;
    return s + (s === buyuk(s) && /[A-ZÇĞİÖŞÜ]/.test(s) ? buyuk(ek) : ek);
  }
  // Aylık rapor numarası: eğitim yılı Eylül'de başlar. Eylül=1 ... Haziran=10 (Temmuz/Ağustos: yok)
  function raporNo(ay) { var n = ayNo(ay); if (!n) return ''; var s = aySira(n); return s <= 9 ? String(s + 1) : ''; }

  /* ---------- toplantı evrakı uyarlaması (zümre, ŞÖK, kulüp) ----------
     Taslaklardaki TARIH_N işaretlerinin anlamı dosyadan dosyaya değişir (aynı TARIH_2 hem dilekçede hem tutanakta).
     Doldurmadan önce her geçiş yerine göre adlandırılır: toplantı tarihi (toplantı/karar tarihi, "... tarihinde saat")
     ya da dilekçe tarihi (dilekçe altı, "UYGUNDUR" altı). Zümrede "Sınıf" yerine toplantı yeri yazılır. */
  var TOPLANTI_ON = /toplant[ıiIİ]|KARAR\s*TAR[İI]H|karar\s*tarih/i, TOPLANTI_SON = /^\s*[’']?\s*(tarihinde|günü)(?![a-zçğıöşü])/i;
  var TOPLANTI_BASLIK = /^\s*TOPLANTI\s+TAR[İI]H[İI]\s*:?\s*$/i, DILEKCE_YAKIN = /UYGUNDUR|arz\s+eder|sunar|temenni|KATILIM\s+SA[ĞG]LAYACAK/i;
  function tarihRolu(t, m, onceki) {
    var on = t.slice(0, m.index), son = t.slice(m.index + m[0].length), yalniz = !(on + son).replace(/[\s:.]/g, '');
    if (TOPLANTI_SON.test(son)) return 'TOPLANTI_TARIHI';
    if (!yalniz) return TOPLANTI_ON.test(on) ? 'TOPLANTI_TARIHI' : null;
    if (onceki[0] && TOPLANTI_BASLIK.test(onceki[0])) return 'TOPLANTI_TARIHI';
    if (onceki.some(function (x) { return DILEKCE_YAKIN.test(x); })) return 'DILEKCE_TARIHI';
    return null;
  }
  function uyarla(xml, aile) {
    if (!/^(zumre|sok|kulup)$/.test(aile || '')) return xml;
    var ps = D.paragraflar(xml), metinler = ps.map(function (p) { return D.metin(p.xml); }), cikti = '', son = 0, dolu = [];
    var plan = ps.map(function (p, pi) {
      var t = metinler[pi], ms = [], re = /\{\{(TARIH_\d+)\}\}/g, m, onceki = dolu.slice(-3).reverse();
      while ((m = re.exec(t))) { var rol = tarihRolu(t, m, onceki); if (rol) ms.push([m.index, re.lastIndex, '{{' + rol + '}}']); }
      if (aile === 'zumre' || aile === 'kulup') {
        // kulüpte yalnız "{{SINIF}} sınıfında" (toplantı yeri); üye tablosundaki sınıf işaretine dokunulmaz
        var r2 = aile === 'kulup' ? /\{\{SINIF\}\}( s[ıi]n[ıi]f[ıi]nda)/g : /\{\{SINIF\}\}( s[ıi]n[ıi]f[ıi]nda| S[ıI]n[ıi]f[ıi]| SINIFI)?/g;
        while ((m = r2.exec(t))) ms.push([m.index, r2.lastIndex, /nda$/.test(m[1] || '') ? '{{TOPLANTI_YERI_DA}}' : '{{TOPLANTI_YERI}}']);
      }
      if (aile === 'kulup') {
        /* İnceleme turu (Gezi yönetmelik): taslaktaki sabit "Sosyal Kulübün …" kulübün adıyla, "{{KULUP_ADI_BUYUK}} SOSYAL KULÜBÜNÜN" → "… KULÜBÜNÜN",
           boş bırakılmış "________ öğrenciden" üye sayısıyla dolar */
        var r3 = /Sosyal Kulübün\b|\}\}( SOSYAL)(?= KULÜBÜ)|_{3,}(?=\s*öğrenciden)/g;
        while ((m = r3.exec(t))) {
          if (m[1]) ms.push([m.index + 2, r3.lastIndex, '']);
          else ms.push([m.index, r3.lastIndex, m[0].charAt(0) === '_' ? '{{OGRENCI_SAYISI}}' : '{{KULUP_ADI}} Kulübünün']);
        }
      }
      if (t.trim()) dolu.push(t.trim());
      return ms;
    });
    /* İnceleme turu (kulüp dönem/yıl sonu): imza çaprazdı — "Danışman Öğretmen   {{MUDUR}}" / "{{OGRETMEN}}   Okul Müdürü".
       Soldaki unvan ile ad yer değiştirir: üstte adlar, altta unvanlar (sağ sütun gibi). */
    if (aile === 'kulup') for (var pi = 0; pi + 1 < ps.length; pi++) {
      var a1 = /^(\s*)(Danışman Öğretmen(?:i)?)(\s+\{\{MUDUR(?:_[A-Z]+)?\}\})/.exec(metinler[pi]);
      if (!a1) continue;
      var qi = pi + 1; while (qi < ps.length && !metinler[qi].trim()) qi++;
      var a2 = qi < ps.length && /^(\s*)(\{\{OGRETMEN(?:_[A-Z]+)?\}\})(\s+Okul Müdürü)/.exec(metinler[qi]);
      if (!a2) continue;
      plan[pi].push([a1[1].length, a1[1].length + a1[2].length, a2[2]]);
      plan[qi].push([a2[1].length, a2[1].length + a2[2].length, a1[2]]);
    }
    ps.forEach(function (p, pi) {
      var yeni = p.xml; plan[pi].sort(function (a, b) { return b[0] - a[0]; }).forEach(function (x) { yeni = D.degistir(yeni, x[0], x[1], x[2]); });
      cikti += xml.slice(son, p.start) + yeni; son = p.end;
    });
    return cikti + xml.slice(son);
  }

  /* ---------- sihirbaz: şablonun türü ve sınıfı (yöneticinin verdiği tür, yoksa addan) ---------- */
  function adNorm(s) { return String((s && (s.ad + ' ' + (s.dosyaAdi || ''))) || s || '').toLocaleLowerCase('tr').replace(/[-_]+/g, ' ').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/ğ/g, 'g'); }
  // Rehberlik: senebasi | donem | yilsonu | aylik ; ŞÖK ve zümre: 1b | 2b | ys
  function evrakTur(s, aile) {
    if (s && s.tur) return s.tur;
    var a = adNorm(s);
    if (aile === 'rehberlik') {
      if (/ayli?k/.test(a)) return 'aylik';
      if (/yil\s*sonu|sene\s*sonu/.test(a)) return 'yilsonu';
      if (/donem/.test(a)) return 'donem';
      if (/sene\s*basi|calisma|plan/.test(a)) return 'senebasi';
      return '';
    }
    // Kulüp: yonetmelik | yillik | donem | yilsonu | aylik
    if (aile === 'kulup') {
      if (/yonetmelik|tuzuk|sene\s*basi/.test(a)) return 'yonetmelik';
      if (/ayli?k/.test(a)) return 'aylik';
      if (/yil\s*sonu|sene\s*sonu/.test(a)) return 'yilsonu';
      if (/donem/.test(a)) return 'donem';
      if (/yilli?k|plan|takvim/.test(a)) return 'yillik';
      return '';
    }
    // DYK (FAZ 5 kartları): yillik | 1 | 2 | aylik
    if (aile === 'dyk') {
      if (/ayli?k/.test(a)) return 'aylik';
      if (/(^|\D)2\s*\.?\s*donem|ii\.\s*donem/.test(a)) return '2';
      if (/(^|\D)1\s*\.?\s*donem|i\.\s*donem/.test(a)) return '1';
      if (/yilli?k|plan|yil\s*sonu|sene\s*sonu/.test(a)) return 'yillik';
      return '';
    }
    // BEP: plan | 1 | 2 (dönem sonu raporları)
    if (aile === 'bep') {
      if (/plan/.test(a) && !/rapor|degerlendirme/.test(a)) return 'plan';
      if (/(^|\D)2\s*\.?\s*donem|ii\.\s*donem|yil\s*sonu/.test(a)) return '2';
      if (/(^|\D)1\s*\.?\s*donem|i\.\s*donem/.test(a)) return '1';
      return '';
    }
    if (/yil\s*sonu|sene\s*sonu/.test(a)) return 'ys';
    if (/(^|\D)2\s*\.?\s*donem|ii\.\s*donem/.test(a)) return '2b';
    if (/(^|\D)1\s*\.?\s*donem|sene\s*basi|i\.\s*donem/.test(a)) return '1b';
    return '';
  }
  // Şablonun sınıf seviyesi: yöneticinin seçtiği, yoksa adın başındaki/ "8. sınıf" / "-8"
  function evrakSinif(s) {
    if (s && s.sinif) return String(s.sinif);
    var a = adNorm(s), m = /^\s*([5-8])\s*\.?\s*sinif|(?:^|\D)([5-8])\s*\.\s*sinif|\s([5-8])\s*(?:$|\.docx)/.exec(a);
    return m ? (m[1] || m[2] || m[3]) : '';
  }
  // Seçime uyan şablonlar: aynı tür; sınıfı tutan varsa yalnız onlar, yoksa sınıfsızlar
  function sihirbazSec(liste, aile, tur, seviye) {
    var L = liste.filter(function (s) { return s.aile === aile && (!tur || evrakTur(s, aile) === tur); });
    if (!seviye) return L;
    var tam = L.filter(function (s) { return evrakSinif(s) === String(seviye); });
    return tam.length ? tam : L.filter(function (s) { return !evrakSinif(s); });
  }
  // DYK/yıllık raporun hafta kapsamı addan: '1' | '2' | 'yil' | '' (aylık ya da bilinmiyor)
  function kapsamTahmin(s) {
    var a = adNorm(s);
    if (/ayli?k/.test(a)) return '';
    if (/(^|\D)2\s*\.?\s*donem/.test(a)) return '2';
    if (/(^|\D)1\s*\.?\s*donem/.test(a)) return '1';
    if (/yilli?k|yil\s*sonu|sene\s*sonu/.test(a)) return 'yil';
    return '';
  }

  /* ---------- ((...)) elle işaretleri -> {{ANAHTAR}} (eski tools-elle.js) ---------- */
  var BRANS = [[/m[üu]d[üu]r\s+yard[ıi]mc[ıi]s[ıi]/i, 'MUDUR_YRD'], [/yazman/i, 'YAZMAN'], [/(?:[sş]ube|s[ıi]n[ıi]f|okul)\s+rehber\w*/i, 'SINIF_REHBER'], [/rehber\w*/i, 'SINIF_REHBER'], [/t[üu]rk[çc]e/i, 'TURKCE'], [/matematik/i, 'MATEMATIK'], [/sosyal\s+bilgiler/i, 'SOSYAL'], [/g[öo]rsel\s+sanatlar/i, 'GORSEL'], [/m[üu]zik/i, 'MUZIK'], [/beden\s+e[ğg]itimi/i, 'BEDEN'], [/[İi]ngilizce/i, 'INGILIZCE'], [/din\s+k[üu]lt[üu]r[üu]/i, 'DIN'], [/fen\s+(?:bilimleri|ve\s+teknoloji)/i, 'FEN'], [/teknoloji\s+ve\s+tasar[ıi]m/i, 'TEKNOLOJI'], [/bili[sş]im/i, 'BILISIM']];
  function bransBul(on) { var s = on.replace(/[\s.]+$/, ' ').slice(-70), best = null; BRANS.forEach(function (b) { var g = new RegExp(b[0].source + '[^.!?]{0,40}$', 'i'), m = g.exec(s); if (m && (!best || m.index > best.i)) best = { k: b[1], i: m.index }; }); return best && best.k; }
  var AYRE = /^(OCAK|ŞUBAT|MART|NİSAN|MAYIS|HAZİRAN|TEMMUZ|AĞUSTOS|EYLÜL|EKİM|KASIM|ARALIK)$/i;
  function coz(inner, on, sonra, ctx) {
    var t = inner.trim(), nokta = /^[\s.…:_·]*$/.test(t), tl = t.toLocaleLowerCase('tr');
    if (/^[….\s]*-[….\s]*$/.test(t)) return 'YIL';
    if (/Yılı\s*:\s*$/i.test(on) && tl === 'tarih') return 'YIL';
    if (nokta && /^\s*eğitim/.test(sonra.toLocaleLowerCase('tr'))) return 'YIL'; // "EĞİTİM" büyük harfle de
    if (/saat\s*$/i.test(on) && nokta) return 'SAAT';
    if (/^toplant[ıi]\s+tarihi?$/.test(tl) || /^karar\s+tarihi?$/.test(tl)) return 'TOPLANTI_TARIHI';
    if (/^dilek[çc]e\s+tarihi?$/.test(tl)) return 'DILEKCE_TARIHI';
    if (/^toplant[ıi]\s+yeri$/.test(tl)) return 'TOPLANTI_YERI';
    if (tl === 'tarih') return ctx.tarih('tarih');
    if (/\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}|[….]{2,}\s*\/\s*0?\d\s*\/\s*\d{4}|\/\s*0?\d\s*\/\s*20\d\d/.test(t)) return ctx.tarih(t.replace(/\s+/g, ''));
    if (/^\d+$/.test(t) && (/Rapor\s*No\s*:\s*$/i.test(on) || !on.trim())) return 'RAPOR_NO';
    if (AYRE.test(t)) return t === buyuk(t) ? 'AY_BUYUK' : 'AY';
    if (/^FEN B[İI]L[İI]MLER[İI](\s+VE\s+TEKNOLOJ[İI]LER[İI])?$/i.test(t)) return t === buyuk(t) ? 'DERS_ADI_BUYUK' : 'DERS_ADI';
    if (/^(Fen Bilimleri)\s+Öğretmeni$/i.test(t)) return 'DERS_OGRETMENI';
    if (/^B[İI]L[İI]M[- ,]+FEN VE TEKNOLOJ[İI]$/i.test(t)) return 'KULUP_ADI_BUYUK';
    if (/Öğrencilerimizden\s*$/i.test(on)) return 'SAGLIK_OGRENCILER';
    if (/^öğretmen$/i.test(t)) return 'OGRETMEN_KARMA';
    if (/^[A-Z0-9_]+$/.test(t) && /[A-Z]/.test(t) && t.length > 2 && t.indexOf('_') > 0) return t; // ((ANAHTAR)) doğrudan
    var b = bransBul(on);
    if (b) { var st = nokta || /^[a-zçğıöşü]/.test(t) ? '_KARMA' : (t === buyuk(t) ? '_BUYUK' : '_KARMA'); return b === 'MUDUR_YRD' || b === 'YAZMAN' ? b + st : 'KONUSMACI_' + b + '_KARMA'; } // dağıtıcı (konusma.js) yalnız _KARMA'yı tanır
    return null;
  }
  // Dönen: {xml, sayac, cozulmeyen:[metin], bicimAyni}
  function elleIsaretle(xml) {
    var ps = D.paragraflar(xml), metinler = ps.map(function (p) { return D.metin(p.xml); }), maxT = 0;
    (metinler.join(' ').match(/\{\{TARIH_(\d+)\}\}/g) || []).forEach(function (s) { maxT = Math.max(maxT, +s.match(/\d+/)[0]); });
    var tmap = {}, ctx = { tarih: function (k) { return tmap[k] || (tmap[k] = 'TARIH_' + (++maxT)); } }, isimler = {}, sayac = {}, sorun = [];
    var plan = ps.map(function (p, pi) {
      var t = metinler[pi], re = /\(\(([^)]*)\)\)/g, m, ms = [];
      while ((m = re.exec(t))) {
        var key = coz(m[1], t.slice(0, m.index), t.slice(m.index + m[0].length), ctx);
        if (!key) { sorun.push(m[0] + ' ← ' + t.trim().slice(0, 70)); continue; }
        ms.push([m.index, m.index + m[0].length, key]);
        var ic = m[1].trim(); if (ic.length > 3 && /[a-zçğıöşü]/i.test(ic) && !/^tarih$/i.test(ic) && /\s/.test(ic) && /^KONUSMACI_|^(MUDUR_YRD|YAZMAN)/.test(key)) isimler[ic] = key;
      }
      return ms;
    });
    // aynı ad belgenin başka yerinde de geçiyorsa onu da işaretle
    ps.forEach(function (p, pi) {
      var t = metinler[pi]; Object.keys(isimler).forEach(function (n) {
        var i = -1; while ((i = t.indexOf(n, i + 1)) >= 0) { if (plan[pi].some(function (x) { return x[0] <= i && x[1] > i; })) continue; if (t.slice(i - 2, i) === '((') continue; plan[pi].push([i, i + n.length, isimler[n]]); }
      });
    });
    var cikti = '', son = 0;
    ps.forEach(function (p, pi) {
      var yeni = p.xml; plan[pi].slice().sort(function (a, b) { return b[0] - a[0]; }).forEach(function (m) { yeni = D.degistir(yeni, m[0], m[1], '{{' + m[2] + '}}'); sayac[m[2]] = (sayac[m[2]] || 0) + 1; });
      cikti += xml.slice(son, p.start) + yeni; son = p.end;
    });
    cikti += xml.slice(son);
    var strip = function (x) { return x.replace(/<w:t(\s[^>]*)?>[^<]*<\/w:t>/g, '').replace(/ xml:space="preserve"/g, ''); };
    return { xml: cikti, sayac: sayac, cozulmeyen: sorun, bicimAyni: strip(xml) === strip(cikti) };
  }

  /* ---------- nöbet ---------- */
  var AYNO = { eylül: 9, ekim: 10, kasım: 11, aralık: 12, ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6, temmuz: 7, ağustos: 8 };
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // "29.10 Cumhuriyet Bayramı" / "1 Ocak Yılbaşı" satırları -> [{tarih:'2026-10-29', ad}]
  function tatilOku(metin, yilBas) {
    var out = [], hatali = [];
    String(metin || '').split(/\n/).forEach(function (l) {
      l = l.trim(); if (!l) return; var g = 0, a = 0, y = 0, ad = '', m = /^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?\s*(.*)$/.exec(l);
      if (m) { g = +m[1]; a = +m[2]; y = m[3] ? +m[3] : 0; ad = m[4]; }
      else if ((m = /^(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s*(.*)$/.exec(l))) { g = +m[1]; a = AYNO[m[2].toLocaleLowerCase('tr')] || 0; ad = m[3]; }
      if (!g || g > 31 || !a || a > 12) { hatali.push(l); return; }
      out.push({ tarih: (y || (a >= 9 ? yilBas : yilBas + 1)) + '-' + String(a).padStart(2, '0') + '-' + String(g).padStart(2, '0'), ad: ad.trim() || 'Resmi tatil' });
    });
    return { liste: out, hatali: hatali };
  }
  // ay: 1-12, yilBas: 2026 (2026-2027 yılı). haftalar: cerceve.oku çıktısı (tatil satırları dahil), tarihAraligi: cerceve.tarihAraligi
  function nobetGunleri(yilBas, ay, haftalar, tatiller, tarihAraligi) {
    var yil = ay >= 9 ? yilBas : yilBas + 1, ADLAR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    var acik = {}, ilk = null, son = null, tm = {};
    (tatiller || []).forEach(function (t) { tm[t.tarih] = t.ad; });
    (haftalar || []).forEach(function (w) {
      if (w.tatil || !tarihAraligi) return; var r = tarihAraligi(w.tarih, yilBas); if (!r) return;
      for (var d = new Date(r.bas.getTime()); d <= r.bit; d.setDate(d.getDate() + 1)) acik[iso(d)] = 1;
      if (!ilk || r.bas < ilk) ilk = new Date(r.bas.getTime()); if (!son || r.bit > son) son = new Date(r.bit.getTime());
    });
    var cerceveVar = !!ilk, out = [], sonGun = new Date(yil, ay, 0).getDate();
    for (var g = 1; g <= sonGun; g++) {
      var d = new Date(yil, ay - 1, g, 12), wd = d.getDay(); if (wd === 0 || wd === 6) continue;
      var k = iso(d);
      if (cerceveVar && (d < new Date(ilk.getFullYear(), ilk.getMonth(), ilk.getDate()) || d > new Date(son.getFullYear(), son.getMonth(), son.getDate(), 23))) continue; // okul açık değil
      var tatil = tm[k] || (cerceveVar && !acik[k] ? 'Tatil' : '');
      out.push({ tarih: k, etiket: String(g).padStart(2, '0') + '.' + String(ay).padStart(2, '0') + '.' + yil, gun: ADLAR[wd], tatil: tatil });
    }
    return out;
  }
  // Öğrencileri iş günlerine sırayla dağıtır; sonraki ayın başlangıç sırasını döndürür
  function nobetDagit(gunler, ogrenciler, basSira) {
    var n = ogrenciler.length, i = n ? ((basSira || 0) % n + n) % n : 0;
    var liste = gunler.map(function (g) {
      if (g.tatil || !n) return Object.assign({}, g, { kim: g.tatil || '' });
      var o = ogrenciler[i]; i = (i + 1) % n; return Object.assign({}, g, { kim: (o.no ? o.no + ' ' : '') + o.ad });
    });
    return { gunler: liste, sonraki: i };
  }
  function ayNo(ad) { return AYNO[String(ad || '').toLocaleLowerCase('tr')] || 0; }
  function aySira(n) { return n >= 9 ? n - 9 : n + 3; }

  // FAZ 6: BEP raporunda performans notu sayısı derse göre. Haftada 1-2 saatlik ve seçmeli derslerde 2, diğerlerinde 3 (form üzerinden değiştirilebilir).
  var IKI_PERF = ['din', 'gorsel', 'muzik', 'beden', 'tekno', 'bilisim', 'kuran', 'peygamber', 'arapca'];
  function performansSayisi(dersId) { return IKI_PERF.indexOf(dersId) >= 0 ? 2 : 3; }
  var API = { performansSayisi: performansSayisi, AILELER: AILELER, AY_ADLARI: AY_ADLARI, aile: aile, aileTahmin: aileTahmin, gorunur: gorunur, sinifUyar: sinifUyar, taban: taban, isaretler: isaretler, alan: alan, alanlar: alanlar,
    degerler: degerler, eksikler: eksikler, katilimcilar: katilimcilar, bransAdi: bransAdi, bransDuz: bransDuz, sayiYazi: sayiYazi, tarihTR: tarihTR, saatTR: saatTR, karma: karma, title: title,
    elleIsaretle: elleIsaretle, tatilOku: tatilOku, nobetGunleri: nobetGunleri, nobetDagit: nobetDagit, ayNo: ayNo, aySira: aySira,
    bulunma: bulunma, raporNo: raporNo, uyarla: uyarla, evrakTur: evrakTur, evrakSinif: evrakSinif, sihirbazSec: sihirbazSec, kapsamTahmin: kapsamTahmin, kulupAdi: kulupAdi };
  if (nodeda && module.exports) module.exports = API; else root.FEN = Object.assign(root.FEN || {}, { evrak: API });
})(typeof window !== 'undefined' ? window : globalThis);
