/* Öğrenci paneli: saf mantık (DOM ve Supabase yok, node ile test edilir).
   Eski kaynak: eski-site/script.js studentLogin, openContentList (zincir kilidi), submitQuiz, openStudentQuizResults,
   openStudentActivityResults, downloadStudentKarne, getFenBadge. Eski hatalar burada düzeltildi. */
(function (root) {
  'use strict';
  // Ad karşılaştırma: Türkçe harfler sadeleşir, boşluklar tekleşir (eski normTR + boşluk düzeltmesi)
  function normAd(s) {
    return String(s || '').toLocaleUpperCase('tr-TR').replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C')
      .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function subeKisa(ad) { ad = String(ad || '').trim(); return (ad.indexOf('/') >= 0 ? ad.split('/').pop() : ad).trim().toLocaleUpperCase('tr-TR'); }

  /* Giriş: öğrenci satırları + öğretmenler → ders listesi. Okul seçiliyse yalnız o okulun öğretmenleri. */
  function girisEsle(satirlar, ogretmenler, g) {
    var ad = normAd(g.ad), sube = subeKisa(g.sube), no = parseInt(g.no, 10), gor = {}, out = [];
    satirlar.forEach(function (r) {
      if (String(r.grade) !== String(g.sinif) || parseInt(r.school_no, 10) !== no || subeKisa(r.branch) !== sube || normAd(r.name) !== ad) return;
      var t = ogretmenler.filter(function (x) { return x.id === r.teacher_id; })[0];
      if (!t || (g.okulId && t.school_id !== g.okulId) || gor[t.id]) return;
      gor[t.id] = 1;
      out.push({ ogretmenId: t.id, ogretmen: t.full_name || '', ders: t.subject || 'Ders', okulId: t.school_id || null, sinif: String(r.grade), sube: r.branch,
        ogrenci: { id: r.id, no: r.school_no, ad: r.name, plus: r.plus || 0, minus: r.minus || 0, quiz: r.quiz || {}, scale: r.scale || {} } });
    });
    return out.sort(function (a, b) { return String(a.ders).localeCompare(String(b.ders), 'tr'); });
  }

  /* Okulsuz giriş: eşleşen dersler birden çok okuldansa okul sorulur. Okul kimlikleri (boş olanlar tek grup). */
  function okullar(dersler) {
    var out = []; (dersler || []).forEach(function (d) { var k = d.okulId || ''; if (out.indexOf(k) < 0) out.push(k); });
    return out;
  }

  /* Öğrenci ana ekranı: 6 branş kartı. Sosyal Bilgiler 8. sınıfta İnkılap Tarihi'dir (öğretmenin dersi "inkilap" da olabilir).
     dersBul: teachers.subject → ders kimliği (profiller.js). Her kart: { id, ad, dersler: [S.dersler sırası] }; 6'ya girmeyen dersler "diger". */
  var BRANS6 = [{ id: 'turkce', ad: 'Türkçe' }, { id: 'sosyal', ad: 'Sosyal Bilgiler', ad8: 'T.C. İnkılap Tarihi ve Atatürkçülük' }, { id: 'din', ad: 'Din Kültürü' },
    { id: 'ingilizce', ad: 'İngilizce' }, { id: 'mat', ad: 'Matematik' }, { id: 'fen', ad: 'Fen Bilimleri' }];
  function bransKartlari(dersler, sinif, dersBul) {
    var kart = BRANS6.map(function (b) { return { id: b.id, ad: String(sinif) === '8' && b.ad8 ? b.ad8 : b.ad, dersler: [] }; }), diger = [];
    (dersler || []).forEach(function (d, i) {
      var id = dersBul ? dersBul(d.ders) : ''; if (id === 'inkilap') id = 'sosyal';
      var k = kart.filter(function (x) { return x.id === id; })[0];
      if (k) k.dersler.push(i); else diger.push(i);
    });
    return { kartlar: kart, diger: diger };
  }
  // ünite kartındaki ad: "1. Ünite: Gökyüzündeki Komşularımız" (adda zaten numara/ünite yazıyorsa olduğu gibi)
  /* "1. Ünite: AD" / "1. Bölüm: AD" (yalnız görünüm; kayıttaki ad değişmez). Adda numara varsa o numara kullanılır:
     "1. ÜNİTE: AD", "ÜNİTE 3 - AD", "2. TEMA AD", "4) AD" → "N. Ünite: AD" (tema yazıyorsa "N. Tema: AD") */
  function adBicim(ad, sira, tur) {
    ad = String(ad || '').trim().replace(/\s+/g, ' '); var m, kel = tur, re = tur === 'Ünite' ? 'ünite|tema' : 'bölüm|konu';
    var tm = function (k) { return /tema/i.test(k || '') ? 'Tema' : kel; };
    /* "İ" JavaScript'te /i ile "i" sayılmaz: tanıma Türkçe küçük harfte, kalan ad özgün yazımından */
    var low = ad.toLocaleLowerCase('tr'), kal = function (r) { return r ? ad.slice(ad.length - r.length) : ''; };
    if ((m = new RegExp('^(\\d+)\\s*[.)]?\\s*(' + re + ')\\s*[:\\-–.]?\\s*(.*)$').exec(low))) return m[1] + '. ' + tm(m[2]) + (m[3] ? ': ' + kal(m[3]) : '');
    if ((m = new RegExp('^(' + re + ')\\s*(\\d+)\\s*[:\\-–.]?\\s*(.*)$').exec(low))) return m[2] + '. ' + tm(m[1]) + (m[3] ? ': ' + kal(m[3]) : '');
    if ((m = /^(\d+)\s*[.)]\s*(?!\d)(.+)$/.exec(ad))) return m[1] + '. ' + kel + ': ' + m[2];
    if (/^\d+\.\d+/.test(ad)) return ad;
    return (sira + 1) + '. ' + kel + ': ' + ad;
  }
  function uniteAdi(ad, sira) { return adBicim(ad, sira, 'Ünite'); }
  function bolumAdi(ad, sira) { return adBicim(ad, sira, 'Bölüm'); }

  /* FAZ 5 quiz görünürlüğü. Eski hata: öğrenci yalnız müfredat listesindeki (units_sections) ünite/bölüm adlarını görüyordu;
     içerik başka bir bölümdeyse ("Genel", öğretmenin elle eklediği bölüm, büyük/küçük harf ya da boşluk farkı) hiç listelenmiyordu.
     Burada her içerik eşleşen ünite/bölüme bağlanır (ad farkı katlanır), eşleşmeyen ünite/bölüm listeye eklenir. uniteler yerinde değişir. */
  function katla(s) { return normAd(s); }
  function icerikleriYerlestir(uniteler, icerikler) {
    (icerikler || []).forEach(function (l) {
      var ua = String(l.unit || '').trim() || 'Diğer', ba = String(l.section || '').trim() || 'Genel';
      var u = uniteler.filter(function (x) { return katla(x.ad) === katla(ua); })[0];
      if (!u) { u = { ad: ua, bolumler: [] }; uniteler.push(u); }
      var b = u.bolumler.filter(function (x) { return katla(x) === katla(ba); })[0];
      if (!b) { b = ba; u.bolumler.push(b); }
      l.unit = u.ad; l.section = b;
    });
    return uniteler;
  }
  // içerik türü: eski kayıtlarda "Quiz", "test", "deney", "ppt" gibi yazımlar
  function turDuz(t) {
    var s = String(t || '').toLowerCase().trim();
    return /quiz|test|sinav|sınav/.test(s) ? 'quiz' : /deney|experiment|simul/.test(s) ? 'experiment' : /ppt|sunum|slayt/.test(s) ? 'pptx' : /pdf/.test(s) ? 'pdf' : /video|mp4|youtube/.test(s) ? 'video' : s;
  }
  // quiz_data metin olarak saklanmışsa (eski kayıt) diziye çevrilir
  function quizVeri(v) {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') { try { var x = JSON.parse(v); return Array.isArray(x) ? x : (x && Array.isArray(x.questions) ? x.questions : []); } catch (e) { return []; } }
    return v && Array.isArray(v.questions) ? v.questions : [];
  }

  /* İçerik sırası (eski openContentList): bölümde video → slayt → (pdf) → deney → quiz.
     2026-12-26: zincir kilidi kaldırıldı (kullanıcı kararı): her içerik her zaman ve tekrar tekrar açılır; yalnız sıra önerisi kalır.
     Quiz yine tek deneme (quiz ekranı bitmiş sonucu gösterir). */
  var SIRA = ['video', 'pptx', 'pdf', 'experiment', 'quiz'];
  function erisim(dersler, bitti) {
    var liste = dersler.slice().sort(function (a, b) { return (SIRA.indexOf(a.type) - SIRA.indexOf(b.type)) || ((a.sort_order || 0) - (b.sort_order || 0)); });
    return liste.map(function (l) { return { ders: l, kilitli: false, neden: '', bitti: !!bitti[l.id] }; });
  }

  /* Quiz puanı. Eski hata: doğru cevabı girilmemiş soru öğrenciye yanlış sayılıyordu. Burada puanlanmaz. */
  function quizPuanla(sorular, cevaplar) {
    var d = 0, t = 0, detay = sorular.map(function (q, i) {
      var c = String((cevaplar || {})[i] || '').toUpperCase().trim(), k = String(q.correct || '').toUpperCase().trim();
      if (!k) return { cevap: c, dogruCevap: '', durum: 'puansiz' };
      t++; if (c && c === k) d++;
      return { cevap: c, dogruCevap: k, durum: !c ? 'bos' : c === k ? 'dogru' : 'yanlis' };
    });
    return { dogru: d, toplam: t, puan: t ? Math.round(d / t * 100) : 0, detay: detay };
  }
  // PDF quiz: kırpılmış soru görseli var mı (eski sitenin kırpma aracıyla yapılmış), yoksa optik form gösterilir
  var VARSAYILAN_KUTU = { xRatio: 0.03, yRatio: 0.04, wRatio: 0.94, hRatio: 0.88 };
  function pdfQuiz(l) { return /PDFQUIZ/.test(l.description || '') || /\.pdf(\?|$)/i.test(l.file_url || ''); }
  function kirpmaVar(sorular) { return (sorular || []).some(function (q) { var b = q.cropBox; return b && JSON.stringify(b) !== JSON.stringify(VARSAYILAN_KUTU); }); }
  function siklar(q) { return (q.options && q.options.length >= 2) ? q.options : ['A', 'B', 'C', 'D'].map(function (k) { return { key: k, text: '' }; }); }
  // birden çok bitmiş deneme varsa en sonuncusu (eski maybeSingle birden fazla kayıtta hata veriyordu)
  function sonDeneme(satirlar) {
    return (satirlar || []).filter(function (r) { return r.is_finished !== false; }).sort(function (a, b) { return String(b.finished_at || '').localeCompare(String(a.finished_at || '')); })[0] || null;
  }
  /* Quiz sıralaması (2026-12-26): quizi bitiren her öğrencinin son denemesi; puanı yüksek olan önde, eşit puan aynı sırada (1, 2, 2, 4).
     satirlar: quiz_results (student_id, branch, score); dön: { genel: {sira, n}, sube: {sira, n} | null, ort, ben } */
  function quizSiralama(satirlar, ogrId, sube) {
    var son = {};
    (satirlar || []).forEach(function (r) { if (r.is_finished === false || r.student_id == null) return; var k = String(r.student_id), o = son[k]; if (!o || String(r.finished_at || '') > String(o.finished_at || '')) son[k] = r; });
    var L = Object.keys(son).map(function (k) { return son[k]; }), puan = function (r) { var n = parseFloat(r.score); return isNaN(n) ? 0 : n; };
    var ben = son[String(ogrId)]; if (!ben) return null;
    function sira(liste) { var p = puan(ben); return { sira: 1 + liste.filter(function (r) { return puan(r) > p; }).length, n: liste.length }; }
    var sk = sube ? subeKisa(sube) : '', SL = sk ? L.filter(function (r) { return subeKisa(r.branch) === sk; }) : [];
    return { genel: sira(L), sube: SL.length ? sira(SL) : null, ort: L.length ? Math.round(L.reduce(function (a, r) { return a + puan(r); }, 0) / L.length) : null, ben: puan(ben) };
  }

  /* Sonuçlar */
  function sayi(v) { if (v === '' || v == null || v === 'G') return null; var n = parseFloat(v); return isNaN(n) ? null : n; }
  function ort(a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; }
  function quizSonuclari(ogr, uniteler) {
    var satir = [];
    uniteler.forEach(function (u) { u.bolumler.forEach(function (b) { var v = (ogr.quiz || {})[u.ad + '_' + b]; if (v != null && String(v) !== '') satir.push({ unite: u.ad, bolum: b, not: v === 'G' ? 'G' : sayi(v) }); }); });
    return { satirlar: satir, ortalama: ort(satir.map(function (s) { return s.not; }).filter(function (x) { return typeof x === 'number'; })) };
  }
  function etkinlikSonuclari(ogr, uniteler, acts) {
    var satir = [];
    uniteler.forEach(function (u) {
      u.bolumler.forEach(function (b) {
        var gr = {}, sira = [];
        acts.filter(function (a) { return a.unit === u.ad && a.section === b; }).forEach(function (a) {
          var p = a.name.split(' - '), t = p.length >= 2 ? p[0] + ' - ' + p[1] : a.name;
          if (!gr[t]) { gr[t] = { puanlar: [], olcekler: [] }; sira.push(t); }
          gr[t].olcekler.push(a);
          var v = sayi(ogr.scale && ogr.scale[a.name] && ogr.scale[a.name].totalScore); if (v !== null) gr[t].puanlar.push(v);
        });
        sira.forEach(function (t) { if (gr[t].puanlar.length) satir.push({ unite: u.ad, bolum: b, etkinlik: t, ort: ort(gr[t].puanlar), olcekler: gr[t].olcekler }); });
      });
    });
    return { satirlar: satir, ortalama: ort(satir.map(function (s) { return s.ort; })) };
  }
  var ROZET = { fen: ['Fen Ustası', 'Bilim İnsanı', 'Araştırmacı', 'Meraklı'], turkce: ['Dil Ustası', 'Yazar', 'Kitap Kurdu', 'Meraklı'], mat: ['Matematik Ustası', 'Problem Avcısı', 'Hesapçı', 'Meraklı'],
    ingilizce: ['Dil Ustası', 'Konuşmacı', 'Kelime Avcısı', 'Meraklı'], sosyal: ['Sosyal Ustası', 'Tarihçi', 'Gözlemci', 'Meraklı'], inkilap: ['Tarih Ustası', 'Araştırmacı', 'Gözlemci', 'Meraklı'], din: ['Bilge', 'Araştırmacı', 'Gözlemci', 'Meraklı'] };
  function rozet(ortalama, dersId) {
    var ad = ROZET[dersId] || ROZET.fen;
    if (ortalama == null) return { simge: '⭐', ad: 'Başlangıç' };
    return ortalama >= 90 ? { simge: '🏆', ad: ad[0] } : ortalama >= 80 ? { simge: '🥇', ad: ad[1] } : ortalama >= 70 ? { simge: '🥈', ad: ad[2] } : ortalama >= 50 ? { simge: '🥉', ad: ad[3] } : { simge: '🌱', ad: 'Gelişiyor' };
  }

  /* İlerleme kaydı ↔ ilerleme.js. Eski sitenin "açınca tamam" kaydı (yüzdesiz is_completed) izleyiciye tamam diye verilmez:
     öğrenci yeniden izlerse gerçek yüzde oluşur. Kilit zinciri için ise eski tamam geçerli sayılır (öğrenci cezalandırılmaz). */
  function kayittan(satir) {
    if (!satir) return null;
    var w = Array.isArray(satir.watched) ? satir.watched : [], gercek = satir.is_completed && (satir.percent || 0) > 0;
    return { izlenen: w.filter(Array.isArray), gorulen: w.filter(function (x) { return typeof x === 'number'; }), konum: satir.last_position || 0, tamam: !!gercek };
  }
  /* simülasyon takibi: watched = [{ sim, b: biten bölümler, n: toplam bölüm, sn: etkin süre, q: [doğru, toplam], qn: soru denemesi }] */
  function simKaydi(satir) { var w = satir && Array.isArray(satir.watched) ? satir.watched[0] : null; return w && w.sim && Array.isArray(w.b) ? w : null; }
  function kayda(ogr, ders, durum, oncekiSatir, simdi) {
    var tamam = !!durum.tamam || !!(oncekiSatir && oncekiSatir.is_completed);
    return { student_id: ogr.id, content_id: ders.id, grade: ders.grade, branch: ogr.branch, school_no: ogr.no,
      is_completed: tamam, completed_at: durum.tamam ? (oncekiSatir && oncekiSatir.completed_at) || simdi : (oncekiSatir && oncekiSatir.completed_at) || null,
      percent: Math.max(durum.yuzde || 0, (oncekiSatir && oncekiSatir.percent) || 0), last_position: durum.konum || 0,
      watched: durum.izlenen || durum.gorulen || [], updated_at: simdi };
  }
  function bolumYuzde(dersler, satirlar) {
    if (!dersler.length) return 0;
    var m = {}; (satirlar || []).forEach(function (r) { m[r.content_id] = r; });
    return Math.round(dersler.reduce(function (t, l) { var r = m[l.id]; return t + (!r ? 0 : r.is_completed ? 100 : Math.min(100, r.percent || 0)); }, 0) / dersler.length);
  }
  function youtubeId(url) { var m = String(url || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/); return m ? m[1] : ''; }

  var API = { normAd: normAd, subeKisa: subeKisa, girisEsle: girisEsle, okullar: okullar, bransKartlari: bransKartlari, uniteAdi: uniteAdi, bolumAdi: bolumAdi, icerikleriYerlestir: icerikleriYerlestir, turDuz: turDuz, quizVeri: quizVeri, erisim: erisim, quizPuanla: quizPuanla, pdfQuiz: pdfQuiz, kirpmaVar: kirpmaVar, siklar: siklar, sonDeneme: sonDeneme, quizSiralama: quizSiralama,
    quizSonuclari: quizSonuclari, etkinlikSonuclari: etkinlikSonuclari, rozet: rozet, kayittan: kayittan, simKaydi: simKaydi, kayda: kayda, bolumYuzde: bolumYuzde, youtubeId: youtubeId };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { ogrenci: API });
})(typeof window !== 'undefined' ? window : globalThis);
