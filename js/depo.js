/* Evrak dosyaları deposu: önce bu tarayıcı (IndexedDB), yönetici ise bulut (Supabase Storage 'office-files', eski sitedeki aynı kova).
   Öğretmen yöneticinin klasöründen okur. Bulut kısmı yalnızca portala girişli oturumda çalışır. */
(function (root) {
  var DB = (root.FEN_TEST ? 'test_' : '') + 'fen_evrak_v1', ST = 'f', db = null; // test sayfaları (FEN_TEST) gerçek sitenin yerel deposuna yazmaz
  function ac() { return db ? Promise.resolve(db) : new Promise(function (res, rej) { var r = indexedDB.open(DB, 1); r.onupgradeneeded = function () { r.result.createObjectStore(ST); }; r.onsuccess = function () { db = r.result; res(db); }; r.onerror = function () { rej(r.error); }; }); }
  function islem(mod, fn) { return ac().then(function (d) { return new Promise(function (res, rej) { var tx = d.transaction(ST, mod), q = fn(tx.objectStore(ST)); tx.oncomplete = function () { res(q && q.result); }; tx.onerror = function () { rej(tx.error); }; }); }); }
  var yerel = { put: function (k, v) { return islem('readwrite', function (s) { return s.put(v, k); }); }, get: function (k) { return islem('readonly', function (s) { return s.get(k); }); },
    del: function (k) { return islem('readwrite', function (s) { return s.delete(k); }); }, keys: function () { return islem('readonly', function (s) { return s.getAllKeys(); }); } };
  var bulut = null; // supa.js'den: {sahip: yöneticiId, ben: ownerId, yonetici: bool, client}
  // Supabase Storage dosya adında "~", "%", "/" (alt klasör dışında) ve Türkçe harf kabul etmez ("Invalid key"):
  // harf/rakam/nokta/tire dışındaki her karakter "_" + 4 haneli onaltılık kod olur (geri çevrilebilir). Örn. sablon/dizin.json -> evrak2-sablon_002fdizin.json
  var ONEK = 'evrak2-';
  function adKodla(key) { return ONEK + String(key).replace(/[^A-Za-z0-9.\-]/g, function (c) { return '_' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function adCoz(ad) { return ad.indexOf(ONEK) === 0 ? ad.slice(ONEK.length).replace(/_([0-9a-f]{4})/g, function (s, h) { return String.fromCharCode(parseInt(h, 16)); }) : null; }
  function yol(sahip, key) { return sahip + '/' + adKodla(key); }
  // Tarayıcı önbelleğini atlayarak indirir (download() eski kopyayı döndürebiliyordu: yönetici değişikliği öğretmene geç yansıyordu)
  async function bulutIndir(p) {
    var s = bulut.client.storage.from('office-files');
    try { var u = await s.createSignedUrl(p, 120); if (!u.error && u.data && u.data.signedUrl) { var res = await fetch(u.data.signedUrl, { cache: 'no-store' }); if (res.ok) return await res.arrayBuffer(); if (res.status === 400 || res.status === 404) return null; } } catch (e) {}
    var r = await s.download(p); return !r.error && r.data ? await r.data.arrayBuffer() : null;
  }
  // FAZ 17: bellek içi önbellek (sayfa geçişlerinde aynı dosya buluttan tekrar tekrar indirilmesin). Aynı anda gelen istekler tek
  // isteğe bağlanır; yazma/silme kaydı hemen günceller. Başka bilgisayardaki değişiklik en geç ONB_SURE sonra görünür.
  var ONB = {}, ONB_SURE = 120000;
  function onbIndir(p) {
    var o = ONB[p]; if (o && Date.now() - o.t < ONB_SURE) return o.s;
    var s = bulutIndir(p).then(function (ab) { return ab; }, function () { delete ONB[p]; return null; });
    ONB[p] = { t: Date.now(), s: s }; return s.then(function (ab) { return ab ? ab.slice(0) : ab; }); // kopya: tüketici tamponu devrederse önbellek bozulmasın
  }
  function onbSil(p) { delete ONB[p]; Object.keys(ONB).forEach(function (k) { if (k.indexOf('liste:') === 0) delete ONB[k]; }); }
  function bayt(v) { return (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) ? new Blob([v]) :new Blob([typeof v === 'string' ? v : JSON.stringify(v)]); }
  /* FAZ 19: mobilde indirme/arka plan sırasında yarım kalan yükleme: sekme görünür olunca 3 kez dener, oturum süresi dolduysa yeniler.
     Dönen: '' (tamam) ya da gerçek hata metni */
  function gorunurBekle() { if (typeof document === 'undefined' || !document.hidden) return Promise.resolve(); return new Promise(function (r) { var t = setTimeout(r, 15000); document.addEventListener('visibilitychange', function f() { if (!document.hidden) { clearTimeout(t); document.removeEventListener('visibilitychange', f); r(); } }); }); }
  async function bulutYaz(p, deger) {
    var son = '';
    for (var i = 0; i < 3; i++) {
      if (i) {
        await gorunurBekle(); await new Promise(function (r) { setTimeout(r, 600 * i); });
        if (/jwt|token|auth|401|403|unauthor|expired/i.test(son) && bulut.client.auth && bulut.client.auth.refreshSession) { try { await bulut.client.auth.refreshSession(); } catch (e) {} }
      }
      try { var r = await bulut.client.storage.from('office-files').upload(p, bayt(deger), { upsert: true, contentType: 'application/octet-stream', cacheControl: '0' }); if (!r.error) return ''; son = r.error.message || String(r.error); }
      catch (e) { son = (e && e.message) || String(e); }
      if (/row-level|policy|Invalid key|too large|exceeded|mime/i.test(son)) break; // tekrar denemekle düzelmez
    }
    return son || 'bilinmeyen hata';
  }
  var api = {
    _ad: { kodla: adKodla, coz: adCoz }, // test için
    baglan: function (b) { bulut = b; ONB = {}; },
    yoneticiMi: function () { return !bulut || !!bulut.yonetici; }, // girişsiz (yalnız yerel) kullanımda ortak depo yazılabilir
    uyari: '',
    async kaydet(key, deger) { // deger: ArrayBuffer ya da JSON nesne
      await yerel.put(key, deger); this.uyari = ''; if (bulut) { onbSil(yol(bulut.ben, key)); if (bulut.sahip) onbSil(yol(bulut.sahip, key)); }
      if (bulut && bulut.yonetici && bulut.client) {
        var h = await bulutYaz(yol(bulut.ben, key), deger); if (h) this.uyari = 'Buluta kaydedilemedi, yalnızca bu tarayıcıda duruyor (' + h + ')';
      }
      return !this.uyari;
    },
    // Yönetici kendi yazdığını yerelden okur. Öğretmen önce buluttaki güncel hâli dener (yönetici dosyayı değiştirmiş olabilir),
    // bağlantı yoksa yerel kopyayı kullanır.
    async oku(key) {
      var bulutOnce = bulut && bulut.client && bulut.sahip && !bulut.yonetici;
      if (!bulutOnce) { var y = await yerel.get(key); if (y !== undefined) return y; }
      if (bulut && bulut.client && bulut.sahip) {
        try { var ab = await onbIndir(yol(bulut.sahip, key)); if (ab) { var v = /^program\/|\.json$/.test(key) ? JSON.parse(new TextDecoder().decode(ab)) : ab; await yerel.put(key, v); return v; } } catch (e) {}
      }
      if (bulutOnce) { var y2 = await yerel.get(key); if (y2 !== undefined) return y2; }
      return null;
    },
    // Yöneticinin klasöründen her zaman güncel okur, yerel kopya tutmaz (yöneticinin paylaştığı mevzuat vb.)
    async ortakOku(key) {
      if (!(bulut && bulut.client && bulut.sahip)) return null;
      try { var ab = await onbIndir(yol(bulut.sahip, key)); return ab ? (/\.json$/.test(key) ? JSON.parse(new TextDecoder().decode(ab)) : ab) : null; } catch (e) { return null; }
    },
    async sil(key) { await yerel.del(key); if (bulut) { onbSil(yol(bulut.ben, key)); if (bulut.sahip) onbSil(yol(bulut.sahip, key)); } if (bulut && bulut.yonetici && bulut.client) { try { await bulut.client.storage.from('office-files').remove([yol(bulut.ben, key)]); } catch (e) {} } },
    async liste(onek) { // yerel + yönetici klasörü
      var ks = (await yerel.keys()).filter(function (k) { return k.indexOf(onek) === 0; });
      if (bulut && bulut.client && bulut.sahip) {
        try { var lk = 'liste:' + bulut.sahip, lo = ONB[lk]; if (!lo || Date.now() - lo.t >= ONB_SURE) lo = ONB[lk] = { t: Date.now(), s: bulut.client.storage.from('office-files').list(bulut.sahip, { limit: 1000 }) }; var r = await lo.s; if (r.error) delete ONB[lk];
          (r.data || []).forEach(function (o) { var k = adCoz(o.name); if (k !== null && k.indexOf(onek) === 0 && ks.indexOf(k) < 0) ks.push(k); }); } catch (e) {}
      }
      return ks.sort();
    }
  };
  // Kişisel depo: her öğretmen (yönetici dahil) KENDİ klasörüne yazar ve okur (Öğretmen Dosyası, ürettiği belgeler, EBA raporları).
  // Yerel anahtar 'kisi/' önekli (yönetici şablonlarıyla karışmaz). Girişsiz kullanımda yalnız bu tarayıcıda.
  function yk(key) { return 'kisi/' + ((bulut && bulut.ben) || 'misafir') + '/' + key; } // aynı tarayıcıda başka kişi girerse onun listesi görünmez
  api._bulutYaz = bulutYaz; // test kancası
  /* Buluta yazılamayan kişisel anahtarlar ("kirli"): bu tarayıcıda kalır, okuma önce yereli kullanır (buluttaki eski kopya üstüne binmesin),
     tekrar() hepsini yeniden yükler. Sessiz yedek yok: ekranlar kirli() doluysa uyarı + "Tekrar dene" gösterir. */
  function kirliAnahtar() { return (root.FEN_TEST ? 'test_' : '') + 'fen_kirli_' + ((bulut && bulut.ben) || 'misafir'); }
  function kirliOku() { try { var v = JSON.parse(localStorage.getItem(kirliAnahtar()) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function kirliYaz(L) { try { if (L.length) localStorage.setItem(kirliAnahtar(), JSON.stringify(L)); else localStorage.removeItem(kirliAnahtar()); } catch (e) {} }
  function kirliIsaret(key, var_) { var L = kirliOku().filter(function (k) { return k !== key; }); if (var_) L.push(key); kirliYaz(L); }
  var BULUT_YOK = 'Buluta kaydedilemedi, yalnızca bu tarayıcıda duruyor';
  api.kisi = {
    uyari: '',
    hata: '', // son bulut hatasının ham metni
    bulutta: function () { return !!(bulut && bulut.client && bulut.ben); },
    kirli: function () { return this.bulutta() ? kirliOku() : []; },
    async kaydet(key, deger) {
      await yerel.put(yk(key), deger); this.uyari = ''; this.hata = ''; if (bulut && bulut.ben) onbSil(yol(bulut.ben, key));
      if (this.bulutta()) {
        var h = await bulutYaz(yol(bulut.ben, key), deger);
        if (h) { this.hata = h; this.uyari = BULUT_YOK + ' (' + h + ')'; }
        kirliIsaret(key, !!h);
      }
      return !this.uyari;
    },
    // Buluta yazılamamış anahtarları yereldeki kopyadan yeniden yükler. Dönen: '' (hepsi tamam) ya da hata metni
    async tekrar() {
      if (!this.bulutta()) return 'Giriş yapılmadı.';
      var L = kirliOku(), son = '';
      for (var i = 0; i < L.length; i++) {
        var key = L[i], v = await yerel.get(yk(key));
        if (v === undefined) { kirliIsaret(key, false); continue; } // yerelde de yok (silinmiş)
        var h = await bulutYaz(yol(bulut.ben, key), v); onbSil(yol(bulut.ben, key));
        if (h) son = h; else kirliIsaret(key, false);
      }
      this.hata = son; this.uyari = son ? BULUT_YOK + ' (' + son + ')' : '';
      return this.uyari;
    },
    async oku(key) { // önce bulut (başka bilgisayarda eklenmiş olabilir), yoksa yerel; buluta yazılamamışsa yerel
      if (this.bulutta() && kirliOku().indexOf(key) >= 0) { var yk0 = await yerel.get(yk(key)); if (yk0 !== undefined) return yk0; }
      if (this.bulutta()) {
        try { var ab = await onbIndir(yol(bulut.ben, key)); if (ab) { var v = /\.json$/.test(key) ? JSON.parse(new TextDecoder().decode(ab)) : ab; await yerel.put(yk(key), v); return v; } } catch (e) {}
      }
      var y = await yerel.get(yk(key)); return y === undefined ? null : y;
    },
    async sil(key) { await yerel.del(yk(key)); kirliIsaret(key, false); if (bulut && bulut.ben) onbSil(yol(bulut.ben, key)); if (this.bulutta()) { try { await bulut.client.storage.from('office-files').remove([yol(bulut.ben, key)]); } catch (e) {} } }
  };
  root.FEN = Object.assign(root.FEN || {}, { depo: api });
})(typeof window !== 'undefined' ? window : globalThis);
