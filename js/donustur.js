/* Başka okulun / başka branşın / başka kulübün Word dosyasını sistemin işaretli taslağına çevirir (saf; tarayıcı ve node).
   Eski office.js'teki zümre ve kulüp uyarlamasının (patchZumreXml, kulupRenameXml) yeni sistemdeki karşılığı:
   eski kod her indirmede yazıları tahminle değiştiriyordu; burada yönetici yüklerken BİR KEZ işaret konur,
   sonra her öğretmen için normal doldurma ({{OKUL}}, {{TARIH_1}}, {{ZUMRE_BASKANI}} ...) çalışır. Biçime dokunulmaz.
   İşaretlenenler:
   - okul, eğitim yılı, tarih, saat, şube, ay (isaretle.eslesmeler)
   - imzadaki adlar: adın altındaki unvana göre (aynı ad belgenin başka yerinde de işaretlenir)
       zümre başkanı -> ZUMRE_BASKANI, öğretmen -> ZUMRE_UYE_1.. (zümre) ya da OGRETMEN (kulüp),
       müdür yardımcısı -> MUDUR_YRD, okul müdürü -> MUDUR, rehber öğretmen -> REHBER, danışman öğretmen -> OGRETMEN
   - zümre: belgede en çok geçen branş adı (unvan, ders, zümre yanında) -> DERS_ADI
   - kulüp: kulübün adı (her yazımıyla) -> KULUP_ADI / KULUP_ADI_BUYUK */
