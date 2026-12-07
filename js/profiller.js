/* Ders türüne göre e-okul ekranları. col = yapıştırılan tablodaki sütun sırası (0 = Okul No),
   row 0 = öğrencinin ilk satırı, row 1 = ikinci satırı (Excel'de her öğrenci 2 satır). */
(function (root) {
  var P = {
    fen: {
      ad: 'Fen Bilimleri ve diğer dersler',
      baslik: 'E-OKUL NOT YAPIŞTIRMA SAYFASIDIR.',
      alanlar: [
        { id: 's1', ad: '1.Sınav', col: 2 }, { id: 's2', ad: '2.Sınav', col: 3 },
        { id: 'p1', ad: '1.Proje', col: 4 }, { id: 'p2', ad: '2.Proje', col: 5 },
        { id: 'd1', ad: '1.Ders Et.Kat', col: 6 }, { id: 'd2', ad: '2.Ders Et.Kat', col: 7 }, { id: 'd3', ad: '3.Ders Et.Kat', col: 8 }
      ],
      olcekler: [
        { alan: 'p1', tur: 'proje', baslik: '1.PROJE NOTU DEĞERLENDİRME ÖLÇEĞİ', ad: '1. Proje' },
        { alan: 'p2', tur: 'proje', baslik: '2.PROJE NOTU DEĞERLENDİRME ÖLÇEĞİ', ad: '2. Proje' },
        { alan: 'd1', tur: 'dersici', baslik: '1.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '1. Ders içi' },
        { alan: 'd2', tur: 'dersici', baslik: '2.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '2. Ders içi' },
        { alan: 'd3', tur: 'dersici', baslik: '3.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '3. Ders içi' }
      ]
    },
    dil: {
      ad: 'Dil dersleri (Türkçe, İngilizce, Arapça...)',
      baslik: 'TÜRKÇE, İNGİLİZCE, ARAPÇA GİBİ DİL DERSLERİNE AİT E-OKUL NOT AKTARIM SAYFASIDIR.',
      alanlar: [
        { id: 's1', ad: '1.Sınav', col: 2 }, { id: 'din1', ad: '1.Dinleme', col: 3, row: 1 }, { id: 'kon1', ad: '1.Konuşma', col: 4, row: 1 },
        { id: 's2', ad: '2.Sınav', col: 6 }, { id: 'din2', ad: '2.Dinleme', col: 7, row: 1 }, { id: 'kon2', ad: '2.Konuşma', col: 8, row: 1 },
        { id: 'p1', ad: '1.Proje', col: 10 }, { id: 'p2', ad: '2.Proje', col: 11 },
        { id: 'd1', ad: '1.Ders Et.Kat', col: 12 }, { id: 'd2', ad: '2.Ders Et.Kat', col: 13 }, { id: 'd3', ad: '3.Ders Et.Kat', col: 14 }
      ],
      olcekler: [
        { alan: 'p1', tur: 'proje', baslik: '1.PROJE NOTU DEĞERLENDİRME ÖLÇEĞİ', ad: '1. Proje' },
        { alan: 'p2', tur: 'proje', baslik: '2.PROJE NOTU DEĞERLENDİRME ÖLÇEĞİ', ad: '2. Proje' },
        { alan: 'd1', tur: 'dersici', baslik: '1.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '1. Ders içi' },
        { alan: 'd2', tur: 'dersici', baslik: '2.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '2. Ders içi' },
        { alan: 'd3', tur: 'dersici', baslik: '3.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '3. Ders içi' },
        { alan: 'din1', tur: 'dinleme', baslik: '1. DİNLEME SINAVI ÖLÇEĞİ', ad: '1. Dinleme', notBaslik: '1. DİNLEME SINAVI NOTU' },
        { alan: 'din2', tur: 'dinleme', baslik: '2. DİNLEME SINAVI ÖLÇEĞİ', ad: '2. Dinleme', notBaslik: '2. DİNLEME SINAVI NOTU' },
        { alan: 'kon1', tur: 'konusma', baslik: '1. KONUŞMA SINAVI ÖLÇEĞİ', ad: '1. Konuşma', notBaslik: '1. KONUŞMA SINAVI NOTU' },
        { alan: 'kon2', tur: 'konusma', baslik: '2. KONUŞMA SINAVI ÖLÇEĞİ', ad: '2. Konuşma', notBaslik: '2. KONUŞMA SINAVI NOTU' }
      ]
    },
    din: {
      ad: 'Din Kültürü ve Ahlak Bilgisi',
      baslik: 'DİN KÜLTÜRÜ VE AHLAK BİLGİSİ DERSİ E-OKUL NOT AKTARIM SAYFASIDIR.',
      alanlar: [
        { id: 's1', ad: '1.Sınav', col: 2 }, { id: 's2', ad: '2.Sınav', col: 3 },
        { id: 'p1', ad: '1.Proje', col: 4 }, { id: 'p2', ad: '2.Proje', col: 5 },
        { id: 'd1', ad: '1.Ders Et.Kat', col: 6 }, { id: 'd2', ad: '2.Ders Et.Kat', col: 7 }, { id: 'd3', ad: '3.Ders Et.Kat', col: 8 }
      ],
      olcekler: [
        { alan: 'p1', tur: 'proje', baslik: '1.PROJE NOTU DEĞERLENDİRME ÖLÇEĞİ', ad: '1. Proje' },
        { alan: 'p2', tur: 'proje', baslik: '2.PROJE NOTU DEĞERLENDİRME ÖLÇEĞİ', ad: '2. Proje' },
        { alan: 'd1', tur: 'dersici', baslik: '1.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '1. Ders içi' },
        { alan: 'd2', tur: 'dersici', baslik: '2.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '2. Ders içi' },
        { alan: 'd3', tur: 'dersici', baslik: '3.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '3. Ders içi' }
      ]
    },
    gorsel: {
      ad: 'Görsel Sanatlar',
      baslik: 'GÖRSEL SANATLAR DERSİ E-OKUL VERİ GİRİŞİ SAYFASIDIR.',
      alanlar: [
        { id: 'urun', ad: 'Öğrenci Ürün Dosyası', col: 2 }, { id: 'p1', ad: '1.Proje', col: 3 }, { id: 'p2', ad: '2.Proje', col: 4 },
        { id: 'd1', ad: '1.Ders Et.Kat', col: 5 }, { id: 'd2', ad: '2.Ders Et.Kat', col: 6 }, { id: 'd3', ad: '3.Ders Et.Kat', col: 7 }
      ],
      olcekler: [
        { alan: 'd1', tur: 'dersici', baslik: '1.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '1. Ders içi' },
        { alan: 'd2', tur: 'dersici', baslik: '2.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '2. Ders içi' }
      ]
    },
    tekno: {
      ad: 'Teknoloji Tasarım (7. sınıf)',
      baslik: 'TEKNOLOJİ TASARIM DERSİ E-OKUL VERİ GİRİŞİ SAYFASIDIR.',
      alanlar: [
        { id: 'e1', ad: '1.Değerlendirme', col: 2 }, { id: 'e2', ad: '2.Değerlendirme', col: 3 },
        { id: 'd1', ad: '1.Ders Et.Kat', col: 4 }, { id: 'd2', ad: '2.Ders Et.Kat', col: 5 }, { id: 'd3', ad: '3.Ders Et.Kat', col: 6 }
      ],
      olcekler: [
        { alan: 'd1', tur: 'dersici', baslik: '1.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '1. Ders içi' },
        { alan: 'd2', tur: 'dersici', baslik: '2.DERS İÇİ KATILIM ÖLÇEĞİ', ad: '2. Ders içi' }
      ]
    }
  };
  // Ana sayfadaki 18 ders karosu. profil = hangi e-okul ekranı ve ölçek seti kullanılır.
  var DERSLER = [
    { id: 'arapca', ad: 'ARAPÇA', profil: 'dil', renk: '#e11d1d' }, { id: 'beden', ad: 'BEDEN EĞİTİMİ', profil: 'fen', renk: '#ea4a0c' },
    { id: 'bilisim', ad: 'BİLİŞİM TEKNOLOJİLERİ', profil: 'fen', renk: '#f97316' }, { id: 'din', ad: 'DİN KÜLTÜRÜ', profil: 'din', renk: '#f59e0b' },
    { id: 'fen', ad: 'FEN BİLİMLERİ', profil: 'fen', renk: '#eab308' }, { id: 'gorsel', ad: 'GÖRSEL SANATLAR', profil: 'gorsel', renk: '#a3c614' },
    { id: 'ingilizce', ad: 'İNGİLİZCE', profil: 'dil', renk: '#1d4ed8' }, { id: 'inkilap', ad: 'T.C. İNKILAP TARİHİ VE ATATÜRKÇÜLÜK', profil: 'fen', renk: '#0891b2' },
    { id: 'kuran', ad: "KUR'AN-I KERİM", profil: 'fen', renk: '#14b8a6' }, { id: 'mat', ad: 'MATEMATİK', profil: 'fen', renk: '#10b981' },
    { id: 'muzik', ad: 'MÜZİK', profil: 'fen', renk: '#16a34a' }, { id: 'peygamber', ad: 'PEYGAMBERİMİZİN HAYATI', profil: 'fen', renk: '#65a30d' },
    { id: 'sosyal', ad: 'SOSYAL BİLGİLER', profil: 'fen', renk: '#4f46e5' }, { id: 'tekno', ad: 'TEKNOLOJİ TASARIM', profil: 'tekno', renk: '#7c3aed' },
    { id: 'tdb', ad: 'TEMEL DİNİ BİLGİLER', profil: 'fen', renk: '#c026d3' }, { id: 'turkce', ad: 'TÜRKÇE', profil: 'dil', renk: '#d946ef' },
    { id: 'yabanci', ad: 'YABANCI DİL', profil: 'dil', renk: '#e11d74' }, { id: 'diger', ad: 'DİĞER DERSLER', profil: 'fen', renk: '#be123c' }
  ];
  function sade(x) { return String(x || '').toLocaleLowerCase('tr').replace(/[âä]/g, 'a').replace(/[îı]/g, 'i').replace(/[ûü]/g, 'u').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  // teachers.subject metninden ders karosunu bulur ("Fen", "Fen Bilimleri", "Yabancı Dil (İngilizce)" ...)
  function dersBul(metin) {
    var t = sade(metin); if (!t) return null;
    var kural = [['arapca', /arap/], ['beden', /beden/], ['bilisim', /bilisim/], ['din', /din kulturu|ahlak/], ['tdb', /temel dini/], ['kuran', /kur an|kuran/], ['peygamber', /peygamber/],
      ['fen', /^fen\b/], ['gorsel', /gorsel/], ['inkilap', /inkilap|ataturk/], ['ingilizce', /ingiliz/], ['mat', /matematik/], ['muzik', /muzik/], ['sosyal', /sosyal/],
      ['tekno', /teknoloji tasar/], ['turkce', /turkce/], ['yabanci', /yabanci dil/]];
    for (var i = 0; i < kural.length; i++) if (kural[i][1].test(t)) return kural[i][0];
    return 'diger';
  }
  root.FEN = root.FEN || {};
  root.FEN.PROFILLER = P; root.FEN.DERSLER = DERSLER; root.FEN.dersBul = dersBul;
  if (typeof module !== 'undefined' && module.exports) { module.exports = P; module.exports.DERSLER = DERSLER; module.exports.dersBul = dersBul; }
})(typeof window !== 'undefined' ? window : globalThis);
