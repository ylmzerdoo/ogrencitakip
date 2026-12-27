/* Belirli Gün ve Haftalar (FEN.belirliGun): Evrak > Belirli Gün ve Haftalar kartı.
   Liste: Öğretmen Dosyası'ndaki MEB çizelgesi (70 gün/hafta); adla aranır ya da ayla süzülür.
   Her gün için hazır içerik (belirli-icerik.js; yönetici değiştirirse depo 'belirli/<no>.json' herkes için): program akışı,
   konuşma, şiir, pano kartları, varsayılan sunucu sayısı (1|2). Öğretmen akıştaki her madde ve sunucular için şube + öğrenci seçer.
   Belge KODDAN kurulur (toplanti.js blokları → Word + aynı sayfalamayla PDF): 1) müdürlüğe dilekçe + program akışı + UYGUNDUR,
   2) kapak, 3) sunucu metni (iki sunucuda sırayla "1. Sunucu / 2. Sunucu"), 4) konuşma, 5) şiir ve yazılar (okuyan öğrenciyle),
   6) pano: başlık sayfası + her kart ayrı A4 yatay sayfa. Akış satırı nesne {tur, baslik, sinif, ogrenci} ya da eski yazı
   "Şiir (Bu Vatan Kimin?) - 6/A Ali Can". Kayıt: Öğretmen Dosyası (aile 'belirli'). */
