/* Yıl sonu evrakı (FEN.yilSonu): ders kesim raporu, yazılı kâğıtları teslim tutanağı, yaz tatili dilekçesi.
   Belgeler toplanti.js blok modeliyle koddan kurulur (Word + PDF). Ekran: #/evrak/yilsonu[/kesim|yazili|yaz].
   Yazılı sayıları: Ders İçi Katılım ekranına yapıştırılan e-okul notlarından; o şubede 1. ve 2. sınavı dolu olan öğrenci sayısı
   (say → sayimYaz, kişisel kayıt 'ayar/yazili.json', anahtar yıl|şube|ders|dönem). Not girilmemiş (boş, G) öğrenci sayılmaz. */
(function (root) {
  var F = root.FEN = root.FEN || {};
  function T() { return F.toplanti; }
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
  function bos(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var DERS_AD = { fen: 'Fen Bilimleri', turkce: 'Türkçe', mat: 'Matematik', sosyal: 'Sosyal Bilgiler', ingilizce: 'İngilizce', din: 'Din Kültürü ve Ahlak Bilgisi', inkilap: 'T.C. İnkılap Tarihi ve Atatürkçülük' };
  var TUR = { kesim: 'Ders Kesim Raporu', yazili: 'Yazılı Teslim Tutanağı', yaz: 'Yaz Tatili Dilekçesi' };

  /* öğretmenin branşı + sınıf seviyesi → ders kimliği (Sosyal 8 → İnkılap) */
  function dersId(brans, sube) {
    var id = F.dersBul ? F.dersBul(brans) : '', g = String(sube || '').trim().charAt(0);
    if (id === 'sosyal' && g === '8') return 'inkilap';
    if (id === 'inkilap' && /^[5-7]$/.test(g)) return 'sosyal';
    return id;
  }
  function dersAdi(brans, sube) { return DERS_AD[dersId(brans, sube)] || bos(brans); }
  function unvan(brans) { var id = dersId(brans, '5'); return (DERS_AD[id] || bos(brans)) + ' Öğretmeni'; }
  function subeDuz(s) { var m = /^(\d)\s*[\/\-]?\s*(.+)$/.exec(bos(s)); return m ? m[1] + '/' + UP(m[2]) : bos(s); }

  /* ---------- e-okul sayımı ---------- */
  function say(ogrenciler) {
    var o = { s1: 0, s2: 0, n: (ogrenciler || []).length };
    (ogrenciler || []).forEach(function (x) { ['s1', 's2'].forEach(function (k) { if (x.v && typeof x.v[k] === 'number') o[k]++; }); });
    return o;
  }
  function anahtar(yil, sube, id, donem) { return [bos(yil), subeDuz(sube), id, donem].join('|'); }
  var ONB = { id: null, v: null }, YER = 'ayar/yazili.json';
  async function sayimlar(ben) {
    if (ONB.v && ONB.id === ben) return ONB.v;
    var v = null; try { v = await F.depo.kisi.oku(YER); } catch (e) {}
    ONB = { id: ben, v: v && typeof v === 'object' ? v : {} }; return ONB.v;
  }
  /* m: {yil, sube, ders (kimlik), dersAd, donem}; aynı şube + dönem yeniden yapıştırılınca yenilenir */
  async function sayimYaz(ben, m, ogrenciler) {
    var s = say(ogrenciler), v = await sayimlar(ben), k = anahtar(m.yil, m.sube, m.ders, m.donem), e = v[k];
    if (e && e.s1 === s.s1 && e.s2 === s.s2) return s;
    v[k] = { s1: s.s1, s2: s.s2, ad: m.dersAd || '' };
    await F.depo.kisi.kaydet(YER, v); return s;
  }
  /* tablo satırları: her şube için branş dersi, ayrıca notu yapıştırılmış başka dersler */
  function satirlar(sayim, yil, subeler, brans) {
    var L = [], var1 = {};
    function hucre(sb, id) { var o = {}; [1, 2].forEach(function (d) { var e = (sayim || {})[anahtar(yil, sb, id, d)]; o['d' + d + '1'] = e ? e.s1 : ''; o['d' + d + '2'] = e ? e.s2 : ''; }); return o; }
    (subeler || []).forEach(function (sb) { sb = subeDuz(sb); var id = dersId(brans, sb); var1[sb + '|' + id] = 1; L.push(Object.assign({ sube: sb, ders: dersAdi(brans, sb) }, hucre(sb, id))); });
    Object.keys(sayim || {}).forEach(function (k) { var p = k.split('|'); if (p[0] !== bos(yil) || var1[p[1] + '|' + p[2]]) return; var1[p[1] + '|' + p[2]] = 1; L.push(Object.assign({ sube: p[1], ders: DERS_AD[p[2]] || sayim[k].ad || p[2] }, hucre(p[1], p[2]))); });
    return L.sort(function (a, b) { return a.sube.localeCompare(b.sube, 'tr', { numeric: true }); });
  }

  /* ---------- belgeler ---------- */
  function eksikler(D, L) { return L.filter(function (k) { return !bos(D[k[0]]); }).map(function (k) { return k[1]; }); }
  var ORTAK = [['okul', 'Okul adı'], ['ogretmen', 'Öğretmen adı'], ['tarih', 'Tarih']];
  function tarih(t) { return T().tarihYaz(t); }
  /* sağ yarıda ortalı satırlar */
  function sagBlok(L, once) { var P = T().P, H = T().H, G = T().SAYFA.icGen; return { t: 'tablo', gen: [G * 0.55, G * 0.45], kenar: false, butun: true, once: once || 0, satirlar: [{ h: [H(P('')), H(L)] }] }; }

  /* tek sayfa: tablo yazı boyu [boy, hücre payı] gerçek yükseklikle (D.olc = toplantiPdf.olcer()) sığan ilk kademe */
  function sigdir(D, yap, K) { var B = null, Y = D.olc && F.toplantiPdf && F.toplantiPdf.yukseklik; for (var i = 0; i < K.length; i++) { B = yap(K[i][0], K[i][1]); if (!Y || Y(B, D.olc) <= T().SAYFA.icYuk - 12) break; } return B; }

  function kesimBloklar(D) {
    var e = eksikler(D, ORTAK.concat([['yil', 'Eğitim-öğretim yılı'], ['mudur', 'Okul müdürü']])), P = T().P, H = T().H, G = T().SAYFA.icGen;
    var L = (D.satirlar || []).filter(function (s) { return bos(s.sube) && bos(s.ders); }); if (!L.length) e.push('Sınıflar');
    if (e.length) return { bloklar: [], eksik: e };
    return { eksik: [], bloklar: sigdir(D, function (by, pay) {
    function b(t) { return H(P(t, { hiza: 'orta', b: true, boy: by, once: pay, sonra: pay })); }
    function h(t) { return H(P(t, { hiza: 'orta', boy: by, once: pay, sonra: pay })); }
    return [
      P(UP(D.okul) + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: 28 }),
      P(bos(D.yil) + ' eğitim-öğretim yılında derslerine girdiğim, aşağıda belirtilen sınıflarda konular müfredata uygun olarak bitirilmiştir.', { ilk: 35.4, sonra: 6 }),
      P('Bilgilerinize arz ederim.', { ilk: 35.4, sonra: 18 }),
      sagBlok([P(tarih(D.tarih), { hiza: 'orta' }), P(bos(D.ogretmen), { hiza: 'orta', once: 36 }), P(unvan(D.brans), { hiza: 'orta', b: true })]),
      { t: 'tablo', gen: [70, 135, G - 205], kenar: true, once: 24, sonra: 6, satirlar: [{ baslik: true, h: [b('SINIFLAR'), b('DERSLER'), b('BİTİRİLİP BİTİRİLMEDİĞİ')] }].concat(L.map(function (s) {
        return { h: [h(subeDuz(s.sube).replace('/', '-')), h(bos(s.ders)), h('Müfredata uygun olarak zamanında bitirilmiştir.')] }; })) },
      sagBlok([P(tarih(D.tarih), { hiza: 'orta', once: 48 }), P(bos(D.mudur), { hiza: 'orta' }), P('Okul Müdürü', { hiza: 'orta', b: true })])
    ]; }, [[12, 4], [12, 2], [11, 1], [10, 0], [9, 0]]) };
  }

  function sayi(x) { x = bos(x); return /^\d+$/.test(x) ? +x : null; }
  function donemVar(L, d) { return L.some(function (s) { return sayi(s['d' + d + '1']) > 0 || sayi(s['d' + d + '2']) > 0; }); }
  function yaziliBloklar(D) {
    var e = eksikler(D, ORTAK.concat([['yil', 'Eğitim-öğretim yılı'], ['mudur', 'Okul müdürü']])), P = T().P, H = T().H, G = T().SAYFA.icGen;
    var L = (D.satirlar || []).filter(function (s) { return bos(s.sube) && bos(s.ders); }), DN = [1, 2].filter(function (d) { return donemVar(L, d); });
    if (!DN.length) e.push('Yazılı sayıları');
    DN.forEach(function (d) { L.forEach(function (s) { [1, 2].forEach(function (y) { if (sayi(s['d' + d + y]) == null) e.push(s.sube + ' ' + d + '. dönem ' + y + '. yazılı'); }); }); });
    if (e.length) return { bloklar: [], eksik: e };
    return { eksik: [], bloklar: sigdir(D, function (by, pay) {
    function c(t, k) { return H(P(String(t), { hiza: 'orta', boy: by, b: !!k, once: pay, sonra: pay })); }
    var B = [P(UP(D.okul) + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: 12 }), P('YAZILI KÂĞITLARI TESLİM TUTANAĞI', { hiza: 'orta', b: true, sonra: 18 }),
      P(bos(D.yil) + ' eğitim-öğretim yılı ' + (DN.length === 2 ? 'I. ve II.' : DN[0] === 1 ? 'I.' : 'II.') + ' kanaat dönemi yazılı kâğıtları aşağıda belirtildiği şekilde tasnif edilerek teslim edilmiştir.', { ilk: 35.4, sonra: 14 })];
    var gen = [40, G - 40 - 65 - 3 * 80, 65, 80, 80, 80];
    DN.forEach(function (d) {
      var t1 = 0, t2 = 0, S = [{ baslik: true, h: [c('SIRA', 1), c('DERSLER', 1), c('SINIFLAR', 1), c(d + '. DÖNEM 1. YAZILI', 1), c(d + '. DÖNEM 2. YAZILI', 1), c('TOPLAM', 1)] }];
      L.forEach(function (s, i) { var a = sayi(s['d' + d + '1']), b = sayi(s['d' + d + '2']); t1 += a; t2 += b; S.push({ h: [c(i + 1), c(UP(s.ders)), c(subeDuz(s.sube).replace('/', '')), c(a), c(b), c(a + b)] }); });
      var tp = c('TOPLAM', 1); tp.span = 3; S.push({ h: [tp, c(t1, 1), c(t2, 1), c(t1 + t2, 1)] });
      B.push({ t: 'tablo', gen: gen, kenar: true, sonra: 18, satirlar: S });
    });
    function im(bas, ad, un) { return H([P(tarih(D.tarih), { hiza: 'orta', once: 36 }), P(bas, { hiza: 'orta', b: true }), P(UP(ad), { hiza: 'orta' }), P(UP(un), { hiza: 'orta' })]); }
    B.push({ t: 'tablo', gen: [G / 2, G / 2], kenar: false, butun: true, satirlar: [{ h: [im('TESLİM EDEN', D.ogretmen, unvan(D.brans)), im('TESLİM ALAN', D.mudur, 'Okul Müdürü')] }] });
    return B; }, [[11, 2], [11, 1], [10, 1], [10, 0], [9, 0], [8, 0], [7, 0]]) };
  }

  function yazBloklar(D) {
    var e = eksikler(D, ORTAK.concat([['telefon', 'Telefon numarası']])), P = T().P, H = T().H, G = T().SAYFA.icGen;
    var A = String(D.adres || '').split(/\n/).map(bos).filter(Boolean); if (!A.length) e.push('Adres');
    if (e.length) return { bloklar: [], eksik: e };
    var B = [P(UP(D.okul) + ' MÜDÜRLÜĞÜNE', { hiza: 'orta', b: true, sonra: 48 }),
      P('Okulunuzda ' + unvan(D.brans).replace(/Öğretmeni$/, 'öğretmeni') + ' olarak görev yapmaktayım. Yaz tatilinde aşağıda belirttiğim ' + (A.length > 1 ? 'adreslerde' : 'adreste') + ' olacağım.', { ilk: 35.4, sonra: 10 })];
    A.forEach(function (a, i) { B.push(P(a, { hiza: 'sol', sonra: i === A.length - 1 ? 10 : 3 })); });
    B.push(P('Gereğini bilgilerinize saygıyla arz ederim.', { ilk: 35.4, sonra: 72 }));
    B.push({ t: 'tablo', gen: [G / 2, G / 2], kenar: false, butun: true, satirlar: [{ h: [H([P('İLETİŞİM', { hiza: 'sol', b: true }), P('Telefon Numarası: ' + bos(D.telefon), { hiza: 'sol' })]),
      H([P(tarih(D.tarih), { hiza: 'orta' }), P(bos(D.ogretmen), { hiza: 'orta', once: 36 }), P(unvan(D.brans), { hiza: 'orta', b: true })])] }] });
    return { bloklar: B, eksik: [] };
  }
  var URET = { kesim: kesimBloklar, yazili: yaziliBloklar, yaz: yazBloklar };

  /* ---------- ekran ---------- */
  var app, S, BEN, OPT = {};
  function $(id) { return document.getElementById(id); }
  /* adres ve telefon bu hesaba özel: anahtar öğretmen kimliğiyle */
  function hKey() { return (root.FEN_TEST ? 'test_' : '') + 'fen_yilsonu_v1_' + ((BEN && BEN.id) || 'misafir'); }
  function hafiza() { try { return JSON.parse(localStorage.getItem(hKey())) || {}; } catch (e) { return {}; } }
  function hafizaYaz(h) { try { localStorage.setItem(hKey(), JSON.stringify(h)); } catch (e) {} }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function ben() { var b = (S && S.bilgi) || {}, B = BEN || {}; return { okul: B.okul || b.okul || '', yil: B.yil || b.yil || '', mudur: B.mudur || b.mudur || '', ogretmen: B.ogretmen || b.ogretmen || '', brans: B.ders || b.ders || '' }; }
  function geri(h, ad) { return '<div class="btns no-print"><a class="btn x" href="' + h + '">← ' + ad + '</a></div>'; }

  function render(el, ctx, args, opt) {
    app = el; S = ctx.S; BEN = ctx.BEN; OPT = opt || {};
    if (TUR[args[0]]) return form(args[0]);
    app.innerHTML = geri(OPT.geri ? OPT.geri()[0] : '#/evrak', OPT.geri ? OPT.geri()[1] : 'Evrak') + '<h1>Yıl Sonu Evrakları</h1><div class="tiles ana-kart">' + Object.keys(TUR).map(function (t, i) { return '<a class="tile buyuk k' + (i + 1) + '" href="#/evrak/yilsonu/' + t + '">' + TUR[t] + '</a>'; }).join('') + '</div>';
  }

  async function form(t) {
    var H0 = hafiza(), h = H0[t] || {}, B = ben(), adres = location.hash;
    var sb = OPT.subeler ? OPT.subeler() : [], L = [];
    app.innerHTML = geri('#/evrak/yilsonu', 'Yıl Sonu Evrakları') + '<h1>' + TUR[t] + '</h1><p class="mut">Yükleniyor...</p>';
    if (t !== 'yaz') {
      var sy = t === 'yazili' && F.depo && BEN ? await sayimlar(BEN.id) : {};
      if (location.hash !== adres) return;
      L = satirlar(sy, B.yil, sb, B.brans);
      if (t === 'kesim') L = L.map(function (s) { return { sube: s.sube, ders: s.ders }; });
      /* elle yazılan sayı, e-okul sayısı değişmediği sürece korunur; silinen ve eklenen satırlar da (aynı eğitim yılında) */
      if (h.yil === B.yil) {
        L.forEach(function (s) { var e = (h.elle || {})[s.sube + '|' + s.ders] || {}; ['d11', 'd12', 'd21', 'd22'].forEach(function (k) { s['o' + k] = s[k]; if (e[k] && e[k][1] === s[k]) s[k] = e[k][0]; }); });
        L = L.filter(function (s) { return (h.silinen || []).indexOf(s.sube + '|' + s.ders) < 0; }).concat((h.ek || []).map(function (s) { return Object.assign({}, s, { ek: true }); }));
      } else L.forEach(function (s) { ['d11', 'd12', 'd21', 'd22'].forEach(function (k) { s['o' + k] = s[k]; }); });
    }
    var silinen = h.yil === B.yil ? (h.silinen || []).slice() : [];
    app.innerHTML = geri('#/evrak/yilsonu', 'Yıl Sonu Evrakları') + '<h1>' + TUR[t] + '</h1><section class="panel"><div class="grid2"><label>Tarih <input type="date" id="ysT" value="' + esc(h.tarih || bugun()) + '"></label>' +
      (t === 'yaz' ? '<label>Telefon numarası <input id="ysTel" type="tel" autocomplete="tel" value="' + esc(h.telefon || '') + '"></label>' : '') + '</div>' +
      (t === 'yaz' ? '<label>Yaz tatilindeki adres (birden çoksa her satıra bir adres) <textarea id="ysA" rows="3">' + esc(h.adres || '') + '</textarea></label>' : '<div id="ysL" style="margin-top:12px"></div><div class="btns"><button type="button" class="btn x" id="ysE">+ Satır ekle</button>' + (t === 'yazili' && BEN ? '<a class="btn x" href="#/notlar">E-okul notlarını yapıştır</a>' : '') + '</div>') +
      '<div class="btns"><button type="button" class="btn o" id="ysK">' + (F.belgeler ? 'Kaydet' : 'İndir') + '</button></div><div id="ysS"></div></section>' +
      (F.belgeler ? '<section class="panel bkart-sayfa"><h2 style="margin-top:0">Bu karttaki belgeler</h2><div id="evBel" class="mut">Yükleniyor...</div></section>' : '');
    function liste() { if (F.belgeler && F.belgeler.kutu && $('evBel')) F.belgeler.kutu($('evBel'), function (k) { return k.aile === 'yilsonu' && k.sablonAd === TUR[t]; }, ''); }
    liste();
    var AL = t === 'yazili' ? ['d11', 'd12', 'd21', 'd22'] : [];
    function ciz() {
      if (!$('ysL')) return;
      $('ysL').innerHTML = '<table class="t2 ys-tab"><thead><tr><th>Sınıf</th><th>Ders</th>' + (AL.length ? '<th>1. dönem<br>1. yazılı</th><th>1. dönem<br>2. yazılı</th><th>2. dönem<br>1. yazılı</th><th>2. dönem<br>2. yazılı</th>' : '') + '<th></th></tr></thead><tbody>' +
        L.map(function (s, i) { return '<tr data-i="' + i + '"><td>' + (s.ek ? '<input data-ys="sube" aria-label="Sınıf" placeholder="8/A" value="' + esc(s.sube) + '">' : esc(s.sube)) + '</td><td>' + (s.ek ? '<input data-ys="ders" aria-label="Ders" placeholder="Ders" value="' + esc(s.ders) + '">' : esc(s.ders)) + '</td>' +
          AL.map(function (k) { return '<td><input data-ys="' + k + '" inputmode="numeric" aria-label="' + esc(s.sube + ' ' + k.charAt(1) + '. dönem ' + k.charAt(2) + '. yazılı') + '" value="' + esc(s[k] == null ? '' : s[k]) + '"></td>'; }).join('') +
          '<td><button type="button" class="btn x" data-ysil="1" aria-label="Satırı kaldır">✕</button></td></tr>'; }).join('') + '</tbody></table>';
    }
    ciz();
    if ($('ysL')) {
      $('ysL').oninput = function (e) { var k = e.target.getAttribute('data-ys'), tr = e.target.closest('tr'); if (k && tr) L[+tr.getAttribute('data-i')][k] = e.target.value; };
      $('ysL').onclick = function (e) { var b = e.target.closest('[data-ysil]'); if (!b) return; var s = L.splice(+b.closest('tr').getAttribute('data-i'), 1)[0]; if (!s.ek) silinen.push(s.sube + '|' + s.ders); ciz(); };
      $('ysE').onclick = function () { L.push({ sube: '', ders: '', ek: true }); ciz(); var I = $('ysL').querySelectorAll('[data-ys="sube"]'); if (I.length) I[I.length - 1].focus(); };
    }
    $('ysK').onclick = async function () {
      var btn = this, son = $('ysS'), D = Object.assign({}, B, { tarih: $('ysT').value, satirlar: L.map(function (s) { return Object.assign({}, s, { sube: subeDuz(s.sube) }); }) }), y = hafiza(), k = { yil: B.yil, tarih: D.tarih };
      if (t === 'yaz') { k.telefon = D.telefon = $('ysTel').value; k.adres = D.adres = $('ysA').value; }
      else {
        k.silinen = silinen; k.ek = L.filter(function (s) { return s.ek && (bos(s.sube) || bos(s.ders)); }); k.elle = {};
        L.forEach(function (s) { if (s.ek) return; AL.forEach(function (a) { if (String(s[a]) !== String(s['o' + a])) { var ka = s.sube + '|' + s.ders; (k.elle[ka] = k.elle[ka] || {})[a] = [s[a], s['o' + a]]; } }); });
      }
      y[t] = k; hafizaYaz(y);
      try { D.olc = F.toplantiPdf ? await F.toplantiPdf.olcer() : null; } catch (e) { D.olc = null; }
      var R = URET[t](D);
      if (R.eksik.length) { son.innerHTML = '<p class="bad">Doldur: ' + esc(R.eksik.join(', ')) + (t === 'yazili' && R.eksik.some(function (x) { return /yazılı/i.test(x); }) ? '. Yapılmayan sınav için 0 yaz.' : '') + '</p>'; return; }
      btn.disabled = true; son.innerHTML = '<p class="mut">Hazırlanıyor...</p>';
      try {
        var word = await T().wordYaz(R.bloklar), pdf = null, ad = TUR[t];
        try { pdf = F.toplantiPdf ? (await F.toplantiPdf.yaz(R.bloklar)).bayt : null; } catch (e) { pdf = null; }
        if (F.belgeler) {
          var u = await F.belgeler.uretilen({ aile: 'yilsonu', sablonAd: ad, ad: ad, ders: B.brans, dosyaAdi: ad + '.docx', pdfBayt: pdf || undefined }, word);
          if (location.hash !== adres) return;
          son.innerHTML = u ? '<p class="bad">' + (F.belgeler.uyariHtml ? F.belgeler.uyariHtml(u) : esc(u)) + '</p>' : '<p class="ok">Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.</p>';
          liste();
        } else { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([word])); a.download = ad + '.docx'; document.body.appendChild(a); a.click(); a.remove(); son.innerHTML = '<p class="ok">İndirildi.</p>'; }
      } catch (e) { son.innerHTML = '<p class="bad">Oluşturulamadı: ' + esc(e.message) + '</p>'; } finally { btn.disabled = false; }
    };
  }

  F.yilSonu = { TUR: TUR, say: say, sayimlar: sayimlar, sayimYaz: sayimYaz, satirlar: satirlar, kesimBloklar: kesimBloklar, yaziliBloklar: yaziliBloklar, yazBloklar: yazBloklar, dersId: dersId, dersAdi: dersAdi, render: render };
})(typeof window !== 'undefined' ? window : globalThis);
