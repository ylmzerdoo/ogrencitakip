/* Değerler Eğitimi (FEN.degerler) — belirli gün ve haftalardan AYRI modül.
   Her okul değerleri aylara kendisi dağıtır (değer takvimi); her değer bir ay boyunca işlenir:
   haftalık etkinlikler, aylık uygulama raporu (okulların kullandığı tek sütunlu rapor tablosu), okuma metni + sorular + sözler,
   bir ay asılı kalacak pano (FEN.pano çizimleri). İçerik: degerler-icerik*.js (FEN.degerIcerik). Belge: toplanti.js blok modeli. */
(function (root) {
  var F = root.FEN = root.FEN || {};
  function T() { return F.toplanti; }
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
  function KU(s) { return String(s == null ? '' : s).toLocaleLowerCase('tr-TR'); }
  function bos(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var DERS_AYLARI = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6];

  /* Türkiye Yüzyılı Maarif Modeli'nin 20 değeri önce (saygı, sorumluluk, adalet çatı değerler), sonra okullarda yaygın işlenen değerler */
  var SIRA = ['saygi', 'sorumluluk', 'adalet', 'aile', 'caliskanlik', 'dostluk', 'duyarlilik', 'durustluk', 'estetik', 'mahremiyet', 'merhamet', 'mutevazilik',
    'ozgurluk', 'sabir', 'saglik', 'sevgi', 'tasarruf', 'temizlik', 'vatanseverlik', 'yardimseverlik',
    'ozdenetim', 'hosgoru', 'yardimlasma', 'vefa', 'nezaket', 'paylasma', 'empati', 'comertlik', 'misafir', 'azim', 'cesaret', 'isbirligi', 'baris', 'cevre', 'guven', 'kanaat'];
  var MAARIF = SIRA.slice(0, 20);
  /* öneri: okul değiştirebilir */
  var VARSAYILAN_TAKVIM = { 9: 'sorumluluk', 10: 'vatanseverlik', 11: 'saygi', 12: 'sevgi', 1: 'caliskanlik', 2: 'durustluk', 3: 'yardimseverlik', 4: 'adalet', 5: 'hosgoru', 6: 'dostluk' };

  function liste() { var I = F.degerIcerik || {}; return SIRA.filter(function (id) { return I[id]; }).map(function (id) { return Object.assign({ id: id, maarif: MAARIF.indexOf(id) >= 0 }, I[id]); }); }
  function bul(id) { var I = F.degerIcerik || {}; return I[id] ? Object.assign({ id: id, maarif: MAARIF.indexOf(id) >= 0 }, I[id]) : null; }
  function arNorm(s) { return KU(s).replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/\s+/g, ' ').trim(); }
  function ara(q) { var k = arNorm(q).split(' ').filter(Boolean); return liste().filter(function (d) { var m = arNorm(d.ad + ' ' + d.t); return k.every(function (s) { return m.indexOf(s) >= 0; }); }); }
  function basHarf(s) { return bos(s).split(' ').map(function (w) { return w ? UP(w.charAt(0)) + KU(w.slice(1)) : w; }).join(' '); }

  /* pano: değerin kendi sembolleri (pano-sembol konu kaydı; "<ad> değeri" adıyla aranır, belirli günlerle karışmaz) */
  function panoKaydet() {
    if (!F.panoSembol || !F.panoSembol.ekle || panoKaydet.ok) return; panoKaydet.ok = true;
    liste().forEach(function (d) { if (d.g) F.panoSembol.ekle(new RegExp(KU(d.ad) + ' değeri'), d.g[0], d.g[1], d.g[2], d.g[3]); });
  }

  /* takvim: {ay(1-12): id}; ders yılı sırası */
  function takvimDuz(t) { var o = {}; DERS_AYLARI.forEach(function (a) { var v = (t || {})[a]; if (v === '' || (v && bul(v))) o[a] = v; else o[a] = VARSAYILAN_TAKVIM[a] || ''; }); return o; }
  function ayDegeri(t, ay) { var id = takvimDuz(t)[ay]; return id ? bul(id) : null; }
  function degerAylari(t, id) { var T0 = takvimDuz(t); return DERS_AYLARI.filter(function (a) { return T0[a] === id; }); }

  /* haftalık etkinlik önerileri: 4 hafta × [{m, sec}] (sec = varsayılan işaretli) */
  function plan(d) {
    var e = d.e || [], ad = d.ad, h = d.h ? basHarf(d.h[0]) : '';
    function o(m, sec) { return m ? { m: m, sec: !!sec } : null; }
    return [
      [o(ad + ' değeri ile ilgili pano hazırlandı.', 1), o(ad + ' değerinin anlamı ve önemi sınıflarda konuşuldu.', 1), o(e[0])],
      [o(h ? '“' + h + '” adlı okuma metni okundu, tartışma soruları cevaplandı.' : '', 1), o(e[1], 1), o(e[2])],
      [o(e[3], 1), o(e[4]), o(ad + ' değeri ile ilgili atasözleri ve güzel sözler araştırılıp tartışıldı.')],
      [o(e[5], 1), o(ad + ' değeri ile ilgili resim, afiş ya da kompozisyon çalışması yapıldı.', 1), o('Ay boyunca yapılan etkinlikler değerlendirildi; öğrenciler ' + KU(ad) + ' değeriyle ilgili duygu ve düşüncelerini paylaştı.')]
    ].map(function (w) { return w.filter(Boolean); });
  }
  var DUZEN = { iki: [[0, 1], [2, 3]], dort: [[0], [1], [2], [3]], tek: [[0, 1, 2, 3]] };
  function haftaYaz(g) { return g.length === 1 ? (g[0] + 1) + '. HAFTA' : (g[0] + 1) + '.-' + (g[g.length - 1] + 1) + '. HAFTA'; }
  function bloklarSay(duzen) { return (DUZEN[duzen] || DUZEN.iki).length; }
  function varsayilanKazanim(d, i) { var k = d.k || []; return k.length ? k[i % k.length] : ''; }
  function varsayilanDeg(d, i, n) {
    if (!i) return d.d || '';
    if (i === n - 1) return 'Etkinlik sürecinde öğrencilere ' + KU(d.ad) + ' değeri kavratıldı; yapılan çalışmalarla değer pekiştirildi.';
    return KU(d.ad).charAt(0).toLocaleUpperCase('tr-TR') + KU(d.ad).slice(1) + ' değerini pekiştirici görsel ve uygulamalı çalışmalar yapıldı.';
  }

  /* ---------- rapor (Word/PDF blokları) ----------
     D: {okul, yil, ogretmen, brans, mudur, ay (1-12), siniflar, duzen, haftalar:[[metin]×4], kazanimlar:[], degerlendirmeler:[]} */
  function raporBloklar(d, D) {
    D = D || {}; var P = T().P, H = T().H, G = T().SAYFA.icGen, B = [], eksik = [];
    [['okul', 'Okul adı'], ['yil', 'Eğitim-öğretim yılı'], ['ogretmen', 'Öğretmen adı'], ['mudur', 'Okul müdürü'], ['siniflar', 'Uygulanan sınıflar']].forEach(function (k) { if (!bos(D[k[0]])) eksik.push(k[1]); });
    if (!d) eksik.push('Değer'); if (!D.ay) eksik.push('Ay');
    var gruplar = DUZEN[D.duzen] || DUZEN.iki, HF = D.haftalar || [];
    gruplar.forEach(function (g, i) { var n = 0; g.forEach(function (w) { n += (HF[w] || []).filter(function (s) { return bos(s); }).length; }); if (!n) eksik.push(haftaYaz(g).toLocaleLowerCase('tr-TR') + ' etkinliği'); });
    if (eksik.length) return { bloklar: [], eksik: eksik };
    var degU = UP(d.ad), ayU = UP(AYLAR[D.ay - 1]);
    function lp(et, val, o) { var p = P(val || '', Object.assign({ hiza: 'sol', boy: 12 }, o || {})); p.parca.unshift({ m: et + ' ', b: true }); return p; }
    gruplar.forEach(function (g, i) {
      var et = []; g.forEach(function (w) { (HF[w] || []).map(bos).filter(Boolean).forEach(function (s) { et.push(s); }); });
      B.push(P(bos(D.yil) + ' EĞİTİM ÖĞRETİM YILI', { hiza: 'orta', b: true, boy: 12, once: i ? 24 : 0, birlikte: true }));
      B.push(P(UP(D.okul) + ' DEĞERLER EĞİTİMİ RAPORU', { hiza: 'orta', b: true, boy: 12, sonra: 8, birlikte: true }));
      var sat = [
        { h: [H(P(degU + ' DEĞERİ İLE İLGİLİ ETKİNLİK UYGULAMA RAPORU', { hiza: 'orta', b: true, boy: 14, once: 4, sonra: 4 }), { dolgu: 'DEEAF6' })] },
        { h: [H(lp('İLGİLİ DEĞER:', degU, { once: 3, sonra: 3 }))] },
        { h: [H(lp('İLGİLİ KAZANIM:', bos((D.kazanimlar || [])[i]), { once: 3, sonra: 3 }))] },
        { h: [H(lp('İLGİLİ AY VE HAFTA:', ayU + ' / ' + haftaYaz(g), { once: 3, sonra: 3 }))] },
        { h: [H(lp('UYGULANAN SINIF:', bos(D.siniflar), { once: 3, sonra: 3 }))] },
        { h: [H(lp('UYGULAYAN ÖĞRETMEN VE BRANŞI:', bos(D.ogretmen) + (bos(D.brans) ? ' - ' + bos(D.brans) + ' Öğretmeni' : ''), { once: 3, sonra: 3 }))] },
        { h: [H([P('ETKİNLİK AÇIKLAMASI:', { hiza: 'sol', b: true, boy: 12, once: 3, sonra: 2 })].concat(et.map(function (s, j) { return P(s, { hiza: 'iki', boy: 12, asili: { no: (j + 1) + '.', gen: 18 }, sonra: j === et.length - 1 ? 4 : 1 }); })))] },
        { h: [H(lp('ETKİNLİK DEĞERLENDİRMESİ:', bos((D.degerlendirmeler || [])[i]), { hiza: 'iki', once: 3, sonra: 4 }))] }
      ];
      B.push({ t: 'tablo', gen: [G], kenar: true, sonra: 6, satirlar: sat });
    });
    var brans = bos(D.brans) ? bos(D.brans) + ' Öğretmeni' : 'Öğretmen';
    var imza = { t: 'tablo', gen: [G / 2, G / 2], kenar: false, once: 18, satirlar: [{ h: [H([P('', { once: 10 }), P(bos(D.ogretmen), { hiza: 'orta' }), P(brans, { hiza: 'orta', b: true })]), H([P(bos(D.tarih) ? T().tarihYaz(D.tarih) : '', { hiza: 'orta', once: 0 }), P(bos(D.mudur), { hiza: 'orta', once: 10 }), P('Okul Müdürü', { hiza: 'orta', b: true })])] }] };
    B = B.concat(T().butun([P('', { once: 6 }), imza]));
    return { bloklar: B, eksik: [] };
  }

  /* ---------- etkinlik belgesi: okuma metni + sorular + sözler (+ pano resimleri) ---------- */
  function metinBloklar(d, D) {
    D = D || {}; var P = T().P, B = [];
    var ayY = D.ay ? AYLAR[D.ay - 1] : '';
    B.push(P(UP(D.okul || ''), { hiza: 'orta', b: true, boy: 11 }));
    B.push(P('DEĞERLER EĞİTİMİ' + (ayY ? ' – ' + UP(ayY) + ' AYI' : ''), { hiza: 'orta', b: true, boy: 12, sonra: 2 }));
    B.push(P(UP(d.ad), { hiza: 'orta', b: true, boy: 22, sonra: 8 }));
    B.push(P(d.t, { hiza: 'iki', boy: 12, ilk: 0, sonra: 12 }));
    if (d.h) {
      B.push(P(d.h[0], { hiza: 'orta', b: true, boy: 14, once: 4, sonra: 8, birlikte: true }));
      String(d.h[1]).split(/\n\s*\n/).map(bos).filter(Boolean).forEach(function (s) { B.push(P(s, { ilk: 35.4, sonra: 6, boy: 12 })); });
    }
    if (d.q && d.q.length) {
      B.push(P('DÜŞÜNELİM, TARTIŞALIM', { hiza: 'sol', b: true, boy: 12, once: 12, sonra: 6, birlikte: true }));
      d.q.forEach(function (q, i) { B.push(P(q, { asili: { no: (i + 1) + '.', gen: 18 }, boy: 12, sonra: 2, birlikte: true })); B.push(P('…………………………………………………………………………………………………………………', { hiza: 'sol', sol: 18, boy: 12, sonra: 8 })); });
    }
    if (d.z && d.z.length) {
      B.push(P('ATASÖZLERİ VE GÜZEL SÖZLER', { hiza: 'sol', b: true, boy: 12, once: 10, sonra: 6, birlikte: true }));
      d.z.forEach(function (z) { B.push(P('• ' + z.replace(/\s+—\s+/, ' (') + (/\s—\s/.test(z) ? ')' : ''), { hiza: 'sol', sol: 12, boy: 12, sonra: 3 })); });
    }
    if (D.panoResim && D.panoResim.length) {
      var yon = null;
      D.panoResim.forEach(function (r, i) {
        var dk = !!r.dikey, rb = { t: 'resim', veri: r.veri, gen: r.gen || (dk ? 470 : 750), yuk: r.yuk || (dk ? 712 : 495), yeniSayfa: true };
        if (yon !== dk) { rb.bolum = dk ? 'dikey' : 'yatay'; yon = dk; }
        B.push(rb);
      });
    }
    return { bloklar: B, eksik: D.okul ? [] : ['Okul adı'] };
  }

  /* pano yazısı → kartlar (boş satırla ayrılır; " / " satır kırar; sondaki " — Kaynak" ayrı) */
  function panoKartlar(metin) {
    return String(metin || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (kart) {
      var kim = '', m = /\s[—–-]\s([^—–\n]{3,60})$/.exec(kart); if (m && /[A-ZÇĞİÖŞÜ]{3,}|Atasözü|Söz/.test(m[1])) { kim = bos(m[1]); kart = kart.slice(0, m.index); }
      return { sat: kart.split(/\s\/\s|\n/).map(bos).filter(Boolean), kim: kim };
    });
  }
  function panoMetni(d) { return [d.s].concat(d.p || []).concat(d.z || []).filter(Boolean).join('\n\n'); }
  function panoGirdi(d, D) {
    panoKaydet();
    var K = panoKartlar(D.pano != null ? D.pano : panoMetni(d)), ay = D.panoAyar || {}, slogan = '';
    var p = { afis: ay.afis !== false, harf: ay.harf !== false, sembol: ay.sembol !== false, soz: ay.soz !== false, sus: ay.sus !== false };
    if (p.afis && K[0] && !K[0].kim && K[0].sat.join(' ').length <= 80) { slogan = K[0].sat.join(' '); K = K.slice(1); }
    return { ad: d.ad + ' değeri', baslik: UP(d.ad), tarih: D.ay ? UP(AYLAR[D.ay - 1]) + ' AYININ DEĞERİ' : 'AYIN DEĞERİ', slogan: slogan, okul: D.okul || '',
      kartlar: K, zemin: ay.zemin || 'oto', duzen: ay.duzen || 'oto', parca: p, tohum: SIRA.indexOf(d.id) + 101, gorseller: D.gorseller || [] };
  }

  /* ---------- ekran ---------- */
  var app, S, BEN, OPT = {}, KEY = 'fen_deger_v1';
  function $(id) { return document.getElementById(id); }
  function hafiza() { try { return JSON.parse(localStorage.getItem((root.FEN_TEST ? 'test_' : '') + KEY)) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem((root.FEN_TEST ? 'test_' : '') + KEY, JSON.stringify(h)); } catch (e) {} }
  function bugunAy() { return new Date().getMonth() + 1; }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function ben() { var b = (S && S.bilgi) || {}; return { okul: b.okul || (BEN && BEN.okul) || '', yil: b.yil || (BEN && BEN.yil) || '', mudur: b.mudur || (BEN && BEN.mudur) || '', ogretmen: b.ogretmen || (BEN && BEN.ogretmen) || '', brans: (BEN && BEN.ders) || b.ders || '' }; }
  function indirBayt(b, ad) { var u = URL.createObjectURL(new Blob([b])), a = document.createElement('a'); a.href = u; a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function ayOpt(sec) { return DERS_AYLARI.map(function (a) { return '<option value="' + a + '"' + (+sec === a ? ' selected' : '') + '>' + AYLAR[a - 1] + '</option>'; }).join(''); }

  function render(el, ctx, args, opt) {
    app = el; S = ctx.S; BEN = ctx.BEN; OPT = opt || {}; panoKaydet();
    if (args[0]) return degerEkrani(bul(args[0]));
    return listeEkrani();
  }

  function listeEkrani() {
    var h = hafiza(), tk = takvimDuz(h.takvim), ay = bugunAy(), buAy = DERS_AYLARI.indexOf(ay) >= 0 ? ayDegeri(h.takvim, ay) : null;
    var q0 = sessionStorage.getItem('fen_deger_ara') || '';
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak">← Evrak</a></div><h1>Değerler Eğitimi</h1>' +
      (buAy ? '<a class="deger-buay" href="#/evrak/degerler/' + buAy.id + '"><span class="dg-et">' + esc(AYLAR[ay - 1]) + ' ayının değeri</span><b>' + esc(buAy.ad) + '</b><span class="dg-t">' + esc(buAy.t) + '</span></a>' : '') +
      '<details class="panel deger-takvim"' + (h.takvim ? '' : ' open') + '><summary><b>Okulumuzun değer takvimi</b> <span class="mut">(her okul kendi aylarını seçer)</span></summary>' +
      '<div class="dg-takvim">' + DERS_AYLARI.map(function (a) {
        return '<label>' + AYLAR[a - 1] + '<select data-ay="' + a + '"><option value="">—</option>' + liste().map(function (d) { return '<option value="' + d.id + '"' + (tk[a] === d.id ? ' selected' : '') + '>' + esc(d.ad) + '</option>'; }).join('') + '</select></label>';
      }).join('') + '</div><div class="btns"><button type="button" class="btn" id="dgTK">Takvimi kaydet</button><button type="button" class="btn x" id="dgTV">Önerilen takvime dön</button></div><div id="dgTS"></div></details>' +
      '<div class="bg-ara"><input id="dgAra" type="search" placeholder="Değer ara… (' + liste().length + ' değer)" autocomplete="off" value="' + esc(q0) + '"></div><div id="dgL"></div>';
    function ciz() {
      var q = $('dgAra').value.trim(); sessionStorage.setItem('fen_deger_ara', q);
      var L = q ? ara(q) : liste(), T0 = takvimDuz(hafiza().takvim);
      function kart(d) { var aylar = DERS_AYLARI.filter(function (a) { return T0[a] === d.id; }).map(function (a) { return AYLAR[a - 1]; });
        return '<a class="tile" href="#/evrak/degerler/' + d.id + '">' + esc(d.ad) + (aylar.length ? '<small class="etiket kalici">' + esc(aylar.join(', ')) + '</small>' : '') + '</a>'; }
      $('dgL').innerHTML = L.length ? (q ? '<div class="tiles">' + L.map(kart).join('') + '</div>' :
        '<h2 class="bg-bas">Maarif Modeli değerleri</h2><div class="tiles">' + L.filter(function (d) { return d.maarif; }).map(kart).join('') + '</div>' +
        '<h2 class="bg-bas">Diğer değerler</h2><div class="tiles">' + L.filter(function (d) { return !d.maarif; }).map(kart).join('') + '</div>') : '<p class="mut">Bulunamadı.</p>';
    }
    $('dgAra').oninput = ciz; ciz();
    function takvimOku() { var o = {}; app.querySelectorAll('[data-ay]').forEach(function (s) { o[s.getAttribute('data-ay')] = s.value; }); return o; }
    $('dgTK').onclick = function () { var h2 = hafiza(); h2.takvim = takvimOku(); hafizaYaz(h2); $('dgTS').innerHTML = '<p class="ok">Takvim kaydedildi.</p>'; ciz(); };
    $('dgTV').onclick = function () { var h2 = hafiza(); delete h2.takvim; hafizaYaz(h2); listeEkrani(); };
  }

  function degerEkrani(d) {
    if (!d) { location.hash = '#/evrak/degerler'; return; }
    var h = hafiza(), k = (h.d || {})[d.id] || {}, B0 = ben();
    var ayV = k.ay || degerAylari(h.takvim, d.id)[0] || (DERS_AYLARI.indexOf(bugunAy()) >= 0 ? bugunAy() : 9);
    var subeL = (OPT.subeler ? OPT.subeler() : []).filter(Boolean), secS = k.siniflar || subeL.slice();
    var PL = plan(d), duzen = k.duzen || 'iki', pAy = k.panoAyar || {}, GOR = [];
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/evrak/degerler">← Değerler Eğitimi</a></div>' +
      '<h1>' + esc(d.ad) + '</h1><p class="deger-tanim">' + esc(d.t) + '</p>' +
      '<section class="panel"><div class="grid2"><label>Ay <select id="dgAy">' + ayOpt(ayV) + '</select></label>' +
      '<label>Rapor düzeni <select id="dgDz">' + [['iki', '2 tablo: 1.-2. ve 3.-4. hafta'], ['dort', '4 tablo: her hafta ayrı'], ['tek', '1 tablo: bütün ay']].map(function (o) { return '<option value="' + o[0] + '"' + (duzen === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<fieldset class="bg-parca"><legend>Uygulanan sınıflar</legend><div id="dgSb">' + subeL.map(function (s) { return '<label class="sat"><input type="checkbox" data-sb="' + esc(s) + '"' + (secS.indexOf(s) >= 0 ? ' checked' : '') + '> ' + esc(s) + '</label>'; }).join('') + '</div>' +
      '<label>Başka sınıf (isteğe bağlı) <input id="dgSbE" value="' + esc(k.sinifEk || '') + '" placeholder="örn. 6/C"></label></fieldset></section>' +
      '<section class="panel"><h2 style="margin-top:0">Haftalık etkinlikler</h2><div class="dg-haftalar">' + PL.map(function (w, i) {
        var kayit = (k.haftalar || [])[i];
        return '<div class="dg-hafta" data-h="' + i + '"><h3>' + (i + 1) + '. hafta</h3>' + w.map(function (o, j) {
          var sec = kayit ? kayit.sec.indexOf(j) >= 0 : o.sec;
          return '<label class="dg-et"><input type="checkbox" data-o="' + j + '"' + (sec ? ' checked' : '') + '> <span>' + esc(o.m) + '</span></label>'; }).join('') +
          '<label class="dg-kendi">Kendi etkinliğin (her satıra bir tane) <textarea rows="2" data-kendi>' + esc(kayit ? kayit.kendi || '' : '') + '</textarea></label></div>';
      }).join('') + '</div></section>' +
      '<section class="panel"><h2 style="margin-top:0">Kazanım ve değerlendirme</h2><div id="dgKD"></div></section>' +
      '<section class="panel"><div class="btns"><button class="btn o" type="button" id="dgRK">' + (F.belgeler ? 'Raporu kaydet' : 'Raporu indir') + '</button></div><div id="dgRS"></div></section>' +
      '<section class="panel"><h2 style="margin-top:0">Okuma metni ve sözler</h2>' +
      (d.h ? '<details class="dg-metin"><summary><b>' + esc(d.h[0]) + '</b> <span class="mut">(okuma metni ve ' + (d.q || []).length + ' soru)</span></summary>' + String(d.h[1]).split(/\n\s*\n/).map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') +
        '<ol>' + (d.q || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></details>' : '') +
      '<ul class="dg-soz">' + (d.z || []).map(function (z) { return '<li>' + esc(z) + '</li>'; }).join('') + '</ul></section>' +
      '<section class="panel"><h2 style="margin-top:0">Pano (bir ay asılı kalır)</h2>' +
      '<div class="bg-parca">' + [['afis', 'Afiş'], ['harf', 'Harf kartları'], ['sembol', 'Büyük semboller'], ['soz', 'Söz kartları'], ['sus', 'Kesme süsleri']].map(function (p) {
        return '<label class="sat"><input type="checkbox" data-pano="' + p[0] + '"' + (pAy[p[0]] !== false ? ' checked' : '') + '> ' + p[1] + '</label>'; }).join('') + '</div>' +
      '<label class="bg-ss">Zemin <select id="dgZ">' + [['oto', 'Değere göre'], ['acik', 'Açık'], ['renkli', 'Renkli'], ['koyu', 'Koyu']].map(function (z) { return '<option value="' + z[0] + '"' + ((pAy.zemin || 'oto') === z[0] ? ' selected' : '') + '>' + z[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="bg-ss">Afiş düzeni <select id="dgAD">' + [['oto', 'Değere göre'], ['kahraman', 'Büyük sembol'], ['flama', 'Bayrakçıklı'], ['serit', 'Kurdeleli'], ['cerceve', 'Çerçeveli']].map(function (z) { return '<option value="' + z[0] + '"' + ((pAy.duzen || 'oto') === z[0] ? ' selected' : '') + '>' + z[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Pano yazıları (ilk kısa yazı afişin sloganı; her kart ayrı sayfa, aralarda boş satır) <textarea id="dgP" rows="6">' + esc(k.pano != null ? k.pano : panoMetni(d)) + '</textarea></label>' +
      '<label>Kendi görselini ekle (JPG, PNG) <input type="file" id="dgG" accept="image/jpeg,image/png,image/webp" multiple></label><ul id="dgGL" class="bg-gorsel"></ul>' +
      '<div id="dgOn" class="pano-onizleme"></div>' +
      '<fieldset class="bg-parca"><legend>Belgede olsun</legend><label class="sat"><input type="checkbox" id="dgPM"' + (k.metin === false ? '' : ' checked') + '> Okuma metni, sorular ve sözler</label><label class="sat"><input type="checkbox" id="dgPP"' + (k.panoVar === false ? '' : ' checked') + '> Pano</label></fieldset>' +
      '<div class="btns"><button class="btn o" type="button" id="dgPK">' + (F.belgeler ? 'Etkinlik ve pano belgesini kaydet' : 'Etkinlik ve pano belgesini indir') + '</button></div><div id="dgPS"></div></section>' +
      (F.belgeler ? '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>' : '');

    function kdCiz() {
      var n = bloklarSay($('dgDz').value), g = DUZEN[$('dgDz').value] || DUZEN.iki, eskiK = Array.prototype.map.call(app.querySelectorAll('[data-kz]'), function (x) { return x.value; }), eskiD = Array.prototype.map.call(app.querySelectorAll('[data-dg]'), function (x) { return x.value; });
      var kz = eskiK.length ? eskiK : (k.kazanimlar || []), dg = eskiD.length ? eskiD : (k.degerlendirmeler || []);
      $('dgKD').innerHTML = g.map(function (gr, i) {
        var kv = kz[i] != null && (eskiK.length || (k.duzen || 'iki') === $('dgDz').value) ? kz[i] : varsayilanKazanim(d, i), dv = dg[i] != null && (eskiD.length || (k.duzen || 'iki') === $('dgDz').value) ? dg[i] : varsayilanDeg(d, i, n);
        return '<div class="dg-blok"><h3>' + esc(haftaYaz(gr).replace('HAFTA', 'hafta')) + '</h3><label>İlgili kazanım <input list="dgKL" data-kz value="' + esc(kv) + '"></label>' +
          '<label>Etkinlik değerlendirmesi <textarea rows="2" data-dg>' + esc(dv) + '</textarea></label></div>';
      }).join('') + '<datalist id="dgKL">' + (d.k || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
    }
    kdCiz();
    $('dgDz').onchange = function () { app.querySelectorAll('[data-kz],[data-dg]').forEach(function (x) { x.remove(); }); kdCiz(); };

    function haftalarOku() {
      return Array.prototype.map.call(app.querySelectorAll('.dg-hafta'), function (hd, i) {
        var sec = [], m = [];
        hd.querySelectorAll('[data-o]').forEach(function (c) { if (c.checked) { sec.push(+c.getAttribute('data-o')); m.push(PL[i][+c.getAttribute('data-o')].m); } });
        var kendi = hd.querySelector('[data-kendi]').value;
        kendi.split('\n').map(bos).filter(Boolean).forEach(function (s) { m.push(/[.!?…]$/.test(s) ? s : s + '.'); });
        return { sec: sec, kendi: kendi, m: m };
      });
    }
    function sinifOku() { var L = []; app.querySelectorAll('[data-sb]').forEach(function (c) { if (c.checked) L.push(c.getAttribute('data-sb')); }); return L; }
    function sinifYaz(L, ek) { var a = L.concat(bos(ek) ? bos(ek).split(/\s*[,;]\s*/) : []).filter(Boolean); return a.map(function (s) { return s.replace('/', ''); }).join(' - '); }
    function panoAyarOku() { var o = { zemin: $('dgZ').value, duzen: $('dgAD').value }; app.querySelectorAll('[data-pano]').forEach(function (c) { o[c.getAttribute('data-pano')] = c.checked; }); return o; }
    function kaydetHafiza() {
      var h2 = hafiza(); h2.d = h2.d || {};
      h2.d[d.id] = { ay: +$('dgAy').value, duzen: $('dgDz').value, siniflar: sinifOku(), sinifEk: $('dgSbE').value, haftalar: haftalarOku().map(function (x) { return { sec: x.sec, kendi: x.kendi }; }),
        kazanimlar: Array.prototype.map.call(app.querySelectorAll('[data-kz]'), function (x) { return x.value; }), degerlendirmeler: Array.prototype.map.call(app.querySelectorAll('[data-dg]'), function (x) { return x.value; }),
        pano: $('dgP').value, panoAyar: panoAyarOku(), metin: $('dgPM').checked, panoVar: $('dgPP').checked };
      hafizaYaz(h2);
    }
    function liste2() { if (F.belgeler && F.belgeler.kutu && $('evBel')) F.belgeler.kutu($('evBel'), function (x) { return x.aile === 'deger' && String(x.sablonAd || '').indexOf('deger-' + d.id) === 0; }, ''); }
    liste2();

    var onZ = null;
    function onizle() {
      clearTimeout(onZ);
      onZ = setTimeout(function () {
        if (!F.pano || !$('dgOn')) return;
        var L = F.pano.svgler(panoGirdi(d, { pano: $('dgP').value, panoAyar: panoAyarOku(), okul: B0.okul, ay: +$('dgAy').value }));
        $('dgOn').innerHTML = L.map(function (x) { return '<div class="pano-kucuk' + (x.dikey ? ' dikey' : '') + '">' + x.svg.replace(/ width="\d+" height="\d+"/, '') + '</div>'; }).join('') +
          GOR.map(function (g) { return '<div class="pano-kucuk gorsel"><img alt="" src="' + g.url + '"></div>'; }).join('');
      }, 250);
    }
    function gorselListe() { $('dgGL').innerHTML = GOR.map(function (g, i) { return '<li><span>' + esc(g.ad) + '</span><button type="button" class="btn x" data-gsil="' + i + '" aria-label="Görseli kaldır">✕</button></li>'; }).join(''); onizle(); }
    $('dgG').onchange = function () { Array.prototype.forEach.call(this.files || [], function (f) { if (/^image\//.test(f.type) && f.size <= 15e6) GOR.push({ ad: f.name, dosya: f, url: URL.createObjectURL(f) }); }); this.value = ''; gorselListe(); };
    $('dgGL').onclick = function (e) { var b = e.target.closest('[data-gsil]'); if (!b) return; var g = GOR.splice(+b.getAttribute('data-gsil'), 1)[0]; if (g) URL.revokeObjectURL(g.url); gorselListe(); };
    $('dgP').oninput = onizle; $('dgZ').onchange = onizle; $('dgAD').onchange = onizle; $('dgAy').onchange = onizle; app.querySelectorAll('[data-pano]').forEach(function (c) { c.onchange = onizle; });
    onizle();

    async function kaydet(R, ad, son, btn) {
      if (R.eksik.length) { son.innerHTML = '<p class="bad">Doldur: ' + esc(R.eksik.join(', ')) + '</p>'; return; }
      btn.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
        var word = await T().wordYaz(R.bloklar), pdf = null;
        try { pdf = F.toplantiPdf ? (await F.toplantiPdf.yaz(R.bloklar)).bayt : null; } catch (e) { pdf = null; }
        if (F.belgeler) {
          var u = await F.belgeler.uretilen({ aile: 'deger', sablonAd: 'deger-' + d.id + '-' + R.tur, ad: ad, dosyaAdi: ad + '.docx', ay: AYLAR[+$('dgAy').value - 1], pdfBayt: pdf || undefined }, word);
          son.innerHTML = u ? '<p class="bad">' + (F.belgeler.uyariHtml ? F.belgeler.uyariHtml(u) : esc(u)) + '</p>' : '<p class="ok">Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.</p>';
          liste2();
        } else { indirBayt(word, ad + '.docx'); if (pdf) indirBayt(pdf, ad + '.pdf'); son.innerHTML = '<p class="ok">İndirildi.</p>'; }
      } catch (e) { son.innerHTML = '<p class="bad">Oluşturulamadı: ' + esc(e.message) + '</p>'; } finally { btn.disabled = false; }
    }
    function raporD() {
      var b = ben(); return Object.assign({}, b, { ay: +$('dgAy').value, duzen: $('dgDz').value, siniflar: sinifYaz(sinifOku(), $('dgSbE').value), haftalar: haftalarOku().map(function (x) { return x.m; }),
        kazanimlar: Array.prototype.map.call(app.querySelectorAll('[data-kz]'), function (x) { return x.value; }), degerlendirmeler: Array.prototype.map.call(app.querySelectorAll('[data-dg]'), function (x) { return x.value; }) });
    }
    $('dgRK').onclick = function () {
      kaydetHafiza(); var R = raporBloklar(d, raporD()); R.tur = 'rapor';
      kaydet(R, AYLAR[+$('dgAy').value - 1] + ' ' + d.ad + ' Değeri Raporu', $('dgRS'), this);
    };
    $('dgPK').onclick = async function () {
      kaydetHafiza(); var b = this, son = $('dgPS'), D = Object.assign({}, ben(), { ay: +$('dgAy').value, pano: $('dgP').value, panoAyar: panoAyarOku() });
      if (!$('dgPM').checked && !$('dgPP').checked) { son.innerHTML = '<p class="bad">En az bir bölüm seç.</p>'; return; }
      try {
        if ($('dgPP').checked && F.pano) { b.disabled = true; son.innerHTML = '<p class="mut">Pano çiziliyor...</p>'; D.gorseller = GOR.map(function (g) { return g.dosya; }); D.panoResim = await F.pano.resimler(panoGirdi(d, D)); }
      } catch (e) { son.innerHTML = '<p class="bad">Pano çizilemedi: ' + esc(e.message) + '</p>'; b.disabled = false; return; }
      b.disabled = false;
      var R = metinBloklar(d, D);
      if (!$('dgPM').checked) { R.bloklar = R.bloklar.filter(function (x) { return x.t === 'resim'; }); if (R.bloklar[0]) R.bloklar[0].yeniSayfa = false; }
      else if (R.bloklar.length && D.panoResim) { /* metin dikey, pano kendi bölümünde */ }
      R.tur = 'etkinlik';
      kaydet(R, AYLAR[+$('dgAy').value - 1] + ' ' + d.ad + ' Değeri Etkinlik ve Pano', son, b);
    };
  }

  panoKaydet();
  F.degerler = { SIRA: SIRA, MAARIF: MAARIF, VARSAYILAN_TAKVIM: VARSAYILAN_TAKVIM, liste: liste, bul: bul, ara: ara, plan: plan, takvimDuz: takvimDuz, ayDegeri: ayDegeri, degerAylari: degerAylari,
    raporBloklar: raporBloklar, metinBloklar: metinBloklar, panoGirdi: panoGirdi, panoKartlar: panoKartlar, panoMetni: panoMetni, haftaYaz: haftaYaz, render: render, DUZEN: DUZEN };
})(typeof window !== 'undefined' ? window : globalThis);
