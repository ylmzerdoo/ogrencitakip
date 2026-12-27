/* Kulüp yönetmeliği (FEN.kulupYon): belge şablondan değil KODDAN kurulur (zümre / ŞÖK ile aynı sistem: toplanti.js blokları →
   toplanti.wordYaz + toplantiPdf.yaz; Word ile PDF aynı sayfalama). Şablon yamalanmadığı için sayfa numarası, kayma, taslaktaki
   başka kulübün yazısı sorunu yok.
   Bölümler (her biri yeni sayfada): dilekçe + gündem, sene başı toplantı tutanağı, karar tutanağı + görev tablosu, çalışma takvimi
   (kulübün planından), Sosyal Kulüpler Yönetmeliği (sabit metin; kuruluş, çalışma alanı, iş birliği kulübe göre), görevli öğrenci
   listesi, EK–3 … EK–11 (her ek ayrı sayfada; okul, yıl, kulüp, danışman, temsilci adları dolu).
   bloklar(D, kulup, uye) → { bloklar, eksik:[alan adları], uyari:[] }
     D: { okul, yil, ogretmen, mudur, tarih ('2026-09-24' ya da '24.09.2026'), dilekceTarihi, saat, yer, ogrenciSayisi }
     kulup: { ad, alanlar:[], isbirligi:[], plan:{EYLÜL:[...]} }   uye: { uyeler:[{sinif,no,ad,gorev}], gorevler:{'Başkan':[{sinif,no,ad}]} } */
