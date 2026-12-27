/* Yönetici ekranları (FEN.yoneticiUI). Adresler:
   #/yonetici               kartlar
   #/yonetici/okul          okullar (idare, eğitim yılı) ve öğretmenler; ada tıklayınca o öğretmenin paneline girilir
   #/yonetici/brans         branş kartları
   #/yonetici/brans/<ders>  çerçeve, öğretim programı, şablonlar, öğretmen takibi
   Eski kod: script.js openSchoolTeacherAdmin / enterTeacherAsAdmin, office.js openBranchDesk / openBranchShare. */
(function (root) {
  'use strict';
  var F = root.FEN, Y = F.yonetici;
  var app, ctx, esc;
  var $ = function (id) { return document.getElementById(id); };
  function c() { return F.supa.istemci(); }
  function hata(r) { if (r && r.error) throw new Error(r.error.message || String(r.error)); return r ? r.data : null; }
  function geri(h, ad) { return '<div class="btns no-print"><a class="btn x" href="' + h + '">← ' + ad + '</a></div>'; }
  function dersAd(id) { if (id === 'ingilizce_cydem') id = 'ingilizce'; return (F.DERSLER.filter(function (d) { return d.id === id; })[0] || {}).ad || id; }
  function hataYaz(el, e) { if (!el) return; el.innerHTML = '<div class="bad">' + esc(e && e.message || String(e)) + '</div>'; }

  async function katalog() {
    var r = await Promise.all([
      c().from('schools').select('*').order('name'),
      c().from('teachers').select('id, user_id, full_name, email, subject, school_id, is_admin'),
      c().from('branches').select('teacher_id, grade, branch_name')
    ]);
    return { okullar: hata(r[0]) || [], ogretmenler: hata(r[1]) || [], subeler: hata(r[2]) || [] };
  }
  // Öğretmen başına öğrenci ve içerik sayısı (yalnız sayım; satırlar indirilmez)
  async function sayilar(ids) {
    var out = {};
    await Promise.all(ids.map(async function (id) {
      var a = await Promise.all([
        c().from('students').select('id', { count: 'exact', head: true }).eq('teacher_id', id),
        c().from('lesson_contents').select('id', { count: 'exact', head: true }).eq('teacher_id', id)
      ]);
      out[id] = { ogrenci: a[0].error ? null : a[0].count, icerik: a[1].error ? null : a[1].count };
    }));
    return out;
  }
  function sayi(v) { return v == null ? '<span class="mut">?</span>' : String(v); }

  var SIRA = 0; // FAZ 18: geç dönen eski ekran isteği yeni ekrana yazmasın
  function canli(t) { return t === SIRA; }
  function render(el, cx, args) {
    app = el; ctx = cx; esc = cx.esc; SIRA++;
    var a = args[0];
    if (a === 'okul') return okulEkrani();
    if (a === 'brans') return args[1] ? bransEkrani(args[1], args[2]) : branslarEkrani();
    return ana();
  }
  function kartlar() {
    return '<a class="tile proje" href="#/yonetici/okul">Okullar ve Öğretmenler<small>Kayıtlı okullar ve öğretmenler. Öğretmenin adına tıklayınca onun paneline girersin.</small></a>' +
      '<a class="tile dinleme" href="#/yonetici/brans">Branşlar<small>Branş başına çerçeve, öğretim programı, şablonlar ve öğretmen takibi</small></a>';
  }
  function ana() { app.innerHTML = geri('#/ana', 'Ana Sayfa') + '<h1>Yönetici</h1><div class="tiles">' + kartlar() + '</div>'; }

  /* ---------- Okullar ve öğretmenler ---------- */
  async function okulEkrani() {
    app.innerHTML = geri('#/yonetici', 'Yönetici') + '<h1>Okullar ve Öğretmenler</h1><div id="yO"><p class="mut">Yükleniyor...</p></div>';
    var tok = SIRA, K; try { K = await katalog(); } catch (e) { if (canli(tok)) hataYaz($('yO'), e); return; }
    if (!canli(tok) || !$('yO')) return;
    var gruplar = Y.grupla(K.okullar, K.ogretmenler, K.subeler, ctx.BEN.okulId), yil = (K.okullar.filter(function (s) { return s.id === ctx.BEN.okulId; })[0] || K.okullar[0] || {}).academic_year || '';
    $('yO').innerHTML =
      '<div class="panel"><h2 style="margin-top:0">Eğitim yılı</h2><p class="mut">Bütün okullara yazılır. Öğretmenler, şubeler ve notlar silinmez.</p>' +
      '<div class="btns" style="align-items:center"><input id="yYil" value="' + esc(yil) + '" placeholder="2026-2027" style="max-width:160px;margin:0"><button class="btn o" id="yYilK">Yılı kaydet</button><span id="yYilD"></span></div></div>' +
      '<p class="mut">' + K.okullar.length + ' okul, ' + K.ogretmenler.length + ' öğretmen. Öğretmenin adına tıklayınca onun paneline girersin; üst çubuktaki "Yönetime dön" ile geri dönersin.</p>' +
      gruplar.map(function (g) {
        var s = g.okul, mine = s.id && s.id === ctx.BEN.okulId, dep = String(s.deputies || '').split('\n').filter(Boolean);
        // 6a-c: okul adı kalın + tek gri bilgi satırı, "senin okulun" rozet, Okulu sil küçük ikincil düğme (sağ üst; silme mantığı aynı)
        var bilgi = s.id ? ['Müdür: ' + (s.principal || '—')].concat(dep.length ? ['Müdür yrd.: ' + dep.join(', ')] : []).concat(s.academic_year ? [s.academic_year] : []) : [];
        function adHtml(t, ben) { return (ben ? '<b>' + esc(t.full_name) + '</b> <span class="mut">(sen)</span>' : '<a href="#" data-gir="' + t.id + '"><b>' + esc(t.full_name) + '</b></a>') + (t.is_admin ? ' <span class="rozet-k">yönetici</span>' : ''); }
        function isHtml(t, ben) { return ben ? '' : '<button class="btn-ince" type="button" data-gir="' + t.id + '">Panele gir</button><button class="btn-ince sil" type="button" data-ogrsil="' + t.id + '">Sil</button>'; }
        return '<div class="panel okul-kart"><div class="okul-bas"><div class="okul-ad"><h2>' + esc(s.name) + (mine ? ' <span class="rozet-k">senin okulun</span>' : '') + '</h2>' +
          (bilgi.length ? '<div class="okul-bilgi">' + bilgi.map(esc).join(' · ') + '</div>' : '') + '</div>' +
          (s.id && !mine ? '<button class="btn-ince sil" type="button" data-okulsil="' + s.id + '">Okulu sil</button>' : '') + '</div>' +
          '<div id="idare-' + (s.id || 'yok') + '"></div>' +
          (g.ogretmenler.length ?
            // ≥768 px: tablo (kartın içine sığar, yatay kaydırma yok)
            '<table class="t2 ogr-tablo"><colgroup><col class="c-ad"><col class="c-br"><col class="c-n"><col class="c-n"><col class="c-n"><col class="c-ep"><col class="c-is"></colgroup>' +
            '<thead><tr><th class="sol">Öğretmen</th><th class="sol">Branş</th><th>Şube</th><th>Öğrenci</th><th>İçerik</th><th class="sol">E-posta</th><th></th></tr></thead><tbody>' +
            g.ogretmenler.map(function (t) {
              var ben = t.id === ctx.BEN.id;
              return '<tr><td class="sol">' + adHtml(t, ben) + '</td><td class="sol">' + esc(t.subject || '—') + '</td><td>' + t.sube + '</td><td data-so="' + t.id + '">…</td><td data-si="' + t.id + '">…</td>' +
                '<td class="sol eposta" title="' + esc(t.email || '') + '">' + esc(t.email || '') + '</td><td class="is">' + isHtml(t, ben) + '</td></tr>';
            }).join('') + '</tbody></table>' +
            // dar ekran: her öğretmen bir satır kartı (ad + branş, Şube/Öğrenci/İçerik rozetleri, e-posta ayrı satırda)
            '<ul class="ogr-kartlar">' + g.ogretmenler.map(function (t) {
              var ben = t.id === ctx.BEN.id;
              return '<li><div class="ok-ad">' + adHtml(t, ben) + '</div><div class="ok-brans">' + esc(t.subject || '—') + '</div>' +
                '<div class="ok-rozetler"><span class="rozet-s">Şube <b>' + t.sube + '</b></span><span class="rozet-s">Öğrenci <b data-so="' + t.id + '">…</b></span><span class="rozet-s">İçerik <b data-si="' + t.id + '">…</b></span></div>' +
                (t.email ? '<div class="ok-eposta" title="' + esc(t.email) + '">' + esc(t.email) + '</div>' : '') +
                (ben ? '' : '<div class="ok-is">' + isHtml(t, ben) + '</div>') + '</li>';
            }).join('') + '</ul>'
            : '<p class="mut">Bu okulda öğretmen yok.</p>') + '</div>';
      }).join('');
    $('yYilK').onclick = async function () {
      var y = Y.yilDuzelt($('yYil').value), d = $('yYilD');
      if (!Y.yilGecerli(y)) { d.innerHTML = '<span class="bad">Örnek: 2026-2027</span>'; return; }
      if (!confirm('Eğitim yılı bütün okullarda "' + y + '" olsun mu?')) return;
      d.textContent = 'Kaydediliyor...';
      try { for (var i = 0; i < K.okullar.length; i++) hata(await c().from('schools').update({ academic_year: y }).eq('id', K.okullar[i].id)); d.innerHTML = '<span class="ok">Kaydedildi. Sayfayı yenileyince belgelerde görünür.</span>'; }
      catch (e) { d.innerHTML = '<span class="bad">' + esc(e.message) + '</span>'; }
    };
    $('yO').onclick = async function (e) {
      var t = e.target.closest && e.target.closest('[data-gir],[data-idare],[data-okulsil],[data-ogrsil]'); if (!t) return;
      e.preventDefault();
      if (t.dataset.gir) return ctx.gibiGir(t.dataset.gir);
      if (t.dataset.idare) return idareFormu(K.okullar.filter(function (s) { return s.id === t.dataset.idare; })[0]);
      if (t.dataset.okulsil) return okulSil(K, t.dataset.okulsil);
      if (t.dataset.ogrsil) return ogretmenSil(K, t.dataset.ogrsil);
    };
    var S = await sayilar(K.ogretmenler.map(function (t) { return t.id; }));
    Object.keys(S).forEach(function (id) { app.querySelectorAll('[data-so="' + id + '"]').forEach(function (a) { a.innerHTML = sayi(S[id].ogrenci); }); app.querySelectorAll('[data-si="' + id + '"]').forEach(function (b) { b.innerHTML = sayi(S[id].icerik); }); });
  }
  function idareFormu(s) {
    if (!s) return; var kutu = $('idare-' + s.id);
    kutu.innerHTML = '<div class="grid2" style="margin-top:10px"><label>Okul müdürü<input id="iM" value="' + esc(s.principal || '') + '"></label>' +
      '<label>Müdür yardımcıları (her satıra bir ad)<textarea id="iY" rows="3" style="width:100%">' + esc(s.deputies || '') + '</textarea></label></div>' +
      '<div class="btns"><button class="btn o" id="iK">Kaydet</button><button class="btn x" id="iV">Vazgeç</button><span id="iD"></span></div>';
    $('iV').onclick = function () { kutu.innerHTML = ''; };
    $('iK').onclick = async function () {
      try { hata(await c().from('schools').update({ principal: Y.buyuk($('iM').value), deputies: Y.yardimcilar($('iY').value) }).eq('id', s.id)); okulEkrani(); }
      catch (e) { $('iD').innerHTML = '<span class="bad">' + esc(e.message) + '</span>'; }
    };
  }
  async function okulSil(K, id) {
    var s = K.okullar.filter(function (x) { return x.id === id; })[0], n = K.ogretmenler.filter(function (t) { return t.school_id === id; }).length;
    if (!s) return;
    if (n) { alert('"' + s.name + '" okulunda ' + n + ' öğretmen var. Önce öğretmenleri sil (ya da başka okula geçsinler).'); return; }
    if (!confirm('"' + s.name + '" okulu silinecek, geri alınamaz. Devam edilsin mi?')) return;
    try { hata(await c().from('schools').delete().eq('id', id)); okulEkrani(); } catch (e) { alert(e.message); }
  }
  // Eski deleteTeacherRecord: öğrencileri, şubeleri, içerikleri, quiz/ilerleme kayıtları ve giriş hesabı
  async function ogretmenSil(K, id) {
    var t = K.ogretmenler.filter(function (x) { return x.id === id; })[0]; if (!t || id === ctx.BEN.id) return;
    if (!confirm(t.full_name + ' silinsin mi?\n\nŞubeleri, öğrencileri, notları, ders içerikleri, quiz ve ilerleme kayıtları ve giriş hesabı KALICI silinir. Geri alınamaz.')) return;
    if (prompt('Onay için öğretmenin adını aynen yaz:', '') !== t.full_name) { alert('Ad eşleşmedi, silinmedi.'); return; }
    try {
      var ogr = hata(await c().from('students').select('id').eq('teacher_id', id)) || [], ic = hata(await c().from('lesson_contents').select('id').eq('teacher_id', id)) || [];
      var oi = ogr.map(function (r) { return r.id; }), ii = ic.map(function (r) { return r.id; });
      if (oi.length) { hata(await c().from('quiz_results').delete().in('student_id', oi)); hata(await c().from('student_progress').delete().in('student_id', oi)); }
      if (ii.length) { hata(await c().from('quiz_results').delete().in('content_id', ii)); hata(await c().from('student_progress').delete().in('content_id', ii)); }
      var tab = ['lesson_contents', 'activities', 'report_templates', 'units_sections', 'students', 'branches'];
      for (var i = 0; i < tab.length; i++) hata(await c().from(tab[i]).delete().eq('teacher_id', id));
      hata(await c().from('teachers').delete().eq('id', id));
      var uyari = '';
      if (t.email) { var r = await c().rpc('delete_auth_user', { target_email: t.email }); if (r && r.error) uyari = '\nGiriş hesabı silinemedi: ' + r.error.message; }
      alert(t.full_name + ' silindi.' + uyari); okulEkrani();
    } catch (e) { alert('Silme yarıda kaldı: ' + e.message); okulEkrani(); }
  }

  /* ---------- Branşlar ----------
     Yalnız 6 branş. Sosyal Bilgiler 8. sınıfta İnkılap Tarihi'dir: çerçevesi ayrı ('cerceve/inkilap'), öğretmenleri ikisinden. */
  var BRANSLAR = [
    { id: 'turkce', ad: 'Türkçe' },
    { id: 'sosyal', ad: 'Sosyal Bilgiler', alt: '8. sınıfta T.C. İnkılap Tarihi ve Atatürkçülük', parcalar: [{ id: 'sosyal', ad: 'Sosyal Bilgiler (5-7. sınıf)', siniflar: ['5', '6', '7'] }, { id: 'inkilap', ad: 'T.C. İnkılap Tarihi ve Atatürkçülük (8. sınıf)', siniflar: ['8'] }] },
    { id: 'din', ad: 'Din Kültürü' },
    { id: 'ingilizce', ad: 'İngilizce' },
    { id: 'mat', ad: 'Matematik' },
    { id: 'fen', ad: 'Fen Bilimleri' }
  ];
  function brans(id) { return BRANSLAR.filter(function (b) { return b.id === id; })[0]; }
  /* FAZ 7: İngilizce iki program (Normal / ÇYDEM): sayfanın üstündeki seçim; çerçeve, program PDF'i ve ünite/bölüm anahtarları ayrı
     ('ingilizce' | 'ingilizce_cydem'). Seçim oturumda saklanır. hepsi: Branşlar listesi için iki program birden. */
  var PROG = (root.FEN_TEST ? 'test_' : '') + 'fen_ing_prog';
  function progSec(t) { try { if (t) sessionStorage.setItem(PROG, t); return sessionStorage.getItem(PROG) === 'cydem' ? 'cydem' : 'normal'; } catch (e) { return 'normal'; } }
  function parcalar(b, hepsi) {
    if (b.id === 'ingilizce' && F.programTur) {
      var S6 = ['3', '4', '5', '6', '7', '8'], PT = F.programTur;
      return (hepsi ? ['normal', 'cydem'] : [progSec()]).map(function (t) { return { id: PT.anahtar('ingilizce', t), ad: PT.ad(t), siniflar: S6, program: t }; });
    }
    return b.parcalar || [{ id: b.id, ad: b.ad, siniflar: ['3', '4', '5', '6', '7', '8'] }];
  }
  function progSecici(b, adres) {
    if (b.id !== 'ingilizce' || !F.programTur) return '';
    var t = progSec();
    return '<div class="panel no-print" id="bPrS"><b>Program türü:</b> ' + ['normal', 'cydem'].map(function (x) { return '<button class="btn ' + (x === t ? 'o' : 'x') + '" type="button" data-prog="' + x + '">' + esc(F.programTur.ad(x)) + '</button>'; }).join(' ') +
      '<p class="mut" style="margin:6px 0 0;font-size:13px">Çerçeve, öğretim programı ve ünite/bölümler her program için ayrı tutulur. İngilizce öğretmeni programını Bilgilerim\'den seçer; seçimi yıllık plan, günlük plan, ders içerikleri, Kazanım Çalışması ve öğrencilerine yansır.</p></div>';
  }
  function progBagla(b, yeniden) {
    var k = $('bPrS'); if (!k) return;
    k.onclick = function (e) { var t = e.target.closest && e.target.closest('[data-prog]'); if (!t) return; progSec(t.dataset.prog); yeniden(); };
  }
  function renk(id) { return (F.DERSLER.filter(function (d) { return d.id === id; })[0] || {}).renk || '#334155'; }
  async function branslarEkrani() {
    app.innerHTML = geri('#/yonetici', 'Yönetici') + '<h1>Branşlar</h1><div class="tiles" id="yB"></div>';
    var K = null, cs = [], ps = [];
    var tok = SIRA; try { var r = await Promise.all([katalog(), F.depo.liste('cerceve/'), F.depo.liste('program/')]); K = r[0]; cs = r[1]; ps = r[2]; } catch (e) {}
    if (!canli(tok) || !$('yB')) return;
    var n = K ? Y.bransSayilari(K.ogretmenler, F.dersBul) : {};
    $('yB').innerHTML = BRANSLAR.map(function (b) {
      var P = parcalar(b, true), ogr = 0, cer = 0, pr = 0;
      P.forEach(function (p) { if (!p.program || p.program === 'normal') ogr += n[p.id] || 0; if (cs.indexOf('cerceve/' + p.id) >= 0) cer++; pr += ps.filter(function (k) { return k.indexOf('program/' + p.id + '/') === 0; }).length; });
      return '<a class="tile" style="background:' + renk(b.id) + '" href="#/yonetici/brans/' + b.id + '">' + esc(b.ad) +
        '<small>' + (b.alt ? esc(b.alt) + ' · ' : '') + ogr + ' öğretmen · çerçeve ' + (cer === P.length ? 'var' : cer ? cer + '/' + P.length : 'YOK') + (pr ? ' · ' + pr + ' program ünitesi' : '') + '</small></a>';
    }).join('');
  }
  async function bransEkrani(id, bol) {
    var b = brans(id); if (!b) { location.hash = '#/yonetici/brans'; return; }
    var P = parcalar(b), ids = P.map(function (p) { return p.id; });
    var bas = '<h1>' + esc(b.ad) + (b.alt ? ' <small class="mut">(' + esc(b.alt) + ')</small>' : '') + '</h1>';
    if (b.id === 'ingilizce') bas += progSecici(b);
    if (bol) { bolumEkrani(b, P, ids, bol, bas); progBagla(b, function () { bransEkrani(id, bol); }); return; }
    // FAZ 6: branş sayfası kart menüsü; her kart kendi sayfasında (#/yonetici/brans/<ders>/<bölüm>)
    app.innerHTML = geri('#/yonetici/brans', 'Branşlar') + bas + '<div class="tiles">' + BOLUMLER.map(function (k, i) {
      return '<a class="tile" style="background:' + KRENK[i % KRENK.length] + '" href="#/yonetici/brans/' + b.id + '/' + k[0] + '">' + esc(k[1]) + '<small>' + esc(k[2]) + '</small></a>';
    }).join('') + '</div>' +
      '<div class="panel"><h2 style="margin-top:0">Öğretmenler (takip)</h2><div id="bO" class="mut">Okunuyor...</div></div>';
    progBagla(b, function () { bransEkrani(id, bol); });
    return ogretmenTakip(P, ids);
  }
  var BOLUMLER = [
    ['cerceve', 'Çerçeve', 'Haftalar, kazanımlar ve tatiller (Excel). Günlük/yıllık plan, BEP, DYK, nöbet buradan.'],
    ['program', 'Öğretim Programı', 'Ünite/tema PDF\'leri: günlük planın kazanım dışındaki bölümleri'],
    ['zumre', 'Zümre Toplantıları', '1. ve 2. dönem başı, yıl sonu zümre tutanakları'],
    ['yillik', 'Yıllık Plan', 'Çerçeveden otomatik (Excel), şablon gerekmez'],
    ['unite', 'Üniteler / Bölümler', 'Listeyi yapıştırarak toplu ekle; rapor metinleri'],
    ['olcek', 'Etkinlik Ölçekleri', 'Ünite / bölüm etkinliklerinin rubrik, kontrol listesi ve formları (Excel, PDF ya da elle)']
  ];
  var KRENK = ['#0f766e', '#1d4ed8', '#7c3aed', '#b45309', '#be123c', '#15803d', '#0369a1'];
  function bolumEkrani(b, P, ids, bol, bas) {
    var k = BOLUMLER.filter(function (x) { return x[0] === bol; })[0]; if (!k) { location.hash = '#/yonetici/brans/' + b.id; return; }
    // Zümre: yeni toplantı düzenleyicisi (Evrak > Zümre), bu branş seçili açılır
    if (bol === 'zumre' && F.toplantiUI) { try { sessionStorage.setItem('fen_toplanti_brans', b.id === 'inkilap' ? 'sosyal' : b.id); } catch (e) {} location.replace('#/evrak/zumre'); return; }
    var ust = geri('#/yonetici/brans/' + b.id, b.ad) + bas.replace('</h1>', ' · ' + esc(k[1]) + '</h1>'), h = '';
    if (bol === 'cerceve') h = P.map(function (p, i) {
        return '<div class="panel"><h2 style="margin-top:0">Çerçeve' + (P.length > 1 ? ' · ' + esc(p.ad) : '') + '</h2><div id="bC' + i + '" class="mut">Okunuyor...</div>' +
          '<div class="btns" style="align-items:center"><label class="btn o" style="margin:0">Çerçeve Excel yükle / değiştir<input id="bCY' + i + '" type="file" accept=".xlsx" style="display:none"></label><button class="btn x" id="bCI' + i + '" style="display:none">Çerçeveyi indir</button><span id="bCD' + i + '"></span></div></div>';
      }).join('') + '<p class="mut">Çerçevede her sayfa bir sınıf olmalı (sayfa adında 5, 6, 7, 8 geçer). Eski .xls dosyasını Excel\'de açıp .xlsx olarak kaydet.</p>';
    // FAZ 18: program PDF'i başlık tahmini olmadan seçilen Sınıf + Ünite'ye bağlanır
    if (bol === 'program') h = '<div class="panel"><h2 style="margin-top:0">Öğretim programı</h2>' +
        '<div class="grid2"><label>Sınıf<select id="bPS"><option value="">Seçin</option>' + SINIFLAR(P).map(function (x) { return '<option value="' + x.brans + '|' + x.sinif + '">' + x.sinif + '. sınıf' + (P.length > 1 ? ' · ' + esc(x.ad) : '') + '</option>'; }).join('') + '</select></label>' +
        '<label>Ünite / Tema<select id="bPU" disabled><option value="">Önce sınıf seçin</option></select></label></div>' +
        '<div class="btns" style="align-items:center"><label class="btn o" id="bPYL" style="margin:0">Program PDF\'ini yükle<input id="bPY" type="file" accept=".pdf,application/pdf" style="display:none"></label>' +
        '<label style="display:flex;flex-direction:row;align-items:center;gap:6px;font-weight:400;margin:0"><input type="checkbox" id="bPO" style="width:auto;margin:0"> Taranmış PDF\'te OCR dene (yavaş)</label></div><div id="bPD"></div>' +
        '<h2>Yüklü programlar</h2><div id="bP" class="mut">Okunuyor...</div></div>';
    if (bol === 'zumre') h = '<div class="panel"><h2 style="margin-top:0">Zümre şablonları</h2><div id="bZ" class="mut">Okunuyor...</div>' +
        '<div class="grid2"><label>Toplantı<select id="bZT"><option value="1b">1. Dönem Başı</option><option value="2b">2. Dönem Başı</option><option value="ys">Yıl Sonu</option></select></label><label>Word taslağı (.docx)<input id="bZF" type="file" accept=".docx"></label></div>' +
        '<label style="display:flex;flex-direction:row;align-items:center;gap:6px;font-weight:400;margin-top:8px"><input type="checkbox" id="bZO" style="width:auto;margin:0" checked> Başka okulun / branşın dosyası: paylaşım notlarını, karalamaları ve afiş görsellerini temizle; okul, yıl, tarih, saat, boş çizgiler, sınav tarihleri, branş ve imzadaki adları (zümre başkanı, üyeler, müdür, müdür yrd.) otomatik işaretle; kaydetmeden önce önizleme göster</label>' +
        '<div class="btns"><button class="btn o" id="bZY">Zümre şablonunu yükle</button></div><div id="bZD"></div></div>';
    if (bol === 'yillik') h = '<div class="panel"><h2 style="margin-top:0">Yıllık plan (çerçeveden)</h2>' +
        '' +
        '<div class="grid2"><label>Onay tarihi<input id="bYT" type="date"></label><label>Öğretmen adı (imza)<input id="bYO" value="' + esc(ctx.BEN.ogretmen || '') + '"></label></div>' +
        '<div class="btns" id="bYS">' + SINIFLAR(P).map(function (x) { return '<button class="btn o" type="button" data-ys="' + x.sinif + '" data-yb="' + x.brans + '">' + x.sinif + '. sınıf yıllık plan (Excel)' + (P.length > 1 ? ' · ' + esc(x.ad) : '') + '</button>'; }).join('') + '</div><div id="bYD"></div></div>';
    if (bol === 'unite') h = '<div class="panel"><h2 style="margin-top:0">Üniteler, bölümler ve rapor metinleri</h2>' +
        '' +
        '<div class="btns" id="bMS">' + SINIFLAR(P).map(function (x) { return '<button class="btn x" type="button" data-ms="' + x.sinif + '">' + x.sinif + '. sınıf' + (P.length > 1 ? ' · ' + esc(x.ad) : '') + '</button>'; }).join('') + '</div><div id="bM"></div></div>';
    if (bol === 'olcek') h = '<div class="panel"><h2 style="margin-top:0">Etkinlik ölçekleri</h2>' +
        '' +
        '<div class="btns" id="bES">' + SINIFLAR(P).map(function (x) { return '<button class="btn x" type="button" data-es="' + x.sinif + '">' + x.sinif + '. sınıf' + (P.length > 1 ? ' · ' + esc(x.ad) : '') + '</button>'; }).join('') + '</div><div id="bE"></div></div>';
    app.innerHTML = ust + h;
    if (bol === 'cerceve') P.forEach(function (p, i) { cercevePaneli(p, i); });
    if (bol === 'program') programPaneli(P, ids);
    if (bol === 'zumre') sablonPaneli(b, ids, 'zumre', 'bZ', function (s) { var t = F.evrak.evrakTur(s, 'zumre'); return { '1b': '1. Dönem Başı', '2b': '2. Dönem Başı', ys: 'Yıl Sonu' }[t] || '<span class="bad">toplantı anlaşılmadı</span>'; },
      { btn: 'bZY', dosya: 'bZF', durum: 'bZD', meta: function () { return { tur: $('bZT').value, donustur: $('bZO').checked }; } });
    if (bol === 'yillik') $('bYS').onclick = async function (e) {
      var t = e.target.closest && e.target.closest('[data-ys]'); if (!t) return; var d = $('bYD');
      try { d.textContent = 'Hazırlanıyor...'; var r = await yillikExcel(t.dataset.yb, t.dataset.ys, { ogretmen: $('bYO').value, tarih: $('bYT').value, ders: dersAd(t.dataset.yb) });
        d.innerHTML = '<span class="ok">' + esc(r.ad) + ' indirildi (çerçeve sayfası: ' + esc(r.sayfa) + ').</span>'; } catch (x) { d.innerHTML = '<span class="bad">' + esc(x.message) + '</span>'; }
    };
    if (bol === 'unite') $('bMS').onclick = function (e) {
      var t = e.target.closest && e.target.closest('[data-ms]'); if (!t) return;
      $('bMS').querySelectorAll('[data-ms]').forEach(function (x) { x.className = 'btn ' + (x === t ? 'o' : 'x'); });
      var s = SINIFLAR(P).filter(function (x) { return x.sinif === t.dataset.ms; })[0]; mufredatPaneli(s.sinif, s.brans, $('bM'));
    };
    if (bol === 'olcek') {
      var esSec = function (sn) {
        $('bES').querySelectorAll('[data-es]').forEach(function (x) { x.className = 'btn ' + (x.dataset.es === sn ? 'o' : 'x'); });
        var s = SINIFLAR(P).filter(function (x) { return x.sinif === sn; })[0]; if (!s) return;
        try { sessionStorage.setItem('fen_eo_sinif_' + b.id, sn); } catch (e) {}
        etkinlikOlcekPaneli(s.sinif, s.brans, $('bE'));
      };
      $('bES').onclick = function (e) { var t = e.target.closest && e.target.closest('[data-es]'); if (t) esSec(t.dataset.es); };
      var onceki = null; try { onceki = sessionStorage.getItem('fen_eo_sinif_' + b.id); } catch (e) {}
      if (onceki && SINIFLAR(P).some(function (x) { return x.sinif === onceki; })) esSec(onceki);
    }
  }
  /* çerçeveden yıllık plan Excel'i (FEN.yillikExcel): yönetici ve öğretmen aynı işlevi kullanır */
  async function yillikExcel(cerceveId, sinif, o) {
    var buf = await F.depo.oku('cerceve/' + cerceveId); if (!buf) throw new Error(dersAd(cerceveId) + ' çerçevesi yüklenmemiş (Branşlar > Çerçeve).');
    var B = ctx.BEN, r = await F.yillikExcel.uret(buf, { JSZip: root.JSZip, sinif: sinif, okul: B.okul || '', yil: B.yil || '', ders: o.ders || dersAd(cerceveId), ogretmen: o.ogretmen || B.ogretmen || '', mudur: B.mudur || '', tarih: o.tarih || '' });
    var ad = F.dosyaAdiUzanti(sinif + '. Sınıf ' + (o.ders || dersAd(cerceveId)) + ' Yıllık Plan.xlsx');
    indir(r.bytes, ad, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return { ad: ad, sayfa: r.sayfa };
  }
  function indir(bytes, ad, tur) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: tur })); a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  // öğretmen takibi (branş menüsünün altında)
  async function ogretmenTakip(P, ids) {
    try {
      var K = await katalog(), T = [], ok = {}; if (!$('bO')) return; // FAZ 18: ekran değiştiyse yazma
      // FAZ 7: İngilizce'de seçili programın öğretmenleri (program teachers.subject'teki ekten)
      ids.forEach(function (x) {
        var PT = F.programTur, c2 = PT ? PT.coz(x) : [x, 'normal'], L = Y.bransOgretmenleri(K.ogretmenler, c2[0], F.dersBul);
        if (c2[0] === 'ingilizce' && PT) L = L.filter(function (t) { return PT.tur(t.subject) === c2[1]; });
        T = T.concat(L);
      });
      K.okullar.forEach(function (s) { ok[s.id] = s.name; });
      if (!T.length) { $('bO').innerHTML = 'Bu branşta kayıtlı öğretmen yok.'; return; }
      $('bO').innerHTML = '<div style="overflow-x:auto"><table class="t2"><thead><tr><th style="text-align:left">Öğretmen</th><th style="text-align:left">Okul</th>' + (P.length > 1 ? '<th>Ders</th>' : '') + '<th>Şube</th><th>Öğrenci</th><th>İçerik</th><th></th></tr></thead><tbody>' +
        T.map(function (t) {
          var ben = t.id === ctx.BEN.id;
          return '<tr><td style="text-align:left">' + esc(t.full_name) + (ben ? ' <span class="mut">(sen)</span>' : '') + '</td><td style="text-align:left">' + esc(ok[t.school_id] || '—') + '</td>' + (P.length > 1 ? '<td>' + esc(t.subject || '') + '</td>' : '') + '<td>' + Y.subeSay(K.subeler, t.id) + '</td><td id="bo-' + t.id + '">…</td><td id="bi-' + t.id + '">…</td>' +
            '<td>' + (ben ? '' : '<button class="btn o" style="padding:3px 10px" data-gir="' + t.id + '">Panele gir</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      $('bO').onclick = function (e) { var x = e.target.closest && e.target.closest('[data-gir]'); if (x) ctx.gibiGir(x.dataset.gir); };
      var S = await sayilar(T.map(function (t) { return t.id; }));
      Object.keys(S).forEach(function (k) { var a = $('bo-' + k), c2 = $('bi-' + k); if (a) a.innerHTML = sayi(S[k].ogrenci); if (c2) c2.innerHTML = sayi(S[k].icerik); });
    } catch (e) { hataYaz($('bO'), e); }
  }
  // Branşın 5-8. sınıfları ve her birinin müfredat kimliği (Sosyal: 5-7 sosyal, 8 inkilap)
  function SINIFLAR(P) {
    var out = []; P.forEach(function (p) { p.siniflar.forEach(function (s) { if (+s >= 5 && +s <= 8) out.push({ sinif: s, brans: p.id, ad: p.ad }); }); });
    return out;
  }
  /* ---------- öğretim programı: özet + PDF yükleme (gunluk-ui.programYukle) ---------- */
  function uniteNoBul(ad, sira) {
    var s = String(ad || ''), m = /^\s*(\d+)/.exec(s) || /(\d+)\s*\.?\s*(?:ünite|unite|tema|theme)/i.exec(s) || /(?:ünite|unite|tema|theme)\s*(\d+)/i.exec(s);
    return m ? String(+m[1]) : String(sira + 1);
  }
  async function programPaneli(P, ids) {
    var A = ctx.BEN.id, KAYIT = [];
    function secili() { var v = ($('bPS') || {}).value || '', u = ($('bPU') || {}).value || ''; if (!v || !u) return null; var a = v.split('|'), b = u.split('|'); return { kayitId: a[0], sinif: a[1], no: b[0], baslik: b.slice(1).join('|') }; }
    async function uniteler(kayitId, g) {
      var r = await Y.bransliSorgu(function (k) { return c().from('units_sections').select(k).eq('teacher_id', A).eq('grade', g); }, 'id, unit_name, section_name');
      var benKok = Y.bransKok(F.dersBul(ctx.BEN.ders)), L = [];
      (hata(r) || []).forEach(function (x) { var ok = x.brans ? Y.bransKok(x.brans) === Y.bransKok(kayitId) : benKok === Y.bransKok(kayitId); var u = String(x.unit_name || '').trim(); if (ok && u && L.indexOf(u) < 0) L.push(u); });
      return L.map(function (u, i) { return { no: uniteNoBul(u, i), ad: u }; });
    }
    async function uniteDoldur(sec) {
      var s = $('bPU'), v = $('bPS').value; s.disabled = true;
      if (!v) { s.innerHTML = '<option value="">Önce sınıf seçin</option>'; return; }
      s.innerHTML = '<option value="">Okunuyor...</option>';
      try {
        var a = v.split('|'), L = await uniteler(a[0], a[1]);
        s.innerHTML = L.length ? '<option value="">Seçin</option>' + L.map(function (u) { var val = u.no + '|' + u.ad; return '<option value="' + esc(val) + '"' + (sec && sec === u.no ? ' selected' : '') + '>' + esc(F.ogrenci.uniteAdi(u.ad, u.no - 1)) + '</option>'; }).join('')
          : '<option value="">Bu sınıfta ünite yok (Üniteler / Bölümler kartından ekleyin)</option>';
        s.disabled = !L.length;
      } catch (e) { s.innerHTML = '<option value="">' + esc(e.message) + '</option>'; }
    }
    async function ozet() {
      var el = $('bP'); if (!el) return;
      try {
        KAYIT = [];
        for (var j = 0; j < P.length; j++) {
          var ps = await F.depo.liste('program/' + P[j].id + '/');
          ps = ps.filter(function (k) { return P[j].siniflar.indexOf(k.split('/')[2].charAt(0)) >= 0 || P.length < 2; });
          var pk = await Promise.all(ps.map(function (k) { return F.depo.oku(k).catch(function () { return null; }); }));
          for (var i = 0; i < ps.length; i++) { var s = ps[i].split('/')[2], p = pk[i]; KAYIT.push({ k: ps[i], kayitId: P[j].id, sinif: s, no: p && p.meta ? String(p.meta.no || '') : ps[i].split('/')[3], baslik: p && p.meta ? p.meta.baslik || '' : '' }); }
        }
        if (!$('bP')) return;
        KAYIT.sort(function (x, y) { return (parseInt(x.sinif, 10) - parseInt(y.sinif, 10)) || ((+x.no || 99) - (+y.no || 99)); });
        el.innerHTML = KAYIT.length ? '<table class="t2"><thead><tr><th>Sınıf</th><th style="text-align:left">Ünite / Tema</th><th></th></tr></thead><tbody>' + KAYIT.map(function (x, i) {
          return '<tr><td>' + esc(x.sinif.charAt(0)) + '. sınıf' + (x.sinif === '8m' ? ' (2027-2028)' : '') + '</td><td style="text-align:left">' + esc((x.no && !/^\s*\d/.test(x.baslik) ? x.no + '. ' : '') + (x.baslik || '')) + '</td><td style="white-space:nowrap">' + (x.sinif === '8m' ? '' : '<button class="btn x" data-pdeg="' + i + '">Değiştir</button> ') + '<button class="btn r" data-psil="' + i + '">Sil</button></td></tr>';
        }).join('') + '</tbody></table>' : '<span class="bad">Yüklenmemiş.</span> Günlük planın kazanım dışındaki bölümleri boş kalır.';
      } catch (e) { hataYaz($('bP'), e); }
    }
    ozet();
    $('bPS').onchange = function () { uniteDoldur(); };
    $('bPYL').onclick = function (e) { if (e.target.id === 'bPY') return; if (!secili()) { e.preventDefault(); $('bPD').innerHTML = '<p class="bad">Önce Sınıf ve Ünite / Tema seçin.</p>'; } };
    $('bP').onclick = async function (e) {
      var t = (e.target.closest && e.target.closest('button,a,[role="button"],[data-action]')) || e.target, i;
      if ((i = t.getAttribute('data-psil')) != null) { var x = KAYIT[+i]; if (!x || !confirm(x.sinif + '. sınıf ' + (x.baslik || x.no) + ' programı silinsin mi?')) return; t.disabled = true; try { await F.depo.sil(x.k); } catch (er) { alert(er.message); } return ozet(); }
      if ((i = t.getAttribute('data-pdeg')) != null) { var y = KAYIT[+i]; if (!y) return; $('bPS').value = y.kayitId + '|' + y.sinif; await uniteDoldur(y.no); $('bPD').innerHTML = '<p class="mut">' + esc(y.sinif + '. sınıf ' + (y.baslik || y.no)) + ' seçildi; yeni PDF\'i yükleyin (eskisinin yerine geçer).</p>'; $('bPY').click(); }
    };
    $('bPY').onchange = async function () {
      var fs = Array.prototype.slice.call(this.files || []), d = $('bPD'), s = secili(); this.value = ''; if (!fs.length) return;
      if (!s) { d.innerHTML = '<p class="bad">Önce Sınıf ve Ünite / Tema seçin.</p>'; return; }
      F.depo.uyari = ''; var h = await F.gunlukUI.programYukle(fs.slice(0, 1), $('bPO').checked, d, ids, s);
      d.innerHTML = h.join('<br>') + (F.depo.uyari ? '<div class="bad">' + esc(F.depo.uyari) + '</div>' : ''); ozet();
    };
  }  /* ---------- branş şablonları (zümre, yıllık plan): liste, yükle, sil ---------- */
  function sablonPaneli(b, ids, aile, kutuId, etiket, y) {
    async function listele() {
      var el = $(kutuId);
      try {
        var L = (await F.sablonlar.liste()).filter(function (s) { return s.aile === aile && ids.indexOf(F.dersBul(s.brans)) >= 0; })
          .sort(function (x, z) { return String(etiket(x)).localeCompare(String(etiket(z)), 'tr', { numeric: true }) || x.ad.localeCompare(z.ad, 'tr'); });
        el.innerHTML = L.length ? '<table class="t2"><tbody>' + L.map(function (s) {
          return '<tr><td style="text-align:left"><b>' + esc(s.ad) + '</b><br><small class="mut">' + etiket(s) + '</small></td><td style="white-space:nowrap"><button class="btn x" data-ad="' + esc(s.id) + '">Adı</button> <button class="btn r" data-sil="' + esc(s.id) + '">Sil</button></td></tr>';
        }).join('') + '</tbody></table>' : '<span class="mut">Bu branşa yüklenmiş şablon yok.</span>';
        el.onclick = async function (e) {
          var t = (e.target.closest && e.target.closest('button,a,[role="button"],[data-action]')) || e.target, sid;
          try {
            if ((sid = t.getAttribute('data-sil'))) { if (!confirm('Bu şablon silinsin mi? Branşın bütün öğretmenlerinden kalkar.')) return; await F.sablonlar.sil(sid); return listele(); }
            if ((sid = t.getAttribute('data-ad'))) { var s = L.filter(function (x) { return x.id === sid; })[0], yeni = prompt('Şablonun adı', s.ad); if (!yeni) return; await F.sablonlar.guncelle(sid, { ad: yeni.trim() }); return listele(); }
          } catch (x) { alert(x.message); }
        };
      } catch (e) { hataYaz(el, e); }
    }
    listele();
    $(y.btn).onclick = async function () {
      var f = ($(y.dosya).files || [])[0], d = $(y.durum), bt = this; if (!f) { d.innerHTML = '<p class="bad">Word dosyası seç.</p>'; return; }
      bt.disabled = true; d.textContent = 'Yükleniyor...';
      var mt = Object.assign({ aile: aile, brans: b.ad, sinif: '' }, y.meta());
      if (aile === 'zumre') await F.evrakUI.sablonYukleOnizle(f, mt, d, function () { listele(); }); // FAZ 21: önce önizleme, Kaydet ile kayıt
      else d.innerHTML = await F.evrakUI.sablonYukle(f, mt);
      bt.disabled = false; $(y.dosya).value = ''; listele();
    };
  }
  /* ---------- müfredat: ünite/bölüm, rapor metni, ölçek (units_sections, report_templates, activities; teacher_id = yönetici, brans = branş) ---------- */
  var BRANS_SQL = 'Veritabanında "brans" sütunu yok. sql/faz2_brans.sql dosyasını Supabase > SQL Editor\'de bir kez çalıştır.';
  async function mufredatPaneli(g, bid, el) {
    var A = ctx.BEN.id, BS = Y.bransliSorgu, acik = {};
    function damga(x) { return Object.assign({ teacher_id: A, brans: bid, grade: g }, x); }
    async function ekle(tablo, satirlar) { var r = await c().from(tablo).insert(satirlar.map(damga)); if (r.error && /brans/i.test(r.error.message || '')) throw new Error(BRANS_SQL); hata(r); }
    async function sil(tablo, idler) { if (idler.length) hata(await c().from(tablo).delete().in('id', idler).eq('teacher_id', A)); }
    async function oku() {
      var r = await Promise.all([
        BS(function (k) { return c().from('units_sections').select(k).eq('teacher_id', A).eq('grade', g); }, 'id, unit_name, section_name'),
        BS(function (k) { return c().from('activities').select(k).eq('teacher_id', A).eq('grade', g); }, 'id, unit_name, section_name, activity_name, criteria, scale_type'),
        BS(function (k) { return c().from('report_templates').select(k).eq('teacher_id', A).eq('grade', g); }, 'id, unit_name, section_name, report_text')
      ]);
      var benKok = Y.bransKok(F.dersBul(ctx.BEN.ders)), ok = function (x) { return x.brans ? Y.bransKok(x.brans) === Y.bransKok(bid) : benKok === Y.bransKok(bid); };
      var us = (hata(r[0]) || []).filter(ok), ac = (hata(r[1]) || []).filter(ok), rp = (hata(r[2]) || []).filter(ok), U = [];
      us.forEach(function (x) {
        var u = String(x.unit_name || '').trim(), s = String(x.section_name || '').trim(); if (!u) return;
        var k = U.filter(function (y) { return y.ad === u; })[0]; if (!k) U.push(k = { ad: u, bolumler: [] });
        if (s && s !== 'Genel' && k.bolumler.indexOf(s) < 0) k.bolumler.push(s);
      });
      return { U: U, us: us, ac: ac, rp: rp, bransYok: !!r[0].bransYok };
    }
    async function ciz() {
      el.innerHTML = '<p class="mut">Okunuyor...</p>';
      var M; try { M = await oku(); } catch (e) { return hataYaz(el, e); }
      var esle = function (L, u, s) { return L.filter(function (x) { return x.unit_name === u && (s == null || x.section_name === s); }); };
      el.innerHTML = (M.bransYok ? '<div class="note">' + esc(BRANS_SQL) + ' Çalıştırana kadar ekleme yapılamaz.</div>' : '') +
        // FAZ 10: tek ünite kutusu ve "Çerçeveden oluştur" kalktı; toplu yapıştırma her zaman açık
        '<div id="mTD" style="margin:8px 0;border:1px solid #e2e8f0;border-radius:10px;padding:10px"><h3 style="margin:0">Listeyi yapıştırarak toplu ekle</h3>' +
        '<p class="mut" style="font-size:13px;margin:6px 0">Müfredat listesini olduğu gibi yapıştır: "1. ÜNİTE: AD" (ya da "1. TEMA: AD") satırı ünite olur, altındaki "1. …", "2. …" satırları o ünitenin bölümleri olur. Var olan ünite ve bölümlere dokunulmaz, yalnız eksikler sırayla eklenir.</p>' +
        '<textarea id="mT" rows="8" style="width:100%" placeholder="1. ÜNİTE: GÖKYÜZÜNDEKİ KOMŞULARIMIZ VE BİZ&#10;1. Gökyüzündeki Komşumuz: Güneş&#10;2. Gökyüzündeki Komşumuz: Ay&#10;2. ÜNİTE: KUVVETİ TANIYALIM&#10;1. Kuvvetin Ölçülmesi"></textarea>' +
        '<div class="btns"><button class="btn x" type="button" id="mTO">Önizle</button><button class="btn o" type="button" id="mTE">Ayır ve ekle</button></div><div id="mTP"></div></div>' +
        (M.U.length ? M.U.map(function (u, ui) {
          return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin:10px 0"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b>' + esc(F.ogrenci.uniteAdi(u.ad, ui)) + '</b><span><button class="btn x" type="button" data-be="' + ui + '">Bölüm ekle</button> <button class="btn r" type="button" data-us="' + ui + '">Üniteyi sil</button></span></div>' +
            (u.bolumler.length ? '<table class="t2" style="margin-top:8px"><thead><tr><th style="text-align:left">Bölüm</th><th>Rapor metni</th><th style="text-align:left">Ölçekler</th><th></th></tr></thead><tbody>' + u.bolumler.map(function (s, si) {
              var k = ui + ':' + si, rap = esle(M.rp, u.ad, s).filter(function (x) { return x.report_text; })[0], ol = esle(M.ac, u.ad, s);
              return '<tr><td style="text-align:left">' + esc(F.ogrenci.bolumAdi(s, si)) + '</td><td><button class="btn x" type="button" data-rm="' + k + '" style="padding:3px 10px">' + (rap ? '✓ Düzenle' : 'Ekle') + '</button></td>' +
                '<td style="text-align:left;font-size:13px"><a href="#" data-eo="' + k + '">' + (ol.length ? ol.length + ' ölçek' : '<span class="mut">yok</span>') + ' → Etkinlik Ölçekleri</a></td>' +
                '<td><button class="btn r" type="button" data-bs="' + k + '" style="padding:3px 10px">Sil</button></td></tr>' +
                (acik[k] ? '<tr><td colspan="4" style="text-align:left"><textarea data-rt="' + k + '" rows="5" style="width:100%" placeholder="Bu bölümün rapor metni (öğretmen etkinlik raporunda kullanılır)">' + esc(rap ? rap.report_text : '') + '</textarea><div class="btns"><button class="btn o" type="button" data-rk="' + k + '">Kaydet</button><button class="btn x" type="button" data-rv="' + k + '">Kapat</button></div></td></tr>' : '');
            }).join('') + '</tbody></table>' : '<p class="mut" style="margin:6px 0 0">Bölüm yok. "Bölüm ekle" ile ekle.</p>') + '</div>';
        }).join('') : '<p class="mut">' + g + '. sınıf için ünite yok.</p>') + '<div id="mD"></div>';
      function yer(k) { var p = k.split(':'), u = M.U[+p[0]]; return { u: u.ad, s: p[1] != null ? u.bolumler[+p[1]] : null }; }
      function durum(h) { var d = $('mD'); if (d) d.innerHTML = h; }
      async function islem(fn) { try { await fn(); await ciz(); } catch (e) { durum('<p class="bad">' + esc(e.message) + '</p>'); } }
      // FAZ 9: yapıştırılan listeden toplu ünite/bölüm (eski office.js openBranchUnits/saveBranchUnits; eskisi sınıfı silip yeniden yazıyordu, burada yalnız eksikler eklenir)
      function topluYeni() {
        var P = Y.uniteMetniCoz($('mT').value), yeni = [];
        // büyük/küçük harf farkı aynı ünite/bölüm sayılır ("GÜNEŞ, DÜNYA VE AY" = "Güneş, Dünya ve Ay"); var olanın adı kullanılır
        var kk = function (s) { return String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); };
        P.forEach(function (u) {
          var var_ = M.U.filter(function (x) { return kk(x.ad) === kk(u.ad); })[0], uad = var_ ? var_.ad : u.ad;
          u.ad = uad;
          if (!var_) yeni.push({ unit_name: uad, section_name: 'Genel' });
          u.bolumler.forEach(function (s) { if (!var_ || !var_.bolumler.some(function (b) { return kk(b) === kk(s); })) yeni.push({ unit_name: uad, section_name: s }); });
        });
        return { P: P, yeni: yeni, nu: yeni.filter(function (x) { return x.section_name === 'Genel'; }).length };
      }
      $('mTO').onclick = function () {
        var T = topluYeni();
        $('mTP').innerHTML = T.P.length ? '<div style="font-size:13px">' + T.P.map(function (u) { var var_ = M.U.some(function (x) { return x.ad === u.ad; });
          return '<div><b>' + esc(u.ad) + '</b>' + (var_ ? ' <span class="mut">(var)</span>' : ' <span class="ok">(yeni)</span>') + '<ol style="margin:2px 0 6px 22px;padding:0">' + u.bolumler.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>'; }).join('') +
          '<p>' + T.nu + ' yeni ünite, ' + (T.yeni.length - T.nu) + ' yeni bölüm eklenecek.</p></div>' : '<p class="bad">Ünite bulunamadı. Ünite satırı "1. ÜNİTE: AD" biçiminde olsun.</p>';
      };
      $('mTE').onclick = function () {
        var T = topluYeni();
        if (!T.P.length) return durum('<p class="bad">Ünite bulunamadı. Ünite satırı "1. ÜNİTE: AD" biçiminde olsun.</p>');
        if (!T.yeni.length) return durum('<p class="ok">Yapıştırılan ' + T.P.length + ' ünite ve bölümlerinin hepsi zaten var.</p>');
        islem(async function () { await ekle('units_sections', T.yeni); acik.toplumesaj = T.nu + ' ünite, ' + (T.yeni.length - T.nu) + ' bölüm eklendi.'; });
      };
      if (acik.toplumesaj) { durum('<p class="ok">' + esc(acik.toplumesaj) + '</p>'); delete acik.toplumesaj; }
      el.onclick = function (e) {
        var t = e.target.closest && e.target.closest('[data-be],[data-us],[data-bs],[data-rm],[data-rk],[data-rv],[data-eo]'); if (!t) return; e.preventDefault();
        var d = t.dataset, Y2;
        if (d.eo != null) { Y2 = yer(d.eo); try { sessionStorage.setItem('fen_eo_sinif_' + location.hash.split('/')[3], String(g)); sessionStorage.setItem('fen_eo_ub_' + bid + '_' + g, JSON.stringify({ u: Y2.u, s: Y2.s })); } catch (x) {} location.hash = location.hash.replace(/\/unite$/, '/olcek'); return; }
        if (d.be != null) { var u = M.U[+d.be], ad = (prompt(u.ad + ' ünitesine bölüm adı:', '') || '').trim().replace(/\s+/g, ' '); if (!ad) return; if (u.bolumler.indexOf(ad) >= 0) return durum('<p class="bad">Bu bölüm zaten var.</p>'); return islem(function () { return ekle('units_sections', [{ unit_name: u.ad, section_name: ad }]); }); }
        if (d.us != null) { var u2 = M.U[+d.us]; if (!confirm('"' + u2.ad + '" ünitesi, bölümleri, rapor metinleri ve ölçekleriyle silinsin mi? Öğretmenlerin girdiği notlar silinmez.')) return;
          return islem(async function () { var id = function (L) { return esle(L, u2.ad).map(function (x) { return x.id; }); }; await sil('activities', id(M.ac)); await sil('report_templates', id(M.rp)); await sil('units_sections', id(M.us)); }); }
        if (d.bs != null) { Y2 = yer(d.bs); if (!confirm('"' + Y2.s + '" bölümü, rapor metni ve ölçekleriyle silinsin mi?')) return;
          return islem(async function () { var id = function (L) { return esle(L, Y2.u, Y2.s).map(function (x) { return x.id; }); }; await sil('activities', id(M.ac)); await sil('report_templates', id(M.rp)); await sil('units_sections', id(M.us)); }); }
        if (d.rm != null) { acik[d.rm] = true; return ciz(); }
        if (d.rv != null) { delete acik[d.rv]; return ciz(); }
        if (d.rk != null) { Y2 = yer(d.rk); var metin = el.querySelector('[data-rt="' + d.rk + '"]').value.trim();
          return islem(async function () { await sil('report_templates', esle(M.rp, Y2.u, Y2.s).map(function (x) { return x.id; })); if (metin) await ekle('report_templates', [{ unit_name: Y2.u, section_name: Y2.s, report_text: metin }]); delete acik[d.rk]; }); }
      };
    }
    ciz();
  }
  /* ---------- FAZ 8: Etkinlik Ölçekleri (eski globalAddActivity "Ölçek Yükle" + openBranchDetail 'activities' ünite → bölüm → etkinlik → ölçek).
     Satırlar activities: teacher_id = yönetici, brans = branş; öğretmen/öğrenci mufredatSuz ile görür. ---------- */
  var OLCEK_TUR = [['1-4', 'Analitik rubrik (1-4)'], ['1-5', 'Bütüncül rubrik (1-5)'], ['1-3', '1-3 ölçek'], ['eh', 'Kontrol listesi (Evet/Hayır)'], ['var-yok', 'Kontrol listesi (Var/Yok)'], ['evet-hayir', 'Öz/akran değerlendirme (Evet/Kısmen/Hayır)']];
  function turAd(t) { var x = OLCEK_TUR.filter(function (k) { return k[0] === t; })[0]; return x ? x[1] : (t || '1-4'); }
  async function etkinlikOlcekPaneli(g, bid, el) {
    var A = ctx.BEN.id, BS = Y.bransliSorgu, SK = 'fen_eo_ub_' + bid + '_' + g, sec = {}, acikE = {}, duzen = null;
    try { sec = JSON.parse(sessionStorage.getItem(SK) || '{}') || {}; } catch (e) {}
    function damga(x) { return Object.assign({ teacher_id: A, brans: bid, grade: g }, x); }
    async function oku() {
      var r = await Promise.all([
        BS(function (k) { return c().from('units_sections').select(k).eq('teacher_id', A).eq('grade', g); }, 'id, unit_name, section_name'),
        BS(function (k) { return c().from('activities').select(k).eq('teacher_id', A).eq('grade', g); }, 'id, unit_name, section_name, activity_name, criteria, scale_type')
      ]);
      var benKok = Y.bransKok(F.dersBul(ctx.BEN.ders)), ok = function (x) { return x.brans ? Y.bransKok(x.brans) === Y.bransKok(bid) : benKok === Y.bransKok(bid); };
      var us = (hata(r[0]) || []).filter(ok), ac = (hata(r[1]) || []).filter(ok), U = [];
      us.forEach(function (x) {
        var u = String(x.unit_name || '').trim(), s = String(x.section_name || '').trim(); if (!u) return;
        var k = U.filter(function (y) { return y.ad === u; })[0]; if (!k) U.push(k = { ad: u, bolumler: [] });
        if (s && s !== 'Genel' && k.bolumler.indexOf(s) < 0) k.bolumler.push(s);
      });
      // ünitesi/bölümü silinmiş ama ölçeği kalmış satırlar da görünsün (silinebilsin)
      ac.forEach(function (a) {
        var k = U.filter(function (y) { return y.ad === a.unit_name; })[0]; if (!k) U.push(k = { ad: a.unit_name, bolumler: [], yok: true });
        if (a.section_name && k.bolumler.indexOf(a.section_name) < 0) k.bolumler.push(a.section_name);
      });
      return { U: U, ac: ac, bransYok: !!r[0].bransYok };
    }
    async function ciz(mesaj) {
      el.innerHTML = '<p class="mut">Okunuyor...</p>';
      var M; try { M = await oku(); } catch (e) { return hataYaz(el, e); }
      var say = function (u, s) { return M.ac.filter(function (a) { return a.unit_name === u && (s == null || a.section_name === s); }).length; };
      if (!M.U.length) { el.innerHTML = '<div class="note">' + g + '. sınıf için ünite yok. Önce <a href="' + esc(location.hash.replace(/\/olcek$/, '/unite')) + '">Üniteler / Bölümler</a> kartından üniteleri ekle (listeyi yapıştır).</div>'; return; }
      var uo = M.U.filter(function (u) { return u.ad === sec.u; })[0] || M.U[0]; sec.u = uo.ad;
      if (uo.bolumler.indexOf(sec.s) < 0) sec.s = uo.bolumler[0] || '';
      try { sessionStorage.setItem(SK, JSON.stringify(sec)); } catch (e) {}
      var ol = M.ac.filter(function (a) { return a.unit_name === sec.u && a.section_name === sec.s; }).sort(function (a, b) { return String(a.activity_name).localeCompare(String(b.activity_name), 'tr', { numeric: true }); });
      // FAZ 9: etkinlik gruplaması öğretmen ekranıyla aynı kural (O.taban: "Etkinlik - Alt" ilk iki parça; altOlcekler.kisa)
      var OG = F.ogretmen, G = [];
      ol.forEach(function (a) {
        var t = OG.taban(a.activity_name), gr = G.filter(function (x) { return x.ad === t; })[0]; if (!gr) G.push(gr = { ad: t, L: [] });
        var k = String(a.activity_name).slice(t.length).replace(/^[\s-]+/, '');
        gr.L.push(Object.assign({ kisa: k || turAd(a.scale_type) }, a));
      });
      var tabanlar = []; M.ac.forEach(function (a) { var t = OG.taban(a.activity_name); if (t && tabanlar.indexOf(t) < 0) tabanlar.push(t); });
      el.innerHTML = (M.bransYok ? '<div class="note">' + esc(BRANS_SQL) + ' Çalıştırana kadar ekleme yapılamaz.</div>' : '') +
        '<div class="grid2"><label>Ünite<select id="eU">' + M.U.map(function (u, ui) { return '<option' + (u.ad === sec.u ? ' selected' : '') + ' value="' + esc(u.ad) + '">' + esc(F.ogrenci.uniteAdi(u.ad, ui)) + ' (' + say(u.ad) + ' ölçek)' + (u.yok ? ' — ünite silinmiş' : '') + '</option>'; }).join('') + '</select></label>' +
        '<label>Bölüm<select id="eB">' + (uo.bolumler.length ? uo.bolumler.map(function (s, si) { return '<option' + (s === sec.s ? ' selected' : '') + ' value="' + esc(s) + '">' + esc(F.ogrenci.bolumAdi(s, si)) + ' (' + say(uo.ad, s) + ' ölçek)</option>'; }).join('') : '<option value="">(bölüm yok)</option>') + '</select></label></div>' +
        (sec.s ? '<h3 style="margin:14px 0 6px">' + esc(sec.s) + ' · ölçekler</h3>' +
          (G.length ? '<p class="mut" style="font-size:13px;margin:0 0 6px">Etkinliğe tıkla: ölçekleri ve ölçütleri açılır; ölçeği düzenleyip silebilir, etkinliğin adını değiştirebilir ya da etkinliği silebilirsin.</p>' +
            '<table class="t2 etk-tablo"><thead><tr><th style="text-align:left">Etkinlik</th><th style="text-align:left">Ölçekler</th><th></th></tr></thead><tbody>' + G.map(function (gr, gi) {
            var ac_ = !!acikE[gr.ad];
            return '<tr class="etk-satir" data-eg="' + gi + '" style="cursor:pointer;background:' + (ac_ ? '#f1f5f9' : '') + '"><td style="text-align:left"><span style="display:inline-block;width:16px">' + (ac_ ? '▾' : '▸') + '</span><b>' + esc(gr.ad) + '</b> <span class="mut">(' + gr.L.length + ' ölçek)</span></td>' +
              '<td style="text-align:left;font-size:13px">' + esc(gr.L.map(function (a) { return a.kisa; }).join(', ')) + '</td>' +
              '<td style="white-space:nowrap"><button class="btn x" type="button" data-ega="' + gi + '" style="padding:3px 10px">Adı</button> <button class="btn r" type="button" data-egs="' + gi + '" style="padding:3px 10px">Sil</button></td></tr>' +
              (ac_ ? '<tr><td colspan="3" style="text-align:left;background:#f8fafc;padding:8px 10px 10px 28px">' + gr.L.map(function (a) {
                var K = Array.isArray(a.criteria) ? a.criteria : [];
                if (String(duzen) === String(a.id)) return '<div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin:6px 0;background:#fff"><div class="grid2"><label>Ölçek adı (tam)<input id="eDA" value="' + esc(a.activity_name) + '"></label>' +
                  '<label>Tür<select id="eDT">' + OLCEK_TUR.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === (a.scale_type || '1-4') ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select></label></div>' +
                  '<label>Ölçütler (her satıra bir ölçüt)<textarea id="eDK" rows="' + Math.min(12, Math.max(4, K.length + 1)) + '" style="width:100%">' + esc(K.join('\n')) + '</textarea></label>' +
                  '<div class="btns"><button class="btn o" type="button" data-edk="' + esc(a.id) + '">Kaydet</button><button class="btn x" type="button" data-edv="1">Vazgeç</button></div></div>';
                return '<div style="border-bottom:1px solid #e2e8f0;padding:6px 0;display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap"><div style="flex:1;min-width:240px"><b>' + esc(a.kisa) + '</b> <span class="mut" style="font-size:13px">· ' + esc(turAd(a.scale_type)) + ' · ' + K.length + ' ölçüt</span>' +
                  '<ol style="margin:4px 0 0 18px;padding:0;font-size:13px">' + K.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ol></div>' +
                  '<span style="white-space:nowrap"><button class="btn x" type="button" data-ed="' + esc(a.id) + '" style="padding:3px 10px">Düzenle</button> <button class="btn r" type="button" data-esil="' + esc(a.id) + '" style="padding:3px 10px">Sil</button></span></div>';
              }).join('') + '</td></tr>' : '');
          }).join('') + '</tbody></table><div class="btns"><button class="btn r" type="button" id="eHS">Bu bölümün bütün ölçeklerini sil</button></div>' : '<p class="mut">Bu bölümde ölçek yok.</p>') +
          '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:12px"><b>Dosyadan ölçek yükle</b>' +
          '<p class="mut" style="font-size:13px;margin:4px 0">Excel (.xlsx): her ölçeğin başında "RUBRİK / KONTROL LİSTESİ / FORMU" başlığı, altında "Okul No - Adı Soyadı - ölçütler" satırı; ad "Sayfa - Başlık" olur. PDF: ölçek tablosu metinden okunur (puan başlığı 1-2-3-4, Evet/Hayır, Var/Yok, bütüncül anahtar); ad etkinlik adından ya da dosya adından gelir. Taranmış (metni olmayan) PDF okunamaz: Excel yükle ya da aşağıdan elle ekle. Aynı adlı ölçek yeniden eklenmez.</p>' +
          '<div class="grid2"><label>Dosyalar (.xlsx / .pdf)<input id="eF" type="file" accept=".xlsx,.pdf,application/pdf" multiple></label>' +
          '<label>Etkinlik adı (PDF için, isteğe bağlı)<input id="eE" list="eEL" placeholder="Boşsa dosya adı"></label><datalist id="eEL">' + tabanlar.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist></div>' +
          '<div class="btns"><button class="btn o" type="button" id="eY">Ölçekleri yükle</button></div></div>' +
          '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:12px"><b>Elle ölçek ekle</b>' +
          '<div class="grid2"><label>Etkinlik / ölçek adı<input id="eMA" placeholder="ör. Etkinlik 1.1 - Analitik Rubrik"></label><label>Tür<select id="eMT">' + OLCEK_TUR.map(function (k) { return '<option value="' + k[0] + '">' + esc(k[1]) + '</option>'; }).join('') + '</select></label></div>' +
          '<label>Ölçütler (her satıra bir ölçüt, en çok 40)<textarea id="eMK" rows="5" style="width:100%"></textarea></label><div class="btns"><button class="btn o" type="button" id="eME">Ekle</button></div></div>'
        : '<p class="mut">Bu ünitede bölüm yok; Üniteler / Bölümler kartından bölüm ekle.</p>') +
        '<div id="eD">' + (mesaj || '') + '</div>';
      function durum(h) { var d = $('eD'); if (d) d.innerHTML = h; }
      async function ekle(satirlar) {
        var var_ = ol.map(function (a) { return a.activity_name; }), yeni = satirlar.filter(function (x) { var y = var_.indexOf(x.activity_name) < 0; if (y) var_.push(x.activity_name); return y; });
        if (yeni.length) { var r = await c().from('activities').insert(yeni.map(function (x) { return damga(Object.assign({ unit_name: sec.u, section_name: sec.s }, x)); })); if (r.error && /brans/i.test(r.error.message || '')) throw new Error(BRANS_SQL); hata(r); }
        return yeni;
      }
      $('eU').onchange = function () { sec.u = this.value; sec.s = ''; ciz(); };
      $('eB').onchange = function () { sec.s = this.value; ciz(); };
      el.onclick = null; if (!sec.s) return;
      el.onclick = async function (e) {
        var t = e.target.closest && e.target.closest('[data-esil],[data-ed],[data-edk],[data-edv],[data-ega],[data-egs],[data-eg],#eHS'); if (!t) return;
        var d = t.dataset, UYARI = ' Öğretmenlerin girdiği notlar ölçek adına bağlıdır; ad değişince eski notlar bu ölçekte görünmez.';
        try {
          if (t.id === 'eHS') { if (!confirm('"' + sec.s + '" bölümündeki ' + ol.length + ' ölçek silinsin mi? Öğretmenlerin girdiği notlar silinmez.')) return; hata(await c().from('activities').delete().in('id', ol.map(function (a) { return a.id; })).eq('teacher_id', A)); return ciz('<p class="ok">' + ol.length + ' ölçek silindi.</p>'); }
          if (d.egs != null) { var gs = G[+d.egs]; if (!confirm('"' + gs.ad + '" etkinliği ve ' + gs.L.length + ' ölçeği silinsin mi? Öğretmenlerin girdiği notlar silinmez.')) return;
            hata(await c().from('activities').delete().in('id', gs.L.map(function (a) { return a.id; })).eq('teacher_id', A)); delete acikE[gs.ad]; return ciz('<p class="ok">Silindi: ' + esc(gs.ad) + ' (' + gs.L.length + ' ölçek)</p>'); }
          if (d.ega != null) { var ga = G[+d.ega], yeni = (prompt('Etkinliğin yeni adı.' + UYARI, ga.ad) || '').trim().replace(/\s+/g, ' ');
            if (!yeni || yeni === ga.ad) return;
            var adlar = ga.L.map(function (a) { return yeni + String(a.activity_name).slice(ga.ad.length); }), digerleri = ol.filter(function (x) { return ga.L.indexOf(x) < 0 && !ga.L.some(function (y) { return y.id === x.id; }); }).map(function (x) { return x.activity_name; });
            if (adlar.some(function (n) { return digerleri.indexOf(n) >= 0; })) return durum('<p class="bad">Bu adla bir etkinlik ölçeği zaten var.</p>');
            for (var i = 0; i < ga.L.length; i++) hata(await c().from('activities').update({ activity_name: adlar[i] }).eq('id', ga.L[i].id).eq('teacher_id', A));
            delete acikE[ga.ad]; acikE[F.ogretmen.taban(adlar[0])] = true; return ciz('<p class="ok">Etkinlik adı değişti: ' + esc(yeni) + '</p>'); }
          if (d.eg != null) { var gg = G[+d.eg]; if (acikE[gg.ad]) delete acikE[gg.ad]; else acikE[gg.ad] = true; return ciz(); }
          if (d.edv != null) { duzen = null; return ciz(); }
          if (d.ed != null) { duzen = d.ed; return ciz(); }
          var a = ol.filter(function (x) { return String(x.id) === String(d.esil || d.edk); })[0]; if (!a) return;
          if (d.esil) { if (!confirm('"' + a.activity_name + '" ölçeği silinsin mi? Öğretmenlerin girdiği notlar silinmez.')) return; hata(await c().from('activities').delete().eq('id', a.id).eq('teacher_id', A)); return ciz('<p class="ok">Silindi: ' + esc(a.activity_name) + '</p>'); }
          // ölçek düzenle: ad, tür, ölçütler
          var ad = $('eDA').value.trim().replace(/\s+/g, ' '), K = $('eDK').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 40), tur = $('eDT').value;
          if (!ad) return durum('<p class="bad">Ölçek adı boş olamaz.</p>'); if (!K.length) return durum('<p class="bad">En az bir ölçüt yaz.</p>');
          if (ad !== a.activity_name && ol.some(function (x) { return x.activity_name === ad; })) return durum('<p class="bad">Bu adla bir ölçek zaten var.</p>');
          if (ad !== a.activity_name && !confirm('Ölçeğin adı değişecek.' + UYARI + ' Devam edilsin mi?')) return;
          hata(await c().from('activities').update({ activity_name: ad, scale_type: tur, criteria: K }).eq('id', a.id).eq('teacher_id', A));
          duzen = null; acikE[F.ogretmen.taban(ad)] = true; ciz('<p class="ok">Kaydedildi: ' + esc(ad) + '</p>');
        } catch (x) { durum('<p class="bad">' + esc(x.message) + '</p>'); }
      };
      $('eME').onclick = async function () {
        var ad = $('eMA').value.trim().replace(/\s+/g, ' '), K = $('eMK').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 40);
        if (!ad) return durum('<p class="bad">Ölçek adı yaz.</p>'); if (!K.length) return durum('<p class="bad">En az bir ölçüt yaz.</p>');
        try { var y = await ekle([{ activity_name: ad, criteria: K, scale_type: $('eMT').value }]); ciz(y.length ? '<p class="ok">Eklendi: ' + esc(ad) + ' (' + K.length + ' ölçüt)</p>' : '<p class="bad">Bu adla bir ölçek zaten var.</p>'); }
        catch (x) { durum('<p class="bad">' + esc(x.message) + '</p>'); }
      };
      $('eY').onclick = async function () {
        var fs = Array.prototype.slice.call($('eF').files || []), etk = $('eE').value.trim().replace(/\s+/g, ' '), bt = this, rapor = [], toplam = [];
        if (!fs.length) return durum('<p class="bad">Dosya seç.</p>');
        bt.disabled = true;
        for (var i = 0; i < fs.length; i++) {
          var f = fs[i]; durum('<p class="mut">' + esc(f.name) + ' okunuyor... (' + (i + 1) + '/' + fs.length + ')</p>');
          try {
            var buf = await f.arrayBuffer(), satir;
            if (/\.pdf$/i.test(f.name)) {
              var R = await F.olcekPdf.oku(buf);
              if (!R.olcekler.length) throw new Error(R.metinVar ? 'PDF\'te ölçek tablosu tanınmadı.' : 'PDF\'te metin yok (taranmış).');
              var adlar = F.olcekPdf.adlar(R.olcekler, f.name.replace(/\.pdf$/i, '').trim(), etk);
              satir = R.olcekler.map(function (s, j) { return { activity_name: adlar[j], criteria: s.criteria, scale_type: s.scale_type }; });
            } else if (/\.xlsx$/i.test(f.name)) {
              var L = Y.olcekOku(await F.xlsx.oku(buf));
              if (!L.length) throw new Error('Ölçek bulunamadı (başlık ve "Okul No - Adı Soyadı" satırı yok).');
              satir = L.map(function (x) { return { activity_name: x.ad, criteria: x.criteria, scale_type: x.scale_type }; });
            } else throw new Error('Yalnız .xlsx ve .pdf.');
            var y = await ekle(satir); toplam = toplam.concat(y);
            rapor.push('<li class="ok">' + esc(f.name) + ': ' + y.length + ' ölçek eklendi' + (satir.length > y.length ? ' (' + (satir.length - y.length) + ' tanesi zaten vardı)' : '') + (y.length ? ' — ' + y.map(function (x) { return esc(x.activity_name) + ' (' + x.criteria.length + ' ölçüt, ' + esc(turAd(x.scale_type)) + ')'; }).join(', ') : '') + '</li>');
          } catch (x) { rapor.push('<li class="bad">' + esc(f.name) + ': ' + esc(x.message) + '</li>'); }
        }
        bt.disabled = false;
        ciz('<ul style="margin:8px 0">' + rapor.join('') + '</ul>' + (toplam.length ? '<p class="mut" style="font-size:13px">PDF\'ten okunan ölçütleri listeden kontrol et; yanlış okunduysa ölçeği silip elle ekle.</p>' : ''));
      };
    }
    ciz();
  }
  // Bir çerçeve dosyasının paneli: özet tablo, yükle/değiştir, indir
  function cercevePaneli(p, i) {
    var anahtar = 'cerceve/' + p.id;
    async function goster() {
      var el = $('bC' + i); if (!el) return;
      try {
        var buf = await F.depo.oku(anahtar);
        if (!buf) { el.innerHTML = '<span class="bad">Yüklenmemiş.</span> Günlük plan, yıllık plan, BEP ve DYK evrakı çerçeve olmadan üretilemez.'; $('bCI' + i).style.display = 'none'; return; }
        var sh = await F.xlsx.oku(buf), oz = Y.cerceveOzet(sh, F.gunlukUret.sayfaBul, F.cerceve.oku, F.cerceve.kazanimBol, p.siniflar).filter(function (x) { return x.sayfa; });
        $('bCI' + i).style.display = '';
        el.innerHTML = oz.length ? '<table class="t2" style="max-width:620px"><thead><tr><th>Sınıf</th><th style="text-align:left">Sayfa</th><th>Hafta</th><th>Tatil</th><th>Kazanım kodlu hafta</th></tr></thead><tbody>' +
          oz.map(function (x) { return '<tr><td>' + x.sinif + '</td><td style="text-align:left">' + esc(x.sayfa) + '</td><td>' + x.hafta + '</td><td>' + x.tatil + '</td><td>' + x.kazanimli + (x.hafta && x.kazanimli < x.hafta / 2 ? ' <span class="bad">(az)</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table>'
          : '<span class="bad">Yüklü dosyada ' + p.siniflar.join(', ') + '. sınıf sayfası bulunamadı.</span>';
      } catch (e) { hataYaz(el, e); }
    }
    goster();
    $('bCY' + i).onchange = async function () {
      var f = this.files[0], dd = $('bCD' + i); this.value = ''; if (!f) return; dd.textContent = 'Okunuyor...';
      try {
        var buf = await f.arrayBuffer(), sh = await F.xlsx.oku(buf), oz = Y.cerceveOzet(sh, F.gunlukUret.sayfaBul, F.cerceve.oku, F.cerceve.kazanimBol, p.siniflar);
        if (!oz.some(function (x) { return x.hafta; })) throw new Error(p.siniflar.join(', ') + '. sınıf sayfalarında hafta okunamadı. Doğru dosya mı?');
        if (!confirm(p.ad + ' çerçevesi bu dosyayla değiştirilsin mi?\n\n' + oz.filter(function (x) { return x.sayfa; }).map(function (x) { return x.sinif + '. sınıf: ' + x.hafta + ' hafta, ' + x.tatil + ' tatil'; }).join('\n'))) { dd.textContent = ''; return; }
        F.depo.uyari = ''; await F.depo.kaydet(anahtar, buf);
        dd.innerHTML = F.depo.uyari ? '<span class="bad">' + esc(F.depo.uyari) + '</span>' : '<span class="ok">Kaydedildi.</span>'; goster();
      } catch (e) { dd.innerHTML = '<span class="bad">' + esc(e.message) + '</span>'; }
    };
    $('bCI' + i).onclick = async function () {
      var buf = await F.depo.oku(anahtar); if (!buf) return;
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = p.ad.replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_').replace(/^_|_$/g, '') + '_cerceve.xlsx'; document.body.appendChild(a); a.click(); a.remove();
    };
  }
  root.FEN = Object.assign(root.FEN || {}, { yoneticiUI: { render: render, kartlar: kartlar } });
})(typeof window !== 'undefined' ? window : globalThis);