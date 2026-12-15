/* 8. sınıf Matematik canlandırmaları (2018 programı; dil: sim/canla.js). */
SIM.canla(`
=== m8-carpan | Otogar Amiri | 1 | Çarpanlar ve Katlar
@ Seferler | sokak | Şoför Nuri=adam+kep, Yolcu=kadin | Sen: Otogar amiri
> Otobüslerin kalkış düzenini sen kuruyorsun.
Şoför Nuri: Ankara otobüsü 12 dakikada bir, Bursa otobüsü 18 dakikada bir kalkar. 08.00'de birlikte kalktık.
? İlk kez ne zaman yeniden birlikte kalkarlar, nasıl bulursun?
+ 12 ve 18'in EKOK'unu bularak :: Her ikisinin de katı olan en küçük süre.
- 12 ve 18'in EBOB'unu bularak :: EBOB paylaştırma sorularında kullanılır.
- 12 ile 18'i toplayarak :: 30, 12'nin katı değil.
# EKOK(12, 18) kaçtır? | 36 | dakika | 12 = 2²·3, 18 = 2·3²
@ Paketleme | ofis | Kargocu=kadin+kep, Şoför Nuri=adam+kep | Sen: Otogar amiri
> Kargo bölümünde iki tür ürün var.
Kargocu: 48 kalem ve 60 defteri, artmadan, eş paketlere koyacağım. En çok kaç paket olur?
# En çok kaç eş paket yapılabilir? | 12 | paket | EBOB(48, 60)
# Her pakette kaç kalem olur? | 4 | kalem | 48 ÷ 12
% EBOB mu, EKOK mu? | EBOB: iki tahtayı eş parçalara bölmek, çuvalları eş torbalara boşaltmak | EKOK: iki zilin birlikte çalması, küçük fayanslarla kare döşemek
? 15 ile 28 sayıları için hangisi doğrudur?
+ Aralarında asaldırlar :: 1'den başka ortak bölenleri yok.
- İkisi de asaldır :: 15 = 3·5, 28 = 4·7
- EBOB'ları 3'tür :: 28, 3'e bölünmez.
Q 72'nin asal çarpanlarıyla yazılışı hangisidir? | 2³ · 3² | 2² · 3³ | 2 · 36 | 8 · 9
Q EBOB(36, 54) kaçtır? | 18 | 108 | 9 | 6
Q 6 ve 8'in katı olan, 50'den büyük en küçük sayı kaçtır? | 72 | 48 | 56 | 54
=== m8-uslu | Bakteri Laboratuvarı | 1 | Üslü İfadeler
@ Çoğalma | laboratuvar | Biyolog=kadin+onluk, Asistan=adam+onluk | Sen: Laboratuvar sorumlusu
> Kaptaki bakteri her saat iki katına çıkıyor.
[oruntu 1;2;4;8]
Biyolog: Başta 1 bakteri vardı. 10 saat sonra kaç olur?
? Nasıl yazarsın?
+ 2¹⁰ :: Her saatte bir 2 daha çarpılır.
- 10² :: 10² = 100 eder, çoğalma böyle değil.
- 2 × 10 :: 20 eder; her saat 2 eklenmiyor, 2 katına çıkıyor.
# 2¹⁰ kaçtır? | 1024 | bakteri | 2⁵ = 32, 32 × 32
? Dört saat önce, yani 2⁶'nın 2⁴'e bölümü kadar eksilirse kaç kalır?
+ 2² = 4 :: Bölmede üsler çıkarılır.
- 2²⁴ :: Üsler çarpılmaz.
- 2¹⁰ :: Çarpmada toplanırdı.
@ Mikroskop | laboratuvar | Asistan=adam+onluk, Biyolog=kadin+onluk | Sen: Laboratuvar sorumlusu
> Çok küçük ve çok büyük sayılar.
Asistan: Bakterinin boyu 0,000002 metre.
? Bilimsel gösterimi nedir?
+ 2 × 10⁻⁶ :: Virgül 6 basamak sağa kaydı.
- 2 × 10⁶ :: Bu iki milyon eder.
- 0,2 × 10⁻⁵ :: Değeri aynı ama baştaki sayı 1 ile 10 arasında olmalı.
% Değerine göre eşle. | 1/8: 2⁻³ | 1: 5⁰, (−1)⁴ | −8: (−2)³ | 9: 3², (−3)²
# 3⁴ · 3² ÷ 3³ kaçtır? | 27 | | 3³
Q 5⁻² kaçtır? | 1/25 | −25 | −10 | 1/10
Q (2³)² hangisine eşittir? | 2⁶ | 2⁵ | 2⁹ | 4⁶
Q 384 000 sayısının bilimsel gösterimi hangisidir? | 3,84 × 10⁵ | 38,4 × 10⁴ | 3,84 × 10⁶ | 384 × 10³
=== m8-karekok | Bahçıvanın Karesi | 1 | Kareköklü İfadeler
@ Kare bahçe | bahce | Bahçıvan=adam+hasir, Komşu=kadin | Sen: Bahçe mühendisi
> Alanı belli kare bahçelerin kenarını bulacaksın.
[izgara {a};{a};{a} m;{a} m]
Bahçıvan: 49 metrekare çimim var, kare biçiminde sermek istiyorum.
$ Karenin kenarını ayarla. | a | 1 | 10 | 1 | 7 | m | Hangi sayının karesi 49?
? √49 neyi ifade eder?
+ Alanı 49 olan karenin kenarını :: √49 = 7
- 49'un yarısını :: Yarısı 24,5 olur.
- 49'un karesini :: Karesi 2401 olur.
[]
Komşu: Benim bahçem 30 metrekare. Kenarı tam çıkmıyor!
? √30 hangi iki tam sayı arasındadır?
+ 5 ile 6 :: 25 < 30 < 36. 25'e de 36'ya da aşağı yukarı yakın.
- 6 ile 7 :: 36 < 49, 30 arada değil.
- 15 ile 16 :: Yarısını almışsın.
@ Hesap | atolye | Bahçıvan=adam+hasir, Komşu=kadin | Sen: Bahçe mühendisi
> Çit hesabında köklü sayılar çıktı.
? √72 nasıl yazılır?
+ 6√2 :: √(36 · 2) = 6√2
- 2√6 :: 2√6 = √24
- 36√2 :: 36 kökten 6 olarak çıkar.
# 3√2 · 4√2 kaçtır? | 24 | | 3·4·2
% Sonucu tam sayı olanları ayır. | Tam sayı: √16 + √9, √2 · √8 | Tam sayı değil: √10, √2 + √2
? 5√3 − 2√3 kaçtır?
+ 3√3 :: Kök içi aynı olanlar benzer terim gibi çıkarılır.
- 3 :: √3 kaybolmaz.
- 3√0 :: Kök içleri çıkarılmaz.
Q Hangisi tam kare sayıdır? | 144 | 48 | 90 | 200
Q √50 + √8 işleminin sonucu kaçtır? | 7√2 | √58 | 10√2 | 5√10
Q Hangisi irrasyonel sayıdır? | √5 | √25 | 0,3 | −4
=== m8-veri | Seçim Gecesi Editörü | 2 | Veri Analizi
@ Grafik masası | studyo | Yayın Yönetmeni=kadin+takim, Grafiker=adam+gozluk | Sen: Veri editörü
> Canlı yayında grafikleri sen yorumluyorsun.
[cizgi Oca,20; Şub,35; Mar,30; Nis,45]
Grafiker: Sitemizin okur sayısı, bin kişi olarak.
? Hangi aylar arasında azalma olmuş?
+ Şubat - mart :: 35'ten 30'a inmiş.
- Ocak - şubat :: 15 bin artmış.
- Mart - nisan :: 15 bin artmış.
# Dört ayın ortalaması kaç bin? | 32,5 | bin | 130 ÷ 4
@ Yanıltan grafik | studyo | Yayın Yönetmeni=kadin+takim, Reklamcı=adam+takim | Sen: Veri editörü
> Reklamcının grafiğinde bir oyun var.
[sutun Biz,52; Rakip,50]
Reklamcı: Dikey ekseni 49'dan başlatalım, farkımız dev gibi görünsün!
? Ne yaparsın?
+ Ekseni sıfırdan başlatırım, fark gerçekte 2 puan. :: Eksenle oynamak okuru yanıltır.
- Reklamcının dediğini yaparım. :: Yanıltıcı grafik güveni yok eder.
- Rakibi grafikten silerim. :: Bu daha da yanıltıcı.
% Veriye uygun grafiği seç. | Çizgi: gün boyu sıcaklık, yıllara göre nüfus | Daire: oy oranları, bütçe dağılımı | Sütun: branşlara göre kitap sayısı
Yayın Yönetmeni: 720 kişilik ankette daire grafiğinin 90 derecesi "kararsızım" demiş.
# Kaç kişi kararsız? | 180 | kişi | 720 × 90 ÷ 360
Q Daire grafiğinde 72°'lik dilim bütünün yüzde kaçıdır? | 20 | 72 | 25 | 36
Q Zamana bağlı değişimi en iyi gösteren grafik hangisidir? | Çizgi | Daire | Sütun | Resim
Q 120 kişiden 30'u A seçmiş. Daire grafiğinde A dilimi kaç derecedir? | 90 | 30 | 120 | 60
=== m8-olasilik | Çarkıfelek Sunucusu | 3 | Basit Olayların Olma Olasılığı
@ Yarışma | sahne | Yarışmacı=kadin, Yapımcı=adam+takim | Sen: Yarışma sunucusu
> Çarkta 8 eş dilim var.
[cark 100;200;0;100;300;0;100;500]
Yarışmacı: 100 gelme şansım ne kadar?
? Cevabın?
+ 3/8 :: 8 dilimden 3'ünde 100 yazıyor.
- 1/8 :: Tek dilim değil.
- 1/5 :: Farklı yazı sayısına değil dilim sayısına bakılır.
? Hangisinin gelme olasılığı daha fazla?
+ 0 gelmesi, 300 gelmesinden :: 2/8 > 1/8
- 500 gelmesi, 100 gelmesinden :: 1/8 < 3/8
- Hepsi eşit :: Dilim sayıları farklı.
@ Torba | sahne | Yarışmacı=kadin, Yapımcı=adam+takim | Sen: Yarışma sunucusu
> Final turu: torbadan top çekme.
[torba 🟡:{k};⚫:9]
$ Sarı çekme olasılığı 1/4 olsun. Sarı sayısını ayarla. | k | 1 | 9 | 1 | 3 | top | 3 / (3 + 9)
[]
% Olayları ayır. | Olasılığı 0: zarda 9 gelmesi | Olasılığı 1: zarda 10'dan küçük gelmesi | Arada: zarda tek gelmesi, tura gelmesi
Yarışmacı: 1'den 20'ye kadar kartlardan 5'in katı gelirse kazanacağım.
# Olasılığın yüzdesi kaçtır? | 20 | % | 5, 10, 15, 20: 4/20
? Bir olayın olasılığı 1,2 olabilir mi?
+ Hayır, olasılık 0 ile 1 arasındadır. :: İstenen durum, bütün durumlardan çok olamaz.
- Evet, çok olası demektir. :: En büyük olasılık 1'dir.
- Evet, iki denemede. :: Olasılık hiçbir zaman 1'i geçmez.
Q 30 kişilik sınıfta 18 kız var. Rastgele seçilen öğrencinin erkek olma olasılığı nedir? | 2/5 | 3/5 | 1/2 | 12/18
Q Zar atılınca asal sayı gelme olasılığı nedir? | 1/2 | 1/3 | 2/3 | 1/6
Q Olasılıkları eşit olan olaylara ne denir? | Eşit olasılıklı olaylar | Kesin olaylar | İmkânsız olaylar | Bağımlı olaylar
=== m8-ozdeslik | Kare Avlu | 4 | Cebirsel İfadeler ve Özdeşlikler
@ Avlu | avlu | Mimar=kadin+baret, Taş Ustası=adam+biyik | Sen: Avlu tasarımcısı
> Kenarı a metre olan kare avlu her iki yönde 3 metre büyütülecek.
[izgara 8;8;a + 3;a + 3]
Mimar: Yeni alan (a + 3)². Parçalara ayırıp hesapla.
? Açılımı hangisidir?
+ a² + 6a + 9 :: Bir kare, iki tane 3a'lık dikdörtgen, bir de 9'luk köşe.
- a² + 9 :: İki dikdörtgeni unuttun.
- a² + 3a + 9 :: 3a'dan iki tane var.
# a = 5 için yeni alan kaç m²? | 64 | m² | 8²
@ Kısa yol | avlu | Mimar=kadin+baret, Taş Ustası=adam+biyik | Sen: Avlu tasarımcısı
> Taş Ustası hesap makinesi istiyor, sen özdeşlik kullanıyorsun.
Taş Ustası: 101 × 99 kaç eder?
? Zihinden nasıl bulursun?
+ (100 + 1)(100 − 1) = 100² − 1² :: İki kare farkı özdeşliği.
- 100 × 100 :: 1 fazla bulursun.
- 101 + 99 :: Çarpma soruluyor.
# 101 × 99 kaçtır? | 9999 | | 10000 − 1
% Çarpanlarına ayrılmış hâlini eşle. | (x − 4)(x + 4): x² − 16 | (x + 5)²: x² + 10x + 25 | 3(x + 2): 3x + 6 | (x − 1)²: x² − 2x + 1
Q 4x² − 12x ifadesinin ortak çarpan parantezindeki hâli hangisidir? | 4x(x − 3) | 4(x − 12) | 2x(x − 6) | x(4x + 12)
Q (2x − 3)² açılımı hangisidir? | 4x² − 12x + 9 | 4x² − 9 | 2x² − 12x + 9 | 4x² + 12x + 9
Q x + y = 10 ve x − y = 4 ise x² − y² kaçtır? | 40 | 14 | 84 | 6
=== m8-dogrusal | Su Deposu Alarmı | 4 | Doğrusal Denklemler
@ Depo | ofis | Su Mühendisi=kadin+baret, Operatör=adam | Sen: Depo kontrolörü
> Depoda 20 ton su var, her saat 10 ton doluyor.
[cizgi 0,20; 1,30; 2,40; 3,50; 4,60]
? x saat sonraki su miktarı y için denklem hangisidir?
+ y = 10x + 20 :: Başlangıç 20, her saat 10 artıyor.
- y = 20x + 10 :: 1. saatte 30 oluyor ama 2. saatte 50 çıkar, uymaz.
- y = 30x :: Başlangıçta 20 ton vardı.
# Depo 150 tona kaç saatte ulaşır? | 13 | saat | 10x + 20 = 150
@ Eğim | santiye | Su Mühendisi=kadin+baret, Operatör=adam | Sen: Depo kontrolörü
> Boru hattının eğimini ayarlıyorsun.
[koor {m};0]
Su Mühendisi: Eğim, dikey değişimin yatay değişime oranıdır. Her 2 metre ilerleyince 1 metre yükselsin.
$ Doğrunun eğimini ayarla. | m | -2 | 2 | 0,25 | 0,5 | | 1 ÷ 2
? Eğimi negatif olan doğru nasıl görünür?
+ Soldan sağa giderken iner :: x artarken y azalır.
- Soldan sağa giderken çıkar :: Bu pozitif eğim.
- Yataydır :: Yatay doğrunun eğimi sıfırdır.
% Noktalar y = 2x + 1 üzerinde mi? | Üzerinde: (0; 1), (3; 7), (−1; −1) | Değil: (1; 2), (2; 4)
Q y = −3x + 5 doğrusunun eğimi kaçtır? | −3 | 5 | 3 | −5
Q 2x + y = 8 doğrusu y eksenini hangi noktada keser? | (0, 8) | (4, 0) | (8, 0) | (0, 4)
Q x/3 + 2 = 6 denkleminde x kaçtır? | 12 | 4 | 24 | 2
=== m8-esitsizlik | Köprü Bekçisi | 4 | Eşitsizlikler
@ Köprü | dag | Bekçi=adam+kep, Kamyoncu=kadin+kep | Sen: Köprü güvenlik uzmanı
> Eski köprü en çok 10 ton taşıyor.
Kamyoncu: Kamyonum boşken 4 ton. Her kasa yarım ton. Kaç kasa yükleyebilirim?
? Eşitsizliği kur.
+ 4 + 0,5x ≤ 10 :: "En çok" sözü eşitliği de içerir.
- 4 + 0,5x > 10 :: Bu köprüyü yıkar.
- 4x + 0,5 ≤ 10 :: Kasa sayısı 0,5 ile çarpılmalı.
# En çok kaç kasa yüklenebilir? | 12 | kasa | 0,5x ≤ 6
@ Ters dönen işaret | dag | Bekçi=adam+kep, Kamyoncu=kadin+kep | Sen: Köprü güvenlik uzmanı
> Bekçi bir eşitsizlikte takıldı.
[yazi −2x < 6]
Bekçi: İki tarafı −2'ye böldüm, x < −3 buldum.
? Doğru mu?
+ Hayır, negatife bölünce yön değişir: x > −3 :: x = 0 dene: 0 < 6 doğru, 0 da −3'ten büyük.
- Evet, doğru. :: x = −5 dene: 10 < 6 yanlış çıkar.
- Hayır, x < 3 olur. :: 6 ÷ (−2) = −3
[dogru -5;5;1;x:{x}]
$ x > −3 eşitsizliğini sağlayan EN KÜÇÜK tam sayıyı göster. | x | -5 | 5 | 1 | -2 | | −3 dahil değil.
% x ≥ 2 için ayır. | Sağlar: 2, 5, 100 | Sağlamaz: −4, 0, 1
Q 3x − 5 > 10 eşitsizliğinin çözümü hangisidir? | x > 5 | x < 5 | x > 15 | x > 3
Q "18 yaşından küçükler giremez." sözü giriş yaşı y için nasıl yazılır? | y ≥ 18 | y < 18 | y > 18 | y ≤ 18
Q 7 − x ≥ 4 eşitsizliğini sağlayan en büyük tam sayı kaçtır? | 3 | 4 | −3 | 11
=== m8-ucgen | Kurtarma Merdiveni | 5 | Üçgenler
@ Çadır direkleri | kamp | Rehber=kadin+kep, Kampçı=oglan | Sen: Kamp mühendisi
> Üç direkle üçgen bir kapı kurulacak.
Kampçı: Elimizde 4, 5 ve 10 metrelik direkler var.
? Bu üç direkle üçgen olur mu?
+ Hayır, 4 + 5 = 9 < 10 :: İki kenarın toplamı üçüncüden büyük olmalı.
- Evet, her üç direkle olur. :: İki kısa direk uç uca bile uzun olana yetişmiyor.
- Evet, dik üçgen olur. :: Üçgen bile oluşmuyor.
$ İki kenarı 4 ve 7 m olan üçgenin üçüncü kenarı için en büyük tam sayıyı bul. | x | 1 | 15 | 1 | 10 | m | 4 + 7'den küçük olmalı.
% Üçgen olur mu? | Olur: 3-4-5, 6-6-9 | Olmaz: 2-3-6, 5-5-10
@ Yangın | sokak | İtfaiyeci=kadin+baret, Mahalleli=adam | Sen: Kurtarma mühendisi
> Pencereye merdiven dayanacak.
[dik 6 m;8 m;?]
İtfaiyeci: Pencere 8 metre yukarıda. Merdivenin ayağı duvardan 6 metre uzakta.
? Merdivenin boyunu nasıl bulursun?
+ 6² + 8² = c² :: Dik üçgende Pisagor bağıntısı.
- 6 + 8 = c :: Merdiven duvarı ve yeri dolaşmıyor.
- 8² − 6² = c² :: Çıkarma, dik kenarı ararken yapılır.
# Merdiven kaç metre? | 10 | m | 36 + 64 = 100
Mahalleli: Yan evde 13 metrelik merdiven, duvardan 5 metre uzakta.
# Kaç metre yukarı ulaşır? | 12 | m | 169 − 25 = 144
Q Açıları 50°, 60° ve 70° olan üçgende en uzun kenar hangi açının karşısındadır? | 70° | 60° | 50° | Hepsi eşit
Q Dik kenarları 9 ve 12 cm olan dik üçgenin hipotenüsü kaç cm'dir? | 15 | 21 | 3 | 18
Q Kenarları 5 ve 9 cm olan üçgenin üçüncü kenarı hangisi OLAMAZ? | 4 | 5 | 10 | 13
=== m8-benzerlik | Ağacın Boyu | 5 | Eşlik ve Benzerlik
@ Gölge | orman | Ormancı=adam+hasir, Arkadaşın Bade=kiz | Sen: Saha ölçümcüsü
> Dev çınarın boyunu tırmanmadan ölçeceksin.
[tablo Cisim,Boy,Gölge; Çubuk,2 m,3 m; Çınar,?,24 m]
Ormancı: Güneş ışınları paralel geldiği için çubuk ve ağaç benzer üçgenler oluşturur.
# Çınarın boyu kaç metre? | 16 | m | 24 ÷ 3 × 2
? Benzer üçgenlerde ne eşittir?
+ Karşılıklı açılar :: Kenarlar ise orantılıdır.
- Karşılıklı kenarlar :: Kenarlar da eşit olsaydı eş üçgenler olurdu.
- Alanlar :: Alanlar benzerlik oranının karesi kadar farklıdır.
@ Maket | atolye | Maketçi=kadin+gozluk, Arkadaşın Bade=kiz | Sen: Saha ölçümcüsü
> Aynı ağacın maketi yapılıyor.
Maketçi: Benzerlik oranı 1/40 olsun.
# 16 metrelik ağaç makette kaç cm olur? | 40 | cm | 1600 cm ÷ 40
% Çiftleri ayır. | Eş: aynı kalıptan çıkan iki kiremit, aynı boy iki A4 kâğıt | Benzer ama eş değil: fotoğraf ve büyütülmüşü, bina ve maketi
? Kenarları 3-4-5 ve 6-8-10 olan üçgenlerin benzerlik oranı nedir?
+ 1/2 :: 3/6 = 4/8 = 5/10
- 1/4 :: Bu alanların oranı.
- 1/3 :: Kenarları karşılıklı oranla.
Q Benzerlik oranı 1 olan üçgenlere ne denir? | Eş üçgenler | Dik üçgenler | Ters üçgenler | Orantısız üçgenler
Q Boyu 1,5 m olan kişinin gölgesi 2 m iken 12 m gölgesi olan direk kaç metredir? | 9 | 16 | 8 | 10,5
Q Eş üçgenlerin karşılıklı kenarları için hangisi doğrudur? | Uzunlukları eşittir | Dik kesişirler | Toplamları 180'dir | Biri ötekinin iki katıdır
=== m8-donusum | Oyun Karakteri | 5 | Dönüşüm Geometrisi
@ Öteleme | ofis | Animatör=kadin+gozluk, Oyun Testçisi=oglan | Sen: Karakter animatörü
> Karakteri koordinat düzleminde sen oynatıyorsun.
[koor 0;0;K:{x},1]
Animatör: Karakter (−3, 1) noktasında. Bonus 5 birim sağda.
$ Karakteri 5 birim sağa ötele. x kaç olur? | x | -5 | 5 | 1 | 2 | | −3 + 5
? Ötelemede karakterin neyi değişir?
+ Yalnız yeri :: Boyu, biçimi ve yönü aynı kalır.
- Boyutu :: Öteleme büyütmez.
- Yönü :: Yönü yansıma değiştirir.
@ Ayna bölümü | ofis | Animatör=kadin+gozluk, Oyun Testçisi=oglan | Sen: Karakter animatörü
> Suya giren karakterin yansıması çizilecek.
[koor 0;0;K:2,3;S:2,-3]
? K'den S'ye hangi dönüşüm yapılmış?
+ x eksenine göre yansıma :: x aynı kaldı, y'nin işareti değişti.
- y eksenine göre yansıma :: O zaman x'in işareti değişirdi.
- 3 birim öteleme :: Aşağı ötelense 6 birim olurdu, ama karakter ters de döndü.
Oyun Testçisi: (4, −1) noktasını önce y eksenine göre yansıttım, sonra 2 birim yukarı öteledim.
? Yeni nokta neresi?
+ (−4, 1) :: Yansıma (−4, −1), öteleme (−4, 1).
- (4, 1) :: Yansıma x'in işaretini değiştirir.
- (−4, −3) :: Yukarı öteleme y'yi artırır.
% Hareketi dönüşümüyle eşle. | Öteleme: asansörün çıkması, çekmecenin açılması | Yansıma: aynadaki görüntü, ambulansın ters yazısı
Q (−2, 5) noktasının 4 birim aşağı ötelenmesiyle hangi nokta elde edilir? | (−2, 1) | (−6, 5) | (2, 5) | (−2, 9)
Q (3, −7) noktasının x eksenine göre yansıması hangisidir? | (3, 7) | (−3, −7) | (−3, 7) | (7, 3)
Q Yansıma ve ötelemede şekil ile görüntüsü arasındaki ilişki nedir? | Eştirler | Benzerdirler ama eş değildirler | Alanları farklıdır | Açıları değişir
=== m8-cisim | Ambalaj Tasarımcısı | 5 | Geometrik Cisimler
@ Kutu | ofis | Pazarlamacı=kadin+takim, Üretimci=adam+baret | Sen: Ambalaj tasarımcısı
> Yeni çayın kutusu silindir olacak. π = 3 al.
Pazarlamacı: Taban yarıçapı 5 cm, yüksekliği 12 cm.
? Silindirin yan yüzü açılınca hangi şekil olur?
+ Dikdörtgen :: Bir kenarı tabanın çevresi, öbürü yükseklik.
- Daire :: Daireler taban ve kapak.
- Üçgen :: Koninin yanı daire dilimidir.
# Etiketin (yan yüzün) alanı kaç cm²? | 360 | cm² | 2 × 3 × 5 × 12
# Kutunun hacmi kaç cm³? | 900 | cm³ | 3 × 5 × 5 × 12
@ Vitrin | magaza | Pazarlamacı=kadin+takim, Üretimci=adam+baret | Sen: Ambalaj tasarımcısı
> Vitrine başka cisimler de konacak.
[prizma 4;3;5;1]
% Cisimleri özelliğiyle eşle. | Prizma: iki eş tabanı var | Piramit: yan yüzleri üçgen, tek tabanı çokgen | Koni: tek dairesel tabanı ve tepesi var | Silindir: iki eş dairesel tabanı var
Üretimci: Yarıçapı iki katına çıkarıp yüksekliği yarıya indirsek hacim değişir mi?
? Cevabın?
+ Evet, hacim iki katına çıkar. :: Yarıçap 2 kat → 4 kat, yükseklik yarım → 2 kat.
- Hayır, aynı kalır. :: Yarıçapın karesi alınır.
- Evet, yarıya iner. :: Taban alanı 4 katına çıkıyor.
# Altıgen prizmanın kaç yüzü vardır? | 8 | yüz | 6 yan yüz, 2 taban
Q Yarıçapı 2 cm, yüksekliği 10 cm olan silindirin hacmi kaç cm³'tür? (π = 3) | 120 | 60 | 40 | 240
Q Kare piramidin kaç ayrıtı vardır? | 8 | 5 | 12 | 6
Q Silindirin açınımında kaç daire bulunur? | 2 | 1 | 3 | 0
`);
