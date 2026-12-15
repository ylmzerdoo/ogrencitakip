/* 5. sınıf Matematik canlandırmaları (dil: sim/canla.js). */
SIM.canla(`
=== m5-cizim | Parkın Planını Çiz | 1 | Temel Geometrik Çizimler ve İnşalar
@ Çizim masası | atolye | Mimar Ela=kadin+baret, Usta Cemil=adam+baret+biyik | Sen: Çırak mimar
> Yeni parkın planını çizeceksin. Elinde cetvel ve pergel var.
Mimar Ela: İki ağacı birleştiren en kısa yol bir doğru parçasıdır. İki ucu da bellidir.
% Ne nedir? | Doğru parçası: iki ucu olan çit, cetvelin kenarı | Işın: fenerden çıkan ışık, projektör ışını | Doğru: iki yöne sonsuza giden çizgi
Usta Cemil: İki yürüyüş yolu hiç kesişmeyecek, aralarındaki uzaklık hep aynı kalacak.
? Yolların çizimi nasıl olmalı?
+ Birbirine paralel :: Aralarındaki uzaklık her yerde aynıdır.
- Birbirine dik :: Dik yollar kesişir.
- Bir noktada kesişen :: Usta kesişmeyecek dedi.
@ Arazide | bahce | Mimar Ela=kadin+baret, Usta Cemil=adam+baret+biyik | Sen: Çırak mimar
> Çizimi yere aktarıyorsunuz.
[aci {x}]
$ Giriş yolu ana yola dik olacak. Açıyı ayarla. | x | 30 | 150 | 5 | 90 | ° | Dik açı 90 derecedir.
[]
~ Pergelle eşit uzunlukta bir çit parçası çizmek için adımları sırala. | Pergeli verilen uzunluk kadar açmak | Sivri ucu başlangıç noktasına koymak | Yay çizip doğruyu kesmek | Kesişim noktasını işaretlemek
? Pergelle çizilen yayın her noktası merkeze nasıl uzaklıktadır?
+ Eşit uzaklıkta :: Bu yüzden pergel uzunluk taşımaya yarar.
- Giderek artan uzaklıkta :: Pergelin açıklığı değişmez.
- Rastgele uzaklıkta :: Açıklık sabit olduğu için hep aynıdır.
Q Bir ucu belli, öbür ucu sonsuza giden çizgi hangisidir? | Işın | Doğru | Doğru parçası | Nokta
Q Aynı düzlemde hiç kesişmeyen iki doğruya ne denir? | Paralel doğrular | Dik doğrular | Kesişen doğrular | Çakışan açılar
Q Bir doğruya dışındaki bir noktadan çizilen en kısa doğru parçası doğruyla kaç derece yapar? | 90 | 45 | 60 | 180
=== m5-aci | Kaptan Dümende | 1 | Açı Ölçme
@ Dümen | gemi | Kaptan=kadin+takim, Tayfa=adam+kep | Sen: Dümenci
> Dümeni kaptanın söylediği açıya sen getireceksin.
[aci {x}]
Kaptan: Kayalıklar önümüzde. Dümeni yavaşça çevir.
$ Gemiyi 60 derece döndür. | x | 0 | 180 | 5 | 60 | ° | İletkide 60'ı bul.
? 60 derecelik açı nasıl bir açıdır?
+ Dar açı :: 0 ile 90 derece arası dar açıdır.
- Dik açı :: Dik açı tam 90 derecedir.
- Geniş açı :: Geniş açı 90'dan büyük olmalı.
$ Şimdi geniş bir açı gerekiyor: 135 derece. | x | 0 | 180 | 5 | 135 | ° | 90'ı geç, 135'te dur.
@ Yelken | gemi | Kaptan=kadin+takim, Tayfa=adam+kep | Sen: Dümenci
> Yelken ile direk arasındaki açıları ölçüyorsun.
% Açıları türüne göre ayır. | Dar: 35°, 80° | Dik: 90° | Geniş: 110°, 165° | Doğru: 180°
Tayfa: Yelken direkle 35 derece yapıyordu. Rüzgâr dönünce 50 derece daha açtım.
# Yeni açı kaç derece? | 85 | ° | 35 + 50
? Açının kollarını uzatırsak ölçüsü değişir mi?
+ Hayır, açı kolların uzunluğuna bağlı değildir. :: Açı, kolların arasındaki açıklıktır.
- Evet, büyür. :: Yalnız çizim büyür, açıklık aynı kalır.
- Evet, küçülür. :: Açıklık değişmez.
Q 90 dereceden büyük, 180 dereceden küçük açıya ne denir? | Geniş açı | Dar açı | Dik açı | Doğru açı
Q Saat tam 3'ü gösterirken akrep ile yelkovan arasındaki küçük açı kaç derecedir? | 90 | 30 | 60 | 120
Q Açı ölçmeye yarayan araç hangisidir? | İletki | Cetvel | Pergel | Terazi
=== m5-cokgen | Çini Ustasının Deseni | 1 | Çokgenler ve Çember
@ Atölye | atolye | Çini Ustası=kadin+ortu, Kalfa=adam+sakal | Sen: Çini çırağı
> Eski bir duvarın eksik parçalarını tamamlıyorsun.
Çini Ustası: Çokgenin adını kenar sayısı verir. Altı kenarlıya altıgen deriz.
% Parçaları ayır. | Çokgen: üçgen, beşgen, altıgen | Çokgen değil: çember, kalp, yarım ay
# Bir altıgenin kaç köşesi vardır? | 6 | köşe | Çokgende kenar sayısı ile köşe sayısı eşittir.
? Beşgen bir parçanın bir köşesinden kaç köşegen çizilir?
+ 2 :: Kendine ve iki komşusuna çizilemez: 5 − 3 = 2.
- 5 :: Beş, köşe sayısıdır.
- 3 :: Komşu köşelere çizilen çizgi kenardır, köşegen değil.
@ Yuvarlak motif | atolye | Çini Ustası=kadin+ortu, Kalfa=adam+sakal | Sen: Çini çırağı
> Ortaya yuvarlak bir motif gelecek.
[cember {r}]
$ Motifin yarıçapı 6 cm olmalı. Pergeli ayarla. | r | 1 | 12 | 1 | 6 | cm | Yarıçap, merkez ile çember arasıdır.
Kalfa: Çap, yarıçapın iki katıdır. Kutuyu ona göre seçeceğim.
# Motifin çapı kaç cm? | 12 | cm | 2 × 6
? Çemberin merkezi hakkında hangisi doğrudur?
+ Çember üzerindeki bütün noktalara eşit uzaklıktadır. :: Çemberi çember yapan budur.
- Çemberin üzerindedir. :: Merkez çemberin içindedir.
- Yalnız bir noktaya yakındır. :: Hepsine uzaklığı yarıçap kadardır.
Q Kenar ve köşe sayısı 8 olan çokgen hangisidir? | Sekizgen | Altıgen | Beşgen | Dörtgen
Q Yarıçapı 9 cm olan çemberin çapı kaç cm'dir? | 18 | 9 | 27 | 4,5
Q Bütün kenarları ve açıları eşit olan çokgene ne denir? | Düzgün çokgen | Paralelkenar | Çember | Geniş çokgen
=== m5-sayi-okuma | Haber Spikeri | 2 | Çok Basamaklı Sayıları Okuma ve Yazma
@ Canlı yayın | studyo | Yönetmen=kadin+kep, Sunucu Arkadaşın=adam+takim | Sen: Haber spikeri
> Yayına bir dakika var. Ekrana gelen büyük sayıları doğru okuyacaksın.
[buyuk 3 045 208; ziyaretçi]
Yönetmen: Sayıyı sağdan üçerli böl: birler, binler, milyonlar.
? Nasıl okursun?
+ Üç milyon kırk beş bin iki yüz sekiz :: Her bölük okunur, sonra adı söylenir.
- Üç milyon dört yüz beş bin yirmi sekiz :: Sıfırların yerine dikkat: 045 kırk beştir.
- Otuz milyon kırk beş bin iki yüz sekiz :: Milyonlar bölüğünde yalnız 3 var.
[buyuk ?; yazıyla geldi]
Sunucu Arkadaşın: Bana şu sayı yazıyla geldi: on iki milyon altı yüz bin kırk.
# Rakamla yaz. (Boşluk bırakma) | 12600040 | | Bölükler: 12 - 600 - 040
@ Yanlış altyazı | studyo | Yönetmen=kadin+kep, Muhabir=kadin+gozluk | Sen: Haber spikeri
> Altyazı yazarı hata yapmış olabilir.
Muhabir: Şehrin nüfusu bir milyon yedi yüz bin beş.
? Hangi altyazı doğru?
+ 1 700 005 :: Birler bölüğünde yalnız 5 var, başına iki sıfır gelir.
- 1 007 005 :: Binler bölüğü 700 olmalı.
- 1 700 500 :: Bu, beş yüz diye okunur.
# 4 208 316 sayısının binler bölüğündeki sayı kaçtır? | 208 | | Ortadaki üçlü gruba bak.
% Sayıları büyüklüğüne göre ayır. | Milyondan küçük: 98 700, 540 003 | Milyondan büyük: 1 000 250, 7 800 000
Q 5 006 070 sayısının okunuşu hangisidir? | Beş milyon altı bin yetmiş | Beş milyon altmış bin yetmiş | Beş yüz bin altı yüz yetmiş | Elli milyon altı bin yedi
Q Dokuz milyon otuz bin dört sayısı hangisidir? | 9 030 004 | 9 300 004 | 9 003 004 | 9 030 400
Q Yedi basamaklı en küçük doğal sayı hangisidir? | 1 000 000 | 100 000 | 9 999 999 | 1 111 111
=== m5-basamak | Kasa Şifresi | 2 | Basamak Değerlerini Çözümleme
@ Banka | ofis | Güvenlik Şefi=kadin+polis, Veznedar=adam+takim | Sen: Şifre çözücü
> Kasanın şifresi sayıların çözümlenmesinde saklı.
[buyuk 7 4 2 5 1 9; kasa numarası]
Veznedar: Sayı 742 519. Her rakamın değeri bulunduğu basamağa göre değişir.
# 4 rakamının basamak değeri kaçtır? | 40000 | | 4, on binler basamağında.
# 7 ile 2'nin basamak değerleri farkı kaçtır? | 698000 | | 700000 − 2000
? Aynı rakam farklı basamakta neden farklı değer alır?
+ Her basamak, sağındakinin 10 katıdır. :: 5 birler basamağında 5, yüzler basamağında 500'dür.
- Rakamlar büyüdüğü için :: Rakam aynı, yeri farklı.
- Sayı uzun olduğu için :: Önemli olan basamağın yeri.
@ Kayıp sayı | ofis | Güvenlik Şefi=kadin+polis, Veznedar=adam+takim | Sen: Şifre çözücü
> İkinci kasanın numarası çözümlenmiş olarak bırakılmış.
[yazi 300 000 + 50 000 + 6 000 + 80 + 2]
# Bu sayı kaçtır? | 356082 | | Yüzler basamağında hiç yok, oraya 0 yaz.
Güvenlik Şefi: Son ipucu: Rakamları 1, 8, 3, 5 olan en büyük dört basamaklı sayı.
# Sayıyı bul. | 8531 | | En büyük rakamı en sola koy.
% 608 214 sayısının rakamlarını eşle. | Yüz binler: 6 | Binler: 8 | Yüzler: 2 | Onlar: 1
= Kasa açıldı! İçinden şehrin eski haritası çıktı.
Q 285 417 sayısında 8'in basamak değeri kaçtır? | 80 000 | 8 000 | 800 | 8
Q 400 000 + 7 000 + 90 + 3 sayısı hangisidir? | 407 093 | 470 093 | 407 903 | 400 793
Q Bir rakam bir basamak sola kayınca değeri ne olur? | 10 katına çıkar | 10 azalır | Değişmez | Yarıya iner
=== m5-problem | Kantin İşletmecisi | 2 | Doğal Sayılarla Dört İşlem İçeren Problem Çözme
@ Sabah siparişi | magaza | Kantinci=adam+onluk, Toptancı=kadin+kep | Sen: Kantin sorumlusu
> Bugün kantin senden sorulur.
Toptancı: 24 kolide, her birinde 36 ayran getirdim.
# Toplam kaç ayran var? | 864 | ayran | 24 × 36
Kantinci: Dünden de 48 ayran kalmıştı. Hepsini 8 dolaba eşit koyacağız.
# Her dolaba kaç ayran düşer? | 114 | ayran | Önce 864 + 48, sonra 8'e böl.
? Önce toplayıp sonra bölmemizin nedeni nedir?
+ Bütün ayranları eşit paylaştırmak istiyoruz. :: Problem çözerken önce ne istendiğini belirleriz.
- Toplama her zaman önce yapılır. :: İşlem sırası probleme göre değişir.
- Bölme zor olduğu için. :: Zorlukla ilgisi yok.
@ Gün sonu | magaza | Kantinci=adam+onluk, Öğrenci Nil=kiz | Sen: Kantin sorumlusu
> Kasayı kapatıyorsun.
[tablo Ürün,Satış,Fiyat; Ayran,120,15; Tost,45,40; Su,200,8]
# Ayran satışından kaç lira geldi? | 1800 | TL | 120 × 15
# Üç üründen toplam kaç lira geldi? | 5200 | TL | 1800 + 45 × 40 + 200 × 8
Öğrenci Nil: Ben 100 lira verdim, iki tost aldım. Para üstüm?
# Nil'in para üstü kaç lira? | 20 | TL | 100 − 2 × 40
~ Problem çözme adımlarını sırala. | Problemi anlamak | Plan yapmak | İşlemleri yapmak | Sonucu kontrol etmek
Q 15 koltuklu 12 minibüsle 170 kişi taşınacak. Kaç koltuk boş kalır? | 10 | 20 | 5 | 180
Q 432 ceviz 9 torbaya eşit konuyor. Her torbada kaç ceviz olur? | 48 | 46 | 54 | 42
Q 250 sayfalık kitabın günde 20 sayfası okunuyor. 7 gün sonra kaç sayfa kalır? | 110 | 140 | 130 | 90
=== m5-alan | Tarlaya Çit, Salona Halı | 3 | Dikdörtgenin Çevre Uzunluğu ve Alanı
@ Bahçe | tarla | Dede=dede+kep, Ablan=kadin | Sen: Bahçe planlayıcısı
> Dedenin bahçesine çit çekilecek.
[izgara 12;7;12 m;7 m]
? Çit için neyi hesaplarsın?
+ Çevre uzunluğunu :: Çit bahçenin etrafını dolaşır.
- Alanını :: Alan, kapladığı yerdir; ekilecek fide için gerekir.
- Köşegenini :: Çit kenarlardan geçer.
# Kaç metre çit gerekir? | 38 | m | 2 × (12 + 7)
# Bahçenin alanı kaç metrekaredir? | 84 | m² | 12 × 7
@ Salon | ev | Halıcı=adam+kep, Ablan=kadin | Sen: Bahçe planlayıcısı
> Evde de iş bitmiyor. Salona halı alınacak.
[izgara {a};4;{a} m;4 m]
Halıcı: Elimde eni 4 metre olan halı var. Boyunu sen söyle keseyim.
$ Halının alanı 24 metrekare olsun. Boyunu ayarla. | a | 1 | 9 | 1 | 6 | m | 4 ile hangi sayıyı çarparsan 24 olur?
Ablan: Çevresi 20 metre olan iki oda düşündüm: biri 5'e 5, öbürü 8'e 2.
? Hangi odanın alanı daha büyük?
+ 5'e 5 olanın :: 25 metrekare, öteki 16 metrekare.
- 8'e 2 olanın :: 8 × 2 = 16, 5 × 5 = 25.
- İkisinin de aynı :: Çevreleri aynı ama alanları farklı.
% Çevre mi, alan mı? | Çevre: resim çerçevesi, koşu pisti | Alan: duvar boyası, fayans döşemek
Q Kenarları 9 cm ve 4 cm olan dikdörtgenin çevresi kaç cm'dir? | 26 | 36 | 13 | 22
Q Çevresi 28 cm olan karenin alanı kaç cm²'dir? | 49 | 28 | 196 | 14
Q Alanı 45 m², bir kenarı 5 m olan dikdörtgenin öbür kenarı kaç m'dir? | 9 | 8 | 40 | 17
=== m5-kesir-gosterim | Şifalı Çorba Tarifi | 4 | Kesirlerin Farklı Gösterimleri
@ Mutfak | mutfak | Aşçı=adam+asci, Çırak Lale=kadin+asci | Sen: Mutfak şefi
> Tarif kesirlerle yazılmış, ölçekler ondalık, etiketler yüzdeli. Çevirmek sana düşüyor.
[kesir 1/2;25/100]
Aşçı: Yarım litre süt. Ölçekte kaç litreyi göstereyim?
? Hangi çizgi?
+ 0,5 :: 1/2 = 5/10 = 0,5
- 0,2 :: 0,2 = 2/10, yani beşte bir.
- 1,2 :: Bir bütünden fazla olur.
Çırak Lale: Krema yüzde 25 yağlı olmalı.
? Yüzde 25 hangi kesre eşittir?
+ 1/4 :: 25/100 sadeleşince 1/4 olur.
- 1/25 :: Yüzde, paydası 100 olan kesirdir.
- 2/5 :: 2/5 = 40/100
@ Etiketler | mutfak | Aşçı=adam+asci, Çırak Lale=kadin+asci | Sen: Mutfak şefi
> Kavanozların etiketlerini eşleştir.
% Eşit olanları aynı rafa koy. | Yarım: 1/2 ve %50, 5/10 | Çeyrek: 1/4 ve %25, 25/100 | Dörtte üç: 3/4 ve %75, 75/100
[kesir 1/1;1/1;3/5]
Aşçı: İki tam beşte üç bardak un diyor. Hep aynı bardakla koyacağım, beşte birlik bardak.
# Beşte birlik bardaktan kaç tane koymalı? | 13 | bardak | 2 × 5 + 3
# 7/20 kesri yüzde kaçtır? | 35 | % | Payı ve paydayı 5 ile çarp.
Q 3/5 kesrinin ondalık gösterimi hangisidir? | 0,6 | 0,35 | 3,5 | 0,3
Q %40 hangi kesre eşittir? | 2/5 | 1/4 | 4/5 | 1/40
Q 11/4 bileşik kesri tam sayılı olarak hangisidir? | 2 tam 3/4 | 1 tam 7/4 | 3 tam 1/4 | 2 tam 1/4
=== m5-kesir-karsilastir | Pizza Davası | 4 | Kesirlerin Karşılaştırılması
@ Dilimler | restoran | Emre=oglan, Sude=kiz, Garson=adam+onluk | Sen: Pizza hâkimi
> İki arkadaş eş büyüklükte pizzalar yemiş. Kim daha çok yedi, karar senin.
[kesir 3/8;1/2]
Emre: Ben 8 dilimin 3'ünü yedim. Üç dilim!
Sude: Ben 2 dilimin 1'ini yedim.
? Kim daha çok yedi?
+ Sude :: 1/2 = 4/8, 4/8 > 3/8
- Emre :: Dilim sayısı çok ama dilimler küçük.
- Eşit yediler :: Modelde boyalı bölümleri karşılaştır.
[kesir 2/3;3/4]
Garson: Başka bir masada biri 2/3, öbürü 3/4 yedi.
# Paydaları eşitlemek için en küçük ortak payda kaç olur? | 12 | | 3 ve 4'ün en küçük ortak katı
? Hangisi büyük?
+ 3/4 :: 9/12 > 8/12
- 2/3 :: 2/3 = 8/12
- Eşitler :: 8/12 ile 9/12 eşit değil.
@ Sayı doğrusu | restoran | Emre=oglan, Sude=kiz, Garson=adam+onluk | Sen: Pizza hâkimi
> Kararı sayı doğrusunda göster.
[dogru 0;1;0,1;Kesir:{x}]
$ 3/5 kesrini sayı doğrusunda göster. | x | 0 | 1 | 0,1 | 0,6 | | 3/5 = 6/10
[]
~ Küçükten büyüğe sırala. | 1/8 | 1/4 | 1/2 | 7/8
? Payları eşit kesirlerde hangisi büyüktür?
+ Paydası küçük olan :: Bütün daha az parçaya bölündüğü için parçalar büyüktür.
- Paydası büyük olan :: Çok parçaya bölünce parça küçülür.
- Hepsi eşittir :: 1/2 ile 1/8 aynı değil.
Q Hangisi yarımdan büyüktür? | 5/8 | 3/7 | 2/5 | 4/9
Q 5/6, 5/9 ve 5/12 kesirlerinin en büyüğü hangisidir? | 5/6 | 5/9 | 5/12 | Hepsi eşit
Q 7/10 ile 3/5 karşılaştırıldığında hangisi doğrudur? | 7/10 > 3/5 | 7/10 < 3/5 | 7/10 = 3/5 | Karşılaştırılamaz
=== m5-kategorik | Okul Gazetesi Anketi | 5 | Kategorik Veri Dağılımları
@ Soru | koridor | Editör Asya=kiz+gozluk, Muhabir Efe=oglan | Sen: Araştırma müdürü
> Gazetenin araştırma sayfasını sen yönetiyorsun.
Muhabir Efe: "Arkadaşım Ali neyi sever?" diye sorayım mı?
? Hangisi istatistiksel bir araştırma sorusudur?
+ Okulumuzdaki öğrencilerin en sevdiği spor hangisidir? :: Birçok kişiden veri toplanır, yanıtlar değişir.
- Ali kaç yaşında? :: Tek bir yanıtı var.
- Bugün günlerden ne? :: Veri toplamaya gerek yok.
% Verileri ayır. | Kategorik: en sevilen renk, göz rengi, tutulan takım | Sayısal: boy uzunluğu, kardeş sayısı
~ Araştırma sürecini sırala. | Araştırma sorusunu yazmak | Veri toplamak | Grafikle göstermek | Sonucu yorumlamak
@ Grafik | gazete | Editör Asya=kiz+gozluk, Muhabir Efe=oglan | Sen: Araştırma müdürü
> Veriler toplandı.
[sutun Futbol,32; Voleybol,28; Yüzme,15; Satranç,5]
# Ankete kaç öğrenci katılmış? | 80 | öğrenci | Bütün sütunları topla.
# Futbolu sevenler satrancı sevenlerden kaç fazla? | 27 | öğrenci | 32 − 5
? Muhabir "Okulun yarısından fazlası futbol seviyor." yazmış. Yayınlar mısın?
+ Hayır, 80'in yarısı 40; futbol 32. :: Başlık veriye uymalı.
- Evet, futbol en yüksek sütun. :: En çok olmak yarıdan fazla olmak demek değildir.
- Evet, kimse hesaplamaz. :: Yanlış haber güveni yok eder.
! Doğru başlığı kur. | Öğrencilerin en çok sevdiği spor futbol oldu. | sevmediği
Q Kategorik veri hangisidir? | En sevilen meyve | Ağırlık | Sıcaklık | Yaş
Q Sıklık tablosu neyi gösterir? | Her seçeneğin kaç kez tekrarlandığını | Verilerin rengini | Araştırmanın tarihini | Soruyu soranı
Q 20 kişiden 8'i elma, 7'si muz, kalanı çilek seçmiş. Çilek seçen kaç kişidir? | 5 | 7 | 8 | 15
=== m5-esitlik | Terazideki Sır | 6 | Eşitliğin Korunumu
@ Baharatçı | pazar | Baharatçı=adam+biyik, Müşteri=kadin | Sen: Terazi ustası
> Terazinin dengesini koruyarak sırları çözeceksin.
[terazi 8;8;kutu + 3;8]
Baharatçı: Sol kefede bir kutu ile 3 kg var, sağda 8 kg. Terazi dengede.
? Kutunun ağırlığını bulmak için ne yaparsın?
+ İki kefeden de 3 kg alırım. :: İki taraftan aynı miktar alınınca denge bozulmaz.
- Yalnız soldan 3 kg alırım. :: Sağ taraf ağır gelir, denge bozulur.
- Sağa 3 kg eklerim. :: Denge bozulur.
# Kutu kaç kg? | 5 | kg | 8 − 3
@ Dengeyi kur | pazar | Baharatçı=adam+biyik, Müşteri=kadin | Sen: Terazi ustası
> Müşteri terazinin doğruluğunu sınıyor.
[terazi {x+4};10;4 + {x};10]
$ Sol kefede 4 kg var. Dengeyi kurmak için kaç kg eklemelisin? | x | 0 | 12 | 1 | 6 | kg | 4 ile kaçı toplarsan 10 olur?
Müşteri: İki tarafı da üç katına çıkarırsan?
? Denge ne olur?
+ Korunur :: Eşitliğin iki yanı aynı sayıyla çarpılınca eşitlik bozulmaz.
- Sol taraf ağır gelir :: İki taraf aynı oranda arttı.
- Sağ taraf ağır gelir :: İki taraf aynı oranda arttı.
# 5 + 9 = ▢ + 6 eşitliğinde ▢ kaçtır? | 8 | | Sol taraf 14. 14 − 6
Q ▢ × 4 = 36 eşitliğinde ▢ kaçtır? | 9 | 8 | 32 | 40
Q Bir eşitliğin iki yanından 7 çıkarılırsa ne olur? | Eşitlik korunur | Sol taraf küçülür | Sağ taraf büyür | Eşitlik bozulur
Q 18 − 5 = 20 − ▢ eşitliğinde ▢ kaçtır? | 7 | 13 | 3 | 5
=== m5-ozellik | Zihinden Hesap Yarışması | 6 | Değişme-Birleşme ve Dağılma Özellikleri
@ Sahne | sahne | Sunucu=kadin+takim, Rakip Deniz=oglan | Sen: Yarışmacı
> Kâğıt kalem yok! Kısa yolu bulan kazanır.
[yazi 25 × 17 × 4]
Sunucu: Süreniz başladı!
? En kolay yol hangisi?
+ Önce 25 × 4 = 100, sonra 17 ile çarpmak :: Çarpmada değişme ve birleşme özelliği yer değiştirmeye izin verir.
- Önce 25 × 17'yi bulmak :: Olur ama zihinden daha zor.
- Önce 17 × 4'ü toplamak :: Burada çarpma var.
# Sonuç kaç? | 1700 | | 100 × 17
@ Final | sahne | Sunucu=kadin+takim, Rakip Deniz=oglan | Sen: Yarışmacı
> Son turda dağılma özelliği var.
[izgara 12;7;10 + 2;7]
Sunucu: 7 × 12! Alanı iki parçaya bölmeyi dene.
? Hangisi 7 × 12'ye eşittir?
+ 7 × 10 + 7 × 2 :: Çarpma, toplama üzerine dağılır.
- 7 × 10 + 2 :: 7, ikisiyle de çarpılmalı.
- 7 + 10 × 2 :: Bu 27 eder.
# 8 × 99 kaçtır? (100 − 1 diye düşün) | 792 | | 8 × 100 − 8 × 1
% Özellikleri ayır. | Değişme: 4 + 9 = 9 + 4, 3 × 5 = 5 × 3 | Birleşme: (2 + 3) + 7 = 2 + (3 + 7) | Dağılma: 6 × (10 + 1) = 6 × 10 + 6 × 1
Q 125 × 9 × 8 işleminin zihinden en kolay yolu hangisidir? | (125 × 8) × 9 | (125 × 9) × 8 | 125 + 72 | 125 × 17
Q Hangi işlemde değişme özelliği YOKTUR? | Çıkarma | Toplama | Çarpma | Toplama ve çarpma
Q 15 × 102 hangisine eşittir? | 15 × 100 + 15 × 2 | 15 × 100 + 2 | 15 + 100 × 2 | 17 × 100
=== m5-islem-onceligi | Robotu Programla | 6 | İşlem Önceliği
@ Robot | laboratuvar | Mühendis=kadin+onluk, Robotçu Can=oglan+gozluk | Sen: Robot programcısı
> Robot işlemleri soldan sağa yapıyor ve hep hata veriyor. Ona sırayı öğreteceksin.
[yazi 6 + 4 × 5]
Robotçu Can: Robot 50 buldu!
? Doğru sonuç hangisidir?
+ 26 :: Önce çarpma: 4 × 5 = 20, sonra 6 + 20.
- 50 :: Robot toplamayı önce yapmış.
- 34 :: 6 × 5 + 4 yaparsan çıkar.
~ İşlem sırasını robota öğret. | Parantez içi | Üslü ifadeler | Çarpma ve bölme | Toplama ve çıkarma
@ Görev | laboratuvar | Mühendis=kadin+onluk, Robotçu Can=oglan+gozluk | Sen: Robot programcısı
> Robot markete gidiyor.
Mühendis: 3 paket süt, paketi 12 lira. 2 ekmek, tanesi 10 lira. Bir de 5 liralık indirim kuponu var.
# 3 × 12 + 2 × 10 − 5 kaçtır? | 51 | TL | 36 + 20 − 5
# (18 − 6) ÷ 3 + 7 kaçtır? | 11 | | Önce parantez: 12, sonra 12 ÷ 3
[yazi 2 + 3 × 4 = 20 ?]
? Bu sonucu doğru yapmak için parantez nereye konur?
+ (2 + 3) × 4 :: 5 × 4 = 20
- 2 + (3 × 4) :: 14 eder.
- Hiçbir yere :: Parantezsiz sonuç 14.
Q 20 − 12 ÷ 4 işleminin sonucu kaçtır? | 17 | 2 | 8 | 5
Q 5 × (9 − 4) + 1 işleminin sonucu kaçtır? | 26 | 42 | 30 | 46
Q Çarpma ve bölme yan yana geldiğinde hangi sıra izlenir? | Soldan sağa | Sağdan sola | Önce çarpma | Önce bölme
=== m5-oruntu | Kilim Desenleri | 6 | Örüntüler
@ Tezgâh | atolye | Dokumacı=kadin+ortu, Torun=kiz | Sen: Desen ustası
> Eski bir kilimin yarım kalan desenini sürdüreceksin.
[oruntu 2;5;8;?]
Dokumacı: Her sırada aynı sayıda motif ekleniyor.
# 4. adımda kaç motif olur? | 11 | motif | Her adımda 3 artıyor.
? 10. adımdaki motifi tek tek saymadan nasıl bulursun?
+ İlk adımdaki 2'ye, 9 kez 3 eklerim. :: 2 + 9 × 3 = 29
- 10 ile 3'ü çarparım. :: 30 bulursun, örüntü 3'ten değil 2'den başlıyor.
- 8 ile 10'u toplarım. :: Artış miktarını hesaba katmadın.
# 10. adımda kaç motif var? | 29 | motif | 2 + 27
@ Yeni kilim | atolye | Dokumacı=kadin+ortu, Torun=kiz | Sen: Desen ustası
> Torun kendi örüntüsünü kuruyor.
Torun: Benimki 40, 35, 30… diye azalıyor.
# Torunun örüntüsünde 6. sayı kaç? | 15 | | 40'tan 5 kez 5 çıkar.
[oruntu 1;4;9;?]
? Bu örüntüde soru işaretine ne gelir?
+ 16 :: Kare sayılar: 1×1, 2×2, 3×3, 4×4.
- 14 :: Artış sabit değil: 3, 5, 7.
- 12 :: Artış 3, 5 diye büyüyor.
% Kurala göre ayır. | 4 artıyor: 3-7-11, 10-14-18 | 2 katına çıkıyor: 3-6-12, 5-10-20
Q 6, 11, 16, 21 örüntüsünün kuralı nedir? | 5 artma | 6 artma | 2 katına çıkma | 5 katına çıkma
Q 7, 10, 13, ... örüntüsünün 5. terimi kaçtır? | 19 | 16 | 22 | 35
Q 64, 32, 16 örüntüsünde sıradaki sayı kaçtır? | 8 | 0 | 12 | 4
=== m5-algoritma | Makinenin Beyni | 6 | Temel Aritmetik İşlemler ve Algoritma
@ Fabrika | fabrika | Teknisyen=kadin+baret, Operatör=adam+baret | Sen: Algoritma yazarı
> Paketleme makinesi ne yapacağını adım adım senden öğrenecek.
Teknisyen: Makine gelen sayıyı önce 3 ile çarpar, sonra 4 ekler.
# Makineye 7 girerse ne çıkar? | 25 | | 7 × 3 + 4
# Makineden 19 çıktıysa kaç girmiştir? | 5 | | Tersten git: 19 − 4, sonra ÷ 3
~ Çay makinesinin algoritmasını sırala. | Başla | Suyu ısıt | Su kaynadı mı, kontrol et | Çayı demle | Bitir
@ Karar kutusu | fabrika | Teknisyen=kadin+baret, Operatör=adam+baret | Sen: Algoritma yazarı
> Makine artık karar da verecek.
[yazi Sayı 50'den büyük mü?;Evet: 2'ye böl;Hayır: 10 ekle]
% Bu sayılar için makine ne yapar? | 2'ye böler: 64, 88 | 10 ekler: 35, 12, 50
Operatör: 90 girdi, sonuç yine makineye verildi.
# 90 iki kez makineden geçerse sonuç kaç olur? | 55 | | Önce 45. 45, 50'den büyük değil, 10 ekle.
? Algoritmada adımların sırası neden önemlidir?
+ Sıra değişirse sonuç da değişebilir. :: Örneğin önce 4 ekleyip sonra 3'le çarpmak başka sonuç verir.
- Önemli değildir. :: 7 için denersen 25 yerine 33 çıkar.
- Makine adım sayar. :: Asıl konu sonucun değişmesi.
Q Bir işi bitirmek için izlenen sıralı adımlara ne denir? | Algoritma | Grafik | Örüntü | Anket
Q "5 ekle, sonra 2 ile çarp" algoritmasına 6 girerse sonuç kaç olur? | 22 | 17 | 16 | 60
Q Akış şemasında "Sayı çift mi?" sorusu ne işe yarar? | Karar vermeye | Bitirmeye | Başlamaya | Toplamaya
=== m5-olasilik | Hava Tahmincisi | 7 | Öznel Olasılık
@ Stüdyo | studyo | Meteorolog=kadin+takim, Kameraman=adam+kep | Sen: Hava tahmincisi
> Yarın için tahminlerini canlı yayında söyleyeceksin.
Meteorolog: Bulutlar yoğun, nem yüksek. Radarda yağış yaklaşıyor.
? Yarın için ne söylersin?
+ Yağmur yağması çok olası. :: Eldeki bilgiye dayanan bir tahmin yaptın.
- Yağmur yağması imkânsız. :: Radar tersini gösteriyor.
- Kesinlikle kar yağacak. :: Kesin diyebilecek bilgi yok.
% Olayları ayır. | İmkânsız: zarda 7 gelmesi, gece güneş tutulması görmek | Olası: yarın yağmur yağması, tura gelmesi | Kesin: salıdan sonra çarşamba gelmesi
@ Torba | studyo | Meteorolog=kadin+takim, Kameraman=adam+kep | Sen: Hava tahmincisi
> Yayın arasında bir oyun oynuyorsunuz.
[torba 🔴:8;🔵:2]
Kameraman: Bakmadan bir top çekeceğim. Ne çıkar?
? Tahminin?
+ Kırmızı çıkması daha olası. :: 10 toptan 8'i kırmızı.
- Mavi çıkması daha olası. :: Yalnız 2 mavi var.
- Yeşil çıkabilir. :: Torbada yeşil yok, bu imkânsız.
[torba 🔴:{k};🔵:5]
$ İki rengin çıkma olasılığı eşit olsun. Kırmızı sayısını ayarla. | k | 0 | 10 | 1 | 5 | top | Mavi 5 tane.
~ İmkânsızdan kesine sırala. | Yalnız mavi topların olduğu torbadan kırmızı çekmek | 1 kırmızı 9 mavi arasından kırmızı çekmek | 9 kırmızı 1 mavi arasından kırmızı çekmek | Yalnız kırmızı topların olduğu torbadan kırmızı çekmek
Q Olma olasılığı sıfır olan olaya ne denir? | İmkânsız olay | Kesin olay | Eşit olası olay | Çok olası olay
Q Adil bir para atılınca yazı ve tura gelmesi nasıldır? | Eşit olası | İmkânsız | Kesin | Yazı daha olası
Q Olasılığı 1'e yakın bir olay için ne söylenir? | Olması çok olasıdır | Hiç olmaz | Olmaması daha olasıdır | Ölçülemez
`);
