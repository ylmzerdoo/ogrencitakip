/* Günlük plan üretimi: çerçeve satırları (xlsx-oku çıktısı) + kayıtlı program ünitelerinden Word dosyası.
   programlar: [{meta:{dersId,sinif,no,baslik}, bolumler:[{tur,satir[]}]}] */
(function (root) {
  var G = root.FEN && root.FEN.gunluk || require('./gunluk.js'), C = root.FEN && root.FEN.cerceve || require('./cerceve.js'), D = root.FEN && root.FEN.gunlukDocx || require('./gunluk-docx.js');
  function sade(s) { return String(s || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function sayfaBul(sheets, sinif) { // "FEN BİLİMLERİ 5 (TYMM)", "5.Sınıf", "ÇYDEM 5" -> ilk 3-8 rakamı sınıf
    var ad = Object.keys(sheets).filter(function (n) { var m = /(?:^|\D)([3-8])(?!\d)/.exec(n); return m && m[1] === String(sinif); });
    return ad.length ? ad[0] : null;
  }
  function uniteNo(t) { var m = /(\d+)\s*\.?\s*(?:ünite|unite|tema|theme|öğrenme alanı|ogrenme alani)/i.exec(String(t || '')) || /\btheme\s*(\d+)/i.exec(String(t || '')); return m ? m[1] : ''; } /* 'THEME 9: SCHOOL LIFE & EDUCATION' adından değil numarasından (adı Theme 1 ile başlıyor) */
  function birlestir(A) { // birden çok üniteyi tek ünite gibi göster (haftada ünite geçişi)
    var u = Object.assign({}, A[0]); u.ciktilar = [].concat.apply([], A.map(function (x) { return x.ciktilar; })); u.uyg = Object.assign.apply(null, [{}].concat(A.map(function (x) { return x.uyg; })));
    ['zengin', 'destek', 'on', 'kopru', 'kabul', 'kanit'].forEach(function (t) { u[t] = [].concat.apply([], A.map(function (x) { return x[t]; })); u['_a_' + t] = [].concat.apply([], A.map(function (x) { return x['_a_' + t]; })); });
    u.kavram = A.map(function (x) { return x.kavram; }).join(', '); u.uygGenel = A.map(function (x) { return x.uygGenel; }).filter(Boolean).join('\n'); u.paylastir = A[0].paylastir; return u;
  }
  function uniteSec(w, programlar) { // haftanın kazanım kodlarından (3. sayı = ünite), yoksa ünite adından
    var kodNo = [], m, re = /[A-ZÇĞİÖŞÜ]{1,4}\.\d+\.(\d+)\.\d+/g; while ((m = re.exec(w.kazanimHam || ''))) if (kodNo.indexOf(m[1]) < 0) kodNo.push(m[1]);
    re = /ENG\.?\s?\d+\.(\d+)\.\s?[A-Z]{1,2}\d/g; while ((m = re.exec(w.kazanimHam || ''))) if (kodNo.indexOf(m[1]) < 0) kodNo.push(m[1]);
    var bul = function (no) { return programlar.filter(function (p) { return String(p.meta.no) === String(no); })[0]; };
    var adaylar = kodNo.map(bul).filter(Boolean);
    if (!adaylar.length) { var n = uniteNo(w.unite); var p = n && bul(n); if (!p) { var s = sade(w.unite); p = programlar.filter(function (q) { return q.meta.baslik && s.indexOf(sade(q.meta.baslik)) >= 0; })[0]; } if (p) adaylar = [p]; }
    return adaylar;
  }
  // girdi: {sheets, sinif, programlar, bilgi:{okul,yil,ogretmen,mudur,dersAd}, haftaBas, haftaSon, JSZip}
  async function uret(g) {
    var ad = sayfaBul(g.sheets, g.sinif); if (!ad) throw new Error(g.sinif + '. sınıf için çerçevede sayfa bulunamadı.');
    var haftalar = C.oku(g.sheets[ad]); if (!haftalar.some(function (w) { return !w.tatil; })) throw new Error('Çerçeve sayfasında hafta okunamadı (başlıkta "Hafta" ya da "Week" olmalı).');
    if (G.farkPaylastir) G.farkPaylastir(haftalar); // birleşik Farklılaştırma hücresi haftalara bölüşülür (FAZ 6)
    var pl = [], ozet = [], uyarilar = [], cache = {};
    haftalar.forEach(function (w) {
      if (w.tatil) return; if (w.hafta < g.haftaBas || w.hafta > g.haftaSon) return;
      var ad = uniteSec(w, g.programlar), u = null;
      if (ad.length) { var key = ad.map(function (p) { return p.meta.no; }).join('+'); u = cache[key] || (cache[key] = birlestir(ad.map(function (p) { return G.uniteKur(p.bolumler); }))); }
      else if (w.unite && /ünite|tema|öğrenme alanı|unit|theme/i.test(w.unite)) uyarilar.push(w.hafta + '. hafta: "' + w.unite.slice(0, 40) + '" ünitesinin öğretim programı yüklenmemiş, programdan gelen bölümler boş.');
      var p = G.haftaC(w, u); p.uyari.forEach(function (x) { uyarilar.push(w.hafta + '. hafta: ' + x); }); pl.push(p);
      ozet.push({ hafta: w.hafta, kazanim: p.kazanimlar.map(function (k) { return k.kod; }).join(' + '), program: !!u });
    });
    if (!pl.length) throw new Error('Seçilen hafta aralığında üretilecek hafta yok (tatil olabilir).');
    var b = g.bilgi, baslik = b.yil + ' EĞİTİM-ÖĞRETİM YILI ' + String(b.okul || '').toLocaleUpperCase('tr') + ' ' + g.sinif + '. SINIF ' + String(b.dersAd || '').toLocaleUpperCase('tr') + ' DERSİ GÜNLÜK PLANI';
    var bytes = await D.docx(g.JSZip, pl, { baslik: baslik, ders: String(b.dersAd || '').toLocaleUpperCase('tr'), sinif: String(g.sinif), ogretmen: b.ogretmen || '', mudur: b.mudur || '', dersOgretmenUnvan: String(b.dersAd || '').toLocaleLowerCase('tr').replace(/(^|[\s(\-])(\S)/g, function (m, a, c) { return a + c.toLocaleUpperCase('tr'); }).replace(/\b(Ve)\b/g, 've') + ' Öğretmeni' });
    return { bytes: bytes, ozet: ozet, uyarilar: uyarilar, haftalar: haftalar.filter(function (w) { return !w.tatil; }).map(function (w) { return { hafta: w.hafta, tarih: w.tarih, unite: w.unite }; }) };
  }
  var api = { uret: uret, sayfaBul: sayfaBul, uniteSec: uniteSec, uniteNo: uniteNo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { gunlukUret: api });
})(typeof window !== 'undefined' ? window : globalThis);
