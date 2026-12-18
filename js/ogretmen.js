/* Öğretmen paneli: saf mantık (DOM ve Supabase yok, node ile test edilir).
   Eski kaynak: eski-site/script.js (parseBulkStudents, saveGroupScales, saveSingleScale, renderReport,
   parseQuizFromText, buildQuizFromAnswerKey, loadStudentProgressTable). Eski hatalar burada düzeltildi. */
(function (root) {
  'use strict';
  var TR = 'tr-TR';
  var buyuk = function (s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toLocaleUpperCase(TR); };

  /* ---------- Toplu öğrenci (e-Okul yapıştırma) ---------- */
  function copSatir(ad) {
    var u = buyuk(ad);
    if (!u || u.replace(/[^A-ZÇĞİÖŞÜ]/g, '').length < 3) return true;
    return /NOT BİLG|NOT BILG|OKUL NO|ADI SOYAD|KAYIT.*BULUNDU|SINAV|PUAN/.test(u);
  }
  // grid: [[hücre,...],...] (paste.js htmlGrid/textGrid) ya da düz metin
  function topluOgrenci(girdi) {
    var grid = typeof girdi === 'string'
      ? String(girdi).replace(/\r/g, '').split('\n').map(function (l) { return l.split('\t').map(function (x) { return x.trim(); }); })
      : (girdi || []);
    var bulunan = {};
    grid.forEach(function (row) {
      var no = NaN, ad = '';
      for (var off = 0; off <= 1 && isNaN(no); off++) {
        if (/^\d{1,5}$/.test(row[off] || '') && row[off + 1] && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(row[off + 1])) { no = +row[off]; ad = row[off + 1]; }
      }
      if (isNaN(no) && row.length === 1) { // "201 Ali Yılmaz 85 90" gibi tek sütun
        var m = String(row[0] || '').match(/^(\d{1,5})\s+(.+)$/); if (m) { no = +m[1]; ad = m[2].split(/\s{2,}/)[0].split(/\s+/).filter(function (t) { return !/^\d+([.,]\d+)?$/.test(t) && buyuk(t) !== 'G'; }).join(' '); }
      }
      ad = buyuk(ad);
      if (!(no >= 1 && no <= 99999) || copSatir(ad)) return;
      if (!bulunan[no] || ad.length > bulunan[no].ad.length) bulunan[no] = { no: no, ad: ad };
    });
    return Object.keys(bulunan).map(function (k) { return bulunan[k]; }).sort(function (a, b) { return a.no - b.no; });
  }

  /* ---------- Not girişi: '' | 'G' | 0..100 ---------- */
  function notDuzelt(v) {
    var s = String(v == null ? '' : v).trim().toLocaleUpperCase(TR);
    if (s === '' || s === 'G') return s;
    var n = parseFloat(s.replace(',', '.'));
    if (isNaN(n)) return '';
    return String(Math.max(0, Math.min(100, Math.round(n * 100) / 100)));
  }

  /* ---------- Ölçekler ---------- */
  // scale_type ya da ad → puan aralığı (eski saveGroupScales ile aynı kurallar)
  function aralik(tur, ad) {
    var st = String(tur || '').toLowerCase(), nm = String(ad || '').toLocaleLowerCase(TR);
    if (st === 'eh' || st === 'var-yok') return { min: 0, max: 1 };
    if (st === '1-5') return { min: 1, max: 5 };
    if (st === '1-3' || st === 'evet-hayir') return { min: 1, max: 3 };
    if (st === '1-4') return { min: 1, max: 4 };
    if (/bütüncül|butuncul/.test(nm)) return { min: 1, max: 5 };
    if (/rubrik|analitik|holistik/.test(nm)) return { min: 1, max: 4 };
    if (/formu|gözlem|gozlem|öz|oz|akran/.test(nm)) return { min: 1, max: 3 };
    if (/kontrol|liste/.test(nm)) return { min: 0, max: 1 };
    return { min: 1, max: 4 };
  }
  var KODLAMA = { '1-5': '5=Çok iyi · 4=İyi · 3=Yeterli · 2=Geliştirmeli · 1=Yetersiz', '1-4': '4=Çok iyi · 3=İyi · 2=Geliştirilmeli · 1=Yetersiz',
    '1-3': '3 · 2 · 1', eh: '1=Evet · 0=Hayır', 'var-yok': '1=Var · 0=Yok', 'evet-hayir': '3=Evet · 2=Kısmen · 1=Hayır' };
  // Ölçütler: eski kod "Değerlendiren"/"Akran" başlıklarını ölçüt saymıyordu
  function kriterler(olcek) {
    var k = (olcek && olcek.criteria && olcek.criteria.length) ? olcek.criteria : ['1. Kriter', '2. Kriter', '3. Kriter', '4. Kriter'];
    return k.filter(function (c) { return c && String(c).indexOf('Değerlendiren') < 0 && String(c).indexOf('Akran') < 0; });
  }
  // Hızlı not (0-100) → ölçüt puanları. 'G' = girmedi.
  function olcekDagit(hedef, olcek) {
    var n = kriterler(olcek).length, r = aralik(olcek && olcek.scale_type, olcek && olcek.name), out = {};
    var s = String(hedef == null ? '' : hedef).trim().toLocaleUpperCase(TR);
    if (s === 'G') { for (var i = 0; i < n; i++) out[i] = 0; out.totalScore = 'G'; return out; }
    var t = parseFloat(s); if (isNaN(t)) return null; t = Math.max(0, Math.min(100, t));
    var top = Math.round(t / 100 * n * r.max), taban = Math.floor(top / n), kalan = top % n;
    for (var c = 0; c < n; c++) out[c] = Math.max(r.min, Math.min(r.max, taban + (c < kalan ? 1 : 0)));
    out.totalScore = Math.round(t);
    return out;
  }
  // Ölçüt ölçüt girilen puanlar → yüzde. Boş ölçüt atlanır; hiç yoksa null. Değer aralık dışına çıkamaz.
  function olcekTopla(degerler, olcek) {
    var n = kriterler(olcek).length, r = aralik(olcek && olcek.scale_type, olcek && olcek.name), out = {}, top = 0, var_ = false;
    for (var c = 0; c < n; c++) {
      var v = degerler[c]; if (v === '' || v == null) continue;
      var x = parseFloat(v); if (isNaN(x)) continue;
      x = Math.max(r.min, Math.min(r.max, Math.round(x))); out[c] = x; top += x; var_ = true;
    }
    if (!var_) return null;
    out.totalScore = Math.round(top / (n * r.max) * 100);
    return out;
  }
  // Akran değerlendirmede değerlendiren (eski kural: okul no % diğer öğrenci sayısı)
  function akran(ogrenciler, o, sira) {
    var diger = ogrenciler.filter(function (x) { return String(x.no) !== String(o.no); });
    if (!diger.length) return '-';
    return diger[((parseInt(o.no, 10) || sira) % diger.length)].ad;
  }
  // Etkinlik adları "Etkinlik - Alt - Ölçek" biçiminde; ilk iki parça taban
  function taban(ad) { var p = String(ad || '').split(' - '); return p.length >= 2 ? p[0] + ' - ' + p[1] : String(ad || ''); }
  function etkinlikler(acts, unite, bolum) {
    var gor = {}, out = [];
    (acts || []).forEach(function (a) { if (a.unit === unite && a.section === bolum) { var b = taban(a.name); if (!gor[b]) { gor[b] = 1; out.push(b); } } });
    return out;
  }
  var TURAD = { '1-4': 'ANALİTİK RUBRİK', '1-5': 'BÜTÜNCÜL RUBRİK', '1-3': '1-3 ÖLÇEK', eh: 'KONTROL LİSTESİ', 'var-yok': 'KONTROL LİSTESİ', 'evet-hayir': 'ÖZ DEĞERLENDİRME' };
  function altOlcekler(acts, unite, bolum, b) {
    return (acts || []).filter(function (a) { return a.unit === unite && a.section === bolum && (a.name === b || a.name.indexOf(b + ' -') === 0); })
      .map(function (a) { var k = a.name.replace(b, '').replace(/^[\s-]+/, ''); return Object.assign({ kisa: k || TURAD[a.scale_type] || a.scale_type || a.name }, a); });
  }

  /* ---------- Rapor (eski renderReport) ---------- */
  function sayi(v) { if (v === '' || v == null || v === 'G') return null; var n = parseFloat(v); return isNaN(n) ? null : n; }
  function rapor(ogrenciler, acts, unite, bolum) {
    var key = unite + '_' + bolum, ilgili = (acts || []).filter(function (a) { return a.unit === unite && a.section === bolum; });
    var qT = 0, qN = 0, sT = 0, sN = 0, genel = [];
    var satirlar = ogrenciler.map(function (s) {
      var ham = s.quiz && s.quiz[key], q = sayi(ham);
      if (q !== null) { qT += q; qN++; }
      var t = 0, n = 0;
      ilgili.forEach(function (a) { var v = sayi(s.scale && s.scale[a.name] && s.scale[a.name].totalScore); if (v !== null) { t += v; n++; } });
      var olc = n ? Math.round(t / n) : null; if (olc !== null) { sT += olc; sN++; }
      var g = q !== null && olc !== null ? Math.round(q * 0.5 + olc * 0.5) : q !== null ? Math.round(q) : olc;
      if (g !== null) genel.push(g);
      return { no: s.no, ad: s.ad, quiz: ham === 'G' ? 'G' : q, olcek: olc, genel: g };
    });
    return {
      satirlar: satirlar, quizOrt: qN ? Math.round(qT / qN) : null, olcekOrt: sN ? Math.round(sT / sN) : null,
      dusuk: genel.filter(function (g) { return g < 45; }).length, orta: genel.filter(function (g) { return g >= 45 && g < 70; }).length, yuksek: genel.filter(function (g) { return g >= 70; }).length
    };
  }

  /* 2026-12-18: bölüm sonu rapor metnindeki SONUÇLAR kısmı quiz ve etkinlik ölçeği sonuçlarından doldurulur.
     "• Bilgiye ulaşma: %......" gibi boş yüzdeler: adı ölçek ölçütüne benziyorsa o ölçütün sınıf ortalaması, yoksa bölümün genel başarı ortalaması.
     "Başarı Durumu:" satırındaki "Öğrencilerin büyük çoğunluğu" gibi nicelik gerçek orana göre (genel puanı 70 ve üzeri) değişir, sonuna ortalamalar eklenir. */
  function kokler(s) { return String(s || '').toLocaleLowerCase(TR).replace(/[^a-zçğıöşü0-9]+/g, ' ').split(' ').filter(function (w) { return w.length >= 4; }).map(function (w) { return w.slice(0, 4); }); } /* 4 harf: ulaşma ~ ulaşır, doğrulama ~ doğrular */
  var BOS_YUZDE = /%\s*(?:\.{2,}|…+|_{2,})|(?:\.{2,}|…+|_{2,})\s*%/;
  function sonucDoldur(metin, ogrenciler, acts, unite, bolum) {
    metin = String(metin || ''); var R = rapor(ogrenciler, acts, unite, bolum), gen = R.satirlar.map(function (s) { return s.genel; }).filter(function (v) { return v != null; });
    if (!gen.length) return { metin: metin, dolu: 0 };
    var ort = Math.round(gen.reduce(function (a, b) { return a + b; }, 0) / gen.length), iyi = gen.filter(function (v) { return v >= 70; }).length, oran = iyi / gen.length;
    var kr = [];
    (acts || []).filter(function (a) { return a.unit === unite && a.section === bolum; }).forEach(function (a) {
      var r = aralik(a.scale_type, a.name);
      kriterler(a).forEach(function (c, ci) {
        var t = 0, n = 0;
        ogrenciler.forEach(function (s) { var v = s.scale && s.scale[a.name]; if (!v || v.totalScore === 'G') return; var x = parseFloat(v[ci]); if (!isNaN(x)) { t += x / r.max * 100; n++; } });
        if (n) kr.push({ k: kokler(c), y: Math.round(t / n) });
      });
    });
    var nic = oran >= 0.9 ? 'tamamına yakını' : oran >= 0.7 ? 'büyük çoğunluğu' : oran >= 0.5 ? 'çoğunluğu' : oran >= 0.3 ? 'bir kısmı' : 'az bir kısmı';
    var ek = ' (Bölüm başarı ortalaması %' + ort + (R.quizOrt != null ? ', quiz ortalaması ' + R.quizOrt : '') + (R.olcekOrt != null ? ', etkinlik ölçeği ortalaması %' + R.olcekOrt : '') + '; 70 ve üzeri: ' + iyi + '/' + gen.length + ' öğrenci.)';
    var sat = metin.split(/\r?\n/), bas = sat.findIndex(function (s) { return /^\s*SONUÇLAR\s*:?\s*$/i.test(s); }), dolu = 0;
    for (var i = bas < 0 ? 0 : bas + 1; i < sat.length; i++) {
      var s = sat[i];
      if (/Başarı\s+Durumu\s*:/i.test(s)) {
        s = s.replace(/(Öğrencilerin\s+)(tamamına\s+yakını|tamamı|büyük\s+çoğunluğu|çoğunluğu|yarısı|bir\s+kısmı|az\s+bir\s+kısmı|azı)/i, function (x, a) { return a + nic; });
        if (s.indexOf('Bölüm başarı ortalaması') < 0) s = s.replace(/\s*$/, '') + ek; sat[i] = s; dolu++; continue;
      }
      if (!BOS_YUZDE.test(s)) continue;
      var et = kokler(s.split(/[:%]/)[0]), en = null, enS = 0;
      kr.forEach(function (k) { var o = et.filter(function (w) { return k.k.indexOf(w) >= 0; }).length; if (o > enS) { enS = o; en = k; } });
      sat[i] = s.replace(BOS_YUZDE, '%' + (en ? en.y : ort)); dolu++;
    }
    return { metin: sat.join('\n'), dolu: dolu };
  }

  /* ---------- Quiz ---------- */
  var ANAHTAR = /(\d+)\s*[.)\-:]\s*([A-Ea-e])(?![A-Za-zÇĞİÖŞÜçğıöşü])/g;
  function anahtarOku(metin) {
    var map = {}, m; ANAHTAR.lastIndex = 0;
    while ((m = ANAHTAR.exec(String(metin || '')))) map[+m[1]] = m[2].toUpperCase();
    return map;
  }
  function anahtardanSorular(metin) {
    var map = anahtarOku(metin), nums = Object.keys(map).map(Number).sort(function (a, b) { return a - b; });
    var harf = nums.some(function (n) { return map[n] === 'E'; }) ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
    return nums.map(function (n) { return { number: n, page: 1, question: 'Soru ' + n, options: harf.map(function (k) { return { key: k, text: '' }; }), correct: map[n], cropBox: { xRatio: 0.03, yRatio: 0.04, wRatio: 0.94, hRatio: 0.88 } }; });
  }
  function anahtarUygula(sorular, metin) {
    var map = anahtarOku(metin);
    sorular.forEach(function (q, i) { if (map[i + 1]) q.correct = map[i + 1]; });
    return sorular;
  }
  // Word'den gelen düz metin → sorular (eski parseQuizFromText; E şıkkı da desteklenir)
  function quizMetinden(metin) {
    var satirlar = String(metin || '').replace(/\r/g, '\n').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var anahtarBas = -1;
    satirlar.forEach(function (l, i) { if (anahtarBas < 0 && /cevap\s*anahtar|doğru\s*cevaplar|answer\s*key/i.test(l)) anahtarBas = i; });
    var anahtarMetni = anahtarBas >= 0 ? satirlar.slice(anahtarBas).join('\n') : '';
    if (anahtarBas >= 0) satirlar = satirlar.slice(0, anahtarBas);
    satirlar = satirlar.filter(function (l) { var u = buyuk(l); return !(/AD SOYAD|SINIF:|PUAN:/.test(u) || /^[-_=]{5,}$/.test(l) || (/BÖLÜM:/.test(u) && u.indexOf('?') < 0)); });
    var SIK = /(?:^|\s)([A-Ea-e])\s*[.)\-:]\s*/g;
    function siklar(s) {
      var parcalar = [], m, bas = [], out = []; SIK.lastIndex = 0;
      while ((m = SIK.exec(s))) bas.push({ k: m[1].toUpperCase(), i: m.index, j: SIK.lastIndex });
      // sıralı A,B,C... olmalı
      var beklenen = 'A';
      bas.forEach(function (b) { if (b.k === beklenen) { parcalar.push(b); beklenen = String.fromCharCode(beklenen.charCodeAt(0) + 1); } });
      parcalar.forEach(function (b, x) { out.push({ key: b.k, text: s.slice(b.j, x + 1 < parcalar.length ? parcalar[x + 1].i : s.length).trim() }); });
      return { siklar: out, once: parcalar.length ? s.slice(0, parcalar[0].i).trim() : s };
    }
    var sorular = [], q = null;
    function bitir() {
      if (!q) return;
      var r = siklar(q.ham);
      q.question = r.siklar.length >= 2 ? r.once : q.ham.trim();
      q.options = r.siklar.length >= 2 ? r.siklar : [];
      delete q.ham; sorular.push(q);
    }
    satirlar.forEach(function (l) {
      var cm = l.match(/^(doğru\s*cevap|cevap|yanıt|correct)\s*[:\-]?\s*([A-Ea-e])\b/i);
      if (cm && q) { q.correct = cm[2].toUpperCase(); return; }
      var qm = l.match(/^(\d+)\s*[.)\-:]\s*(.+)/);
      if (qm && !/^[A-Ea-e]\b/.test(qm[2])) { bitir(); q = { ham: qm[2], options: [], correct: null }; return; }
      if (q) q.ham += ' ' + l;
    });
    bitir();
    if (anahtarMetni) anahtarUygula(sorular, anahtarMetni);
    return sorular;
  }
  // Word document.xml → paragraf metinleri (JSZip ile açılan dosyadan)
  function docxMetin(xml) {
    return String(xml || '').split(/<\/w:p>/).map(function (p) {
      var out = '', re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>/g, m;
      while ((m = re.exec(p))) out += m[1] != null ? m[1] : (m[0] === '<w:tab/>' ? '\t' : '\n');
      return out.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    }).join('\n');
  }
  // Veli mesajı (eski quizShareText)
  function veliMesaji(dersBaslik, unite, bolum, site) {
    var u = String(unite || '').trim(), ul = u.toLocaleLowerCase(TR);
    if (!ul.endsWith('ünitesi')) u += ul.endsWith('ünite') ? 'Sİ' : ' ÜNİTESİ';
    var b = String(bolum || '').trim(); if (!/bölüm/i.test(b.toLocaleLowerCase(TR))) b += ' BÖLÜMÜ';
    return 'MERHABALAR;\n' + dersBaslik + '\n' + u + '\n' + b + ' QUİZİ YAPILMIŞTIR.\nSONUÇLARA AŞAĞIDAKİ LİNKTEN BİLGİLERİ DOLDURARAK GİRİŞ YAPIP;\nQuiz Sonuçları KARTINDAN ULAŞABİLİRSİNİZ\n\n' + (site || 'https://fenomenaltr.com/#giris');
  }

  /* ---------- İçerik ---------- */
  function kilitli(l) { return !!l && (l.locked === true || /\|LOCKED/.test(l.description || '') || l.description === 'LOCKED'); }
  function kilitAciklama(desc, kilit) {
    var d = String(desc || '').replace(/\|LOCKED/g, ''); if (d === 'LOCKED') d = '';
    return kilit ? (d ? d + '|LOCKED' : 'LOCKED') : d;
  }
  function slaytSayisi(desc) { var m = String(desc || '').match(/(?:^|\|)(?:slides|pages):(\d+)/i) || String(desc || '').match(/slides:(\d+)/); return m ? +m[1] : 0; }
  // FAZ 7: PPTX'teki slayt sayısı (ppt/slides/slideN.xml dosyaları; JSZip). Öğretmen elle yazmaz.
  async function pptxSlaytSay(buf, JSZip) {
    var z = await JSZip.loadAsync(buf), n = 0;
    Object.keys(z.files).forEach(function (k) { if (/^ppt\/slides\/slide\d+\.xml$/i.test(k)) n++; });
    if (!n) throw new Error('Sunumda slayt bulunamadı (dosya .pptx değil ya da bozuk).');
    return n;
  }
  function temizYol(s) {
    return String(s || '').replace(/İ/g, 'I').replace(/ı/g, 'i').replace(/Ş/g, 'S').replace(/ş/g, 's').replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
      .replace(/Ü/g, 'U').replace(/ü/g, 'u').replace(/Ö/g, 'O').replace(/ö/g, 'o').replace(/Ç/g, 'C').replace(/ç/g, 'c')
      .replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');
  }
  // Depolama yolu öğretmen klasörüyle başlar: başka öğretmenin dosyasıyla çakışmaz
  function dosyaYolu(ogretmenId, sinif, unite, bolum, dosyaAdi, zaman) {
    return [ogretmenId, sinif, temizYol(unite), temizYol(bolum), (zaman || Date.now()) + '_' + temizYol(dosyaAdi)].join('/');
  }
  function videoTuru(url) {
    var u = String(url || '');
    if (/youtube\.com|youtu\.be/i.test(u)) return 'youtube';
    if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(u) || /supabase\.co\/storage/i.test(u)) return 'dosya';
    return 'diger';
  }

  /* ---------- İlerleme tablosu ---------- */
  // satır: student_progress kaydı. v3 sütunları (percent) varsa onlar esas alınır.
  // Eski sitenin "açınca tamamlandı" kayıtları (percent 0 ama is_completed) güvenilmez: 'eski' döner.
  function ilerlemeHucre(lesson, satir) {
    if (!satir) return { durum: 'yok', yuzde: 0 };
    var v3 = Object.prototype.hasOwnProperty.call(satir, 'percent');
    var olculen = lesson.type === 'video' || lesson.type === 'pptx' || lesson.type === 'pdf';
    var y = v3 ? (satir.percent || 0) : (satir.is_completed ? 100 : 0);
    if (olculen && v3 && satir.is_completed && !satir.percent) return { durum: 'eski', yuzde: 0 };
    if (olculen && !v3 && satir.is_completed) return { durum: 'eski', yuzde: 0 };
    if (satir.is_completed) return { durum: 'tamam', yuzde: 100 };
    return { durum: y > 0 ? 'devam' : 'yok', yuzde: y };
  }
  function ilerlemeTablosu(ogrenciler, dersler, progress, quizler) {
    var p = {}, q = {};
    (progress || []).forEach(function (r) { (p[r.student_id] = p[r.student_id] || {})[r.content_id] = r; });
    (quizler || []).forEach(function (r) { // en son biten deneme
      var o = (q[r.student_id] = q[r.student_id] || {}), e = o[r.content_id];
      if (r.is_finished === false) return;
      if (!e || String(r.finished_at || '') >= String(e.finished_at || '')) o[r.content_id] = r;
    });
    return ogrenciler.map(function (s) {
      return { id: s.id, no: s.no, ad: s.ad, hucreler: dersler.map(function (l) {
        if (l.type === 'quiz') { var r = (q[s.id] || {})[l.id]; return r ? { durum: 'quiz', puan: Math.round(+r.score) } : { durum: 'yok', yuzde: 0 }; }
        return ilerlemeHucre(l, (p[s.id] || {})[l.id]);
      }) };
    });
  }
  /* Deney takibi: watched[0] = { sim, b, n, sn, q, qn } (ogrenci-ui simulasyon). Ayrıntısı olmayan tamam kaydı (dış bağlantı, eski kayıt) 'acti' sayılır. */
  function deneyTablosu(ogrenciler, dersler, progress) {
    var p = {}; (progress || []).forEach(function (r) { (p[r.student_id] = p[r.student_id] || {})[r.content_id] = r; });
    var bitiren = dersler.map(function () { return 0; });
    var S = ogrenciler.map(function (s) {
      var biten = 0, sn = 0, H = dersler.map(function (l, i) {
        var r = (p[s.id] || {})[l.id], w = r && Array.isArray(r.watched) ? r.watched[0] : null; if (!r) return { durum: 'yok' };
        if (!w || !w.sim) return { durum: r.is_completed ? 'acti' : 'yok' };
        var t = !!r.is_completed, c = { durum: t ? 'tamam' : 'devam', b: (w.b || []).length, n: +w.n || 0, q: Array.isArray(w.q) ? w.q : null, dk: Math.round((+w.sn || 0) / 60) };
        sn += +w.sn || 0; if (t) { biten++; bitiren[i]++; } return c;
      });
      return { id: s.id, no: s.no, ad: s.ad, hucreler: H, biten: biten, dk: Math.round(sn / 60) };
    });
    return { satirlar: S, bitiren: bitiren };
  }
  // Çevrim içi quiz sonuçlarından bölüm quiz notu: o bölümdeki quizlerin son denemelerinin ortalaması
  function quizNotlari(ogrenciler, dersler, quizler) {
    var tab = ilerlemeTablosu(ogrenciler, dersler.filter(function (l) { return l.type === 'quiz'; }), [], quizler), out = {};
    tab.forEach(function (r) { var p = r.hucreler.filter(function (h) { return h.durum === 'quiz'; }).map(function (h) { return h.puan; }); if (p.length) out[r.id] = Math.round(p.reduce(function (a, b) { return a + b; }, 0) / p.length); });
    return out;
  }

  /* ---------- Şube ---------- */
  function subeKisa(ad) { ad = String(ad || ''); return ad.indexOf('/') >= 0 ? ad.split('/').pop() : ad; }
  function subeTam(sinif, ad) { ad = buyuk(ad).replace(/^\d+\s*[\/\-]?\s*/, ''); return ad ? sinif + '/' + ad : ''; }

  var API = { topluOgrenci: topluOgrenci, notDuzelt: notDuzelt, aralik: aralik, KODLAMA: KODLAMA, kriterler: kriterler, olcekDagit: olcekDagit, olcekTopla: olcekTopla,
    akran: akran, taban: taban, etkinlikler: etkinlikler, altOlcekler: altOlcekler, rapor: rapor, sonucDoldur: sonucDoldur, anahtarOku: anahtarOku, anahtardanSorular: anahtardanSorular,
    anahtarUygula: anahtarUygula, quizMetinden: quizMetinden, docxMetin: docxMetin, veliMesaji: veliMesaji, kilitli: kilitli, kilitAciklama: kilitAciklama,
    slaytSayisi: slaytSayisi, pptxSlaytSay: pptxSlaytSay, temizYol: temizYol, dosyaYolu: dosyaYolu, videoTuru: videoTuru, ilerlemeHucre: ilerlemeHucre, ilerlemeTablosu: ilerlemeTablosu,
    quizNotlari: quizNotlari, deneyTablosu: deneyTablosu, subeKisa: subeKisa, subeTam: subeTam };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { ogretmen: API });
})(typeof window !== 'undefined' ? window : globalThis);
