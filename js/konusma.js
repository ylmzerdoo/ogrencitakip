/* ŞÖK / zümre konuşmalarını katılımcılara eşit dağıtır.
   katilimcilar: [{ad:'Ayşe Demir', brans:'Fen Bilimleri'}]  (müdür yardımcısı hariç, konuşabilecekler)
   Taslakta {{KONUSMACI_<BRANŞ>_KARMA}} olan her paragraf bir konuşma yeridir. */
(function (root) {
  var D = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./docx-doldur.js') : root.FEN.docx;
  var DESENLER = [['DIN', /din\s+kültürü(?:\s+ve\s+ahl[aâ]k\s+bilgisi)?/i], ['FEN', /fen\s+(?:bilimleri|ve\s+teknoloji)/i], ['SOSYAL', /sosyal\s+bilgiler/i], ['GORSEL', /görsel\s+sanatlar/i], ['BEDEN', /beden\s+eğitimi(?:\s+ve\s+spor)?/i], ['TURKCE', /türkçe/i], ['MATEMATIK', /matematik/i], ['MUZIK', /müzik/i], ['INGILIZCE', /ingilizce|yabancı\s+dil/i], ['TEKNOLOJI', /teknoloji\s+ve\s+tasarım/i], ['BILISIM', /bilişim\s+teknolojileri(?:\s+ve\s+yazılım)?/i], ['INKILAP', /(?:t\.\s*c\.\s*)?inkılap\s+tarihi(?:\s+ve\s+atatürkçülük)?/i], ['ALMANCA', /almanca/i], ['ARAPCA', /arapça/i]];
  function bransKodu(s) { s = (s || '').replace(/İ/g, 'i'); for (var i = 0; i < DESENLER.length; i++) if (DESENLER[i][1].test(s)) return DESENLER[i][0]; return null; }
  function karma(ad) { var tk = String(ad).replace(/\s+/g, ' ').trim().split(' '), c = function (w) { return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr'); }; return tk.length > 1 ? tk.slice(0, -1).map(c).join(' ') + ' ' + tk[tk.length - 1].toLocaleUpperCase('tr') : c(tk[0]); }
  function norm(t) { return t.replace(/İ/g, 'i').replace(/I/g, 'ı'); }
  function unvanBul(onc) { // token'dan hemen önceki "<Branş> Öğretmeni" -> [bas, branş sonu, kod, "Öğretmeni" sonu]
    var m = /\s*([ÖöO]ğretmeni)\s*\.?\s*$/.exec(onc.replace(/Ö/g, 'Ö')); if (!m) return null;
    var uc = m.index, os = m.index + m[0].indexOf(m[1]) + m[1].length, ham = norm(onc.slice(0, uc)), bulunan = null;
    DESENLER.forEach(function (d) { var r = new RegExp(d[1].source + '\\s*$', 'i'), mm = r.exec(ham); if (mm && (!bulunan || mm.index < bulunan[0])) bulunan = [mm.index, uc, d[0], os]; });
    return bulunan; }
  function dagit(xml, katilimcilar, opt) {
    opt = opt || {}; var ps = D.paragraflar(xml), slots = [], uyari = [], n = katilimcilar.length;
    ps.forEach(function (p, pi) { var t = D.metin(p.xml), re = /\{\{KONUSMACI_([A-Z_]+?)_KARMA\}\}/g, m, yaz = /^\s*Yazman olarak/.test(t);
      while ((m = re.exec(t))) { if (m[1] === 'SINIF_REHBER') continue; slots.push({ pi: pi, kod: m[1], t: t, m: m, yazman: yaz }); } });
    if (!n) return { xml: xml, uyari: ['Katılımcı listesi boş'], atama: [] };
    var yz = opt.yazman ? katilimcilar.filter(function (k) { return k.ad === opt.yazman; })[0] : null;
    var konus = slots.filter(function (s) { return !(s.yazman && yz); });
    var sayi = katilimcilar.map(function () { return 0; }), kota = Math.ceil(konus.length / n), atama = {};
    konus.forEach(function (s, i) { for (var k = 0; k < n; k++) if (bransKodu(katilimcilar[k].brans) === s.kod && sayi[k] < kota) { atama[slots.indexOf(s)] = k; sayi[k]++; break; } });
    var onceki = -1;
    konus.forEach(function (s) { var si = slots.indexOf(s); if (atama[si] === undefined) { var en = -1; for (var k = 0; k < n; k++) { if (en < 0 || sayi[k] < sayi[en] || (sayi[k] === sayi[en] && en === onceki)) en = k; } atama[si] = en; sayi[en]++; } onceki = atama[si]; });
    if (yz) slots.forEach(function (s, i) { if (s.yazman) atama[i] = katilimcilar.indexOf(yz); });
    var opsPer = {};
    slots.forEach(function (s, i) { var k = katilimcilar[atama[i]], a = s.m.index, b = a + s.m[0].length, u = unvanBul(s.t.slice(0, a)), ops = (opsPer[s.pi] = opsPer[s.pi] || []);
      // taslaktaki "<Branş> öğretmeni" kişinin branşı değilse "<Kişinin branşı> Öğretmeni" olur; branşı bilinmeyen kişide unvana dokunulmaz
      ops.push([a, b, karma(k.ad)]); if (u && k.brans && bransKodu(k.brans) !== u[2]) ops.push([u[0], u[3], String(k.brans).replace(/\s+öğretmeni?$/i, '') + ' Öğretmeni']); });
    var yeni = {}; Object.keys(opsPer).forEach(function (pi) { var x = ps[pi].xml; opsPer[pi].sort(function (p, q) { return q[0] - p[0]; }).forEach(function (o) { x = D.degistir(x, o[0], o[1], o[2]); }); yeni[pi] = x; });
    var cikti = '', son = 0; ps.forEach(function (p, pi) { cikti += xml.slice(son, p.start) + (yeni[pi] || p.xml); son = p.end; }); cikti += xml.slice(son);
    return { xml: cikti, uyari: uyari, atama: slots.map(function (s, i) { return { kod: s.kod, kisi: katilimcilar[atama[i]].ad }; }), sayilar: sayi };
  }
  var api = { dagit: dagit, bransKodu: bransKodu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { konusma: api });
})(typeof window !== 'undefined' ? window : globalThis);
