/* Hazır fen simülasyonları kataloğu (FEN.simler). Ünite ve konu adları 2026-2027 Fen çerçevesinden (5-7 Maarif, 8. sınıf 2018 programı).
   Satır: [id, ad, sınıf, ünite no, konu, kazanımlar, föy etkinliği | '' (föyde yok, yeni tasarlandı), dosya]
   Sayfa: sim/deney.html?d=<id> (dinamometre kendi sayfasında). Aynı simülasyon başka sınıfta da geçiyorsa EK'te. */
(function (root) {
  var UNITE = {
    5: ['Gökyüzündeki Komşularımız ve Biz', 'Kuvveti Tanıyalım', 'Canlıların Yapısına Yolculuk', 'Işığın Dünyası', 'Maddenin Doğası', 'Yaşamımızdaki Elektrik', 'Sürdürülebilir Yaşam ve Geri Dönüşüm'],
    6: ['Güneş Sistemi ve Tutulmalar', 'Kuvvetin Etkisinde Hareket', 'Canlılarda Sistemler', 'Işığın Yansıması ve Renkler', 'Maddenin Ayırt Edici Özellikleri', 'Elektriğin İletimi ve Direnç', 'Sürdürülebilir Yaşam ve Etkileşim'],
    7: ['Uzay Çağı', 'Kuvvet ve Enerjiyi Keşfedelim', 'Vücudumuzdaki Sistemler', 'Işığın Kırılması ve Mercekler', 'Maddenin Doğasına Yolculuk', 'Elektriklenme', 'Sürdürülebilir Yaşam ve Enerji'],
    8: ['Mevsimler ve İklim', 'DNA ve Genetik Kod', 'Basınç', 'Madde ve Endüstri', 'Basit Makineler', 'Enerji Dönüşümleri ve Çevre Bilimi', 'Elektrik Yükleri ve Elektrik Enerjisi'],
    /* 8. sınıf Maarif Modeli (2027-2028'den itibaren): ünite ve bölüm adları öğretmenin konu anlatımlarından */
    '8m': ['Mevsimler ve İklim', 'Yaşamı Kolaylaştıran Kuvvet', 'Yaşamın Gizemi', 'Sesin Dünyası', 'Periyodik Tablo ve Maddenin Etkileşimi', 'Elektriğin Yolculuğu', 'Sürdürülebilir Yaşam ve Madde Döngüleri']
  };
  var L = [
    ['gunes', 'Güneş’i İnceleyelim', 5, 1, 'Gökyüzündeki Komşumuz: Güneş', 'FB.5.1.1', '', 's5a'],
    ['ay-evreleri', 'Ay’ın Evreleri', 5, 1, 'Gökyüzündeki Komşumuz: Ay', 'FB.5.1.2, FB.5.1.3', '5.1.1', 's5a'],
    ['gunes-dunya-ay', 'Güneş, Dünya ve Ay Modeli', 5, 1, 'Dünya’mız ve Gökyüzündeki Komşularımız', 'FB.5.1.4', '', 's5a'],
    ['dinamometre', 'Dinamometre Laboratuvarı', 5, 2, 'Kuvvet ve Kuvvetin Ölçülmesi', 'FB.5.2.1, FB.5.2.2', '5.3.1, 7.3.2, 7.3.3', ''],
    ['kutle-agirlik', 'Kütle ve Ağırlık', 5, 2, 'Kütle ve Ağırlık İlişkisi', 'FB.5.2.3', '7.3.1', 's5a'],
    ['surtunme', 'Sürtünme Kuvveti', 5, 2, 'Sürtünme Kuvveti', 'FB.5.2.4', '5.3.2, 5.3.3, 7.3.10', 's5a'],
    ['hucre', 'Mikroskopta Hücre', 5, 3, 'Hücre ve Organelleri', 'FB.5.3.1, FB.5.3.2', '7.2.1, 7.2.2, 7.2.3', 's5b'],
    ['iskelet', 'Destek ve Hareket Sistemi', 5, 3, 'Destek ve Hareket Sistemi', 'FB.5.3.3, FB.5.3.4', '', 's5b'],
    ['isik-yayilma', 'Işık Nasıl Yayılır?', 5, 4, 'Işığın Yayılması', 'FB.5.4.1', '', 's5b'],
    ['isik-gecirgenlik', 'Işık Geçirgenliği', 5, 4, 'Madde ve Işık', 'FB.5.4.2', '5.5.3', 's5b'],
    ['golge', 'Gölgeyi Değiştirelim', 5, 4, 'Tam Gölgenin Oluşumu', 'FB.5.4.3', '5.5.4', 's5b'],
    ['tanecik', 'Maddenin Tanecikleri', 5, 5, 'Maddenin Tanecikli Yapısı', 'FB.5.5.1', '6.4.1, 6.4.2', 's5c'],
    ['isi-sicaklik', 'Isı ve Sıcaklık', 5, 5, 'Isı ve Sıcaklık', 'FB.5.5.2, FB.5.5.3', '5.4.9', 's5c'],
    ['hal-degisimi', 'Hâl Değişimi', 5, 5, 'Maddenin Hâl Değişimi', 'FB.5.5.4', '5.4.1, 5.4.2, 5.4.3, 5.4.7', 's5c'],
    ['isi-iletimi', 'Isı İletimi ve Yalıtım', 5, 5, 'Madde ve Isı', 'FB.5.5.5, FB.5.5.6', '6.4.7, 6.4.8', 's5c'],
    ['devre-atolyesi', 'Devre Atölyesi', 5, 6, 'Devre Elemanlarının Sembollerle Gösterimi ve Devre Şemaları', 'FB.5.6.1, FB.5.6.2', '', 'at1'],
    ['devre', 'Elektrik Devresi Kur', 5, 6, 'Devre Elemanlarının Sembollerle Gösterimi ve Devre Şemaları', 'FB.5.6.1, FB.5.6.2', '5.7.1', 's5c'],
    ['ampul-parlaklik', 'Ampul Parlaklığı', 5, 6, 'Basit Bir Elektrik Devresinde Ampul Parlaklığını Etkileyen Değişkenler', 'FB.5.6.3', '5.7.2, 5.7.3', 's5c'],
    ['geri-donusum', 'Geri Dönüşüm Tesisi', 5, 7, 'Evsel Atıklar ve Geri Dönüşüm', 'FB.5.7.1, FB.5.7.2, FB.5.7.3', '', 's5c'],

    ['gunes-sistemi', 'Güneş Sistemi', 6, 1, 'Güneş Sistemi', 'FB.6.1.1, FB.6.1.2', '', 's6a'],
    ['tutulma', 'Güneş ve Ay Tutulması', 6, 1, 'Güneş ve Ay Tutulmaları', 'FB.6.1.3, FB.6.1.4', '', 's6a'],
    ['bileske-kuvvet', 'Bileşke Kuvvet', 6, 2, 'Bileşke Kuvvet', 'FB.6.2.1, FB.6.2.2', '6.3.1', 's6a'],
    ['surat', 'Sürat ve Grafikler', 6, 2, 'Sabit Süratli ve Sabit Hızlı Hareket', 'FB.6.2.3', '6.3.2', 's6a'],
    ['cicek-ureme', 'Üreme, Büyüme ve Gelişme', 6, 3, 'Bitki ve Hayvanlarda Üreme, Büyüme ve Gelişme', 'FB.6.3.1, FB.6.3.2, FB.6.3.4', '', 's6a'],
    ['cimlenme', 'Tohum Çimlendirme', 6, 3, 'Bitki ve Hayvanlarda Üreme, Büyüme ve Gelişme', 'FB.6.3.3', '', 's6a'],
    ['sinir-sistemi', 'Sinir Sistemi ve Salgı Bezleri', 6, 3, 'Denetleyici ve Düzenleyici Sistemler', 'FB.6.3.6, FB.6.3.7', '', 's6a'],
    ['lazer-labirent', 'Lazer Labirenti', 6, 4, 'Işığın Yansıması', 'FB.6.4.1, FB.6.4.2', '', 'at1'],
    ['yansima', 'Işığın Yansıması', 6, 4, 'Işığın Yansıması', 'FB.6.4.1, FB.6.4.2', '5.5.2', 's6b'],
    ['aynalar', 'Düz, Çukur ve Tümsek Ayna', 6, 4, 'Aynalar', 'FB.6.4.3', '7.5.4, 7.5.5', 's6b'],
    ['renkler', 'Işığın Soğurulması ve Renkler', 6, 4, 'Işığın Soğurulması', 'FB.6.4.4, FB.6.4.5, FB.6.4.6', '7.5.1, 7.5.2, 7.5.3', 's6b'],
    ['genlesme', 'Genleşme ve Büzülme', 6, 5, 'Genleşme ve Büzülme', 'FB.6.5.1', '5.4.10 – 5.4.14', 's6b'],
    ['hal-noktalari', 'Erime, Donma ve Kaynama Noktası', 6, 5, 'Maddenin Hâl Değişim Noktaları', 'FB.6.5.2', '5.4.4, 5.4.5, 5.4.6, 5.4.8', 's6b'],
    ['yogunluk-havuzu', 'Yoğunluk Havuzu', 6, 5, 'Yoğunluk', 'FB.6.5.3, FB.6.5.4', '', 'at1'],
    ['yogunluk', 'Yoğunluk Laboratuvarı', 6, 5, 'Yoğunluk', 'FB.6.5.3, FB.6.5.4, FB.6.5.5, FB.6.5.6', '6.4.4, 6.4.5, 6.4.6', 's6b'],
    ['iletkenlik', 'İletken mi, Yalıtkan mı?', 6, 6, 'Elektriğin İletimi', 'FB.6.6.1', '6.7.1', 's6b'],
    ['direnc', 'Elektriksel Direnç', 6, 6, 'Elektriksel Direnç ve Bağlı Olduğu Faktörler', 'FB.6.6.2, FB.6.6.3', '6.7.2, 6.7.3', 's6b'],
    ['biyocesitlilik', 'Biyoçeşitlilik', 6, 7, 'Biyoçeşitlilik', 'FB.6.7.1, FB.6.7.2', '', 's6b'],
    ['yakit-cevre', 'Yakıtlar ve Hava Kirliliği', 6, 7, 'İnsan ve Çevre Etkileşimi', 'FB.6.7.3, FB.6.7.4', '', 's6b'],

    ['uzay-araclari', 'Roket ve Uydu Görevi', 7, 1, 'Türkiye ve Uzay Araştırmaları', 'FB.7.1.1, FB.7.1.3', '', 's7a'],
    ['teleskop', 'Teleskop Yapalım', 7, 1, 'Türkiye ve Uzay Araştırmaları', 'FB.7.1.2', '', 's7a'],
    ['yildiz-yasami', 'Yıldızların Yaşamı', 7, 1, 'Uzayda Neler Var?', 'FB.7.1.4, FB.7.1.5', '', 's7a'],
    ['is-enerji', 'İş, Kinetik ve Potansiyel Enerji', 7, 2, 'Kuvvet, İş ve Enerji İlişkisi', 'FB.7.2.1, FB.7.2.2', '7.3.4, 7.3.5, 7.3.6, 7.3.7', 's7a'],
    ['enerji-parki', 'Enerji Parkı', 7, 2, 'Enerji Dönüşümleri', 'FB.7.2.3', '', 'at1'],
    ['enerji-donusumu', 'Kaykay Rampası', 7, 2, 'Enerji Dönüşümleri', 'FB.7.2.3', '7.3.8, 7.3.9, 7.3.10', 's7a'],
    ['sindirim', 'Sindirim Sistemi', 7, 3, 'Sindirim Sistemi', 'FB.7.3.1, FB.7.3.2', '', 's7a'],
    ['dolasim', 'Kalp ve Kan Dolaşımı', 7, 3, 'Dolaşım Sistemi', 'FB.7.3.3, FB.7.3.4, FB.7.3.5', '6.2.1, 6.2.2', 's7a'],
    ['solunum', 'Solunum Sistemi', 7, 3, 'Solunum Sistemi', 'FB.7.3.6, FB.7.3.7', '6.2.3', 's7b'],
    ['bosaltim', 'Boşaltım Sistemi', 7, 3, 'Boşaltım Sistemi', 'FB.7.3.8, FB.7.3.9', '', 's7b'],
    ['kirilma', 'Işığın Kırılması', 7, 4, 'Işığın Kırılması', 'FB.7.4.1', '7.5.6, 7.5.7', 's7b'],
    ['optik-masa', 'Mercek Masası', 7, 4, 'Mercekler', 'FB.7.4.2, FB.7.4.3', '', 'at1'],
    ['mercekler', 'Mercekler', 7, 4, 'Mercekler', 'FB.7.4.2, FB.7.4.3', '7.5.8', 's7b'],
    ['atom', 'Atom Yapalım', 7, 5, 'Maddenin Tanecikli Yapısı', 'FB.7.5.1, FB.7.5.2, FB.7.5.5', '', 's7b'],
    ['molekul', 'Element, Bileşik ve Molekül', 7, 5, 'Saf Maddeler', 'FB.7.5.3, FB.7.5.4, FB.7.5.6, FB.7.5.7', '', 's7b'],
    ['cozunme', 'Karışımlar ve Çözünme Hızı', 7, 5, 'Karışımlar', 'FB.7.5.8, FB.7.5.9', '7.4.1, 7.4.2, 6.4.3', 's7b'],
    ['karisim-ayirma', 'Karışımları Ayıralım', 7, 5, 'Karışımların Ayrılması', 'FB.7.5.10', '7.4.3, 7.4.4, 7.4.5, 7.4.6', 's7b'],
    ['elektriklenme', 'Elektriklenme', 7, 6, 'Elektrik Yükleri ve Elektriklenme', 'FB.7.6.1, FB.7.6.2, FB.7.6.3', '8.7.1', 's7b'],
    ['besin-zinciri', 'Besin Zinciri ve Enerji Akışı', 7, 7, 'Besin Zinciri ve Enerji Akışı', 'FB.7.7.1', '', 's7b'],
    ['tasarruf', 'Evde Tasarruf', 7, 7, 'Sürdürülebilir Yaşam', 'FB.7.7.2', '', 's7b'],

    ['mevsimler', 'Mevsimlerin Oluşumu', 8, 1, 'Mevsimlerin Oluşumu', 'F.8.1.1.1', '', 's8a'],
    ['ruzgar-iklim', 'Rüzgâr, Hava Olayları ve İklim', 8, 1, 'İklim ve Hava Hareketleri', 'F.8.1.2.1, F.8.1.2.2', '', 's8a'],
    ['dna', 'DNA ve Eşlenme', 8, 2, 'DNA ve Genetik Kod', 'F.8.2.1.1, F.8.2.1.2, F.8.2.1.3', '', 's8a'],
    ['kalitim', 'Bezelye Çaprazlama', 8, 2, 'Kalıtım', 'F.8.2.2.1, F.8.2.2.2, F.8.2.2.3', '', 's8a'],
    ['mutasyon', 'Mutasyon ve Modifikasyon', 8, 2, 'Mutasyon ve Modifikasyon', 'F.8.2.3.1 – F.8.2.3.3', '', 's8a'],
    ['adaptasyon', 'Çevreye Uyum', 8, 2, 'Adaptasyon (Çevreye Uyum)', 'F.8.2.4.1', '', 's8a'],
    ['biyoteknoloji', 'Biyoteknoloji', 8, 2, 'Biyoteknoloji', 'F.8.2.5.1 – F.8.2.5.3', '', 's8a'],
    ['kati-basinci', 'Katı Basıncı', 8, 3, 'Basınç', 'F.8.3.1.1', '8.3.1', 's8a'],
    ['sivi-basinci', 'Sıvı ve Gaz Basıncı', 8, 3, 'Basınç', 'F.8.3.1.2, F.8.3.1.3', '8.3.2', 's8a'],
    ['periyodik', 'Periyodik Sistem', 8, 4, 'Periyodik Sistem', 'F.8.4.1.1, F.8.4.1.2', '', 's8b'],
    ['degisimler', 'Fiziksel ve Kimyasal Değişim', 8, 4, 'Fiziksel ve Kimyasal Değişimler', 'F.8.4.2.1', '8.4.1', 's8b'],
    ['tepkime', 'Kimyasal Tepkime ve Kütle', 8, 4, 'Kimyasal Tepkimeler', 'F.8.4.3.1', '', 's8b'],
    ['asit-baz', 'Asitler ve Bazlar', 8, 4, 'Asitler ve Bazlar', 'F.8.4.4.1 – F.8.4.4.7', '8.4.2, 8.4.3, 8.4.4', 's8b'],
    ['oz-isi', 'Isınma ve Öz Isı', 8, 4, 'Maddenin Isı ile Etkileşimi', 'F.8.4.5.1', '8.4.6, 8.4.7, 8.4.8', 's8b'],
    ['isinma-egrisi', 'Isınma – Soğuma Grafiği', 8, 4, 'Maddenin Isı ile Etkileşimi', 'F.8.4.5.2, F.8.4.5.3, F.8.4.5.4', '8.4.9, 8.4.10', 's8b'],
    ['kimya-endustrisi', 'Türkiye’de Kimya Endüstrisi', 8, 4, 'Türkiye’de Kimya Endüstrisi', 'F.8.4.6.1, F.8.4.6.2', '', 's8b'],
    ['basit-makineler', 'Makara, Kaldıraç ve Eğik Düzlem', 8, 5, 'Basit Makineler', 'F.8.5.1.1, F.8.5.1.2', '8.5.1 – 8.5.4', 's8b'],
    ['fotosentez', 'Fotosentez ve Solunum', 8, 6, 'Enerji Dönüşümleri', 'F.8.6.2.1, F.8.6.2.2, F.8.6.2.3', '', 's8b'],
    ['madde-donguleri', 'Madde Döngüleri ve Sera Etkisi', 8, 6, 'Madde Döngüleri ve Çevre Sorunları', 'F.8.6.3.1 – F.8.6.3.3', '', 's8b'],
    ['elektroskop', 'Elektroskop ve Topraklama', 8, 7, 'Elektrik Yüklü Cisimler', 'F.8.7.2.1, F.8.7.2.2', '8.7.1, 8.7.2', 's8b'],
    ['elektrik-donusum', 'Elektrik Enerjisinin Dönüşümü', 8, 7, 'Elektrik Enerjisinin Dönüşümü', 'F.8.7.3.1 – F.8.7.3.6', '8.7.3 – 8.7.6', 's8b'],

    /* öğretmenin konu anlatımlarına göre eklenenler */
    ['esneklik', 'Kuvvetin Etkileri ve Esneklik', 5, 2, 'Kuvvet ve Kuvvetin Ölçülmesi', 'FB.5.2.1', '', 's5d'],
    ['kemik-eklem', 'Kemikler ve Eklemler', 5, 3, 'Destek ve Hareket Sistemi', 'FB.5.3.3', '', 's5d'],
    ['isik-kaynaklari', 'Işık Kaynakları ve Görme', 5, 4, 'Işığın Yayılması', 'FB.5.4.1', '', 's5d'],
    ['yayilma', 'Taneciklerin Yayılması', 5, 5, 'Maddenin Tanecikli Yapısı', 'FB.5.5.1', '', 's5d'],
    ['sublimlesme', 'Süblimleşme ve Kırağılaşma', 5, 5, 'Maddenin Hâl Değişimi', 'FB.5.5.4', '', 's5d'],
    ['devre-ariza', 'Arızalı Devreyi Onar', 5, 6, 'Devre Elemanlarının Sembollerle Gösterimi ve Devre Şemaları', 'FB.5.6.2', '', 's5d'],
    ['goktasi', 'Gök Taşı, Meteor ve Krater', 6, 1, 'Güneş Sistemi', 'FB.6.1.1', '', 's6c'],
    ['eseysiz-ureme', 'Eşeysiz Üreme ve Başkalaşım', 6, 3, 'Bitki ve Hayvanlarda Üreme, Büyüme ve Gelişme', 'FB.6.3.1, FB.6.3.4', '', 's6c'],
    ['gunes-enerjisi', 'Güneş Pili ve Güneş Kolektörü', 6, 4, 'Işığın Soğurulması', 'FB.6.4.6', '', 's6c'],
    ['elektrik-guvenligi', 'Elektrikten Korunma', 6, 6, 'Elektriğin İletimi', 'FB.6.6.1', '', 's6c'],
    ['santral', 'Enerji Santralleri', 6, 7, 'İnsan ve Çevre Etkileşimi', 'FB.6.7.3', '', 's6c'],
    ['cevre-kirliligi', 'Su Kirliliği ve Soba Zehirlenmesi', 6, 7, 'İnsan ve Çevre Etkileşimi', 'FB.6.7.4', '', 's6c'],
    ['takimyildizi', 'Takımyıldızı, Galaksi, Kuyruklu Yıldız', 7, 1, 'Uzayda Neler Var?', 'FB.7.1.4', '', 's7c'],
    ['sarkac', 'Sarkaç, Yay ve Sapan', 7, 2, 'Enerji Dönüşümleri', 'FB.7.2.3', '', 's7c'],
    ['kan', 'Mikroskopta Kan', 7, 3, 'Dolaşım Sistemi', 'FB.7.3.3', '', 's7c'],
    ['tam-yansima', 'Sınır Açısı ve Gökkuşağı', 7, 4, 'Işığın Kırılması', 'FB.7.4.1', '', 's7c'],
    ['su-ayakizi', 'Su Ayak İzi ve Su Arıtma', 7, 7, 'Sürdürülebilir Yaşam', 'FB.7.7.2', '', 's7c'],
    ['cikrik-disli', 'Çıkrık, Dişli, Kasnak ve Vida', 8, 5, 'Basit Makineler', 'F.8.5.1.1, F.8.5.1.2', '', 's8c'],
    ['kalitsal-hastalik', 'Kalıtsal Hastalıklar ve Akraba Evliliği', 8, 2, 'Kalıtım', 'F.8.2.2.3', '', 's8c'],
    ['notrlesme', 'Nötrleşme ve Yanma', 8, 4, 'Kimyasal Tepkimeler', 'F.8.4.3.1', '', 's8c'],
    ['jenerator', 'Jeneratör ve Sigorta', 8, 7, 'Elektrik Enerjisinin Dönüşümü', 'F.8.7.3.2, F.8.7.3.4', '', 's8c'],
    ['azot-ozon', 'Azot Döngüsü, Ozon ve Ayak İzi', 8, 6, 'Madde Döngüleri ve Çevre Sorunları', 'F.8.6.3.1, F.8.6.3.2', '', 's8c'],
    ['mitoz', 'Mitoz Bölünme', '8m', 3, 'Mitoz ve Mayoz', '', '', 's8m'],
    ['mayoz', 'Mayoz Bölünme', '8m', 3, 'Mitoz ve Mayoz', '', '', 's8m'],
    ['ses-yayilma', 'Ses Nasıl Yayılır?', '8m', 4, 'Sesin Oluşumu ve Yayılması', '', '', 's8m'],
    ['ses-ozellik', 'İnce – Kalın, Şiddetli – Zayıf Ses', '8m', 4, 'Sesin Oluşumu ve Yayılması', '', '', 's8m'],
    ['ses-yansima', 'Yankı ve Sonar', '8m', 4, 'Sesin Madde ile Etkileşimi', '', '', 's8m'],
    ['ses-yalitim', 'Ses Yalıtımı', '8m', 4, 'Sesin Madde ile Etkileşimi', '', '', 's8m'],
    ['seri-paralel', 'Seri ve Paralel Bağlama', '8m', 6, 'Ampullerin Bağlanma Şekilleri', '', '', 's8m'],
    ['ohm', 'Akım, Gerilim ve Direnç', '8m', 6, 'Ampullerin Bağlanma Şekilleri', '', '', 's8m']
  ].map(function (r) { return { id: r[0], ad: r[1], sinif: r[2], unite: r[3], konu: r[4], kazanim: r[5], foy: r[6], dosya: r[7] }; });
  /* başka sınıfın aynı konusunda da kullanılanlar: [id, sınıf, ünite, konu, kazanım] */
  /* Fen dışı derslerin canlandırmaları: [id, ad, ders kimliği (profiller), sınıf, ünite no, konu, kazanımlar, dosya]. Ünite adları çerçeveden: CU[ders][sınıf] */
  var CU = { inkilap: { 8: ['Bir Kahraman Doğuyor', 'Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar', 'Millî Bir Destan: Ya İstiklal Ya Ölüm!', 'Atatürkçülük ve Çağdaşlaşan Türkiye', 'Demokratikleşme Çabaları', 'Atatürk Dönemi Türk Dış Politikası', 'Atatürk’ün Ölümü ve Sonrası'] } };
  [['erzurum-kongresi', 'Erzurum Kongresi’nde Bir Delege', 'inkilap', 8, 2, 'Millî Mücadele’nin Hazırlık Dönemi: Kongreler', 'İTA.8.2.5', 'ink8']].forEach(function (x) { L.push({ id: x[0], ad: x[1], ders: x[2], sinif: x[3], unite: x[4], konu: x[5], kazanim: x[6], foy: '', dosya: x[7] }); });
  var EK = [['besin-zinciri', 8, 6, 'Besin Zinciri ve Enerji Akışı', 'F.8.6.1.1'], ['geri-donusum', 8, 6, 'Sürdürülebilir Kalkınma', 'F.8.6.4.3, F.8.6.4.4'], ['tasarruf', 8, 6, 'Sürdürülebilir Kalkınma', 'F.8.6.4.1, F.8.6.4.2, F.8.6.4.5'], ['elektriklenme', 8, 7, 'Elektrik Yükleri ve Elektriklenme', 'F.8.7.1.1, F.8.7.1.2, F.8.7.1.3'],
    ['elektroskop', 7, 6, 'Elektrik Yükleri ve Elektriklenme', 'FB.7.6.2, FB.7.6.3'], ['geri-donusum', 7, 7, 'Sürdürülebilir Yaşam', 'FB.7.7.2'],
    ['mevsimler', '8m', 1, 'Mevsimlerin Oluşumu'], ['ruzgar-iklim', '8m', 1, 'İklim ve Hava Hareketleri'], ['basit-makineler', '8m', 2, 'Basit Makineler'], ['cikrik-disli', '8m', 2, 'Basit Makineler'],
    ['dna', '8m', 3, 'DNA ve Genetik Kod'], ['kalitim', '8m', 3, 'Kalıtım'], ['kalitsal-hastalik', '8m', 3, 'Kalıtım'], ['mutasyon', '8m', 3, 'Mutasyon ve Adaptasyon'], ['adaptasyon', '8m', 3, 'Mutasyon ve Adaptasyon'],
    ['periyodik', '8m', 5, 'Periyodik Tablo'], ['degisimler', '8m', 5, 'Fiziksel ve Kimyasal Değişimler'], ['tepkime', '8m', 5, 'Kimyasal Tepkimeler'], ['notrlesme', '8m', 5, 'Kimyasal Tepkimeler'], ['asit-baz', '8m', 5, 'Asitler ve Bazlar'],
    ['elektrik-donusum', '8m', 6, 'Elektrik Enerjisinin Dönüşmesi'], ['jenerator', '8m', 6, 'Elektrik Enerjisinin Dönüşmesi'],
    ['fotosentez', '8m', 7, 'Enerji Dönüşümleri'], ['madde-donguleri', '8m', 7, 'Madde Döngüleri ve Çevre Sorunları'], ['azot-ozon', '8m', 7, 'Madde Döngüleri ve Çevre Sorunları']];
  function bul(id) { return L.filter(function (x) { return x.id === id; })[0] || null; }
  function yol(id) { return id === 'dinamometre' ? 'dinamometre.html' : 'deney.html?d=' + id; }
  var kok = (function () { try { return new URL('../sim/', document.currentScript.src).href; } catch (e) { return 'https://fenomenaltr.com/sim/'; } })();
  /* sınıfın ünite ünite listesi: [{ no, ad, sim: [kayıt] }] */
  /* 8. sınıfın programı: '' = 2018, 'm' = Maarif. Müfredat verilmemişse eğitim yılına bakılır (2027-2028'de Maarif başlıyor). */
  function program8(t) { t = t || new Date(); return (t.getMonth() >= 6 ? t.getFullYear() : t.getFullYear() - 1) >= 2027 ? 'm' : ''; }
  /* ders adından kimlik: fen → '', sosyal/inkılap sınıfa göre ayrılır, tanınmayan ders → null */
  function dersId(ad, g) { var t = String(ad || '').toLocaleLowerCase('tr'); if (/fen/.test(t)) return ''; if (/ink[ıi]lap|atatürk/.test(t)) return 'inkilap'; if (/sosyal/.test(t)) return +g === 8 ? 'inkilap' : 'sosyal'; if (/matemat/.test(t)) return 'mat'; if (/türk/.test(t)) return 'turkce'; if (/din/.test(t)) return 'din'; if (/ingiliz|yabancı/.test(t)) return 'ingilizce'; return null; }
  function sinif(g, prog, ders) {
    if (ders === null) return []; if (ders) return ((CU[ders] || {})[+g] || []).map(function (ad, i) { return { no: i + 1, ad: ad, sim: L.filter(function (x) { return x.ders === ders && x.sinif === +g && x.unite === i + 1; }) }; });
    g = +g === 8 && (prog == null ? program8() : prog) === 'm' ? '8m' : +g; var H = L.filter(function (x) { return !x.ders && x.sinif === g; }).concat(EK.filter(function (e) { return e[1] === g; }).map(function (e) { return Object.assign({}, bul(e[0]), { sinif: g, unite: e[2], konu: e[3], kazanim: e[4] || '' }); }));
    return (UNITE[g] || []).map(function (ad, i) { return { no: i + 1, ad: ad, sim: H.filter(function (x) { return x.unite === i + 1; }) }; });
  }
  /* Simülasyonu aynı sekmede, bütün ekranı kaplayan pencerede açar (tarayıcı izin verirse gerçek tam ekran).
     o: { biten: önceki kayıt {b, sn, q, qn}, ilerleme: function (ileti), kapat: function () } */
  function pencere(id, o) {
    o = o || {}; var eski = document.getElementById('simTam'); if (eski && eski._sil) eski._sil();
    var d = document.createElement('div'), f = document.createElement('iframe'), tasma = document.documentElement.style.overflow; d.id = 'simTam'; d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#eef3f9';
    f.id = 'sF'; f.title = (bul(id) || {}).ad || 'Simülasyon'; f.setAttribute('allow', 'fullscreen'); f.style.cssText = 'display:block;width:100%;height:100%;border:0'; d.appendChild(f); document.body.appendChild(d); document.documentElement.style.overflow = 'hidden';
    function tam() { return document.fullscreenElement === d; }
    function yolla(m) { if (f.contentWindow) f.contentWindow.postMessage(m, location.origin); }
    function sil() { window.removeEventListener('message', al); window.removeEventListener('hashchange', sil); document.removeEventListener('fullscreenchange', ekr); if (tam()) document.exitFullscreen().catch(function () {}); d.remove(); document.documentElement.style.overflow = tasma; }
    function ekr() { yolla({ fenSimEkran: tam() }); }
    function girTam() { if (d.requestFullscreen) { try { var p = d.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } }
    function al(e) {
      if (e.source !== f.contentWindow || e.origin !== location.origin || !e.data || e.data.fenSim !== true) return;
      if (e.data.hazir) { yolla({ fenSimDurum: o.biten || {}, fenSimEkran: tam() }); f.focus(); }
      else if (e.data.kapat) { sil(); if (o.kapat) o.kapat(); }
      else if (e.data.ekran) { if (tam()) document.exitFullscreen(); else girTam(); }
      else if (o.ilerleme) o.ilerleme(e.data);
    }
    d._sil = sil; window.addEventListener('message', al); window.addEventListener('hashchange', sil); document.addEventListener('fullscreenchange', ekr); f.src = yerel(id); girTam();
    return { sil: sil, iframe: f };
  }
  function yerel(id) { return kok + yol(id); }
  /* kayıttaki bağlantı bizim simülasyonumuzsa id, değilse null (öğrenci ekranı gömülü açar) */
  function tanin(url) { var m = /^https?:\/\/(?:www\.)?(?:fenomenaltr\.com|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)\/(?:[^?#]*\/)?sim\/(?:deney\.html\?d=([a-z0-9-]+)|(dinamometre)\.html)/i.exec(String(url || '')); return m && bul(m[1] || m[2]) ? m[1] || m[2] : null; }
  /* müfredattaki ünite/bölüm adlarıyla eşleştirme: uniteler = [{ ad, bolumler: [ad] }] → [{ sim, unite: ad|'', bolum: ad|'' }] */
  var BOS = { ve: 1, ile: 1, bir: 1, unite: 1, bolum: 1, tema: 1 };
  function kok5(t) { var o = {}; String(t || '').toLocaleLowerCase('tr').replace(/[’'][a-zçğıöşü]+/g, '').replace(/[^a-zçğıöşü]+/g, ' ').split(' ').forEach(function (w) { w = w.replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u'); if (w.length > 1 && !BOS[w]) o[w.slice(0, 5)] = 1; }); return Object.keys(o); }
  function benzer(a, b) { var A = kok5(a), B = kok5(b), n = A.filter(function (x) { return B.indexOf(x) >= 0; }).length; return A.length + B.length ? 2 * n / (A.length + B.length) : 0; }
  function enIyi(ad, L, esik) { var e = esik - 1e-9, y = ''; L.forEach(function (x) { var p = benzer(ad, x); if (p > e) { e = p; y = x; } }); return y; }
  /* 8. sınıfta iki program da denenir; öğretmenin ünite ve bölümlerine daha çok uyan seçilir (sonuç .prog) */
  function eslestir(g, uniteler, prog, ders) {
    if (!ders && +g === 8 && prog == null) { var p = program8(), a = eslestir(8, uniteler, p), b = eslestir(8, uniteler, p ? '' : 'm'), say = function (R) { return R.filter(function (x) { return x.bolum; }).length / (R.length || 1); }; return say(b) > say(a) ? b : a; }
    var R = []; R.prog = prog || '';
    sinif(g, prog, ders).forEach(function (u) {
      var un = enIyi(u.ad, uniteler.map(function (x) { return x.ad; }), .5), B = un ? uniteler.filter(function (x) { return x.ad === un; })[0].bolumler : [];
      u.sim.forEach(function (s) { R.push({ sim: s, unite: un, bolum: enIyi(s.konu, B, .5) }); });
    });
    return R;
  }
  root.FEN = root.FEN || {};
  root.FEN.simler = { LISTE: L, EK: EK, UNITE: UNITE, CU: CU, dersId: dersId, bul: bul, sinif: sinif, program8: program8, eslestir: eslestir, yol: yol, pencere: pencere, yerel: yerel, adres: function (id) { return 'https://fenomenaltr.com/sim/' + yol(id); }, tanin: tanin };
})(window);
