/* Rehberlik aylık çalışma raporu: kazanımlar sınıfın KENDİ yıllık çalışma planından (sene başı şablonu),
   ayın çerçeve haftalarına dağıtılır; tatil haftaları boş kalır (eski office.js rehberBullets/rehberPlaceBullets). */
(function (root) {
  'use strict';
  var T = (root.FEN && root.FEN.tablo) || (typeof require === 'function' ? require('./tablo.js') : null);
  var UP = function (s) { return String(s || '').toLocaleUpperCase('tr-TR').replace(/\s+/g, ' ').trim(); };
  var AYLAR = ['EYLÜL', 'EKİM', 'KASIM', 'ARALIK', 'OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS'];
  function kisa(t) {
    return String(t || '').replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').replace(/^[\d.)\s•\-–*]+/, '').replace(/\s+/g, ' ').trim();
  }
  function paragraflar(xml) { return T.ust(xml, 'w:p').map(function (p) { return { xml: p.xml, yazi: T.metin(p.xml).replace(/\n/g, ' ').trim() }; }); }
  /* Plan şablonundan ayın maddeleri: önce "AY | maddeler | açıklama" tablo satırı, yoksa ay başlığından sonraki numaralı paragraflar */
  function maddeler(planXml, ay) {
    var A = UP(ay), out = [];
    T.ust(planXml, 'w:tbl').some(function (t) {
      return T.satirlar(t.xml).some(function (r) {
        var cs = T.hucreler(r.xml); if (cs.length < 2 || UP(T.metin(cs[0].xml)) !== A) return false;
        paragraflar(cs[1].xml).forEach(function (p) { var k = kisa(p.yazi); if (k) out.push(k); });
        return true;
      });
    });
    if (out.length) return out;
    var acik = false;
    paragraflar(planXml).forEach(function (p) {
      var u = UP(p.yazi); if (AYLAR.indexOf(u) >= 0) { acik = u === A; return; }
      if (acik && p.yazi && /<w:numPr>/.test(p.xml)) { var k = kisa(p.yazi); if (k) out.push(k); }
    });
    return out;
  }
  /* maddeleri tatil olmayan haftalara sırayla, eşit paylı yerleştirir */
  function yerlestir(ls, haftalar) {
    var kova = haftalar.map(function () { return []; }), acik = [];
    haftalar.forEach(function (h, i) { if (!h.tatil) acik.push(i); });
    (ls || []).forEach(function (m, i) { if (!acik.length) return; kova[acik[Math.min(acik.length - 1, Math.floor(i * acik.length / ls.length))]].push(m); });
    return kova;
  }
  /* Çerçeve yoksa: ayın Pazartesi'den başlayan haftaları (hafta içi günü ayda olan) */
  function takvimHaftalari(ay, yil) {
    var i = AYLAR.indexOf(UP(ay)); if (i < 0) return [];
    var bas = parseInt(String(yil || '').slice(0, 4), 10) || new Date().getFullYear(), m = (i + 8) % 12, y = m >= 8 ? bas : bas + 1;
    var g = new Date(y, m, 1, 12), son = new Date(y, m + 1, 0, 12), gor = {}, out = [];
    for (; g <= son; g.setDate(g.getDate() + 1)) {
      var w = g.getDay(); if (w === 0 || w === 6) continue;
      var pz = new Date(g.getFullYear(), g.getMonth(), g.getDate() - (w + 6) % 7), k = pz.toDateString();
      if (!gor[k]) { gor[k] = 1; out.push({ tatil: false }); }
    }
    return out;
  }
  /* Rapor tablosundaki hafta blokları: "YETERLİLİK ALANI" satırından "DÜŞÜNCELER" satırına kadar */
  function bloklar(tbl) {
    var rs = T.satirlar(tbl), out = [], b = null;
    rs.forEach(function (r, i) {
      var u = UP(T.metin(r.xml));
      if (/YETERLİLİK ALANI/.test(u)) { b = { bas: i }; }
      else if (b && /^DÜŞÜNCELER\b/.test(u)) { b.son = i; out.push(b); b = null; }
    });
    return { rs: rs, bl: out };
  }
  function etiketYaz(tr, etiketRe, deger) {
    var cs = T.hucreler(tr), d = {}, k = -1;
    cs.forEach(function (c, i) { if (k < 0 && etiketRe.test(UP(T.metin(c.xml)))) k = i; });
    if (k < 0 || k + 1 >= cs.length) return tr;
    d[k + 1] = deger; return T.satirYaz(tr, d);
  }
  /* xml: document.xml. haftalar: [{tatil, aciklama}] (ayın haftaları sırayla). ls: ayın maddeleri.
     Dönen {xml, adet: hafta bloğu sayısı, madde: yerleşen madde sayısı} */
  function doldur(xml, haftalar, ls) {
    var tl = T.ust(xml, 'w:tbl'), sonuc = { xml: xml, adet: 0, madde: 0 };
    for (var ti = 0; ti < tl.length; ti++) {
      var t = tl[ti], B = bloklar(t.xml); if (!B.bl.length) continue;
      var rs = B.rs, ornek = rs.slice(B.bl[0].bas, B.bl[0].son + 1).map(function (r) { return r.xml; });
      var hs = haftalar && haftalar.length ? haftalar : [{ tatil: false }], kova = yerlestir(ls, hs), yeni = '';
      hs.forEach(function (h, k) {
        ornek.forEach(function (r, j) {
          var x = r;
          if (j === 0) {
            var cs = T.hucreler(x), d = {};
            if (cs.length >= 4) { d[0] = String(k + 1); d[1] = (k + 1) + '.HAFTA' + (h.tatil ? '\n(' + (h.aciklama ? String(h.aciklama).replace(/\s+/g, ' ').trim() : 'Tatil') + ')' : ''); x = T.satirYaz(x, d); }
            x = etiketYaz(x, /^YETERLİLİK ALANI$/, '');
          }
          x = etiketYaz(x, /^KAZANIM$/, kova[k].join('\n'));
          x = etiketYaz(x, /^ETKİNLİĞİN ADI$/, '');
          x = etiketYaz(x, /^DÜŞÜNCELER$/, '');
          yeni += x;
        });
      });
      var ilk = rs[B.bl[0].bas], son = rs[B.bl[B.bl.length - 1].son];
      var tYeni = t.xml.slice(0, ilk.start) + yeni + t.xml.slice(son.end);
      sonuc.xml = xml.slice(0, t.start) + tYeni + xml.slice(t.end);
      /* Evrak düzeltme turu: rapor imzasıyla birlikte tek sayfa olmalı. 5 haftalı ayda (bir blok fazla) bütün satırların en az
         yüksekliği kısaltılır: yazı boyu değişmez, yalnız boş satırların yüksekliği azalır (Word'de imza 2. sayfaya düşüyordu). */
      if (hs.length > 4) sonuc.xml = sonuc.xml.replace(/<w:trHeight w:val="(\d+)"(?![^>]*w:hRule="exact")/g, function (m, v) { return '<w:trHeight w:val="' + Math.round(+v * (hs.length > 5 ? 0.66 : 0.78)) + '"'; });
      sonuc.adet = hs.length; sonuc.madde = (ls || []).length;
      return sonuc;
    }
    return sonuc;
  }
  var api = { maddeler: maddeler, yerlestir: yerlestir, takvimHaftalari: takvimHaftalari, doldur: doldur, kisa: kisa };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FEN = root.FEN || {}; root.FEN.rehberAylik = api;
})(typeof window !== 'undefined' ? window : this);
