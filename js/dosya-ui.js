/* İdari İşlemler, Öğretmen Dosyası, EBA sınav raporu (eski office.js openIdari/openDosya).
   F.belgeler: öğretmenin kendi klasöründeki kayıt dizini ('belge/dizin.json' + 'belge/<id>').
   Adresler: #/evrak/idari[/d1b|d1s|d2b|d2s], #/evrak/dosya[/yukle|idari|rehber|kulup|mevzuat], #/evrak/eba */
(function (root) {
  'use strict';
  var F = root.FEN, D = F.dosya;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var DIZIN = 'belge/dizin.json';

  /* ---------- kayıt dizini ---------- */
  var sira = Promise.resolve(); // dizin yazımları üst üste binmesin
  function kuyruk(fn) { var p = sira.then(fn, fn); sira = p.catch(function () {}); return p; }
  async function dizin() { var l = await F.depo.kisi.oku(DIZIN); return Array.isArray(l) ? l : []; }
  function yeniId() { return 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  var belgeler = {
    liste: dizin,
    // meta: {ad, tur, bolum, dilim, donem, aile, sinif, ders, sinav, mime, ortak}; bytes: ArrayBuffer. Aynı belge yeniden üretilirse üzerine yazılır.
    ekle: function (meta, bytes) {
      return kuyruk(async function () {
        var L = await dizin(), esler = L.filter(function (k) { return D.ayniMi(k, meta); }), eski = esler[0];
        var k = Object.assign({}, meta, { id: eski ? eski.id : yeniId(), zaman: new Date().toISOString(), boyut: bytes.byteLength });
        var ok = await F.depo.kisi.kaydet('belge/' + k.id, bytes), u1 = F.depo.kisi.uyari;
        var fazla = esler.slice(1).map(function (x) { return x.id; }); // aynı belgenin eski kopyaları (ör. önceki şube sayısıyla sınıf listesi)
        for (var fi = 0; fi < fazla.length; fi++) { try { await F.depo.kisi.sil('belge/' + fazla[fi]); } catch (e) {} }
        L = L.filter(function (x) { return x.id !== k.id && fazla.indexOf(x.id) < 0; }); L.unshift(k);
        await F.depo.kisi.kaydet(DIZIN, L);
        return { kayit: k, uyari: u1 || F.depo.kisi.uyari, ok: ok && !F.depo.kisi.uyari };
      });
    },
    guncelle: function (id, degis) {
      return kuyruk(async function () { var L = await dizin(); L.forEach(function (k) { if (k.id === id) Object.assign(k, degis); }); await F.depo.kisi.kaydet(DIZIN, L); return F.depo.kisi.uyari; });
    },
    sil: function (id) {
      return kuyruk(async function () { var L0 = await dizin(), pdfVar = L0.some(function (k) { return k.id === id && k.pdf; }), L = L0.filter(function (k) { return k.id !== id; }); await F.depo.kisi.kaydet(DIZIN, L); await F.depo.kisi.sil('belge/' + id); if (pdfVar) { try { await F.depo.kisi.sil('belge/' + id + '.pdf'); } catch (e) {} } return F.depo.kisi.uyari; });
    },
    async dosya(k) { return k.paylasilan ? F.depo.ortakOku('belge/' + k.id) : F.depo.kisi.oku('belge/' + k.id); },
    // Yöneticinin "tüm öğretmenlere" işaretlediği yüklemeleri (yönetici kendisi bunları zaten kendi listesinde görür)
    async ortaklar(yoneticiMi) {
      if (yoneticiMi) return [];
      var l = await F.depo.ortakOku(DIZIN); if (!Array.isArray(l)) return [];
      // FAZ 10: yöneticinin yüklediği her belge ortak (eski 'ortak:false' kayıtlar da; o kutu işaretsiz varsayılandı); yalnız gizli:true hariç
      return l.filter(function (k) { return k.tur === 'yukleme' && !k.gizli; }).map(function (k) { return Object.assign({}, k, { paylasilan: true }); });
    }
  };
  belgeler.bosta = function () { return sira; }; // FAZ 19: indirme, sıradaki bulut kayıtları bitince başlar
  F.belgeler = belgeler;

  // Evrak ekranından indirilen belgeyi kendi dosyasına da kaydet (sessiz; uyarıyı döndürür)
  belgeler.uretilen = async function (o, bytes) {
    var yer = D.aileYeri(o.aile, o.sablonAd || o.ad);
    try {
      var r = await belgeler.ekle({ tur: 'uretilen', ad: o.ad, sablonAd: o.sablonAd || '', aile: o.aile, bolum: yer.bolum, dilim: yer.dilim, donem: D.donemTahmin(o.sablonAd || o.ad, o.ay, new Date()), sinif: o.sinif || '', ders: o.ders || '',
        mime: o.mime || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', dosyaAdi: o.dosyaAdi, pdf: !!o.pdfBayt }, bytes);
      // zümre/ŞÖK: PDF koddan üretilir (Word'le aynı sayfalama), Word'den çevrilmez; aynı kimlikle yanında saklanır
      var u2 = ''; if (o.pdfBayt && r.kayit) { try { await F.depo.kisi.kaydet('belge/' + r.kayit.id + '.pdf', o.pdfBayt); u2 = F.depo.kisi.uyari; } catch (e) { u2 = e.message; } }
      return r.ok && !u2 ? '' : (r.uyari || u2);
    } catch (e) { return 'Öğretmen dosyasına kaydedilemedi: ' + e.message; }
  };

  /* ---------- ekranlar ---------- */
  var app, S, BEN;
  function yonetici() { return !!(BEN && BEN.admin); }
  function geri(h, ad) { return '<div class="btns no-print"><a class="btn x" href="' + h + '">← ' + esc(ad) + '</a></div>'; }
  function tarih(z) { try { return new Date(z).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function bulutNotu() { return F.depo.kisi.bulutta() ? '' : '<div class="note">Giriş yapılmadığı için kayıtlar yalnız bu tarayıcıda tutulur.</div>'; }
  var TUR_AD = { uretilen: 'Sistemde hazırlandı', yukleme: 'Yüklendi', eba: 'EBA raporu' };

  async function render(el, ctx, args) {
    app = el; S = ctx.S; BEN = ctx.BEN;
    var a = args[0], b = args[1];
    if (a === 'idari') return b ? idariDonem(b) : idari();
    if (a === 'eba') return eba();
    if (b === 'yukle') return yonetici() ? yukle() : (location.replace('#/evrak/dosya'), undefined);
    if (b) return bolumEkrani(b);
    return dosyaAna();
  }
  async function hepsi() { var l = await belgeler.liste(), o = []; try { o = await belgeler.ortaklar(yonetici()); } catch (e) {} return l.concat(o); }

  // tablo: kayıtlar (sil: kendi kaydıysa)
  // FAZ 15: belge türüne göre indirme düğmeleri: Word → PDF + Word, Excel → PDF + Word + Excel, PDF → PDF, diğer → İndir
  function turu(k) { var a = (k.dosyaAdi || k.ad || '') + ' ' + (k.mime || ''); return /pdf/i.test(k.mime || '') || /\.pdf$/i.test(k.dosyaAdi || '') ? 'pdf' : /wordprocessingml|\.docx\b/i.test(a) ? 'docx' : /spreadsheetml|\.xlsx\b/i.test(a) ? 'xlsx' : ''; }
  function yillikMi(k) { return k.aile === 'yillik' || /y[ıi]ll[ıi]k[\s_-]*plan/i.test((k.ad || '') + ' ' + (k.dosyaAdi || '') + ' ' + (k.sablonAd || '')); }
  /* ORTAK BELGE SATIRI (Evrak kartları, İdari İşlemler, Öğretmen Dosyası, EBA): solda tür rozeti, ortada ad (en çok 2 satır, tam ad
     title'da ve dokununca), altında tarih · ekleyen; sağda küçük düğmeler. PDF birincil, Word/Excel ikincil, Sil yalnız ops.sil ile
     (yalnız Evrak kartları ve EBA kartı verir; silinen belge her listeden gider, çünkü hepsi aynı dizini okur). */
  var SVG_IN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SVG_SIL = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2m-7 0 1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* yüklenen Kapak, İçindekiler, Bayrak ve Atatürk, And, İstiklal Marşı, Hitabe: yalnız Word */
  function yalnizWord(k) { if (k.tur !== 'yukleme') return false; var y = D.yeriBul(k); return y.bolum === 'idari' && /^(ataturk|istiklal|hitabe)$/.test(y.dilim); }
  function acDugme(k) {
    var id = esc(k.id), b = function (mod, yazi, sinif) { return '<button class="bl-b ' + sinif + '" type="button" data-ac="' + id + '"' + (mod ? ' data-mod="' + mod + '"' : '') + ' title="' + yazi + ' olarak indir">' + SVG_IN + '<span>' + yazi + '</span></button>'; }, t = turu(k);
    if (t === 'docx' && yalnizWord(k)) return b('', 'Word', 'bl-ik2');
    if (t === 'docx') return b('pdf', 'PDF', 'bl-pdf') + b('', 'Word', 'bl-ik2');
    if (t === 'xlsx' && yillikMi(k)) return b('', 'Excel', 'bl-ik2'); // FAZ 18: yıllık plan yalnız Excel
    if (t === 'xlsx') return b('pdf', 'PDF', 'bl-pdf') + b('word', 'Word', 'bl-ik2') + b('', 'Excel', 'bl-ik2');
    if (t === 'pdf') return b('', 'PDF', 'bl-pdf');
    return b('', 'İndir', 'bl-ik2');
  }
  var ROZET = { docx: ['WORD', 'bl-w'], xlsx: ['EXCEL', 'bl-x'], pdf: ['PDF', 'bl-p'] };
  function ekleyen(k) { return k.paylasilan ? 'Yönetici' : k.tur === 'eba' ? 'EBA raporu' : k.tur === 'yukleme' ? 'Yüklendi' : 'Sistemde hazırlandı'; }
  var TEKRAR = '<button class="bl-tekrar" type="button" data-bulut-tekrar>Tekrar dene</button>';
  function tablo(L, ops) {
    ops = ops || {}; var kirli = (F.depo.kisi.kirli && F.depo.kisi.kirli()) || [];
    return '<ul class="belge-liste">' + L.map(function (k) {
      var r = ROZET[turu(k)] || ['DOSYA', 'bl-d'], alt = ''; /* kural: belge listelerinde tarih, saat, yükleyen gösterilmez */
      var bekl = !k.paylasilan && (kirli.indexOf('belge/' + k.id) >= 0);
      return '<li class="belge-satir"><span class="bl-ik ' + r[1] + '">' + r[0] + '</span><div class="bl-ad"><span class="bl-baslik" title="' + esc(k.ad) + '">' + esc(k.ad) + '</span>' +
        (alt || k.guncelDegil ? '<small>' + esc(alt) + (k.guncelDegil ? '<span class="bl-eski">' + esc(k.guncelDegil) + '</span>' : '') + '</small>' : '') +
        (bekl ? '<small class="bl-bulut">Buluta kaydedilemedi, yalnızca bu tarayıcıda duruyor. ' + TEKRAR + '</small>' : '') + '</div>' +
        '<div class="bl-is">' + acDugme(k) + (ops.sil && !k.paylasilan ? '<button class="bl-b bl-sil" type="button" data-sil="' + esc(k.id) + '" title="Sil" aria-label="' + esc(k.ad) + ' sil">' + SVG_SIL + '<span>Sil</span></button>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }
  belgeler.satirlar = tablo;
  // Buluta yazılamamış kayıt varsa sayfanın üstünde tek uyarı + Tekrar dene
  function bulutUyari() { var n = (F.depo.kisi.kirli && F.depo.kisi.kirli().length) || 0; return n ? '<div class="bad bulut-uyari" role="alert">Buluta kaydedilemedi, yalnızca bu tarayıcıda duruyor (' + n + ' kayıt). ' + TEKRAR + '</div>' : ''; }
  belgeler.bulutUyari = bulutUyari;
  belgeler.uyariHtml = function (u) { return u ? esc(u) + (/Buluta kaydedilemedi/.test(u) ? ' ' + TEKRAR : '') : ''; };
  // tablo düğmeleri (tek dinleyici). Sil yalnız data-sil olan (Evrak kartı) düğmede.
  function baglaTablo(kutu, L, yenile) {
    kutu.onclick = async function (e) {
      var bs = e.target.closest('.bl-baslik'); if (bs) { bs.classList.toggle('acik'); return; } // dokununca tam ad
      var t = e.target.closest('[data-ac],[data-sil]'); if (!t) return; // FAZ 19: Taşı yok
      var id = t.getAttribute('data-ac') || t.getAttribute('data-sil'), k = L.filter(function (x) { return x.id === id; })[0]; if (!k) return;
      if (t.hasAttribute('data-ac')) return ac(k, t, t.getAttribute('data-mod'));
      /* Sil: telefonda confirm() penceresi bazı tarayıcı/uygulama görünümlerinde açılmıyor ya da geç açılıyordu.
         Artık iki dokunuş: ilki düğmeyi "Emin misin?" yapar (4 sn), ikincisi siler. Satır hemen listeden kalkar,
         bulut işlemi arkada sürer; hata olursa uyarı verilir ve liste yeniden çizilir. */
      if (t.hasAttribute('data-sil')) {
        if (!t.classList.contains('sil-onay')) {
          kutu.querySelectorAll('.sil-onay').forEach(function (b) { b.classList.remove('sil-onay'); var s = b.querySelector('span'); if (s) s.textContent = 'Sil'; });
          t.classList.add('sil-onay'); var sp = t.querySelector('span'); if (sp) sp.textContent = 'Emin misin?'; t.setAttribute('aria-label', '"' + k.ad + '" silinsin mi? Onaylamak için yeniden dokun');
          clearTimeout(t._z); t._z = setTimeout(function () { t.classList.remove('sil-onay'); if (sp) sp.textContent = 'Sil'; }, 4000);
          return;
        }
        clearTimeout(t._z); t.disabled = true;
        var satir = t.closest('li, tr'); if (satir) { satir.style.transition = 'opacity .15s'; satir.style.opacity = '0'; setTimeout(function () { satir.remove(); }, 160); }
        L = L.filter(function (x) { return x.id !== id; });
        var u = await belgeler.sil(id); if (u) { alert(u); return yenile(); }
        return;
      }
    };
  }
  // "Tekrar dene": buluta yazılamayan kayıtları yeniden yükler, sonra sayfayı yeniden çizer
  if (typeof document !== 'undefined') document.addEventListener('click', async function (e) {
    var t = e.target.closest && e.target.closest('[data-bulut-tekrar]'); if (!t) return; e.preventDefault();
    t.disabled = true; t.textContent = 'Deneniyor...';
    var u = await F.depo.kisi.tekrar();
    if (u) { t.disabled = false; t.textContent = 'Tekrar dene'; alert(u); return; }
    root.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  /* Evrak kartındaki belge listesi (PDF / Word / Sil). filtre(k): hangi kayıtlar. ops.sil: true (varsayılan) */
  belgeler.kutu = async function (el, filtre, bosYazi, ops) {
    if (!el) return; ops = Object.assign({ sil: true }, ops || {}); var tok = el._kutuTok = (el._kutuTok || 0) + 1;
    if (!ops.sessiz) el.innerHTML = '<p class="mut">Yükleniyor...</p>';
    var L = []; try { L = (await belgeler.liste()).filter(function (k) { return (ops.ebaDa ? (k.tur === 'uretilen' || k.tur === 'eba') : k.tur === 'uretilen') && filtre(k); }); } catch (e) { el.innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; return; }
    if (tok !== el._kutuTok) return L.length; /* bu arada başka sınıf seçildi */
    L = D.sirala(L); if (ops.sira) L = L.map(function (k, i) { return [ops.sira(k), i, k]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    el.innerHTML = L.length ? tablo(L, ops) : (bosYazi === '' ? '' : '<p class="mut bl-bos">' + esc(bosYazi || 'Henüz belge yok.') + '</p>');
    baglaTablo(el, L, function () { belgeler.kutu(el, filtre, bosYazi, Object.assign({}, ops, { sessiz: true })); });
    return L.length;
  };
  function kapakBilgi() { var bi = (S && S.bilgi) || {}; var B = BEN || {}; return { okul: B.okul || bi.okul || '', yil: B.yil || bi.yil || '', brans: B.ders || bi.ders || '', ogretmen: B.ogretmen || bi.ogretmen || '' }; }
  belgeler.kapakBilgi = kapakBilgi;
  async function ac(k, dugme, mod) {
    var w = null, t = turu(k);
    if (dugme) dugme.disabled = true;
    try {
      if (mod === 'pdf' && k.pdf && !k.paylasilan) { // kayıtla birlikte üretilmiş PDF (zümre/ŞÖK)
        var pb = null; try { pb = await F.depo.kisi.oku('belge/' + k.id + '.pdf'); } catch (e) {}
        if (pb) { indirBayt(pb, String(k.dosyaAdi || k.ad || 'belge').replace(/\.docx$/i, '') + '.pdf', 'application/pdf'); return; }
      }
      var b = await belgeler.dosya(k); if (!b) throw new Error('Dosya bulunamadı.');
      // FAZ 10: kapak Word'ü indiren öğretmenin okul, yıl, branş ve adıyla doldurulur (kayıttaki dosya değişmez)
      if (F.kapak && F.kapak.kapakMi(k)) { try { b = (await F.kapak.docx(b, kapakBilgi())).bytes; } catch (e) { console.warn('kapak doldurulamadı', e); } }
      if (mod && F.indir && t === 'docx' && mod === 'pdf') { await F.indir.docxPdf(b, k.ad || k.dosyaAdi); return; }
      if (mod && F.indir && t === 'xlsx') { await F.indir.excelCevir(b, mod, k.ad || k.dosyaAdi); return; }
      var url = URL.createObjectURL(new Blob([b], { type: k.mime || 'application/octet-stream' }));
      if (w) w.location.href = url;
      else { var a = document.createElement('a'); a.href = url; a.download = (k.dosyaAdi || k.ad).replace(/[\\/:*?"<>|]+/g, '-'); document.body.appendChild(a); a.click(); a.remove(); }
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    } catch (e) { if (w) w.close(); alert(e.message); } finally { if (dugme) dugme.disabled = false; }
  }
  function indirBayt(b, ad, mime) {
    var url = URL.createObjectURL(new Blob([b], { type: mime })), a = document.createElement('a');
    a.href = url; a.download = ad.replace(/[\\/:*?"<>|]+/g, '-'); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function donemSecenekleri(sec, bosAd) { return '<option value="">' + esc(bosAd || 'Dönem yok') + '</option>' + D.DONEMLER.map(function (d) { return '<option value="' + d.id + '"' + (d.id === sec ? ' selected' : '') + '>' + d.ad + '</option>'; }).join(''); }
  /* İdari İşlemler */
  async function idari() {
    // yalnız 4 dönem kartı (2x2); EBA sınav raporu yüklemesi Evrak > Rehberlik > Raporlar kartında, kayıtları dönem listelerinde
    app.innerHTML = geri('#/ana', 'Ana Sayfa') + '<h1>İdari İşlemler</h1>' + bulutNotu() + bulutUyari() + '<div class="tiles" id="dI"><p class="mut">Yükleniyor...</p></div>';
    var L = []; try { L = await hepsi(); } catch (e) {}
    $('dI').innerHTML = D.DONEMLER.map(function (d) { var n = L.filter(function (k) { return D.donemde(k, d.id); }).length; return '<a class="tile ic" href="#/evrak/idari/' + d.id + '">' + d.ad + '<small class="etiket">' + (n ? n + ' belge' : 'Belge yok') + '</small></a>'; }).join('');
  }
  async function idariDonem(did) {
    var d = D.donem(did); if (!d) { location.hash = '#/evrak/idari'; return; }
    app.innerHTML = geri('#/evrak/idari', 'İdari İşlemler') + '<h1>' + d.ad + '</h1>' + bulutNotu() + bulutUyari() + '<div id="dL"><p class="mut">Yükleniyor...</p></div>';
    var L = []; try { L = await hepsi(); } catch (e) { $('dL').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; return; }
    var T = D.donemListesi(L, did, true), G = T.filter(function (g) { return g.kayitlar.length; }), B = T.filter(function (g) { return !g.kayitlar.length; });
    $('dL').innerHTML = T.length ? G.map(function (g) { return '<div class="panel madde"><h2 style="margin-top:0">' + (g.no ? '<span class="madde-no">' + g.no + '</span>' : '') + esc(g.bant) + '</h2>' + tablo(g.kayitlar) + '</div>'; }).join('') + (B.length ? '<div class="panel"><h2 style="margin-top:0">Henüz belgesi olmayanlar</h2><ul class="bos-madde">' + B.map(function (g) { return '<li><span class="madde-no">' + g.no + '</span>' + esc(g.bant) + '</li>'; }).join('') + '</ul></div>' : '') : '<div class="panel"><p class="mut">Bu döneme ait belge yok.</p></div>';
    baglaTablo($('dL'), L, function () { idariDonem(did); });
  }

  /* Öğretmen Dosyası */
  async function dosyaAna() {
    app.innerHTML = geri('#/ana', 'Ana Sayfa') + '<h1>Öğretmen Dosyası</h1>' + bulutNotu() + bulutUyari() +
      '<div class="tiles" id="dA"><p class="mut">Yükleniyor...</p></div>';
    var L = []; try { L = await hepsi(); } catch (e) {}
    function say(f) { var n = L.filter(f).length; return n ? n + ' dosya' : 'Boş'; }
    // FAZ 5: öğretmende "Dosya yükle" kartı yok (belgeler evrak/plan ekranlarından kendiliğinden gelir); yönetici ortak mevzuat yükler
    $('dA').innerHTML = (yonetici() ? '<a class="tile proje" href="#/evrak/dosya/yukle">Dosya yükle<small class="etiket">' + say(function (k) { return k.tur === 'yukleme' && !k.paylasilan; }) + '</small></a>' : '') +
      D.BOLUMLER.map(function (b) { return '<a class="tile ic" href="#/evrak/dosya/' + b.id + '">' + esc(b.ad) + '<small class="etiket">' + say(function (k) { return k.bolum === b.id && !D.eskiToplanti(k); }) + '</small></a>'; }).join(''); // FAZ 19: EBA kartı Evrak'ta
  }
  /* FAZ 10: sınıf listeleri sistemden (öğretmenin kayıtlı öğrencileri). idari/siniflar = dersine girdiği bütün şubeler (her şube ayrı sayfa),
     rehber/liste = seçilen tek şube (sınıf öğretmenliği). Üretilen Word ilgili maddeye "Sistemde hazırlandı" olarak kaydedilir ve iner. */
  function subeListesi() { return ((BEN && BEN.subeler) || []).map(function (s) { return String(s).replace(/\s+/g, ''); }).filter(Boolean).sort(function (a, b) { return a.localeCompare(b, 'tr', { numeric: true }); }); }
  function olusturHtml(bid, did) {
    if (!BEN || !BEN.id || !F.planDocx || !F.planDocx.sinifListesiDocx) return '';
    var S_ = subeListesi();
    if (bid === 'idari' && did === 'siniflar') return '<div class="btns" style="margin-top:8px"><button class="btn o" type="button" data-olustur="tum"' + (S_.length ? '' : ' disabled') + '>Sistemden oluştur (' + S_.length + ' şube)</button></div>';
    if (bid === 'rehber' && did === 'liste') return '<div class="btns" style="margin-top:8px;align-items:center"><select id="dLsS" style="width:auto;margin:0">' + S_.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select><button class="btn o" type="button" data-olustur="tek"' + (S_.length ? '' : ' disabled') + '>Sistemden oluştur</button></div>';
    return '';
  }
  async function subeOgrencileri(subeler) {
    var R = {}; subeler.forEach(function (s) { R[s] = []; });
    var c = F.supa && F.supa.istemci && F.supa.istemci();
    if (c && BEN && BEN.id) {
      var r = await c.from('students').select('school_no, name, grade, branch').eq('teacher_id', BEN.id); if (r.error) throw new Error(r.error.message);
      (r.data || []).forEach(function (o) {
        var b = String(o.branch || '').replace(/\s+/g, ''), harf = b.split('/').pop(), tam = b.indexOf('/') > 0 ? b : String(o.grade) + '/' + harf;
        if (R[tam] && !/not bilgisi/i.test(o.name || '')) R[tam].push({ no: o.school_no, ad: o.name });
      });
    }
    return R;
  }
  async function sinifListesiOlustur(tur, dugme, yenile) {
    var subeler = tur === 'tek' ? [$('dLsS') && $('dLsS').value].filter(Boolean) : subeListesi(); if (!subeler.length) return;
    dugme.disabled = true; var eski = dugme.textContent; dugme.textContent = 'Hazırlanıyor...';
    try {
      var R = await subeOgrencileri(subeler), kb = kapakBilgi(), bos = subeler.filter(function (s) { return !R[s].length; });
      if (bos.length === subeler.length) throw new Error('Bu ' + (subeler.length > 1 ? 'şubelerde' : 'şubede') + ' kayıtlı öğrenci yok (sınıf sayfasından öğrenci ekle).');
      var bytes = await F.planDocx.sinifListesiDocx({ okul: kb.okul, yil: kb.yil, ogretmen: kb.ogretmen, ders: F.kapak ? F.kapak.bransAd(kb.brans) : kb.brans },
        subeler.filter(function (s) { return R[s].length; }).map(function (s) { return { sube: s, ogrenciler: R[s] }; }), root.JSZip);
      // 7d: ad yazılan şube sayısıyla; öğrencisiz şube atlanırsa sayı düğmedekinden az olur → ekranda açıkça söylenir. tumSubeler: güncellik denetimi
      var ad = tur === 'tek' ? subeler[0] + ' Sınıf Listesi' : 'Dersine Girilen Sınıfların Güncel Listesi (' + (subeler.length - bos.length) + ' şube)', dosyaAdi = F.dosyaAdiUzanti(ad + '.docx');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); a.download = dosyaAdi; document.body.appendChild(a); a.click(); a.remove();
      var r = await belgeler.ekle({ tur: 'uretilen', ad: ad, sablonAd: ad, aile: tur === 'tek' ? 'sinifListe' : 'siniflar', bolum: tur === 'tek' ? 'rehber' : 'idari', dilim: tur === 'tek' ? 'liste' : 'siniflar', donem: D.donemTahmin(ad, '', new Date()),
        sinif: tur === 'tek' ? subeler[0] : '', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', dosyaAdi: dosyaAdi, tumSubeler: subeler.slice(), subeler: subeler.filter(function (s) { return R[s].length; }) },
        bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes);
      sonMesaj = { tur: tur, html: (r.ok ? '<p class="ok">Oluşturuldu ve buluta kaydedildi.</p>' : '<p class="bad">' + belgeler.uyariHtml(r.uyari) + '</p>') +
        (bos.length ? '<p class="note">Öğrencisi olmayan şube listeye alınmadı: ' + esc(bos.join(', ')) + '</p>' : '') };
      yenile();
    } catch (e) { alert(e.message); dugme.disabled = false; dugme.textContent = eski; }
  }
  var sonMesaj = null; // sınıf listesi oluşturma sonucu (sayfa yeniden çizildikten sonra düğmenin altında gösterilir)
  // 7d: listedeki sınıf listesi öğretmenin bugünkü şubeleriyle aynı mı? Değilse satırda "güncel değil, yeniden oluştur"
  function guncellik(L) {
    var simdi = subeListesi().join(',');
    L.forEach(function (k) {
      if (k.aile !== 'siniflar') return;
      var eski = Array.isArray(k.tumSubeler) ? k.tumSubeler.join(',') : null, m = /\((\d+) şube\)/.exec(k.ad || '');
      var degisti = eski !== null ? eski !== simdi : (m && +m[1] !== subeListesi().length);
      k.guncelDegil = degisti ? 'Güncel değil (şubelerin değişti), yeniden oluştur' : '';
    });
  }
  /* günlük planlar: sınıf seçilir, yalnız o sınıfın planları listelenir (sınıfı belli olmayan yükleme her seçimde görünür) */
  var gunlukSec = '';
  function planSinif(k) { var m = /^\s*(\d)/.exec(k.sinif || '') || /(\d)\s*\.?\s*s[ıi]n[ıi]f/i.exec(k.ad || k.dosyaAdi || ''); return m ? m[1] : ''; }
  function gunlukSuz(L) { return !gunlukSec ? [] : L.filter(function (k) { var s = planSinif(k); return !s || s === gunlukSec; }); }
  function gunlukHtml(L) {
    var S_ = L.map(planSinif).filter(function (s, i, a) { return s && a.indexOf(s) === i; }).sort(); if (!S_.length) return tablo(L);
    gunlukSec = ''; /* liste ancak sınıf seçilince açılır */
    return '<label style="max-width:220px">Sınıf<select id="dGs"><option value="">Sınıf seç</option>' + S_.map(function (s) { return '<option value="' + s + '">' + s + '. Sınıf</option>'; }).join('') + '</select></label><div id="dGl" style="margin-top:10px"></div>';
  }
  async function bolumEkrani(bid) {
    var b = D.bolum(bid); if (!b) { location.hash = '#/evrak/dosya'; return; }
    app.innerHTML = geri('#/evrak/dosya', 'Öğretmen Dosyası') + '<h1>' + esc(b.ad) + '</h1>' + bulutNotu() + bulutUyari() + '<div class="btns">' + (yonetici() ? '<a class="btn o" href="#/evrak/dosya/yukle">+ Dosya yükle</a>' : '') + '' + '</div><div id="dL"><p class="mut">Yükleniyor...</p></div>';
    var L = []; try { L = await hepsi(); } catch (e) { $('dL').innerHTML = '<p class="bad">' + esc(e.message) + '</p>'; return; }
    guncellik(L);
    var mesaj = sonMesaj; sonMesaj = null;
    // FAZ 9: "İçindekiler" sırası: her madde numaralı başlık; belgesi olmayan madde de görünür ("Belge yok"), içindekiler dışı ekler sonda
    var G = D.bolumListesi(L, bid, true), dolu = G.filter(function (g) { return g.kayitlar.length; }).length, ana = G.filter(function (g) { return !g.dilim.ek; });
    $('dL').innerHTML = /* FAZ 17: İçindekiler kutusu ve açıklama satırı kaldırıldı */


      // belgesi olan (ya da sistemden oluşturulabilen) maddeler kart; boş maddeler altta tek kutuda kısa liste
      G.filter(function (g) { return g.kayitlar.length || olusturHtml(bid, g.dilim.id); }).map(function (g) {
        return '<div class="panel madde" id="dM_' + esc(g.dilim.id) + '"><h2 style="margin-top:0">' + (g.sira ? '<span class="madde-no">' + g.sira + '</span>' : '') + esc(g.dilim.ad) + '</h2>' +
          (!g.kayitlar.length ? '' : g.dilim.id === 'gunluk' ? gunlukHtml(g.kayitlar) : tablo(g.kayitlar)) + olusturHtml(bid, g.dilim.id) +
          (mesaj && olusturHtml(bid, g.dilim.id) ? '<div class="olustur-sonuc">' + mesaj.html + '</div>' : '') + '</div>';
      }).join('') + (function () {
        var B = G.filter(function (g) { return !g.kayitlar.length && !olusturHtml(bid, g.dilim.id) && !g.dilim.ek; });
        return B.length ? '<div class="panel"><h2 style="margin-top:0">Henüz belgesi olmayanlar</h2><ul class="bos-madde">' + B.map(function (g) { return '<li>' + (g.sira ? '<span class="madde-no">' + g.sira + '</span>' : '') + esc(g.dilim.ad) + '</li>'; }).join('') + '</ul></div>' : '';
      })();
    $('dL').addEventListener('click', function (e) {
      var o = e.target.closest && e.target.closest('[data-olustur]'); if (o) { e.preventDefault(); e.stopPropagation(); return sinifListesiOlustur(o.getAttribute('data-olustur'), o, function () { bolumEkrani(bid); }); }
      var t = e.target.closest && e.target.closest('[data-git]'); if (!t) return; e.preventDefault(); var p = $('dM_' + t.getAttribute('data-git')); if (p) p.scrollIntoView({ behavior: 'smooth' });
    }, true);
    if ($('dGs')) $('dGs').onchange = function () { gunlukSec = this.value; $('dGl').innerHTML = gunlukSec ? tablo(gunlukSuz(G.filter(function (g) { return g.dilim.id === 'gunluk'; })[0].kayitlar)) : ''; };
    baglaTablo($('dL'), L, function () { bolumEkrani(bid); });
  }
  function oku(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.readAsArrayBuffer(f); }); }
  async function yukle() {
    app.innerHTML = geri('#/evrak/dosya', 'Öğretmen Dosyası') + '<h1>Dosya yükle</h1>' + bulutNotu() +
      '<div class="panel">' +
      '<div class="grid2"><label>Bölüm<select id="yBol"><option value="auto">Adına göre yerleştir</option>' + D.BOLUMLER.map(function (b) { return '<option value="' + b.id + '">' + esc(b.ad) + '</option>'; }).join('') + '</select></label>' +
      '<label>İdari İşlemler dönemi<select id="yDon">' + donemSecenekleri('', 'Adından tahmin et') + '</select></label>' +
      (yonetici() ? '<label><span><input type="checkbox" id="yOrt" checked style="width:auto"> Tüm öğretmenler görsün (kapak, mevzuat, Atatürk belgeleri gibi; işareti kaldırırsan yalnız sende kalır)</span></label>' : '') +
      '<label>Dosyalar<input type="file" id="yDos" multiple></label></div><div class="btns"><button class="btn o" id="yKay">Kaydet</button></div><div id="yD"></div></div>' +
      '<div class="panel"><h2 style="margin-top:0">Yüklediğin dosyalar</h2><div id="dL"><p class="mut">Yükleniyor...</p></div></div>';
    async function listele() {
      var L = (await belgeler.liste()).filter(function (k) { return k.tur === 'yukleme'; });
      L.forEach(function (k) { var y = D.yeriBul(k), b = D.bolum(y.bolum), d = D.dilim(y.bolum, y.dilim); k._yer = (b ? b.ad : '') + (d ? ' / ' + d.ad : ''); });
      $('dL').innerHTML = L.length ? '<table class="t2"><thead><tr><th style="text-align:left">Dosya</th><th>Yer</th><th>Dönem</th><th>Boyut</th><th></th></tr></thead><tbody>' + L.map(function (k) {
        var dn = D.donem(k.donem);
        return '<tr><td style="text-align:left">' + esc(k.ad) + (!k.gizli ? ' <small class="mut">(herkese açık)</small>' : ' <small class="mut">(yalnız sen)</small>') + '</td><td>' + esc(k._yer) + '</td><td>' + (dn ? dn.ad : '—') + '</td><td>' + D.boyutYaz(k.boyut) + '</td>' +
          '<td style="white-space:nowrap">' + acDugme(k) + ' <button class="btn r" data-sil="' + k.id + '">Sil</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="mut">Henüz dosya yüklemedin.</p>';
      baglaTablo($('dL'), L, listele);
    }
    $('yKay').onclick = async function () {
      var fs = Array.prototype.slice.call($('yDos').files || []), d = $('yD'), bt = this; if (!fs.length) { d.className = 'bad'; d.textContent = 'Dosya seç.'; return; }
      var sec = $('yBol').value, don = $('yDon').value, ortak = $('yOrt') ? $('yOrt').checked : false, tamam = 0, hata = [];
      bt.disabled = true;
      for (var i = 0; i < fs.length; i++) {
        var f = fs[i]; d.className = 'mut'; d.textContent = (i + 1) + '/' + fs.length + ': ' + f.name;
        if (f.size > D.SINIR) { hata.push(f.name + ' 8 MB üstü, atlandı'); continue; }
        try {
          var yer = D.yerlestir(f.name, 'auto'); if (yer.dilim === 'diger' && sec !== 'auto') yer = { bolum: sec, dilim: 'diger' };
          var r = await belgeler.ekle({ tur: 'yukleme', ad: f.name.replace(/\.[^.]+$/, ''), dosyaAdi: f.name, mime: f.type || '', bolum: yer.bolum, dilim: yer.dilim, donem: don || D.donemTahmin(f.name, '', null), ortak: ortak, gizli: !ortak }, await oku(f));
          if (r.uyari) hata.push(f.name + ': ' + r.uyari); tamam++;
        } catch (e) { hata.push(f.name + ': ' + e.message); }
      }
      bt.disabled = false; $('yDos').value = '';
      d.className = hata.length ? 'bad' : 'ok'; d.innerHTML = tamam + ' dosya kaydedildi.' + (hata.length ? '<br>' + hata.map(esc).join('<br>') : '');
      listele();
    };
    listele();
  }

  /* EBA sınav raporu */
  async function eba() {
    var sb = (BEN && BEN.subeler) || [], ders = (BEN && BEN.ders) || (S && S.bilgi && S.bilgi.ders) || '';
    // 9: EBA kartı Evrak > Rehberlik > Raporlar'da; yükleme, liste ve Sil burada. İdari İşlemler / Öğretmen Dosyası yalnız listeler.
    app.innerHTML = geri('#/evrak/rehberlik', 'Rehberlik') + '<h1>EBA Sınav Raporu</h1>' + bulutNotu() + bulutUyari() +
      '<div class="panel">' +
      '<div class="grid2"><label>Sınıf / şube' + (sb.length ? '<select id="eSb">' + sb.map(function (x) { return '<option' + (x === (S && (S.sinifSec || S.bilgi.sinif)) ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '<input id="eSb" placeholder="5/A">') + '</label>' +
      (ders ? '<input type="hidden" id="eDr" value="' + esc(ders) + '">' : '<label>Branş<input id="eDr"></label>') +
      '<label>Dönem<select id="eDn"><option value="1">1. dönem</option><option value="2"' + (new Date().getMonth() >= 1 && new Date().getMonth() <= 6 ? ' selected' : '') + '>2. dönem</option></select></label>' +
      '<label>Sınav<select id="eSn"><option value="1">1. sınav</option><option value="2">2. sınav</option></select></label>' +
      '<label>Rapor (PDF)<input type="file" id="eDos" accept="application/pdf,.pdf"></label></div><div class="btns"><button class="btn o" id="eKay">Yükle</button></div><div id="eD"></div></div>' +
      '<div class="panel"><h2 style="margin-top:0">Yüklenen sınav raporları</h2><div id="dL"><p class="mut">Yükleniyor...</p></div></div>';
    async function listele() {
      var L = D.sirala((await belgeler.liste()).filter(function (k) { return k.tur === 'eba'; }));
      $('dL').innerHTML = L.length ? tablo(L, { sil: true }) : '<p class="mut">Henüz rapor yüklenmedi.</p>';
      baglaTablo($('dL'), L, listele);
    }
    $('eKay').onclick = async function () {
      var f = ($('eDos').files || [])[0], d = $('eD'), sinif = $('eSb').value.replace(/\s+/g, '').toLocaleUpperCase('tr-TR'), bt = this;
      d.className = 'bad';
      if (!/^\d{1,2}(\/[A-ZÇĞİÖŞÜ]+)?$/.test(sinif)) { d.textContent = 'Sınıfı 5/A ya da 5 biçiminde yaz.'; return; }
      if (!$('eDr').value.trim()) { d.textContent = 'Branşı yaz.'; return; }
      if (!f) { d.textContent = 'PDF dosyasını seç.'; return; }
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { d.textContent = 'Yalnız PDF yüklenir.'; return; }
      if (f.size > D.SINIR) { d.textContent = 'Dosya 8 MB üstü.'; return; }
      bt.disabled = true; d.className = 'mut'; d.textContent = 'Yükleniyor...';
      try {
        var bytes = await oku(f), head = new Uint8Array(bytes.slice(0, 5)); if (String.fromCharCode.apply(null, head) !== '%PDF-') throw new Error('Bu dosya PDF değil.');
        var m = D.ebaKayit({ sinif: sinif, ders: $('eDr').value.trim(), donem: $('eDn').value, sinav: $('eSn').value });
        m.mime = 'application/pdf'; m.dosyaAdi = m.ad + '.pdf';
        var r = await belgeler.ekle(m, bytes);
        d.className = r.uyari ? 'bad' : 'ok'; d.innerHTML = r.uyari ? belgeler.uyariHtml(r.uyari) : esc('Kaydedildi: ' + m.ad); $('eDos').value = '';
      } catch (e) { d.className = 'bad'; d.textContent = e.message; } finally { bt.disabled = false; }
      listele();
    };
    listele();
  }

  F.dosyaUI = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);