(function (root) {
  var F = root.FEN = root.FEN || {};
  function T() { return F.toplanti; }
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
  function bos(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  var HARF = 'a b c ç d e f g ğ h ı i j k l m n o ö p r s ş t u ü v y z'.split(' ');
  var AYLAR = ['EYLÜL', 'EKİM', 'KASIM', 'ARALIK', 'OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN'];
  var ROLLER = ['Başkan', 'Başkan Yardımcısı', 'Sekreter', 'Sayman', 'Yönetim Kurulu', 'Denetim Kurulu', 'Yazı İnceleme Komisyonu', 'Pano Hazırlama Komisyonu'];
  var NOKTA = '……………………………………';

  /* "14.30" → "14.30’da", "14.00" → "14.00’te": ek, okunan son sayıya göre */
  var BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];
  function saatYaz(s) {
    /* "11.000", "11:00", "11,00", "1100" → "11.00" (fazla rakam atılır) */
    s = bos(s).replace(/[:,]/, '.'); var m = /^(\d{1,2})(?:\.?(\d{2})\d*)?$/.exec(s); if (!m) return s;
    s = m[1] + (m[2] ? '.' + m[2] : '');
    var n = m[2] && +m[2] ? +m[2] : +m[1], soz = n % 10 ? BIR[n % 10] : ON[Math.floor(n / 10) % 6] || 'on';
    return s + '’' + T().ekUydur(soz, 'de');
  }
  function tarih(t) { return T().tarihYaz(t); }
  function kulupAd(ad) { var a = F.evrak && F.evrak.kulupAdi ? F.evrak.kulupAdi(ad) : bos(ad).replace(/\s+kul[üu]b[üu]\s*$/i, ''); return a; }

  /* ---------- sabit yönetmelik metni (taslak: TASLAK\KULÜP YÖNETMELİK.docx, 5. sayfadan) ----------
     '# ' orta kalın başlık, '## ' sol kalın başlık, '- ' harfli madde (a, b, c, ç…; başlık ya da düz paragraf harfleri sıfırlar), diğerleri paragraf.
     "Madde N —" ile başlayan paragrafın başı kalın. */
  var YON = [
    '# BİRİNCİ BÖLÜM',
    '## AMAÇ',
    '## SOSYAL ETKİNLİKLERİN AMACI',
    'Madde 5 — Sosyal etkinliklerin amacı, Türk Millî Eğitiminin genel amaç ve temel ilkelerine uygun olarak; öğrencilerin Atatürk İlke ve İnkılâplarına, Anayasanın başlangıcında ifadesini bulan Atatürk milliyetçiliğine bağlı yurttaşlar olarak yetişmelerine, yeteneklerini geliştirerek gerekli donanımı kazanmalarına katkıda bulunmaktır.',
    'Bu amaçla öğrencilere;',
    '- İnsan haklarına ve demokrasi ilkelerine saygı duyabilme,',
    '- Kendini tanıyabilme, bireysel hedeflerini belirleyebilme, yeteneklerini geliştirebilme, bunları kendisinin ve toplumun yararına kullanabilme,',
    '- Çevreyi koruma bilinciyle hareket edebilme,',
    '- Kendine ve çevresindekilere güven duyabilme,',
    '- Planlı çalışma alışkanlığı edinebilme, serbest zamanlarını etkin ve verimli değerlendirebilme,',
    '- Girişimci olabilme ve bunu başarı ile sürdürebilme, yeni durum ve ortamlara uyabilme,',
    '- Savurganlığı önleme ve tutumlu olabilme,',
    '- Bireysel farklılıklara saygılı olabilme; farklı görüş, düşünce, inanç, anlayış ve kültürel değerleri hoşgörü ile karşılayabilme,',
    '- Aldığı görevi istekle yapabilme, sorumluluk alabilme,',
    '- Bireysel olarak veya başkalarıyla iş birliği içinde çevresindeki toplumsal sorunlarla ilgilenebilme ve bunların çözümüne katkı sağlayacak nitelikte projeler geliştirebilme ve uygulayabilme,',
    '- Grupça yapılan görevleri tamamlamak için istekle çalışabilme ve gruba karşı sorumluluk duyabilme gibi tutum, davranış ve becerilerin kazandırılmasına çalışılır.',
    '## İLKELER',
    'Madde 6 — Öğrenci kulübü ve toplum hizmeti çalışmalarında katılımcılık, planlılık, süreklilik, üretkenlik, gönüllülük ve iş birliği temel ilkedir.',
    'Bu ilkeler doğrultusunda;',
    '- İlköğretim ve orta öğretimde öğrenci kulübü ve toplum hizmeti çalışmalarının, öğrencilerin gelişim seviyesine göre belirlenmesine,',
    '- Çevresine duyarlı ve liderlik özelliklerine sahip bireyler olarak yetişmelerine, ilgi ve istidatlarını geliştirmelerine,',
    '- Demokratik yurttaşlık bilincini geliştirebilecek eğitim uygulamalarının, hayatın tüm alanlarına yayılarak yapılacak çalışmaların okul içi ve okul dışı etkinlikleri içermesine,',
    '- Öğrencilerin toplumsal hayata, sorunların çözümüne, yerel düzeyde katılımına ve yöneltici projeler hazırlamaya özendirilmesine,',
    '- Her bireyin topluma katkı sağlayabileceği göz önüne alınarak tüm etkinliklerde geniş katılımın sağlanmasına,',
    '- Öğrencilerin yönlendirilmelerine ve kariyer gelişimlerinin desteklenmesine,',
    '- Sosyal etkinlik çalışmalarının planlanması ve yürütülmesinde öğrencilerin ilgi, istek, yetenek ve ihtiyaçları ile çevrenin imkân ve şartlarının göz önünde tutulmasına,',
    '- Etkinliklerde verimi sağlamak için okul ve halk eğitim merkezlerinde oluşturulan öğrenci kulüpleri arasında ortak çalışmalar yapılmasına ve bunların imkânlarından yararlanılmasına,',
    '- Çalışmaların daha çok ders dışı zamanları kapsayacak ve değerlendirecek şekilde planlanıp uygulanabilmesine,',
    '- Ders programlarının göz önünde bulundurularak desteklenmesine,',
    '- Yurt içinde veya yurt dışında bulunan okullardaki öğrenciler ile ortak çalışmalar yapmalarına,',
    '- Engelli öğrencilerin öğrenci kulübü ve toplum hizmeti çalışmalarına ilgi ve istekleri doğrultusunda etkin olarak katılabilmeleri için gerekli ortam ve şartların sağlanmasına,',
    '- Sosyal etkinlik çalışmalarının danışman öğretmenlerin gözetiminde kulüp üyesi öğrencilerle planlanıp yürütülmesine,',
    '- Çalışmalarda resmî, özel sivil toplum kurum ve kuruluşlarıyla öğrenci ve veli iş birliğinin sağlanmasına,',
    '- Sosyal etkinliklerle öğrencilerin estetik, etik ve duygusal yönden gelişmelerinin sağlanmasına özen gösterilir.',
    '~## ESASLAR',
    'Madde 7 — Sosyal etkinlik çalışmaları aşağıda belirtilen esaslar çerçevesinde yapılır;',
    '- Danışman öğretmenler, ilgi, istek ve yetenekleri doğrultusunda ders yılı başında yapılan öğretmenler kurulunda belirlenir. Gerektiğinde bir öğrenci kulübüne veya toplum hizmeti çalışmasına birden fazla öğretmen görevlendirilebileceği gibi bir öğretmene birden fazla öğrenci kulübü veya toplum hizmeti çalışmasında da görev verilebilir. Ders yılı içinde kurulması istenen öğrenci kulüplerine de danışman öğretmenler ilgi, istek ve yetenekleri doğrultusunda okul müdürünce görevlendirilir.',
    '- Sosyal etkinlikler, okul yönetimi ve velilerin iş birliği ile okul içi ve okul dışı imkânlardan yararlanılarak öğrenci kulüpleri ve toplum hizmeti kapsamında yürütülür.',
    '- Proje önerileri, çevrede bulunan sivil toplum kuruluşları ile kişi veya diğer kurum ve kuruluşlara götürülerek katkıları istenebilir.',
    '- Danışman öğretmen okul dışından sağlanacak desteklerle ilgili olarak sosyal etkinlikler kurulunu bilgilendirir ve okul müdürünün olurunu alır.',
    '- Sınıf öğretmenleri ile sınıf/şube rehber öğretmenlerinin yanında gönüllü veliler de sosyal etkinlikler çalışmalarına katılarak öğrencilere yardım ve rehberlikte bulunurlar.',
    '- Sosyal etkinlikler kapsamında yapılan çalışmalarla ilgili giderler, okul–aile birliklerince veya projeye destek veren kurum/kuruluşlarca sağlanır.',
    '- Öğrencilerin sosyal etkinlikler kapsamında yapacakları çalışmaları sonuçlandırıp sonuçlandırmadığı, karnelerde düzenlenecek Sosyal Etkinlik bölümüne TAMAMLANDI, TAMAMLANMADI şeklinde yazılarak gösterilir.',
    '- Sosyal etkinlikler; öğrenci, sınıf öğretmeni, sınıf/şube rehber öğretmeni tarafından Sosyal Etkinlikler Öğrenci Değerlendirme Formu (EK–7) ve Sosyal Etkinlikler Danışman Öğretmen Değerlendirme Formu (EK–8)’na göre değerlendirilir. Bu değerlendirmenin sonucu öğrenci dosyasındaki ilgili bölüme işlenir.',
    '- Çalışmalar için Sosyal Etkinlikler Yıllık Çalışma Planı (EK–3) veya Sosyal Etkinlikler Proje Öneri Formundan (EK–4) hangisinin düzenleneceğine bu çalışmalarda görev alan öğrencilerle danışman öğretmenler birlikte karar verir. Çalışmaların projelendirilmesi hâlinde Sosyal Etkinlikler Proje Öneri Formunun yanı sıra, Sosyal Etkinlikler Proje Uygulama Takvimi (EK–6) hazırlanır ve çalışmaların sonunda Sosyal Etkinlikler Proje Sonuç Raporu (EK–5) düzenlenir. Tüm çalışmalar, sosyal etkinlikler kurulu ve okul müdürlüğünce onaylandıktan sonra uygulamaya konulur.',
    '## SOSYAL ETKİNLİKLER KURULU',
    'Madde 8 — Sosyal etkinlikler kurulu, müdürün görevlendireceği bir müdür yardımcısının başkanlığında danışman öğretmenlerin aralarından seçecekleri bir danışman öğretmen, kulüp temsilcilerinin aralarından seçecekleri üç öğrenci ile okul–aile birliğini temsilen iki veliden oluşur. Kurul, kulüp ve toplum hizmeti kapsamındaki etkinliklerin verimli bir şekilde yürütülmesi için danışman öğretmenler, öğrenciler, gönüllü veliler ve diğer öğretmenlerle iş birliği içinde çalışmaları koordine eder. Okul dışı etkinliklerde ilgili birimlerle iş birliği yaparak bu çalışmaların yürütülmesi için gerekli tedbirleri alır.',
    '## GÖNÜLLÜ VELİLERİN BELİRLENMESİ',
    'Madde 9 — Öğretim yılı başındaki okul–aile birliği toplantısında, gönüllü velilerin görev ve sorumluluklarının tanıtımından sonra, öğrencilerin sosyal etkinlik çalışmalarına yardımcı olacak gönüllü velilerin seçimi yapılır. Aynı toplantıda Gönüllü Veli Başvuru Formları (EK–10) dağıtılır ve bu formların doldurularak daha sonra kurulacak olan sosyal etkinlikler kuruluna teslim edilmesi istenir.',
    'Naklen gelen öğrencilerin velilerinin de Kurulca uygun görüldüğü takdirde sosyal etkinlik çalışmalarına katılması sağlanır.',
    'Veli olmadığı hâlde bu çalışmalara gönüllü olarak katılmak isteyenlerin de Gönüllü Veli Formunu doldurarak okula başvurusu istenir. Uygun görülmesi hâlinde gönüllü veli olarak çalışmaları sağlanır.',
    '~# ÜÇÜNCÜ BÖLÜM',
    '# TOPLUM HİZMETİ VE ÇALIŞMA ESASLARI',
    '## TOPLUM HİZMETİ',
    'Madde 12 — Öğrencilerin; ailesine, çevreye ve topluma duyarlı, gönüllü çalışma bilincine sahip, sorun çözen ve çözüm üreten, resmî, özel, sivil toplum kurum ve kuruluşları ile iş birliği içinde çalışma becerilerini geliştirmiş birer fert olarak yetişmeleri için toplum hizmeti çalışmalarına yer verilir.',
    'Toplum hizmeti çalışmaları, öğrencilerin yaş ve bilgi seviyelerine uygun öğrenci kulübü çalışmaları kapsamında, ayrı olarak veya bireysel olarak ya da grupla hazırlanacak çalışma planlarına ve projelere göre yaptırılır.',
    'Toplum hizmeti;',
    '- Velilerin okulla iş birliğini artırmaya yönelik çalışmalar yapmak,',
    '- Okulu ve çevresinin güzelleştirilmesi, bakım ve onarımının yaptırılması yönünde çalışmalar yapmak,',
    '- Kendi okulunun veya imkânları yetersiz diğer okulların kitap, araç–gereç ve ihtiyaçlarını gidermek için kampanyalar düzenlemek,',
    '- Alt ve diğer sınıflardaki öğrencilerin ders, ödev ve proje çalışmalarına yardımcı olmak,',
    '- Toplumda Türkçeyi doğru, güzel, etkili kullanma bilincini geliştirme ve kitap okuma alışkanlığını kazandırmaya yönelik çalışmalar yapmak,',
    '- Çevreyi korumak, güzelleştirmek, parklar oluşturmak, tarihî ve kültürel değerlerimizi korumak ve yaşatmak için çalışmalarda bulunmak,',
    '- Toplum kurallarına uyulması için öğrencileri ve halkı bilinçlendirme çalışmaları yapmak,',
    '- Trafik kurallarına uyulması için öğrencileri ve halkı bilinçlendirme çalışmaları yapmak,',
    '- Okul bahçesini, çevreyi, boş arazi ve alanları ağaçlandırmak, erozyonla mücadele etmek, yok olmaya yüz tutmuş bitki türlerini korumak ve yetiştirmek için çalışmalar yapmak,',
    '- İhtiyaç sahibi insanlara yardımcı olmak,',
    '- Çevrelerindeki yaşlı ve bakıma muhtaç insanlara günlük işlerinde yardımcı olmak,',
    '- Huzur evlerinde ve çocuk yuvalarındaki insanların hayatlarını kolaylaştırıcı, onların toplumla kaynaşmalarını sağlayıcı çalışmalar yapmak,',
    '- Kimsesiz, engelli ve sokakta yaşayan çocuklara yardımcı olmak,',
    '- Sosyal hizmet amaçlı sivil toplum kuruluşlarının çalışmalarına destek sağlamak gibi etkinlikleri kapsar.',
    '## TOPLUM HİZMETİ ÇALIŞMA ESASLARI',
    'Madde 13 — Toplum hizmeti çalışmalarında aşağıda belirtilen hususlar esas alınır.',
    '- Öğrenciler, bireysel olarak veya grup hâlinde yapacakları toplum hizmeti çalışmalarına Sosyal Etkinlikler Yıllık Çalışma Planı veya Sosyal Etkinlikler Proje Öneri Formunu hazırlayıp danışman öğretmenlerine onaylattıktan sonra başlarlar. Projelerini tamamladıklarında Sosyal Etkinlikler Proje Sonuç Raporunu danışman öğretmene verirler.',
    '- Öğrenci kulübü çalışmaları kapsamında yapılacak toplum hizmeti çalışmaları da kulüp çalışmaları kapsamında hazırlanacak Sosyal Etkinlikler Yıllık Çalışma Planı veya Sosyal Etkinlikler Proje Öneri Formunda belirtilir, gerekli onaylar alındıktan sonra uygulamaya konur.',
    '- Öğrenciler, ilköğretimin 1, 2 ve 3 üncü sınıflarında yılda 5 saat; 4, 5, 6, 7 ve 8 inci sınıflarında 10 saatten az olmamak üzere ders yılı başında yapılan öğretmenler kurulunca belirlenen toplum hizmeti çalışmalarına katılırlar.',
    '- Öğrencinin seçtiği toplum hizmeti çalışmaları sonucunda velisinin izni alınır (EK–11).',
    '- Öğrenci kulübü kapsamında yapılacak toplum hizmeti çalışmalarında halk eğitim merkezleriyle diğer kurum ve kuruluşlar arasında iş birliği yapılarak bunların imkânlarından yararlanılır.',
    '~# DÖRDÜNCÜ BÖLÜM',
    '# SOSYAL ETKİNLİKLER İLE İLGİLİ GÖREVLER',
    '## OKUL MÜDÜRÜNÜN GÖREVLERİ',
    'Madde 14 — Müdür, sosyal etkinliklerin mevzuata uygun ve verimli olarak yürütülmesinden sorumludur. Müdür, gerekli gördüğü durumlarda görevlendireceği müdür yardımcılarına veya öğretmenlere yazılı olarak yetki ve sorumluluk verebilir.',
    'Müdür;',
    '- Velilere gerekli duyuruları yapar ve onları çalışmalara katılmaya teşvik eder.',
    '- Okulun eğitim–öğretime açılışının 3 üncü haftasında öğrenci kulüp ve toplum hizmeti çalışmalarını başlatır.',
    '- Danışman öğretmen ve gönüllü velilere rehberlik yapar, gerektiğinde yazışmaları koordine eder.',
    '- Öğrenci kulübü çalışma planları ile proje önerilerini onaylar.',
    '## DANIŞMAN ÖĞRETMENİN GÖREVLERİ',
    'Madde 15 — Danışman öğretmen;',
    '- Kulübün öğrenci sayısını liste hâlinde sosyal etkinlikler kuruluna bildirir.',
    '- Çalışmalarda öğrencileri, yaratıcı ve özgün fikirler üretmeye teşvik eder.',
    '- Çalışmaların genel gözetim ve rehberliğini sağlar.',
    '- Çalışmaların seyrini takip ederek sonucu, sosyal etkinlikler kuruluna bildirir.',
    '- Kulüp çalışmaları ile ilgili yazışmaları koordine eder.',
    '- Sosyal Etkinlikler Yıllık Çalışma Planı, Sosyal Etkinlikler Proje Uygulama Takvimi, Sosyal Etkinlikler Öğrenci Değerlendirme Formu, Sosyal Etkinlikler Proje Öneri Formu ve Sosyal Etkinlikler Proje Sonuç Raporunun hazırlanmasına rehberlik eder.',
    '- Yapılacak tüm çalışmalarda öğrencilerin duygu ve düşüncelerini etkilemeksizin yazım kuralları ve benzeri konularda yardımcı olur.',
    '- Kulüpteki öğrenciler ile toplanır, onları yönlendirir ve yapılan çalışmaları değerlendirir.',
    '- Okul müdürüne karşı sorumludur.',
    '## SINIF ÖĞRETMENLERİ İLE SINIF/ŞUBE REHBER ÖĞRETMENLERİNİN GÖREVLERİ',
    'Madde 16 — Sınıf öğretmenleri ile sınıf/şube rehber öğretmenlerinin görevleri şunlardır;',
    '- Öğretmenler, kurulca belirlenen kulüplerin amaçları ve çalışmaları hakkında öğrencileri bilgilendirir.',
    '- Öğrencilerin ilgi ve isteklerine göre belirlenen kulüplere göre üye olmalarını sağlar.',
    '- Kulüplere öğrenci seçiminde danışman öğretmenle iş birliği yapar.',
    '- Sınıflarda oluşturulan öğrenci listelerinin bir örneğini danışman öğretmene bir örneğini de okul yönetimine verir.',
    '- Okulda ve çevrede yapabilecekleri toplum hizmetlerini öğrencilere tanıtır.',
    '- Öğrencileri ilgi, istek ve yetenekleri doğrultusunda toplum hizmeti çalışmalarına yönlendirir. Bu çalışmalarda öğrencilere rehberlik ve danışmanlık yapar.',
    '- Kulüp çalışmaları ve toplum hizmetleri ile ilgili projenin hazırlanmasında ve uygulanmasında öğrencilere rehberlik yapar.',
    '- Projenin uygulama aşamalarında öğrenci velisiyle iş birliği içinde bulunur.',
    '- Projenin uygulama aşamalarında çalışmaları izler, görülebilecek eksikliklerin giderilmesi için gerekli tedbirleri alır.',
    '- Çalışmaların sonucunda projeyi değerlendirerek öğrenci değerlendirme formu ile sonucunu gizlilikle okul yönetimine bildirir.',
    '## GÖNÜLLÜ VELİNİN GÖREVLERİ',
    'Madde 17 — Gönüllü veli;',
    '- Proje önerilerinin hazırlanmasında ve proje uygulanması sırasında sınıf öğretmenleri ile sınıf/şube rehber öğretmenlerine yardımcı olur.',
    '- Etkinliklerin, bireysel veya gruplar hâlinde yapılmasına katkı sağlar.',
    '- Okul dışı çalışmalarında öğrencilere yardımcı olur.',
    '- Gerektiğinde çalışmalara maddî destek sağlar.',
    'Ayrıca, Gönüllü Veliler Hangi İşleri Yapabilir’de belirtilen işleri de yapabilirler (EK–9).',
    '## ÖĞRENCİ KULÜBÜ TEMSİLCİSİNİN GÖREVLERİ',
    'Madde 18 — Temsilci;',
    '- Öğrencilerle birlikte yıllık çalışma planlarının hazırlanmasını sağlar ve onaylanması için danışman öğretmene verir.',
    '- Yapılacak faaliyetlerle ilgili görev paylaşımını ve görev dağılımını danışman öğretmene bildirir.',
    '- Yapılan çalışmalar hakkında danışman öğretmeni bilgilendirir.',
    '- Kulüp üyelerinin belirli zamanlarda toplanmasını sağlar.',
    '- Kulüp çalışmalarıyla ilgili yazışmaları yapar ve dosyalanmasını sağlar.',
    '- Kulüp üyelerince yapılacak proje çalışmalarında koordineyi sağlar.',
    '~## ÖĞRENCİLERİN GÖREVLERİ',
    'Madde 19 — Öğrenciler;',
    '- En az bir öğrenci kulübüne üye olur ve en az bir toplum hizmeti yapar.',
    '- Toplantı ve çalışmalara düzenli olarak katılırlar.',
    '- Toplum hizmeti çalışmalarını düzenli olarak kaydeder, çalışmalarında kendilerine rehberlik ve danışmanlık yapan öğretmene her hafta imzalatır.',
    '- Proje çalışmalarında yapacakları değişiklikleri, sınıf öğretmeni ile sınıf/şube rehber öğretmenine bildirir.',
    '- Kendisi ile ilgili doldurması gereken formları zamanında danışman öğretmene verir.',
    '- Okul dışında yaptıkları etkinliklerde okulunu en iyi biçimde temsil etmeye çalışır.',
    '## SOSYAL KULÜP BAŞKANININ GÖREVLERİ',
    'Kulübün çalışmalarından, yıllık çalışma programının uygulanmasından birinci derece sorumludur. Sosyal kulüp başkanının görevleri şunlardır:',
    '- Kulüple ilgili bütün dilekleri alır, üyeleri kol toplantısına çağırır.',
    '- Diğer eğitici kulüplerle iş birliği yapar.',
    '- Rehber öğretmenin gözetim, denetim ve yönlendirmelerini kol üyelerine iletir.',
    '- Genel kurulda kulüple ilgili eleştirileri cevaplandırır.',
    '- Kulüple ilgili harcamaları saymanla tespit ederek kulüpler yönetim kuruluna bildirir.',
    '- Kulüple ilgili yönetim kurulu toplantılarına başkanlık eder.',
    '## SOSYAL KULÜP BAŞKAN YARDIMCISININ GÖREVLERİ',
    'Sosyal kulüp başkan yardımcısının görevleri şunlardır:',
    '- Sosyal kulüp başkanının bulunmadığı hâllerde başkanın görevlerini yerine getirir.',
    '- Kulübün demirbaş eşyalarının kaydını tutar ve sorumlu olur.',
    '- Başkanın kulüple ilgili vereceği görevleri yerine getirir.',
    '## SEKRETERİN GÖREVLERİ',
    'Sekreterin görevleri şunlardır:',
    '- Kararları karar defterine yazarak üyelere imzalatır.',
    '- Kulüplerle ilgili yazışmaları yapar, takip eder.',
    '- Kulüple ilgili belgeleri dosyalar, düzenler.',
    '## SAYMANIN GÖREVLERİ',
    'Saymanın görevleri şunlardır:',
    '- Kulübün para işlerini yürütür.',
    '- Kulübün giderleri ile ilgili belgelerin suretlerini çıkarıp asıllarını Sosyal Kulüp Yönetim Kuruluna verir.',
    '- Sosyal kulübün yıllık gelir-giderleriyle ilgili yıllık tahmini bütçeyi başkanla birlikte hazırlar.'
  ];
  var ALAN_VARSAYILAN = [
    'Sosyal kulüp, gerek kendi üyelerinin gerek okulun bütün öğrencilerinin görüş, seziş, buluş ufuklarını geliştirici çalışmalara yer verir.',
    'Çeşitli konularda yarışmalara yer vererek teşvik edici örneklemeler yapar.',
    'Bulunulan yöredeki çocuk sorunları ile ilgili bilgiler toplayıp bunların panolarda sergilenmesini sağlar.',
    'Sosyal kulübün amacına uygun resim, sergi, film, slaytlar hazırlayıp gösterir.',
    'Sosyal kulüp saatlerinde eğitici konuşmalar hazırlar.',
    'Çocuklara haklarını öğretici yazılar ve resimler hazırlar ve bunu kulüp panosunda sergiler, sınıflarda açıklayıcı konuşmalar yapar.'];
  var ISBIRLIGI_VARSAYILAN = ['Bilişim ve İnternet Kulübü', 'Sivil Savunma Kulübü', 'Gezi Kulübü', 'Yeşilay Kulübü', 'Spor Kulübü', 'Bilim-Fen ve Teknoloji Kulübü', 'Kütüphanecilik Kulübü', 'Tiyatro Kulübü', 'Kızılay Kulübü'];
  /* plansız Bilim-Fen kulübü: taslaktaki çalışma takvimi (geçmiş zaman, taslağın kendi yazısı) */
  var BILIM_ORNEK = {
    'EYLÜL': ['Sınıfların eğitsel kulüp öğrenci seçimi yapıldı.', '{AD} Kulübü tanışma toplantısı yapıldı.', '{AD} Kulübü yönetim ve denetim kuralları oluşturuldu.'],
    'EKİM': ['{AD} Kulübü üyelerinin görevleri anlatıldı.', '{AD} Kulübü çalışma programı hazırlandı.', 'Kulübün çalışma alanları ve görevleri hakkında bilgi verildi.'],
    'KASIM': ['Bilim ve teknoloji kavramı ve tarihçesi anlatıldı.', 'Fen Bilimleri laboratuvarının ve teknoloji sınıfının düzeni ve temizliği sağlandı.', 'Atatürk’ün bilim ve teknoloji hakkındaki düşünceleri açıklanarak bilgi verildi.', '“CERN Deneyleri” konulu çalışma hazırlandı ve panoda sergilendi.'],
    'ARALIK': ['“Teknolojiyi Öğrencilerimiz Ne Kadar Kullanıyor?” isimli anket çalışması için anket soruları hazırlandı.', '“Enerji Tasarrufu Haftası” konulu program için hazırlık yapıldı.', '“Nanoteknoloji” konulu çalışma hazırlandı ve panoda sergilendi.'],
    'OCAK': ['“İnternette Bilim ve Teknoloji Yayını Yapan Siteler” listesi hazırlandı ve panoda yayınlandı.', '“Enerji Tasarrufu Haftası” konulu program sunumu yapıldı.', '1. dönem yapılan çalışmalar değerlendirildi.'],
    'ŞUBAT': ['“Teknolojiyi Öğrencilerimiz Ne Kadar Kullanıyor?” anketi okuldaki öğrencilere uygulandı.', '“Suyun Öyküsü” konulu çalışma hazırlandı ve panoda yayınlandı.'],
    'MART': ['“Bilim ve Teknoloji Haftası” konulu poster çalışması hazırlandı ve panoda sergilendi.', 'Anket sonuçları değerlendirildi ve panoda paylaşıldı.'],
    'NİSAN': ['“Bilişim Haftası” için ön hazırlıklar yapıldı ve görevli öğrenciler belirlendi.', '“Bilime Yön Verenler” konulu çalışma hazırlandı.'],
    'MAYIS': ['“Yenilenebilir Enerji Kaynakları” konulu çalışma hazırlandı ve panoda sergilendi.', '“Bilişim Haftası” ile ilgili pano ve poster çalışması yapıldı.', 'Bilim ile ilgili film gösterimi yapıldı.'],
    'HAZİRAN': ['{AD} Kulübü yıllık çalışmalarının genel bir değerlendirmesi yapılarak hedeflere ulaşılma durumlarına bakıldı.', 'Kulüp pano ve görsel dosyası gözden geçirildi.', 'Toplum hizmeti çalışmaları değerlendirildi.']
  };

  /* ---------- blok yardımcıları ---------- */
  function P(m, o) { return T().P(m, o); }
  function H(ic, o) { return T().H(ic, o); }
  function butun(B) { return T().butun(B); }
  var G = function () { return T().SAYFA.icGen; };
  var BOY = 12, KUC = 11;
  function baslik(s, o) { return P(s, Object.assign({ hiza: 'orta', b: true, birlikte: true }, o || {})); }
  function maddeP(no, m, o) { return P(m, Object.assign({ asili: { no: no, gen: 21.3 }, sonra: 2 }, o || {})); }
  function kalinBas(m, o) {
    var b = P(m, o), k = /^(Madde\s+\d+\s*—)\s*/.exec(m);
    if (k) b.parca = [{ m: k[1] + ' ', b: true }, { m: m.slice(k[0].length), b: false }];
    return b;
  }
  function tablo(gen, satirlar, o) { return Object.assign({ t: 'tablo', gen: gen, kenar: true, sonra: 6, satirlar: satirlar }, o || {}); }
  function hp(m, o) { return P(m, Object.assign({ hiza: 'sol', boy: KUC }, o || {})); }
  function satirH(hucreler, baslikMi) { return { baslik: !!baslikMi, h: hucreler.map(function (c) { return Array.isArray(c) || (c && c.ic) ? (c.ic ? c : H(c)) : H(hp(String(c == null ? '' : c), baslikMi ? { b: true, hiza: 'orta' } : {}), baslikMi ? { dolgu: 'D9D9D9' } : {}); }) }; }
  /* imzalar: kenarsız tablo, her kişi bir sütunda (ad üstünde imza boşluğu) */
  function imzaSatiri(kisiler, o) {
    var n = kisiler.length, w = G() / n;
    return tablo(new Array(n).fill(w), [{ h: kisiler.map(function (k) { return H(k ? [P('', { boy: (o && o.boy) || BOY, once: (o && o.bosluk) || 18 }), P(k[0] || NOKTA, { hiza: 'orta', boy: (o && o.boy) || BOY }), P(k[1], { hiza: 'orta', b: true, boy: (o && o.boy) || BOY })] : [P('')]); }) }], { kenar: false, sonra: 0 });
  }
  function danisman(D) { return imzaSatiri([null, [D.ogretmen, 'Kulüp Danışman Öğretmeni']]); }
  function onay(D) { return [P(tarih(D.tarih), { hiza: 'orta', once: 58 }), P('UYGUNDUR', { hiza: 'orta', b: true }), P(D.mudur, { hiza: 'orta' }), P('Okul Müdürü', { hiza: 'orta', b: true })]; }
  function harfli(liste, o) { return liste.map(function (m, i) { return maddeP(HARF[i % HARF.length] + ')', m, o); }); }
  function numarali(liste, o) { return liste.map(function (m, i) { return maddeP((i + 1) + '.', m, o); }); }

  /* olc: toplantiPdf.olcer() (isteğe bağlı) — tek sayfa olacak bölümlerin yazı boyu gerçek yükseklikle seçilir; yoksa ilk boy */
  function bloklar(D, kulup, uye, olc) {
    function sigdir(yap, boylar) {
      var L = null, olcer = olc && F.toplantiPdf && F.toplantiPdf.yukseklik;
      for (var q = 0; q < boylar.length; q++) { L = yap(boylar[q]); if (!olcer || olcer(L, olc) <= T().SAYFA.icYuk - 6) return L; }
      return L;
    }
    D = D || {}; kulup = kulup || {}; uye = uye || {};
    var eksik = [], uyari = [], B = [];
    [['okul', 'Okul adı'], ['mudur', 'Okul müdürü'], ['ogretmen', 'Danışman öğretmen'], ['tarih', 'Toplantı tarihi'], ['saat', 'Toplantı saati'], ['yer', 'Toplantı yeri']].forEach(function (k) { if (!bos(D[k[0]])) eksik.push(k[1]); });
    var ad = kulupAd(kulup.ad || ''), AD = UP(ad), kAd = ad + ' Kulübü', yil = bos(D.yil), okulU = UP(D.okul);
    if (!ad) eksik.push('Kulüp');
    var uyeler = (uye.uyeler || []).filter(function (u) { return u && bos(u.ad); }), gor = uye.gorevler || {};
    var sayi = bos(D.ogrenciSayisi) || (uyeler.length ? String(uyeler.length) : '');
    function kisi(rol) { return (gor[rol] || []).map(function (o) { return bos(o.ad); }).filter(Boolean).join(', '); }
    function yerDa(y) { y = bos(y); if (!y) return ''; if (/(da|de|ta|te)$/i.test(y)) return y; return F.evrak && F.evrak.bulunma ? F.evrak.bulunma(y) : y; }
    var planHam = kulup.plan || {}, plan = F.kulup && F.kulup.planHazirla ? F.kulup.planHazirla(planHam, ad) : planHam;
    var planVar = AYLAR.some(function (a) { return (plan[a] || []).length; });
    if (!planVar && /bilim/i.test(ad)) { plan = {}; Object.keys(BILIM_ORNEK).forEach(function (k) { plan[k] = BILIM_ORNEK[k].map(function (s) { return s.replace(/\{AD\}/g, ad); }); }); planVar = true; }
    else if (!planVar) uyari.push(kAd + ' için çalışma planı sistemde yok: çalışma takvimi ve EK–3 boş satırlarla çıktı. Yönetici Evrak > Kulüp > Kulüpler bölümünden planı yükleyebilir.');
    var gecmis = function (l) { return F.kulup && F.kulup.yapildi ? F.kulup.yapildi(l) : l; };

    /* 1) dilekçe */
    B.push(baslik(okulU + ' MÜDÜRLÜĞÜNE', { sonra: 24, birlikte: false }));
    B.push(P('Okul genelinde mevcut sosyal kulüplerden ' + kAd + 'nün, ' + tarih(D.dilekceTarihi && D.dilekceTarihi !== D.tarih ? D.tarih : D.tarih) + ' tarihinde ' + yerDa(D.yer) + ', saat ' + saatYaz(D.saat) + ' aşağıda belirttiğimiz gündem maddelerini görüşmek üzere toplantı yapmak istiyorum.', { ilk: 35.4, sonra: 6 }));
    B.push(P('Gereğinin yapılmasını arz ederim.', { ilk: 35.4, sonra: 6 }));
    B.push(imzaSatiri([null, [D.ogretmen, 'Kulüp Danışman Öğretmeni']]));
    B.push(baslik('GÜNDEM MADDELERİ', { once: 18, sonra: 6 }));
    B = B.concat(numarali(['Öğrencilerle tanışma.', 'Kulüp yönetim ve denetleme kurulunun seçimi.', 'Kulüp tüzüğünün oluşturulması.', 'Diğer kulüplerle iş birliğinin yapılması.', 'Kulübün amaçları ve görevleri.', 'Öğrencilerin kulüp çalışmalarında görevlendirilmesi.', 'Yıllık çalışma planının ve iç tüzüğün kabul edilmesi.', 'Dilek ve temenniler, kapanış.'], { satirBirlikte: true, sonra: 0 }));
    B = B.concat(butun(onay(Object.assign({}, D, { tarih: D.dilekceTarihi || D.tarih }))));

    /* 2) sene başı toplantı tutanağı */
    B.push(baslik(yil + ' EĞİTİM-ÖĞRETİM YILI ' + okulU, { yeniSayfa: true }));
    B.push(baslik(AD + ' KULÜBÜ SENE BAŞI TOPLANTI TUTANAĞI', { sonra: 12 }));
    B.push(tablo([130, G() - 130], [['Toplantı Tarihi', tarih(D.tarih)], ['Toplantı Saati', bos(D.saat)], ['Toplantı Yeri', bos(D.yer)], ['Katılanlar', 'Kulüp danışman öğretmeni ve kulüp üyesi öğrenciler' + (sayi ? ' (' + sayi + ' öğrenci)' : '')]].map(function (r) { return { h: [H(hp(r[0], { b: true })), H(hp(r[1]))] }; }), { kenar: false, butun: true, sonra: 12 }));
    B = B.concat(numarali([
      'Kulüp danışman öğretmeni ve öğrenciler kendilerini tanıttılar.', 'Gündem maddeleri okundu.',
      'Kulüpte görev alacak öğrenciler seçildi ve bunlar karar tutanağında ayrıca belirtildi.',
      'Kulüp içinde görevli öğrencilerin iş birliği içinde çalışmasının öneminden bahsedildikten sonra aynı iş birliğinin diğer kulüp üyeleri ile de yapılması gerektiğinin üzerinde duruldu.',
      'Yıllık çalışma planı yapıldı ve iç yönetmelik kabul edildi.',
      'Kulübün öneminin ve anlamının okuldaki tüm öğrencilere anlatılması gerektiği vurgulandı. Bunu yapabilmek için kulüple ilgili şiir, yazı ve resimlerin uygun olanlarının bu öğretim yılında sınıf ve okul panolarına asılması kararlaştırıldı.',
      'Panolara asılan şiir, yazı, resim vb. evrakların bir dosyada saklanabilmesi için pano düzenleme komisyonu kurulmasına karar verildi.',
      'Ayrıca, asılacak materyalin uygunluğunun denetlenmesi amacıyla bir yazı inceleme komisyonunun da kurulması gerektiği kararlaştırıldı.',
      kAd + 'nde tüm görev ve sorumlulukların öğrencilere ait olduğu, görevlilerin görevlerini zamanında ve tam yapması gerektiği, öğretmenlerin öğrencilere danışmanlık görevinde olduğu belirtildikten sonra başarılı bir eğitim-öğretim yılı geçirilmesi dileği ile toplantıya son verildi.'], { satirBirlikte: true, sonra: 3 }));
    B = B.concat(butun([danisman(D)].concat(onay(D))));

    /* 3) karar tutanağı + görev tablosu */
    B.push(baslik(yil + ' EĞİTİM-ÖĞRETİM YILI ' + okulU, { yeniSayfa: true }));
    B.push(baslik(AD + ' KULÜBÜ SENE BAŞI TOPLANTI KARAR TUTANAĞI', { sonra: 12 }));
    B.push(P('Karar Tarihi: ' + tarih(D.tarih), { hiza: 'sag', b: true, sonra: 8 }));
    B = B.concat(numarali(['Yapılan yıllık çalışma planının uygulanmasına,', 'Görevli öğrencilerin kulübün anlam ve önemini kendi sınıflarındaki diğer öğrencilere anlatmasına,', 'Kurulan yazı inceleme komisyonundan geçen resim, yazı, şiir ve diğer materyallerin, pano hazırlama komisyonu tarafından okulun uygun görülen panolarında sergilenmesine,', 'Kulüpte görevli öğrenciler tarafından ' + kAd + 'nün anlam ve öneminin kendi sınıflarında tüm öğrencilere anlatılmasına,', 'Kulüp görevlendirmelerinin aşağıdaki gibi'], { satirBirlikte: true, sonra: 3 }));
    B[B.length - 1].birlikte = true;
    B.push(gorevTablo());
    B.push(P('olmasına karar verilmiştir.', { b: true, sonra: 6 }));
    B = B.concat(butun([danisman(D)].concat(onay(D))));
    if (!Object.keys(gor).some(function (k) { return (gor[k] || []).length; })) uyari.push('Görev tablosu boş: Üyeler adımında öğrencilere görev (Başkan, Sekreter…) seç.');

    /* 4) çalışma takvimi */
    /* takvim + imzalar her kulüpte TEK SAYFA: plan uzunsa yazı ve aralıklar küçülür */
    B = B.concat(sigdir(function (kb) {
      /* eksi boy: çok uzun planda ayın etkinlikleri tek paragrafta yan yana akar */
      var yanyana = kb < 0; kb = Math.abs(kb);
      var dar = kb < 10, ib = Math.min(BOY, kb + 1), o = { hiza: 'orta', boy: ib };
      var CT = [{ baslik: true, h: ['AYLAR', 'GERÇEKLEŞTİRİLEN FAALİYETLER'].map(function (x) { return H(hp(x, { b: true, hiza: 'orta', boy: kb }), { dolgu: 'D9D9D9' }); }) }];
      AYLAR.forEach(function (a) {
        var ls = (plan[a] || []).map(gecmis);
        if (yanyana && ls.length) ls = [ls.map(function (l, i) { return (i ? (i + 1) + '. ' : '') + l.replace(/^\s*\d+\s*[.)-]\s*/, ''); }).join(' ')];
        CT.push({ h: [H(hp(a, { b: true, hiza: 'orta', boy: kb })), H(ls.length ? ls.map(function (l, i) { return hp((i + 1) + '. ' + l.replace(/^\s*\d+\s*[.)-]\s*/, ''), { sonra: dar ? 0 : 1, boy: kb }); }) : [hp('', { boy: kb })])] });
      });
      return [baslik(AD + ' KULÜBÜNÜN ' + yil + ' ÖĞRETİM YILI ÇALIŞMA TAKVİMİ', { yeniSayfa: true, sonra: dar ? 6 : 10 }), tablo([90, G() - 90], CT)]
        .concat(butun([imzaSatiri([null, [D.ogretmen, 'Kulüp Danışman Öğretmeni']], { bosluk: dar ? 12 : 18, boy: ib }),
          P('UYGUNDUR', Object.assign({ b: true, once: dar ? 26 : 42 }, o)), P(tarih(D.tarih), o), P(D.mudur, o), P('Okul Müdürü', Object.assign({ b: true }, o))]));
    }, [11, 10.5, 10, 9.5, 9, 8.5, 8, -9, -8.5, -8, -7.5, -7]));
    /* 5) Sosyal Kulüpler Yönetmeliği (sabit metin + kulübe özgü bölümler) */
    B.push(baslik('SOSYAL KULÜPLER YÖNETMELİĞİ', { yeniSayfa: true, sonra: 6 }));
    B.push(tablo([150, G() - 150], [['OKULUN ADI', ': ' + okulU], ['SOSYAL KULÜBÜN ADI', ': ' + AD + ' KULÜBÜ']].map(function (r) { return { h: [H(hp(r[0], { b: true, boy: BOY })), H(hp(r[1], { b: true, boy: BOY }))] }; }), { kenar: false, butun: true, sonra: 4 }));
    /* '~' önekli başlık yeni sayfada; başlıklar küçük (1. sayfaya amaç + ilkelerin tamamı, 2. sayfaya esaslar + kurul + gönüllü veliler sığar) */
    function yonBlok(satirlar, YB) {
      var harf = 0, L = [];
      satirlar.forEach(function (s) {
        var ys = /^~/.test(s); s = s.replace(/^~/, '');
        if (/^# /.test(s)) { harf = 0; L.push(baslik(s.slice(2), { once: ys ? 0 : 3, sonra: 1, boy: Math.min(KUC, YB + 0.5), yeniSayfa: ys })); return; }
        if (/^## /.test(s)) { harf = 0; L.push(P(s.slice(3), { hiza: 'sol', b: true, once: ys ? 0 : 2, sonra: 1, birlikte: true, boy: YB, yeniSayfa: ys })); return; }
        if (/^- /.test(s)) { L.push(maddeP(HARF[harf++] + ')', s.slice(2), { boy: YB, sonra: 0 })); return; }
        harf = 0; L.push(kalinBas(s, { ilk: 21.3, sonra: 2, boy: YB }));
      });
      return L;
    }
    /* sayfa düzeni (2026-12-27): DÖRDÜNCÜ BÖLÜM kendi sayfasında; ÖĞRENCİLERİN GÖREVLERİ … kuruluş + görev tablosu bir sayfada; ÇALIŞMA ALANI … iş birliği bir sayfada */
    var i4 = YON.indexOf('~# DÖRDÜNCÜ BÖLÜM'), iOg = YON.indexOf('~## ÖĞRENCİLERİN GÖREVLERİ');
    B = B.concat(yonBlok(YON.slice(0, i4), 10.5));
    B = B.concat(sigdir(function (kb) { return yonBlok(YON.slice(i4, iOg), kb); }, [10.5, 10, 9.5, 9]));
    function altBaslik(s, kb, ek) { return P(AD + ' KULÜBÜNÜN ' + s, Object.assign({ hiza: 'sol', b: true, once: 8, sonra: 3, birlikte: true, boy: kb }, ek || {})); }
    B = B.concat(sigdir(function (kb) {
      var tb = Math.min(KUC, kb + 0.5), L = yonBlok(YON.slice(iOg), Math.min(10.5, kb));
      L.push(altBaslik('KURULUŞU', tb));
      L = L.concat(harfli(['Sosyal kulüp, yönetmelik hükümlerine göre sınıf ve şubelerden seçilen ' + (sayi || NOKTA) + ' öğrenciden oluşmuştur.', 'Sosyal kulübün danışman öğretmeni ' + bos(D.ogretmen) + '’' + (bos(D.ogretmen) ? T().ekUydur(bos(D.ogretmen), 'dir') : 'dir') + '.', 'Genel kurulca kulüp yönetimi için yönetim kuruluna seçilen üyeler kendi aralarında iş bölümü yaparak aşağıdaki görevleri almıştır.'], { boy: tb, sonra: 1 }));
      L[L.length - 1].birlikte = true;
      L.push(gorevTablo(tb));
      return L;
    }, [10.5, 10, 9.5, 9, 8.5, 8, 7.5]));
    var alan = (kulup.alanlar || []).map(bos).filter(Boolean); if (!alan.length) alan = ALAN_VARSAYILAN;
    function nosuz(s) { return s.replace(/^\s*(\d+|[a-zçğıöşü])\s*[.)-]\s*/i, ''); }
    var kendi = ad.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]+/g, ''), gorulen = {};
    var ib = ((kulup.isbirligi || []).length ? kulup.isbirligi : ISBIRLIGI_VARSAYILAN).map(bos).filter(function (s) {
      var k = s.toLocaleLowerCase('tr').replace(/\s*kul[üu]b[üu]\s*$/, '').replace(/[^a-zçğıöşü0-9]+/g, '');
      if (!s || /\{\{/.test(s) || k === kendi || gorulen[k]) return false; gorulen[k] = 1; return true;
    });
    B = B.concat(sigdir(function (kb) {
      var h = { boy: kb, sonra: 1 }, g = { ilk: 21.3, sonra: 2, boy: kb, birlikte: true };
      return [altBaslik('ÇALIŞMA ALANI', kb, { once: 0, yeniSayfa: true }), P('Kulüp şu alanlarda faaliyetlerde bulunur:', g)].concat(harfli(alan.map(nosuz), h),
        [altBaslik('TUTACAĞI DEFTER VE DOSYALAR', kb), P('Sosyal kulüp şu defter ve dosyaları tutar:', g)], harfli(['Toplantı karar defteri.', 'Gelir-gider defteri.', 'Harcamalar dosyası.', 'Evrak dosyası ve zimmet defteri.', 'Demirbaş defteri.'], h),
        [altBaslik('SORUMLU OLDUĞU KİŞİ VE KURULLAR', kb), P('Sosyal kulüp yönetim kurulu;', g)], harfli(['Okul müdürüne,', 'Görevli müdür yardımcısına,', 'Sosyal kulüp danışman öğretmenine,', 'Rehber öğretmenler kuruluna,', 'Kulüp başkanlar kuruluna,', 'Kulüp genel kuruluna karşı sorumludur.'], h),
        [altBaslik('İŞ BİRLİĞİ YAPACAĞI DİĞER EĞİTİCİ KULÜPLER VE KURUMLAR', kb)], harfli(ib.map(nosuz), h));
    }, [11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5]));
    /* YÜRÜRLÜK + yönetim kurulu imzaları + onay kendi sayfasında */
    B.push(kalinBas('YÜRÜRLÜK: Bu tüzük okul müdürünün onayı ile yürürlüğe girer.', { once: 0, sonra: 12, boy: KUC, yeniSayfa: true, birlikte: true }));
    B[B.length - 1].parca = [{ m: 'YÜRÜRLÜK: ', b: true }, { m: 'Bu tüzük okul müdürünün onayı ile yürürlüğe girer.', b: false }];
    var yk = [P('Yönetim Kurulu', { hiza: 'orta', b: true, once: 6, birlikte: true }), imzaSatiri([[kisi('Başkan'), 'Başkan'], [kisi('Başkan Yardımcısı'), 'Başkan Yardımcısı']], { bosluk: 14 }), imzaSatiri([[kisi('Sekreter'), 'Sekreter'], [kisi('Sayman'), 'Sayman']], { bosluk: 14 })];
    ['Başkan', 'Başkan Yardımcısı', 'Sekreter', 'Sayman'].forEach(function (r) { if (!kisi(r)) uyari.push('Yönetim kurulu imzasında ' + r + ' boş: Üyeler adımında bu görevi bir öğrenciye ver.'); });
    B = B.concat(butun(yk.concat([danisman(D)]).concat(onay(D))));

    /* 6) görevli öğrenci listesi */
    B.push(baslik(okulU, { yeniSayfa: true }));
    B.push(baslik(AD + ' KULÜBÜ GÖREVLİ ÖĞRENCİ LİSTESİ', { sonra: 10 }));
    var GL = [satirH(['SIRA NO', 'SINIF', 'OKUL NO', 'AD SOYAD', 'GÖREVİ'], true)];
    var liste = uyeler.length ? uyeler : new Array(20).fill(null);
    liste.forEach(function (u, i) { GL.push({ h: [H(hp(String(i + 1), { hiza: 'orta' })), H(hp(u ? bos(u.sinif) : '', { hiza: 'orta' })), H(hp(u ? bos(u.no) : '', { hiza: 'orta' })), H(hp(u ? UP(u.ad) : '')), H(hp(u ? bos(u.gorev || 'Üye') : ''))] }); });
    B.push(tablo([50, 60, 70, G() - 50 - 60 - 70 - 140, 140], GL));
    if (!uyeler.length) uyari.push('Kulübe üye öğrenci eklenmedi: görevli öğrenci listesi boş satırlarla çıktı.');
    B = B.concat(butun([danisman(D)]));

    /* 7) ekler (her biri ayrı sayfada) */
    function ek(no, bas) { B.push(P('EK–' + no, { hiza: 'sol', b: true, yeniSayfa: true, birlikte: true })); B.push(baslik(bas, { sonra: 12 })); }
    function alanSatir(et, deger) { return P(et + ': ' + (deger || NOKTA + NOKTA), { hiza: 'sol', sonra: 4 }); }
    // EK-3 yıllık çalışma planı
    ek(3, 'SOSYAL ETKİNLİKLER YILLIK ÇALIŞMA PLANI');
    B.push(tablo([170, G() - 170], [['Okulun Adı', okulU], ['Öğretim Yılı', yil], ['Kulübün Adı', AD + ' KULÜBÜ'], ['Katılımcı Öğrenci Sayısı', sayi], ['Danışman Öğretmen', D.ogretmen]].map(function (r) { return { h: [H(hp(r[0], { b: true })), H(hp(r[1]))] }; }), { butun: true, sonra: 10 }));
    var BG = /(hafta|gün|bayram|yıl ?dönümü|anma)/i, E3 = [satirH(['AY', 'AMAÇ', 'YAPILACAK ETKİNLİKLER', 'BELİRLİ GÜN VE HAFTALAR'], true)];
    AYLAR.forEach(function (a) {
      var ls = (plan[a] || []).map(function (l) { return bos(l).replace(/^\s*\d+\s*[.)-]\s*/, ''); }), bg = ls.filter(function (l) { return BG.test(l); }).map(function (l) { var m = /[“"]([^”"]+)[”"]/.exec(l); return m ? m[1] : l; });
      E3.push({ h: [H(hp(a, { b: true, hiza: 'orta', boy: 10 })), H(hp(ls.length ? 'Kulüp çalışmalarını planlı yürütmek' : '', { boy: 10 })), H(ls.length ? ls.map(function (l, i) { return hp((i + 1) + '. ' + l, { boy: 10 }); }) : [hp('')]), H(bg.length ? bg.map(function (l) { return hp(l, { boy: 10 }); }) : [hp('', { boy: 10 })])] });
    });
    B.push(tablo([60, 100, G() - 60 - 100 - 120, 120], E3));
    var tem = kisi('Başkan');
    B = B.concat(butun([imzaSatiri([[tem, 'Öğrenci Kulübü Temsilcisi'], [D.ogretmen, 'Danışman Öğretmen'], [D.mudur, 'Okul Müdürü']])]));
    // EK-4 proje öneri formu
    ek(4, 'SOSYAL ETKİNLİKLER PROJE ÖNERİ FORMU');
    B.push(P('Proje önerileri aşağıdaki bilgileri içeren birkaç sayfadan ibaret olmalıdır.', { ilk: 21.3, sonra: 8 }));
    B.push(alanSatir('Öğrencinin Adı Soyadı')); B.push(alanSatir('Sınıfı ve Numarası')); B.push(alanSatir('Tarih')); B.push(alanSatir('Danışman Öğretmen', D.ogretmen));
    [['Sunuş', ['Öğrencinin bu projeyi yapma amacı ve genel olarak beklediği sonuçlar.']], ['Süreç', ['Hangi çalışmaların yapılacağı ve bu projeden kimin ya da kimlerin nasıl yararlanacağı aşamalarıyla gösterilecektir.']], ['Sonuçların analizi', ['Bu bölüm proje gerektiriyorsa doldurulmalıdır. Sonuçlar nasıl ele alınacak ve analiz edilecek.']], ['Kaynakça', ['Yararlanılan tüm kaynaklar eklenecek.', 'Not: Kaynak göstermeksizin başkalarından alınan bilgiler fikir hırsızlığı olarak kabul edilir.']], ['Tahmini Bütçe', ['Projenin gerçekleştirilmesi sırasında yapılacak işler için para gerekiyorsa bu bölümde hangi aşamada ne kadar para gerektirdiği belirtilecek.']], ['Zaman Çizelgesi', ['Projenin hangi zamanda, hangi işin kim tarafından ve nerede yapılacağını gösteren bir çizelge eklenecektir (EK–6).']], ['Ekler', ['Varsa ekler konulacak.']]].forEach(function (r) {
      B.push(P(r[0] + ':', { hiza: 'sol', b: true, once: 6, sonra: 2, birlikte: true })); r[1].forEach(function (s) { B.push(P(s, { ilk: 21.3, sonra: 2 })); });
    });
    B.push(P('Tüm proje önerileri danışman öğretmen rehberliğinde yapılacak ve ilgili yerlere sunulacaktır. Proje çalışmaları, proje önerilerinin kabul edilmesinden sonra başlayacaktır.', { ilk: 21.3, once: 8 }));
    // EK-5 proje sonuç raporu
    ek(5, 'SOSYAL ETKİNLİKLER PROJE SONUÇ RAPORU');
    B.push(P('Proje önerileri kabul ve uygulaması sonucunda öğrenciler tarafından, aşağıdaki formata uygun bir şekilde sonuç raporu hazırlanır.', { ilk: 21.3, sonra: 8 }));
    B.push(alanSatir('Öğrencinin Adı Soyadı')); B.push(alanSatir('Sınıfı ve Numarası')); B.push(alanSatir('Tarih')); B.push(alanSatir('Danışman Öğretmen', D.ogretmen));
    [['Kapak Sayfası', 'Öğrencinin bu projeyi yapma amacı veya problemi bir kapak sayfasında belirtilecektir.'], ['Teşekkür Sayfası', 'Varsa çalışmalar sırasında yardımları olan kişilere (danışman öğretmen, veli, ailenizdeki diğer kişiler) teşekkür edilecek sayfadır.'], ['İçindekiler Sayfası', ''], ['Giriş', 'Yapılan çalışmanın konusu, amacı, niçin yapmak istediğiniz. Bu raporun kimlerin işine yarayabileceği gibi konular yer alır. Okuyucunun ilgisini çekebilecek sizin yaptığınız veya bir yerlerden aldığınız resimler, fotoğraflar yer alabilir.'], ['Süreç', 'Planlanan çalışmaların plana uygun gidip gitmediği, nedenleri; proje önerisinde gösterildiği hâlde yapılamayan çalışmalar ve nedenleri; hangi çalışmaların yapıldığı belirtilecektir.'], ['Sonuçların Analizi', 'Yapılan çalışmaların sebep sonuç ilişkileri, proje çalışmasının etkileri, projenin yapılması sırasında ortaya çıkan düşünceler, planlanmayıp da uygulama sırasında gerektiği fark edilen çalışmalar ve planlansaydı proje sonuçlarına olabilecek etkileri, nerede hata yapıldı, hangi konularda başarılı olundu? Elde edilen bilgiler işe yarar mı, anlamlı mı, yeterince bilgiye ulaşıldı mı? Mantıksal hatalar var mı? Elde edilenler ikna edici mi? Bir sonuca veya cevaba varabilir miyim? gibi konular bu bölümde yer alır.'], ['Sonuç', 'Bu proje sırasında neler öğrenildi, hangi beceriler kazanıldı? Proje hedeflerine ulaştı mı? Bu çalışmaların sonucunda kimlerin yararlandığı veya hangi ürünlerin alındığı. Proje geliştirilmek istense başka hangi çalışmaların yapılabileceği gibi konular yer alır.'], ['Kaynakça', 'Yararlanılan tüm kaynaklar eklenecek. Not: Kaynak göstermeksizin başkalarından alınan bilgiler fikir hırsızlığıdır.'], ['Ekler', 'Resimler, fotoğraflar, alıntılar ve tüm çalışmaları içeren her türlü belgeler bu bölüme konacaktır.']].forEach(function (r) {
      var p = P(r[0] + ':' + (r[1] ? ' ' + r[1] : ''), { ilk: 0, sonra: 4 }); p.parca = [{ m: r[0] + ':', b: true }].concat(r[1] ? [{ m: ' ' + r[1], b: false }] : []); B.push(p);
    });
    B.push(P('Tüm proje sonuç raporları danışman öğretmen rehberliğinde yapılacak ve değerlendirilecektir.', { ilk: 21.3, once: 8 }));
    // EK-7 öğrenci değerlendirme formu
    ek(7, 'SOSYAL ETKİNLİKLER ÖĞRENCİ DEĞERLENDİRME FORMU');
    B = B.concat(numarali(['Başkalarına ne şekilde / nasıl yardımcı olmamı sağladı?', 'Kişisel olarak yararlandım mı?', 'Davranış ve düşüncelerimde bir değişikliğe neden oldu mu?', 'Yaratıcı düşüncemi destekler yapıda mıydı?', 'Yeni teknik ve becerileri öğrenmemi sağladı mı? Bu alanlardaki becerilerimi ve düzeyimi nasıl değerlendiriyorum?', 'Etkinliğe okullar arası veya uluslararası boyut kazandırabildim mi?', 'Çalışmalara katılmaktan hoşlandım mı?', 'Hangi yönlerde daha iyi olabilirdim?', 'Öğrenci kulübünde yeterli olabildim mi?', 'Toplum hizmetinde yeterli olabildim mi?', 'Bu sosyal etkinliklere katılmamın en önemli katkısı ne oldu?', 'Sosyal etkinliklere katılmamın başka ne tür yararları oldu?'], { sonra: 10 }));
    B.push(tablo([170, G() - 170], [['Öğrencinin Adı Soyadı', ''], ['Katıldığı Öğrenci Kulübü', AD + ' KULÜBÜ'], ['Tarih', ''], ['İmza', '']].map(function (r) { return { h: [H(hp(r[0], { b: true, once: 4, sonra: 4 })), H(hp(r[1], { once: 4, sonra: 4 }))] }; }), { butun: true, once: 8, sonra: 8 }));
    B.push(P('Not: Öğrenci bu formdaki soruları cevaplandırarak sınıf öğretmeni, sınıf/şube rehber öğretmeni veya danışman öğretmene verir.', { boy: KUC }));
    // EK-8 danışman öğretmen değerlendirme formu
    ek(8, 'SOSYAL ETKİNLİKLER DANIŞMAN ÖĞRETMEN DEĞERLENDİRME FORMU');
    var E8 = [['Öğrencinin Adı Soyadı', ''], ['Çalışmanın Adı', ''], ['Öğrencinin Katıldığı Toplam Etkinlik Saati', '']].map(function (r) { return { h: [H(hp(r[0], { b: true, once: 3, sonra: 3 })), H(hp(r[1]))] }; });
    E8.push({ h: [H(hp('DEĞERLENDİRME ÖLÇÜTLERİ', { b: true, hiza: 'orta' }), { dolgu: 'D9D9D9' }), H(hp('PUAN (1–20)', { b: true, hiza: 'orta' }), { dolgu: 'D9D9D9' })] });
    ['Zamanını etkin bir biçimde kullanması', 'Planlama becerisini etkin bir şekilde kullanması', 'Organizasyon becerisini etkin bir biçimde kullanması', 'Yaratıcılık yönünü etkin bir biçimde kullanması', 'Karar verme yetisini etkin bir şekilde kullanması'].forEach(function (s, i) { E8.push({ h: [H(hp((i + 1) + '– ' + s, { once: 3, sonra: 3 })), H(hp(''))] }); });
    E8.push({ h: [H(hp('TOPLAM', { b: true, hiza: 'sag', once: 3, sonra: 3 })), H(hp(''))] });
    E8.push({ h: [H([hp('6– Öğrenciye ait gözlemleriniz:', { b: true, once: 3 }), hp('', { sonra: 60 })], { span: 2 })] });
    E8.push({ h: [H([hp('SONUÇ', { b: true, once: 3 }), hp('', { sonra: 30 })], { span: 2 })] });
    B.push(tablo([G() - 120, 120], E8));
    B.push(imzaSatiri([['', 'Tarih'], ['', 'İmza']], { bosluk: 6 }));
    B.push(P('Not: Bu form, öğrencinin danışmanlığını yapan sınıf öğretmeni, sınıf/şube rehber öğretmeni veya danışman öğretmen tarafından doldurularak okul müdürüne teslim edilir.', { boy: KUC, once: 10 }));
    // EK-9 gönüllü veliler hangi işleri yapabilir
    ek(9, 'GÖNÜLLÜ VELİLER HANGİ İŞLERİ YAPABİLİR');
    B.push(P('Gönüllü veliler, Gönüllü Veliler Başvuru Formunu öğretim yılı başında doldurarak Sosyal Etkinlikler Kuruluna verirler. Bu çalışmalardan uygun görülenlerin uygulamaya konulması amacıyla aşağıdaki işleri yapabilirler.', { ilk: 21.3, sonra: 6 }));
    B = B.concat(numarali(['Ana sınıflarında belirtilen zamanlarda kısa bir öykü okumak.', 'Kütüphane, Fen ve Teknoloji laboratuvarının sürekli açık tutulabilmesi için belirli sürelerde sözü edilen yerlerde rehberlik yapmak.', 'Belirtilen süreler içerisinde bilgisayar, ebru, resim, seramik vb. konularda kurs vermek.', 'Gerektiğinde öğrenciler için toplum hizmeti yapılacak kurum/kuruluşlardan randevu almak.', 'Öğrenci taşımasına uygun bir araçla öğrencileri bir yerden başka bir yere götürmek.', 'Bir mektubu postaya vermek.', 'Okulun bir aracını tamir etmek.', 'Kırılan bir pencereyi takmak.', 'Bahçeye bir fidan dikmek.', 'Bahçede belli bir bölgenin bakımını üstlenmek.', 'Öğrencilerin gezilerine refakat etmek.', 'Gezilerin organizasyonunu yapmak.']));
    // EK-10 gönüllü veli başvuru formu
    ek(10, 'GÖNÜLLÜ VELİ BAŞVURU FORMU');
    var E10 = ['Adı Soyadı', 'Mesleği', 'Emekli ise emekli olduğu kurum', 'Yaşı', 'Sabit Telefonu', 'Cep Telefonu', 'Adresi', 'Hangi işi yapabileceği', 'Yapacağı işin kesin tarihi ve saati', 'Varsa yapılacak işe ilişkin belge ve sertifikası', 'Varsa okul tarafından temin edilmesini istediği araç gereçler', 'Okulun koordinasyonuna ihtiyaç duyulan kurum veya kuruluşlar', 'Kendisinin koordinasyon sağlayacağı kurum ve kuruluşlar'].map(function (s) { return { h: [H(hp(s, { b: true, once: 5, sonra: 5 })), H(hp(''))] }; });
    B.push(tablo([200, G() - 200], E10, { sonra: 12 }));
    B.push(imzaSatiri([['', 'Gönüllü Veli'], ['', 'Sosyal Etkinlikler Kurulu Başkanı']], { bosluk: 6 }));
    B.push(imzaSatiri([['Adı Soyadı / İmzası', ''], ['Adı Soyadı / İmzası', '']], { bosluk: 24 }));
    // EK-11 veli izin belgesi
    ek(11, 'VELİ İZİN BELGESİ');
    B.push(P(okulU + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: 18 }));
    B.push(P('Velisi bulunduğum ' + '……………' + ' sınıfı ' + '…………' + ' numaralı öğrencinin, ' + AD + ' KULÜBÜ kapsamında planlanan ' + '…………………………………………' + ' toplum hizmeti çalışmasına katılmasında herhangi bir sakınca görmediğimi bildiririm.', { ilk: 35.4, sonra: 18 }));
    B.push(imzaSatiri([null, ['……/……/' + (yil.split(/[-–]/)[0] || '20…'), 'Veli']], { bosluk: 6 }));
    B.push(tablo([90, G() - 90], [['Adı Soyadı', ''], ['İmza', ''], ['Adres', ''], ['Telefon', '']].map(function (r) { return { h: [H(hp(r[0], { b: true, once: 4, sonra: 4 })), H(hp(''))] }; }), { kenar: false, once: 18 }));

    return { bloklar: B, eksik: eksik, uyari: uyari };

    function gorevTablo(kb) {
      var hb = kb || KUC, hp = function (m, o) { return P(m, Object.assign({ hiza: 'sol', boy: hb }, o || {})); };
      var R = [{ baslik: true, h: ['GÖREV', 'SINIF', 'AD SOYAD'].map(function (x) { return H(hp(x, { b: true, hiza: 'orta' }), { dolgu: 'D9D9D9' }); }) }];
      ROLLER.forEach(function (r) {
        var k = (gor[r] || []).filter(function (o) { return o && bos(o.ad); });
        R.push({ h: [H(hp(r, { b: true })), H(k.length ? k.map(function (o) { return hp(bos(o.sinif), { hiza: 'orta' }); }) : [hp('')]), H(k.length ? k.map(function (o) { return hp(UP(o.ad)); }) : [hp('')])] });
      });
      /* bölünebilir: sığmazsa satır satır geçer, başlık satırı yeni sayfada tekrarlanır (bütün tablo atlanıp yarım sayfa boş kalmaz) */
      return tablo([170, 70, G() - 240], R, { sonra: 6 });
    }
  }

  async function uret(D, kulup, uye) {
    var R = bloklar(D, kulup, uye, F.toplantiPdf ? await F.toplantiPdf.olcer() : null);
    if (R.eksik.length) return R;
    R.word = await T().wordYaz(R.bloklar);
    if (F.toplantiPdf) R.pdf = (await F.toplantiPdf.yaz(R.bloklar)).bayt;
    return R;
  }

  F.kulupYon = { bloklar: bloklar, uret: uret, saatYaz: saatYaz, YON: YON, AYLAR: AYLAR, ROLLER: ROLLER };
})(typeof window !== 'undefined' ? window : this);