(function (root) {
  var nodeda = typeof require !== 'undefined' && typeof module !== 'undefined';
  var D = nodeda ? require('./docx-doldur.js') : root.FEN.docx, I = nodeda ? require('./isaretle.js') : root.FEN.isaret;
  var UP = function (s) { return String(s == null ? '' : s).toLocaleUpperCase('tr'); };
  var LOW = function (s) { return String(s == null ? '' : s).toLocaleLowerCase('tr'); };
  var bosluk = function (s) { return String(s == null ? '' : s).replace(/[\s ]+/g, ' ').trim(); };
  var kacis = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };

  var DUR = /^(OKUL|OKULU|MÜDÜR|MÜDÜRÜ|MÜDÜRLÜĞÜNE|ÖĞRETMEN|ÖĞRETMENİ|BAŞKAN|BAŞKANI|ZÜMRE|TARİH|İMZA|UYGUNDUR|EĞİTİM|ÖĞRETİM|YILI|SINIF|SINIFI|ŞUBE|DERS|DERSİ|ÜYE|ÜYESİ|ADI|SOYADI|KARAR|GÜNDEM|TOPLANTI|TUTANAK|TUTANAĞI|KULÜP|KULÜBÜ|YARDIMCISI|DANIŞMAN|REHBER|OCAK|ŞUBAT|MART|NİSAN|MAYIS|HAZİRAN|TEMMUZ|AĞUSTOS|EYLÜL|EKİM|KASIM|ARALIK|VE|İLE|RAPOR|RAPORU|PLANI|SAYI|KONU|BRANŞ|BRANŞI|GÖREVİ|NOT|ONAY|OLUR)$/;
  // "Ali KAYA", "Ayşe Nur YILMAZ", "ALİ KAYA": 2-4 sözcük, harf; unvan/başlık sözcüğü değil
  function adMi(s) {
    s = bosluk(s); var w = s.split(' '); if (w.length < 2 || w.length > 4 || s.length > 40) return false;
    if (!w.every(function (x) { return /^[A-ZÇĞİÖŞÜ][A-Za-zÇĞİÖŞÜçğıöşüâîû'’.]*$/.test(x) && x.replace(/[.'’]/g, '').length >= 2 && !DUR.test(UP(x).replace(/[.'’]/g, '')); })) return false;
    var son = w[w.length - 1]; return son === UP(son) || w.every(function (x) { return x !== UP(x); }); // soyadı BÜYÜK ya da hepsi Başlık
  }
  // Unvandan rol
  function rol(unvan, aile) {
    var u = LOW(bosluk(unvan)).replace(/[.:]+$/, '');
    if (!u || u.length > 60) return '';
    if (/zümre\s+başkan/.test(u)) return 'ZUMRE_BASKANI';
    if (/müdür\s*(baş)?\s*(yardımcısı|yard\.|yrd\.?)/.test(u)) return 'MUDUR_YRD';
    if (/^(okul\s+)?müdür(ü)?$/.test(u) || /^müdür$/.test(u)) return 'MUDUR';
    if (/danışman\s+öğretmen|kulüp\s+(danışman|rehber)/.test(u)) return 'OGRETMEN';
    if (/(okul\s+)?rehber(lik)?\s+öğretmen|psikolojik\s+danışman/.test(u)) return 'REHBER';
    if (/yazman|zümre\s+üye|^üye$/.test(u)) return aile === 'zumre' ? 'ZUMRE_UYE' : '';
    if (/öğretmen/.test(u) && u.split(' ').length <= 7) return aile === 'zumre' ? 'ZUMRE_UYE' : aile === 'kulup' ? 'OGRETMEN' : '';
    return '';
  }
  var parcala = function (t) { return String(t || '').split(/\s{3,}|\t+/).map(bosluk).filter(Boolean); };
  // İmzalardan ad -> rol (belge sırasıyla). Zümre üyeleri numaralanır.
  function rolleriBul(metinler, aile) {
    var bulunan = [], gor = {};
    function ekle(ad, r) { ad = bosluk(ad); var k = LOW(ad); if (!r || gor[k]) return; gor[k] = 1; bulunan.push({ ad: ad, rol: r }); }
    metinler.forEach(function (t, i) {
      var tt = bosluk(t); if (!tt) return;
      var m = /^(.+?)\s*(?:[-–(,]\s*)(.+?)\)?$/.exec(tt); // "Ali KAYA - Matematik Öğretmeni" / "Ali KAYA (Zümre Başkanı)"
      if (m && adMi(m[1]) && rol(m[2], aile)) { ekle(m[1], rol(m[2], aile)); return; }
      var adlar = parcala(t); if (!adlar.length || !adlar.every(adMi)) return;
      var j = i + 1; while (j < metinler.length && j <= i + 3 && !bosluk(metinler[j])) j++;
      if (j >= metinler.length) return;
      var unv = parcala(metinler[j]);
      if (adlar.length === 1 && unv.length >= 1 && rol(bosluk(metinler[j]), aile)) { ekle(adlar[0], rol(bosluk(metinler[j]), aile)); return; }
      if (unv.length === adlar.length) adlar.forEach(function (a, k) { ekle(a, rol(unv[k], aile)); });
    });
    var n = 0, out = {};
    bulunan.forEach(function (b) { var r = b.rol; if (r === 'ZUMRE_UYE') r = 'ZUMRE_UYE_' + (++n); if (r === 'OGRETMEN' && Object.keys(out).some(function (k) { return out[k] === 'OGRETMEN'; }) && aile !== 'kulup') return; out[b.ad] = r; });
    return out; // {ad: anahtar}
  }
  // Ad desen: büyük/küçük harf ve boşluk farkına dayanıklı
  function adDeseni(ad) { return new RegExp(bosluk(ad).split(' ').map(function (w) { return kacis(w).replace(/[iİıI]/g, '[iİıI]'); }).join('\\s+'), 'gi'); }

  var BRANSLAR = ['Din Kültürü ve Ahlak Bilgisi', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Bilişim Teknolojileri ve Yazılım', 'Beden Eğitimi ve Spor', 'Teknoloji ve Tasarım', 'Fen Bilimleri', 'Sosyal Bilgiler',
    'Görsel Sanatlar', 'Türkçe', 'Matematik', 'Müzik', 'İngilizce', 'Almanca', 'Arapça', 'Din Kültürü', 'İnkılap Tarihi', 'Bilişim Teknolojileri', 'Beden Eğitimi'];
  function bransDeseni(b) { return new RegExp('(^|[^A-Za-zÇĞİÖŞÜçğıöşü])(' + b.split(' ').map(function (w) { return kacis(w).replace(/[iİıI]/g, '[iİıI]').replace(/[âa]/g, '[aâ]'); }).join('\\s+') + ')(?![A-Za-zÇĞİÖŞÜçğıöşü])', 'gi'); }
  // Belgede en çok geçen branş (en az 2 kez)
  function bransBul(metin) {
    var en = null, enN = 1;
    BRANSLAR.forEach(function (b) { var n = (metin.match(bransDeseni(b)) || []).length; if (n > enN || (n === enN && en && b.length > en.length && n > 1)) { en = b; enN = n; } });
    return en;
  }
  var BRANS_SON = /^\s*(öğretmen|ÖĞRETMEN|Öğretmen|dersi|Dersi|DERSİ|ders\b|zümre|Zümre|ZÜMRE|branş|Branş|BRANŞ|öğretim\s+program|Öğretim\s+Program|ÖĞRETİM\s+PROGRAM|\))/;

  // xml: tek bir Word parçası. opt: {aile:'zumre'|'kulup'|'sok', roller (önceden bulunmuş, header/footer için), kulupAd, brans, tarihler}
  function isaretle(xml, opt) {
    opt = opt || {}; var aile = opt.aile || 'zumre';
    var ps = D.paragraflar(xml), metinler = ps.map(function (p) { return D.metin(p.xml); }), sayac = {}, tarihler = opt.tarihler || [];
    var roller = opt.roller || rolleriBul(metinler, aile);
    var brans = aile === 'zumre' ? (opt.brans !== undefined ? opt.brans : bransBul(metinler.join('\n'))) : null;
    var kulupAd = aile === 'kulup' ? bosluk(opt.kulupAd || '').replace(/\s+kul[üu]b[üu]$/i, '') : '';
    var kulupRe = kulupAd ? new RegExp(kulupAd.split(/[\s,\-–]+/).filter(Boolean).map(function (w) { return kacis(w).replace(/[iİıI]/g, '[iİıI]'); }).join('[\\s,\\-–]+'), 'gi') : null;
    var cikti = '', son = 0;
    ps.forEach(function (p, pi) {
      var t = metinler[pi]; if (!t.trim()) { return; }
      var ms = [], m, re;
      // var olan {{...}} ve ((...)) işaretlerine dokunma
      var korunan = []; re = /\{\{[^}]*\}\}|\(\([^)]*\)\)/g; while ((m = re.exec(t))) korunan.push([m.index, re.lastIndex]);
      Object.keys(roller).forEach(function (ad) {
        var r = adDeseni(ad), mm; while ((mm = r.exec(t))) ms.push([mm.index, mm.index + mm[0].length, roller[ad] + I.stil(mm[0]), 3]);
      });
      if (kulupRe) { kulupRe.lastIndex = 0; while ((m = kulupRe.exec(t))) ms.push([m.index, m.index + m[0].length, m[0] === UP(m[0]) ? 'KULUP_ADI_BUYUK' : 'KULUP_ADI', 2]); }
      if (brans) {
        re = bransDeseni(brans);
        while ((m = re.exec(t))) {
          var a = m.index + m[1].length, b = a + m[2].length, on = t.slice(0, a), sn = t.slice(b);
          if ((BRANS_SON.test(sn) && (!/^\s*\)/.test(sn) || /\(\s*$/.test(on))) || /(branşı|BRANŞI|Branşı|DERSİN ADI|Dersin Adı)\s*:\s*$/.test(on) || /^\s*$/.test(on + sn.replace(/\s+(ZÜMRE|zümre|Zümre).*$/, '')))
            ms.push([a, b, m[2] === UP(m[2]) ? 'DERS_ADI_BUYUK' : 'DERS_ADI', 2]);
        }
      }
      I.eslesmeler(t, tarihler, { kl: aile === 'zumre' ? 'zumre' : aile === 'kulup' ? 'kulup' : 'sok' }).forEach(function (x) {
        if (/^(OGRETMEN|MUDUR|REHBER|ZUMRE_)/.test(x[2]) && Object.keys(roller).length) return; // kişiler yalnız imzadan
        if (aile !== 'kulup' && /^KULUP_/.test(x[2])) return;
        ms.push([x[0], x[1], x[2], 1]);
      });
      ms = ms.filter(function (x) { return !korunan.some(function (k) { return x[0] < k[1] && k[0] < x[1]; }); });
      ms.sort(function (x, y) { return x[0] - y[0] || y[3] - x[3] || (y[1] - y[0]) - (x[1] - x[0]); });
      var sec = []; ms.forEach(function (x) { var s = sec[sec.length - 1]; if (!s || x[0] >= s[1]) sec.push(x); else if (x[3] > s[3] && x[0] === s[0]) sec[sec.length - 1] = x; });
      if (!sec.length) return;
      var yeni = p.xml; sec.slice().reverse().forEach(function (x) { yeni = D.degistir(yeni, x[0], x[1], '{{' + x[2] + '}}'); sayac[x[2]] = (sayac[x[2]] || 0) + 1; });
      cikti += xml.slice(son, p.start) + yeni; son = p.end;
    });
    cikti += xml.slice(son);
    return { xml: cikti, sayac: sayac, roller: roller, brans: brans, tarihler: tarihler };
  }
  var API = { isaretle: isaretle, rolleriBul: rolleriBul, adMi: adMi, rol: rol, bransBul: bransBul };
  if (nodeda && module.exports) module.exports = API; else root.FEN = Object.assign(root.FEN || {}, { donustur: API });
})(typeof window !== 'undefined' ? window : globalThis);
