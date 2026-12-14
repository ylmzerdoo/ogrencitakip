/* Belirli Gün ve Haftalar (FEN.belirliGun): Evrak > Belirli Gün ve Haftalar kartı.
   Liste: Öğretmen Dosyası'ndaki MEB çizelgesi (70 gün/hafta). Seçilen gün için belge KODDAN kurulur (toplanti.js blokları →
   Word + aynı sayfalamayla PDF): 1) müdürlüğe dilekçe + program akışı + UYGUNDUR, 2) kapak, 3) sunucu metni (akıştaki her madde
   için davet / teşekkür cümleleri), 4) günün anlam ve önemi konuşması (yazıldıysa), 5) şiir ve yazılar (yazıldıysa), 6) pano başlığı (A4 yatay).
   Akış satırı: "Şiir (Bu Vatan Kimin?) - 6/A Ali Can"  →  tür, başlık, sınıf, öğrenci. Kayıt: Öğretmen Dosyası (aile 'belirli'). */
(function (root) {
  var F = root.FEN = root.FEN || {};
  function T() { return F.toplanti; }
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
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

  /* "Şiir (Bu Vatan Kimin?) - 6/A Ali Can" → {tur:'Şiir', baslik:'Bu Vatan Kimin?', sinif:'6/A', ogrenci:'Ali Can'} */
  function akisCoz(satir) {
    var s = bos(String(satir).replace(/^\s*\d+\s*[-.)]\s*/, '')); if (!s) return null;
    var kisi = '', m = /\s[-–]\s(.+)$/.exec(s); if (m) { kisi = bos(m[1]); s = bos(s.slice(0, m.index)); }
    var bas = '', p = /\(([^)]*)\)\s*$/.exec(s); if (p) { bas = bos(p[1]); s = bos(s.slice(0, p.index)); }
    var sinif = '', k = /^(\d{1,2}\s*[\/-]?\s*[A-ZÇĞİÖŞÜ])\s+(.+)$/i.exec(kisi); if (k && /\d/.test(k[1])) { sinif = k[1].replace(/\s+/g, '').replace('-', '/'); kisi = bos(k[2]); }
    return { tur: s, baslik: bas, sinif: sinif, ogrenci: kisi, ham: bos(satir) };
  }
  function turTanı(t) {
    var u = UP(t);
    if (/SAYGI|İSTİKLAL|ISTIKLAL/.test(u)) return 'acilis';
    if (/ANLAM|KONUŞMA/.test(u)) return 'konusma';
    if (/KAPANIŞ|KAPANIS/.test(u)) return 'kapanis';
    if (/ŞİİR|SIIR/.test(u)) return 'siir';
    if (/GÜZEL SÖZ|SÖZLER/.test(u)) return 'soz';
    if (/YAZI|KOMPOZİSYON|MAKALE|HİKAYE|HİKÂYE|ÖYKÜ|ANI/.test(u)) return 'yazi';
    if (/SUNU|SLAYT|SUNUM/.test(u)) return 'sunu';
    if (/DANS|GÖSTERİ|KORO|ŞARKI|MÜZİK|TÜRKÜ|MARŞ/.test(u)) return 'gosteri';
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

  /* D: {okul, yil, mudur, tarih (program), dilekceTarihi, saat ('5. ders' | '10.30'), yer, hazirlayanlar:[ 'Ad SOYAD - Branş' ], akis:[satır], konusma (metin), konusmaci, metinler (şiir/yazı metni), pano (metin), parcalar:{dilekce,kapak,sunucu,pano}} */
  function bloklar(gun, D) {
    D = D || {}; var P = T().P, H = T().H, butun = T().butun, G = T().SAYFA.icGen, B = [], eksik = [], uyari = [];
    [['okul', 'Okul adı'], ['mudur', 'Okul müdürü'], ['tarih', 'Program tarihi']].forEach(function (k) { if (!bos(D[k[0]])) eksik.push(k[1]); });
    var hz = (D.hazirlayanlar || []).map(bos).filter(Boolean); if (!hz.length) eksik.push('Hazırlayan öğretmen');
    if (!gun) eksik.push('Belirli gün');
    if (eksik.length) return { bloklar: [], eksik: eksik, uyari: uyari };
    var parca = Object.assign({ dilekce: true, kapak: true, sunucu: true, pano: true }, D.parcalar || {});
    var ad = bos(D.ad || gun.ad), adU = UP(ad), okulU = UP(D.okul), prog = ad + (/program/i.test(ad) ? '' : ' Programı');
    var akis = (D.akis && D.akis.length ? D.akis : AKIS_VARSAYILAN).map(akisCoz).filter(Boolean);
    var kisiler = hz.map(function (s) { var i = s.search(/\s[-–]\s/); return i > 0 ? { ad: bos(s.slice(0, i)), brans: bos(s.slice(i + 3)) } : { ad: s, brans: '' }; });
    function imzalar(o) {
      var n = kisiler.length, sut = Math.min(n, 3), w = G / sut, satir = [];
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
      B.push(P(tarihYaz(D.dilekceTarihi || D.tarih), { hiza: 'sag', sonra: 4 }));
      B.push(imzalar());
      B.push(P('PROGRAM AKIŞI', { hiza: 'sol', b: true, once: 18, sonra: 6, birlikte: true }));
      akis.forEach(function (a, i) { B.push(P(a.tur + (a.baslik ? ' (' + a.baslik + ')' : '') + (a.ogrenci ? ' – ' + (a.sinif ? a.sinif + ' ' : '') + a.ogrenci : ''), { asili: { no: (i + 1) + '.', gen: 21.3 }, sonra: 2, satirBirlikte: true })); });
      B = B.concat(butun([P('UYGUNDUR', { hiza: 'orta', b: true, once: 24 }), P(tarihYaz(D.dilekceTarihi || D.tarih), { hiza: 'orta' }), P(bos(D.mudur), { hiza: 'orta', once: 12 }), P('Okul Müdürü', { hiza: 'orta', b: true })]));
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
      B.push(P(adU + ' PROGRAMI', { hiza: 'orta', b: true, sonra: 14 }));
      B.push(P('Sayın müdürüm, değerli öğretmenlerim, sevgili öğrenci arkadaşlarım,', { sonra: 6 }));
      B.push(P('Bugün burada ' + ad + ' programı için toplanmış bulunmaktayız.', { ilk: 35.4, sonra: 6 }));
      var hiz = akis.length;
      akis.forEach(function (a) {
        var tur = turTanı(a.tur), kim = a.ogrenci ? (a.sinif ? a.sinif + ' sınıfından ' : '') + ekli(a.ogrenci, 'i') : (/^(siir|yazi|soz|sunu)$/.test(tur) ? '……. sınıfından ' + NOK + '’i' : '');
        if (tur === 'acilis') { B.push(P('Şimdi sizleri, başta Türkiye Cumhuriyeti’nin kurucusu Gazi Mustafa Kemal ATATÜRK ve silah arkadaşları olmak üzere, vatanımızın bağımsızlığı ve birliği uğruna canlarını feda eden aziz şehitlerimiz için bir dakikalık saygı duruşuna, ardından İstiklal Marşı’mızı okumaya davet ediyorum.', { ilk: 35.4, sonra: 10 })); return; }
        if (tur === 'kapanis') { B.push(P('Programımız burada sona ermiştir. Katılımınız ve bizi dinlediğiniz için teşekkür ederiz.', { ilk: 35.4, once: 4, sonra: 6 })); return; }
        if (tur === 'konusma') {
          var kon = bos(a.ogrenci || D.konusmaci);
          B.push(P('Günün anlam ve önemini belirten konuşmayı yapmak üzere ' + (kon ? (a.sinif ? a.sinif + ' sınıfından ' : '') + ekli(kon, 'i') : NOK + '’i') + ' kürsüye davet ediyorum.', { ilk: 35.4, sonra: 3, birlikte: true }));
          B.push(P('*** ' + (kon ? ekli(kon, 'e') : NOK + '’e') + ' teşekkür ediyoruz.', { ilk: 35.4, sonra: 10 })); return;
        }
        var bas = a.baslik ? '“' + UP(a.baslik) + '” ' : '';
        if (tur === 'video') B.push(P(bas ? bas + 'adlı videoyu izliyoruz.' : 'Şimdi hazırladığımız videoyu izliyoruz.', { ilk: 35.4, sonra: 10 }));
        else {
          var fiil = FIIL[tur] || FIIL.diger; if (!bas) fiil = fiil.replace(/^(adlı|konulu) /, '');
          if (!kim) { kim = 'öğrencilerimizi'; fiil = fiil.replace(/ması$/, 'maları'); }
          B.push(P(kim + ' ' + bas + fiil + ' için ' + (/^(siir|yazi|soz)$/.test(tur) ? 'kürsüye' : 'sahneye') + ' davet ediyorum.', { ilk: 35.4, sonra: 3, birlikte: true }));
          B.push(P('*** ' + (kim === 'öğrencilerimizi' ? 'Arkadaşlarımıza' : 'Arkadaşımıza') + ' teşekkür ediyoruz.', { ilk: 35.4, sonra: 10 }));
        }
      });
      if (!akis.some(function (a) { return turTanı(a.tur) === 'kapanis'; })) B.push(P('Programımız burada sona ermiştir. Katılımınız için teşekkür ederiz.', { ilk: 35.4, once: 4 }));
      void hiz;
    }
    var kon = String(D.konusma || '').split(/\n\s*\n|\r?\n/).map(bos).filter(Boolean);
    if (kon.length) {
      B.push(sayfa(P('GÜNÜN ANLAM VE ÖNEMİNİ BELİRTEN KONUŞMA', { hiza: 'orta', b: true, sonra: 12 })));
      B.push(P('Değerli Öğretmenlerim, Sevgili Arkadaşlar!', { sonra: 6 }));
      kon.forEach(function (s) { B.push(P(s, { ilk: 35.4, sonra: 6 })); });
    }
    var met = String(D.metinler || '').replace(/\r/g, '');
    if (bos(met)) {
      B.push(sayfa(P('ŞİİR VE YAZILAR', { hiza: 'orta', b: true, sonra: 12 })));
      met.split(/\n{2,}/).forEach(function (blok) {
        var sat = blok.split('\n').map(function (s) { return s.replace(/\s+$/, ''); }).filter(function (s) { return bos(s); }); if (!sat.length) return;
        var baslikMi = sat.length > 1 && sat[0] === UP(sat[0]) && /[A-ZÇĞİÖŞÜ]/.test(sat[0]);
        if (baslikMi) { B.push(P(bos(sat[0]), { hiza: 'orta', b: true, once: 10, sonra: 4, birlikte: true })); sat = sat.slice(1); }
        sat.forEach(function (s, i) { B.push(P(bos(s), { hiza: 'sol', sol: 60, sonra: i === sat.length - 1 ? 8 : 0, satirBirlikte: true })); });
      });
    }
    if (parca.pano) {
      var pb = P(adU, { hiza: 'orta', b: true, boy: adU.length > 40 ? 40 : 54, once: 90, sonra: 24, bolum: 'yatay' }); sayfa(pb); B.push(pb);
      B.push(P(gun.tarih && /\d/.test(gun.tarih) ? UP(gun.tarih) : uzunTarih(D.tarih).replace(/\s\S+$/, ''), { hiza: 'orta', b: true, boy: 28, sonra: 24 }));
      String(D.pano || '').split(/\n+/).map(bos).filter(Boolean).forEach(function (s) { B.push(P(s, { hiza: 'orta', boy: 22, sonra: 8 })); });
    }
    if (!B.length) eksik.push('En az bir bölüm');
    if (akis.some(function (a) { return /^(siir|yazi|soz|sunu|gosteri|drama)$/.test(turTanı(a.tur)) && !a.ogrenci; })) uyari.push('Akıştaki bazı maddelerde öğrenci adı yok: sunucu metninde noktalı yer bırakıldı ("Şiir (Başlık) - 6/A Ali Can" biçiminde yazabilirsin).');
    return { bloklar: B, eksik: eksik, uyari: uyari };
  }

  /* ---------- ekran ---------- */
  var app, S, BEN, KEY = 'fen_belirli_v1';
  function $(id) { return document.getElementById(id); }
  function hafiza() { try { return JSON.parse(localStorage.getItem((root.FEN_TEST ? 'test_' : '') + KEY)) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem((root.FEN_TEST ? 'test_' : '') + KEY, JSON.stringify(h)); } catch (e) {} }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function indirBayt(b, ad) { var u = URL.createObjectURL(new Blob([b])), a = document.createElement('a'); a.href = u; a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function render(el, ctx, args) {
    app = el; S = ctx.S; BEN = ctx.BEN;
    if (args[0]) return formEkrani(bul(args[0]));
    var buAy = new Date().getMonth() + 1, html = '<div class="btns no-print"><a class="btn x" href="#/evrak">← Evrak</a></div><h1>Belirli Gün ve Haftalar</h1>';
    YIL_SIRA.forEach(function (ay) {
      var L = LISTE.filter(function (x) { return x.ay === ay; }); if (!L.length) return;
      html += '<section class="panel bg-ay' + (ay === buAy ? ' bu-ay' : '') + '"><h2 style="margin-top:0">' + (ay ? AYLAR[ay - 1] : 'Tarihi değişenler') + '</h2><ul class="bg-liste">' +
        L.map(function (x) { return '<li><a href="#/evrak/belirli/' + x.no + '"><span class="bg-ad">' + esc(x.ad) + '</span><span class="bg-tarih">' + esc(x.tarih) + '</span></a></li>'; }).join('') + '</ul></section>';
    });
    app.innerHTML = html;
    var bu = app.querySelector('.bu-ay'); if (bu && bu.scrollIntoView) setTimeout(function () { bu.scrollIntoView({ block: 'start' }); }, 0);
  }
  function formEkrani(gun) {
    if (!gun) { location.hash = '#/evrak/belirli'; return; }
    var h = hafiza(), k = h[gun.no] || {}, ben = (S && S.bilgi) || {};
    var hzV = k.hazirlayanlar || h.hazirlayanlar || ((ben.ogretmen || (BEN && BEN.ogretmen) || '') + (BEN && BEN.ders ? ' - ' + BEN.ders : ''));
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak/belirli">← Belirli Gün ve Haftalar</a></div>' +
      '<h1>' + esc(gun.ad) + '</h1><p class="mut">' + esc(gun.tarih) + '</p>' +
      '<section class="panel"><div class="grid2">' +
      '<label>Program tarihi <input type="date" id="bgT" value="' + esc(k.tarih || bugun()) + '"></label>' +
      '<label>Saat / ders <input id="bgS" value="' + esc(k.saat || '') + '" placeholder="5. ders ya da 10.30"></label>' +
      '<label>Yer <input id="bgY" value="' + esc(k.yer || '') + '" placeholder="Okul bahçesi"></label>' +
      '<label>Dilekçe tarihi <input type="date" id="bgD" value="' + esc(k.dilekceTarihi || bugun()) + '"></label></div>' +
      '<label>Hazırlayan öğretmenler (her satıra: Ad SOYAD - Branş) <textarea id="bgH" rows="3">' + esc(hzV) + '</textarea></label>' +
      '<label>Program akışı (her satır bir madde: Şiir (Başlık) - 6/A Öğrenci Adı) <textarea id="bgA" rows="8">' + esc((k.akis || AKIS_VARSAYILAN).join('\n')) + '</textarea></label>' +
      '<label>Günün anlam ve önemi konuşması (isteğe bağlı) <textarea id="bgK" rows="6" placeholder="Konuşma metnini buraya yaz ya da yapıştır.">' + esc(k.konusma || '') + '</textarea></label>' +
      '<label>Şiir ve yazılar (isteğe bağlı; başlık BÜYÜK harfle, aralarda boş satır) <textarea id="bgM" rows="6">' + esc(k.metinler || '') + '</textarea></label>' +
      '<label>Pano yazısı (isteğe bağlı; her satır ayrı) <textarea id="bgP" rows="3">' + esc(k.pano || '') + '</textarea></label>' +
      '<fieldset class="bg-parca"><legend>Belgede olsun</legend>' + [['dilekce', 'Dilekçe ve program akışı'], ['kapak', 'Kapak'], ['sunucu', 'Sunucu metni'], ['pano', 'Pano başlığı (yatay)']].map(function (p) {
        return '<label class="sat"><input type="checkbox" data-parca="' + p[0] + '"' + (!k.parcalar || k.parcalar[p[0]] !== false ? ' checked' : '') + '> ' + p[1] + '</label>'; }).join('') + '</fieldset>' +
      '<div class="btns"><button class="btn o" type="button" id="bgKay">' + (F.belgeler ? 'Kaydet' : 'Word ve PDF indir') + '</button></div><div id="bgSon"></div></section>' +
      (F.belgeler ? '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>' : '');
    function liste() { if (F.belgeler && F.belgeler.kutu && $('evBel')) F.belgeler.kutu($('evBel'), function (x) { return x.aile === 'belirli' && String(x.sablonAd || '') === 'belirli-' + gun.no; }, ''); }
    liste();
    $('bgKay').onclick = async function () {
      var b = this, son = $('bgSon'), par = {}; app.querySelectorAll('[data-parca]').forEach(function (c) { par[c.getAttribute('data-parca')] = c.checked; });
      var v = { tarih: $('bgT').value, saat: $('bgS').value.trim(), yer: $('bgY').value.trim(), dilekceTarihi: $('bgD').value, hazirlayanlar: $('bgH').value.split('\n').map(bos).filter(Boolean),
        akis: $('bgA').value.split('\n').map(bos).filter(Boolean), konusma: $('bgK').value, metinler: $('bgM').value, pano: $('bgP').value, parcalar: par };
      var h2 = hafiza(); h2[gun.no] = v; h2.hazirlayanlar = $('bgH').value; hafizaYaz(h2);
      var D = Object.assign({ okul: ben.okul || '', yil: ben.yil || '', mudur: ben.mudur || '' }, v);
      var R = bloklar(gun, D);
      if (R.eksik.length) { son.innerHTML = '<p class="bad">Doldur: ' + esc(R.eksik.join(', ')) + '</p>'; return; }
      b.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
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

  F.belirliGun = { LISTE: LISTE, bul: bul, akisCoz: akisCoz, turTani: turTanı, bloklar: bloklar, render: render, AKIS_VARSAYILAN: AKIS_VARSAYILAN };
})(typeof window !== 'undefined' ? window : this);
