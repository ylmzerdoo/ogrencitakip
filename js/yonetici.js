/* Yönetici ekranlarının saf mantığı (FEN.yonetici): okul/öğretmen gruplama, branş öğretmenleri, çerçeve özeti.
   Veritabanına dokunmaz; test/yonetici.test.html ile denenir. */
(function (root) {
  'use strict';
  function tr(a, b) { return String(a || '').localeCompare(String(b || ''), 'tr', { numeric: true }); }
  function subeSay(branches, tid) {
    var g = {}; (branches || []).forEach(function (b) { if (b.teacher_id === tid && b.branch_name) g[String(b.grade) + '|' + String(b.branch_name).trim()] = 1; });
    return Object.keys(g).length;
  }
  // Okullar, her birinin öğretmenleriyle (okulsuz öğretmenler "Okul yok" grubunda). Sıra: kendi okulun önce, sonra ada göre.
  function grupla(schools, teachers, branches, benimOkul) {
    var harita = {}, out = [];
    (schools || []).forEach(function (s) { harita[s.id] = { okul: s, ogretmenler: [] }; out.push(harita[s.id]); });
    var yok = { okul: { id: '', name: 'Okul yok' }, ogretmenler: [] };
    (teachers || []).forEach(function (t) {
      var g = harita[t.school_id] || yok;
      g.ogretmenler.push(Object.assign({}, t, { sube: subeSay(branches, t.id) }));
    });
    if (yok.ogretmenler.length) out.push(yok);
    out.forEach(function (g) { g.ogretmenler.sort(function (a, b) { return (b.is_admin ? 1 : 0) - (a.is_admin ? 1 : 0) || tr(a.full_name, b.full_name); }); });
    return out.sort(function (a, b) {
      if (!a.okul.id !== !b.okul.id) return a.okul.id ? -1 : 1;
      if (benimOkul && (a.okul.id === benimOkul) !== (b.okul.id === benimOkul)) return a.okul.id === benimOkul ? -1 : 1;
      return tr(a.okul.name, b.okul.name);
    });
  }
  // Bir branşın öğretmenleri (subject serbest yazı: dersBul ile ders kimliğine çevrilir)
  function bransOgretmenleri(teachers, dersId, dersBul) {
    return (teachers || []).filter(function (t) { return (dersBul ? dersBul(t.subject) : t.subject) === dersId; })
      .sort(function (a, b) { return tr(a.full_name, b.full_name); });
  }
  // Her branşta kaç öğretmen var: { dersId: n }; tanınmayan branşlar 'diger'
  function bransSayilari(teachers, dersBul) {
    var n = {}; (teachers || []).forEach(function (t) { var d = (dersBul && dersBul(t.subject)) || 'diger'; n[d] = (n[d] || 0) + 1; });
    return n;
  }
  // Çerçeve kitabının sınıf sayfaları: [{sinif, sayfa, hafta, tatil, kazanimli}] (sayfaBul ve cerceve.oku dışarıdan)
  function cerceveOzet(sheets, sayfaBul, cerceveOku, kazanimBol, siniflar) {
    return (siniflar || ['5', '6', '7', '8']).map(function (s) {
      var ad = sayfaBul(sheets, s); if (!ad) return { sinif: s, sayfa: '', hafta: 0, tatil: 0, kazanimli: 0 };
      var w = cerceveOku(sheets[ad]), h = w.filter(function (x) { return !x.tatil; });
      return { sinif: s, sayfa: ad, hafta: h.length, tatil: w.length - h.length, kazanimli: h.filter(function (x) { return kazanimBol(x.kazanimHam).length; }).length };
    });
  }
  // Müdür yardımcıları: satır satır, boşlar atılır, büyük harf
  function buyuk(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR'); }
  function yardimcilar(metin) { return String(metin || '').split(/\n|,/).map(buyuk).filter(Boolean).join('\n'); }
  // Eğitim yılı biçimi: 2026-2027
  function yilGecerli(y) { var m = /^(\d{4})\s*[-–\/]\s*(\d{4})$/.exec(String(y || '').trim()); return !!(m && +m[2] === +m[1] + 1); }
  function yilDuzelt(y) { var m = /^(\d{4})\s*[-–\/]\s*(\d{4})$/.exec(String(y || '').trim()); return m ? m[1] + '-' + m[2] : String(y || '').trim(); }

  /* ---------- branş müfredatı (ünite/bölüm, etkinlik ölçekleri, rapor metinleri) ----------
     Yönetici bunları Branşlar > branş sayfasından girer: satırın teacher_id'si yöneticinin, 'brans' sütunu branşın kimliği.
     Öğretmen kendi satırlarını ve branşı tutan yönetici satırlarını görür. 'brans'ı boş eski yönetici satırları yöneticinin kendi branşınındır.
     Sosyal Bilgiler ve İnkılap Tarihi tek branş sayılır (8. sınıf İnkılap). */
  function bransKok(id) { return id === 'inkilap' ? 'sosyal' : (id || ''); }
  function mufredatSuz(satirlar, benId, benDers, adminler, dersBul) {
    var bul = dersBul || function (x) { return x; }, benB = bransKok(bul(benDers)), adm = {};
    // FAZ 7: ÇYDEM programındaki İngilizce öğretmeni 'ingilizce_cydem' müfredatını görür (normal İngilizce ayrı)
    var PT = root.FEN && root.FEN.programTur; if (PT && benB === 'ingilizce' && PT.tur(benDers) === 'cydem') benB = 'ingilizce_cydem';
    (adminler || []).forEach(function (t) { adm[t.id] = bransKok(bul(t.subject)); });
    return (satirlar || []).filter(function (r) {
      var kendi = r.teacher_id === benId; if (!kendi && !(r.teacher_id in adm)) return false;
      if (r.brans) return bransKok(r.brans) === benB;
      return kendi || adm[r.teacher_id] === benB;
    });
  }
  // 'brans' sütunu veritabanında yoksa (KURULUM.sql yeniden çalıştırılmamış) sütunsuz sorgu. q(kolonlar) → Supabase sorgusu
  async function bransliSorgu(q, kolon) {
    var r = await q(kolon + ', brans');
    if (r && r.error && /brans/i.test(r.error.message || '')) { r = await q(kolon); r.bransYok = true; }
    return r;
  }
  // Ölçek Excel'i (eski globalAddActivity): sayfadaki "📋 ... RUBRİK / LİSTESİ / FORMU" başlığından sonraki "Okul No / Adı Soyadı" satırı ölçütlerdir.
  // Dönen: [{ad, criteria, scale_type}] (ad: "Sayfa - Başlık")
  function katla(s) { return String(s || '').toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C'); }
  function olcekTuru(baslik) { var u = katla(baslik); if (/KONTROL|LISTE/.test(u)) return 'var-yok'; if (/FORMU|GOZLEM|\bOZ\b|AKRAN/.test(u)) return 'evet-hayir'; return '1-4'; }
  var OLCUT_DISI = /Okul No|Ad[ıi]\s*Soyad[ıi]|TOPLAM|BA[ŞS]AR[ıi]|De[ğg]erlendiren|Akran/i;
  function olcekOku(sheets) {
    var out = [];
    Object.keys(sheets || {}).forEach(function (sh) {
      var rows = sheets[sh] || [], cur = null, say = 0;
      rows.forEach(function (row) {
        if (!row || row[0] === '' || row[0] == null) return;
        var f = String(row[0]), U = katla(f);
        if (f.indexOf('📋') >= 0 || /RUBRIK|LISTESI|FORMU/.test(U)) { cur = f.replace(/📋/g, '').trim(); return; }
        if (cur && row.some(function (c) { return c && /Okul No|Ad[ıi]\s*Soyad[ıi]/i.test(String(c)); })) {
          var kr = row.filter(function (c) { return c !== '' && c != null && !OLCUT_DISI.test(String(c)); }).map(function (c) { return String(c).trim(); }).filter(Boolean);
          if (kr.length) { out.push({ ad: sh + ' - ' + cur, criteria: kr.slice(0, 40), scale_type: olcekTuru(cur) }); say++; }
          cur = null;
        }
      });
      if (!say) { // başlıksız sayfa: "Adı Soyadı" geçen ilk satırın diğer sütunları
        var bas = rows.filter(function (r) { return r && r.some(function (c) { return /Ad[ıi]\s*Soyad[ıi]/i.test(String(c || '')); }); })[0];
        var kr2 = bas ? bas.filter(function (c) { return c !== '' && c != null && !OLCUT_DISI.test(String(c)) && !/^(S[ıI]RA|NO|PUAN|NOT)\b/i.test(String(c).trim()); }).map(function (c) { return String(c).trim(); }) : [];
        if (kr2.length) out.push({ ad: sh, criteria: kr2.slice(0, 40), scale_type: '1-4' });
      }
    });
    return out;
  }
  /* FAZ 9: yapıştırılan müfredat metni → [{ad, bolumler}] (eski office.js parseUnitPaste).
     "1. ÜNİTE: AD" (ya da "1. TEMA", "ÜNİTE 1 - AD") satırı ünite; altındaki "1. Bölüm", "1) Bölüm", "1.1. Bölüm", "- Bölüm", "• Bölüm" ve numarasız düz satırlar o ünitenin bölümü.
     "5. SINIF" gibi başlık satırları atlanır; ünite gelmeden önceki satırlar yok sayılır. Aynı ad bir kez. */
  function katlaK(s) { return String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/i̇/g, 'i').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g'); }
  function uniteMetniCoz(metin) {
    var out = [], cur = null;
    String(metin || '').split(/\r?\n/).forEach(function (ham) {
      var line = ham.replace(/\t/g, ' ').replace(/\s+/g, ' ').trim(); if (!line) return;
      var f = katlaK(line);
      if (/(^|\s)\d+\s*\.?\s*sinif\b/.test(f) && !/(^|[^a-z])(unite|tema)(?![a-z])/.test(f)) return;
      var m = f.match(/(^|[^a-z])(unite|tema)(?![a-z])/), at = m ? m.index + m[1].length : -1; if (m) m = [m[0], m[2]];
      if (m && at < 16 && (/^\d+/.test(f) || at === 0)) {
        var ad = line.slice(at + m[1].length).replace(/^[\s:\-–\.]*\d*[\s:\-–\.]+/, '').replace(/^[\s:\-–\.]+/, '').trim();
        if (!ad) return;
        cur = out.filter(function (u) { return u.ad === ad; })[0];
        if (!cur) out.push(cur = { ad: ad, bolumler: [] });
        return;
      }
      // numaralı/madde işaretli satır ya da (eski koddan farklı) numarasız düz satır; ":" ile biten başlık ve 150+ karakterlik açıklama satırı atılır
      var s = line.match(/^(?:\d+(?:\.\d+)*\s*[\.\)]|[-•●▪*])\s*(.+)$/), b = s ? s[1].trim() : line;
      if (cur && b && !/:$/.test(b) && b.length <= 150 && cur.bolumler.indexOf(b) < 0) cur.bolumler.push(b);
    });
    return out;
  }
  /* FAZ 6: çerçeve haftalarından ünite → bölüm listesi (sırası korunur). Ünite = ÜNİTE/TEMA sütunu, bölüm = KONU sütununun her satırı
     ("8.1.1. Mevsimlerin Oluşumu" → "Mevsimlerin Oluşumu"). Tatil ve ünitesiz haftalar atlanır; aynı ad bir kez. */
  function cerceveUniteler(haftalar) {
    var U = [], H = [];
    function temiz(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
    function kucuk(s) { return temiz(s).toLocaleLowerCase('tr'); }
    (haftalar || []).forEach(function (w) {
      if (w.tatil) return; var ad = temiz(String(w.unite || '').split(/\n+/).join(' ')); if (!ad) return;
      // FAZ 7: İngilizce (normal/ÇYDEM) konu hücresi "Sub-themes: “a; b; c”" + kelime listeleri: alt temalar bölüm olur, listeler atılır.
      // Diğerlerinde "a) ..." maddeleri, ":" ile biten başlıklar ve 100 karakterden uzun satırlar bölüm sayılmaz.
      var kh = String(w.konu || ''), st = /sub-?themes?\s*:\s*([\s\S]*?)(?:\n|$)/i.exec(kh), konular;
      if (st) konular = st[1].replace(/[“”"«»]/g, '').split(/\s*;\s*/).map(function (k) { k = temiz(k).replace(/[.]+$/, ''); return k ? k.charAt(0).toLocaleUpperCase('tr') + k.slice(1) : ''; }).filter(Boolean);
      else konular = kh.split(/\n+/).map(function (k) { return temiz(k).replace(/^\d+(\.\d+)+\.?\s*/, '').replace(/^[A-ZÇĞİÖŞÜ]{1,3}(\.[A-ZÇĞİÖŞÜ0-9]{1,3})+\.\s*/, ''); })
        .filter(function (k) { return k && k.length < 100 && !/:$/.test(k) && !/^[a-zçğıöşü]\)\s/.test(k); });
      H.push({ ad: ad, konular: konular });
    });
    // geçiş haftası: hücrede iki ünite yan yana ("4. ÜNİTE: IŞIK 5. ÜNİTE: MADDE"): başka haftalarda tek başına geçen iki adın birleşimiyse ikiye bölünür
    var tek = {}; H.forEach(function (h) { tek[kucuk(h.ad)] = h.ad; });
    function bol(ad) {
      var k = kucuk(ad); if (!tek[k]) return [ad];
      var adlar = Object.keys(tek).filter(function (x) { return x !== k && k.indexOf(x) === 0; }).sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < adlar.length; i++) { var kalan = k.slice(adlar[i].length).trim(); if (tek[kalan] && kalan !== k) return [tek[adlar[i]], tek[kalan]]; }
      return [ad];
    }
    function uniteAl(ad) { var u = U.filter(function (x) { return kucuk(x.ad) === kucuk(ad); })[0]; if (!u) U.push(u = { ad: ad, bolumler: [] }); return u; }
    function heryerde(k) { return U.some(function (u) { return u.bolumler.indexOf(k) >= 0; }); }
    H.forEach(function (h) {
      var p = bol(h.ad);
      if (p.length === 1) { var u = uniteAl(p[0]); h.konular.forEach(function (k) { if (u.bolumler.indexOf(k) < 0) u.bolumler.push(k); }); return; }
      // ilk konu ilk üniteye, kalanlar ikinciye (başka ünitede zaten varsa eklenmez)
      var a = uniteAl(p[0]), b2 = uniteAl(p[1]);
      h.konular.forEach(function (k, i) { if (heryerde(k)) return; (i === 0 && h.konular.length > 1 ? a : b2).bolumler.push(k); });
    });
    return U.filter(function (u) { return u.bolumler.length; });
  }

  var api = { cerceveUniteler: cerceveUniteler, grupla: grupla, subeSay: subeSay, bransOgretmenleri: bransOgretmenleri, bransSayilari: bransSayilari, cerceveOzet: cerceveOzet, buyuk: buyuk, yardimcilar: yardimcilar, yilGecerli: yilGecerli, yilDuzelt: yilDuzelt,
    bransKok: bransKok, mufredatSuz: mufredatSuz, bransliSorgu: bransliSorgu, olcekOku: olcekOku, olcekTuru: olcekTuru, uniteMetniCoz: uniteMetniCoz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { yonetici: api });
})(typeof window !== 'undefined' ? window : globalThis);
