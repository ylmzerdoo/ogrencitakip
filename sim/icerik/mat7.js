/* 7. sınıf Matematik canlandırmaları (dil: sim/canla.js). */
SIM.canla(`
=== m7-tamsayi | Denizaltı Dalışta | 1 | Tam Sayılar
@ Dalış | deniz | Kaptan=kadin+takim, Sonar Subayı=adam+kep | Sen: Derinlik subayı
> Deniz yüzeyi sıfır. Aşağısı negatif, yukarısı pozitif.
[dogru -10;10;2;Gemi:{x}]
$ Denizaltıyı yüzeyin 6 metre altına indir. | x | -10 | 10 | 1 | -6 | m | Yüzeyin altı negatiftir.
Sonar Subayı: Şimdi 4 metre yüksel, sonra 7 metre dal.
# Yeni konum kaç metre? (Alt için − düğmesi) | -9 | m | −6 + 4 − 7
? −9 ile −3'ün hangisi büyüktür?
+ −3 :: Sayı doğrusunda daha sağda, yüzeye daha yakın.
- −9 :: Negatiflerde sıfıra yakın olan büyüktür.
- Eşittirler :: Farklı derinlikler.
@ Sıcaklık ve yakıt | gemi | Kaptan=kadin+takim, Makinist=adam+baret | Sen: Derinlik subayı
> Makine dairesinden sorular geliyor.
Makinist: Sıcaklık her saat 3 derece düşüyor. 4 saatte ne olur?
# Değişimi tam sayı olarak yaz. | -12 | °C | 4 × (−3)
# (−20) ÷ (−5) kaçtır? | 4 | | Aynı işaretlilerin bölümü pozitiftir.
% Sonucun işaretini bul. | Pozitif: (−3) × (−7), (−18) ÷ (−6) | Negatif: 5 × (−4), (−24) ÷ 8
? (−2)³ kaçtır?
+ −8 :: (−2)·(−2)·(−2) = 4·(−2)
- 8 :: Tek kuvvette işaret negatif kalır.
- −6 :: Üs, çarpım sayısıdır; 3 ile çarpılmaz.
Q (−7) − (−10) işleminin sonucu kaçtır? | 3 | −17 | −3 | 17
Q Hava −4 °C iken 9 derece ısınırsa sıcaklık kaç olur? | 5 °C | −13 °C | 13 °C | −5 °C
Q (−1) sayısının 2026. kuvveti kaçtır? | 1 | −1 | 2026 | −2026
=== m7-rasyonel | Dalgıç Günlüğü | 1 | Rasyonel Sayılar ve Farklı Temsilleri
@ Kayıt | gemi | Dalgıç=adam+sakal, Bilim İnsanı=kadin+onluk | Sen: Kayıt görevlisi
> Derinlikler kesirle, ondalıkla, tam sayıyla gelmiş. Hepsi rasyonel sayı.
[dogru -3;3;1;A:-1,5;B:0,75]
Dalgıç: A noktası yüzeyin bir buçuk metre altında.
? A noktası hangi kesirle yazılır?
+ −3/2 :: −1,5 = −15/10 = −3/2
- 3/2 :: İşareti unuttun; yüzeyin altında.
- −1/5 :: 1,5 bir buçuktur, beşte bir değil.
# B noktası 3/4. Ondalık gösterimi kaç? | 0,75 | | 3 ÷ 4
@ Sınıflandırma | laboratuvar | Bilim İnsanı=kadin+onluk, Dalgıç=adam+sakal | Sen: Kayıt görevlisi
> Sayıları aynı değerdeki etiketlerle eşleştiriyorsun.
% Eşit olanları bir araya koy. | −0,4: −2/5, −4/10 | −2,5: −5/2, −25/10 | 1,25: 5/4, 125/100
Bilim İnsanı: 5 de rasyonel sayı mı, kesir çizgisi yok ki?
? Ne dersin?
+ Evet, 5 = 5/1 diye yazılabilir. :: Her tam sayı rasyonel sayıdır.
- Hayır, yalnız kesirler. :: a/b biçiminde yazılabilmesi yeter.
- Yalnız negatifse. :: İşaretin önemi yok.
[yazi 0,7777…]
? Devirli bu ondalık sayı hangi kesirdir?
+ 7/9 :: 7 ÷ 9 = 0,777…
- 7/10 :: 7/10 = 0,7 ve devretmez.
- 77/100 :: 0,77 eder, devretmez.
Q −7/4 sayısı hangi iki tam sayı arasındadır? | −2 ile −1 | −1 ile 0 | −3 ile −2 | 1 ile 2
Q Hangisi rasyonel sayı değildir? | Paydası sıfır olan ifade | −4 | 0 | 0,25
Q 3,2 sayısının rasyonel gösterimi hangisidir? | 16/5 | 3/2 | 32/100 | 5/16
=== m7-siralama | Kutup İstasyonu | 1 | Rasyonel Sayılarda Karşılaştırma ve Sıralama
@ Ölçümler | dag | Meteorolog=kadin+gozluk, Teknisyen=adam+baret | Sen: Kutup gözlemcisi
> Dört termometrede dört ayrı değer var.
[dogru -3;1;1;A:-2,5;B:-1,25;C:-0,5;D:0,75]
Teknisyen: En soğuk hangisi?
? Kararın?
+ A, yani −2,5 :: Sayı doğrusunda en solda.
- D, yani 0,75 :: Bu en sıcağı.
- C, yani −0,5 :: A ve B daha soğuk.
~ Soğuktan sıcağa sırala. | −5/2 | −5/4 | −1/2 | 3/4
@ Rapor | ofis | Meteorolog=kadin+gozluk, Teknisyen=adam+baret | Sen: Kutup gözlemcisi
> Raporda karşılaştırma hatası var mı, bakıyorsun.
Teknisyen: −2/3 ile −3/4'ü karşılaştırdım. 3/4 büyük olduğu için −3/4 büyük yazdım.
? Doğru mu?
+ Hayır, negatiflerde sıra tersine döner: −3/4 < −2/3 :: −9/12 ile −8/12'yi karşılaştır.
- Evet, doğru. :: Pozitiflerde öyle, negatiflerde ters.
- İkisi eşit. :: 9/12 ve 8/12 eşit değil.
$ −1,5 ile −1 arasında bir değer göster. | x | -3 | 1 | 0,25 | -1,25 | °C | −1,25 uygundur.
? İki rasyonel sayı arasında kaç rasyonel sayı vardır?
+ Sonsuz :: Her zaman ortalarını bulabilirsin.
- Hiç yok :: −1,5 ile −1 arasında −1,25 buldun bile.
- Yalnız bir tane :: −1,1 ve −1,4 de arada.
Q Hangisi en küçüktür? | −1,8 | −1,08 | −0,8 | 0
Q −3/5, −3/7 ve −3/10 sayılarının en büyüğü hangisidir? | −3/10 | −3/5 | −3/7 | Hepsi eşit
Q 0,3 ile 1/3 için hangisi doğrudur? | 0,3 < 1/3 | 0,3 > 1/3 | 0,3 = 1/3 | Karşılaştırılamaz
=== m7-rasyonel-islem | Borsa Değil Pazar | 1 | Rasyonel Sayılarla İşlemler ve Problem Çözme
@ Hesap defteri | pazar | Pazarcı=adam+kep, Muhasebeci=kadin+gozluk | Sen: Pazarın hesap uzmanı
> Pazarcının kâr ve zararlarını tek sonuçta toplayacaksın.
[tablo Gün,Bin TL; Pzt,+2‚5; Sal,−1‚25; Çar,+0‚75]
# Üç günün toplamı kaç bin lira? | 2 | bin TL | 2,5 − 1,25 + 0,75
Pazarcı: Elmanın 1/4'ü çürük çıktı, kalanın 2/3'ünü sattım.
? Elmaların kaçta kaçını satmış?
+ 1/2 :: 3/4 × 2/3 = 6/12
- 2/3 :: Kalanın 2/3'ü, tamamının değil.
- 11/12 :: Toplama yaptın, çarpma gerekir.
@ Problem | pazar | Pazarcı=adam+kep, Müşteri=kadin | Sen: Pazarın hesap uzmanı
> Müşteri aceleci, hesabı sen yap.
Müşteri: 2 buçuk kilo üzüm, kilosu 48 lira. Bir de 3/4 kilo ceviz, kilosu 320 lira.
# Üzüm kaç lira? | 120 | TL | 2,5 × 48
# Toplam kaç lira? | 360 | TL | 3/4 × 320 = 240, üstüne 120
# (−3/5) ÷ (3/10) kaçtır? | -2 | | Ters çevirip çarp: −3/5 × 10/3
~ 1/2 + 3 × (−1/6) işleminin adımlarını sırala. | Çarpmayı yap: −3/6 | Sadeleştir: −1/2 | Topla: 1/2 − 1/2 | Sonuç: 0
Q (−2/3) + 1/6 işleminin sonucu kaçtır? | −1/2 | −1/9 | 5/6 | −5/6
Q Bir sayının 3/8'i 24 ise sayı kaçtır? | 64 | 9 | 48 | 72
Q (−1/2)² − 1 işleminin sonucu kaçtır? | −3/4 | −5/4 | 3/4 | 0
=== m7-gorunum | Kule Vinç Operatörü | 2 | Cisimlerin Farklı Yönlerden Görünümleri
@ Şantiye | santiye | Mimar=kadin+baret, Operatör=adam+baret | Sen: Yapı modelcisi
> Birim küplerle küçük bir model kuruluyor.
[tablo Üstten plan,1. sütun,2. sütun,3. sütun; Arka sıra,3,1,2; Ön sıra,1,0,2]
Mimar: Sayılar o karede üst üste kaç küp olduğunu gösteriyor.
# Modelde toplam kaç küp var? | 9 | küp | Bütün sayıları topla.
? Önden bakınca sütunların yükseklikleri soldan sağa nasıldır?
+ 3, 1, 2 :: Her sütunda en yüksek kule görünür.
- 4, 1, 4 :: Arkadaki küpler toplanmaz, en yükseği görünür.
- 1, 0, 2 :: Öndeki alçak kuleler arkadakini kapatmaz.
@ Kontrol | santiye | Mimar=kadin+baret, Operatör=adam+baret | Sen: Yapı modelcisi
> Üstten ve yandan görünümü denetliyorsun.
# Üstten bakınca kaç kare görünür? | 5 | kare | Sıfır olmayan kareleri say.
% Cismi görünümüyle eşle. | Üstten daire, yandan dikdörtgen: silindir, konserve kutusu | Her yönden daire: küre, top | Üstten daire, yandan üçgen: koni, dondurma külahı
Operatör: Öndeki boş kareye bir küp koyarsam önden görünüm değişir mi?
? Ne dersin?
+ Hayır, o sütunun en yükseği yine 1 olur. :: 2. sütunda arkada zaten 1 küp var.
- Evet, 2 olur. :: Öndeki ve arkadaki üst üste değil.
- Evet, kaybolur. :: Küp ekledik, çıkarmadık.
Q Bir küpün her yönden görünümü nasıldır? | Kare | Dikdörtgen | Üçgen | Daire
Q Önden, üstten ve yandan görünümü eş olan cisim hangisidir? | Küre | Silindir | Koni | Üçgen prizma
Q Dik duran silindirin yandan görünümü hangisidir? | Dikdörtgen | Daire | Üçgen | Altıgen
=== m7-prizma | Akvaryum Tasarımcısı | 2 | Dikdörtgenler Prizmasının Hacmi ve Yüzey Alanı
@ Tasarım | magaza | Akvaryumcu=kadin, Müşteri=adam | Sen: Akvaryum tasarımcısı
> Müşteri dikdörtgenler prizması biçiminde bir akvaryum istiyor.
[prizma 5;3;4]
Müşteri: Eni 5, derinliği 3, yüksekliği 4 desimetre olsun.
# Hacmi kaç dm³? | 60 | dm³ | 5 × 3 × 4
? Üst yüzü açık olacak. Cam için hangisini hesaplarsın?
+ Beş yüzün alanını :: Taban ve dört yan yüz.
- Altı yüzün alanını :: Üstü açık, cam gerekmez.
- Hacmini :: Hacim, içine alacağı suyu verir.
# Kaç dm² cam gerekir? | 79 | dm² | 5×3 + 2×(5×4) + 2×(3×4)
@ Deneme | magaza | Akvaryumcu=kadin, Müşteri=adam | Sen: Akvaryum tasarımcısı
> Başka bir müşteri belli bir hacim istiyor.
[prizma 5;4;{h}]
$ Taban 5 × 4 dm. Hacim 60 dm³ olsun, yüksekliği ayarla. | h | 1 | 6 | 1 | 3 | dm | 20 × h = 60
Akvaryumcu: Her ölçüyü iki katına çıkarırsak su da iki katına çıkar, değil mi?
? Cevabın?
+ Hayır, hacim 8 katına çıkar. :: 2 × 2 × 2 = 8
- Evet, 2 katına çıkar. :: Üç boyut da büyüyor.
- 6 katına çıkar. :: Katlar toplanmaz, çarpılır.
Q Bir ayrıtı 4 cm olan küpün yüzey alanı kaç cm²'dir? | 96 | 64 | 16 | 48
Q Boyutları 2, 3 ve 6 cm olan prizmanın hacmi kaç cm³'tür? | 36 | 11 | 72 | 22
Q Hacmi 120 cm³, tabanı 24 cm² olan prizmanın yüksekliği kaç cm'dir? | 5 | 4 | 6 | 96
=== m7-hacim-birim | Su Tankeri | 2 | Hacim Ölçme Birimleri
@ Tanker | sokak | Şoför=adam+kep, Mahalleli=kadin+ortu | Sen: Su dağıtım sorumlusu
> Sular kesik, tanker geldi.
[prizma 10;10;10;1]
Şoför: Tankerde 8 metreküp su var. Kaç litre eder?
# 8 m³ kaç litredir? (1 m³ = 1000 L) | 8000 | L | 8 × 1000
? 1 dm³ kaç litredir?
+ 1 litre :: Bir ayrıtı 10 cm olan küp tam 1 litre su alır.
- 10 litre :: 10 litre, 10 dm³ eder.
- 100 litre :: 100 litre 0,1 m³ eder.
@ Dağıtım | sokak | Mahalleli=kadin+ortu, Şoför=adam+kep | Sen: Su dağıtım sorumlusu
> Herkes sırada.
Mahalleli: Benim bidonum 25 desimetreküp.
# Tankerden böyle kaç bidon dolar? | 320 | bidon | 8000 ÷ 25
% Eşit olanları birleştir. | 1 m³: 1000 dm³, 1 000 000 cm³ | 1 L: 1 dm³, 1000 cm³ | 1 cm³: 1 mL, 1000 mm³
? Uzunluk 10 katına çıkınca hacim neden 1000 katına çıkar?
+ Üç boyut da 10 katına çıktığı için :: 10 × 10 × 10
- Su ağır olduğu için :: Ağırlıkla ilgisi yok.
- Litre küçük olduğu için :: Neden, üç boyutun çarpılması.
Q 3500 cm³ kaç litredir? | 3,5 | 35 | 0,35 | 350
Q 0,2 m³ kaç dm³'tür? | 200 | 20 | 2000 | 2
Q İçi 50 cm × 40 cm × 30 cm olan kutu kaç litre su alır? | 60 | 6 | 600 | 120
=== m7-veri | Sağlıklı Uyku Araştırması | 3 | Kategorik ve Nicel (Sürekli) Veri Dağılımları
@ Veri | ofis | Doktor=kadin+onluk, Asistan=oglan | Sen: Araştırma analisti
> Gençlerin uykusunu araştırıyorsunuz.
% Veriyi ayır. | Kategorik: uykudan önce yapılan etkinlik, cinsiyet | Sürekli: uyku süresi, ekran süresi
[pasta Telefon,50; Kitap,20; Müzik,18; Diğer,12]
Asistan: Yatmadan önce ne yapıyorlar? 200 kişinin yüzdeleri burada.
# Kitap okuyan kaç kişi var? | 40 | kişi | 200 × 20 ÷ 100
# Telefon diliminin merkez açısı kaç derecedir? | 180 | ° | 360 × 50 ÷ 100
@ Histogram | ofis | Doktor=kadin+onluk, Asistan=oglan | Sen: Araştırma analisti
> Uyku süreleri aralıklara ayrıldı.
[sutun 5-6,10; 6-7,40; 7-8,90; 8-9,60]
? Uyku süresi neden aralıklarla gösterildi?
+ Sürekli veri olduğu için her ölçüm farklı olabilir. :: Bu tür verilerde histogram kullanılır.
- Veri kategorik olduğu için :: Süre ölçülen bir büyüklüktür.
- Yer kalmadığı için :: Verinin türüyle ilgili.
# 7 saatten az uyuyan kaç kişi var? | 50 | kişi | 10 + 40
Doktor: Ergenlerin en az 8 saat uyuması önerilir.
# Araştırmadakilerin yüzde kaçı 8 saat ve üstü uyuyor? | 30 | % | 60 ÷ 200
! Raporun sonucunu kur. | Gençlerin çoğu önerilen süreden az uyuyor. | fazla
Q Daire grafiğinde %25'lik dilimin merkez açısı kaç derecedir? | 90 | 25 | 45 | 120
Q Bir bütünün parçalarını göstermek için en uygun grafik hangisidir? | Daire grafiği | Çizgi grafiği | Histogram | Nokta grafiği
Q 6, 8, 9, 9, 13 verisinin ortancası kaçtır? | 9 | 8 | 13 | 45
=== m7-yansima | Göldeki Yansıma | 4 | Yansıma Dönüşümü
@ Göl kıyısı | dag | Fotoğrafçı=kadin+kep, Ressam=adam+gozluk | Sen: Simetri uzmanı
> Dağın sudaki görüntüsü tam bir yansıma.
[yansi {k}]
Ressam: Soldaki üçgenin ayna görüntüsünü sağa yerleştirmem gerek.
$ Sağdaki üçgeni doğru uzaklığa getir. | k | 1 | 9 | 1 | 5 | birim | Soldaki üçgenin uzak köşesi aynaya 5 birim.
? Yansımada hangisi değişir?
+ Şeklin yönü :: Sağ ile sol yer değiştirir.
- Kenar uzunlukları :: Şekil eş kalır.
- Açıları :: Açılar korunur.
@ Harita | dag | Fotoğrafçı=kadin+kep, Ressam=adam+gozluk | Sen: Simetri uzmanı
> Koordinat düzleminde çalışıyorsunuz.
[koor 0;0;A:3,2]
Fotoğrafçı: A noktası (3, 2). Dikey eksene göre yansıması nerede?
? Cevabın?
+ (−3, 2) :: y eksenine göre yansımada x'in işareti değişir.
- (3, −2) :: Bu x eksenine göre yansıma.
- (2, 3) :: Koordinatlar yer değiştirmez.
% Yansımasıyla eşle. | x eksenine göre: (4; 1) → (4; −1), (−2; 5) → (−2; −5) | y eksenine göre: (4; 1) → (−4; 1), (−2; 5) → (2; 5)
Q Bir nokta yansıma doğrusuna 6 cm uzaksa görüntüsü bu doğruya kaç cm uzaktadır? | 6 | 3 | 12 | 0
Q Hangi harfin dikey eksene göre yansıması kendisiyle aynıdır? | A | F | P | L
Q Yansıma doğrusu üzerindeki noktanın görüntüsü nerededir? | Kendisi | Doğrunun karşısında | Başlangıç noktasında | Sonsuzda
=== m7-orta-dikme | Hazine ve İki Ağaç | 4 | Orta Dikme ve Açıortay İnşası
@ Harita | bozkir | Haritacı=kadin+hasir, Kâşif=adam+hasir | Sen: Hazine avcısı
> "Hazine iki ağaca eşit uzaklıktaki yolun üstünde" yazıyor.
Haritacı: İki ağacı birleştiren doğru parçasını ortadan dik kesen bir yol çiz.
? Bu yolun adı nedir?
+ Orta dikme :: Orta dikme üzerindeki her nokta iki uca eşit uzaklıktadır.
- Açıortay :: Açıortay bir açıyı ikiye böler.
- Yükseklik :: Yükseklik üçgende köşeden karşı kenara iner.
~ Orta dikmeyi pergelle çizme adımlarını sırala. | Pergeli parçanın yarısından çok açmak | Bir uçtan yay çizmek | Öbür uçtan aynı açıklıkla yay çizmek | Yayların kesiştiği iki noktayı birleştirmek
@ İkinci ipucu | bozkir | Haritacı=kadin+hasir, Kâşif=adam+hasir | Sen: Hazine avcısı
> "İki yola da eşit uzaklıkta kaz."
[aci 70]
Kâşif: Yollar 70 derecelik bir açı yapıyor.
# Açıortay, yollardan biriyle kaç derecelik açı yapar? | 35 | ° | 70 ÷ 2
? Hazine neden açıortayın üstünde?
+ Açıortaydaki noktalar açının iki koluna eşit uzaklıktadır. :: İkinci ipucu bunu söylüyor.
- Açıortay en kısa yol olduğu için :: Uzaklık eşitliği önemli.
- Orada ağaç olduğu için :: Ağaçlar ilk ipucuydu.
? Hazinenin tam yeri nasıl bulunur?
+ Orta dikme ile açıortayın kesiştiği nokta kazılır. :: İki koşulu birden sağlayan nokta odur.
- Yalnız orta dikme boyunca kazılır. :: Çok uzun sürer, ikinci koşulu da kullan.
- Rastgele kazılır. :: Geometri işi kolaylaştırır.
= Sandık bulundu! İçinden eski bir pergel çıktı.
Q 14 cm'lik doğru parçasının orta dikmesi parçayı uçlardan kaç cm uzakta keser? | 7 | 14 | 3,5 | 28
Q 108°'lik açının açıortayı açıyı hangi parçalara ayırır? | 54° ve 54° | 36° ve 72° | 50° ve 58° | 108° ve 108°
Q Orta dikme, doğru parçasıyla kaç derecelik açı yapar? | 90 | 45 | 60 | 180
=== m7-ucgen-eleman | Denge Ustası | 5 | Üçgenlerde Kenarortay ve İnşası, Açıortay, Yükseklik
@ Sirk | sahne | Cambaz=kadin, Usta=adam+biyik | Sen: Denge mühendisi
> Üçgen bir levhayı tek parmak üstünde tutmanız gerekiyor.
[ucgen 55;65;A;B;C]
Usta: Her köşeden karşı kenarın tam ortasına bir çizgi çek.
? Bu çizgilerin adı nedir?
+ Kenarortay :: Üç kenarortay bir noktada, ağırlık merkezinde kesişir.
- Yükseklik :: Yükseklik karşı kenara dik iner.
- Açıortay :: Açıortay açıyı ikiye böler.
? Levha hangi noktada dengede durur?
+ Kenarortayların kesiştiği noktada :: Orası ağırlık merkezidir.
- Köşelerden birinde :: Levha devrilir.
- En uzun kenarın ucunda :: Levha devrilir.
@ Çizim | atolye | Cambaz=kadin, Usta=adam+biyik | Sen: Denge mühendisi
> Yeni levhalar çiziyorsun.
% Elemanı tanımıyla eşle. | Kenarortay: köşeyi karşı kenarın ortasına birleştirir | Açıortay: köşedeki açıyı iki eş parçaya böler | Yükseklik: köşeden karşı kenara dik iner
Usta: BC kenarı 18 cm. A'dan çizilen kenarortay BC'yi D'de kesiyor.
# BD kaç cm? | 9 | cm | 18 ÷ 2
Usta: A açısı 60 derece. A'dan çizilen açıortayın ayırdığı açılardan biri?
# Kaç derece? | 30 | ° | 60 ÷ 2
? Üç elemanın çakıştığı, yani aynı çizgi olduğu üçgen hangisidir?
+ Eşkenar üçgen :: Her köşeden çizilen yükseklik aynı zamanda açıortay ve kenarortaydır.
- Çeşitkenar üçgen :: Üçü de farklı çizgilerdir.
- Her üçgen :: Yalnız eş kenarların arasındaki köşede çakışır.
Q Dik üçgende yüksekliklerin kesiştiği nokta nerededir? | Dik açının köşesinde | Üçgenin dışında | Hipotenüsün ortasında | Üçgenin içinde, ortada
Q İkizkenar üçgenin tepe köşesinden çizilen yükseklik tabanı nasıl böler? | İki eş parçaya | Üçte bir oranında | Bölmez | Dörtte bir oranında
Q Geniş açılı üçgende yüksekliklerin ikisi nerededir? | Üçgenin dışında | Kenarların üstünde | Merkezde | Köşede
=== m7-oran | Boya Ustası | 6 | Oran
@ Karışım | atolye | Boyacı=adam+kep, Mimar=kadin+baret | Sen: Renk uzmanı
> Aynı yeşili her seferinde tutturmak gerekiyor.
[torba 🔵:3;🟡:2]
Boyacı: 3 kutu maviye 2 kutu sarı koyduk, renk çok güzel oldu.
? Mavinin sarıya oranı nedir?
+ 3/2 :: Sıra önemlidir: önce mavi, sonra sarı.
- 2/3 :: Bu sarının maviye oranı.
- 3/5 :: Bu mavinin bütün karışıma oranı.
# 12 kutu mavi kullanırsan kaç kutu sarı gerekir? | 8 | kutu | 3'ü 4 ile çarptık, 2'yi de 4 ile çarp.
@ Birimli oran | atolye | Boyacı=adam+kep, Mimar=kadin+baret | Sen: Renk uzmanı
> Alışverişte karşılaştırma yapıyorsun.
[tablo Boya,Litre,Fiyat; A,4,600; B,10,1300]
# A boyasının litresi kaç lira? | 150 | TL | 600 ÷ 4
? Hangisi daha hesaplı?
+ B, litresi 130 lira. :: 1300 ÷ 10
- A, çünkü daha ucuz. :: Toplam fiyata değil birim fiyata bak.
- İkisi aynı. :: 150 ve 130 farklı.
% Oranı ayır. | Birimsiz: kızların erkeklere oranı, boyun boya oranı | Birimli: km/saat, TL/kg
$ Haritada 1 cm, gerçekte 5 km. Haritada 7 cm olan yol kaç km'dir? | x | 5 | 60 | 5 | 35 | km | 7 × 5
Q 24 kız, 16 erkek olan grupta kızların erkeklere oranı nedir? | 3/2 | 2/3 | 3/5 | 2/5
Q 240 km'yi 3 saatte giden aracın hızı saatte kaç km'dir? | 80 | 72 | 720 | 60
Q 40 tane cevizin 5/8'i kaç cevizdir? | 25 | 15 | 20 | 32
=== m7-oranti | Dev Bulmaca | 6 | Orantılı Durumlar
@ Mutfak | mutfak | Aşçı=kadin+asci, Yamak=oglan+asci | Sen: Tarif mühendisi
> 4 kişilik tarif okul yemeğine uyarlanacak.
[tablo Kişi,4,8,12,20; Pirinç (bardak),2,4,6,?]
# 20 kişi için kaç bardak pirinç gerekir? | 10 | bardak | Oran hep 4/2 = 2
? Kişi ve pirinç nasıl değişiyor?
+ Doğru orantılı: biri artınca öbürü aynı oranda artıyor. :: Oranları sabit.
- Ters orantılı :: Ters orantıda çarpımları sabit olurdu.
- Orantısız :: 4/2 = 8/4 = 12/6
@ İşçiler | santiye | Usta=adam+baret, Aşçı=kadin+asci | Sen: Tarif mühendisi
> Usta bahçe duvarı için soruyor.
[tablo İşçi,2,3,6; Gün,12,8,4]
Usta: İşçi sayısı artınca iş daha çabuk bitiyor.
? Bu tablo nasıl bir orantıdır?
+ Ters orantı, çarpımları hep 24. :: Biri artarken öbürü aynı oranda azalır.
- Doğru orantı :: Biri artarken öbürü azalıyor.
- Orantı yok :: 2×12 = 3×8 = 6×4
# 8 işçi bu işi kaç günde bitirir? | 3 | gün | 24 ÷ 8
% Durumları ayır. | Doğru orantı: alınan kilo ile ödenen para, sabit hızda süre ile yol | Ters orantı: hız ile varış süresi, musluk sayısı ile dolma süresi | Orantı yok: yaş ile boy
Q x/6 = 10/15 orantısında x kaçtır? | 4 | 9 | 5 | 25
Q 3 musluk havuzu 8 saatte dolduruyor. 4 eş musluk kaç saatte doldurur? | 6 | 10 | 7 | 12
Q Doğru orantılı iki çokluğun grafiği nasıldır? | Başlangıç noktasından geçen doğru | Yatay doğru | Çember | Eğri
=== m7-dogru-oranti | Harçlık Danışmanı | 6 | Doğru Orantılı Durumlara İlişkin Problem Çözme
@ İndirim | magaza | Satıcı=kadin, Arkadaşın Tuna=oglan | Sen: Alışveriş danışmanı
> Mağazada yüzde indirimler var. Tuna seni danışman tuttu.
Arkadaşın Tuna: 800 liralık ayakkabıda yüzde 25 indirim varmış.
# İndirim kaç lira? | 200 | TL | 800 ÷ 100 × 25
# Tuna kaç lira öder? | 600 | TL | 800 − 200
? Kısa yol hangisi?
+ 800'ün yüzde 75'ini bulmak :: 100 − 25 = 75. 800 × 0,75 = 600
- 800'den 25 çıkarmak :: Yüzde 25 ile 25 lira farklı.
- 800'ü 25'e bölmek :: 32 bulursun, indirim bu değil.
@ Zam ve pay | magaza | Satıcı=kadin, Arkadaşın Tuna=oglan | Sen: Alışveriş danışmanı
> Hesap işleri sürüyor.
Satıcı: 600 liralık çantaya yüzde 10 zam geldi, sonra yüzde 10 indirim yaptık. Fiyat aynı kaldı!
? Gerçekten aynı mı?
+ Hayır, 594 lira olur. :: 600 → 660 → 660'ın %10'u 66 → 594
- Evet, 600 lira olur. :: İndirim zamlı fiyattan hesaplanır.
- Hayır, 606 lira olur. :: İndirim 66 lira, zam 60 lira.
Arkadaşın Tuna: Kardeşimle 450 lirayı 2 ile 3 oranında paylaşacağız, ben küçüğüm.
# Tuna'ya kaç lira düşer? | 180 | TL | 450 ÷ 5 × 2
# 60 sorunun 45'ini doğru yapan öğrenci yüzde kaç başarılıdır? | 75 | % | 45 ÷ 60
Q %20'si 36 olan sayı kaçtır? | 180 | 72 | 7,2 | 216
Q 250 liralık ürüne %12 zam gelirse fiyatı kaç lira olur? | 280 | 262 | 270 | 300
Q 5 kg portakal 175 TL ise 8 kg portakal kaç TL'dir? | 280 | 240 | 320 | 265
=== m7-teorik | Şans Oyunu Müfettişi | 7 | Teorik Olasılık
@ Kermes | bahce | Standcı=adam+kep, Çocuk Ada=kiz | Sen: Oyun müfettişi
> Kermesteki oyunların adil olup olmadığını denetliyorsun.
[torba 🔴:3;🔵:5;🟢:4]
Standcı: Kırmızı çeken kazanır. Bakmadan bir top!
? Kazanma olasılığı nedir?
+ 3/12 = 1/4 :: İstenen durum 3, bütün durumlar 12.
- 3/9 :: Kırmızılar da toplam içinde sayılır.
- 1/3 :: Üç renk var ama sayıları eşit değil.
# Yeşil ya da mavi çekme olasılığının payı kaç? (Payda 12) | 9 | | 5 + 4
@ Adil oyun | bahce | Standcı=adam+kep, Çocuk Ada=kiz | Sen: Oyun müfettişi
> İkinci oyunu sen düzeltiyorsun.
[torba 🔴:{k};🔵:6]
$ Kırmızı çekme olasılığı 1/4 olsun. Kırmızı sayısını ayarla. | k | 1 | 10 | 1 | 2 | top | 2 / (2 + 6)
[cark 1;2;3;4;5;6;7;8]
Çocuk Ada: Asal sayı gelirse ben, gelmezse sen kazan.
? Bu oyun adil mi?
+ Evet, asallar 2, 3, 5, 7: olasılık 4/8. :: İki tarafın olasılığı eşit.
- Hayır, asal sayı daha çok. :: 4 asal, 4 asal olmayan sayı var.
- Hayır, 1 de asal. :: 1 asal değildir.
% Bir zar için olasılığı eşle. | 1/6: 4 gelmesi | 1/2: çift gelmesi, 3'ten büyük gelmesi | 1: 7'den küçük gelmesi | 0: 8 gelmesi
Q İki para atılınca ikisinin de tura gelme olasılığı nedir? | 1/4 | 1/2 | 1/3 | 2/3
Q "MATEMATİK" sözcüğünden rastgele seçilen harfin M olma olasılığı nedir? | 2/9 | 1/9 | 1/4 | 2/7
Q Olma olasılığı 0,35 olan olayın olmama olasılığı kaçtır? | 0,65 | 0,35 | 1,35 | 0,75
=== m7-cebir-islem | Çiçek Serası Kirası | 8 | Cebirsel İfadelerle İşlemler
@ Sera | tarla | Seracı=kadin+hasir, Muhasebeci=adam+gozluk | Sen: Sera planlamacısı
> Seranın boyu değişken, x metre ile gösteriliyor.
[izgara 6;4;x + 2;4]
Seracı: Eni 4 metre, boyu x + 2 metre.
? Alanı hangi ifadedir?
+ 4x + 8 :: 4 · (x + 2) = 4x + 8
- 4x + 2 :: 4, ikisiyle de çarpılır.
- 6x :: x ile 2 benzer terim değildir.
# x = 5 için alan kaç m²? | 28 | m² | 4 × 5 + 8
@ Toplam | ofis | Muhasebeci=adam+gozluk, Seracı=kadin+hasir | Sen: Sera planlamacısı
> Giderler cebirsel ifade olarak geldi.
Muhasebeci: Gübre 3x + 5, su 2x − 1.
? Toplam gider?
+ 5x + 4 :: Benzer terimler toplanır: 3x + 2x, 5 − 1
- 5x + 6 :: 5 + (−1) = 4
- 9x :: Sabitler x'le toplanmaz.
% Benzer terimleri bir araya koy. | x'li: 3x, −x, 7x | y'li: 2y, −5y | Sabit: 4, −9
? (6x + 4) − (2x + 1) kaçtır?
+ 4x + 3 :: Çıkarırken ikinci parantezin bütün işaretleri değişir.
- 4x + 5 :: 4 − 1 = 3
- 8x + 5 :: Toplama yapmışsın.
Q 5(x − 3) ifadesinin açılımı hangisidir? | 5x − 15 | 5x − 3 | x − 15 | 5x + 15
Q 7a − 2a + 3 ifadesinin sade hâli nedir? | 5a + 3 | 8a | 9a + 3 | 5a − 3
Q Kenarları x + 1 ve 3 olan dikdörtgenin çevresi hangisidir? | 2x + 8 | 3x + 3 | x + 4 | 2x + 4
=== m7-denklem | Kayıp Yaşın Peşinde | 8 | Denklem ve Eşitsizlikler
@ Aile fotoğrafı | ev | Teyze=kadin, Dede=dede | Sen: Aile dedektifi
> Eski fotoğraftakilerin yaşları denklemle saklanmış.
Teyze: O gün benim yaşımın 3 katının 2 fazlası, dedenin yaşı olan 47'ydi.
? Denklemi kur.
+ 3x + 2 = 47 :: x, teyzenin yaşı.
- 3(x + 2) = 47 :: Önce 3 katı, sonra 2 fazlası.
- x + 5 = 47 :: 3 katı çarpma demek.
~ Çözüm adımlarını sırala. | 3x + 2 = 47 | 3x = 45 | x = 15
# Teyze o gün kaç yaşındaymış? | 15 | yaş | 45 ÷ 3
@ Sınır | spor | Görevli=adam+kep, Teyze=kadin | Sen: Aile dedektifi
> Lunaparktaki trene boyu uygun olan binebiliyor.
Görevli: Boy en az 120 santimetre olmalı.
? Bunu eşitsizlikle nasıl yazarsın?
+ b ≥ 120 :: "En az" sözü eşitliği de içerir.
- b < 120 :: Bu 120'den kısalar demek.
- b > 120 :: 120 cm olan da binebilir.
% Kim binebilir? | Biner: 120 cm, 134 cm | Binemez: 119 cm, 98 cm
Görevli: Vagon en çok 300 kilo taşır. İçinde 180 kilo var. Her biri 40 kilo olan çocuklardan kaç tane binebilir?
# En çok kaç çocuk binebilir? | 3 | çocuk | 180 + 40x ≤ 300
Q 2x − 7 = 11 denkleminin çözümü nedir? | 9 | 2 | 18 | 4
Q 5x + 3 = 2x + 18 denkleminde x kaçtır? | 5 | 3 | 7 | 15
Q "Bir sayının 4 fazlası 10'dan küçüktür." hangi eşitsizliktir? | x + 4 < 10 | x + 4 > 10 | 4x < 10 | x − 4 < 10
=== m7-ispat | İddia Mahkemesi | 8 | İspat
@ İddia | salon | Hâkim=kadin+takim, İddiacı=adam, Kâtip=kiz | Sen: İspat avukatı
> Bu mahkemede "bence öyle" demek yetmez, ispat gerekir.
İddiacı: İki tek sayının toplamı her zaman çifttir. 3 + 5 = 8, gördünüz mü?
? Tek bir örnek ispat için yeterli mi?
+ Hayır, bütün tek sayılar için doğru olduğunu göstermek gerekir. :: Örnek fikir verir, ispat genelleme ister.
- Evet, örnek yeter. :: Başka sayılarda bozulabilirdi.
- Yüz örnek yeter. :: Sonsuz tane tek sayı var.
~ İspatı sırala. | Tek sayılar 2a + 1 ve 2b + 1 olsun | Toplam: 2a + 2b + 2 | 2 parantezine al: 2(a + b + 1) | 2'nin katı olduğu için toplam çifttir
@ Çürütme | salon | Hâkim=kadin+takim, İddiacı=adam, Kâtip=kiz | Sen: İspat avukatı
> İkinci iddia: "Bütün asal sayılar tektir."
İddiacı: 3, 5, 7, 11… Hepsi tek!
? İddiayı nasıl çürütürsün?
+ 2 asaldır ama çifttir, diyerek :: Tek bir karşı örnek iddiayı çürütür.
- 13'ü göstererek :: 13 iddiaya uyuyor.
- 9'u göstererek :: 9 asal değil.
% İddiaları ayır. | Her zaman doğru: iki çift sayının toplamı çifttir, ardışık iki sayıdan biri çifttir | Karşı örneği var: her tek sayı asaldır, bir sayının karesi kendinden büyüktür
Kâtip: Son iddianın karşı örneği?
# Karesi kendisine eşit olan pozitif sayı hangisi? | 1 | | 1 × 1
Q Bir iddiayı çürütmek için en az kaç karşı örnek gerekir? | 1 | 2 | 10 | Sonsuz
Q Çift bir sayı hangi cebirsel ifadeyle gösterilir? (n tam sayı) | 2n | 2n + 1 | n + 2 | 3n
Q Art arda üç doğal sayının toplamı hep hangisine bölünür? | 3 | 2 | 4 | 5 | n + (n+1) + (n+2) = 3n + 3 = 3(n + 1)
=== m7-cebir-algoritma | Taksimetre | 8 | Cebirsel İfadelerle İşlemler ve Algoritma
@ Taksi | sokak | Taksici=adam+kep+biyik, Yolcu=kadin | Sen: Taksimetre programcısı
> Taksimetrenin hesabını sen yazıyorsun. (Tarifeler örnektir.)
Taksici: Açılış 40 lira, her kilometre 30 lira.
? k kilometre için ücret hangi ifade?
+ 30k + 40 :: Açılış bir kez, kilometre ücreti k kez.
- 70k :: Açılış her kilometrede alınmaz.
- 40k + 30 :: Yerler değişmiş.
# 8 km için ücret kaç lira? | 280 | TL | 30 × 8 + 40
@ Yeni kural | sokak | Taksici=adam+kep+biyik, Yolcu=kadin | Sen: Taksimetre programcısı
> Kısa yolculuk için en az ücret 130 lira olacak.
~ Algoritmayı sırala. | Başla | Kilometreyi (k) oku | Ücret = 30k + 40 hesapla | Ücret 130'dan küçük mü, bak | Küçükse 130 yaz, değilse ücreti yaz | Bitir
% Ekranda ne yazar? | 130 TL: 1 km, 2 km, 3 km | Daha fazla: 4 km, 10 km
Yolcu: Ben 490 lira ödedim, kaç kilometre gitmişim?
# Kaç km? | 15 | km | 30k + 40 = 490
? Program yanlış sonuç verirse ilk ne yaparsın?
+ Adımları küçük bir örnekle tek tek denerim. :: Buna hata ayıklama denir.
- Bütün programı silerim. :: Hata tek adımda olabilir.
- Sonucu elle değiştiririm. :: Başka yolculukta yine hata verir.
Q "x'i oku, 2 ile çarp, 5 ekle, 3 katını al" algoritması hangi ifadedir? | 3(2x + 5) | 6x + 5 | 2x + 15 | 2(3x + 5)
Q Algoritmada "ise / değilse" hangi yapıyı gösterir? | Karar | Döngü | Girdi | Bitiş
Q 3(2x + 5) için x = 1 değeri kaç verir? | 21 | 11 | 16 | 30
=== m7-daire | Pizza Geometrisi | 9 | Daire ve Daire Diliminin Alanı
@ Karar | restoran | Pizzacı=adam+asci+biyik, Arkadaşın İdil=kiz | Sen: Pizza matematikçisi
> π = 3 al.
[cember 10;360]
Arkadaşın İdil: Küçük pizzanın yarıçapı 10 cm. Büyüğünki 20 cm ve fiyatı üç katı!
# Küçük pizzanın alanı kaç cm²? | 300 | cm² | π × r × r
# Büyük pizzanın alanı kaç cm²? | 1200 | cm² | 3 × 20 × 20
? Hangisini almak daha hesaplı?
+ Büyüğü, 4 kat pizza için 3 kat para ödenir. :: Yarıçap 2 katına çıkınca alan 4 katına çıkar.
- Üç küçük pizza almak :: 3 × 300 = 900, büyükten az.
- Fark etmez. :: Alanlar 300 ve 1200.
@ Dilim | restoran | Pizzacı=adam+asci+biyik, Arkadaşın İdil=kiz | Sen: Pizza matematikçisi
> Büyük pizza dilimleniyor.
[cember 20;{x}]
$ İdil pizzanın 1/6'sını istiyor. Dilimin açısını ayarla. | x | 0 | 360 | 10 | 60 | ° | 360 ÷ 6
# Bu dilimin alanı kaç cm²? | 200 | cm² | 1200 ÷ 6
? 90 derecelik dilim için alan nasıl bulunur?
+ π r² × 90/360 :: Açının 360'a oranı kadar.
- 2 π r × 90 :: Bu uzunlukla ilgili bir ifade.
- π r² × 90 :: 360'a bölmek unutulmuş.
Q Çapı 12 cm olan dairenin alanı kaç cm²'dir? (π = 3) | 108 | 432 | 36 | 72
Q Alanı 75 cm² olan dairenin yarıçapı kaç cm'dir? (π = 3) | 5 | 25 | 15 | 10
Q Yarıçapı 6 cm olan dairenin 120°'lik diliminin alanı kaç cm²'dir? (π = 3) | 36 | 12 | 108 | 54
=== m7-yamuk | Çatı Ustası | 9 | Eşkenar Dörtgen ve Yamuk
@ Çatı | santiye | Çatı Ustası=adam+baret, Ev Sahibi=kadin | Sen: Keşif mühendisi
> Çatının ön yüzü yamuk biçiminde.
[dortgen yamuk;;10 m;4 m]
Çatı Ustası: Alt taban 10, üst taban 6, yükseklik 4 metre.
? Yamuğun alanı nasıl bulunur?
+ Tabanlar toplanır, yükseklikle çarpılır, 2'ye bölünür. :: İki eş yamuk bir paralelkenar oluşturur.
- Tabanlar çarpılır. :: Yükseklik hesaba katılmadı.
- Alt taban ile yükseklik çarpılır. :: Bu 10'a 4'lük dikdörtgenin alanı.
# Alan kaç m²? | 32 | m² | (10 + 6) × 4 ÷ 2
# 1 m² için 15 kiremit gerekiyor. Kaç kiremit alınmalı? | 480 | kiremit | 32 × 15
@ Pencere | atolye | Cam Ustası=kadin+baret, Ev Sahibi=kadin | Sen: Keşif mühendisi
> Çatı penceresi eşkenar dörtgen.
[dortgen eşkenar;1;60 cm;80 cm]
Cam Ustası: Köşegenleri 60 ve 80 santimetre.
? Alan için ne yaparsın?
+ Köşegenleri çarpıp 2'ye bölerim. :: Köşegenler dik kesişir; şekil dikdörtgenin yarısıdır.
- Köşegenleri toplarım. :: Bu alan vermez.
- Köşegenleri çarparım. :: Bu çevreleyen dikdörtgenin alanı.
# Camın alanı kaç cm²? | 2400 | cm² | 60 × 80 ÷ 2
? Camın bir kenarı 50 cm. Yüksekliği kaç cm olur?
+ 48 :: Alan = kenar × yükseklik: 2400 ÷ 50
- 80 :: 80 köşegen uzunluğu.
- 24 :: 2'ye bölmek gerekmez, kenar × yükseklik kullan.
Q Alt tabanı 14 cm, üst tabanı 8 cm, yüksekliği 5 cm olan yamuğun alanı kaç cm²'dir? | 55 | 110 | 70 | 27
Q Köşegenleri 10 cm ve 24 cm olan eşkenar dörtgenin alanı kaç cm²'dir? | 120 | 240 | 34 | 60
Q Alanı 60 cm², tabanları 7 ve 13 cm olan yamuğun yüksekliği kaç cm'dir? | 6 | 3 | 12 | 10
`);
