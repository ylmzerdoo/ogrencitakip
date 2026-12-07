/* Word taslağını yerinde doldurur. Taslağın tablo, satır, yazı tipi ve biçimine DOKUNMAZ;
   yalnızca belirtilen yazıları değiştirir. Word'ün bir yazıyı parçalara (run) bölmesi sorun olmaz. */
(function (root) {
  function dec(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function enc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var TR = function (s) { return String(s || '').toLocaleUpperCase('tr'); };

  // Paragrafı (<w:p>) ve içindeki metin düğümlerini (<w:t>) çıkarır
  function paragraflar(xml) {
    var out = [], re = /<w:p[ >][\s\S]*?<\/w:p>/g, m;
    while ((m = re.exec(xml))) out.push({ start: m.index, end: m.index + m[0].length, xml: m[0] });
    return out;
  }
  function dugumler(pxml) {
    var out = [], re = /<w:t(\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:t(\s[^>]*)?\/>/g, m;
    while ((m = re.exec(pxml))) out.push({ start: m.index, len: m[0].length, text: dec(m[2] || '') });
    return out;
  }
  var metin = function (pxml) { return dugumler(pxml).map(function (d) { return d.text; }).join(''); };
  // [a,b) aralığını yeni metinle değiştirir. İlk dokunulan düğüm yeni metni alır (biçimi korunur), diğerlerinden o kısım silinir.
  function degistir(pxml, a, b, yeni) {
    var ds = dugumler(pxml), pos = 0, yazildi = false, sonuc = pxml, ters = [];
    ds.forEach(function (d) {
      var s = pos, e = pos + d.text.length; pos = e;
      if (e <= a && !(a === b && e === a && !yazildi && false)) { if (!(a === b)) return; }
      if (s >= b && !(a === b)) return;
      var t = d.text, ba = Math.max(a, s) - s, bb = Math.min(b, e) - s;
      if (bb < ba) return;
      var nt = t.slice(0, ba) + (yazildi ? '' : yeni) + t.slice(bb);
      yazildi = true; ters.push({ d: d, nt: nt });
    });
    for (var i = ters.length - 1; i >= 0; i--) {
      var d = ters[i].d, orig = sonuc.substr(d.start, d.len);
      var attrs = /^<w:t(\s[^>]*)?[\/]?>/.exec(orig); var at = (attrs && attrs[1]) ? attrs[1] : '';
      if (!/xml:space/.test(at)) at += ' xml:space="preserve"';
      sonuc = sonuc.slice(0, d.start) + '<w:t' + at + '>' + enc(ters[i].nt) + '</w:t>' + sonuc.slice(d.start + d.len);
    }
    return sonuc;
  }

  // Rehberlik planı / raporları (5-8. sınıf): yıl, okul, sınıf (başlık + şube satırı), sınıf öğretmeni
  function rehberlik(docXml, v) {
    var ps = paragraflar(docXml), log = [], bul = {}, bekle = null, cikti = '', son = 0;
    function yaz(i, a, b, yeni, alan) {
      var p = ps[i], once = metin(p.xml); p.yeni = degistir(p.xml, a, b, yeni); bul[alan] = true;
      log.push({ alan: alan, once: once.trim(), sonra: metin(p.yeni).trim() });
    }
    ps.forEach(function (p, i) {
      var t = metin(p.xml), T = TR(t), tt = T.trim();
      if (!tt) return;
      if (bekle) { var al = bekle; bekle = null; yaz(i, 0, t.length, al === 'sinif' ? v.sinif : TR(v.ogretmen), al === 'sinif' ? 'sinifSatiri' : 'ogretmen'); return; }
      if (tt === 'SINIF/ŞUBE:') { bekle = 'sinif'; return; }
      if (tt === 'SINIF ÖĞRETMENİ:') { bekle = 'ogretmen'; return; }
      if (/EĞİTİM/.test(T) && /ÖĞRETİM/.test(T) && /YILI/.test(T) && !bul.yil) { var k = T.indexOf('EĞİTİM'); yaz(i, 0, k, v.yil + ' ', 'yil'); return; }
      if (/OKULU/.test(T) && !bul.okul && tt.length < 80) { yaz(i, 0, t.length, TR(v.okul) + ' ', 'okul'); return; }
      if (/SINIFI\s+REHBERLİK/.test(T) && !bul.baslik) { var q = T.indexOf('SINIFI'); yaz(i, 0, q, v.sinif + ' ', 'baslik'); return; }
    });
    ps.forEach(function (p) { cikti += docXml.slice(son, p.start) + (p.yeni || p.xml); son = p.end; });
    cikti += docXml.slice(son);
    var eksik = ['yil', 'okul', 'baslik', 'sinifSatiri', 'ogretmen'].filter(function (k) { return !bul[k]; });
    return { xml: cikti, log: log, eksik: eksik };
  }

  // JSZip ile docx dosyasını doldurur; diğer tüm parçalar aynen kalır.
  async function doldur(buffer, v, JSZipSinif) {
    var Z = JSZipSinif || root.JSZip, zip = await Z.loadAsync(buffer);
    var xml = await zip.file('word/document.xml').async('string');
    var r = rehberlik(xml, v);
    zip.file('word/document.xml', r.xml, { createFolders: false });
    var bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    return { bytes: bytes, log: r.log, eksik: r.eksik };
  }
  var api = { doldur: doldur, rehberlik: rehberlik, metin: metin, paragraflar: paragraflar, degistir: degistir };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { docx: api });
})(typeof window !== 'undefined' ? window : globalThis);
