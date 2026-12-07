/* Evrak şablonları deposu (depo.js üzerinden: yerel + yöneticinin bulut klasörü 'office-files').
   Dizin: 'sablon/dizin.json' = [{id, aile, ad, brans, sinif, dosyaAdi, tarih}], dosya: 'sablon/<id>.docx'.
   Yalnız yönetici yazar/siler; öğretmen okur. Dosya anahtarı her yüklemede yenidir (eski kopya karışmaz). */
(function (root) {
  var F = root.FEN, DIZIN = 'sablon/dizin.json';
  function depo() { return F.depo; }
  var api = {
    async liste() { var d = await depo().oku(DIZIN); return Array.isArray(d) ? d : []; },
    async ekle(buf, meta) {
      if (buf instanceof Uint8Array) buf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); // depo ikiliyi ArrayBuffer olarak tanır
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await depo().kaydet('sablon/' + id + '.docx', buf); var u1 = depo().uyari;
      var d = await this.liste(); d.push(Object.assign({ id: id, tarih: new Date().toISOString() }, meta));
      await depo().kaydet(DIZIN, d); return { id: id, uyari: u1 || depo().uyari };
    },
    async guncelle(id, alanlar) {
      var d = await this.liste(), s = d.filter(function (x) { return x.id === id; })[0]; if (!s) throw new Error('Şablon bulunamadı.');
      Object.assign(s, alanlar); await depo().kaydet(DIZIN, d); return depo().uyari;
    },
    async sil(id) {
      var d = (await this.liste()).filter(function (x) { return x.id !== id; });
      await depo().kaydet(DIZIN, d); await depo().sil('sablon/' + id + '.docx'); return depo().uyari;
    },
    async dosya(s) { var b = await depo().oku('sablon/' + s.id + '.docx'); if (!b) throw new Error('Şablon dosyası alınamadı (internet ya da yönetici izni?).'); return b; }
  };
  // Okulun kulüpleri (yönetici ekler; tüm öğretmenler seçer). 'kulup/dizin.json' = [{id, ad, alanlar:[...], plan:{EYLÜL:[...]}, kaynak, tarih}]
  var KD = 'kulup/dizin.json';
  var kulupler = {
    async liste() { var d = await depo().oku(KD); return (Array.isArray(d) ? d : []).sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); }); },
    async ekle(k) {
      var d = await this.liste(), ad = String(k.ad || '').trim(); if (!ad) throw new Error('Kulüp adını yaz.');
      if (d.some(function (x) { return x.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'); })) throw new Error('Bu adda kulüp zaten var.');
      var y = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), alanlar: [], plan: {}, tarih: new Date().toISOString() }, k, { ad: ad });
      d.push(y); await depo().kaydet(KD, d); return { kulup: y, uyari: depo().uyari };
    },
    async guncelle(id, alanlar) { var d = await this.liste(), k = d.filter(function (x) { return x.id === id; })[0]; if (!k) throw new Error('Kulüp bulunamadı.'); Object.assign(k, alanlar); await depo().kaydet(KD, d); return depo().uyari; },
    async sil(id) { var d = (await this.liste()).filter(function (x) { return x.id !== id; }); await depo().kaydet(KD, d); return depo().uyari; }
  };
  root.FEN = Object.assign(root.FEN || {}, { sablonlar: api, kulupler: kulupler });
})(typeof window !== 'undefined' ? window : globalThis);
