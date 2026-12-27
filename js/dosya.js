/* Öğretmen dosyası ve İdari İşlemler: saf mantık (eski office.js dosyaCatalog/dosyaPlace/openIdariTerm).
   Kayıt: { id, ad, tur: 'yukleme'|'uretilen'|'eba', bolum, dilim, donem: 'd1b'|'d1s'|'d2b'|'d2s'|'', aile, sinif, ders, sinav, zaman, boyut, mime } */
(function (root) {
  'use strict';
  var F = root.FEN = root.FEN || {};
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr-TR'); }

  /* FAZ 9: Öğretmen Dosyası "İçindekiler" yapısı (4 bölüm, maddeler bu sırayla). ek:true = içindekilerde olmayan ama sistemin ürettiği/yüklenen
     belgeler için bölüm sonu (yalnız belge varsa görünür). Eski kayıtların dilim kimlikleri korunur; birleşik eski dilimler yeriBul ile ayrılır. */
  var BOLUMLER = [
    { id: 'idari', no: 'I', ad: 'Bölüm I: İdari Evraklar Dosyası', aciklama: 'Atatürk portresi, takvim, yıllık ve günlük planlar, ŞÖK, zümre, ölçekler', dilimler: [
      { id: 'ataturk', ad: 'Atatürk Portresi', k: ['atatürk', 'ataturk', 'portre', 'bayrak', 'kapak', 'içindekiler', 'icindekiler', 'öğretmen andı', 'ogretmen andi'] },
      { id: 'istiklal', ad: 'İstiklal Marşı', k: ['istiklal', 'i̇stiklal'] },
      { id: 'hitabe', ad: 'Gençliğe Hitabe', k: ['hitabe', 'gençliğe', 'genclige'] },
      { id: 'takvim', ad: 'Yıllık İş Günü Çalışma Takvimi', k: ['takvim', 'iş günü', 'is gunu'] },
      { id: 'yillik', ad: 'Ünitelendirilmiş Güncel Yıllık Plan', k: ['yıllık plan', 'yillik plan', 'ünitelendirilmiş', 'unitelendirilmis'] },
      { id: 'gunluk', ad: 'Öğretmenin Derslerinde Kullandığı Günlük Planlar', k: ['günlük plan', 'gunluk plan'] },
      { id: 'program', ad: 'Öğretmenin Haftalık Ders Programı', k: ['ders program', 'haftalık program', 'haftalik program'] },
      { id: 'sok', ad: 'Şube Öğretmenler Kurulu Toplantı Tutanakları', k: ['şök', 'şube öğretmen', 'sube ogretmen', 'sok-'] },
      { id: 'zumre', ad: 'Zümre Öğretmenler Kurulu Toplantı Tutanakları', k: ['zümre', 'zumre'] },
      { id: 'ilzumre', ad: 'İl ve İlçe Zümre Toplantı Tutanakları', k: ['il zümre', 'ilçe zümre', 'il zumre', 'ilce zumre', 'il ve ilçe'] },
      { id: 'proje', ad: 'Proje Performans Değerlendirme Ölçeği', k: ['proje ölçek', 'performans değerlendirme', 'performans ölçe', 'ders içi ölçek', 'ölçek', 'olcek', 'ölçeğ', 'olceg'] },
      { id: 'siniflar', ad: 'Dersine Girilen Sınıfların Güncel Listesi', k: ['girilen sınıf', 'girdiği sınıf', 'sınıfların listesi', 'sınıf listeleri', 'siniflarin listesi'] },
      { id: 'belirli', ad: 'İlgili Dönemde Kutlanacak Olan Belirli Gün ve Haftalar Çizelgesi', k: ['belirli gün', 'belirli gun', 'gün ve hafta', 'gun ve hafta'] },
      { id: 'deger', ad: 'Değerler Eğitimi Raporları', ek: true, k: ['değerler eğitimi', 'degerler egitimi', 'değeri raporu', 'değeri etkinlik'] },
      { id: 'bep', ad: 'BEP (bireyselleştirilmiş eğitim) planları ve raporları', ek: true, k: ['bep', 'bireyselleştirilmiş'] },
      { id: 'dyk', ad: 'DYK (destekleme ve yetiştirme kursu)', ek: true, k: ['dyk', 'destekleme', 'yetiştirme'] },
      { id: 'sinav', ad: 'Sınav raporları (EBA)', ek: true, k: ['sınav analiz', 'sinav analiz', 'sınav rapor', 'sinav rapor', 'eba'] },
      { id: 'dilekce', ad: 'Dilekçe ve raporlar', ek: true, k: ['dilekçe', 'dilekce', 'ders kesim'] },
      { id: 'diger', ad: 'Diğer', ek: true, k: [] }] },
    { id: 'rehber', no: 'II', ad: 'Bölüm II: Sınıf Rehberlik Dosyası', aciklama: 'Rehberlik planı ve raporları, sınıf listesi, oturma planı, seçim, nöbet, veli', dilimler: [
      { id: 'yonetmelik', ad: 'Yönetmelik', k: ['rehberlik yönetmel', 'rehberlik hizmetleri yönetmel', 'rehberlik ve psikolojik'] },
      { id: 'yillik', ad: 'Sınıf Rehberlik Yıllık Planı', k: ['rehberlik plan', 'çalışma plan', 'calisma plan', 'rehberlik yıllık', 'rehberlik yillik'] },
      { id: 'aylik', ad: 'Sınıf Rehberlik Aylık Raporu', k: ['rehberlik aylık', 'rehberlik aylik', 'aylık rapor', 'aylik rapor'] },
      { id: 'program', ad: 'Sınıf Öğretmeni Olunan Şubenin Haftalık Ders Programı', k: ['şube ders program', 'sınıf ders program', 'şubenin ders program', 'sinif ders program'] },
      { id: 'liste', ad: 'Sınıf Listesi', k: ['sınıf listesi', 'sinif listesi', 'sınıf mevcut', 'öğrenci listesi'] },
      { id: 'oturma', ad: 'Oturma Planı', k: ['oturma'] },
      { id: 'secim', ad: 'Seçim Kayıt', k: ['seçim', 'secim'] },
      { id: 'demirbas', ad: 'Sınıf Demirbaş Listesi', k: ['demirbaş', 'demirbas'] },
      { id: 'kitaplik', ad: 'Kitaplık Listesi', k: ['kitaplık', 'kitaplik', 'sınıf kitap'] },
      { id: 'nobet', ad: 'Nöbet Listesi', k: ['nöbet', 'nobet'] },
      { id: 'veli', ad: 'Veli İletişim Bilgileri', k: ['veli iletişim', 'veli iletisim', 'veli bilgi', 'veli telefon', 'veli'] },
      { id: 'velitop', ad: 'Veli Toplantı Tutanakları', k: ['veli toplantı', 'veli toplanti'] },
      { id: 'tanima', ad: 'Öğrenci Tanıma ve Gözlem Formları', k: ['tanıma', 'tanima', 'gözlem form', 'gozlem form', 'öğrenci bilgi form'] },
      { id: 'ogretmenler', ad: 'Sınıfına Giren Öğretmenlerin Listesi', k: ['giren öğretmen', 'giren ogretmen', 'öğretmen listesi', 'ogretmen listesi'] },
      { id: 'test', ad: 'Uygulanan Test-Anket ve Formlar', k: ['anket', 'envanter', 'test', 'sosyometri'] },
      { id: 'donem', ad: 'Rehberlik dönem ve yıl sonu raporları', ek: true, k: ['rehberlik dönem', 'rehberlik yıl', 'faaliyet rapor'] },
      { id: 'diger', ad: 'Diğer', ek: true, k: [] }] },
    { id: 'kulup', no: 'III', ad: 'Bölüm III: Kulüp Dosyası', aciklama: 'Yönetmelik, tüzük, yıllık plan, aylık rapor, öğrenci listesi, tutanaklar', dilimler: [
      { id: 'yonetmelik', ad: 'Sosyal Kulüp Yönetmeliği', k: ['kulüp yönetmel', 'kulup yonetmel', 'sosyal kulüp yönetmel'] },
      { id: 'tuzuk', ad: 'Sosyal Kulüp Tüzüğü', k: ['tüzük', 'tüzüğü', 'tuzuk'] },
      { id: 'yillik', ad: 'Sosyal Kulüp Yıllık Çalışma Planı', k: ['kulüp yıllık', 'kulup yillik', 'kulüp plan', 'kulup plan'] },
      { id: 'aylik', ad: 'Sosyal Kulüp Aylık Raporu', k: ['kulüp aylık', 'kulup aylik'] },
      { id: 'liste', ad: 'Sosyal Kulüp Öğrenci Listesi', k: ['üye list', 'kulüp üye', 'kulüp öğrenci', 'kulup ogrenci'] },
      { id: 'toplanti', ad: 'Kulüp Toplantı Tutanakları', k: ['kulüp toplantı', 'kulup toplanti', 'kulüp tutanak'] },
      { id: 'rapor', ad: 'Kulüp dönem ve yıl sonu raporları', ek: true, k: ['kulüp dönem', 'kulüp yıl', 'kulup donem', 'kulup yil'] },
      { id: 'diger', ad: 'Diğer', ek: true, k: [] }] },
    { id: 'mevzuat', no: 'IV', ad: 'Bölüm IV: Yönetmelik - Mevzuat Dosyası', aciklama: '1739, ortaöğretim, kılık kıyafet, sosyal etkinlikler, 657', dilimler: [
      { id: 'kanun1739', ad: '1739 Sayılı Milli Eğitim Temel Kanunu', k: ['1739', 'temel kanun'] },
      { id: 'ortaogretim', ad: 'Ortaöğretim Kurumları Yönetmeliği', k: ['ortaöğretim', 'ortaogretim', 'ortaokul yönetmel', 'okul öncesi'] },
      { id: 'kilik', ad: 'Kılık Kıyafet Yönetmeliği', k: ['kılık', 'kıyafet', 'kilik'] },
      { id: 'sosyal', ad: 'Sosyal Etkinlikler Yönetmeliği', k: ['sosyal etkinlik', 'kulüpler yönetmel'] },
      { id: 'kanun657', ad: '657 Sayılı Devlet Memurları Kanunu', k: ['657', 'devlet memurları', 'devlet memurlari'] },
      { id: 'diger', ad: 'Diğer', ek: true, k: [] }] }
  ];
  function bolum(id) { return BOLUMLER.filter(function (b) { return b.id === id; })[0] || null; }
  function dilim(bid, did) { var b = bolum(bid); return b ? (b.dilimler.filter(function (d) { return d.id === did; })[0] || null) : null; }

  // Dosya adındaki en uzun anahtar kelime kazanır (eski dosyaPlace). sec: 'auto' ya da bölüm id
  function yerlestir(ad, sec) {
    var t = kucuk(ad).replace(/[_\-]+/g, ' '), en = null, puan = 0;
    BOLUMLER.forEach(function (b) {
      if (sec && sec !== 'auto' && b.id !== sec) return;
      b.dilimler.forEach(function (d) { d.k.forEach(function (k) { var kk = k.replace(/[_\-]+/g, ' '); if (t.indexOf(kk) >= 0 && kk.length > puan) { puan = kk.length; en = { bolum: b.id, dilim: d.id }; } }); });
    });
    return en || { bolum: sec && sec !== 'auto' ? sec : 'idari', dilim: 'diger' };
  }

  // Evrak ailesinden üretilen belge nereye düşer
  var AILE_YER = { zumre: ['idari', 'zumre'], sok: ['idari', 'sok'], bep: ['idari', 'bep'], dyk: ['idari', 'dyk'], yillik: ['idari', 'yillik'], aylik: ['idari', 'yillik'],
    nobet: ['rehber', 'nobet'], diger: ['idari', 'diger'],
    // FAZ 10: günlük plan, ölçekler, sınıf listeleri, oturma/seçim, ders programı
    gunluk: ['idari', 'gunluk'], olcek: ['idari', 'proje'], siniflar: ['idari', 'siniflar'], sinifListe: ['rehber', 'liste'], oturma: ['rehber', 'oturma'], secim: ['rehber', 'secim'], program: ['idari', 'program'], belirli: ['idari', 'belirli'], deger: ['idari', 'deger'], yilsonu: ['idari', 'dilekce'] };
  function aileYeri(aile, ad) {
    var t = kucuk(ad).replace(/[_\-]+/g, ' ');
    if (aile === 'rehberlik') return { bolum: 'rehber', dilim: /oturma/.test(t) ? 'oturma' : /seçim|secim/.test(t) ? 'secim' : /nöbet|nobet/.test(t) ? 'nobet' : /veli toplant|veli toplanti|veli/.test(t) ? 'velitop' : /sınıf listesi|sinif listesi/.test(t) ? 'liste' : /tanıma|tanima|gözlem|gozlem/.test(t) ? 'tanima' : /aylık|aylik/.test(t) ? 'aylik' : /plan|sene başı|sene basi/.test(t) ? 'yillik' : /dönem|donem|yıl sonu|yil sonu|faaliyet/.test(t) ? 'donem' : 'diger' };
    if (aile === 'kulup') return { bolum: 'kulup', dilim: /aylık|aylik/.test(t) ? 'aylik' : /dönem|donem|yıl sonu|yil sonu/.test(t) ? 'rapor' : /yönetmel|yonetmel/.test(t) ? 'yonetmelik' : /tüzük|tüzüğ|tuzuk|tuzug/.test(t) ? 'tuzuk' : /toplantı|toplanti|tutanak/.test(t) ? 'toplanti' : /plan|yıllık|yillik/.test(t) ? 'yillik' : /üye|uye|öğrenci list/.test(t) ? 'liste' : 'diger' };
    var y = AILE_YER[aile]; return y ? { bolum: y[0], dilim: y[1] } : yerlestir(ad, 'auto');
  }
  // FAZ 9: kaydın bugünkü yeri. Eski katalogda birleşik olan dilimler (Atatürk/İstiklal/Hitabe, yıllık plan/BEP, oturma/seçim, veli/veli toplantısı,
  // kulüp yönetmelik/tüzük) adına göre ayrılır; artık olmayan dilim bölüm içinde yeniden yerleştirilir. Elle taşınan kayda (elle:true) dokunulmaz.
  var AYRIL = { 'idari/ataturk': ['istiklal', 'hitabe'], 'idari/yillik': ['bep'], 'rehber/oturma': ['secim'], 'rehber/veli': ['velitop'], 'kulup/yonetmelik': ['tuzuk'] };
  function yeriBul(k) {
    var b = bolum(k.bolum); if (!b) return { bolum: k.bolum, dilim: k.dilim };
    if (k.elle) return dilim(k.bolum, k.dilim) ? { bolum: k.bolum, dilim: k.dilim } : { bolum: k.bolum, dilim: 'diger' };
    if (!dilim(k.bolum, k.dilim)) return yerlestir(k.ad || k.dosyaAdi || '', k.bolum);
    var ay = AYRIL[k.bolum + '/' + k.dilim];
    if (ay) {
      if (k.bolum === 'idari' && k.dilim === 'yillik' && k.aile === 'bep') return { bolum: 'idari', dilim: 'bep' };
      var y = yerlestir(k.ad || k.dosyaAdi || '', k.bolum); if (ay.indexOf(y.dilim) >= 0) return y;
    }
    return { bolum: k.bolum, dilim: k.dilim };
  }

  var AYLAR = ['eylül', 'ekim', 'kasım', 'aralık', 'ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos'];
  // Dönem: d1b (1. dönem başı), d1s (1. dönem sonu), d2b, d2s. ay: belgedeki ay adı (aylık raporlarda). tarih: yedek (Date)
  function donemTahmin(ad, ay, tarih) {
    var t = kucuk(ad).replace(/[_\-]+/g, ' ');
    var a = kucuk(ay); if (!a) AYLAR.forEach(function (x) { if (t.indexOf(x) >= 0) a = x; });
    if (/yıl sonu|yil sonu|sene sonu|yaz tatil|ders kesim|2\s*\.?\s*dönem sonu|2\s*\.?\s*donem sonu|ii\.? dönem sonu/.test(t)) return 'd2s';
    if (/2\s*\.?\s*(dönem|donem)\s*(başı|basi)|ii\.? dönem başı|ikinci dönem başı/.test(t)) return 'd2b';
    if (/1\s*\.?\s*(dönem|donem)\s*sonu|i\.? dönem sonu|birinci dönem sonu/.test(t)) return 'd1s';
    if (/dönem sonu|donem sonu/.test(t)) return /\b2\b|ii/.test(t) ? 'd2s' : 'd1s';
    if (/rehberlik\s*\d?\s*(dönem|donem)\s*$/.test(t)) return 'd1s'; // rehberlik-5-donem = 1. dönem sonu raporu
    if (/1\s*\.?\s*(dönem|donem)\s*(başı|basi)|sene başı|sene basi|yıl başı|dönem başı|donem basi|yıllık plan|yillik plan|çalışma plan|calisma plan|yönetmelik|tüzük/.test(t)) return 'd1b';
    if (a) { var i = AYLAR.indexOf(a); if (i >= 0) return i <= 4 ? 'd1s' : 'd2s'; }
    if (/\bplan/.test(t)) return 'd1b'; // çalışma faaliyet planı, BEP planı
    if (/2\s*\.?\s*(dönem|donem)/.test(t)) return 'd2s';
    if (/1\s*\.?\s*(dönem|donem)/.test(t)) return 'd1s';
    var d = tarih instanceof Date ? tarih : (tarih ? new Date(tarih) : null);
    if (d && !isNaN(d)) { var m = d.getMonth() + 1; return m >= 8 && m <= 10 ? 'd1b' : (m >= 11 || m === 1) ? 'd1s' : m <= 3 ? 'd2b' : 'd2s'; }
    return '';
  }
  var DONEMLER = [
    { id: 'd1b', ad: '1. dönem başı', aciklama: 'Yıllık plan, zümre, ŞÖK, rehberlik planı, kulüp' },
    { id: 'd1s', ad: '1. dönem sonu', aciklama: 'Dönem sonu raporları, BEP, DYK, sınav raporları' },
    { id: 'd2b', ad: '2. dönem başı', aciklama: 'II. dönem ŞÖK ve zümre' },
    { id: 'd2s', ad: '2. dönem sonu', aciklama: 'Yıl sonu raporları, dilekçeler, BEP, DYK, sınav raporları' }];
  function donem(id) { return DONEMLER.filter(function (d) { return d.id === id; })[0] || null; }

  // Belgenin İdari İşlemler'deki bandı (eski openIdariTerm bantları)
  var BANT = { 'idari/takvim': 'İş takvimi', 'idari/yillik': 'Yıllık planlar', 'idari/bep': 'BEP', 'idari/zumre': 'Zümre', 'idari/ilzumre': 'Zümre', 'idari/sok': 'ŞÖK', 'idari/dyk': 'DYK', 'idari/sinav': 'Sınav raporları (EBA)', 'idari/proje': 'Ölçekler',
    'idari/gunluk': 'Günlük planlar', 'idari/dilekce': 'Dilekçe ve raporlar', 'rehber/yillik': 'Sınıf rehberlik', 'rehber/aylik': 'Sınıf rehberlik', 'rehber/donem': 'Sınıf rehberlik',
    'rehber/oturma': 'Sınıf rehberlik', 'rehber/secim': 'Sınıf rehberlik', 'rehber/velitop': 'Sınıf rehberlik',
    'rehber/nobet': 'Nöbet listeleri', 'kulup/yonetmelik': 'Kulüp', 'kulup/tuzuk': 'Kulüp', 'kulup/yillik': 'Kulüp', 'kulup/aylik': 'Kulüp', 'kulup/rapor': 'Kulüp', 'kulup/liste': 'Kulüp', 'kulup/toplanti': 'Kulüp' };
  var BANT_SIRA = ['İş takvimi', 'Yıllık planlar', 'BEP', 'Zümre', 'ŞÖK', 'Sınıf rehberlik', 'Kulüp', 'DYK', 'Sınav raporları (EBA)', 'Ölçekler', 'Günlük planlar', 'Nöbet listeleri', 'Dilekçe ve raporlar', 'Diğer'];
  function bant(k) { var y = yeriBul(k); return BANT[y.bolum + '/' + y.dilim] || 'Diğer'; }

  /* İdareye verilen belgeler: kullanıcının dönem listeleri. Yalnız bu maddeler, bu sırayla. [yer, başlık, ek koşul] */
  function belgeAdi(k) { return kucuk((k.ad || '') + ' ' + (k.sablonAd || '')); }
  function ocak(k) { return aySira(k.ad) === 4; }
  function haziran(k) { return aySira(k.ad) === 9; }
  function dykRapor(k) { return planDegil(k) && !/aylık|aylik/.test(belgeAdi(k)); }
  /* sistemde üretilmeyen, yüklenen yıl sonu evrakı: adından tanınır */
  var DERS_KESIM = /ders\s*kesim/, YAZILI_TESLIM = /(yaz[ıi]l[ıi]|s[ıi]nav)[^.]*teslim/, YAZ_TATILI = /yaz\s*tatil/;
  function adla(re) { return function (k) { return re.test(belgeAdi(k)); }; }
  function planDegil(k) { return !/plan/.test(belgeAdi(k)); }
  var IDARI = {
    d1b: [['idari/takvim', 'İş takvimi'], ['idari/yillik', 'Yıllık planlar'], ['kulup/yonetmelik', 'Kulüp yönetmeliği'], ['idari/sok', 'Sınıf ŞÖK'], ['idari/zumre', 'Zümre tutanağı'], ['idari/ilzumre', 'İlçe zümre tutanağı'], ['idari/bep', 'BEP planları', function (k) { return !planDegil(k); }]],
    d1s: [['kulup/aylik', 'Kulüp Ocak aylık raporu', ocak], ['kulup/rapor', 'Kulüp dönem sonu faaliyet raporu'], ['idari/proje', 'Ders içi etkinlik / proje ölçekleri'], ['rehber/aylik', 'Sınıf Ocak aylık faaliyet raporu', ocak],
      ['rehber/donem', 'Sınıf dönem sonu raporu'], ['idari/bep', 'BEP değerlendirme raporları', planDegil], ['idari/dyk', 'DYK dönem sonu raporları', dykRapor]],
    d2b: [['idari/sok', '2. dönem başı ŞÖK'], ['idari/zumre', '2. dönem başı zümre']],
    d2s: [['kulup/aylik', 'Kulüp Haziran aylık raporu', haziran], ['kulup/rapor', 'Kulüp yıllık faaliyet raporu'], ['idari/proje', '2. dönem ders içi katılım / proje ölçekleri'], ['idari/zumre', 'Zümre yıl sonu raporu'],
      ['rehber/aylik', 'Sınıf Haziran aylık faaliyet raporu', haziran], ['rehber/donem', 'Sınıf yıl sonu faaliyet raporu'], ['idari/bep', '2. dönem BEP değerlendirme raporları', planDegil],
      ['idari/*', 'Ders kesim raporu', adla(DERS_KESIM)], ['idari/*', 'Yazılı teslim tutanağı', adla(YAZILI_TESLIM)], ['idari/*', 'Yaz tatili dilekçesi', adla(YAZ_TATILI)], ['idari/dyk', 'DYK yıllık raporu', dykRapor]]
  };
  function maddeNo(k, did) { var y = yeriBul(k), t = y.bolum + '/' + y.dilim, n = -1; IDARI[did].forEach(function (x, i) { if (n < 0 && (x[0] === t || x[0] === y.bolum + '/*') && (!x[2] || x[2](k))) n = i; }); return n; }
  /* Eski şablon formundan kalan zümre/ŞÖK belgeleri: yeni kartlar bunları göstermiyor, İdari ve Öğretmen Dosyası'nda da görünmez;
     Evrak > Zümre / ŞÖK sayfasındaki "Eski belgeler" bölümünde durur, oradan silinir. */
  function eskiToplanti(k) { return k.tur === 'uretilen' && (k.aile === 'zumre' || k.aile === 'sok') && !/^(1\. Dönem Başı|2\. Dönem Başı|Sene Sonu) (Zümre|ŞÖK) Toplantısı/.test(String(k.sablonAd || '')); }
  /* Belgenin İdari İşlemler'deki dönemi. İş takvimi her zaman 1. dönem başı; ölçeklerin dönemi indirildiği tarihten gelir, dönem sonunda verilir. */
  function idariDonemi(k, t) {
    if (t === 'idari/takvim') return 'd1b';
    if (t === 'idari/proje') return k.donem === 'd1b' ? 'd1s' : k.donem === 'd2b' ? 'd2s' : k.donem;
    var a = belgeAdi(k); if (k.bolum === 'idari' && (DERS_KESIM.test(a) || YAZ_TATILI.test(a) || (YAZILI_TESLIM.test(a) && !/1\s*\.?\s*dönem/.test(a)))) return 'd2s';
    return k.donem || (t === 'idari/ilzumre' ? 'd1b' : '');
  }
  /* İdari İşlemler'in dönem listesine girer mi? Mevzuat dönem dışı; günlük planlar idareye verilmez. */
  function donemde(k, did) {
    var y = yeriBul(k);
    if (idariDonemi(k, y.bolum + '/' + y.dilim) !== did || k.bolum === 'mevzuat' || k.aile === 'gunluk' || y.dilim === 'gunluk' || eskiToplanti(k)) return false;
    return !IDARI[did] || maddeNo(k, did) >= 0;
  }
  // İdari İşlemler: bir dönemin belgeleri (IDARI listesi olan dönemde numaralı maddeler, tum: boş olanlar da; diğerlerinde bantlar)
  function donemListesi(kayitlar, did, tum) {
    var L = kayitlar.filter(function (k) { return donemde(k, did); });
    if (IDARI[did]) return IDARI[did].map(function (x, i) { return { bant: x[1], no: i + 1, kayitlar: sirala(L.filter(function (k) { return maddeNo(k, did) === i; })) }; }).filter(function (g) { return tum || g.kayitlar.length; });
    var g = {}; L.forEach(function (k) { var b = bant(k); (g[b] = g[b] || []).push(k); });
    return BANT_SIRA.filter(function (b) { return g[b]; }).map(function (b) { return { bant: b, kayitlar: sirala(g[b]) }; });
  }
  // Öğretmen dosyası: bölümün dilimleri
  // FAZ 9: tum=true → içindekilerin bütün maddeleri (boş olanlar da, numaralı), ek maddeler yalnız belge varsa
  function bolumListesi(kayitlar, bid, tum) {
    var b = bolum(bid); if (!b) return [];
    var n = 0;
    return b.dilimler.map(function (d) { return { dilim: d, sira: d.ek ? 0 : ++n, kayitlar: sirala(kayitlar.filter(function (k) { if (k.bolum !== bid || eskiToplanti(k)) return false; return yeriBul(k).dilim === d.id; })) }; })
      .filter(function (x) { return x.kayitlar.length || (tum && !x.dilim.ek); });
  }
  function sinifNo(s) { var m = /(\d+)\s*\/?\s*([A-ZÇĞİÖŞÜ])?/i.exec(String(s || '')); return m ? (+m[1]) * 100 + (m[2] ? m[2].toLocaleUpperCase('tr-TR').charCodeAt(0) % 100 : 0) : 9999; }
  function basNo(ad) { var m = /^\s*(\d{1,2})\s*[.\-]/.exec(String(ad || '')); return m ? +m[1] : 1000; }
  /* Sıra: yüklenen belgede baştaki numara → sınıf/şube → bölümdeki madde → eğitim yılı sırası (Eylül … Haziran) → ad (2. hafta, 10. haftadan önce) */
  function aySira(ad) {
    var t = kucuk(ad), i = -1;
    t.split(/[^a-zçğıöşü]+/).some(function (w) { i = AYLAR.indexOf(w); return i >= 0; });
    if (i >= 0) return i;
    if (/y[ıi]l sonu|2\s*\.?\s*dönem sonu/.test(t)) return 20;
    if (/dönem sonu|1\s*\.?\s*dönem raporu/.test(t)) return 4.5;
    if (/2\s*\.?\s*dönem/.test(t)) return 4.7;
    return -1;
  }
  function anahtar(k) {
    var ad = String(k.ad || ''), ur = k.tur === 'uretilen', s = k.sinif || ((/^\s*(\d\s*[\/-]\s*[A-ZÇĞİÖŞÜ])(?![a-zçğıöşü])/.exec(ad) || /^\s*(\d)\s*\.?\s*s[ıi]n[ıi]f/i.exec(ad) || [])[1] || '');
    var y = yeriBul(k), b = bolum(y.bolum), d = -1; if (b) b.dilimler.forEach(function (x, i) { if (x.id === y.dilim) d = i; });
    return { k: k, no: ur ? 1000 : basNo(ad), sinif: sinifNo(String(s).replace(/\s*-\s*/, '/')), dilim: d, ay: aySira(ad), ad: ad, zaman: String(k.zaman || '') };
  }
  function sirala(l) {
    return l.map(anahtar).sort(function (a, b) { return a.no - b.no || a.sinif - b.sinif || a.dilim - b.dilim || a.ay - b.ay || a.ad.localeCompare(b.ad, 'tr', { numeric: true }) || a.zaman.localeCompare(b.zaman); }).map(function (x) { return x.k; });
  }

  // EBA sınav raporu: ad ve yer
  function ebaKayit(o) {
    var sinif = String(o.sinif || '').replace(/\s+/g, ''), donemNo = +o.donem === 2 ? 2 : 1, sinav = +o.sinav === 2 ? 2 : 1;
    return { tur: 'eba', bolum: 'idari', dilim: 'sinav', donem: donemNo === 1 ? 'd1s' : 'd2s', sinif: sinif, ders: o.ders || '', sinav: donemNo + '-' + sinav,
      ad: sinif + ' ' + (o.ders || '') + ' ' + donemNo + '. dönem ' + sinav + '. sınav raporu' };
  }
  // Aynı belge yeniden üretilince yenisi eskisinin yerine geçer
  function ayniMi(a, b) {
    if (a.tur !== b.tur) return false;
    if (a.tur === 'eba') return a.sinif === b.sinif && a.ders === b.ders && a.sinav === b.sinav;
    if (a.tur === 'uretilen' && a.aile === 'siniflar' && b.aile === 'siniflar') return true; // "dersine girilen sınıflar" tek güncel liste (şube sayısı adda değişse de)
    if (a.tur === 'uretilen') return a.ad === b.ad;
    return false;
  }
  function boyutYaz(n) { n = +n || 0; return n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
  var SINIR = 8 * 1024 * 1024; // eski sitedeki gibi 8 MB

  F.dosya = { BOLUMLER: BOLUMLER, DONEMLER: DONEMLER, SINIR: SINIR, bolum: bolum, dilim: dilim, donem: donem, yerlestir: yerlestir, aileYeri: aileYeri, donemTahmin: donemTahmin,
    bant: bant, yeriBul: yeriBul, donemListesi: donemListesi, bolumListesi: bolumListesi, sirala: sirala, donemde: donemde, eskiToplanti: eskiToplanti, ebaKayit: ebaKayit, ayniMi: ayniMi, boyutYaz: boyutYaz };
})(typeof window !== 'undefined' ? window : globalThis);
