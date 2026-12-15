/* 6. sınıf Matematik canlandırmaları (dil: sim/canla.js). */
SIM.canla(`
=== m6-carpan | Karınca Ordusu | 1 | Bir Doğal Sayının Çarpanları ve Katları
@ Sıra düzeni | bahce | Bando Şefi=kadin+takim, Trampetçi=oglan+kep | Sen: Bando düzenleyicisi
> Törende 24 bandocu dikdörtgen biçiminde dizilecek.
[izgara 8;3;8 kişi;3 sıra]
Bando Şefi: 3 sırada 8'er kişi olur. Başka nasıl dizebiliriz?
? Hangisi OLMAZ?
+ 5 sırada eşit kişi :: 24, 5'e kalansız bölünmez; 5 çarpan değildir.
- 4 sırada 6'şar kişi :: 4 × 6 = 24, bu olur.
- 2 sırada 12'şer kişi :: 2 × 12 = 24, bu da olur.
# 24'ün kaç tane çarpanı vardır? | 8 | çarpan | 1, 2, 3, 4, 6, 8, 12, 24
% 24 için ayır. | Çarpanı: 3, 6, 12 | Katı: 48, 72 | İkisi de değil: 10, 30
@ Geçiş zamanı | bahce | Trampetçi=oglan+kep, Zilci=kiz, Bando Şefi=kadin+takim | Sen: Bando düzenleyicisi
> Ritim provası.
Trampetçi: Ben 4 vuruşta bir çalıyorum.
Zilci: Ben de 6 vuruşta bir.
# İlk kez hangi vuruşta birlikte çalarlar? | 12 | vuruş | 4 ve 6'nın ortak katlarının en küçüğü
? Bir sayının kaç tane katı vardır?
+ Sonsuz :: 24, 48, 72… diye sürer.
- 8 :: Bu çarpan sayısı.
- Yalnız kendisi :: Kendisi ilk katıdır, devamı gelir.
Q 36'nın çarpanı olmayan sayı hangisidir? | 8 | 9 | 12 | 18
Q 7'nin 50'den küçük en büyük katı kaçtır? | 49 | 42 | 47 | 56
Q Her doğal sayının hem çarpanı hem katı olan sayı hangisidir? | Kendisi | 1 | 0 | 2
=== m6-bolunebilme | Kolici | 1 | Bölünebilme Kriterleri
@ Depo | fabrika | Depocu=adam+baret, Şoför=kadin+kep | Sen: Paketleme sorumlusu
> Ürünler artmadan kolilenecek. Bölme yapmadan karar vermelisin.
[buyuk 4 572; kutu süt]
Depocu: 2'li, 3'lü, 5'li ve 9'lu kolilerimiz var. Hangisi artmaz?
? 4 572 sayısı 9'a kalansız bölünür mü?
+ Evet, rakamları toplamı 18. :: 4+5+7+2 = 18, 18 de 9'un katıdır.
- Hayır, son rakamı 9 değil. :: 9 için rakamların toplamına bakılır.
- Hayır, çift sayı. :: Çift olması engel değil.
% 4 572 için koli seç. | Artmaz: 2'li, 3'lü, 9'lu | Artar: 5'li, 10'lu
@ Eksik rakam | fabrika | Şoför=kadin+kep, Depocu=adam+baret | Sen: Paketleme sorumlusu
> Etiketin bir rakamı silinmiş.
[buyuk 63▢; sayı 5 ve 2'ye bölünüyor]
# ▢ hangi rakamdır? | 0 | | 5 için 0 ya da 5, 2 için çift olmalı.
[buyuk 71▢; sayı 3'e bölünüyor]
? ▢ yerine hangileri gelebilir?
+ 1, 4, 7 :: 7+1=8; 9, 12, 15 toplamlarını verirler.
- 0, 3, 6 :: Toplam 8, 11, 14 olur; 3'ün katı değil.
- 2, 5, 8 :: Toplam 10, 13, 16 olur.
~ 4'e bölünüp bölünmediğini bulma adımlarını sırala. | Sayının son iki basamağını al | 4'e böl | Kalan sıfır mı, bak | Karar ver
# 1 3▢2 sayısı 4'e bölünüyor. ▢ yerine gelebilecek en büyük rakam kaç? | 9 | | 92 ÷ 4 = 23
Q Hangi sayı 6'ya kalansız bölünür? | 348 | 345 | 238 | 1 001 | 6'ya bölünen sayı hem 2'ye hem 3'e bölünür.
Q 10'a bölünen bir sayı kesinlikle hangilerine de bölünür? | 2 ve 5 | 3 ve 4 | 4 ve 9 | 3 ve 5
Q 2 35▢ sayısı 9'a bölünüyorsa ▢ kaçtır? | 8 | 0 | 1 | 5
=== m6-asal | Asal Ajan | 1 | Asal Sayılar ve Asal Çarpanlar
@ Şifre odası | ofis | Ajan Şefi=kadin+takim+gozluk, Ajan Kutay=adam+takim | Sen: Şifre ajanı
> Şifreler asal sayılarla kuruluyor.
Ajan Şefi: Asal sayının yalnız iki çarpanı vardır: 1 ve kendisi.
% Sayıları ayır. | Asal: 2, 13, 29, 31 | Asal değil: 9, 21, 27, 39
? 1 neden asal değildir?
+ Yalnız bir çarpanı olduğu için :: Asal sayının tam iki farklı çarpanı olmalı.
- Çok küçük olduğu için :: 2 de küçük ama asal.
- Tek sayı olduğu için :: 3, 5, 7 de tek ve asal.
? Tek çift asal sayı hangisidir?
+ 2 :: Diğer bütün çift sayılar 2'ye bölünür.
- 4 :: 2 × 2
- 6 :: 2 × 3
@ Çözüm | ofis | Ajan Şefi=kadin+takim+gozluk, Ajan Kutay=adam+takim | Sen: Şifre ajanı
> Gelen mesaj: 60. Asal çarpanlarına ayır.
[yazi 60 ÷ 2 = 30;30 ÷ 2 = 15;15 ÷ 3 = 5;5 ÷ 5 = 1]
Ajan Kutay: Çarpan ağacının dallarında yalnız asallar kalmalı.
? 60'ın asal çarpanlarıyla yazılışı hangisidir?
+ 2² × 3 × 5 :: 4 × 3 × 5 = 60
- 2 × 3 × 5 :: 30 eder.
- 4 × 15 :: 4 ve 15 asal değil.
# 2 × 3² × 5 çarpımı hangi sayıdır? | 90 | | 2 × 9 × 5
# 84'ün kaç farklı asal çarpanı var? | 3 | | 84 = 2 × 2 × 3 × 7
Q Hangisi asal sayıdır? | 37 | 33 | 51 | 49
Q 45'in asal çarpanları hangileridir? | 3 ve 5 | 9 ve 5 | 3, 5 ve 9 | 1 ve 45
Q 20'den küçük kaç asal sayı vardır? | 8 | 7 | 9 | 10
=== m6-deneysel | Zar Laboratuvarı | 2 | Deneysel Olasılık
@ Deney | laboratuvar | Bilim İnsanı=kadin+onluk, Asistan=adam+onluk | Sen: Deney sorumlusu
> Bir çarkı çok kez çevirip sonuçları yazıyorsun.
[cark Kırmızı;Mavi;Sarı;Yeşil]
Asistan: 20 kez çevirdik, 7'si kırmızı geldi.
# Kırmızının göreceli sıklığını yüzde olarak bul. | 35 | % | 7/20 = 35/100
[tablo Deneme,Kırmızı; 20,7; 100,28; 1000,252]
? Deneme sayısı arttıkça ne oluyor?
+ Sonuç 1/4'e yaklaşıyor. :: 252/1000 ≈ 0,25. Deney sayısı artınca tahmin güçlenir.
- Sonuç tamamen rastgele kalıyor. :: Oran gittikçe 0,25'e yaklaşıyor.
- Kırmızı hiç gelmiyor. :: 252 kez geldi.
@ Hileli zar mı | laboratuvar | Şüpheci=adam+gozluk, Bilim İnsanı=kadin+onluk | Sen: Deney sorumlusu
> Bir oyuncu zarın hileli olduğunu söylüyor.
[sutun 1,48; 2,52; 3,47; 4,51; 5,50; 6,352]
Şüpheci: 600 kez attım, sonuç bu!
? Yorumun nedir?
+ Zar büyük olasılıkla hileli, 6 beklenenden çok fazla. :: Adil zarda her yüz yaklaşık 100 kez gelirdi.
- Zar adil, böyle olur. :: 352, 100'ün üç katından fazla.
- Hiçbir şey söylenemez. :: 600 deneme güçlü bir kanıt.
# 6 gelmesinin göreceli sıklığı kaçta kaçtır? 600 atışta 352 gelişi ondalık olarak yaklaşık 0,59. 6 DIŞINDA gelen kaç atış var? | 248 | atış | 600 − 352
% Ayır. | Deneyle bulunur: 50 atışta 23 tura, penaltıların kaçının gol olduğu | Hesapla bulunur: adil zarda 4 gelme olasılığı
Q Deneysel olasılık nasıl bulunur? | İstenen sonucun sayısı toplam deneme sayısına bölünerek | Yalnız tahmin edilerek | Zarın yüzleri toplanarak | Deneme sayısı istenen sonuca bölünerek
Q 50 atışın 30'unda basket atan oyuncunun deneysel olasılığı nedir? | 3/5 | 1/2 | 3/10 | 5/3
Q Deneysel olasılığın teorik değere yaklaşması için ne yapılmalıdır? | Deneme sayısı artırılmalı | Deney durdurulmalı | Yalnız bir kez denenmeli | Para değiştirilmeli
=== m6-ondalik | Kuyumcunun Terazisi | 3 | Ondalık Gösterimleri Çözümleme
@ Dükkân | magaza | Kuyumcu=adam+gozluk+biyik, Müşteri=kadin | Sen: Kuyumcu çırağı
> Altında virgülden sonraki her basamak önemli.
[buyuk 24,375; gram]
Kuyumcu: Virgülden sonra sırayla onda birler, yüzde birler, binde birler gelir.
# 24,375 sayısında 7'nin basamak değeri kaçtır? | 0,07 | | Yüzde birler basamağı
? 24,375 nasıl okunur?
+ Yirmi dört tam binde üç yüz yetmiş beş :: Son basamak binde birler.
- Yirmi dört tam yüzde üç yüz yetmiş beş :: Üç basamak olduğu için binde.
- Yirmi dört bin üç yüz yetmiş beş :: Virgül var, tam kısmı 24.
@ Karşılaştırma | magaza | Kuyumcu=adam+gozluk+biyik, Müşteri=kadin | Sen: Kuyumcu çırağı
> İki yüzük arasında kalındı.
Müşteri: Biri 3,5 gram, öbürü 3,45 gram. 45 daha büyük değil mi?
? Ne dersin?
+ Hayır, 3,50 > 3,45 :: Basamak sayısını eşitleyince görülür.
- Evet, 45 > 5 :: Onda birlere bak: 5 > 4.
- İkisi eşit :: Aralarında 0,05 gram var.
# 5 + 0,2 + 0,008 toplamı hangi sayıdır? | 5,208 | | Yüzde birler basamağı 0
~ Hafiften ağıra sırala. | 2,09 g | 2,19 g | 2,9 g | 2,95 g
[buyuk 7,846; onda birler basamağına yuvarla]
# Kaç olur? | 7,8 | | Yüzde birler basamağı 4, aşağı yuvarlanır.
Q 0,6 ile 0,60 için hangisi doğrudur? | Eşittir | 0,60 daha büyüktür | 0,6 daha büyüktür | Karşılaştırılamaz
Q 4 × 1 + 3 × 0,1 + 9 × 0,001 hangi sayıdır? | 4,309 | 4,39 | 4,039 | 43,09
Q 12,675 yüzde birler basamağına yuvarlanınca kaç olur? | 12,68 | 12,67 | 12,7 | 13
=== m6-kesir-bolme | Adil Paylaşım | 3 | Kesir-Bölme İlişkisi
@ Piknik | orman | Barış=oglan, Melis=kiz, Öğretmen=kadin+kep | Sen: Paylaştırma sorumlusu
> 3 pide, 4 kişi. Kimse aç kalmayacak, hiç artmayacak.
[kesir 3/4]
Barış: 3'ü 4'e bölemeyiz ki!
? Ne dersin?
+ Bölebiliriz, her birimize 3/4 pide düşer. :: 3 ÷ 4 = 3/4. Kesir aynı zamanda bir bölme işlemidir.
- Biri pide yemesin. :: Eşit paylaşım olmaz.
- Her birimize 4/3 düşer. :: Bu bir pideden fazla, pideler yetmez.
# Kişi başına düşen pideyi ondalık yaz. | 0,75 | pide | 3 ÷ 4
@ Su | orman | Melis=kiz, Barış=oglan, Öğretmen=kadin+kep | Sen: Paylaştırma sorumlusu
> 7 litre su, 5 matara.
Melis: Her mataraya 1 litre koyduk, 2 litre arttı. Onu da paylaştıralım.
? Her matarada kaç litre olur?
+ 1 tam 2/5 :: 7 ÷ 5 = 7/5 = 1 tam 2/5
- 5/7 :: Bölünen paya, bölen paydaya yazılır.
- 1 tam 1/5 :: Artan 2 litre 5'e bölünür.
# 1 tam 2/5 litre ondalık olarak kaç litredir? | 1,4 | L | 2 ÷ 5 = 0,4
% Bölmeyi kesriyle eşle. | 1/2: 1 ÷ 2, 5 ÷ 10 | 3/5: 3 ÷ 5, 6 ÷ 10 | 2: 4 ÷ 2, 8 ÷ 4
? 1 ÷ 3 işleminin ondalık gösterimi nasıldır?
+ 0,333… diye devreder :: Bölme bitmez, 3 tekrar eder.
- 0,3 tam olarak :: 3 × 0,3 = 0,9 eder, 1 etmez.
- 1,3 :: 1'den küçük olmalı.
Q 5 ÷ 8 hangi kesre eşittir? | 5/8 | 8/5 | 1/8 | 5/1
Q 9 metre kurdele 4 pakete eşit bölünürse her pakete kaç metre düşer? | 2,25 | 2,5 | 2,4 | 4,9
Q 2/9 kesrinin ondalık gösterimi için hangisi doğrudur? | Devirlidir | 0,29'dur | 2,9'dur | 4,5'tir
=== m6-kesir-problem | Pastane Siparişi | 3 | Kesirlerle Dört İşlem İçeren Problem Çözme
@ Hamur | mutfak | Pasta Ustası=kadin+asci, Yamak=oglan+asci | Sen: Pastane kalfası
> Siparişler kesirlerle geldi.
[kesir 1/2;1/3]
Pasta Ustası: Kek için 1/2 kg, kurabiye için 1/3 kg şeker gerekiyor.
? Toplam kaç kg şeker?
+ 5/6 :: 3/6 + 2/6
- 2/5 :: Pay ve paydalar ayrı ayrı toplanmaz.
- 1/6 :: Bu, farklarıdır.
Yamak: Dolapta 2 kg şeker var. Her tepsiye 1/4 kg koyarsak kaç tepsi yaparız?
# Kaç tepsi? | 8 | tepsi | 2 ÷ 1/4 = 2 × 4
@ Teslimat | mutfak | Pasta Ustası=kadin+asci, Müşteri=adam | Sen: Pastane kalfası
> Müşteri siparişini aldı.
Müşteri: 60 kurabiyenin 2/5'i çikolatalı olsun.
# Kaç kurabiye çikolatalı? | 24 | kurabiye | 60 ÷ 5 × 2
Müşteri: Kalanların yarısı da fındıklı olsun.
# Kaç kurabiye fındıklı? | 18 | kurabiye | Kalan 36. Yarısı?
? 3/4'ün 2/3'ü kaçtır?
+ 1/2 :: 6/12 = 1/2
- 5/7 :: Çarpmada pay payla, payda paydayla çarpılır.
- 17/12 :: Bu toplamları.
% İşlemi seç. | Çarpma: bir sayının 3/5'ini bulmak, yarımın yarısı | Bölme: 3 litreyi 1/2 litrelik şişelere koymak | Toplama: 1/4 kg ile 1/2 kg'ı birleştirmek
Q 5/6 − 1/4 işleminin sonucu kaçtır? | 7/12 | 4/2 | 1/3 | 13/12
Q 3 ÷ 3/5 işleminin sonucu kaçtır? | 5 | 9/5 | 1/5 | 15
Q Deposunun 3/8'i dolu araca 20 litre konunca yarısı doluyor. Depo kaç litredir? | 160 | 80 | 120 | 100 | 1/2 − 3/8 = 1/8; 1/8'i 20 litre ise tamamı 160 litredir.
=== m6-uzunluk | Marangozun Ölçüsü | 3 | Uzunluk Ölçme
@ Ölçü | atolye | Marangoz=adam+biyik, Müşteri=kadin | Sen: Marangoz çırağı
> Ölçüler farklı birimlerle yazılmış. İki kez ölç, bir kez kes!
Müşteri: Rafın boyu 1,2 metre olsun.
# 1,2 metre kaç santimetredir? | 120 | cm | 1 m = 100 cm
Marangoz: Tahtanın kalınlığı 18 milimetre.
# 18 mm kaç cm'dir? | 1,8 | cm | 10 mm = 1 cm
% Uygun birimi seç. | Kilometre: iki şehir arası, nehir boyu | Metre: odanın eni, halı boyu | Milimetre: vida kalınlığı, madenî para kalınlığı
@ Kesim | atolye | Marangoz=adam+biyik, Müşteri=kadin | Sen: Marangoz çırağı
> 3 metrelik bir tahtan var.
[tablo Parça,Uzunluk; Raf,1‚2 m; Yan,45 cm; Yan,45 cm]
? Kesim için önce ne yaparsın?
+ Bütün ölçüleri aynı birime çeviririm. :: Farklı birimler doğrudan toplanmaz.
- 1,2 + 45 + 45 toplarım. :: Metre ile santimetre karıştı.
- Göz kararı keserim. :: Tahta boşa gidebilir.
# Parçalar toplam kaç cm eder? | 210 | cm | 120 + 45 + 45
# 3 metrelik tahtadan kaç cm artar? | 90 | cm | 300 − 210
~ Kısadan uzuna sırala. | 85 mm | 12 cm | 0,5 m | 60 cm | 1 m
Q 3,5 km kaç metredir? | 3500 | 350 | 35 | 35 000
Q 2 m 5 cm kaç cm'dir? | 205 | 25 | 250 | 2005
Q 450 mm kaç metredir? | 0,45 | 4,5 | 45 | 0,045
=== m6-kesikli | Takımın İstatistikçisi | 4 | Kategorik ve Nicel (Kesikli) Veri Dağılımları
@ Maç verisi | spor | Antrenör=kadin+kep, Oyuncu Kaan=oglan+forma | Sen: Takım istatistikçisi
> Basketbol takımının verilerini sen tutuyorsun.
% Veriyi ayır. | Kategorik: oyuncunun mevkisi, forma rengi | Kesikli: atılan basket sayısı, faul sayısı | Sürekli: boy uzunluğu, koşu süresi
[sutun 1. maç,12; 2. maç,18; 3. maç,9; 4. maç,21]
Antrenör: Kaan'ın dört maçtaki sayıları. Ortalaması kaç?
# Aritmetik ortalamayı bul. | 15 | sayı | 60 ÷ 4
# Verinin açıklığı kaçtır? | 12 | | En büyük − en küçük
@ Karar | spor | Antrenör=kadin+kep, Oyuncu Kaan=oglan+forma, Oyuncu Mert=oglan+forma | Sen: Takım istatistikçisi
> Son dakikada kimi oynatmalı?
[tablo Maç,Kaan,Mert; 1,12,14; 2,18,15; 3,9,16; 4,21,15]
# Mert'in ortalaması kaç? | 15 | sayı | 14 + 15 + 16 + 15 = 60
? Ortalamaları eşit. İstikrarlı oyuncu hangisi?
+ Mert, çünkü açıklığı 2. :: Verileri ortalamaya daha yakın.
- Kaan, çünkü 21 atmış. :: Ama 9 attığı maç da var.
- Fark yok. :: Dağılımları çok farklı.
?? Antrenöre önerin?
* Kazanmamız kesin gibi, istikrarlı Mert oynasın. :: Mert 15 sayıyla beklentiyi karşıladı.
* Çok gerideyiz, Kaan'ı deneyelim. :: Risk aldın: Kaan 20 sayı attı!
Q 4, 7, 7, 10, 12 verisinin aritmetik ortalaması kaçtır? | 8 | 7 | 10 | 40
Q Sayılarak elde edilen veriye ne denir? | Kesikli veri | Sürekli veri | Kategorik veri | Rastgele veri
Q Bir gruptaki en büyük ve en küçük değer farkına ne denir? | Açıklık | Ortalama | Tepe değer | Sıklık
=== m6-surekli | Sera Bekçisi | 4 | Kategorik ve Nicel (Sürekli) Veri Dağılımları
@ Ölçüm | tarla | Ziraatçı=kadin+hasir, Çiftçi=adam+hasir | Sen: Sera veri uzmanı
> Seranın sıcaklığını gün boyu ölçüyorsun.
[cizgi 06,14; 09,19; 12,26; 15,28; 18,21]
? Sıcaklık neden çizgi grafiğiyle gösterildi?
+ Zamanla sürekli değişen bir veri olduğu için :: Çizgi, aradaki değişimi de gösterir.
- Kategorik olduğu için :: Kategorikte sütun ya da daire grafiği kullanılır.
- Sayılarak bulunduğu için :: Sıcaklık ölçülerek bulunur.
# En yüksek ve en düşük sıcaklık farkı kaç derece? | 14 | °C | 28 − 14
? Saat 10.30'da sıcaklık yaklaşık kaç olabilir?
+ 22 - 23 derece :: 19 ile 26 arasında, ortaya yakın.
- 30 derece :: Günün en yükseği 28.
- 14 derece :: Bu sabah 6'daki değer.
@ Grafik seç | ofis | Ziraatçı=kadin+hasir, Çiftçi=adam+hasir | Sen: Sera veri uzmanı
> Rapora uygun grafikleri seçiyorsun.
% Veriye uygun grafiği seç. | Çizgi grafiği: fidenin haftalık boyu, gün içindeki nem | Sütun grafiği: türlere göre fide sayısı, ayda toplanan kasa sayısı
[cizgi 1.,4; 2.,7; 3.,9; 4.,15]
Çiftçi: Fidenin boyu hafta hafta, santimetre olarak.
? En hızlı hangi haftalar arasında büyümüş?
+ 3. ve 4. hafta :: 6 cm uzadı, çizgi en dik orada.
- 1. ve 2. hafta :: 3 cm uzadı.
- 2. ve 3. hafta :: 2 cm uzadı.
# Dört ölçümün ortalaması kaç cm? | 8,75 | cm | 35 ÷ 4
Q Hangisi sürekli veridir? | Bir koşucunun süresi | Sınıftaki öğrenci sayısı | Göz rengi | Kitap sayısı
Q Çizgi grafiğinde çizginin yatay olması ne anlatır? | Değerin değişmediğini | Değerin arttığını | Ölçümün yapılmadığını | Değerin sıfır olduğunu
Q 36,2 - 36,8 - 37,4 ölçümlerinin ortalaması kaçtır? | 36,8 | 37 | 36,5 | 37,2
=== m6-kesen | Tren Yolu Mühendisi | 5 | İki Paralel Doğrunun Bir Kesenle Oluşturduğu Açılar
@ Makas | tren | Mühendis=kadin+baret, Makasçı=adam+kep | Sen: Ray mühendisi
> İki paralel rayı bir yol kesiyor. Açılardan birini bilmek hepsini bulmaya yeter.
[kesen 70;70°;?]
Mühendis: Üst rayda açı 70 derece. Alt raydaki aynı konumdaki açı?
? Bu iki açıya ne denir?
+ Yöndeş açılar, ölçüleri eşittir. :: Paralel doğrularda yöndeş açılar eştir.
- Ters açılar :: Ters açılar aynı köşede karşılıklıdır.
- Bütünler açılar :: Bütünler açıların toplamı 180'dir.
# Soru işaretli açı kaç derece? | 70 | ° | Yöndeş açı
# 70 derecenin komşu bütünleri kaç derece? | 110 | ° | 180 − 70
@ Yeni kavşak | tren | Mühendis=kadin+baret, Makasçı=adam+kep | Sen: Ray mühendisi
> Yol başka bir açıyla geçecek.
[kesen {x};{x}°;{x}°]
$ Yolun raylarla yaptığı açıyı 120 derecenin bütünleri olacak biçimde ayarla. | x | 30 | 150 | 5 | 60 | ° | 180 − 120
Makasçı: Kavşakta kaç farklı açı ölçüsü var, sekiz açı saydım!
? Dik olmayan bir kesende kaç farklı ölçü oluşur?
+ 2 :: Biri dar, biri geniş; dörder tane.
- 8 :: Sekiz açı var ama çoğu eşit.
- 4 :: Ters ve yöndeş açılar eşit olduğu için ikiye iner.
% Eşit mi, bütünler mi? | Eşit: ters açılar, yöndeş açılar, iç ters açılar | Toplamı 180: komşu bütünler açılar
Q Paralel iki doğruda iç ters açılardan biri 65° ise öbürü kaç derecedir? | 65 | 115 | 25 | 130
Q Ters açılar için hangisi doğrudur? | Ölçüleri eşittir | Toplamları 90'dır | Toplamları hep 180'dir | Komşudurlar
Q Kesen, paralel doğrulara dikse oluşan bütün açılar kaç derecedir? | 90 | 45 | 60 | 180
=== m6-ucgen-aci | Yelkenin Açıları | 5 | Üçgenin Açıları
@ Yelken yapımı | gemi | Yelken Ustası=kadin+kep, Denizci=adam+biyik | Sen: Yelken tasarımcısı
> Üçgen yelkenin iki açısı belli.
[ucgen 60;70;60°;70°;?]
Yelken Ustası: Üçgen kâğıdın üç köşesini koparıp yan yana koyarsan düz bir çizgi olur.
? Bu deney neyi gösterir?
+ Üçgenin iç açıları toplamı 180 derecedir. :: Doğru açı 180 derecedir.
- Üçgenin kenarları eşittir. :: Açılarla ilgili bir deney.
- Toplam 360 derecedir. :: 360 dörtgenin iç açıları toplamı.
# Tepe açısı kaç derece? | 50 | ° | 180 − 60 − 70
@ Dış açı | gemi | Yelken Ustası=kadin+kep, Denizci=adam+biyik | Sen: Yelken tasarımcısı
> Bayrak direği yelkenin dışındaki açıdan geçiyor.
Denizci: İç açılardan ikisi 45 ve 75 derece. Üçüncü köşedeki dış açıyı bulmam gerek.
# Dış açı kaç derece? | 120 | ° | Komşu olmayan iki iç açının toplamı
% Üçgenleri açılarına göre ayır. | Dar açılı: 60-60-60, 50-60-70 | Dik açılı: 90-45-45, 30-60-90 | Geniş açılı: 110-40-30
[ucgen {x};50;{x}°;50°]
$ Yelken dik üçgen olsun: sol alt açıyı ayarla, tepe 40 derece kalsın. | x | 30 | 110 | 5 | 90 | ° | 180 − 50 − 40
? Bir üçgende iki geniş açı olabilir mi?
+ Hayır, toplamları 180'i aşar. :: İki geniş açı tek başına 180'den büyüktür.
- Evet, olabilir. :: 100 + 100 = 200 olurdu.
- Yalnız büyük üçgende olur. :: Büyüklük açıların toplamını değiştirmez.
Q İkizkenar üçgenin tepe açısı 40° ise taban açılarından biri kaç derecedir? | 70 | 40 | 140 | 60
Q Üçgenin dış açıları toplamı kaç derecedir? | 360 | 180 | 540 | 90
Q İki açısı 35° ve 55° olan üçgen nasıl bir üçgendir? | Dik açılı | Geniş açılı | Eşkenar | Dar açılı
=== m6-dortgen | Dörtgenler Mahkemesi | 5 | Yamuk, Paralelkenar, Eşkenar Dörtgen, Dikdörtgen ve Karenin Kenar, Açı ve Köşegen Özellikleri
@ Kimlik tespiti | salon | Hâkim Cetvel=kadin+takim, Bay Yamuk=adam+takim, Bayan Kare=kadin | Sen: Geometri bilirkişisi
> Dörtgenler kimlik davası açmış. Bilirkişi sensin.
[dortgen eşkenar;1]
Hâkim Cetvel: Sanığın dört kenarı eşit, köşegenleri dik kesişiyor ama açıları 90 derece değil. Kim bu?
? Kararın?
+ Eşkenar dörtgen :: Kareden farkı açılarının dik olmaması.
- Dikdörtgen :: Dikdörtgenin açıları diktir.
- Yamuk :: Yamuğun dört kenarı eşit olmak zorunda değildir.
Bayan Kare: Ben hem dikdörtgenim hem eşkenar dörtgenim diyorum, inanmıyorlar!
? Kare haklı mı?
+ Evet, ikisinin de bütün özelliklerini taşır. :: Dört açısı dik, dört kenarı eşit.
- Hayır, yalnız karedir. :: Özellikleri kontrol et: hepsi sağlanıyor.
- Yalnız dikdörtgendir. :: Dört kenarı da eşit.
@ Deliller | salon | Hâkim Cetvel=kadin+takim, Bay Yamuk=adam+takim, Bayan Kare=kadin | Sen: Geometri bilirkişisi
> Delilleri dosyalara yerleştir.
% Köşegenlere göre ayır. | Uzunlukları eşit: kare, dikdörtgen | Uzunlukları eşit olmayabilir: paralelkenar, eşkenar dörtgen
[dortgen paralelkenar]
Hâkim Cetvel: Paralelkenarın bir açısı 65 derece.
# Komşu açısı kaç derece? | 115 | ° | Komşu açılar bütünler.
[dortgen yamuk]
Bay Yamuk: Benim yalnız iki kenarım paralel. Sol açılarım 70 ve x derece.
# x kaç derece? | 110 | ° | Paralel kenarlar arasındaki iki açı toplamı 180
Q Köşegenleri hem eşit hem dik kesişen dörtgen hangisidir? | Kare | Dikdörtgen | Paralelkenar | Eşkenar dörtgen
Q Dörtgenin iç açıları toplamı kaç derecedir? | 360 | 180 | 540 | 270
Q Her dikdörtgen aynı zamanda hangisidir? | Paralelkenar | Kare | Eşkenar dörtgen | Üçgen
=== m6-bilinmeyen | Gizemli Kutu | 6 | Bilinmeyen Nicelikler
@ Sihirbaz | sahne | Sihirbaz=adam+takim, Yardımcı=kadin | Sen: Sihirbazın çırağı
> Sihirbaz kutuda kaç top olduğunu söylemiyor. Ona x diyoruz.
[terazi 11;11;x + 4;11]
Sihirbaz: Kutuya 4 top ekledim, 11 oldu!
? Bunu cebirle nasıl yazarsın?
+ x + 4 = 11 :: x kutudaki ilk top sayısı.
- 4x = 11 :: 4x, 4 tane x demek.
- x = 11 + 4 :: Eklendikten sonra 11 oldu.
# x kaçtır? | 7 | top | 11 − 4
@ İfadeler | sahne | Sihirbaz=adam+takim, Yardımcı=kadin | Sen: Sihirbazın çırağı
> Cümleleri cebirsel ifadeye çevir.
% Eşleştir. | 3x: bir sayının 3 katı | x − 5: bir sayının 5 eksiği | x/2: bir sayının yarısı | 2x + 1: bir sayının 2 katının 1 fazlası
Yardımcı: Bir bilet x lira. 3 bilet ve 20 liralık patlamış mısır aldım.
# x = 50 için 3x + 20 kaç lira eder? | 170 | TL | 3 × 50 + 20
? 5a ifadesinde 5 ve a neyi gösterir?
+ 5 katsayı, a değişken :: a değişebilir, 5 sabittir.
- 5 değişken, a katsayı :: Değişen harfle gösterilir.
- İkisi de bilinmeyen :: 5'in değeri belli.
Q Bir sayının 4 katının 7 eksiği hangisidir? | 4x − 7 | 4(x − 7) | 7 − 4x | x/4 − 7
Q a = 6 için 2a + 5 kaçtır? | 17 | 31 | 13 | 22
Q Bir kenarı k cm olan karenin çevresi hangisidir? | 4k | k + 4 | k² | 2k
=== m6-oruntu | Masa Düzeni | 6 | Örüntü
@ Davet | restoran | Şef Garson=adam+onluk, Müşteri=kadin+takim | Sen: Salon müdürü
> Masalar yan yana eklendikçe sandalye sayısı değişiyor.
[oruntu 4;6;8;?]
Şef Garson: Bir masada 4 kişi, iki masa birleşince 6, üç masa birleşince 8 kişi oturuyor.
# 4 masa birleşince kaç kişi oturur? | 10 | kişi | Her masada 2 artıyor.
? n masa için kural hangisidir?
+ 2n + 2 :: n = 1 için 4, n = 2 için 6.
- 4n :: n = 2 için 8 çıkar, olmaz.
- n + 3 :: n = 2 için 5 çıkar.
# 20 masa birleşince kaç kişi oturur? | 42 | kişi | 2 × 20 + 2
@ Tersine | restoran | Şef Garson=adam+onluk, Müşteri=kadin+takim | Sen: Salon müdürü
> Bu kez kişi sayısı belli.
Müşteri: 30 kişiyiz, tek uzun masa istiyoruz.
# Kaç masa birleştirmelisin? | 14 | masa | 2n + 2 = 30
% Kuralı örüntüsüyle eşle. | 3n: 3-6-9-12 | n + 5: 6-7-8-9 | 4n − 1: 3-7-11-15
[tablo n,1,2,3,4; Terim,5,8,11,14]
? Tablodaki örüntünün kuralı nedir?
+ 3n + 2 :: 3 artıyor; n = 1 için 3 + 2 = 5.
- 5n :: n = 2 için 10 olurdu.
- n + 4 :: 1'er artardı.
Q Genel terimi 5n − 2 olan örüntünün 6. terimi kaçtır? | 28 | 30 | 32 | 26
Q 7, 11, 15, 19 örüntüsünün genel terimi nedir? | 4n + 3 | 7n | 3n + 4 | n + 4
Q Kuralı 2n + 1 olan örüntüde 21 kaçıncı terimdir? | 10 | 11 | 9 | 43
=== m6-cebir-algoritma | Oyun Programcısı | 6 | Cebirsel İfadeler ve Algoritma
@ Puan sistemi | ofis | Oyun Tasarımcısı=kadin+gozluk, Test Ekibi=oglan | Sen: Oyun programcısı
> Yeni oyunun puan hesabını sen yazıyorsun.
[yazi Puan = 10 × altın + 50]
Oyun Tasarımcısı: Her altın 10 puan, bölümü bitirene 50 puan ödül.
# 12 altın toplayan oyuncunun puanı kaç? | 170 | puan | 10 × 12 + 50
? a altın sayısı ise puan hangi ifadedir?
+ 10a + 50 :: Her altın için 10, bir de sabit 50.
- 60a :: 50 puan her altın için verilmiyor.
- 10 + 50a :: Altın başına 10 olmalı.
@ Akış şeması | ofis | Oyun Tasarımcısı=kadin+gozluk, Test Ekibi=oglan | Sen: Oyun programcısı
> Oyun kendi kendine karar verecek.
~ Algoritmayı sırala. | Başla | Altın sayısını (a) oku | 10a + 50 hesapla | 200'den büyük mü, bak | Madalya ver ya da tekrar oynat | Bitir
Test Ekibi: 200'den fazla puan alana madalya var.
% Kim madalya alır? | Madalya: 16 altın, 20 altın | Tekrar oyna: 9 altın, 15 altın
? 15 altın neden madalya almıyor?
+ Puanı tam 200, kural 200'den büyük diyor. :: Sınır değerler programcının en dikkat ettiği yerdir.
- Puanı 150 :: 50 ödülü unuttun.
- Program bozuk :: Kural doğru çalışıyor.
# Puanı 350 olan oyuncu kaç altın toplamış? | 30 | altın | 350 − 50, sonra ÷ 10
Q "Sayıyı 3 ile çarp, 2 çıkar" algoritmasının cebirsel ifadesi nedir? | 3x − 2 | 3(x − 2) | x − 6 | 2x − 3
Q Aynı adımların birkaç kez tekrarlanmasına algoritmada ne denir? | Döngü | Karar | Başlangıç | Çıktı
Q x = 4 için "2 ekle, 5 ile çarp" sonucu kaçtır? | 30 | 22 | 28 | 40
=== m6-birim | Emlakçı | 7 | Uzunluk ve Alan Ölçme Birimleri Arasındaki İlişki
@ Arsa | tarla | Emlakçı=kadin+takim, Çiftçi=adam+hasir | Sen: Tapu uzmanı
> İlanlar farklı birimlerle yazılmış.
[izgara 10;10;1 m = 10 dm;10 dm]
Emlakçı: 1 metrekarenin içinde 10'a 10 küçük kare var.
# 1 m² kaç dm²'dir? | 100 | dm² | 10 × 10
? Alan birimleri neden 10'ar değil 100'er büyür?
+ Hem en hem boy 10 katına çıktığı için :: 10 × 10 = 100
- Metre büyük olduğu için :: Asıl neden iki boyutun olması.
- Kural öyle olduğu için :: Kuralın bir nedeni var, modele bak.
@ İlan | ofis | Emlakçı=kadin+takim, Çiftçi=adam+hasir | Sen: Tapu uzmanı
> Alıcılar doğru bilgi istiyor.
Çiftçi: Tarlam 3 dönüm. Bir dönüm 1000 metrekare.
# Tarla kaç metrekare? | 3000 | m² | 3 × 1000
# Bir fayans 2500 cm². Kaç dm² eder? | 25 | dm² | 100 cm² = 1 dm²
% Doğru mu? | Doğru: 1 m² = 10 000 cm², 1 cm² = 100 mm² | Yanlış: 1 m² = 100 cm², 1 km² = 1000 m²
? Salonun zemini 20 m². İlanda hangisi yazılabilir?
+ 2000 dm² :: 20 × 100
- 200 dm² :: Uzunluk çevirir gibi yaptın.
- 20 000 dm² :: Bir sıfır fazla.
Q 5 m² kaç cm²'dir? | 50 000 | 500 | 5 000 | 500 000
Q 40 000 m² kaç hektardır? (1 ha = 10 000 m²) | 4 | 40 | 400 | 0,4
Q 300 mm² kaç cm²'dir? | 3 | 30 | 0,3 | 3000
=== m6-alan | Uçurtma Şenliği | 7 | Paralelkenar ve Üçgenin Alanı
@ Kesip kaydır | atolye | Uçurtma Ustası=adam+biyik, Rüya=kiz | Sen: Uçurtma tasarımcısı
> Paralelkenar biçimli bir kuyruk kumaşı kesilecek.
[dortgen paralelkenar;;8;5]
Uçurtma Ustası: Ucundaki üçgeni kesip öbür yana eklersen dikdörtgen olur. Tabanı 8, yüksekliği 5 desimetre.
# Paralelkenarın alanı kaç dm²? | 40 | dm² | taban × yükseklik
? Yükseklik hangi uzunluktur?
+ Tabana dik olan uzaklık :: Eğik kenar yükseklik değildir.
- Eğik kenar :: Eğik kenar yükseklikten uzundur.
- Köşegen :: Köşegen tabana dik olmak zorunda değil.
@ Üçgen uçurtma | bahce | Uçurtma Ustası=adam+biyik, Rüya=kiz | Sen: Uçurtma tasarımcısı
> Sırada üçgen uçurtma var.
[ucgen 60;60;A;B;C]
Rüya: Paralelkenarı köşegeninden kestim, iki eş üçgen oldu!
? Üçgenin alanı nasıl bulunur?
+ Taban × yükseklik ÷ 2 :: Üçgen, paralelkenarın yarısıdır.
- Taban × yükseklik :: Bu paralelkenarın alanı.
- Taban + yükseklik :: Toplam uzunluk verir, alan vermez.
# Tabanı 6 dm, yüksekliği 5 dm olan uçurtmanın alanı kaç dm²? | 15 | dm² | 6 × 5 ÷ 2
# Alanı 24 dm², tabanı 8 dm olan üçgenin yüksekliği kaç dm? | 6 | dm | 24 × 2 ÷ 8
~ Alanı küçükten büyüğe sırala. | Tabanı 4, yüksekliği 5 üçgen | Tabanı 6, yüksekliği 4 üçgen | Tabanı 4, yüksekliği 5 paralelkenar | Tabanı 6, yüksekliği 4 paralelkenar
Q Tabanı 12 cm, o tabana ait yüksekliği 7 cm olan üçgenin alanı kaç cm²'dir? | 42 | 84 | 19 | 38
Q Alanı 54 cm², tabanı 9 cm olan paralelkenarın yüksekliği kaç cm'dir? | 6 | 12 | 45 | 3
Q Tabanları ve yükseklikleri eşit bir üçgen ile paralelkenarın alanları arasındaki ilişki nedir? | Üçgen, paralelkenarın yarısıdır | Eşittir | Üçgen iki katıdır | Üçgen üçte biridir
=== m6-pi | Bisiklet Tamircisi | 7 | Çemberin ve Çapın Uzunlukları Arasındaki İlişki
@ Tekerlek | atolye | Tamirci=kadin+kep, Bisikletçi=oglan+kep | Sen: Bisiklet ustası
> Tekerleğin çevresini iple ölçüp çapına bölüyorsun.
[tablo Tekerlek,Çevre,Çap; Küçük,62‚8,20; Orta,157,50; Büyük,188‚4,60]
Tamirci: Küçük tekerlekte çevre 62,8 cm, çap 20 cm. Ortada 157 ve 50. Büyükte 188,4 ve 60.
# Orta tekerlekte çevre ÷ çap kaçtır? | 3,14 | | 157 ÷ 50
? Üç tekerlekte de sonuç neden aynı?
+ Çemberin uzunluğu her zaman çapının π katıdır. :: π yaklaşık 3,14'tür.
- Tekerlekler eş olduğu için :: Boyları farklı.
- İp aynı olduğu için :: Oran ipe bağlı değil.
@ Yol hesabı | sokak | Bisikletçi=oglan+kep, Tamirci=kadin+kep | Sen: Bisiklet ustası
> Kilometre sayacını ayarlıyorsun. π = 3 al.
[cember {r};0]
Bisikletçi: Tekerlek bir tam dönünce 180 cm gitsin istiyorum.
$ Yarıçapı ayarla. (Çevre = 2 × 3 × r) | r | 10 | 50 | 5 | 30 | cm | 6 × r = 180
# Bu tekerlek 100 tur atarsa kaç metre gider? | 180 | m | 180 cm × 100, sonra metreye çevir
? Yarıçap iki katına çıkarsa çevre ne olur?
+ İki katına çıkar :: Çevre = 2πr, r ile aynı oranda artar.
- Değişmez :: Daha büyük tekerlek daha uzun yol alır.
- Dört katına çıkar :: Bu alan için geçerlidir.
Q Çapı 10 cm olan çemberin uzunluğu kaç cm'dir? (π = 3) | 30 | 15 | 60 | 100
Q Çevresi 48 cm olan çemberin yarıçapı kaç cm'dir? (π = 3) | 8 | 16 | 24 | 6
Q π sayısı neyin oranıdır? | Çemberin uzunluğunun çapına | Çapın yarıçapa | Alanın çevreye | Yarıçapın çevreye
=== m6-yay | Dönme Dolap Operatörü | 7 | Çemberde Merkez Açı ve Gördüğü Yay Uzunluğu
@ Lunapark | bahce | Operatör=adam+kep, Çocuk Su=kiz | Sen: Dönme dolap teknisyeni
> Dolabın ne kadar döneceğini açıyla ayarlıyorsun.
[cember 10;{x}]
Operatör: Çeyrek tur dönsün, yolcular tepeye gelsin.
$ Merkez açıyı çeyrek tura ayarla. | x | 0 | 360 | 15 | 90 | ° | Tam tur 360 derece.
? 90 derecelik merkez açının gördüğü yay, çemberin kaçta kaçıdır?
+ 1/4 :: 90/360 = 1/4
- 1/2 :: Yarım tur 180 derecedir.
- 1/90 :: Açının 360'a oranına bakılır.
@ Yol | bahce | Operatör=adam+kep, Çocuk Su=kiz | Sen: Dönme dolap teknisyeni
> Dolabın çevresi 60 metre.
# 90 derece dönünce bir kabin kaç metre yol alır? | 15 | m | 60 ÷ 4
[cember 10;120]
Çocuk Su: Benim kabinim 120 derece döndü!
# Su'nun kabini kaç metre yol aldı? | 20 | m | 120/360 = 1/3. 60 ÷ 3
% Açıyı yayla eşle. (Çevre 60 m) | 30 metre: 180° | 10 metre: 60° | 5 metre: 30°
? Aynı açı, daha büyük dolapta nasıl bir yay görür?
+ Daha uzun :: Açı aynı, çevre daha büyük.
- Aynı uzunlukta :: Yay uzunluğu yarıçapa da bağlıdır.
- Daha kısa :: Tersine uzar.
Q Çevresi 72 cm olan çemberde 60°'lik merkez açının gördüğü yay kaç cm'dir? | 12 | 24 | 6 | 18
Q Yay uzunluğu çemberin yarısı ise merkez açı kaç derecedir? | 180 | 90 | 360 | 120
Q Yarıçapı 6 cm olan çemberde 120°'lik yayın uzunluğu kaç cm'dir? (π = 3) | 12 | 36 | 18 | 6
`);