(function (root) {
  var F = root.FEN = root.FEN || {};
  function T() { return F.toplanti; }
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
  function KU(s) { return String(s == null ? '' : s).toLocaleLowerCase('tr-TR'); }
  function bos(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  /* [ad, tarih açıklaması] — sıra çizelgedekiyle aynı */
  var LISTE = [
    ['Uluslararası Temiz Hava Günü', '7 Eylül'], ['Dünya İlk Yardım Günü', 'Eylül ayının ikinci cumartesi günü'], ['İlköğretim Haftası', 'Eylül ayının 3. haftası'],
    ['Öğrenciler Günü', 'İlköğretim Haftasının son günü'], ['Gaziler Günü', '19 Eylül'], ['15 Temmuz Demokrasi ve Millî Birlik Günü', 'Ders yılının başladığı ikinci hafta (Eylül)'],
    ['Dünya Okul Sütü Günü', '28 Eylül'], ['Disleksi Haftası', 'Ekim ayının ilk haftası'], ['Dünya Disleksi Günü', 'Ekim ayının ilk haftasının perşembe günü'],
    ['Mevlid-i Nebî Haftası', 'Diyanet İşleri Başkanlığınca belirlenecek tarih'], ['Hayvanları Koruma Günü', '4 Ekim'], ['Ahilik Kültürü Haftası', '8-12 Ekim'],
    ['Dünya Afet Azaltma Günü', '13 Ekim'], ['Birleşmiş Milletler Günü', '24 Ekim'], ['Cumhuriyet Bayramı', '29 Ekim'], ['Kızılay Haftası', '29 Ekim-4 Kasım'],
    ['Organ Bağışı ve Nakli Haftası', '3-9 Kasım'], ['Lösemili Çocuklar Haftası', '2-8 Kasım'], ['Atatürk Haftası', '10-16 Kasım'], ['Dünya Diyabet Günü', '14 Kasım'],
    ['Afet Eğitimi Hazırlık Günü', '12 Kasım'], ['Dünya Felsefe Günü', '20 Kasım'], ['Dünya Çocuk Hakları Günü', '20 Kasım'], ['Ağız ve Diş Sağlığı Haftası', '21-27 Kasım'],
    ['Öğretmenler Günü', '24 Kasım'], ['Dünya Engelliler Günü', '3 Aralık'], ['Dünya Madenciler Günü', '4 Aralık'], ['Türk Kadınına Seçme ve Seçilme Hakkının Verilişi', '5 Aralık'],
    ['Mevlana Haftası', '07-17 Aralık'], ['İnsan Hakları ve Demokrasi Haftası', '10 Aralık gününü içine alan hafta'], ['Tutum, Yatırım ve Türk Malları Haftası', '12-18 Aralık'],
    ['Mehmet Akif Ersoy’u Anma Haftası', '20-27 Aralık'], ['Enerji Tasarrufu Haftası', 'Ocak ayının 2. haftası'], ['Vergi Haftası', 'Şubat ayının son haftası'],
    ['Yeşilay Haftası', '1 Mart gününü içine alan hafta'], ['Girişimcilik Haftası', 'Mart ayının ilk haftası'], ['Dünya Kadınlar Günü', '8 Mart'], ['Bilim ve Teknoloji Haftası', '8-14 Mart'],
    ['İstiklâl Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü', '12 Mart'], ['Tüketiciyi Koruma Haftası', '15-21 Mart'], ['Şehitler Günü', '18 Mart'], ['Yaşlılar Haftası', '18-24 Mart'],
    ['Türk Dünyası ve Toplulukları Haftası', '21 Mart Nevruz gününü içine alan hafta'], ['Orman Haftası', '21-26 Mart'], ['Dünya Su Günü', '22 Mart'], ['Dünya Tiyatrolar Günü', '27 Mart'],
    ['Kütüphaneler Haftası', 'Mart ayının son pazartesi gününü içine alan hafta'], ['Kanser Haftası', '1-7 Nisan'], ['Dünya Otizm Farkındalık Günü', '2 Nisan'], ['Kişisel Verileri Koruma Günü', '7 Nisan'],
    ['Dünya Sağlık Günü / Dünya Sağlık Haftası', '7-13 Nisan'], ['Turizm Haftası', '15-22 Nisan'], ['Ulusal Egemenlik ve Çocuk Bayramı', '23 Nisan'], ['Dünya Fikrî Mülkiyet Günü', '26 Nisan'],
    ['Kût’ül Amâre Zaferi', '29 Nisan'], ['Bilişim Haftası', 'Mayıs ayının ilk haftası'], ['Trafik ve İlkyardım Haftası', 'Mayıs ayının ilk haftası'], ['İş Sağlığı ve Güvenliği Haftası', '4-10 Mayıs'],
    ['Vakıflar Haftası', 'Mayıs ayının 2. haftası'], ['Anneler Günü', 'Mayıs ayının 2. pazarı'], ['Engelliler Haftası', '10-16 Mayıs'], ['Müzeler Haftası', '18-24 Mayıs'],
    ['Atatürk’ü Anma ve Gençlik ve Spor Bayramı', '19 Mayıs'], ['Etik Günü', '25 Mayıs'], ['İstanbul’un Fethi', '29 Mayıs'], ['Hayat Boyu Öğrenme Haftası', 'Haziran ayının ilk haftası'],
    ['Çevre ve İklim Değişikliği Haftası', 'Haziran ayının 2. haftası'], ['Babalar Günü', 'Haziran ayının 3. pazarı'], ['Zafer Bayramı', '30 Ağustos'],
    ['Mahallî Kurtuluş Günleri ve Atatürk Günleri ile Tarihî Günler', 'Gerçekleştiği tarihlerde']
  ].map(function (x, i) { return { no: i + 1, ad: x[0], tarih: x[1], ay: ayBul(x[1]) }; });
  function ayBul(t) { for (var i = 0; i < AYLAR.length; i++) if (new RegExp(AYLAR[i], 'i').test(t)) return i + 1; return 0; }
  /* ders yılı sırası: Eylül … Haziran, sonra Temmuz/Ağustos, sonra tarihi değişenler */
  var YIL_SIRA = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 0];
  function bul(no) { return LISTE.filter(function (x) { return x.no === +no; })[0] || null; }
  function haftaMi(ad) { return /hafta/i.test(ad); }
  var AKIS_VARSAYILAN = ['Saygı Duruşu ve İstiklal Marşı', 'Günün Anlam ve Önemi Konuşması', 'Şiir ()', 'Yazı ()', 'Şiir ()', 'Kapanış'];
  var TURLER = ['Saygı Duruşu ve İstiklal Marşı', 'Açılış Konuşması', 'Günün Anlam ve Önemi Konuşması', 'Şiir', 'Yazı', 'Güzel Sözler', 'Sunu', 'Gösteri', 'Oratoryo', 'Halk Oyunları', 'Koro', 'Drama', 'Video', 'Kapanış'];

  /* arama: Türkçe küçük harf, şapka ve kesme işareti farkı yok */
  function arNorm(s) { return KU(s).replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/[’'`]/g, '').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/\s+/g, ' ').trim(); }
  function ara(q, ay) {
    var k = arNorm(q).split(' ').filter(Boolean);
    return LISTE.filter(function (x) {
      if (ay !== undefined && ay !== '' && ay !== null && x.ay !== +ay) return false;
      var m = arNorm(x.ad + ' ' + x.tarih); return k.every(function (s) { return m.indexOf(s) >= 0; });
    });
  }

  /* "Şiir (Bu Vatan Kimin?) - 6/A Ali Can" → {tur:'Şiir', baslik:'Bu Vatan Kimin?', sinif:'6/A', ogrenci:'Ali Can'} */
  function akisCoz(satir) {
    var s = bos(String(satir).replace(/^\s*\d+\s*[-.)]\s*/, '')); if (!s) return null;
    var kisi = '', m = /\s[-–]\s(.+)$/.exec(s); if (m) { kisi = bos(m[1]); s = bos(s.slice(0, m.index)); }
    var bas = '', p = /\(([^)]*)\)\s*$/.exec(s); if (p) { bas = bos(p[1]); s = bos(s.slice(0, p.index)); }
    var sinif = '', k = /^(\d{1,2}\s*[\/-]?\s*[A-ZÇĞİÖŞÜ])\s+(.+)$/i.exec(kisi); if (k && /\d/.test(k[1])) { sinif = k[1].replace(/\s+/g, '').replace('-', '/'); kisi = bos(k[2]); }
    else if (/^[5-8]\s*[\/-]?\s*[A-ZÇĞİÖŞÜ](\s+sınıfı)?$/i.test(kisi)) { sinif = subeDuz(kisi.replace(/\s+sınıfı$/i, '')); kisi = ''; }
    return { tur: s, baslik: bas, sinif: sinif, ogrenci: kisi, ham: bos(satir) };
  }
  function satirNorm(a) {
    if (a == null) return null; if (typeof a === 'string') return akisCoz(a);
    if (!bos(a.tur)) return null;
    return { tur: bos(a.tur), baslik: bos(a.baslik), sinif: subeDuz(a.sinif || a.sube), ogrenci: bos(a.ogrenci) };
  }
  function subeDuz(s) { return bos(s).replace('-', '/').replace(/^([5-8])\s*\/?\s*([A-Za-zÇĞİÖŞÜçğıöşü])$/, function (m, g, h) { return g + '/' + UP(h); }); }
  /* yalnız şube seçildiyse etkinliği bütün sınıf yapar: 7/D sınıfı */
  function sinifca(a) { return a.sinif && !a.ogrenci ? a.sinif.replace(/\s*sınıf\S*$/i, '') + ' sınıfı' : ''; }
  function kimYaz(a) { return a.ogrenci ? (a.sinif ? a.sinif + ' ' : '') + a.ogrenci : sinifca(a); }
  function turTanı(t) {
    var u = UP(t);
    if (/SAYGI|İSTİKLAL|ISTIKLAL/.test(u)) return 'acilis';
    if (/ANLAM|KONUŞMA/.test(u)) return 'konusma';
    if (/KAPANIŞ|KAPANIS/.test(u)) return 'kapanis';
    if (/ŞİİR|SIIR/.test(u)) return 'siir';
    if (/GÜZEL SÖZ|SÖZLER/.test(u)) return 'soz';
    if (/YAZI|KOMPOZİSYON|MAKALE|HİKAYE|HİKÂYE|ÖYKÜ|ANI|OKUMA|HİTABE|MEKTUP/.test(u)) return 'yazi';
    if (/SUNU|SLAYT|SUNUM/.test(u)) return 'sunu';
    if (/DANS|GÖSTERİ|KORO|ŞARKI|MÜZİK|TÜRKÜ|MARŞ|OYUN/.test(u)) return 'gosteri';
    if (/DRAMA|SKEÇ|TİYATRO|CANLANDIRMA/.test(u)) return 'drama';
    if (/VİDEO|FİLM|BELGESEL/.test(u)) return 'video';
    return 'diger';
  }
  var FIIL = { siir: 'adlı şiiri okuması', yazi: 'adlı yazıyı okuması', soz: 'konulu güzel sözleri okuması', sunu: 'adlı sunumu yapması', gosteri: 'adlı gösteriyi sunması', drama: 'adlı canlandırmayı sunması', diger: 'adlı etkinliği sunması' };
  var NOK = '………………………';
  function ekli(ad, ek) { ad = bos(ad); if (!ad) return NOK + '’' + (ek === 'i' ? 'i' : 'e'); return ad + '’' + T().ekUydur(ad.split(' ').pop(), ek); }
  function tarihYaz(t) { return T().tarihYaz(t); }
  function gunAdi(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); if (!m) return ''; return GUNLER[new Date(+m[1], +m[2] - 1, +m[3]).getDay()]; }
  function uzunTarih(t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); if (!m) return tarihYaz(t); return +m[3] + ' ' + AYLAR[+m[2] - 1] + ' ' + m[1] + ' ' + gunAdi(t); }
  /* "NEFES" → "Nefes", "SAAT DOKUZU BEŞ GEÇE" → "Saat Dokuzu Beş Geçe" */
  function basHarf(s) { return bos(s).split(' ').map(function (w) { return w ? UP(w.charAt(0)) + KU(w.slice(1)) : w; }).join(' '); }

  /* ---------- hazır içerik ---------- */
  /* pano yazısı → kartlar [{sat:[satır], kim}] (kartlar boş satırla ayrılır; " / " satır kırar; sondaki " — Kaynak" ayrı) */
  function panoKartlar(metin) {
    return String(metin || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (kart) {
      var kim = '', m = /\s[—–-]\s([^—–\n]{3,60})$/.exec(kart); if (m && /[A-ZÇĞİÖŞÜ]{3,}|Atasözü/.test(m[1])) { kim = bos(m[1]); kart = kart.slice(0, m.index); }
      return { sat: kart.split(/\s\/\s|\n/).map(bos).filter(Boolean), kim: kim };
    });
  }
  /* pano görsellerinin girdisi (FEN.pano): ilk kısa kart afişin sloganı olur, söz kartlarında tekrar edilmez */
  function panoGirdi(gun, D) {
    var K = panoKartlar(D.pano), ay = D.panoAyar || {}, ilk = K[0], slogan = '';
    var p = { afis: ay.afis !== false, harf: ay.harf !== false, sembol: ay.sembol !== false, soz: ay.soz !== false, sus: ay.sus !== false };
    if (p.afis && ilk && !ilk.kim && ilk.sat.join(' ').length <= 80) { slogan = ilk.sat.join(' '); K = K.slice(1); }
    return { ad: gun.ad, baslik: gun.ad, tarih: gun.tarih && /^\d/.test(gun.tarih) && gun.tarih.length <= 16 ? gun.tarih : '', slogan: slogan, okul: D.okul || '',
      kartlar: K, zemin: ay.zemin || 'oto', duzen: ay.duzen || 'oto', parca: p, tohum: gun.no, gorseller: D.gorseller || [] };
  }

  /* ---------- gerçek tarih (yaklaşanlar için) ---------- */
  var AY_RE = '(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)';
  function ayNo(s) { for (var i = 0; i < AYLAR.length; i++) if (KU(AYLAR[i]) === KU(s)) return i; return -1; }
  function gunEkle(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function pzt(d) { return gunEkle(d, -((d.getDay() + 6) % 7)); }
  var SIRA = { ilk: 1, birinci: 1, ikinci: 2, 'üçüncü': 3, son: -1 };
  function aralik(t, Y) {
    var m, a, d;
    if ((m = new RegExp('^(\\d{1,2})\\s+' + AY_RE + '\\s*-\\s*(\\d{1,2})\\s+' + AY_RE, 'i').exec(t))) return [new Date(Y, ayNo(m[2]), +m[1]), new Date(Y, ayNo(m[4]), +m[3])];
    if ((m = new RegExp('^(\\d{1,2})\\s*-\\s*(\\d{1,2})\\s+' + AY_RE, 'i').exec(t))) return [new Date(Y, ayNo(m[3]), +m[1]), new Date(Y, ayNo(m[3]), +m[2])];
    if ((m = new RegExp('^(\\d{1,2})\\s+' + AY_RE + '.*içine alan hafta', 'i').exec(t))) { d = pzt(new Date(Y, ayNo(m[2]), +m[1])); return [d, gunEkle(d, 6)]; }
    if ((m = new RegExp('^(\\d{1,2})\\s+' + AY_RE + '$', 'i').exec(t))) { d = new Date(Y, ayNo(m[2]), +m[1]); return [d, d]; }
    if ((m = new RegExp(AY_RE + ' ayının son pazartesi', 'i').exec(t))) { a = ayNo(m[1]); d = new Date(Y, a + 1, 0); while (d.getDay() !== 1) d = gunEkle(d, -1); return [d, gunEkle(d, 6)]; }
    if ((m = new RegExp(AY_RE + ' ayının (ilk|birinci|ikinci|üçüncü|\\d)\\.?\\s*(cumartesi|pazar)', 'i').exec(t))) {
      a = ayNo(m[1]); var n = SIRA[KU(m[2])] || +m[2], gun = /cumartesi/i.test(m[3]) ? 6 : 0; d = new Date(Y, a, 1);
      while (d.getDay() !== gun) d = gunEkle(d, 1); d = gunEkle(d, 7 * (n - 1)); return [d, d];
    }
    if ((m = new RegExp(AY_RE + ' ayının (ilk|son|\\d)\\.?\\s*haftası', 'i').exec(t))) {
      a = ayNo(m[1]); var ilk = new Date(Y, a, 1), h1 = pzt(ilk); if ([5, 6, 0].indexOf(ilk.getDay()) >= 0) h1 = gunEkle(h1, 7);
      d = KU(m[2]) === 'son' ? pzt(new Date(Y, a + 1, 0)) : gunEkle(h1, 7 * ((SIRA[KU(m[2])] || +m[2]) - 1));
      if (/perşembe/i.test(t)) { d = gunEkle(d, 3); return [d, d]; }
      return [d, gunEkle(d, 6)];
    }
    return null;
  }
  // bugünden sonraki (ya da süren) ilk gerçekleşme {bas, son}; tarihi hesaplanamayan gün null
  function tarihBul(gun, bugunD) {
    var b = bugunD || new Date(), bg = new Date(b.getFullYear(), b.getMonth(), b.getDate()), r = aralik(gun.tarih, bg.getFullYear());
    if (!r) return null;
    if (r[1] < bg) r = aralik(gun.tarih, bg.getFullYear() + 1);
    return { bas: r[0], son: r[1] };
  }
  function rozet(gun, bugunD) {
    var t = tarihBul(gun, bugunD); if (!t) return null;
    var b = bugunD || new Date(), bg = new Date(b.getFullYear(), b.getMonth(), b.getDate()), fark = Math.round((t.bas - bg) / 864e5);
    if (fark <= 0) return { m: t.bas.getTime() === t.son.getTime() ? 'Bugün' : 'Bu hafta', simdi: true, fark: fark };
    if (fark === 1) return { m: 'Yarın', fark: 1 };
    if (fark < 14) return { m: fark + ' gün sonra', fark: fark };
    if (fark < 60) return { m: Math.round(fark / 7) + ' hafta sonra', fark: fark };
    return { m: '', fark: fark };
  }
  function yaklasanlar(bugunD, n) {
    return LISTE.map(function (x) { var t = tarihBul(x, bugunD); return t ? { x: x, t: t } : null; }).filter(Boolean)
      .sort(function (a, b) { return a.t.bas - b.t.bas || a.x.no - b.x.no; }).slice(0, n || 8).map(function (a) { return a.x; });
  }

  /* ust: yöneticinin herkes için kaydettiği içerik (depo 'belirli/<no>.json') — {akis:[{tur,baslik}], konusma, metinler, pano, sunucu} */
  function hazir(gun, ust, tarih) {
    var c = (F.belirliIcerik || {})[gun.no] || {}, o = ust || {};
    var yil = (/^\d{4}/.exec(tarih || '') || [new Date().getFullYear()])[0], cy = +yil - 1923;
    function y(s) { return String(s == null ? '' : s).replace(/\{CY\}/g, cy); }
    var kap = c.k || (c.e === 'anma' ? 'Bu duygu ve düşüncelerle hepinizi saygıyla selamlıyorum.' : 'Bu anlamlı ' + (haftaMi(gun.ad) ? 'hafta' : 'gün') + ' vesilesiyle hepinizi sevgi ve saygıyla selamlıyorum.');
    var akis = [{ tur: 'Saygı Duruşu ve İstiklal Marşı' }, { tur: 'Günün Anlam ve Önemi Konuşması' }];
    if (c.siir) akis.push({ tur: 'Şiir', baslik: basHarf(c.siir[0]) });
    (c.ek || []).forEach(function (e) { akis.push({ tur: e[0], baslik: e[1] }); });
    if (c.p && c.p.length) akis.push({ tur: 'Güzel Sözler', baslik: basHarf(gun.ad) });
    akis.push({ tur: 'Kapanış' });
    var met = c.siir ? c.siir[0] + '\n' + c.siir[1] : '';
    if (gun.no === 63) met += (met ? '\n\n' : '') + HITABE;
    return {
      akis: o.akis && o.akis.length ? o.akis.map(function (a) { return { tur: a.tur, baslik: a.baslik || '' }; }) : akis,
      konusma: o.konusma != null ? o.konusma : (c.a ? y(c.a.join('\n\n') + '\n\n' + kap) : ''),
      metinler: o.metinler != null ? o.metinler : y(met),
      pano: o.pano != null ? o.pano : y([c.s].concat((c.p || []).filter(function (p) { var n = arNorm(p).replace(/[“”"]/g, ''); return arNorm(c.s || '').indexOf(n) < 0 && (!c.z || arNorm(c.z).indexOf(n) < 0); })).concat(c.z && arNorm(c.z).indexOf(arNorm(c.s || '-').replace(/[“”"]/g, '')) < 0 ? [c.z] : []).filter(Boolean).join('\n\n')),
      sunucu: +(o.sunucu || c.n || 1) === 2 ? 2 : 1,
      var: !!(c.a || o.konusma)
    };
  }
  var HITABE = 'GENÇLİĞE HİTABE\nEy Türk gençliği! Birinci vazifen, Türk istiklâlini, Türk Cumhuriyetini, ilelebet muhafaza ve müdafaa etmektir.\nMevcudiyetinin ve istikbalinin yegâne temeli budur. Bu temel, senin en kıymetli hazinendir. İstikbalde dahi, seni bu hazineden mahrum etmek isteyecek dahilî ve haricî bedhahların olacaktır. Bir gün, istiklâl ve Cumhuriyeti müdafaa mecburiyetine düşersen, vazifeye atılmak için, içinde bulunacağın vaziyetin imkân ve şeraitini düşünmeyeceksin! Bu imkân ve şerait, çok namüsait bir mahiyette tezahür edebilir. İstiklâl ve Cumhuriyetine kastedecek düşmanlar, bütün dünyada emsali görülmemiş bir galibiyetin mümessili olabilirler. Cebren ve hile ile aziz vatanın bütün kaleleri zapt edilmiş, bütün tersanelerine girilmiş, bütün orduları dağıtılmış ve memleketin her köşesi bilfiil işgal edilmiş olabilir. Bütün bu şeraitten daha elîm ve daha vahim olmak üzere, memleketin dahilinde iktidara sahip olanlar gaflet ve dalâlet ve hatta hıyanet içinde bulunabilirler. Hatta bu iktidar sahipleri şahsî menfaatlerini, müstevlilerin siyasi emelleriyle tevhit edebilirler. Millet, fakr u zaruret içinde harap ve bîtap düşmüş olabilir.\nEy Türk istikbalinin evlâdı! İşte, bu ahval ve şerait içinde dahi vazifen, Türk istiklâl ve Cumhuriyetini kurtarmaktır. Muhtaç olduğun kudret, damarlarındaki asil kanda mevcuttur!\nMustafa Kemal ATATÜRK';

  /* D: {okul, yil, mudur, tarih (program), dilekceTarihi, saat ('5. ders' | '10.30'), yer, hazirlayanlar:[ 'Ad SOYAD - Branş' ],
        akis:[satır | {tur,baslik,sinif,ogrenci}], sunucuSay (1|2), sunucular:[{sinif, ad}], konusma (metin), konusmaci, metinler, pano (bloklar boş satırla),
        parcalar:{dilekce,kapak,sunucu,pano}} */
  function bloklar(gun, D) {
    D = D || {}; var P = T().P, H = T().H, butun = T().butun, G = T().SAYFA.icGen, B = [], eksik = [], uyari = [];
    [['okul', 'Okul adı'], ['mudur', 'Okul müdürü'], ['tarih', 'Program tarihi']].forEach(function (k) { if (!bos(D[k[0]])) eksik.push(k[1]); });
    var hz = (D.hazirlayanlar || []).map(bos).filter(Boolean); if (!hz.length) eksik.push('Hazırlayan öğretmen');
    if (!gun) eksik.push('Belirli gün');
    if (eksik.length) return { bloklar: [], eksik: eksik, uyari: uyari };
    var parca = Object.assign({ dilekce: true, kapak: true, sunucu: true, pano: true }, D.parcalar || {});
    var ad = bos(D.ad || gun.ad), adU = UP(ad), okulU = UP(D.okul), prog = ad + (/program/i.test(ad) ? '' : ' Programı');
    var akis = (D.akis && D.akis.length ? D.akis : AKIS_VARSAYILAN).map(satirNorm).filter(Boolean);
    /* 2026-12-27: sunucu sayısı seçilen öğrenci sayısıdır (iki ad → iki sunucu sırayla); hiç ad yoksa sunucuSay kadar noktalı yer */
    var sunucular = (D.sunucular || []).slice(0, 2).map(function (s) { return { sinif: bos(s && s.sinif), ad: bos(s && s.ad) }; }).filter(function (k) { return k.ad; });
    var sunSay = sunucular.length || (+D.sunucuSay === 2 ? 2 : 1), sunAdli = sunucular.length > 0, etiketli = sunAdli || sunSay === 2;
    while (sunucular.length < sunSay) sunucular.push({ sinif: '', ad: '' });
    function kisiYaz(k) { return k.ad ? (k.sinif ? k.sinif + ' ' : '') + k.ad : NOK; }
    var kisiler = hz.map(function (s) { var i = s.search(/\s[-–]\s/); return i > 0 ? { ad: bos(s.slice(0, i)), brans: bos(s.slice(i + 3)) } : { ad: s, brans: '' }; });
    function imzalar(o) {
      /* tek hazırlayan: sağ yarıda tarih + imza boşluğu + ad (tarih adla aynı sütunda, kaymaz); çokta tarih son sütunun üstünde */
      var n = kisiler.length, sut = Math.max(2, Math.min(n, 3)), w = G / sut, satir = [];
      if (o && o.tarih) satir.push({ h: new Array(sut).fill(0).map(function (_, c) { return H([P(c === sut - 1 ? o.tarih : '', { hiza: 'orta' })]); }) });
      if (n === 1) { satir.push({ h: [H([P('')]), H([P('', { once: 22 }), P(kisiler[0].ad, { hiza: 'orta' }), P(kisiler[0].brans ? kisiler[0].brans + ' Öğretmeni' : 'Öğretmen', { hiza: 'orta', b: true })])] }); return { t: 'tablo', gen: [w, w], kenar: false, sonra: 0, satirlar: satir }; }
      for (var i = 0; i < n; i += sut) {
        var grup = kisiler.slice(i, i + sut); while (grup.length < sut) grup.push(null);
        satir.push({ h: grup.map(function (k) { return H(k ? [P('', { once: (o && o.bosluk) || 14 }), P(k.ad, { hiza: 'orta' }), P(k.brans ? k.brans + ' Öğretmeni' : 'Öğretmen', { hiza: 'orta', b: true })] : [P('')]); }) });
      }
      return { t: 'tablo', gen: new Array(sut).fill(w), kenar: false, sonra: 0, satirlar: satir };
    }
    var ilk = true;
    function sayfa(b) { if (!ilk) b.yeniSayfa = true; ilk = false; return b; }

    if (parca.dilekce) {
      B.push(sayfa(P(okulU + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: 24 })));
      var saat = bos(D.saat), saatY = '';
      if (/ders/i.test(saat)) saatY = ' ' + saat.replace(/\s*ders(te|de|i)?\s*$/i, '') + ' derste';
      else if (saat) saatY = ' saat ' + (F.kulupYon ? F.kulupYon.saatYaz(saat) : saat);
      B.push(P(uzunTarih(D.tarih) + ' günü' + saatY + (bos(D.yer) ? ' ' + bos(D.yer) + (/(da|de|ta|te)$/i.test(bos(D.yer)) ? '' : (F.evrak && F.evrak.bulunma ? F.evrak.bulunma(bos(D.yer)).slice(bos(D.yer).length) : 'da')) : '') + ' “' + prog + '”nı sunmak istiyoruz.', { ilk: 35.4, sonra: 6 }));
      B.push(P('Gereğini bilgilerinize arz ederiz.', { ilk: 35.4, sonra: 4 }));
      B.push(imzalar({ tarih: tarihYaz(D.dilekceTarihi || D.tarih) }));
      B.push(P('PROGRAM AKIŞI', { hiza: 'sol', b: true, once: 18, sonra: 6, birlikte: true }));
      akis.forEach(function (a, i) { B.push(P(a.tur + (a.baslik ? ' (' + a.baslik + ')' : '') + (kimYaz(a) ? ' – ' + kimYaz(a) : ''), { asili: { no: (i + 1) + '.', gen: 21.3 }, sonra: 2, satirBirlikte: true })); });
      if (sunucular.some(function (k) { return k.ad; })) B.push(P((sunSay === 2 ? 'Sunucular: ' : 'Sunucu: ') + sunucular.map(kisiYaz).join(', '), { once: 6, sonra: 2 }));
      B = B.concat(butun([P('UYGUNDUR', { hiza: 'orta', b: true, once: 60 }), P(tarihYaz(D.dilekceTarihi || D.tarih), { hiza: 'orta' }), P(bos(D.mudur), { hiza: 'orta' }), P('Okul Müdürü', { hiza: 'orta', b: true })]));
    }
    if (parca.kapak) {
      B.push(sayfa(P(bos(D.yil) + ' EĞİTİM-ÖĞRETİM YILI', { hiza: 'orta', b: true, boy: 16, once: 150 })));
      B.push(P(okulU, { hiza: 'orta', b: true, boy: 18, once: 18 }));
      B.push(P(adU, { hiza: 'orta', b: true, boy: 26, once: 60 }));
      B.push(P(haftaMi(ad) ? 'KUTLAMA PROGRAMI' : 'PROGRAMI', { hiza: 'orta', b: true, boy: 20, once: 10 }));
      B.push(P('HAZIRLAYANLAR', { hiza: 'orta', b: true, boy: 14, once: 120, sonra: 6 }));
      kisiler.forEach(function (k) { B.push(P(k.ad + (k.brans ? ' (' + k.brans + ' Öğretmeni)' : ''), { hiza: 'orta', boy: 14 })); });
    }
    if (parca.sunucu) {
      B.push(sayfa(P(okulU, { hiza: 'orta', b: true })));
      B.push(P(adU + ' PROGRAMI', { hiza: 'orta', b: true, sonra: etiketli ? 4 : 14 }));
      if (sunSay === 1 && sunAdli) B.push(P('Sunucu: ' + kisiYaz(sunucular[0]), { hiza: 'orta', sonra: 12 }));
      if (sunSay === 2) { B.push(P('1. Sunucu: ' + kisiYaz(sunucular[0]), { hiza: 'orta' })); B.push(P('2. Sunucu: ' + kisiYaz(sunucular[1]), { hiza: 'orta', sonra: 12 })); }
      var sira = 0;
      /* her konuşmanın önünde sunucunun adı; iki sunucu her konuşmada yer değiştirir */
      function sp(m, o) { var p = P(etiketli ? m.replace(/^\*{3} /, '') : m, o), s = sunucular[sira % sunSay]; if (etiketli) p.parca.unshift({ m: (s.ad || (sira % 2 + 1) + '. Sunucu') + ': ', b: true }); sira++; return p; }
      B.push(sp('Sayın müdürüm, değerli öğretmenlerim, sevgili öğrenci arkadaşlarım,', { sonra: 6 }));
      B.push(sp('Bugün burada ' + ad + ' programı için toplanmış bulunmaktayız.' + (D.slogan ? ' ' + bos(D.slogan) : ''), { ilk: etiketli ? 0 : 35.4, sonra: 6 }));
      akis.forEach(function (a) {
        var tur = turTanı(a.tur), ilkG = etiketli ? 0 : 35.4, kim = a.ogrenci ? (a.sinif ? a.sinif + ' sınıfından ' : '') + ekli(a.ogrenci, 'i') : (/^(siir|yazi|soz|sunu)$/.test(tur) ? '……. sınıfından ' + NOK + '’i' : '');
        if (tur === 'acilis') { B.push(sp('Şimdi sizleri, başta Türkiye Cumhuriyeti’nin kurucusu Gazi Mustafa Kemal ATATÜRK ve silah arkadaşları olmak üzere, vatanımızın bağımsızlığı ve birliği uğruna canlarını feda eden aziz şehitlerimiz için bir dakikalık saygı duruşuna, ardından İstiklal Marşı’mızı okumaya davet ediyorum.', { ilk: ilkG, sonra: 10 })); return; }
        if (tur === 'kapanis') { B.push(sp('Programımız burada sona ermiştir. Katılımınız ve bizi dinlediğiniz için teşekkür ederiz.', { ilk: ilkG, once: 4, sonra: 6 })); return; }
        var snf = sinifca(a), bas = a.baslik ? '“' + UP(a.baslik) + '” ' : '';
        if (tur === 'konusma') {
          var kon = bos(a.ogrenci || D.konusmaci);
          if (!kon && snf) {
            B.push(sp('Günün anlam ve önemini belirten konuşmayı yapmak üzere ' + snf + 'nı kürsüye davet ediyorum.', { ilk: ilkG, sonra: 3, birlikte: true }));
            B.push(sp('*** ' + snf + 'na teşekkür ediyoruz.', { ilk: ilkG, sonra: 10 })); return;
          }
          B.push(sp('Günün anlam ve önemini belirten konuşmayı yapmak üzere ' + (kon ? (a.sinif ? a.sinif + ' sınıfından ' : '') + ekli(kon, 'i') : NOK + '’i') + ' kürsüye davet ediyorum.', { ilk: ilkG, sonra: 3, birlikte: true }));
          B.push(sp('*** ' + (kon ? ekli(kon, 'e') : NOK + '’e') + ' teşekkür ediyoruz.', { ilk: ilkG, sonra: 10 })); return;
        }
        if (snf) {
          /* "7/D sınıfının hazırlamış olduğu “ATATÜRK” adlı oratoryo için 7/D sınıfını sahneye davet ediyorum." Başlıkta tür zaten geçiyorsa yinelenmez. */
          var turY = TURLER.indexOf(a.tur) >= 0 ? KU(a.tur) : a.tur, gecer = bas && UP(a.baslik).indexOf(UP(a.tur)) >= 0, ne = snf + 'nın hazırlamış olduğu ' + bas;
          if (tur === 'video') { B.push(sp(ne + (bas ? 'adlı ' : '') + 'videoyu izliyoruz.', { ilk: ilkG, sonra: 10 })); return; }
          B.push(sp(ne + (gecer ? '' : (bas ? (tur === 'soz' ? 'konulu ' : 'adlı ') : '') + turY + ' ') + 'için ' + snf + 'nı sahneye davet ediyorum.', { ilk: ilkG, sonra: 3, birlikte: true }));
          B.push(sp('*** ' + snf + 'na teşekkür ediyoruz.', { ilk: ilkG, sonra: 10 })); return;
        }
        if (tur === 'video') B.push(sp(bas ? bas + 'adlı videoyu izliyoruz.' : 'Şimdi hazırladığımız videoyu izliyoruz.', { ilk: ilkG, sonra: 10 }));
        else {
          var fiil = FIIL[tur] || FIIL.diger; if (!bas) fiil = fiil.replace(/^(adlı|konulu) /, '');
          if (!kim) { kim = 'öğrencilerimizi'; fiil = fiil.replace(/ması$/, 'maları'); }
          B.push(sp(kim + ' ' + bas + fiil + ' için ' + (/^(siir|yazi|soz)$/.test(tur) ? 'kürsüye' : 'sahneye') + ' davet ediyorum.', { ilk: ilkG, sonra: 3, birlikte: true }));
          B.push(sp('*** ' + (kim === 'öğrencilerimizi' ? 'Arkadaşlarımıza' : 'Arkadaşımıza') + ' teşekkür ediyoruz.', { ilk: ilkG, sonra: 10 }));
        }
      });
      if (!akis.some(function (a) { return turTanı(a.tur) === 'kapanis'; })) B.push(sp('Programımız burada sona ermiştir. Katılımınız için teşekkür ederiz.', { ilk: etiketli ? 0 : 35.4, once: 4 }));
    }
    var kon = String(D.konusma || '').split(/\n\s*\n|\r?\n/).map(bos).filter(Boolean);
    if (kon.length) {
      var kr = akis.filter(function (a) { return turTanı(a.tur) === 'konusma' && kimYaz(a); })[0];
      B.push(sayfa(P('GÜNÜN ANLAM VE ÖNEMİNİ BELİRTEN KONUŞMA', { hiza: 'orta', b: true, sonra: kr ? 6 : 12 })));
      if (kr) B.push(P('Konuşmayı yapan: ' + kimYaz(kr), { hiza: 'orta', sonra: 8 }));
      B.push(P('Değerli Öğretmenlerim, Sevgili Arkadaşlar!', { sonra: 6 }));
      kon.forEach(function (s) { B.push(P(s, { ilk: 35.4, sonra: 6 })); });
    }
    var met = String(D.metinler || '').replace(/\r/g, '');
    if (bos(met)) {
      B.push(sayfa(P('ŞİİR VE YAZILAR', { hiza: 'orta', b: true, sonra: 12 })));
      met.split(/\n{2,}/).forEach(function (blok) {
        var sat = blok.split('\n').map(function (s) { return s.replace(/\s+$/, ''); }).filter(function (s) { return bos(s); }); if (!sat.length) return;
        var baslikMi = sat.length > 1 && sat[0] === UP(sat[0]) && /[A-ZÇĞİÖŞÜ]/.test(sat[0]);
        if (baslikMi) {
          var bas0 = bos(sat[0]); B.push(P(bas0, { hiza: 'orta', b: true, once: 10, sonra: 2, birlikte: true })); sat = sat.slice(1);
          var ok = akis.filter(function (a) { return kimYaz(a) && a.baslik && UP(a.baslik) === UP(bas0); })[0];
          if (ok) B.push(P('Okuyan: ' + kimYaz(ok), { hiza: 'orta', sonra: 6, birlikte: true }));
        }
        var uzun = sat.some(function (s) { return s.length > 90; });
        sat.forEach(function (s, i) { B.push(P(bos(s), uzun ? { ilk: 35.4, sonra: 6 } : { hiza: 'sol', sol: 60, sonra: i === sat.length - 1 ? 8 : 0, satirBirlikte: true })); });
      });
    }
    if (parca.pano && D.panoResim) {
      var yon = null;
      D.panoResim.forEach(function (r) {
        var dk = !!r.dikey, rb = { t: 'resim', veri: r.veri, gen: r.gen || (dk ? 470 : 750), yuk: r.yuk || (dk ? 712 : 495) };
        if (yon !== dk) { rb.bolum = dk ? 'dikey' : 'yatay'; yon = dk; }
        sayfa(rb); B.push(rb);
      });
    } else if (parca.pano) {
      var YK = (T().SAYFA_Y && T().SAYFA_Y.icGen) || 770, YY = 560;
      var pb = P(adU, { hiza: 'orta', b: true, boy: adU.length > 40 ? 40 : 54, once: 110, sonra: 24, bolum: 'yatay' }); sayfa(pb); B.push(pb);
      B.push(P(gun.tarih && /\d/.test(gun.tarih) ? UP(gun.tarih) : uzunTarih(D.tarih).replace(/\s\S+$/, ''), { hiza: 'orta', b: true, boy: 28, sonra: 24 }));
      B.push(P(okulU, { hiza: 'orta', boy: 18 }));
      panoKartlar(D.pano).forEach(function (pk) {
        var kim = pk.kim, sat = pk.sat, uz = sat.join(' ').length;
        var boy = uz <= 40 ? 60 : uz <= 90 ? 46 : uz <= 170 ? 36 : 28, satS = sat.reduce(function (t, s) { return t + Math.max(1, Math.ceil(s.length * boy * 0.5 / YK)); }, 0);
        var once = Math.max(20, Math.round((YY - satS * boy * 1.2 - (kim ? 40 : 0)) / 2));
        sat.forEach(function (s, i) { var p = P(s, { hiza: 'orta', b: true, boy: boy, once: i ? 0 : once, sonra: 6, satirBirlikte: true }); if (!i) p.yeniSayfa = true; B.push(p); });
        if (kim) B.push(P('— ' + kim, { hiza: 'sag', boy: 22, once: 18 }));
      });
    }
    if (!B.length) eksik.push('En az bir bölüm');
    if (akis.some(function (a) { return /^(siir|yazi|soz|sunu|gosteri|drama|konusma)$/.test(turTanı(a.tur)) && !kimYaz(a); })) uyari.push('Akıştaki bazı maddelerde şube ya da öğrenci seçilmedi: sunucu metninde noktalı yer bırakıldı.');
    if (sunucular.some(function (k) { return !k.ad; })) uyari.push('Sunucu seçilmedi: sunucu adı yerine noktalı yer bırakıldı.');
    return { bloklar: B, eksik: eksik, uyari: uyari };
  }

  /* ---------- ekran ---------- */
  var app, S, BEN, OPT = {}, KEY = 'fen_belirli_v1';
  function $(id) { return document.getElementById(id); }
  function hafiza() { try { return JSON.parse(localStorage.getItem((root.FEN_TEST ? 'test_' : '') + KEY)) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem((root.FEN_TEST ? 'test_' : '') + KEY, JSON.stringify(h)); } catch (e) {} }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function indirBayt(b, ad) { var u = URL.createObjectURL(new Blob([b])), a = document.createElement('a'); a.href = u; a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function yonetici() { return !!(BEN && BEN.admin); }
  function ustAnahtar(no) { return 'belirli/' + no + '.json'; }
  async function ustOku(no) { if (!F.depo) return null; try { var v = await F.depo.oku(ustAnahtar(no)); return v && typeof v === 'object' && !(v instanceof ArrayBuffer) ? v : null; } catch (e) { return null; } }

  function render(el, ctx, args, opt) {
    app = el; S = ctx.S; BEN = ctx.BEN; OPT = opt || {};
    if (args[0]) return formEkrani(bul(args[0]));
    /* sade liste: arama kutusu + ay düğmeleri; boşken yalnız yaklaşan günler */
    var sAra = sessionStorage.getItem('fen_bg_ara') || '', sAy = sessionStorage.getItem('fen_bg_ay') || '';
    if (!/^\d{1,2}$/.test(sAy)) sAy = '';
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak">← Evrak</a></div><h1>Belirli Gün ve Haftalar</h1>' +
      '<div class="bg-ara"><input id="bgAra" type="search" placeholder="Gün ya da hafta ara…" autocomplete="off" value="' + esc(sAra) + '"></div>' +
      '<div class="bg-aylar" id="bgAylar"><button type="button" data-ay="">Yaklaşanlar</button>' + YIL_SIRA.map(function (a) { return '<button type="button" data-ay="' + a + '">' + (a ? AYLAR[a - 1] : 'Diğer') + '</button>'; }).join('') + '</div><div id="bgL"></div><section class="panel bkart-sayfa" id="bgBel" style="margin-top:18px" hidden><h2 style="margin-top:0">Oluşturduğum belgeler</h2><div id="evBel"></div></section>';
    /* bütün günlerin kayıtlı belgeleri, çizelge sırasıyla; yoksa bölüm gizli */
    if (F.belgeler && F.belgeler.kutu) { var kutuEl = $('bgBel'); F.belgeler.kutu($('evBel'), function (x) { return x.aile === 'belirli'; }, '', { sira: function (x) { var no = +String(x.sablonAd || '').replace('belirli-', ''), i = LISTE.map(function (g) { return g.no; }).indexOf(no); return i < 0 ? 999 : i; } }).then(function (n) { kutuEl.hidden = !n; }); }
    function satir(x) {
      var r = rozet(x);
      return '<li><a href="#/evrak/belirli/' + x.no + '"><span class="bg-ad">' + esc(x.ad) + '</span><span class="bg-tarih">' + esc(x.tarih) + '</span>' +
        (r && r.m ? '<span class="bg-rozet' + (r.simdi ? ' simdi' : '') + '">' + esc(r.m) + '</span>' : '') + '</a></li>';
    }
    function ciz() {
      var q = $('bgAra').value.trim(), L, bas = '';
      sessionStorage.setItem('fen_bg_ara', q); sessionStorage.setItem('fen_bg_ay', sAy);
      app.querySelectorAll('#bgAylar button').forEach(function (b) { b.classList.toggle('sec', b.getAttribute('data-ay') === sAy); });
      if (q) { L = ara(q, sAy === '' ? undefined : sAy); bas = L.length + ' sonuç'; }
      else if (sAy === '') { L = yaklasanlar(new Date(), 8); bas = 'Yaklaşan günler'; }
      else { L = ara('', sAy); bas = +sAy ? AYLAR[+sAy - 1] : 'Tarihi değişen günler'; }
      $('bgL').innerHTML = L.length ? '<h2 class="bg-bas">' + esc(bas) + '</h2><ul class="bg-satirlar">' + L.map(satir).join('') + '</ul>' : '<p class="mut">Bulunamadı.</p>';
    }
    $('bgAra').oninput = ciz;
    $('bgAylar').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; sAy = b.getAttribute('data-ay'); ciz(); };
    ciz();
  }

  /* öğrenci listeleri (şube → [{no, ad}]) */
  var OGR = {};
  function subeNorm(s) { return bos(s).replace(/\s+/g, '').replace('-', '/').toLocaleUpperCase('tr-TR'); }
  async function ogrYukle(sube) {
    sube = subeNorm(sube); if (!sube || !/^\d{1,2}\/[A-ZÇĞİÖŞÜ]$/.test(sube)) return null;
    if (!OGR[sube]) { OGR[sube] = OPT.ogrenciler ? OPT.ogrenciler(sube).catch(function () { return []; }) : Promise.resolve([]); }
    var L = await OGR[sube], id = 'bgOg-' + sube.replace('/', '-');
    if (!$(id)) { var dl = document.createElement('datalist'); dl.id = id; dl.innerHTML = (L || []).map(function (o) { return '<option value="' + esc(o.ad) + '">' + esc(o.no || '') + '</option>'; }).join(''); app.appendChild(dl); }
    return id;
  }
  function kisiHtml(cls, k, ph) {
    return '<input class="bg-sb" data-f="sinif" list="bgSubeL" placeholder="Şube" value="' + esc(k.sinif || '') + '"><input class="bg-og" data-f="ogrenci" placeholder="' + (ph || 'Öğrenci') + '" value="' + esc(k.ogrenci || k.ad || '') + '">';
  }
  function satirHtml(a) {
    return '<div class="bg-sat"><input class="bg-tur" data-f="tur" list="bgTurL" value="' + esc(a.tur || '') + '" placeholder="Tür"><input class="bg-bas" data-f="baslik" value="' + esc(a.baslik || '') + '" placeholder="Başlık">' +
      kisiHtml('', a, 'Öğrenci (boşsa tüm sınıf)') + '<button type="button" class="btn x bg-sil" title="Maddeyi sil" aria-label="Maddeyi sil">✕</button></div>';
  }
  function bagla(kap) {
    kap.querySelectorAll('.bg-sb').forEach(function (sb) {
      var og = sb.nextElementSibling;
      async function guncel() { var id = await ogrYukle(sb.value); if (id) og.setAttribute('list', id); else og.removeAttribute('list'); }
      sb.onchange = guncel; if (sb.value) guncel();
    });
    kap.querySelectorAll('.bg-sil').forEach(function (b) { b.onclick = function () { b.closest('.bg-sat').remove(); }; });
  }

  async function formEkrani(gun) {
    if (!gun) { location.hash = '#/evrak/belirli'; return; }
    app.innerHTML = '<p class="mut">Yükleniyor...</p>';
    var hash = location.hash, ust = await ustOku(gun.no); if (location.hash !== hash) return;
    var h = hafiza(), k = h[gun.no] || {}, ben = (S && S.bilgi) || {}, hz0 = hazir(gun, ust, k.tarih || bugun());
    var hzV = k.hazirlayanlar || h.hazirlayanlar || ((ben.ogretmen || (BEN && BEN.ogretmen) || '') + (BEN && BEN.ders ? ' - ' + BEN.ders : ''));
    var akis = (k.akis && k.akis.length ? k.akis : hz0.akis).map(satirNorm).filter(Boolean);
    var sun = (k.sunucular || []).concat([{}, {}]).slice(0, 2);
    var subeL = (OPT.subeler ? OPT.subeler() : []).filter(Boolean), pAy = k.panoAyar || {}, GOR = [];
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak/belirli">← Belirli Gün ve Haftalar</a></div>' +
      '<h1>' + esc(gun.ad) + '</h1><p class="mut">' + esc(gun.tarih) + '</p>' +
      '<datalist id="bgSubeL">' + subeL.map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
      '<datalist id="bgTurL">' + TURLER.map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
      '<section class="panel"><div class="grid2">' +
      '<label>Program tarihi <input type="date" id="bgT" value="' + esc(k.tarih || bugun()) + '"></label>' +
      '<label>Saat / ders <input id="bgS" value="' + esc(k.saat || '') + '" placeholder="5. ders ya da 10.30"></label>' +
      '<label>Yer <input id="bgY" value="' + esc(k.yer || '') + '" placeholder="Okul bahçesi"></label>' +
      '<label>Dilekçe tarihi <input type="date" id="bgD" value="' + esc(k.dilekceTarihi || bugun()) + '"></label></div>' +
      '<label>Hazırlayan öğretmenler (her satıra: Ad SOYAD - Branş) <textarea id="bgH" rows="3">' + esc(hzV) + '</textarea></label></section>' +
      '<section class="panel"><h2 style="margin-top:0">Sunucular</h2>' +
      '<div id="bgSun">' + [0, 1].map(function (i) { return '<div class="bg-sat bg-sun" data-i="' + i + '"><b class="bg-no">' + (i + 1) + '. sunucu</b>' + kisiHtml('', sun[i] || {}, 'Sunucu öğrenci') + '</div>'; }).join('') + '</div></section>' +
      '<section class="panel"><h2 style="margin-top:0">Program akışı</h2><div class="bg-bas-sat mut"><span>Tür</span><span>Başlık</span><span>Şube</span><span>Öğrenci</span></div><div id="bgAk">' + akis.map(satirHtml).join('') + '</div>' +
      '<div class="btns"><button type="button" class="btn x" id="bgEk">+ Madde ekle</button></div></section>' +
      '<section class="panel"><h2 style="margin-top:0">İçerikler</h2>' +
      '<label>Günün anlam ve önemi konuşması <textarea id="bgK" rows="8">' + esc(k.konusma != null ? k.konusma : hz0.konusma) + '</textarea></label>' +
      '<label>Şiir ve yazılar (başlık BÜYÜK harfle, aralarda boş satır) <textarea id="bgM" rows="8">' + esc(k.metinler != null ? k.metinler : hz0.metinler) + '</textarea></label>' +
      '<div class="btns"><button type="button" class="btn x" id="bgHz">Hazır içeriğe dön</button>' + (yonetici() ? '<button type="button" class="btn" id="bgOrt">Bu içeriği tüm öğretmenler için kaydet</button>' + (ust ? '<button type="button" class="btn x" id="bgOrtSil">Ortak içeriği sil</button>' : '') : '') + '</div><div id="bgOrtSon"></div></section>' +
      '<section class="panel"><h2 style="margin-top:0">Pano</h2>' +
      '<div class="bg-parca">' + [['afis', 'Afiş'], ['harf', 'Harf kartları'], ['sembol', 'Büyük semboller'], ['soz', 'Söz kartları'], ['sus', 'Kesme süsleri']].map(function (p) {
        return '<label class="sat"><input type="checkbox" data-pano="' + p[0] + '"' + (pAy[p[0]] !== false ? ' checked' : '') + '> ' + p[1] + '</label>'; }).join('') + '</div>' +
      '<label class="bg-ss">Zemin <select id="bgZ">' + [['oto', 'Temaya göre'], ['acik', 'Açık'], ['renkli', 'Renkli'], ['koyu', 'Koyu']].map(function (z) { return '<option value="' + z[0] + '"' + ((pAy.zemin || 'oto') === z[0] ? ' selected' : '') + '>' + z[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="bg-ss">Afiş düzeni <select id="bgDz">' + [['oto', 'Güne göre'], ['kahraman', 'Büyük sembol'], ['flama', 'Bayrakçıklı'], ['serit', 'Kurdeleli'], ['cerceve', 'Çerçeveli']].map(function (z) { return '<option value="' + z[0] + '"' + ((pAy.duzen || 'oto') === z[0] ? ' selected' : '') + '>' + z[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Pano yazıları (ilk kısa yazı afişin sloganı; her kart ayrı sayfa, aralarda boş satır) <textarea id="bgP" rows="6">' + esc(k.pano != null ? k.pano : hz0.pano) + '</textarea></label>' +
      '<label>Kendi görselini ekle (JPG, PNG) <input type="file" id="bgG" accept="image/jpeg,image/png,image/webp" multiple></label><ul id="bgGL" class="bg-gorsel"></ul>' +
      '<div id="bgOn" class="pano-onizleme"></div></section>' +
      '<section class="panel"><fieldset class="bg-parca"><legend>Belgede olsun</legend>' + [['dilekce', 'Dilekçe ve program akışı'], ['kapak', 'Kapak'], ['sunucu', 'Sunucu metni'], ['pano', 'Pano (yatay)']].map(function (p) {
        return '<label class="sat"><input type="checkbox" data-parca="' + p[0] + '"' + (!k.parcalar || k.parcalar[p[0]] !== false ? ' checked' : '') + '> ' + p[1] + '</label>'; }).join('') + '</fieldset>' +
      '<div class="btns"><button class="btn o" type="button" id="bgKay">' + (F.belgeler ? 'Kaydet' : 'Word ve PDF indir') + '</button></div><div id="bgSon"></div></section>' +
      (F.belgeler ? '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>' : '');
    bagla(app);
    function panoAyarOku() { var o = { zemin: $('bgZ').value, duzen: $('bgDz').value }; app.querySelectorAll('[data-pano]').forEach(function (c) { o[c.getAttribute('data-pano')] = c.checked; }); return o; }
    var onZ = null;
    function onizle() {
      clearTimeout(onZ);
      onZ = setTimeout(function () {
        if (!F.pano || !$('bgOn')) return;
        var L = F.pano.svgler(panoGirdi(gun, { pano: $('bgP').value, panoAyar: panoAyarOku(), okul: ben.okul || '' }));
        $('bgOn').innerHTML = L.map(function (x) { return '<div class="pano-kucuk' + (x.dikey ? ' dikey' : '') + '">' + x.svg.replace(/ width="\d+" height="\d+"/, '') + '</div>'; }).join('') +
          GOR.map(function (g) { return '<div class="pano-kucuk gorsel"><img alt="" src="' + g.url + '"></div>'; }).join('');
      }, 250);
    }
    function gorselListe() {
      $('bgGL').innerHTML = GOR.map(function (g, i) { return '<li><span>' + esc(g.ad) + '</span><button type="button" class="btn x" data-gsil="' + i + '" aria-label="Görseli kaldır">✕</button></li>'; }).join('');
      onizle();
    }
    $('bgG').onchange = function () {
      Array.prototype.forEach.call(this.files || [], function (f) { if (/^image\//.test(f.type) && f.size <= 15e6) GOR.push({ ad: f.name, dosya: f, url: URL.createObjectURL(f) }); });
      this.value = ''; gorselListe();
    };
    $('bgGL').onclick = function (e) { var b = e.target.closest('[data-gsil]'); if (!b) return; var g = GOR.splice(+b.getAttribute('data-gsil'), 1)[0]; if (g) URL.revokeObjectURL(g.url); gorselListe(); };
    $('bgP').oninput = onizle; $('bgZ').onchange = onizle; $('bgDz').onchange = onizle; app.querySelectorAll('[data-pano]').forEach(function (c) { c.onchange = onizle; });
    onizle();
    $('bgEk').onclick = function () { var d = document.createElement('div'); d.innerHTML = satirHtml({ tur: 'Şiir' }); var s = d.firstChild; $('bgAk').appendChild(s); bagla(s.parentNode); s.querySelector('.bg-bas').focus(); };
    $('bgHz').onclick = async function () {
      var u2 = await ustOku(gun.no), hz = hazir(gun, u2, $('bgT').value);
      $('bgK').value = hz.konusma; $('bgM').value = hz.metinler; $('bgP').value = hz.pano; onizle();
      var eski = akisOku(), sec = {}; eski.forEach(function (a) { sec[UP(a.tur + '|' + a.baslik)] = a; });
      $('bgAk').innerHTML = hz.akis.map(function (a) { var e = sec[UP(a.tur + '|' + (a.baslik || ''))]; return satirHtml(e ? Object.assign({}, a, { sinif: e.sinif, ogrenci: e.ogrenci }) : a); }).join(''); bagla($('bgAk'));
    };
    function akisOku() { return Array.prototype.map.call($('bgAk').querySelectorAll('.bg-sat'), function (r) { var o = {}; r.querySelectorAll('[data-f]').forEach(function (i) { o[i.getAttribute('data-f')] = bos(i.value); }); return o; }).filter(function (a) { return a.tur; }); }
    function sunOku() { return Array.prototype.map.call(app.querySelectorAll('.bg-sun'), function (r) { return { sinif: bos(r.querySelector('[data-f=sinif]').value).replace('-', '/'), ad: bos(r.querySelector('[data-f=ogrenci]').value) }; }); }
    if ($('bgOrt')) $('bgOrt').onclick = async function () {
      var v = { akis: akisOku().map(function (a) { return { tur: a.tur, baslik: a.baslik }; }), konusma: $('bgK').value, metinler: $('bgM').value, pano: $('bgP').value };
      try { await F.depo.kaydet(ustAnahtar(gun.no), v); $('bgOrtSon').innerHTML = F.depo.uyari ? '<p class="bad">' + esc(F.depo.uyari) + '</p>' : '<p class="ok">Kaydedildi. Öğretmenler bu günü açınca bu içerik gelir (öğrenci seçimleri kaydedilmez).</p>'; }
      catch (e) { $('bgOrtSon').innerHTML = '<p class="bad">Kaydedilemedi: ' + esc(e.message) + '</p>'; }
    };
    if ($('bgOrtSil')) $('bgOrtSil').onclick = async function () { try { await F.depo.sil(ustAnahtar(gun.no)); $('bgOrtSon').innerHTML = '<p class="ok">Ortak içerik silindi; öğretmenler sistemdeki hazır içeriği görür.</p>'; this.remove(); } catch (e) { $('bgOrtSon').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; } };
    function liste() { if (F.belgeler && F.belgeler.kutu && $('evBel')) F.belgeler.kutu($('evBel'), function (x) { return x.aile === 'belirli' && String(x.sablonAd || '') === 'belirli-' + gun.no; }, ''); }
    liste();
    $('bgKay').onclick = async function () {
      var b = this, son = $('bgSon'), par = {}; app.querySelectorAll('[data-parca]').forEach(function (c) { par[c.getAttribute('data-parca')] = c.checked; });
      var v = { tarih: $('bgT').value, saat: $('bgS').value.trim(), yer: $('bgY').value.trim(), dilekceTarihi: $('bgD').value, hazirlayanlar: $('bgH').value.split('\n').map(bos).filter(Boolean),
        akis: akisOku(), sunucuSay: 2, sunucular: sunOku(), konusma: $('bgK').value, metinler: $('bgM').value, pano: $('bgP').value, parcalar: par, panoAyar: panoAyarOku() };
      var h2 = hafiza(); h2[gun.no] = v; h2.hazirlayanlar = $('bgH').value; hafizaYaz(h2);
      var D = Object.assign({ okul: ben.okul || '', yil: ben.yil || '', mudur: ben.mudur || '' }, v);
      var R = bloklar(gun, D);
      if (R.eksik.length) { son.innerHTML = '<p class="bad">Doldur: ' + esc(R.eksik.join(', ')) + '</p>'; return; }
      b.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
        if (par.pano !== false && F.pano) {
          D.gorseller = GOR.map(function (g) { return g.dosya; });
          D.panoResim = await F.pano.resimler(panoGirdi(gun, D));
          R = bloklar(gun, D);
        }
        var word = await T().wordYaz(R.bloklar), pdf = null;
        try { pdf = F.toplantiPdf ? (await F.toplantiPdf.yaz(R.bloklar)).bayt : null; } catch (e) { pdf = null; }
        var ad = gun.ad + ' Programı', uy = R.uyari.length ? '<p class="uyari">' + esc(R.uyari.join(' ')) + '</p>' : '';
        if (F.belgeler) {
          var u = await F.belgeler.uretilen({ aile: 'belirli', sablonAd: 'belirli-' + gun.no, ad: ad, dosyaAdi: ad + '.docx', pdfBayt: pdf || undefined }, word);
          son.innerHTML = (u ? '<p class="bad">' + (F.belgeler.uyariHtml ? F.belgeler.uyariHtml(u) : esc(u)) + '</p>' : '<p class="ok">Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.</p>') + uy;
          liste();
        } else { indirBayt(word, ad + '.docx'); if (pdf) indirBayt(pdf, ad + '.pdf'); son.innerHTML = '<p class="ok">İndirildi.</p>' + uy; }
      } catch (e) { son.innerHTML = '<p class="bad">Oluşturulamadı: ' + esc(e.message) + '</p>'; } finally { b.disabled = false; }
    };
  }

  F.belirliGun = { LISTE: LISTE, bul: bul, ara: ara, akisCoz: akisCoz, satirNorm: satirNorm, turTani: turTanı, hazir: hazir, bloklar: bloklar, render: render, AKIS_VARSAYILAN: AKIS_VARSAYILAN, basHarf: basHarf,
    panoKartlar: panoKartlar, panoGirdi: panoGirdi, tarihBul: tarihBul, rozet: rozet, yaklasanlar: yaklasanlar };
})(typeof window !== 'undefined' ? window : this);
