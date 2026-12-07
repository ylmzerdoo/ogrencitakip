/* Evrak taslaklarındaki TABLOLARI koddan doldurur (saf; tarayıcı ve node).
   İlke: taslağın tablosu, sütunları, genişlikleri, renkleri ve yazı biçimi aynen kalır. Yeni satır gerektiğinde
   taslaktaki örnek satır KOPYALANIR ve yalnızca hücre yazıları değişir (tatil satırı varsa tatil için o kopyalanır).
   Aileler: yıllık plan (+ ek açıklama tablosu), DYK hafta-konu-kazanım, BEP yıllık planı ve öğrenci tablosu,
   BEP raporu gelişim alanları + ✓, kulüp görev / üye / katılımcı sayısı tabloları.
   Hafta, kazanım ve tatil bilgisi ÇERÇEVEDEN gelir (cerceve.oku çıktısı). */
(function (root) {
  var nodeda = typeof require !== 'undefined' && typeof module !== 'undefined';
  var C = nodeda ? require('./cerceve.js') : root.FEN.cerceve;
  function dec(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function enc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var UP = function (s) { return String(s == null ? '' : s).toLocaleUpperCase('tr'); };
  var bosluk = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };

  /* ---------- XML: iç içe yapıya dikkat eden öğe bulucu ---------- */
  // xml içindeki EN DIŞ <ad> öğeleri (iç içe aynı ad sayılır). ad: 'w:tbl', 'w:tr', 'w:tc', 'w:p', 'w:r'
  function ust(xml, ad) {
    var re = new RegExp('<(/?)' + ad + '(?=[\\s>/])[^>]*?(/?)>', 'g'), out = [], d = 0, bas = -1, m;
    while ((m = re.exec(xml))) {
      if (m[1]) { d--; if (d === 0) out.push({ start: bas, end: re.lastIndex, xml: xml.slice(bas, re.lastIndex) }); if (d < 0) d = 0; }
      else if (m[2]) { if (d === 0) out.push({ start: m.index, end: re.lastIndex, xml: m[0] }); }
      else { if (d === 0) bas = m.index; d++; }
    }
    return out;
  }
  function icTabloDisi(xml, ad) { var t = ust(xml, 'w:tbl'); return ust(xml, ad).filter(function (o) { return !t.some(function (x) { return o.start > x.start && o.start < x.end; }); }); }
  function metin(xml) {
    var out = '', re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<\/w:p>|<w:br\b[^>]*\/>|<w:tab\/>/g, m;
    while ((m = re.exec(xml))) out += m[1] != null ? dec(m[1]) : (m[0] === '<w:tab/>' ? ' ' : '\n');
    return out.replace(/\n+$/, '');
  }
  var duz = function (xml) { return bosluk(metin(xml)); };
  var temizle = function (x) { return x.replace(/\s+w14:(paraId|textId)="[^"]*"/g, '').replace(/<w:bookmark(Start|End)\b[^>]*\/>/g, ''); };
  function satirlar(tbl) { return ust(tbl, 'w:tr'); }
  function hucreler(tr) {
    var gb = /<w:gridBefore w:val="(\d+)"/.exec((/<w:trPr>[\s\S]*?<\/w:trPr>/.exec(tr) || [''])[0]), kol = gb ? +gb[1] : 0;
    return ust(tr, 'w:tc').map(function (c) { var sp = /<w:gridSpan w:val="(\d+)"/.exec(c.xml), n = sp ? +sp[1] : 1; c.kol = kol; c.span = n; kol += n; return c; });
  }
  // Hücre yazısını değiştirir: ilk paragrafın paragraf + yazı biçimi korunur; her satır (\n) ayrı paragraf olur.
  function hucreYaz(tc, deger, opt) {
    opt = opt || {};
    var ps = icTabloDisi(tc, 'w:p'); if (!ps.length) return tc;
    var p0 = ps[0].xml, kapali = /\/>$/.test(p0) && p0.indexOf('</w:p>') < 0;
    var acilis = kapali ? '<w:p>' : /^<w:p\b[^>]*>/.exec(p0)[0];
    var pPr = kapali ? '' : ((/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(p0) || [''])[0]);
    var rPr = opt.rPr;
    if (rPr == null) {
      rPr = ''; var rs = ust(p0, 'w:r');
      for (var i = 0; i < rs.length; i++) if (/<w:t[\s>]/.test(rs[i].xml)) { rPr = (/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(rs[i].xml) || [''])[0]; break; }
      if (!rPr) { var m = /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(pPr); if (m) rPr = m[0].replace(/<w:(ins|del|moveFrom|moveTo)\b[^>]*\/>/g, ''); }
    }
    acilis = acilis.replace(/\s+w14:(paraId|textId)="[^"]*"/g, '');
    var yeni = String(deger == null ? '' : deger).split('\n').map(function (l) { return acilis + pPr + (l ? '<w:r>' + rPr + '<w:t xml:space="preserve">' + enc(l) + '</w:t></w:r>' : '') + '</w:p>'; }).join('');
    var icTablo = ust(tc, 'w:tbl').length > 0, out = tc;
    for (var j = ps.length - 1; j >= 0; j--) {
      var r = j === 0 ? yeni : (icTablo ? '' : '');
      if (j > 0 && icTablo && j === ps.length - 1) continue; // iç tablo varsa son paragraf kalsın (hücre paragrafla bitmeli)
      out = out.slice(0, ps[j].start) + r + out.slice(ps[j].end);
    }
    return out;
  }
  function hucreRpr(tc) { var rs = ust(tc, 'w:r'); for (var i = 0; i < rs.length; i++) if (/<w:t[\s>]/.test(rs[i].xml)) return (/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(rs[i].xml) || [''])[0]; return null; }
  // Satırı kopyalar: degerler[hücre sırası] = yazı (undefined olan hücre aynen kalır)
  function satirYaz(tr, degerler, opt) {
    var cs = hucreler(tr), out = '', son = 0;
    cs.forEach(function (c, i) { out += tr.slice(son, c.start) + (degerler[i] === undefined ? c.xml : hucreYaz(c.xml, degerler[i], (opt && opt[i]) || null)); son = c.end; });
    return temizle(out + tr.slice(son));
  }
  function tabloSatirDegistir(tbl, bas, son, yeni) { // [bas, son) satırlarını yeni xml ile değiştirir
    var rs = satirlar(tbl); if (!rs.length) return tbl;
    var a = bas < rs.length ? rs[bas].start : rs[rs.length - 1].end, b = son > bas ? rs[son - 1].end : a;
    return tbl.slice(0, a) + yeni + tbl.slice(b);
  }

  /* ---------- başlık sütunları ---------- */
  function sutun(t) {
    var u = UP(bosluk(t)).replace(/[:*]+$/, '').trim();
    if (!u) return '';
    if (/UZUN DÖNEMLİ/.test(u)) return 'uzun'; if (/KISA DÖNEMLİ/.test(u)) return 'kisa'; if (/^ÖLÇÜT/.test(u)) return 'olcut';
    if (/^KOD$/.test(u)) return 'kod'; if (/SOSYAL/.test(u)) return 'sdb'; if (/^DEĞERLER/.test(u)) return 'deger'; if (/OKURYAZAR/.test(u)) return 'okuryazarlik';
    if (/FARKLILAŞ/.test(u)) return 'fark'; if (/DİĞER/.test(u)) return 'diger';
    if (/KAZANIM AÇIKLAMA|SÜREÇ/.test(u)) return 'surec'; if (/KAZANIM|ÖĞRENME ÇIKTI/.test(u)) return 'kazanim';
    if (/ÖLÇME/.test(u)) return 'kanit'; if (/BELİRLİ/.test(u)) return 'gun';
    if (/ÜNİTE|TEMA/.test(u)) return /KONU/.test(u) ? 'unitekonu' : 'unite'; if (/KONU/.test(u)) return 'konu';
    if (/HAFTA/.test(u)) return 'hafta'; if (/SAAT|SÜRE/.test(u)) return 'saat'; if (/^AY(LAR)?$/.test(u)) return 'ay';
    if (/TARİH/.test(u)) return 'tarih'; if (/SONUÇ|AÇIKLAMA/.test(u)) return 'sonuc'; if (/^SIRA/.test(u)) return 'sira';
    return '';
  }
  function basliklar(tr) { return hucreler(tr).map(function (c) { return { kol: c.kol, span: c.span, anahtar: sutun(duz(c.xml)), yazi: duz(c.xml) }; }); }
  function anahtarKol(bas, kol) { for (var i = 0; i < bas.length; i++) if (kol >= bas[i].kol && kol < bas[i].kol + bas[i].span) return bas[i].anahtar; return ''; }
  var IMZA = /UYGUNDUR|İMZA|ONAY|EĞİTİM ORTAMI|ÖLÇÜT\s*\(|OKUL MÜDÜRÜ|DERS ÖĞRETMENİ/;
  var TATIL = /TATİL|BAYRAM/;

  /* ---------- tablo türleri ---------- */
  // Belgedeki doldurulabilir tabloları bulur: [{tur, i (tablo sırası), bas (başlık satırı)}]
  function bul(xml) {
    var out = [];
    ust(xml, 'w:tbl').forEach(function (t, i) {
      if (SATIR_KAT.test(t.xml)) { out.push({ tur: 'katilimci', i: i, bas: 0 }); return; }
      if (SATIR_OGR.test(t.xml)) { out.push({ tur: 'ogrenciListe', i: i, bas: 0 }); return; }
      var rs = satirlar(t.xml), ilk = rs.slice(0, 4).map(function (r) { return UP(duz(r.xml)); });
      var hepsi = UP(duz(t.xml));
      for (var r = 0; r < Math.min(rs.length, 4); r++) {
        var bs = basliklar(rs[r].xml), k = bs.map(function (b) { return b.anahtar; }), u = ilk[r];
        if (k.indexOf('uzun') >= 0) { out.push({ tur: 'bepPlan', i: i, bas: r }); return; }
        if (/GELİŞİM ALANI/.test(u)) { out.push({ tur: 'bepRapor', i: i, bas: r }); return; }
        if (k.indexOf('kod') >= 0 && k.indexOf('sdb') >= 0) { out.push({ tur: 'ek', i: i, bas: r }); return; }
        if (k.indexOf('hafta') >= 0 && (k.indexOf('kazanim') >= 0 || k.indexOf('konu') >= 0)) { out.push({ tur: k.indexOf('ay') >= 0 && bs.length >= 6 ? 'yillik' : 'dyk', i: i, bas: r }); return; }
        if (/^SIRA NO/.test(u) && /AD SOYAD/.test(u)) { out.push({ tur: 'kulupUye', i: i, bas: r }); return; }
        if (/^GÖREV/.test(u) && /AD SOYAD/.test(u)) { out.push({ tur: 'kulupGorev', i: i, bas: r }); return; }
      }
      if (/^KATILIMCI ÖĞRENCİ/.test(ilk[0] || '')) { out.push({ tur: 'kulupSayi', i: i, bas: 0 }); return; }
      if (/ADI SOYADI/.test(hepsi) && /NUMARASI/.test(hepsi) && /SINIFI/.test(hepsi) && rs.length <= 6) out.push({ tur: 'bepOgrenci', i: i, bas: 0 });
    });
    return out;
  }
  function turler(xml) { var t = []; bul(xml).forEach(function (b) { if (t.indexOf(b.tur) < 0) t.push(b.tur); }); return t; }

  /* ---------- haftalar (çerçeveden) ---------- */
  var AYS = ['eylül', 'ekim', 'kasım', 'aralık', 'ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos'];
  function ayAyni(a, b) { return String(a || '').toLocaleLowerCase('tr').trim() === String(b || '').toLocaleLowerCase('tr').trim(); }
  // haftalar: cerceve.oku çıktısı (tatil satırları dahil). kapsam: {tur:'yil'|'donem'|'ay', donem:1|2, ay:'Mart'}
  function donemSiniri(h) {
    for (var i = 0; i < h.length; i++) if (h[i].tatil && /YARIYIL|YARI YIL|SÖMESTR|DÖNEM ARASI|ŞUBAT TATİL|SEMESTER HOLIDAY|SEMESTER BREAK|HALBJAHRESFERIEN/.test(UP(h[i].aciklama))) return i;
    for (var j = 0; j < h.length; j++) if (!h[j].tatil && h[j].hafta > 18) return j;
    return h.length;
  }
  function sec(haftalar, kapsam) {
    var h = (haftalar || []).slice(); kapsam = kapsam || { tur: 'yil' };
    if (kapsam.tur === 'ay') { var ay = kapsam.ay; return h.filter(function (w) { return ayAyni(w.ay, ay); }); }
    if (kapsam.tur === 'donem') { var s = donemSiniri(h); h = +kapsam.donem === 2 ? h.slice(s) : h.slice(0, s); }
    while (h.length && h[0].tatil) h.shift(); while (h.length && h[h.length - 1].tatil && kapsam.tur !== 'yil') h.pop();
    return h;
  }
  // Yalnız kodlu ana kazanım: a) b) c) süreç bileşenleri tabloya yazılmaz (Türkçe çerçevesinde DYK raporu 10 sayfaya çıkıyordu)
  function kazanimSatir(w) {
    var k = C.kazanimAna ? C.kazanimAna(w.kazanimHam) : C.kazanimBol(w.kazanimHam);
    return k.length ? k.map(function (x) { return (x.kod ? x.kod + '. ' : '') + x.metin; }).join('\n') : String(w.kazanimHam || '').trim();
  }
  // BEP uzun dönemli amaç (eski bepLong): haftanın konuları + kazanımın fiili ("Güneş'in Yapısı'nı açıklar"); konu yoksa ünite, o da yoksa kazanımlar
  function bepKonular(konu) {
    // Türkçe çerçevesinde konu sütununda kazanım kodları ve a) b) maddeleri var: bunlar konu sayılmaz
    var t = String(konu || '').replace(/\r/g, '').split('\n').filter(function (l) { l = bosluk(l); return !/^\(?[a-zçğıöşü][).]\s/.test(l) && !/^[A-ZÇĞİÖŞÜ]{1,4}(?:\.[A-ZÇĞİÖŞÜ]{1,4})*\.\d+\.\d+/.test(l); }).join('\n');
    if (!bosluk(t) || /^D\d+\./.test(bosluk(t)) || /Okuryazar/.test(t)) return [];
    return t.replace(/([a-zçğıöşü])([A-ZÇĞİÖŞÜ])/g, '$1|$2').split(/\||\n|;/).map(bosluk).filter(Boolean);
  }
  function bepBelirtme(s) {
    var t = bosluk(s).replace(/[.:;*†\s]+$/, ''); if (!t) return ''; // çerçevedeki dipnot yıldızı: "GÜVENLİĞİ*'i" → "GÜVENLİĞİ'ni"
    var p = t.split(' '), kok = p[p.length - 1].replace(/['’].*$/, ''), sesli = kok.toLocaleLowerCase('tr').match(/[aeıioöuü]/g) || ['e'];
    var uyum = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[sesli[sesli.length - 1]] || 'i';
    p[p.length - 1] = kok + "'" + (/[aeıioöuüAEIİOÖUÜ]$/.test(kok) ? 'n' : '') + uyum; return p.join(' ');
  }
  var FIIL = [['tanımlayabil', 'tanımlar'], ['açıklayabil', 'açıklar'], ['karşılaştırabil', 'karşılaştırır'], ['sınıflandırabil', 'sınıflandırır'], ['gruplandırabil', 'gruplandırır'], ['ayrıştırabil', 'ayrıştırır'],
    ['oluşturabil', 'oluşturur'], ['tasarlayabil', 'tasarlar'], ['çözümleyebil', 'çözümler'], ['sorgulayabil', 'sorgular'], ['tartışabil', 'tartışır'], ['gözlemleyebil', 'gözlemler'],
    ['yapılandırabil', 'yapılandırır'], ['yansıtabil', 'yansıtır'], ['ölçebil', 'ölçer'], ['çizebil', 'çizer'], ['çözebil', 'çözer'], ['kaydedebil', 'kaydeder'], ['gözlem yap', 'gözlemler'], ['deney', 'deneyle gösterir'], ['modelle', 'modelle gösterir'], ['ilişkilendir', 'ilişkilendirir'], ['araştır', 'araştırır'],
    ['tahmin', 'tahmin eder'], ['fark ed', 'fark eder'], ['keşfed', 'keşfeder'], ['inceley', 'inceler'], ['analiz', 'analiz eder'], ['ayırt', 'ayırt eder'], ['örnek ver', 'örnek verir'], ['ifade ed', 'ifade eder'], ['kullan', 'kullanır'], ['akıl yürüt', 'açıklar'], ['çıkarım', 'açıklar'], ['toplayabil', 'öğrenir'],
    ['açıklar', 'açıklar'], ['tanımlar', 'tanımlar'], ['karşılaştırır', 'karşılaştırır'], ['sınıflandırır', 'sınıflandırır'], ['gözlemler', 'gözlemler'], ['hesaplar', 'hesaplar'], ['çözer', 'çözer'], ['yorumlar', 'yorumlar'], ['tasarlar', 'tasarlar']];
  function bepFiil(k) { var t = String(k || '').toLocaleLowerCase('tr'); for (var i = 0; i < FIIL.length; i++) if (t.indexOf(FIIL[i][0]) >= 0) return FIIL[i][1]; return 'öğrenir'; }
  function bepUzun(w) {
    var ks = (C.kazanimAna ? C.kazanimAna(w.kazanimHam).filter(function (x) { return x.kod; }) : C.kazanimBol(w.kazanimHam)), konular = bepKonular(w.konu);
    if (!konular.length) { var u = bosluk(w.unite).replace(/^\d+\s*\.\s*(ÜNİTE|ünite|TEMA|Tema)\s*:?\s*/, ''); if (u) konular = [u]; }
    if (!konular.length) return kazanimSatir(w);
    return konular.map(function (t, i) { var k = ks[Math.min(i, Math.max(ks.length - 1, 0))]; return bepBelirtme(t) + ' ' + bepFiil(k ? k.metin : w.kazanimHam); }).join('\n');
  }
  function tatilTarih(a) { var m = /(\d{1,2}\s*[–-]\s*\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+|\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s*[–-]\s*\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+)/.exec(String(a || '')); return m ? m[1] : ''; }
  function ekKod(w) { var m = /Ek açıklama kodu:\s*(\d+\s*-\s*\d+)/i.exec(w.gun || ''); return m ? m[1].replace(/\s+/g, '') : ''; }
  // BEP raporu gelişim alanları: ünite başlığı + o ünitenin kazanımları (tekrarsız)
  function hedefler(haftalar, donem) {
    // Bir haftada iki ünite olabilir ("4. ÜNİTE: ... 5. ÜNİTE: ..."): kazanım, kodundaki ünite numarasıyla (FB.5.<ünite>.x.x) eşlenir
    var h = sec(haftalar, donem ? { tur: 'donem', donem: donem } : { tur: 'yil' }).filter(function (w) { return !w.tatil; }), sira = [], grup = {}, gor = {}, son = '';
    h.forEach(function (w) {
      var us = bosluk(w.unite).split(/(?=\b\d+\s*\.\s*(?:ÜNİTE|ünite|TEMA|Tema))/).map(bosluk).filter(Boolean);
      if (!us.length && son) us = [son];
      us.forEach(function (u) { if (!grup[u]) { grup[u] = []; sira.push(u); } });
      C.kazanimBol(w.kazanimHam).forEach(function (k) {
        if (gor[k.kod]) return; gor[k.kod] = 1;
        var no = k.kod.split('.')[2], u = us.filter(function (x) { return new RegExp('^' + no + '\\s*\\.').test(x); })[0] || us[us.length - 1] || '';
        if (!grup[u]) { grup[u] = []; sira.push(u); } grup[u].push({ metin: k.kod + '. ' + (C.anaMetin ? C.anaMetin(k.metin) : k.metin), baslik: false });
      });
      if (us.length) son = us[us.length - 1];
    });
    var out = []; sira.forEach(function (u) { if (!grup[u].length) return; if (u) out.push({ metin: u, baslik: true }); out = out.concat(grup[u]); }); // kazanımı olmayan ünite başlığı düşer
    return out;
  }

  /* ---------- hafta tabloları: yıllık, DYK, BEP planı, ek açıklama ---------- */
  var IZIN = { yillik: ['ay', 'hafta', 'saat', 'unite', 'konu', 'unitekonu', 'kazanim', 'surec', 'kanit', 'gun', 'sira'],
    dyk: ['ay', 'hafta', 'tarih', 'saat', 'unite', 'konu', 'unitekonu', 'kazanim', 'sonuc', 'sira'],
    bepPlan: ['ay', 'hafta', 'uzun', 'kisa', 'olcut', 'sira'],
    ek: ['kod', 'hafta', 'unitekonu', 'sdb', 'deger', 'okuryazarlik', 'fark', 'diger'] };
  var BUYUKLUK = ['ay', 'unite', 'konu', 'unitekonu', 'aciklama'];
  function buyukMu(s) { s = bosluk(s); var h = s.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, ''); return h.length >= 2 && s === UP(s); }
  // Örnek hücre "1.HAFTA" -> sıra; "1. Hafta:14–18 Eylül" -> yıl haftası + tarih; "14-20 Eylül" -> tarih
  function haftaYazi(ornek, w, sira) {
    var o = bosluk(ornek), tarih = w.tatil ? tatilTarih(w.aciklama) : w.tarih;
    if (/hafta\s*:/i.test(o)) return w.tatil ? tarih : w.hafta + '. Hafta:' + tarih;
    if (/hafta/i.test(o)) { var m = /^(\d+)(\s*\.\s*)(.*)$/.exec(o); return m ? sira + m[2] + m[3] : sira + '. HAFTA'; }
    if (/^\d{1,2}\s*[-–]|\d\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s*[-–]/.test(o)) return tarih;
    if (/^\d+$/.test(o)) return String(w.tatil ? '' : w.hafta);
    return w.tatil ? tarih : (w.hafta ? w.hafta + '. Hafta' + (w.tarih ? ': ' + w.tarih : '') : w.tarih);
  }
  function deger(an, w, ctx, ornek) {
    var v;
    switch (an) {
      case 'ay': v = w.ay; break; case 'hafta': v = haftaYazi(ornek, w, ctx.sira); break; case 'tarih': v = w.tatil ? tatilTarih(w.aciklama) : w.tarih; break;
      case 'saat': v = ctx.tur === 'dyk' ? '2' : w.saat; break; case 'unite': v = w.unite; break; case 'konu': v = w.konu || (ctx.tur === 'dyk' ? w.unite : ''); break;
      case 'unitekonu': v = [w.unite, w.konu].filter(Boolean).join('\n'); break;
      case 'kazanim': v = kazanimSatir(w); break; case 'uzun': v = bepUzun(w); break; case 'kisa': v = kazanimSatir(w); break;
      case 'surec': v = w.surecHam; break; case 'kanit': v = w.kanit; break; case 'gun': v = w.gun; break;
      case 'olcut': v = ctx.sira % 2 ? '4/5 80%' : '5/5 100%'; break; case 'sira': v = String(ctx.sira); break;
      case 'kod': v = ekKod(w) || (ctx.sinif ? ctx.sinif + '-' + (w.hafta < 10 ? '0' : '') + w.hafta : String(w.hafta)); break;
      case 'sdb': v = w.sdb; break; case 'deger': v = w.deger; break; case 'okuryazarlik': v = w.okuryazarlik; break; case 'fark': v = w.fark; break;
      case 'diger': v = ''; break; case 'sonuc': v = ctx.rapor ? 'İşlendi' : ''; break; default: return undefined;
    }
    v = String(v == null ? '' : v).replace(/\r/g, '').trim();
    if (BUYUKLUK.indexOf(an) >= 0 && buyukMu(ornek)) v = UP(v);
    else if (an === 'ay' && bosluk(ornek) && !buyukMu(ornek) && buyukMu(v)) v = v.charAt(0) + v.slice(1).toLocaleLowerCase('tr'); // taslak "Eylül", çerçeve "EYLÜL"
    return v;
  }
  // Bir hafta tablosunun yapısı: başlık, veri satırları aralığı, normal ve tatil örnek satırı
  function yapi(tbl, basSatir) {
    var rs = satirlar(tbl), bs = basliklar(rs[basSatir].xml), bas = basSatir + 1;
    while (bas < rs.length && /<w:vMerge\/>|<w:vMerge w:val="continue"\/>/.test(rs[bas].xml) && !/\d/.test(duz(rs[bas].xml))) bas++;
    var son = bas, normal = null, tatil = null, gen = bs.reduce(function (t, b) { return Math.max(t, b.kol + b.span); }, 0);
    for (var i = bas; i < rs.length; i++) {
      var u = UP(duz(rs[i].xml)), cs = hucreler(rs[i].xml);
      if (IMZA.test(u) && !TATIL.test(u) && cs.length < bs.length - 1) break;
      var tat = TATIL.test(u) && (cs.length < Math.max(3, bs.length - 1) || cs.some(function (c) { return c.span > 2; }));
      if (!tat && cs.length < Math.min(3, bs.length)) break;
      if (tat && !tatil) tatil = rs[i].xml; else if (!tat && !normal) normal = rs[i].xml;
      son = i + 1;
    }
    return { rs: rs, bs: bs, bas: bas, son: son, normal: normal, tatil: tatil, gen: gen };
  }
  function haftaSatiri(Y, w, ctx) {
    var ornek = w.tatil && Y.tatil ? Y.tatil : Y.normal, cs = hucreler(ornek), dg = {}, izin = IZIN[ctx.tur];
    var aciklamaYazildi = false, rpr = {};
    cs.forEach(function (c, i) {
      var an = anahtarKol(Y.bs, c.kol), yazi = metin(c.xml);
      if (i === cs.length - 1 && !an && /^\d+$/.test(bosluk(yazi))) an = 'sira';
      if (!an || izin.indexOf(an) < 0) { if (w.tatil && ornek === Y.normal && i > 0) dg[i] = ''; return; }
      if (w.tatil) {
        if (c.span > 2 && !aciklamaYazildi) { aciklamaYazildi = true; dg[i] = tatilYazi(w, yazi, ctx.tur); return; } // satırı kaplayan hücre
        if (an === 'ay' || an === 'sira' || an === 'hafta' || an === 'tarih') { dg[i] = deger(an, w, ctx, yazi); return; }
        if (!aciklamaYazildi) { aciklamaYazildi = true; dg[i] = tatilYazi(w, yazi, ctx.tur); } else dg[i] = '';
        return;
      }
      dg[i] = deger(an, w, ctx, yazi);
    });
    if (w.tatil && !aciklamaYazildi) { // tek hücreli (tüm satırı kaplayan) tatil satırı
      for (var j = 0; j < cs.length; j++) if (dg[j] === undefined || cs[j].span > 2) { dg[j] = tatilYazi(w, metin(cs[j].xml), ctx.tur); break; }
    }
    return satirYaz(ornek, dg, rpr);
  }
  // Tatil yazısı çerçeveden (satır sonları korunur). Yıllık plan çerçevenin aynası: yazı olduğu gibi; diğerlerinde taslağın büyük/küçük harf biçimi.
  function tatilYazi(w, ornek, tur) {
    var a = String(w.aciklama || '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim() || 'Tatil';
    if (/^tatil haftası$/i.test(bosluk(ornek)) && a.length > 60) a = 'Tatil Haftası';
    return tur !== 'yillik' && buyukMu(ornek) ? UP(a) : a;
  }

  /* ---------- BEP raporu: gelişim alanı + ✓ ---------- */
  // hedefler: [{metin, baslik, durum: 1 başarılı | 2 gelişti | 3 başarısız | 0, aciklama}]
  function bepRapor(tbl, basSatir, hedef) {
    var rs = satirlar(tbl), bas = basSatir + 1, son = bas, ornek = null, isaretRpr = null;
    for (var i = bas; i < rs.length; i++) {
      if (hucreler(rs[i].xml).length < 4) break; son = i + 1; if (!ornek) ornek = rs[i].xml;
      if (isaretRpr == null) hucreler(rs[i].xml).forEach(function (c, k) { if (k >= 1 && k <= 3 && /✓|✔|X/.test(duz(c.xml)) && isaretRpr == null) isaretRpr = hucreRpr(c.xml); });
    }
    if (!ornek || !hedef.length) return { xml: tbl, adet: 0 };
    var yeni = hedef.map(function (h) {
      var dg = { 0: h.metin }, op = {}, n = hucreler(ornek).length;
      for (var k = 1; k <= 3 && k < n; k++) { dg[k] = !h.baslik && +h.durum === k ? '✓' : ''; if (isaretRpr) op[k] = isaretRpr; }
      if (n > 4) dg[4] = h.aciklama || '';
      return satirYaz(ornek, dg, op);
    }).join('');
    return { xml: tabloSatirDegistir(tbl, bas, son, yeni), adet: hedef.length };
  }
  /* ---------- etiket-değer tabloları ---------- */
  function etiketYaz(tbl, eslem) { // eslem: {'ADI SOYADI': 'x'} -> ilk hücresi bu etiket olan satırın 2. hücresi
    var adet = 0;
    satirlar(tbl).slice().reverse().forEach(function (r) {
      var cs = hucreler(r.xml); if (cs.length < 2) return; var et = UP(duz(cs[0].xml)).replace(/[:\s]+$/, '');
      Object.keys(eslem).forEach(function (k) { if (et === k && eslem[k] != null) { var d = {}; d[1] = eslem[k]; tbl = tbl.slice(0, r.start) + satirYaz(r.xml, d) + tbl.slice(r.end); adet++; } });
    });
    return { xml: tbl, adet: adet };
  }
  /* ---------- kulüp ---------- */
  var ROLLER = ['Başkan Yardımcısı', 'Başkan', 'Sekreter', 'Sayman', 'Yönetim Kurulu', 'Denetim Kurulu', 'Yazı İnceleme Komisyonu', 'Pano Hazırlama Komisyonu'];
  function rolBul(et) { et = bosluk(et); for (var i = 0; i < ROLLER.length; i++) if (UP(et).indexOf(UP(ROLLER[i])) === 0) return ROLLER[i]; return et; }
  // gorevler: {'Başkan': [{sinif, no, ad}], ...}
  function kulupGorev(tbl, basSatir, gorevler) {
    var rs = satirlar(tbl), bs = hucreler(rs[basSatir].xml).map(function (c) { return UP(duz(c.xml)); }), adet = 0;
    var kS = bs.findIndex(function (t) { return /SINIF/.test(t); }), kA = bs.findIndex(function (t) { return /AD/.test(t) && /SOYAD/.test(t); });
    for (var i = rs.length - 1; i > basSatir; i--) {
      var cs = hucreler(rs[i].xml); if (cs.length < 2) continue;
      var kisi = gorevler[rolBul(duz(cs[0].xml))]; if (!kisi || !kisi.length) continue;
      var d = {}; if (kS >= 0) d[kS] = kisi.map(function (o) { return o.sinif || ''; }).join('\n'); if (kA >= 0) d[kA] = kisi.map(function (o) { return o.ad || ''; }).join('\n');
      tbl = tbl.slice(0, rs[i].start) + satirYaz(rs[i].xml, d) + tbl.slice(rs[i].end); adet++;
    }
    return { xml: tbl, adet: adet };
  }
  function kulupUye(tbl, basSatir, uyeler) {
    var rs = satirlar(tbl), bs = hucreler(rs[basSatir].xml).map(function (c) { return UP(duz(c.xml)); });
    var k = { sira: bs.findIndex(function (t) { return /^SIRA/.test(t); }), sinif: bs.findIndex(function (t) { return /SINIF/.test(t); }), no: bs.findIndex(function (t) { return /NO/.test(t) && !/^SIRA/.test(t); }), ad: bs.findIndex(function (t) { return /AD/.test(t) && /SOYAD/.test(t); }) };
    var veri = rs.slice(basSatir + 1); if (!veri.length || !uyeler.length) return { xml: tbl, adet: 0 };
    var ornek = veri[veri.length - 1].xml, n = Math.max(veri.length, uyeler.length), yeni = '';
    for (var i = 0; i < n; i++) {
      var u = uyeler[i], d = {};
      if (k.sira >= 0) d[k.sira] = String(i + 1);
      if (k.sinif >= 0) d[k.sinif] = u ? u.sinif || '' : ''; if (k.no >= 0) d[k.no] = u ? String(u.no || '') : ''; if (k.ad >= 0) d[k.ad] = u ? u.ad || '' : '';
      yeni += satirYaz(i < veri.length ? veri[i].xml : ornek, d);
    }
    return { xml: tabloSatirDegistir(tbl, basSatir + 1, rs.length, yeni), adet: uyeler.length };
  }

  /* ---------- satır işaretli tablolar: ŞÖK katılımcıları ve öğrenci değerlendirme tabloları ----------
     Taslakta çoğaltılacak satırlar {{SATIR_...}} işaretlidir (yönetici işaretler):
       katılımcı: {{SATIR_KATILIMCI}} / {{SATIR_KATILIMCI_BUYUK}} (ad), {{SATIR_GOREV}} (branş + Öğretmeni)
       öğrenci:   {{SATIR_OGRNO}}, {{SATIR_OGRAD}} / {{SATIR_OGRAD_BUYUK}}
     İşaretsiz satırlar (müdür yardımcısı, sınıf öğretmeni, rehber öğretmen...) yerinde kalır. */
  var SATIR_KAT = /\{\{SATIR_KATILIMCI(?:_BUYUK)?\}\}/, SATIR_OGR = /\{\{SATIR_OGRAD(?:_BUYUK)?\}\}/;
  function satirIsaretDoldur(tr, d) {
    return temizle(tr.replace(/\{\{SATIR_([A-Z]+?)(_BUYUK)?\}\}/g, function (s, k, b) { var v = d[k] == null ? '' : String(d[k]); return enc(b ? UP(v) : v); }));
  }
  function gorevYazi(brans) { var g = bosluk(brans); return !g || /öğretmen|müdür|rehber|b\.\s*ö\.?$/i.test(g) ? g : g + ' Öğretmeni'; }
  var adNorm = function (s) { return bosluk(s).toLocaleLowerCase('tr'); };
  // Katılımcı tablosu: işaretli satırların yerine (ilk işaretli satırın olduğu yere) her katılımcı için bir satır
  function katilimciTablo(tbl, kisiler) {
    var rs = satirlar(tbl), ornek = null, out = '', son = 0, ilk = true;
    rs.forEach(function (r) { if (SATIR_KAT.test(r.xml) && !ornek) ornek = r.xml; });
    if (!ornek) return { xml: tbl, adet: 0 };
    var yeni = kisiler.map(function (k) { return satirIsaretDoldur(ornek, { KATILIMCI: k.ad, GOREV: gorevYazi(k.brans) }); }).join('');
    rs.forEach(function (r) { out += tbl.slice(son, r.start); if (SATIR_KAT.test(r.xml)) { if (ilk) out += yeni; ilk = false; } else out += r.xml; son = r.end; });
    return { xml: out + tbl.slice(son), adet: kisiler.length };
  }
  // Öğrenci tabloları (birkaç sayfaya bölünmüş olabilir): taslaktaki satır sayısı kadar sırayla, artan son tabloya.
  // Öğrencisi kalmayan satırların bütün hücreleri boşalır (taslaktaki örnek değerlendirme yazıları başkasına yazılmaz).
  /* Taslakta öğrenci tablosu sayfa sayfa birkaç kopyadır (her biri başlıklı, sabit satırlı). Öğrenci sayısı az olunca boş satırlar ve
     boş kopyalar kalıyor, PDF'te bir tablonun hemen altında ikinci başlık çıkıyordu. Artık bütün öğrenciler İLK tabloya birer satır yazılır,
     diğer kopyalar silinir; ilk öğrenci satırından önceki satırlar (başlık, sınıf/tarih, sütun adları) "her sayfada tekrarla" olur,
     öğrenci satırı sayfa arasında bölünmez. Öğrenci yoksa eski davranış (taslaktaki satırlar boş). */
  function trOzellik(tr, ek) {
    if (/<w:trPr\/>/.test(tr)) return tr.replace('<w:trPr/>', '<w:trPr>' + ek + '</w:trPr>');
    var m = /<w:trPr>([\s\S]*?)<\/w:trPr>/.exec(tr);
    if (!m) return tr.replace(/^(<w:tr\b[^>]*>)((?:<w:tblPrEx>[\s\S]*?<\/w:tblPrEx>)?)/, '$1$2<w:trPr>' + ek + '</w:trPr>');
    var ic = m[1], ad = /<w:(\w+)/.exec(ek)[1]; if (ic.indexOf('<w:' + ad) >= 0) return tr;
    var k = ic.search(ad === 'cantSplit' ? /<w:(trHeight|tblHeader|tblCellSpacing|jc|hidden)\b/ : /<w:(tblCellSpacing|jc|hidden)\b/);
    var yeni = k >= 0 ? ic.slice(0, k) + ek + ic.slice(k) : ic + ek;
    return tr.replace(m[0], '<w:trPr>' + yeni + '</w:trPr>');
  }
  function ogrenciTablolari(tbls, ogrenciler) {
    if (ogrenciler.length) {
      var ilkI = -1; tbls.forEach(function (t, i) { if (ilkI < 0 && SATIR_OGR.test(t)) ilkI = i; });
      if (ilkI >= 0) {
        var tb = tbls[ilkI], rs0 = satirlar(tb), orn = rs0.filter(function (r) { return SATIR_OGR.test(r.xml); }).map(function (r) { return r.xml; });
        var yeni0 = ogrenciler.map(function (o, j) { return trOzellik(satirIsaretDoldur(orn[j % orn.length], { OGRNO: o.no, OGRAD: o.ad }), '<w:cantSplit/>'); }).join('');
        var x0 = '', son0 = 0, ilk0 = true, once = true;
        rs0.forEach(function (r) {
          x0 += tb.slice(son0, r.start);
          if (SATIR_OGR.test(r.xml)) { if (ilk0) x0 += yeni0; ilk0 = false; once = false; }
          else x0 += once ? trOzellik(r.xml, '<w:tblHeader/>') : r.xml;
          son0 = r.end;
        });
        return { xmller: tbls.map(function (t, i) { return i === ilkI ? x0 + tb.slice(son0) : SATIR_OGR.test(t) ? '' : t; }), adet: ogrenciler.length };
      }
    }
    var k = 0, out = [];
    tbls.forEach(function (tbl, ti) {
      var rs = satirlar(tbl), ornek = rs.filter(function (r) { return SATIR_OGR.test(r.xml); }).map(function (r) { return r.xml; });
      if (!ornek.length) { out.push(tbl); return; }
      var kap = ti === tbls.length - 1 ? Math.max(ornek.length, ogrenciler.length - k) : ornek.length, yeni = '';
      for (var j = 0; j < kap; j++) {
        var o = ogrenciler[k + j], tr = ornek[j % ornek.length];
        if (o) yeni += satirIsaretDoldur(tr, { OGRNO: o.no, OGRAD: o.ad });
        else { var bos = {}; hucreler(tr).forEach(function (c, i) { bos[i] = ''; }); yeni += satirYaz(tr, bos); }
      }
      k += Math.min(kap, Math.max(ogrenciler.length - k, 0));
      var x = '', son = 0, ilk = true;
      rs.forEach(function (r) { x += tbl.slice(son, r.start); if (SATIR_OGR.test(r.xml)) { if (ilk) x += yeni; ilk = false; } else x += r.xml; son = r.end; });
      out.push(x + tbl.slice(son));
    });
    return { xmller: out, adet: k };
  }

  /* ---------- hepsini doldur ---------- */
  // veri: {haftalar, sinif:'5', kapsam:{tur,donem,ay}, rapor:bool, bep:{hedefler, ogrenciler:[{ad,sinif,no}]}, kulup:{gorevler, uyeler}}
  function doldur(xml, veri) {
    veri = veri || {}; var bulunan = bul(xml), tablolar = ust(xml, 'w:tbl'), yeni = {}, rapor = [], uyari = [];
    var haftalar = veri.haftalar || [];
    if (!haftalar.length && bulunan.some(function (b) { return /^(yillik|dyk|bepPlan|ek)$/.test(b.tur); })) uyari.push('Çerçeve haftaları yok: hafta tabloları taslaktaki gibi kaldı.');
    // yıllık: birden çok tablo (sayfa sayfa) -> taslaktaki satır sayıları kadar sırayla, artan son tabloya
    function dagit(tur, liste, ctxTaban) {
      var bs = bulunan.filter(function (b) { return b.tur === tur; }); if (!bs.length) return;
      if (!liste.length) { uyari.push((tur === 'ek' ? 'Ek açıklama tablosu' : 'Hafta tablosu') + ' için çerçevede uygun hafta yok; taslaktaki gibi kaldı.'); return; }
      var Ys = bs.map(function (b) { return yapi(tablolar[b.i].xml, b.bas); }).filter(function (Y, i) { if (!Y.normal) uyari.push((tur === 'ek' ? 'Ek açıklama' : 'Hafta') + ' tablosunda örnek satır bulunamadı (' + (bs[i].i + 1) + '. tablo).'); return !!Y.normal; });
      if (!Ys.length) return;
      var k = 0, sira = 0;
      Ys.forEach(function (Y, ti) {
        var kap = ti === Ys.length - 1 ? liste.length - k : Math.max(Y.son - Y.bas, 0), parca = liste.slice(k, k + kap); k += parca.length;
        var xmlS = parca.map(function (w) { sira++; return haftaSatiri(Y, w, Object.assign({ sira: sira }, ctxTaban)); }).join('');
        var bi = bs[ti].i; yeni[bi] = tabloSatirDegistir(tablolar[bi].xml, Y.bas, Y.son, xmlS);
      });
      rapor.push({ tur: tur, satir: liste.length, tablo: Ys.length });
    }
    if (haftalar.length) {
      var ekVar = bulunan.some(function (b) { return b.tur === 'ek'; });
      dagit('yillik', sec(haftalar, { tur: 'yil' }), { tur: 'yillik', ekVar: ekVar, sinif: veri.sinif });
      var ekler = haftalar.filter(function (w) { return !w.tatil && ekKod(w); });
      if (!ekler.length) { var on = null; ekler = haftalar.filter(function (w) { if (w.tatil) return false; var y = w.unite && w.unite !== on && (w.sdb || w.deger || w.okuryazarlik || w.fark); if (w.unite) on = w.unite; return y; }); }
      dagit('ek', ekler, { tur: 'ek', sinif: veri.sinif });
      dagit('dyk', sec(haftalar, veri.kapsam || { tur: 'yil' }), { tur: 'dyk', rapor: !!veri.rapor });
      dagit('bepPlan', sec(haftalar, { tur: 'yil' }), { tur: 'bepPlan' });
    }
    bulunan.forEach(function (b) {
      var t = yeni[b.i] || tablolar[b.i].xml, r = null;
      if (b.tur === 'bepRapor') { var hd = (veri.bep && veri.bep.hedefler) || (haftalar.length ? hedefler(haftalar, veri.kapsam && veri.kapsam.donem) : []); if (!hd.length) uyari.push('BEP gelişim alanları için kazanım yok.'); r = bepRapor(t, b.bas, hd); }
      else if (b.tur === 'bepOgrenci') { var og = (veri.bep && veri.bep.ogrenciler) || []; if (og.length) r = etiketYaz(t, { 'ADI SOYADI': og.map(function (o) { return o.ad; }).join(', '), 'SINIFI': og.map(function (o) { return String(o.sinif || '').replace('/', ''); }).join('-'), 'NUMARASI': og.map(function (o) { return o.no; }).join('-') }); else uyari.push('BEP öğrenci tablosu için öğrenci seçilmedi.'); }
      else if (b.tur === 'kulupGorev') { var g = (veri.kulup && veri.kulup.gorevler) || {}; if (Object.keys(g).some(function (k) { return (g[k] || []).length; })) r = kulupGorev(t, b.bas, g); else uyari.push('Kulüp görev tablosu boş kaldı (görev seçilmedi).'); }
      else if (b.tur === 'kulupUye') { var u = (veri.kulup && veri.kulup.uyeler) || []; if (u.length) r = kulupUye(t, b.bas, u); else uyari.push('Kulüp üye tablosu boş kaldı (üye eklenmedi).'); }
      else if (b.tur === 'kulupSayi') { var us = (veri.kulup && veri.kulup.uyeler) || []; if (us.length) { var rs = satirlar(t), cs = hucreler(rs[0].xml), d = {}; if (cs.length > 1) { d[1] = String(us.length); t = t.slice(0, rs[0].start) + satirYaz(rs[0].xml, d) + t.slice(rs[0].end); r = { xml: t, adet: 1 }; } } }
      else if (b.tur === 'katilimci') {
        var har = (veri.haric || []).map(adNorm).filter(Boolean), kis = (veri.katilimcilar || []).filter(function (x) { return x && x.ad && har.indexOf(adNorm(x.ad)) < 0; });
        if (!kis.length) uyari.push('Katılımcı tablosu: listede (sabit satırlardakiler dışında) kimse yok; o satırlar boş kaldı.');
        r = katilimciTablo(t, kis); r.adet = r.adet || 0;
      }
      if (r) { yeni[b.i] = r.xml; if (r.adet) rapor.push({ tur: b.tur, satir: r.adet }); }
    });
    var obs = bulunan.filter(function (b) { return b.tur === 'ogrenciListe'; });
    if (obs.length) {
      var og = veri.ogrenciler || [], ro = ogrenciTablolari(obs.map(function (b) { return yeni[b.i] || tablolar[b.i].xml; }), og);
      obs.forEach(function (b, j) { yeni[b.i] = ro.xmller[j]; });
      if (og.length) rapor.push({ tur: 'ogrenciListe', satir: ro.adet, tablo: obs.length }); else uyari.push('Öğrenci tablosu: şubede öğrenci bulunamadı; satırlar boş kaldı.');
    }
    var out = xml, ks = Object.keys(yeni).map(Number).sort(function (a, b) { return b - a; });
    ks.forEach(function (i) { out = out.slice(0, tablolar[i].start) + yeni[i] + out.slice(tablolar[i].end); });
    return { xml: out, rapor: rapor, uyari: uyari, turler: bulunan.map(function (b) { return b.tur; }) };
  }

  var API = { ust: ust, metin: metin, hucreler: hucreler, satirlar: satirlar, hucreYaz: hucreYaz, satirYaz: satirYaz, sutun: sutun, bul: bul, turler: turler,
    sec: sec, hedefler: hedefler, bepUzun: bepUzun, tatilTarih: tatilTarih, donemSiniri: donemSiniri, kazanimSatir: kazanimSatir, haftaYazi: haftaYazi, ROLLER: ROLLER, doldur: doldur, AYS: AYS };
  if (nodeda && module.exports) module.exports = API; else root.FEN = Object.assign(root.FEN || {}, { tablo: API });
})(typeof window !== 'undefined' ? window : globalThis);
