/* Öğretmen paneli ekranları. Adresler:
   #/panel                         (FAZ 7: eski "Öğretmen Paneli" yığını yok → #/ana)
   #/panel/sinif/<g>               sınıf sayfası: ders içerikleri, şubeler
   #/panel/kazanim[/<g>[/<hafta>]]  Kazanım: sınıf seçilir, çerçeveden haftanın kazanımları
   #/panel/sube/<sınıf>/<şube>/<sekme>   sekme: liste | quiz | olcek | rapor | ilerleme
   #/panel/icerik/<sınıf>          ders içerikleri (pptx, pdf, video, deney, quiz) */
(function (root) {
  'use strict';
  var F = root.FEN, O = F.ogretmen;
  var V = null, BENID = null, app = null, ctx = null, sec = {}; // sec: seçili ünite/bölüm/etkinlik (sekmeler arasında korunur)
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SEKME = { liste: 'Sınıf listesi', quiz: 'Quiz notları', olcek: 'Etkinlik ölçekleri', rapor: 'Rapor', ilerleme: 'Öğrenci ilerlemesi', deney: 'Deney takibi' };
  var TUR = { pptx: 'Konu anlatımı (PPTX)', pdf: 'PDF', video: 'Video', experiment: 'Deney', quiz: 'Quiz' };
  var SINIFLAR = ['5', '6', '7', '8'];

  function rozet(v, yuzde) {
    if (v === 'G') return '<span class="rz n">G</span>';
    if (v === '' || v == null || v === '-') return '<span class="rz n">-</span>';
    var n = parseFloat(v); if (isNaN(n)) return '<span class="rz n">' + esc(v) + '</span>';
    return '<span class="rz ' + (n >= 85 ? 'y' : n >= 50 ? 'o' : 'd') + '">' + (yuzde ? '%' : '') + n + '</span>';
  }
  function durum(id, cls, msg) { var d = document.getElementById(id); if (d) { d.className = cls; d.textContent = msg; } }
  function mesgul(btn, yazi) { if (!btn) return function () {}; var eski = btn.textContent; btn.disabled = true; btn.textContent = yazi || 'Kaydediliyor...'; return function () { btn.disabled = false; btn.textContent = eski; }; }
  function modal(baslik, icerik) {
    var m = document.createElement('div'); m.className = 'modal no-print';
    m.innerHTML = '<div class="modal-ic"><h2 style="margin-top:0">' + esc(baslik) + '</h2>' + icerik + '<div class="btns"><button class="btn x" data-kapat>Kapat</button></div></div>';
    m.onclick = function (e) { if (e.target === m || (e.target.closest && e.target.closest('[data-kapat]'))) m.remove(); };
    document.body.appendChild(m); return m;
  }

  async function veri(yeniden) {
    var ben = ctx.BEN;
    if (!V || BENID !== ben.id) { V = new F.OgretmenVeri(F.supa.istemci(), ben); BENID = ben.id; yeniden = true; }
    if (yeniden) await V.yukle();
    return V.d;
  }
  var subeListesi = function (g, b) { return ((V.d.subeler[g] || {})[b]) || []; };
  var uniteler = function (g) { return V.d.uniteler[g] || []; };

  /* ---------- giriş noktası ---------- */
  async function render(el, c, args) {
    app = el; ctx = c;
    if (!c.BEN) { app.innerHTML = '<h1>Öğretmen Paneli</h1><div class="note">Bu bölüm portal hesabıyla çalışır (öğrenciler, notlar ve içerikler sunucuda saklanır). Çıkış yapıp öğretmen hesabınla giriş yap.</div>'; return; }
    if (!V || BENID !== c.BEN.id) app.innerHTML = '<p class="mut">Yükleniyor...</p>'; // FAZ 17: veri bellekteyse ekran beklemeden değişir
    try { await veri(!V); } catch (e) { app.innerHTML = '<h1>Öğretmen Paneli</h1><p class="bad">Veriler alınamadı: ' + esc(e.message) + '</p>'; return; }
    if (args[0] === 'sube' && args[1] && args[2]) return sube(args[1], decodeURIComponent(args[2]), args[3] || '');
    if (args[0] === 'icerik' && args[1]) return icerik(args[1]);
    if (args[0] === 'sinif' && SINIFLAR.indexOf(args[1]) >= 0 && args[2] === 'kazanim') { location.replace('#/panel/kazanim/' + args[1] + (args[3] ? '/' + args[3] : '')); return; }
    if (args[0] === 'kazanim') return kazanimCalisma(SINIFLAR.indexOf(args[1]) >= 0 ? args[1] : '', args[2]);
    // FAZ 7: yıllık plan Evrak > Yıllık Plan'da; sınıfsız #/panel (eski "Öğretmen Paneli" yığını) yok → Ana Sayfa
    if (args[0] === 'sinif' && SINIFLAR.indexOf(args[1]) >= 0 && args[2] === 'yillik') { location.replace('#/evrak/yillik'); return; }
    if (args[0] === 'sinif' && SINIFLAR.indexOf(args[1]) >= 0) return ana(args[1]);
    location.replace('#/ana');
  }
  function subeAdres(g, b, t) { return '#/panel/sube/' + g + '/' + encodeURIComponent(b) + (t ? '/' + t : ''); } // FAZ 17: sekmesiz = şube kartları

  /* ---------- sınıflar ---------- */
  // tek: ana sayfadaki sınıf kartından gelince yalnız o sınıf (#/panel/sinif/<g>)
  function ana(tek) {
    var d = V.d;
    app.innerHTML = (tek ? '<div class="btns no-print"><a class="btn x" href="#/ana">← Ana Sayfa</a></div><h1>' + tek + '. Sınıf</h1>' : '<h1>Öğretmen Paneli</h1>') + SINIFLAR.filter(function (g) { return !tek || g === tek; }).map(function (g) {
      var subeler = Object.keys(d.subeler[g] || {}).sort(function (a, b) { return a.localeCompare(b, 'tr', { numeric: true }); });
      var ic = (d.icerikler[g] || []).length;
      return '<div class="panel">' + (tek ? '' : '<h2 style="margin-top:0">' + g + '. Sınıflar</h2>') + '<div class="tiles">' +
        '<a class="tile ic" href="#/panel/icerik/' + g + '">Ders içerikleri</a>' +
        (simVar(g) ? '<a class="tile sim" href="sim/index.html#' + (simDers(g) ? 'd-' + simDers(g) + '-' : 's') + g + '">' + (simDers(g) ? 'Canlandırmalar' : 'Deney simülasyonları') + '</a>' : '') +
        subeler.map(function (b) {
          return '<div class="tile sb"><a href="' + subeAdres(g, b) + '">' + esc(O.subeKisa(b)) + ' şubesi</a>' +
            '<button class="sil" data-sil="' + esc(b) + '" data-g="' + g + '" title="Şubeyi sil">Sil</button></div>';
        }).join('') +
        '<form class="tile ekle" data-g="' + g + '"><input placeholder="Şube (A, B...)" maxlength="6" required><button class="btn g">+ Şube ekle</button></form>' +
        '</div></div>';
    }).join('');
    app.querySelectorAll('form.ekle').forEach(function (f) {
      f.onsubmit = async function (e) {
        e.preventDefault(); var g = f.getAttribute('data-g'), tam = O.subeTam(g, f.querySelector('input').value); if (!tam) return;
        var bitti = mesgul(f.querySelector('button'), 'Ekleniyor...');
        try { await V.subeEkle(g, tam); await veri(true); subeSenk(); ana(tek); } catch (x) { bitti(); alert(x.message); }
      };
    });
    app.querySelectorAll('[data-sil]').forEach(function (b) {
      b.onclick = async function () {
        var g = b.getAttribute('data-g'), ad = b.getAttribute('data-sil'), n = subeListesi(g, ad).length;
        if (!confirm(ad + ' şubesi' + (n ? ' ve içindeki ' + n + ' öğrenci (notlarıyla birlikte)' : '') + ' kalıcı olarak silinsin mi? Geri alınamaz.')) return;
        try { await V.subeSil(g, ad); await veri(true); subeSenk(); ana(tek); } catch (x) { alert(x.message); }
      };
    });
  }
  // FAZ 7: şube ekleyip silince girişteki şube listesi (Ders İçi Katılım, evrak şube seçimleri) de güncellenir
  function subeSenk() {
    if (!ctx.BEN || !V) return; var l = [];
    SINIFLAR.forEach(function (g) { Object.keys(V.d.subeler[g] || {}).forEach(function (b) { b = String(b).trim(); if (b && l.indexOf(b) < 0) l.push(b); }); });
    ctx.BEN.subeler = l.sort(function (a, b) { return a.localeCompare(b, 'tr', { numeric: true }); });
  }

  /* ---------- FAZ 6: sınıf sayfası kartları (çerçeveden) ---------- */
  // öğretmenin branşının çerçeve kimliği (Sosyal 8. sınıfta İnkılap çerçevesi)
  function cerceveId(g) { if (F.programTur) return F.programTur.cerceveId(ctx.BEN.ders, g); var d = F.dersBul(ctx.BEN.ders) || ''; if (d === 'sosyal' && g === '8') return 'inkilap'; if (d === 'inkilap' && g !== '8') return 'sosyal'; return d; }
  async function cerceveHaftalari(g) {
    var id = cerceveId(g); if (!id) throw new Error('Branşın kayıtlı değil; çerçeve seçilemedi.');
    var buf = await F.depo.oku('cerceve/' + id); if (!buf) throw new Error('Branşının çerçevesi henüz yüklenmemiş (yönetici: Branşlar > Çerçeve).');
    var sh = await F.xlsx.oku(buf), ad = F.gunlukUret.sayfaBul(sh, g); if (!ad) throw new Error('Çerçevede ' + g + '. sınıf sayfası yok.');
    return { id: id, buf: buf, haftalar: F.cerceve.oku(sh[ad]) };
  }
  function egitimYili() { var m = /(20\d\d)/.exec(ctx.BEN.yil || ''); if (m) return +m[1]; var n = new Date(); return n.getMonth() >= 7 ? n.getFullYear() : n.getFullYear() - 1; }
  // Kazanım Çalışması (eski office.js openWeekGains): bu haftanın ünite / konu / kazanımları; önceki-sonraki hafta
  async function kazanimCalisma(g, no) {
    var yer = location.hash, geri = '<div class="btns no-print"><a class="btn x" href="#/ana">← Ana Sayfa</a></div><h1>Kazanım</h1><div class="alt-sekme kz-sinif no-print">' + SINIFLAR.map(function (s) { return '<a href="#/panel/kazanim/' + s + '"' + (s === g ? ' class="on"' : '') + '>' + s + '. Sınıf</a>'; }).join('') + '</div>';
    if (!g) { app.innerHTML = geri; return; }
    app.innerHTML = geri + '<p class="mut">Okunuyor...</p>';
    var C; try { C = await cerceveHaftalari(g); } catch (e) { if (location.hash === yer) app.innerHTML = geri + '<div class="note">' + esc(e.message) + '</div>'; return; }
    if (location.hash !== yer) return; /* bu arada başka sınıf / sayfa açıldı */
    var H = C.haftalar.filter(function (w) { return !w.tatil && w.hafta; }), nos = H.map(function (w) { return w.hafta; });
    if (!H.length) { app.innerHTML = geri + '<div class="note">Çerçevede hafta okunamadı.</div>'; return; }
    var su = F.cerceve.suAnkiHafta(C.haftalar, egitimYili()), goster = +no || su || nos[0], i = nos.indexOf(goster); if (i < 0) { i = 0; goster = nos[0]; }
    // FAZ 13: yalnız kodlu ana kazanımlar; a) b) c) alt maddeleri gösterilmez (çerçevedeki veri değişmez)
    var w = H[i], kz = F.cerceve.kazanimAna(w.kazanimHam || ''), CS = F.cerceve.anaSatirlar || function (x) { return x || ''; };
    // ünite, konu ve süreç bileşenlerinde de yalnız ana satırlar (a) b) c) alt maddeleri yok)
    var unite = CS(w.unite), konu = CS(w.konu), surec = CS(w.surecHam);
    if (!surec.replace(/[A-ZÇĞİÖŞÜ]{1,4}(?:\.[A-ZÇĞİÖŞÜ]{1,4})*\.\d+(?:\.\d+){1,3}\.?/g, '').trim()) surec = '';
    var adr = function (n) { return '#/panel/kazanim/' + g + '/' + n; };
    function blok(bas, ic, cls) { return ic ? '<section class="kz-blok ' + (cls || '') + '"><h3>' + bas + '</h3>' + ic + '</section>' : ''; }
    var satir = function (x) { return esc(x).replace(/\n/g, '<br>'); };
    var kazHtml = kz.length ? '<ul class="kz-liste">' + kz.map(function (k) { return '<li>' + (k.kod ? '<span class="kz-kod">' + esc(k.kod) + '</span>' : '') + '<span>' + esc(k.metin || '') + '</span></li>'; }).join('') + '</ul>' : '';
    app.innerHTML = geri +
      '<nav class="kz-nav no-print">' +
        (i > 0 ? '<a class="btn x" href="' + adr(nos[i - 1]) + '" aria-label="Önceki hafta">‹<span class="uzun"> Önceki</span></a>' : '<span class="btn x bos" aria-hidden="true">‹</span>') +
        '<div class="kz-hafta"><b>' + goster + '. Hafta</b><small>' + esc(w.tarih || '') + '</small>' + (w.hafta === su ? '<em>Bu hafta</em>' : su ? '<a href="' + adr(su) + '">Bu haftaya dön</a>' : '') + '</div>' +
        (i < nos.length - 1 ? '<a class="btn x" href="' + adr(nos[i + 1]) + '" aria-label="Sonraki hafta"><span class="uzun">Sonraki </span>›</a>' : '<span class="btn x bos" aria-hidden="true">›</span>') +
      '</nav>' +
      '<div class="panel kz-kart">' +
        (unite ? '<div class="kz-unite">' + satir(unite) + '</div>' : '') +
        blok('Konu', konu ? '<p>' + satir(konu) + '</p>' : '') +
        blok('Kazanımlar', kazHtml, 'kz-ana') +
        blok('Süreç bileşenleri', surec ? '<p>' + satir(surec) + '</p>' : '') +
        (w.saat ? '<div class="kz-saat">' + esc(String(w.saat)) + ' ders saati</div>' : '') +
      '</div>';
  }
  /* ---------- şube ---------- */
  // FAZ 17: şube ana ekranı = 5 büyük kart (sekme çubuğu yok); kart ekranında sol üstte "← 5. Sınıf · A şubesi" geri düğmesi
  function sube(g, b, sekme) {
    var ad = g + '. Sınıf · ' + esc(O.subeKisa(b)) + ' şubesi';
    if (!SEKME[sekme]) {
      app.innerHTML = '<div class="no-print btns"><a class="btn x" href="#/panel/sinif/' + g + '">← ' + g + '. Sınıf</a></div><h1 class="no-print">' + ad + '</h1>' +
        '<div class="tiles ana-kart">' + Object.keys(SEKME).map(function (k, i) { return '<a class="tile buyuk k' + (i + 1) + '" href="' + subeAdres(g, b, k) + '">' + sekmeAd(k, g) + '</a>'; }).join('') + '</div>';
      return;
    }
    app.innerHTML = '<div class="no-print btns"><a class="btn x" href="' + subeAdres(g, b) + '">← ' + ad + '</a></div>' +
      '<h1 class="no-print">' + sekmeAd(sekme, g) + '</h1>' +
      '<div id="sk"></div>';
    var el = document.getElementById('sk');
    ({ liste: liste, quiz: quiz, olcek: olcek, rapor: raporEkrani, ilerleme: ilerleme, deney: deneyTakibi })[sekme](el, g, b);
  }
  // ünite/bölüm seçicileri (seçim sekmeler arasında korunur)
  function seciciler(g, ekstra) {
    var U = uniteler(g); if (!U.some(function (u) { return u.ad === sec.u; })) sec.u = '';
    var u = U.filter(function (x) { return x.ad === sec.u; })[0]; if (!u || u.bolumler.indexOf(sec.b) < 0) sec.b = '';
    return '<div class="grid2 no-print"><label>Ünite<select id="su"><option value="">Seç</option>' + U.map(function (x, xi) { return '<option value="' + esc(x.ad) + '"' + (x.ad === sec.u ? ' selected' : '') + '>' + esc(F.ogrenci.uniteAdi(x.ad, xi)) + '</option>'; }).join('') + '</select></label>' +
      '<label>Bölüm<select id="sb"><option value="">Seç</option>' + (u ? u.bolumler.map(function (x, xi) { return '<option value="' + esc(x) + '"' + (x === sec.b ? ' selected' : '') + '>' + esc(F.ogrenci.bolumAdi(x, xi)) + '</option>'; }).join('') : '') + '</select></label>' + (ekstra || '') + '</div>' +
      (U.length ? '' : '<div class="note">Bu sınıf için ünite/bölüm tanımlı değil. <a href="#/panel/icerik/' + g + '">Ders içerikleri</a> sayfasından ekleyebilirsin.</div>');
  }
  function seciciBagla(yenile) {
    var su = document.getElementById('su'), sb = document.getElementById('sb');
    if (su) su.onchange = function () { sec.u = su.value; sec.b = ''; sec.e = ''; sec.o = ''; yenile(); };
    if (sb) sb.onchange = function () { sec.b = sb.value; sec.e = ''; sec.o = ''; yenile(); };
  }
  // dosya: verilirse PDF adı (FAZ 11: etkinlik ölçeklerinde okunur ad "5-A - Etkinlik - Ölçek")
  // FAZ 16: sınıfa göre ders adı (Sosyal Bilgiler 8. sınıfta T.C. İnkılap Tarihi ve Atatürkçülük)
  function dersYaz(g) { var d = ctx.S.bilgi.ders || ctx.BEN.ders || ''; return F.programTur ? F.programTur.dersAdi(d, g) : d; }
  // FAZ 17: quiz, etkinlik ölçeği ve raporun altında öğretmen / müdür imzası (PDF ve Word'de tek sayfada)
  function imza() { return '<div class="imza"><div>' + esc(ctx.S.bilgi.ogretmen || ctx.BEN.ogretmen || '') + '<br>Ders Öğretmeni</div><div>' + esc(ctx.S.bilgi.mudur || ctx.BEN.mudur || '') + '<br>Okul Müdürü</div></div>'; }
  /* quiz ve etkinlik sonuçları: yalnız ders öğretmeni (müdür imzası yok) */
  function imzaOgr() { return '<div class="imza"><div></div><div>' + esc(ctx.S.bilgi.ogretmen || ctx.BEN.ogretmen || '') + '<br>Ders Öğretmeni</div></div>'; }
  /* not kutusu: telefonda yalnız rakam klavyesi; "girmedi" için yanında G düğmesi (basınca G, yeniden basınca boş) */
  function notKutu(id, v, ilk) { return '<span class="not-kutu"><input class="not" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-id="' + id + '"' + (ilk != null ? ' data-ilk="' + esc(ilk) + '"' : '') + ' value="' + esc(v == null ? '' : v) + '" placeholder="-"><button type="button" class="g-btn no-print" data-g tabindex="-1" aria-label="Girmedi (G)">G</button></span>'; }
  function gBagla(el) { el.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { var i = b.parentNode.querySelector('input.not'); if (!i) return; i.value = String(i.value).trim().toUpperCase() === 'G' ? '' : 'G'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }; }); }
  function baslik(g, b, alt, dosya) {
    var B = ctx.S.bilgi, dY = dersYaz(g), ad = dosya ? dosya : F.okunurAd ? F.okunurAd(g + '-' + O.subeKisa(b), String(dY).toLocaleLowerCase('tr-TR').replace(/(^|\s)(\S)/g, function (m, a, c) { return a + c.toLocaleUpperCase('tr-TR'); }).replace(/\bVe\b/g, 've').replace(/^T\.c\./, 'T.C.'), alt) : F.dosyaAdi ? F.dosyaAdi(g + O.subeKisa(b), String(dY), alt) : '';
    return '<div class="bas" data-dosya="' + esc(ad) + '"><b>' + esc(((B.okul || '') + ' ' + (B.yil ? B.yil + ' EĞİTİM ÖĞRETİM YILI' : '')).trim()) + '</b><br>' + esc(String(dY).toLocaleUpperCase('tr-TR') + ' DERSİ') +
      '<br>' + g + '. Sınıf ' + esc(O.subeKisa(b)) + ' şubesi' + (alt ? ' · ' + alt : '') + '</div>';
  }

  /* 2026-12-26: not girilen ekranlarda (quiz, etkinlik ölçeği) okul/ders başlığı ekranda yer kaplamasın; PDF/Word/yazdırmada görünür */
  function basGizli() { return baslik.apply(null, arguments).replace('<div class="bas"', '<div class="bas ekranda-gizli"'); }

  /* --- liste: öğrenciler, artı/eksi --- */
  function liste(el, g, b) {
    var L = subeListesi(g, b);
    el.innerHTML = '<div class="panel"><h2 style="margin-top:0">Öğrenciler <span class="mut">(' + L.length + ')</span></h2>' +
      '<div class="scroll"><table class="t2"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th><th>Artı</th><th>Eksi</th><th></th></tr></thead><tbody>' +
      (L.map(function (s) {
        return '<tr data-id="' + s.id + '"><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td>' +
          '<td class="pm"><button class="k" data-pm="plus" data-d="-1" title="Bir azalt">−</button><b class="ok">' + s.plus + '</b><button class="k a" data-pm="plus" data-d="1">+</button></td>' +
          '<td class="pm"><button class="k" data-pm="minus" data-d="-1" title="Bir azalt">−</button><b class="bad">' + s.minus + '</b><button class="k e" data-pm="minus" data-d="1">+</button></td>' +
          '<td><button class="btn x" data-sil>Sil</button></td></tr>';
      }).join('') || '<tr><td colspan="5" class="mut">Henüz öğrenci yok. Aşağıdan e-Okul listesini yapıştır.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="panel"><h2 style="margin-top:0">Öğrenci ekle</h2>' +
      '<p class="mut">E-Okul\'daki sınıf listesini (okul no ve ad soyad sütunlarıyla) seçip kopyala, turuncu kutuya yapıştır. Not sütunları ve "Not Bilgisi" satırları alınmaz; listede olan numaralar atlanır.</p>' +
      '<div class="paste" id="yap" contenteditable="true" spellcheck="false">Buraya yapıştır…</div><div id="yapD" class="mut"></div>' +
      '<form id="tek" class="grid2" style="margin-top:12px"><label>Okul no<input id="tNo" inputmode="numeric" required></label><label>Ad soyad<input id="tAd" required></label><div style="align-self:end"><button class="btn o">+ Ekle</button></div></form></div>';
    var tb = el.querySelector('tbody');
    tb.onclick = async function (e) {
      var tr = e.target.closest('tr[data-id]'); if (!tr) return; var s = L.filter(function (x) { return x.id === tr.getAttribute('data-id'); })[0]; if (!s) return;
      var pm = e.target.closest('[data-pm]');
      if (pm) {
        var k = pm.getAttribute('data-pm'), yeni = Math.max(0, (s[k] || 0) + +pm.getAttribute('data-d')); if (yeni === s[k]) return;
        var once = s[k]; s[k] = yeni; pm.parentNode.querySelector('b').textContent = yeni;
        var p = {}; p[k] = yeni;
        try { await V.ogrenciGuncelle(s.id, p); } catch (x) { s[k] = once; pm.parentNode.querySelector('b').textContent = once; alert('Kaydedilemedi: ' + x.message); }
        return;
      }
      if (e.target.closest && e.target.closest('[data-sil]')) {
        if (!confirm(s.ad + ' (' + s.no + ') ve tüm notları kalıcı olarak silinsin mi?')) return;
        try { await V.ogrenciSil(s.id); await veri(true); sube(g, b, 'liste'); } catch (x) { alert(x.message); }
      }
    };
    var kutu = document.getElementById('yap');
    kutu.onfocus = function () { if (kutu.textContent === 'Buraya yapıştır…') kutu.textContent = ''; };
    kutu.onpaste = async function (e) {
      e.preventDefault(); var cd = e.clipboardData || window.clipboardData, html = cd.getData('text/html'), grid = null;
      if (html && /<tr/i.test(html)) grid = F.paste.htmlGrid(new DOMParser().parseFromString(html, 'text/html'));
      if (!grid || !grid.length) grid = F.paste.textGrid(cd.getData('text/plain'));
      if (grid.every(function (r) { return r.length === 1; })) grid = cd.getData('text/plain'); // tek sütunlu düz metin
      await topluEkle(O.topluOgrenci(grid));
    };
    async function topluEkle(liste_) {
      if (!liste_.length) { durum('yapD', 'bad', 'Öğrenci bulunamadı. Okul no ve ad soyad sütunlarını da seçtiğinden emin ol.'); return; }
      durum('yapD', 'mut', liste_.length + ' öğrenci okundu, kaydediliyor...');
      try { var r = await V.ogrenciEkle(g, b, liste_); await veri(true); sube(g, b, 'liste'); durum('yapD', 'ok', r.eklenen + ' öğrenci eklendi' + (r.atlanan ? ', ' + r.atlanan + ' tanesi zaten listede olduğu için atlandı' : '') + '.'); }
      catch (x) { durum('yapD', 'bad', 'Kaydedilemedi: ' + x.message); }
    }
    document.getElementById('tek').onsubmit = function (e) {
      e.preventDefault(); var no = parseInt(document.getElementById('tNo').value, 10), ad = document.getElementById('tAd').value.trim();
      if (!(no > 0) || !ad) return alert('Okul no ve ad soyad gerekli.');
      if (L.some(function (s) { return +s.no === no; })) return alert(no + ' numaralı öğrenci zaten listede.');
      topluEkle([{ no: no, ad: ad.toLocaleUpperCase('tr-TR') }]);
    };
  }

  /* --- quiz notları --- */
  function quiz(el, g, b) {
    var L = subeListesi(g, b), key = sec.u + '_' + sec.b, tamam = sec.u && sec.b;
    var quizIcerik = tamam ? (V.d.icerikler[g] || []).filter(function (l) { return l.type === 'quiz' && l.unit === sec.u && l.section === sec.b; }) : [];
    el.innerHTML = '<div class="panel">' + seciciler(g) + (tamam ? '<div class="yazdir tek">' + basGizli(g, b, 'Quiz · ' + esc(sec.u) + ' / ' + esc(sec.b)) +
      '<div class="scroll"><table class="t2"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th><th>Quiz notu</th></tr></thead><tbody>' +
      L.map(function (s) { var v = (s.quiz || {})[key]; return '<tr><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td><td>' + notKutu(s.id, v) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + imzaOgr() + '</div><p class="mut no-print">0-100 arası not; girmeyen için <b>G</b> düğmesi.</p>' +
      '<div class="btns no-print"><button class="btn o" id="kaydet">Kaydet</button>' +
      (quizIcerik.length ? '<button class="btn x" id="cevrim">Çevrim içi quiz sonuçlarını doldur</button>' : '') +
      '<button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div><div id="qd"></div>' : '<p class="mut">Ünite ve bölüm seç.</p>') + '</div>';
    seciciBagla(function () { quiz(el, g, b); });
    if (!tamam) return;
    el.querySelectorAll('input.not').forEach(function (i) { i.onchange = function () { i.value = O.notDuzelt(i.value); }; }); gBagla(el);
    var cv = document.getElementById('cevrim');
    if (cv) cv.onclick = async function () {
      var bitti = mesgul(cv, 'Getiriliyor...');
      try {
        var r = await V.ilerleme(L.map(function (s) { return s.id; }), quizIcerik.map(function (l) { return l.id; }));
        var notlar = O.quizNotlari(L, quizIcerik, r.quizler), n = 0;
        el.querySelectorAll('input.not').forEach(function (i) { var v = notlar[i.getAttribute('data-id')]; if (v != null && i.value.trim() === '') { i.value = v; i.classList.add('yeni'); n++; } });
        durum('qd', n ? 'ok' : 'mut', n ? n + ' öğrencinin boş notu çevrim içi sonuçla dolduruldu (son denemelerin ortalaması). Kontrol edip Kaydet\'e bas.' : 'Boş not alanına doldurulacak çevrim içi sonuç bulunamadı.');
      } catch (x) { durum('qd', 'bad', x.message); }
      bitti();
    };
    document.getElementById('kaydet').onclick = async function () {
      var btn = this, bitti = mesgul(btn), onceVar = L.some(function (s) { var v = (s.quiz || {})[key]; return v != null && String(v).trim() !== ''; }), girildi = false, hatalar = [];
      var inputs = el.querySelectorAll('input.not');
      for (var k = 0; k < inputs.length; k++) {
        var i = inputs[k], s = L.filter(function (x) { return x.id === i.getAttribute('data-id'); })[0], v = O.notDuzelt(i.value), eski = (s.quiz || {})[key];
        if (v !== '') girildi = true;
        if (String(eski == null ? '' : eski) === v) continue;
        var q = Object.assign({}, s.quiz || {}); q[key] = v;
        try { await V.ogrenciGuncelle(s.id, { quiz: q }); s.quiz = q; } catch (x) { hatalar.push(s.no + ': ' + x.message); }
      }
      bitti();
      if (hatalar.length) return durum('qd', 'bad', 'Bazı notlar kaydedilemedi: ' + hatalar.join('; '));
      durum('qd', 'ok', 'Quiz notları kaydedildi.');
      if (!onceVar && girildi) {
        var dersAd = String(dersYaz(g)).toLocaleUpperCase('tr-TR') + ' DERSİ';
        var m = modal('Veli mesajı', '<p class="mut">Notlar kaydedildi. Mesajı kopyalayıp veli grubuna gönderebilirsin.</p><textarea id="vm" rows="10" readonly>' + esc(O.veliMesaji(dersAd, sec.u, sec.b)) + '</textarea><div class="btns"><button class="btn o" id="vmk">Kopyala</button></div>');
        m.querySelector('#vmk').onclick = function () { var t = m.querySelector('#vm'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).catch(function () { document.execCommand('copy'); }); this.textContent = 'Kopyalandı'; };
      }
    };
  }

  /* --- etkinlik ölçekleri --- */
  // "5-A - Etkinlik 1 - Güneş Modeli - Analitik Rubrik" (ölçek adı etkinlik adıyla başlıyorsa etkinlik tekrar yazılmaz)
  function pdfAd(g, b, etk, olc) {
    if (!F.okunurAd) return '';
    return F.okunurAd(g + '-' + String(O.subeKisa(b) || '').replace(/^\d+\s*[\/\-]?\s*/, ''), etk, olc) || F.okunurAd(g + '. sınıf', 'Etkinlik ölçeği');
  }
  function olcek(el, g, b) {
    var L = subeListesi(g, b), acts = V.d.etkinlikler[g] || [], tamam = sec.u && sec.b;
    var tabanlar = tamam ? O.etkinlikler(acts, sec.u, sec.b) : []; if (tabanlar.indexOf(sec.e) < 0) sec.e = '';
    var alt = sec.e ? O.altOlcekler(acts, sec.u, sec.b, sec.e) : []; if (sec.o && !alt.some(function (a) { return a.name === sec.o; })) sec.o = '';
    var ekstra = tamam ? '<label>Etkinlik<select id="se"><option value="">Seç</option>' + tabanlar.map(function (x) { return '<option' + (x === sec.e ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>' +
      (sec.e ? '<label>Ölçek<select id="so"><option value="">Tüm ölçekler (hızlı not)</option>' + alt.map(function (a) { return '<option value="' + esc(a.name) + '"' + (a.name === sec.o ? ' selected' : '') + '>' + esc(a.kisa) + '</option>'; }).join('') + '</select></label>' : '') : '';
    var govde = '';
    if (!tamam) govde = '<p class="mut">Ünite ve bölüm seç.</p>';
    else if (!tabanlar.length) govde = '<p class="mut">Bu bölümde tanımlı etkinlik ölçeği yok.</p>';
    else if (!sec.e) govde = '<p class="mut">Etkinlik seç.</p>';
    else if (!sec.o) govde = '<div class="yazdir tek">' + basGizli(g, b, esc(sec.e), pdfAd(g, b, sec.e)) + '<div class="scroll"><table class="t2"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th><th>Hızlı not</th>' +
      alt.map(function (a) { return '<th title="' + esc(a.name) + '">' + esc(a.kisa) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      L.map(function (s) {
        var ilk = alt[0] && s.scale[alt[0].name], hz = ilk && ilk.totalScore != null ? ilk.totalScore : '';
        return '<tr><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td><td>' + notKutu(s.id, hz, hz) + '</td>' +
          alt.map(function (a, k) { var x = s.scale[a.name]; return '<td data-r="' + k + '">' + rozet(x ? x.totalScore : '', true) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' + imzaOgr() + '</div><p class="mut no-print">Hızlı not (0-100 ya da G) bu etkinliğin <b>tüm</b> ölçeklerine ölçüt ölçüt dağıtılır. Yalnızca notunu değiştirdiğin öğrenciler kaydedilir; diğerlerinin puanı değişmez.</p>';
    else {
      var o = alt.filter(function (a) { return a.name === sec.o; })[0], K = O.kriterler(o), akr = /akran/i.test(o.name), ar = O.aralik(o.scale_type, o.name);
      govde = '<div class="yazdir tek">' + basGizli(g, b, esc(o.name), pdfAd(g, b, sec.e, o.name)) + '<p class="kod">Kodlama: ' + esc(O.KODLAMA[o.scale_type] || (ar.min + '-' + ar.max)) + '</p><div class="scroll"><table class="t2"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th>' + (akr ? '<th>Değerlendiren</th>' : '') +
        K.map(function (c) { return '<th class="kr">' + esc(c) + '</th>'; }).join('') + '<th>Toplam</th></tr></thead><tbody>' +
        L.map(function (s, si) {
          var x = s.scale[o.name] || {}, gir = x.totalScore === 'G'; // G: girmedi, ölçüt kutuları boş
          return '<tr data-id="' + s.id + '"><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td>' + (akr ? '<td class="mut">' + esc(O.akran(L, s, si)) + '</td>' : '') +
            K.map(function (c, k) { var v = !gir && x[k] != null ? x[k] : ''; return '<td><input class="kr" data-k="' + k + '" inputmode="numeric" data-ilk="' + esc(v) + '" value="' + esc(v) + '"></td>'; }).join('') + '<td>' + rozet(x.totalScore, true) + '</td></tr>';
        }).join('') + '</tbody></table></div>' + imzaOgr() + '</div><p class="mut no-print">Her ölçüte ' + ar.min + '-' + ar.max + ' arası puan yaz. Toplam yüzdeye çevrilir.</p>';
    }
    el.innerHTML = '<div class="panel">' + seciciler(g, ekstra) + govde + (sec.e ? '<div class="btns no-print"><button class="btn o" id="kaydet">Kaydet</button><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div><div id="od"></div>' : '') + '</div>';
    seciciBagla(function () { olcek(el, g, b); });
    var se = document.getElementById('se'), so = document.getElementById('so');
    if (se) se.onchange = function () { sec.e = se.value; sec.o = ''; olcek(el, g, b); };
    if (so) so.onchange = function () { sec.o = so.value; olcek(el, g, b); };
    el.querySelectorAll('input.not').forEach(function (i) {
      i.oninput = function () { var tr = i.closest('tr'); alt.forEach(function (a, k) { var r = O.olcekDagit(i.value, a); tr.querySelector('[data-r="' + k + '"]').innerHTML = rozet(r ? r.totalScore : '', true); }); };
      i.onchange = function () { i.value = O.notDuzelt(i.value); };
    }); gBagla(el);
    var kb = document.getElementById('kaydet'); if (!kb) return;
    kb.onclick = async function () {
      var bitti = mesgul(kb), hatalar = [], n = 0;
      for (var k = 0; k < L.length; k++) {
        var s = L[k], yeni = Object.assign({}, s.scale), degisti = false;
        if (!sec.o) {
          var inp = el.querySelector('input.not[data-id="' + s.id + '"]'), v = inp ? O.notDuzelt(inp.value) : '';
          if (v === '' || v === O.notDuzelt(inp.getAttribute('data-ilk'))) continue; // dokunulmayan satır: elle girilmiş ölçüt puanları korunur
          alt.forEach(function (a) { var r = O.olcekDagit(v, a); if (r && JSON.stringify(r) !== JSON.stringify(s.scale[a.name])) { yeni[a.name] = r; degisti = true; } });
        } else {
          var o = alt.filter(function (a) { return a.name === sec.o; })[0], tr = el.querySelector('tr[data-id="' + s.id + '"]'), d = {}, elle = false;
          tr.querySelectorAll('input.kr').forEach(function (x) { d[+x.getAttribute('data-k')] = x.value.trim(); if (x.value.trim() !== x.getAttribute('data-ilk')) elle = true; });
          if (!elle) continue; // dokunulmayan satır olduğu gibi kalır
          var r = O.olcekTopla(d, o); if (!r) continue;
          if (JSON.stringify(r) !== JSON.stringify(s.scale[o.name])) { yeni[o.name] = r; degisti = true; }
        }
        if (!degisti) continue;
        try { await V.ogrenciGuncelle(s.id, { scale: yeni }); s.scale = yeni; n++; } catch (x) { hatalar.push(s.no + ': ' + x.message); }
      }
      bitti(); olcek(el, g, b);
      durum('od', hatalar.length ? 'bad' : 'ok', hatalar.length ? 'Kaydedilemeyenler: ' + hatalar.join('; ') : n + ' öğrencinin ölçek puanı kaydedildi.');
    };
  }

  /* --- rapor --- */
  async function raporEkrani(el, g, b) {
    var L = subeListesi(g, b), tamam = sec.u && sec.b;
    el.innerHTML = '<div class="panel">' + seciciler(g) + '<div id="rp">' + (tamam ? '<p class="mut">Hazırlanıyor...</p>' : '<p class="mut">Ünite ve bölüm seç.</p>') + '</div></div>';
    seciciBagla(function () { raporEkrani(el, g, b); });
    if (!tamam) return;
    var r = O.rapor(L, V.d.etkinlikler[g] || [], sec.u, sec.b), metin = '';
    try { metin = await V.raporMetni(g, sec.u, sec.b); } catch (e) {}
    /* 2026-12-18: SONUÇLAR quiz ve etkinlik ölçeği sonuçlarından (ogretmen.sonucDoldur) */
    if (metin && O.sonucDoldur) metin = O.sonucDoldur(metin, L, V.d.etkinlikler[g] || [], sec.u, sec.b).metin;
    var rp = document.getElementById('rp'); if (!rp) return;
    rp.innerHTML = '<div class="yazdir tek">' + basGizli(g, b, 'Analiz raporu') + '<p><span class="ekranda-gizli">Ünite: <b>' + esc(sec.u) + '</b> · Bölüm: <b>' + esc(sec.b) + '</b><br></span>Mevcut: ' + L.length + ' · Quiz ort.: ' + (r.quizOrt == null ? '-' : r.quizOrt) + ' · Ölçek ort.: ' + (r.olcekOrt == null ? '-' : '%' + r.olcekOrt) + '</p>' +
      '<table class="t2"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th><th>Quiz</th><th>Ölçek</th><th>Genel</th></tr></thead><tbody>' +
      r.satirlar.map(function (s) { return '<tr><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td><td>' + rozet(s.quiz) + '</td><td>' + rozet(s.olcek, true) + '</td><td>' + rozet(s.genel) + '</td></tr>'; }).join('') +
      '</tbody></table><p class="mut" style="font-size:12px">Genel = quiz ve ölçek ortalamasının yarı yarıya toplamı (biri yoksa diğeri).</p>' +
      '<div class="dagilim"><span class="rz d">0-45: ' + r.dusuk + '</span><span class="rz o">45-70: ' + r.orta + '</span><span class="rz y">70-100: ' + r.yuksek + '</span></div>' +
      imzaOgr() + /* 2026-12-18: müdür adı yok, yalnız ders öğretmeni */
      /* rapor metni ayrı sayfada (PDF/Word/yazdır): ilk sayfa tablo + imza tek sayfaya sığar, metin normal boyda akar */
      (metin ? '<div class="sayfa-kes"></div><h3>Bölüm sonu değerlendirme</h3><div class="rapor-metni">' + metin.split(/\r?\n/).map(function (s) { return s.trim() ? '<p>' + esc(s) + '</p>' : ''; }).join('') + '</div>'
        : '<p class="mut no-print">Bu bölüm için rapor metni eklenmemiş.</p>') + '</div>' +
      '<div class="btns no-print"><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div>';
  }

  /* --- öğrenci ilerlemesi --- */
  async function ilerleme(el, g, b) {
    var L = subeListesi(g, b), tamam = sec.u && sec.b;
    el.innerHTML = '<div class="panel">' + seciciler(g) + '<div id="il">' + (tamam ? '<p class="mut">Yükleniyor...</p>' : '<p class="mut">Ünite ve bölüm seç.</p>') + '</div></div>';
    seciciBagla(function () { ilerleme(el, g, b); });
    if (!tamam) return;
    var D = (V.d.icerikler[g] || []).filter(function (l) { return l.unit === sec.u && l.section === sec.b; }), il = document.getElementById('il');
    if (!D.length) { il.innerHTML = '<p class="mut">Bu bölümde içerik yok.</p>'; return; }
    try { var r = await V.ilerleme(L.map(function (s) { return s.id; }), D.map(function (l) { return l.id; })); } catch (x) { il.innerHTML = '<p class="bad">' + esc(x.message) + '</p>'; return; }
    var tab = O.ilerlemeTablosu(L, D, r.progress, r.quizler), eskiVar = false;
    var hucre = function (h) {
      if (h.durum === 'quiz') return rozet(h.puan);
      if (h.durum === 'tamam') return '<span class="ok" title="Tamamlandı">✓</span>';
      if (h.durum === 'eski') { eskiVar = true; return '<span class="mut" title="Doğrulanamadı: eski sitede içerik açılınca tamamlandı yazılıyordu ya da süresi ölçülemeyen bir video bağlantısında öğrenci İzledim dedi.">?</span>'; }
      if (h.durum === 'devam') return '<span class="cubuk" title="%' + h.yuzde + '"><i style="width:' + h.yuzde + '%"></i></span><small>%' + h.yuzde + '</small>';
      return '<span class="bad">✗</span>';
    };
    il.innerHTML = '<div class="yazdir">' + baslik(g, b, 'İlerleme · ' + esc(sec.u) + ' / ' + esc(sec.b)) + '<div class="scroll"><table class="t2"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th>' +
      D.map(function (l) { return '<th>' + esc(l.title) + '<br><small>' + esc(turAd(l)) + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
      tab.map(function (s) { return '<tr><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td>' + s.hucreler.map(function (h) { return '<td>' + hucre(h) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div></div><p class="mut">✓ tamamlandı (video %90 izlendi / slaytların hepsi görüldü) · çubuk: devam ediyor · ✗ açılmadı · quiz sütununda puan.' + (eskiVar ? ' <b>?</b> = doğrulanamayan kayıt (eski site ya da süresi ölçülemeyen bağlantı).' : '') + '</p>' +
      '<div class="btns no-print"><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div>';
  }

  /* --- deney takibi: şubenin bütün deneyleri tek tabloda. Simülasyonlarımız bölüm bölüm kayıt tutar; dış bağlantılarda yalnız açtığı bilinir. --- */
  async function deneyTakibi(el, g, b) {
    var L = subeListesi(g, b), T = (V.d.icerikler[g] || []).filter(function (l) { return l.type === 'experiment'; }), U = []; T.forEach(function (l) { if (U.indexOf(l.unit) < 0) U.push(l.unit); });
    if (!T.length) { el.innerHTML = '<div class="panel"><p>Bu sınıfta henüz ' + (simDers(g) ? 'canlandırma' : 'deney') + ' içeriği yok.</p><a class="btn o" href="#/panel/icerik/' + g + '">' + (simDers(g) ? 'İçerik ekle' : 'Deney ekle') + '</a></div>'; return; }
    var un = U.indexOf(deneyTakibi.u) >= 0 ? deneyTakibi.u : '', D = T.filter(function (l) { return !un || l.unit === un; });
    el.innerHTML = '<div class="panel"><div class="grid2 no-print"><label>Ünite<select id="dtU"><option value="">Bütün üniteler</option>' + U.map(function (u, i) { return '<option value="' + esc(u) + '"' + (u === un ? ' selected' : '') + '>' + esc(F.ogrenci.uniteAdi(u, i)) + '</option>'; }).join('') + '</select></label></div><div id="dt"><p class="mut">Yükleniyor...</p></div></div>';
    document.getElementById('dtU').onchange = function () { deneyTakibi.u = this.value; deneyTakibi(el, g, b); };
    var kutu = document.getElementById('dt'), r; try { r = await V.ilerleme(L.map(function (s) { return s.id; }), D.map(function (l) { return l.id; })); } catch (x) { kutu.innerHTML = '<p class="bad">' + esc(x.message) + '</p>'; return; }
    if (!kutu.isConnected) return; var X = O.deneyTablosu(L, D, r.progress);
    function h(c) {
      if (c.durum === 'yok') return '<span class="mut">–</span>';
      var s = (c.durum === 'tamam' ? '<b class="ok">✓ Bitirdi</b>' : c.durum === 'acti' ? '<b>Açtı</b>' : '<b>' + c.b + ' / ' + c.n + ' bölüm</b>'), ek = []; if (c.q) ek.push('soru ' + c.q[0] + '/' + c.q[1]); if (c.dk) ek.push(c.dk + ' dk');
      return s + (ek.length ? '<br><small>' + ek.join(' · ') + '</small>' : '');
    }
    kutu.innerHTML = '<div class="yazdir">' + baslik(g, b, (simDers(g) ? 'Canlandırma takibi' : 'Deney takibi') + (un ? ' · ' + esc(un) : '')) + '<div class="scroll"><table class="t2 deney-t"><thead><tr><th>No</th><th style="text-align:left">Ad Soyad</th><th>Biten</th><th>Süre</th>' + D.map(function (l) { return '<th>' + esc(l.title) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      X.satirlar.map(function (s) { return '<tr><td>' + esc(s.no) + '</td><td style="text-align:left">' + esc(s.ad) + '</td><td><b>' + s.biten + ' / ' + D.length + '</b></td><td>' + (s.dk ? s.dk + ' dk' : '–') + '</td>' + s.hucreler.map(function (c) { return '<td>' + h(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr><td></td><td style="text-align:left"><b>Bitiren öğrenci</b></td><td></td><td></td>' + X.bitiren.map(function (n) { return '<td><b>' + n + ' / ' + L.length + '</b></td>'; }).join('') + '</tr></tbody></table></div></div>' +
      '<div class="btns no-print"><button type="button" class="btn g" data-indir="pdf">PDF İndir</button><button type="button" class="btn o" data-indir="word">Word İndir</button></div>';
  }

  /* ---------- ders içerikleri ---------- */
  function icerik(g) {
    var U = uniteler(g), I = (V.d.icerikler[g] || []);
    var gruplar = {}; I.forEach(function (l) { var k = l.unit + '\u0000' + l.section; (gruplar[k] = gruplar[k] || []).push(l); });
    var grupAnahtar = Object.keys(gruplar); // düğmelerde sıra no kullanılır (ayırıcı karakter HTML özniteliğinde bozulur)
    app.innerHTML = '<div class="btns"><a class="btn x" href="#/panel/sinif/' + g + '">← ' + g + '. Sınıf</a></div><h1>' + g + '. Sınıf · Ders içerikleri</h1>' +
      '<div class="panel"><h2 style="margin-top:0">İçerik ekle</h2><form id="ef">' +
      '<div class="grid2"><label>Tür<select id="eT">' + Object.keys(TUR).map(function (k) { return '<option value="' + k + '">' + (k === 'experiment' && simDers(g) && simVar(g) ? 'Canlandırma' : TUR[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Ünite<select id="eU" required><option value="">Seç</option>' + U.map(function (u, ui) { return '<option value="' + esc(u.ad) + '">' + esc(F.ogrenci.uniteAdi(u.ad, ui)) + '</option>'; }).join('') + '<option value="__yeni">+ Yeni ünite…</option></select></label>' +
      '<label>Bölüm<select id="eB" required><option value="">Önce ünite seç</option></select></label>' +
      '<label>Başlık<input id="eA" placeholder="Boş bırakılırsa türün adı yazılır"></label></div><div id="eAlan" class="grid2" style="margin-top:12px"></div>' +
      '<div class="btns"><button class="btn o" id="eK">Kaydet</button></div><div id="eD"></div></form></div>' +
      '<div class="panel"><h2 style="margin-top:0">İçeriklerim <span class="mut">(' + I.length + ')</span></h2>' +
      (grupAnahtar.map(function (k, gi) {
        var L = gruplar[k], p = k.split('\u0000'), hepsiKilitli = L.every(function (l) { return l.locked; });
        return '<div class="grup"><div class="gb"><b>' + esc(p[0]) + ' · ' + esc(p[1]) + '</b><button class="btn ' + (hepsiKilitli ? 'g' : 'x') + '" data-kilit="' + gi + '" data-v="' + (hepsiKilitli ? 0 : 1) + '">' + (hepsiKilitli ? '🔓 Öğrencilere aç' : '🔒 Kilitle') + '</button></div>' +
          L.map(function (l) {
            var url = l.type === 'experiment' ? l.experiment_url : l.file_url;
            var ek = l.type === 'quiz' ? ' · ' + (l.quiz_data || []).length + ' soru' : (l.type === 'pptx' || l.type === 'pdf') && O.slaytSayisi(l.description) ? ' · ' + O.slaytSayisi(l.description) + (l.type === 'pdf' ? ' sayfa' : ' slayt') : '';
            return '<div class="ic-s"><span class="tur ' + l.type + '">' + esc(turAd(l)) + '</span> ' + esc(l.title) + '<small class="mut">' + ek + (l.locked ? ' · 🔒 kilitli' : '') + '</small>' +
              '<span style="margin-left:auto;display:flex;gap:6px">' + (url || l.type === 'quiz' ? '<button class="btn x" data-onizle="' + l.id + '">Aç</button>' : '') + '<button class="btn r" data-isil="' + l.id + '">Sil</button></span></div>';
          }).join('') + '</div>';
      }).join('') || '<p class="mut">Henüz içerik yok.</p>') + '</div>';

    var eT = document.getElementById('eT'), eU = document.getElementById('eU'), eB = document.getElementById('eB'), alan = document.getElementById('eAlan');
    function alanlar() {
      var t = eT.value;
      alan.innerHTML = t === 'pptx' ? '<label>PPTX dosyası<input type="file" id="eF" accept=".pptx" required></label>' // FAZ 7: slayt sayısı dosyadan sayılır
        : t === 'pdf' ? '<label>PDF dosyası<input type="file" id="eF" accept=".pdf,application/pdf" required></label>'
        : t === 'video' ? '<label>Video bağlantısı (YouTube vb.)<input type="url" id="eL" placeholder="https://..."></label><label>ya da video dosyası (mp4/webm)<input type="file" id="eF" accept="video/mp4,video/webm"></label>'
        : t === 'experiment' ? (simVar(g) ? '<label>Hazır ' + simTur(g) + '<select id="eSim"></select></label>' : '') + '<label>' + (simDers(g) ? 'Bağlantı' : 'Deney bağlantısı') + '<input type="url" id="eL" placeholder="https://..." required></label>' + (simVar(g) ? '<div class="btns" style="grid-column:1/-1"><button type="button" class="btn x" id="eSimAc" disabled>Dene</button><button type="button" class="btn x" id="eSimT">Hazır ' + simTur(g) + 'ları bölümlere ekle</button></div>' : '')
        : '<label>Quiz dosyası (Word .docx ya da PDF)<input type="file" id="eF" accept=".docx,.pdf,application/pdf" required></label><label>Cevap anahtarı dosyası (Word/TXT, isteğe bağlı)<input type="file" id="eK2" accept=".docx,.txt"></label>' +
          '<label style="grid-column:1/-1">ya da cevap anahtarını yaz<textarea id="eKT" rows="2" placeholder="1-C 2-B 3-A 4-D ..."></textarea></label>' +
          '<div style="grid-column:1/-1" class="btns"><button type="button" class="btn g" id="eKirp">✂ PDF\'ten soruları kırp</button><span id="eKirpD" class="mut">' + (kirpSonuc ? kirpSonuc.length + ' soru kırpıldı.' : 'PDF seçince sorularını tek tek kırpabilirsin: soru metni ve şıklar PDF\'ten okunur, şekil ayrıca alınır.') + '</span></div>' +
          '<p class="mut" style="grid-column:1/-1;margin:0">Word: sorular "1) ..." ve şıklar "A) ..." biçiminde okunur. PDF: kırpılırsa öğrenci her soruyu ayrı görür; kırpılmazsa soru sayısı ve doğru cevaplar cevap anahtarından alınır, öğrenci PDF\'i görüp optik formda işaretler.</p>';
      if (document.getElementById('eSim')) simSecimi();
      var ef = document.getElementById('eF'); if (ef) ef.onchange = function () { kirpSonuc = null; var d = document.getElementById('eKirpD'); if (d) d.textContent = 'PDF seçildi. Soruları kırpmak için düğmeye bas.'; };
      var kb = document.getElementById('eKirp'); if (kb) kb.onclick = async function () {
        var dosya = document.getElementById('eF').files[0], d = document.getElementById('eKirpD');
        if (!dosya || !(/\.pdf$/i.test(dosya.name) || dosya.type === 'application/pdf')) { d.className = 'bad'; d.textContent = 'Önce quiz PDF\'ini seç.'; return; }
        var an = {}; try { an = O.anahtarOku(await anahtarMetni()); } catch (e) {}
        try { var r = await F.soruKirp.ac(dosya, { anahtar: an, onceki: kirpSonuc || [] }); if (r) kirpSonuc = r; } catch (e) { d.className = 'bad'; d.textContent = 'PDF açılamadı: ' + e.message; return; }
        d.className = kirpSonuc ? 'ok' : 'mut'; d.textContent = kirpSonuc ? kirpSonuc.length + ' soru kırpıldı. Kaydet\'e basınca quiz eklenir.' : 'Kırpma iptal edildi.';
      };
    }
    var kirpSonuc = null;
    /* hazır fen simülasyonları (simler.js): seçilen ünitenin grubu üstte; seçince bağlantı ve başlık dolar */
    function simSecimi() {
      var s = document.getElementById('eSim'), L = document.getElementById('eL'), A = document.getElementById('eA'), b = document.getElementById('eSimAc'), E = F.simler.eslestir(g, U, null, simDers(g)), U2 = F.simler.sinif(g, E.prog, simDers(g)), once = s.value;
      function grup(u) { return '<optgroup label="' + esc(u.no + '. Ünite: ' + u.ad) + '">' + u.sim.map(function (x) { return '<option value="' + x.id + '">' + esc(x.ad) + '</option>'; }).join('') + '</optgroup>'; }
      var secili = eU.value ? E.filter(function (x) { return x.unite === eU.value; }).map(function (x) { return x.sim.unite; })[0] : 0;
      s.innerHTML = '<option value="">Kendi bağlantımı yazacağım</option>' + U2.filter(function (u) { return u.no === secili; }).concat(U2.filter(function (u) { return u.no !== secili; })).filter(function (u) { return u.sim.length; }).map(grup).join('');
      s.value = once; b.disabled = !s.value;
      s.onchange = function () {
        var k = F.simler.bul(s.value), eski = F.simler.tanin(L.value); b.disabled = !k;
        if (k) { L.value = F.simler.adres(k.id); if (!A.value.trim() || A.dataset.sim) { A.value = k.ad; A.dataset.sim = '1'; } }
        else if (eski) { L.value = ''; if (A.dataset.sim) A.value = ''; }
      };
      A.oninput = function () { delete A.dataset.sim; };
      b.onclick = function () { var k = F.simler.bul(s.value); if (k) simGor(k.id); };
      document.getElementById('eSimT').onclick = simToplu;
    }
    /* toplu ekleme: her simülasyon müfredattaki ünite ve bölümüyle eşleştirilir, öğretmen düzeltip ekler */
    function simToplu() {
      var E = F.simler.eslestir(g, U, null, simDers(g)), VAR = {}; I.forEach(function (l) { var id = l.type === 'experiment' && F.simler.tanin(l.experiment_url); if (id) VAR[id] = 1; });
      var yerler = U.reduce(function (a, u) { return a.concat(u.bolumler.map(function (b) { return [u.ad, b]; })); }, []);
      function yerNo(u, b) { return yerler.findIndex(function (y) { return y[0] === u && y[1] === b; }); }
      var m = modal(g + '. sınıf hazır ' + simTur(g) + 'lar', yerler.length ? '<div class="sim-top">' + E.map(function (e, i) {
        var v = VAR[e.sim.id], n = yerNo(e.unite, e.bolum), on = n >= 0 ? n : yerler.findIndex(function (y) { return y[0] === e.unite; });
        return '<div><label><input type="checkbox" data-s="' + i + '"' + (v ? ' disabled' : n >= 0 ? ' checked' : '') + '> ' + esc(e.sim.ad) + (v ? ' <small class="ok">eklendi</small>' : '') + '</label>' + (v ? '' : '<select data-y="' + i + '" aria-label="' + esc(e.sim.ad) + ' bölümü"><option value="">Bölüm seç</option>' +
          U.map(function (u, ui) { return '<optgroup label="' + esc(F.ogrenci.uniteAdi(u.ad, ui)) + '">' + u.bolumler.map(function (b, bi) { var k = yerNo(u.ad, b); return '<option value="' + k + '"' + (k === on ? ' selected' : '') + '>' + esc(F.ogrenci.bolumAdi(b, bi)) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>') + '</div>';
      }).join('') + '</div><div id="simD"></div><div class="btns"><button type="button" class="btn o" id="simK">Seçilenleri ekle</button></div>' : '<p>Bu sınıfta henüz ünite ve bölüm yok.</p>');
      m.querySelector('.modal-ic').classList.add('genis'); var kb = m.querySelector('#simK'); if (!kb) return;
      kb.onclick = async function () {
        var S = [], bos = 0;
        m.querySelectorAll('[data-s]:checked').forEach(function (c) { var i = c.getAttribute('data-s'), y = m.querySelector('[data-y="' + i + '"]').value; if (y === '') bos++; else S.push([E[i].sim, yerler[+y]]); });
        if (bos) return durum('simD', 'bad', bos + ' ' + simTur(g) + ' için bölüm seç ya da işaretini kaldır.');
        if (!S.length) return durum('simD', 'bad', 'En az birini seç.');
        var bitti = mesgul(kb, 'Ekleniyor...'), n = 0;
        try {
          for (; n < S.length; n++) {
            var satir = { grade: g, unit_name: S[n][1][0], section_name: S[n][1][1], content_type: 'experiment', title: S[n][0].ad, description: '', is_active: true, experiment_url: F.simler.adres(S[n][0].id) };
            await V.icerikEkle(satir);
            (V.d.icerikler[g] = V.d.icerikler[g] || []).push({ type: 'experiment', sort_order: satir.sort_order });
          }
        } catch (x) { await veri(true); bitti(); m.remove(); icerik(g); durum('eD', 'bad', n + ' ' + simTur(g) + ' eklendi, sonrakinde hata: ' + x.message); return; }
        await veri(true); m.remove(); icerik(g); durum('eD', 'ok', S.length + ' ' + simTur(g) + ' eklendi.');
      };
    }
    async function anahtarMetni() { var kf = document.getElementById('eK2') && document.getElementById('eK2').files[0]; return (document.getElementById('eKT').value || '') + '\n' + (kf ? await metinOku(kf) : ''); }
    function bolumler() {
      if (eU.value === '__yeni') {
        var ad = (prompt('Yeni ünite adı:') || '').trim(), bl = ad ? (prompt('İlk bölüm adı:') || '').trim() : '';
        eU.value = ''; if (!ad || !bl) return;
        V.uniteEkle(g, ad, bl).then(function () { return veri(true); }).then(function () { icerik(g); var u = document.getElementById('eU'); u.value = ad; u.onchange(); }).catch(function (x) { alert(x.message); });
        return;
      }
      var u = U.filter(function (x) { return x.ad === eU.value; })[0];
      eB.innerHTML = '<option value="">Seç</option>' + (u ? u.bolumler.map(function (b, bi) { return '<option value="' + esc(b) + '">' + esc(F.ogrenci.bolumAdi(b, bi)) + '</option>'; }).join('') : '') + (u ? '<option value="__yeni">+ Yeni bölüm…</option>' : '');
    }
    eB.onchange = function () {
      if (eB.value !== '__yeni') return; var ad = (prompt('Yeni bölüm adı:') || '').trim(), un = eU.value; eB.value = ''; if (!ad) return;
      V.uniteEkle(g, un, ad).then(function () { return veri(true); }).then(function () { icerik(g); var u = document.getElementById('eU'); u.value = un; u.onchange(); document.getElementById('eB').value = ad; }).catch(function (x) { alert(x.message); });
    };
    eT.onchange = alanlar; eU.onchange = function () { bolumler(); if (document.getElementById('eSim')) simSecimi(); }; alanlar();

    document.getElementById('ef').onsubmit = async function (e) {
      e.preventDefault();
      var t = eT.value, un = eU.value, bl = eB.value, baslik_ = document.getElementById('eA').value.trim() || ({ pptx: 'Sunum', pdf: 'PDF', video: 'Video', experiment: 'Deney', quiz: 'Quiz' })[t];
      if (!un || !bl || un === '__yeni' || bl === '__yeni') return durum('eD', 'bad', 'Ünite ve bölüm seç.');
      var f = document.getElementById('eF'), dosya = f && f.files[0], link = (document.getElementById('eL') || {}).value;
      var satir = { grade: g, unit_name: un, section_name: bl, content_type: t, title: baslik_, description: '', is_active: true };
      var bitti = mesgul(document.getElementById('eK'), 'Yükleniyor...');
      try {
        if (t === 'experiment') { if (!/^https?:\/\//i.test(link || '')) throw new Error('Geçerli bir bağlantı yaz (https://...).'); satir.experiment_url = link.trim(); }
        else if (t === 'video' && !dosya) { if (!/^https?:\/\//i.test(link || '')) throw new Error('Video bağlantısı yaz ya da dosya seç.'); satir.file_url = link.trim(); }
        else {
          if (!dosya) throw new Error('Dosya seç.');
          // FAZ 7: PPTX slayt sayısı JSZip ile (ppt/slides/slide*.xml), PDF sayfa sayısı pdf.js numPages ile; öğrenci ilerlemesi buna göre
          if (t === 'pptx') {
            if (!/\.pptx$/i.test(dosya.name)) throw new Error('Yalnız .pptx yüklenir (eski .ppt dosyasını PowerPoint\'te .pptx olarak kaydet).');
            satir.description = 'slides:' + await O.pptxSlaytSay(await dosya.arrayBuffer(), root.JSZip);
          }
          if (t === 'pdf') { try { var lib = await F.pdfMetin.yukle(); satir.description = 'pages:' + (await lib.getDocument({ data: new Uint8Array(await dosya.arrayBuffer()) }).promise).numPages; } catch (pe) { throw new Error('PDF okunamadı: ' + pe.message); } }
          if (t === 'quiz') await quizHazirla(satir, dosya);
          satir.file_path = O.dosyaYolu(ctx.BEN.id, g, un, bl, dosya.name);
          satir.file_url = await V.dosyaYukle(satir.file_path, dosya);
        }
        await V.icerikEkle(satir); await veri(true); icerik(g);
        durum('eD', 'ok', '"' + baslik_ + '" eklendi.' + (t === 'quiz' ? ' ' + satir.quiz_data.length + ' soru.' : ''));
      } catch (x) { bitti(); durum('eD', 'bad', x.message); }
    };
    async function metinOku(dosya) {
      if (/\.txt$/i.test(dosya.name)) return await dosya.text();
      var z = await JSZip.loadAsync(await dosya.arrayBuffer()), x = z.file('word/document.xml'); if (!x) throw new Error(dosya.name + ' bir Word (.docx) dosyası değil.');
      return O.docxMetin(await x.async('string'));
    }
    async function quizHazirla(satir, dosya) {
      var anahtar = await anahtarMetni();
      var pdf = /\.pdf$/i.test(dosya.name) || dosya.type === 'application/pdf', S;
      if (pdf && kirpSonuc && kirpSonuc.length) {
        // kırpılmış sorular: şekiller depoya yüklenir, quiz_data'da yalnız bağlantısı kalır
        var an = O.anahtarOku(anahtar), zaman = Date.now();
        S = [];
        for (var i = 0; i < kirpSonuc.length; i++) {
          var q = kirpSonuc[i], y = { number: i + 1, page: q.page, question: q.question || '', options: q.options.map(function (o) { return { key: o.key, text: o.text || '' }; }), correct: q.correct || an[i + 1] || '', cropBox: q.cropBox, kaynak: 'kirp2' };
          if (q._blob) y.image = await V.dosyaYukle(O.dosyaYolu(ctx.BEN.id, satir.grade, satir.unit_name, satir.section_name, 'soru' + (i + 1) + '.jpg', zaman + i), q._blob);
          S.push(y);
        }
        satir.description = 'PDFQUIZ|KIRP|PAGES:' + Math.max.apply(null, S.map(function (q) { return q.page || 1; }));
      } else if (pdf) {
        S = O.anahtardanSorular(anahtar);
        if (!S.length) throw new Error('PDF quiz için cevap anahtarı gerekli (örn. 1-C 2-B ...).');
        satir.description = 'PDFQUIZ|PAGES:1';
      } else {
        if (!/\.docx$/i.test(dosya.name)) throw new Error('Quiz için .docx ya da .pdf seç (eski .doc okunamaz; Word\'de "Farklı kaydet → .docx").');
        S = O.quizMetinden(await metinOku(dosya)); if (anahtar.trim()) O.anahtarUygula(S, anahtar);
        if (!S.length) throw new Error('Word dosyasında soru bulunamadı. Sorular "1) ..." ve şıklar "A) ..." biçiminde olmalı.');
      }
      var eksik = S.filter(function (q) { return !q.correct; }).map(function (q, i) { return q.number || (S.indexOf(q) + 1); });
      var sikYok = S.filter(function (q) { return !q.options || q.options.length < 2; }).length;
      if ((eksik.length || sikYok) && !confirm(S.length + ' soru okundu.' + (eksik.length ? '\nDoğru cevabı olmayan: ' + eksik.join(', ') : '') + (sikYok ? '\nŞıkları okunamayan: ' + sikYok + ' soru' : '') + '\nYine de kaydedilsin mi?')) throw new Error('Vazgeçildi.');
      satir.quiz_data = S;
    }
    app.querySelectorAll('[data-onizle]').forEach(function (bt) {
      bt.onclick = function () { var l = I.filter(function (x) { return x.id === bt.getAttribute('data-onizle'); })[0]; if (l) onizle(l); };
    });
    app.querySelectorAll('[data-isil]').forEach(function (bt) {
      bt.onclick = async function () {
        var l = I.filter(function (x) { return x.id === bt.getAttribute('data-isil'); })[0]; if (!l) return;
        if (!confirm('"' + l.title + '" kalıcı olarak silinsin mi? Öğrencilerin bu içerikteki ilerlemesi ve quiz sonuçları da silinir. Geri alınamaz.')) return;
        try { await V.icerikSil(l); await veri(true); icerik(g); } catch (x) { alert(x.message); }
      };
    });
    app.querySelectorAll('[data-kilit]').forEach(function (bt) {
      bt.onclick = async function () {
        var L = gruplar[grupAnahtar[+bt.getAttribute('data-kilit')]], k =bt.getAttribute('data-v') === '1', bitti = mesgul(bt, '...');
        try { await V.kilitle(L, k); await veri(true); icerik(g); } catch (x) { bitti(); alert(x.message); }
      };
    });
  }

  /* İçerik önizleme (FAZ 5): dosya indirilmez; öğrenci panelindeki görüntüleyicilerle aynı yol (PPTX → Office görüntüleyici,
     PDF → iframe, YouTube → gömülü oynatıcı, mp4 → <video>, deney → gömülü sayfa + yeni sekme, quiz → sorular ve cevaplar). */
  /* Fen: '' (deney simülasyonu), diğer dersler: ders kimliği (canlandırma, sim/canli.js), bilinmeyen: null */
  function simDers(g) { return F.simler ? F.simler.dersId(dersYaz(g), g) : null; }
  function sekmeAd(k, g) { return k === 'deney' && simDers(g) ? 'Canlandırma takibi' : SEKME[k]; }
  function turAd(l) { var id = l.type === 'experiment' && F.simler && F.simler.tanin(l.experiment_url); return id && F.simler.bul(id).ders ? 'Canlandırma' : TUR[l.type] || l.type; }
  function simTur(g) { return simDers(g) ? 'canlandırma' : 'simülasyon'; }
  function simVar(g) { return !!F.simler && F.simler.sinif(g, null, simDers(g)).some(function (u) { return u.sim.length; }); }
  function simGor(id) { F.simler.pencere(id); }
  function onizle(l) {
    var url = /^https?:\/\/|^blob:/i.test(String(l.type === 'experiment' ? l.experiment_url : l.file_url || '')) ? String(l.type === 'experiment' ? l.experiment_url : l.file_url) : '', h = '';
    var yt = F.ogrenci ? F.ogrenci.youtubeId(url) : '';
    if (l.type === 'pptx') h = url ? '<div class="gor"><iframe src="https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(url) + '" allowfullscreen></iframe></div><p class="mut" style="font-size:12px">Sunum Microsoft Office görüntüleyicisinde açılır (öğrenci de böyle görür).</p>' : '';
    else if (l.type === 'pdf') h = url ? '<div class="gor"><iframe src="' + esc(url) + '#toolbar=1"></iframe></div>' : '';
    else if (l.type === 'video') h = yt ? '<div class="video"><iframe src="https://www.youtube.com/embed/' + esc(yt) + '?rel=0" allowfullscreen></iframe></div>'
      : O.videoTuru(url) === 'dosya' ? '<div class="video"><video controls playsinline preload="metadata" src="' + esc(url) + '"></video></div>' : url ? '<div class="video"><iframe src="' + esc(url) + '" allowfullscreen></iframe></div>' : '';
    else if (l.type === 'experiment' && F.simler && F.simler.tanin(url)) return simGor(F.simler.tanin(url));
    else if (l.type === 'experiment') h = url ? '<div class="gor"><iframe src="' + esc(url) + '" allowfullscreen></iframe></div><p class="mut" style="font-size:12px">Sayfa gömülü açılmıyorsa <a href="' + esc(url) + '" target="_blank" rel="noopener">yeni sekmede aç</a> (öğrenci deneyi yeni sekmede açar).</p>' : '';
    else if (l.type === 'quiz') {
      var Q = l.quiz_data || [];
      h = (url && /PDFQUIZ/.test(l.description || '') && !Q.some(function (q) { return q.question || q.image; }) ? '<div class="gor"><iframe src="' + esc(url) + '#toolbar=1"></iframe></div>' : '') +
        '<ol class="q-on">' + Q.map(function (q) {
          return '<li>' + (q.image ? '<img src="' + esc(q.image) + '" alt="" style="max-width:100%;display:block;margin:4px 0">' : '') + (q.question ? '<div>' + esc(q.question) + '</div>' : '') +
            '<div class="mut">' + (q.options || []).map(function (o) { return '<span' + (o.key === q.correct ? ' class="ok" style="font-weight:700"' : '') + '>' + esc(o.key) + ') ' + esc(o.text || '') + '</span>'; }).join(' &nbsp; ') +
            ' · Doğru: <b>' + esc(q.correct || '—') + '</b></div></li>';
        }).join('') + '</ol>';
    }
    var m = modal(l.title, h || '<p class="bad">Bu içeriğin açılabilir bir dosyası/bağlantısı yok.</p>');
    m.querySelector('.modal-ic').classList.add('genis');
  }

  F.panelUI = { render: render, yenile: function () { window.dispatchEvent(new HashChangeEvent('hashchange')); }, _sifirla: function () { V = null; BENID = null; sec = {}; } };
})(typeof window !== 'undefined' ? window : globalThis);
