/* Dinamometre Laboratuvarı. Föy karşılığı: 5.3.1 Kuvveti ölçelim, 7.3.1 Cisimlerin ağırlıklarını ölçelim,
   7.3.2 Dinamometre ağırlığı nasıl ölçer, 7.3.3 Dinamometre tasarlayalım. Çizimler bu site için koddan yapıldı.
   Hesap: ağırlık = kütle (kg) × g. Dünya 10 N/kg (ders kitabı yuvarlaması), Ay Dünya'nın 1/6'sı, Mars 3,7 N/kg. */
(function () {
  var S = SIM, $ = S.$, sayi = S.sayi;
  var YER = { dunya: { ad: 'Dünya', de: "Dünya'da", g: 10 }, ay: { ad: 'Ay', de: "Ay'da", g: 10 / 6 }, mars: { ad: 'Mars', de: "Mars'ta", g: 3.7 } };
  var DIN = { 5: { max: 5, bolme: .5, yazi: 1, tel: 1.6 }, 10: { max: 10, bolme: 1, yazi: 1, tel: 2.4 }, 50: { max: 50, bolme: 5, yazi: 5, tel: 3.8 } };
  var CISIM = {
    elma: { ad: 'Elma', m: 200, c: '<path d="M50 22c-3-10 2-17 9-20" fill="none" stroke="#6b4423" stroke-width="4" stroke-linecap="round"/><path d="M56 12c8-9 20-8 25-4-6 8-17 10-25 4z" fill="#4c9a3f"/><path d="M50 24c-12-8-36-5-37 22-1 25 18 48 29 48 4 0 5-2 8-2s4 2 8 2c11 0 30-23 29-48-1-27-25-30-37-22z" fill="#d5362f"/><path d="M24 40c2-8 8-11 14-11" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="5" stroke-linecap="round"/>' },
    kutu: { ad: 'Kalem kutusu', m: 300, c: '<rect x="8" y="36" width="84" height="46" rx="10" fill="#2f6fb7"/><path d="M8 52h84" stroke="#173f6e" stroke-width="3" stroke-dasharray="5 3"/><circle cx="80" cy="52" r="5" fill="#f6c945"/><path d="M18 36l6-22 9 3-5 19z" fill="#f28c28"/><path d="M44 36V13h10v23z" fill="#3aa56a"/><path d="M44 13l5-9 5 9z" fill="#f3d9b1"/>' },
    kitap: { ad: 'Kitap', m: 500, c: '<path d="M14 14h66a6 6 0 016 6v66H20a6 6 0 01-6-6z" fill="#7a3fa0"/><path d="M20 78h66v10H20a5 5 0 010-10z" fill="#f4efe2"/><path d="M24 14v64" stroke="#5a2a7a" stroke-width="3"/><rect x="34" y="28" width="42" height="18" rx="3" fill="#fff" fill-opacity=".9"/><text x="55" y="42" font-size="13" font-weight="700" text-anchor="middle" fill="#7a3fa0">FEN</text>' },
    top: { ad: 'Basketbol topu', m: 600, c: '<circle cx="50" cy="54" r="40" fill="#e07b26"/><path d="M50 14v80M10 54h80M22 26c16 14 16 42 0 56M78 26c-16 14-16 42 0 56" fill="none" stroke="#3a2212" stroke-width="3"/>' },
    su: { ad: 'Su şişesi', m: 1000, c: '<rect x="40" y="4" width="20" height="11" rx="3" fill="#1e4e8c"/><path d="M40 16h20v8c0 6 12 8 12 18v48a6 6 0 01-6 6H34a6 6 0 01-6-6V42c0-10 12-12 12-18z" fill="#d7ecfa" stroke="#7fb2d8" stroke-width="2"/><path d="M29 44h42v46a5 5 0 01-5 5H34a5 5 0 01-5-5z" fill="#58b0e6"/><rect x="29" y="56" width="42" height="18" fill="#fff" fill-opacity=".85"/><text x="50" y="70" font-size="13" font-weight="700" text-anchor="middle" fill="#1e4e8c">SU</text>' },
    karpuz: { ad: 'Karpuz', m: 2500, c: '<ellipse cx="50" cy="56" rx="44" ry="37" fill="#2f8a3d"/><path d="M50 19c-9 22-9 52 0 74M28 25c-11 20-11 44 0 62M72 25c11 20 11 44 0 62" fill="none" stroke="#14562a" stroke-width="6" stroke-linecap="round"/><path d="M50 19c1-6 5-9 10-9" fill="none" stroke="#6b7a2c" stroke-width="4" stroke-linecap="round"/>' },
    canta: { ad: 'Okul çantası', m: 4000, c: '<path d="M36 18c0-18 28-18 28 0" fill="none" stroke="#12315c" stroke-width="6"/><path d="M16 38c0-14 10-22 22-22h24c12 0 22 8 22 22v48a8 8 0 01-8 8H24a8 8 0 01-8-8z" fill="#c8323a"/><rect x="26" y="56" width="48" height="30" rx="6" fill="#9f2229"/><path d="M26 64h48" stroke="#f6c945" stroke-width="3"/><path d="M28 34h44" stroke="#9f2229" stroke-width="4"/>' },
    paket: { ad: 'Gizemli paket', m: 0, c: '<rect x="12" y="26" width="76" height="66" rx="5" fill="#b98a55"/><path d="M42 26h16v66H42z" fill="#e7cfa4"/><text x="50" y="72" font-size="34" font-weight="800" text-anchor="middle" fill="#5c3c17">?</text>' }
  };
  var agirlik = function (id, yer) { return CISIM[id].m / 1000 * YER[yer].g; };
  function resim(id) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + CISIM[id].c + '</svg>'; }

  /* ---------- sahne ---------- */
  var no = 0;
  function zemin(p, yer) {
    if (yer === 'ay') {
      var y = ''; for (var i = 0; i < 46; i++) y += '<circle cx="' + (i * 137 % 640) + '" cy="' + (i * 89 % 560) + '" r="' + (1 + i % 3 * .6) + '" fill="#fff" fill-opacity="' + (.5 + i % 4 * .15) + '"/>';
      return '<rect width="640" height="740" fill="#0b1020"/>' + y + '<circle cx="540" cy="110" r="46" fill="#2f78c4"/><path d="M508 88c14-10 24 4 20 14s10 16 2 26-26-18-22-40zM546 72c18 2 30 14 34 26-12 4-16-6-26-4s-18-14-8-22zM548 124c10-4 22 0 22 8s-14 18-22 16-8-20 0-24z" fill="#4fa860"/><path d="M0 660c120-34 220-18 330-8s210-26 310 4v84H0z" fill="#a7abb3"/><ellipse cx="470" cy="690" rx="56" ry="12" fill="#868b95"/><ellipse cx="330" cy="712" rx="34" ry="7" fill="#868b95"/>';
    }
    if (yer === 'mars') return '<rect width="640" height="740" fill="url(#' + p + 'm)"/><circle cx="530" cy="110" r="16" fill="#fff3dc"/><path d="M0 610l90-60 70 40 110-74 120 80 90-46 160 70v120H0z" fill="#a44f2b"/><path d="M0 664c140-26 280-6 400-12s170-10 240 4v84H0z" fill="#83391d"/>';
    return '<rect width="640" height="740" fill="url(#' + p + 'd)"/><rect x="430" y="470" width="180" height="10" rx="3" fill="#b5c7db"/><path d="M452 470v-50l-7-26h34l-7 26v50zM500 470l14-34v-30h16v30l14 34z" fill="#fff" fill-opacity=".75" stroke="#a9bfd6" stroke-width="2"/><path d="M452 470v-24h20v24zM505 458h34l5 12h-44z" fill="#7cc3e8"/><rect x="562" y="412" width="18" height="58" rx="9" fill="#fff" fill-opacity=".75" stroke="#a9bfd6" stroke-width="2"/><path d="M563 440h16v21a8 8 0 01-16 0z" fill="#f2a65a"/><rect y="690" width="640" height="50" fill="#c79b6a"/><rect y="690" width="640" height="7" fill="#e0b987"/>';
  }
  function ayak() { return '<path d="M70 712h190a8 8 0 018 8v6H62v-6a8 8 0 018-8z" fill="#3d4d63"/><rect x="112" y="22" width="14" height="692" rx="5" fill="url(#PP)"/><rect x="100" y="38" width="250" height="13" rx="6" fill="url(#PA)"/><rect x="104" y="30" width="30" height="29" rx="5" fill="#2b394c"/><circle cx="119" cy="44" r="5" fill="#8fa1b8"/>'; }
  function tanimlar(p) {
    return '<defs><linearGradient id="' + p + 'd" x2="0" y2="1"><stop stop-color="#dfecf9"/><stop offset="1" stop-color="#f6fafe"/></linearGradient><linearGradient id="' + p + 'm" x2="0" y2="1"><stop stop-color="#b98a6c"/><stop offset="1" stop-color="#eac59c"/></linearGradient>' +
      '<linearGradient id="' + p + 'p"><stop stop-color="#6f8199"/><stop offset=".45" stop-color="#e4ebf3"/><stop offset="1" stop-color="#5d6f87"/></linearGradient><linearGradient id="' + p + 'a" x2="0" y2="1"><stop stop-color="#dfe7f0"/><stop offset="1" stop-color="#63758c"/></linearGradient>' +
      '<linearGradient id="' + p + 't"><stop stop-color="#9cc8ea" stop-opacity=".75"/><stop offset=".25" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#b9d8ef" stop-opacity=".75"/></linearGradient><clipPath id="' + p + 'c"><circle cx="525" cy="235" r="88"/></clipPath></defs>';
  }
  /* Dinamometre: boru üstü y=78; ibre 0'da y=IB, en çok IB+L. */
  var X = 320, UST = 78, IB = 142, L = 200, KANCA = 240;
  function Sahne(kutu, o) {
    var p = 'd' + (++no) + '_', d = null, me = this;
    kutu.innerHTML = '<svg class="sahne" viewBox="0 0 640 740" role="img" aria-label="' + S.esc(o.etiket) + '">' + tanimlar(p) + '<g data-z></g>' + ayak().replace('#PP', '#' + p + 'p').replace('#PA', '#' + p + 'a') +
      '<g id="' + p + 'g"><path d="M320 50v10a8 8 0 108 8" fill="none" stroke="#4b5c73" stroke-width="5"/><rect x="286" y="78" width="68" height="14" rx="6" fill="#1e4e8c"/><rect x="278" y="88" width="84" height="288" rx="12" fill="url(#' + p + 't)" stroke="#5c8fbd" stroke-width="3"/><g data-olcek></g>' +
      '<path data-arka fill="none" stroke="#6a7a8f"/><g data-har><path d="M320 6v226" stroke="#8494a8" stroke-width="5"/><rect x="294" y="-5" width="34" height="11" rx="3" fill="#c4281f"/><path d="M326-2h8l10 2-10 2h-8z" fill="#c4281f"/><path d="M320 228v6a9 9 0 11-9 9" fill="none" stroke="#4b5c73" stroke-width="5" stroke-linecap="round"/><g data-cis></g></g><path data-on fill="none" stroke="#34465e"/><rect x="284" y="372" width="72" height="12" rx="6" fill="#1e4e8c"/></g>' +
      (o.mercek ? '<g data-mer><circle cx="525" cy="235" r="90" fill="#fff"/><g clip-path="url(#' + p + 'c)"><use href="#' + p + 'g" data-use></use></g><path d="M590 300l36 44" stroke="#2b394c" stroke-width="15" stroke-linecap="round"/><circle cx="525" cy="235" r="90" fill="none" stroke="#2b394c" stroke-width="8"/></g>' : '') + (o.ek || '') + '</svg>';
    var q = function (s) { return kutu.querySelector(s); };
    var oran = 0, tel = 2.4;
    this.svg = q('svg');
    this.zemin = function (y) { q('[data-z]').innerHTML = zemin(p, y); }; this.zemin('dunya');
    this.olcek = function (D) {
      d = D; tel = D.tel; var s = '<rect x="364" y="' + (IB - 24) + '" width="44" height="' + (L + 48) + '" rx="8" fill="#fff" fill-opacity=".93"/><text x="386" y="' + (IB + L + 40) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#1e4e8c">N</text>';
      if (D.bolme) for (var i = 0, n = Math.round(D.max / D.bolme); i <= n; i++) {
        var v = i * D.bolme, y = IB + L * i / n, b = Math.abs(v / D.yazi - Math.round(v / D.yazi)) < 1e-6;
        s += '<path d="M' + (b ? 344 : 351) + ' ' + y + 'H362" stroke="#14243a" stroke-width="' + (b ? 2.5 : 1.5) + '"/>' + (b ? '<text x="372" y="' + (y + 5) + '" font-size="' + (n > 12 ? 13 : 15) + '" font-weight="700" fill="#14243a">' + sayi(v) + '</text>' : '');
      }
      q('[data-olcek]').innerHTML = s + (D.isaret || []).map(function (m) { var y = IB + L * m / D.max; return '<path d="M338 ' + y + 'H362" stroke="#c2540a" stroke-width="3"/><text x="372" y="' + (y + 5) + '" font-size="15" font-weight="700" fill="#a3440a">' + sayi(m) + '</text>'; }).join('');
      q('[data-arka]').setAttribute('stroke-width', tel); q('[data-on]').setAttribute('stroke-width', tel + .6); ciz(oran);
    };
    function ciz(v) {
      oran = v; var y = IB + L * v, s = S.yay(X - 8, 94, y - 10, 15, 11);
      q('[data-arka]').setAttribute('d', s.arka); q('[data-on]').setAttribute('d', s.on + 'M' + (X - 8) + ' ' + (y - 8) + 'v6'); q('[data-har]').setAttribute('transform', 'translate(0 ' + y.toFixed(2) + ')');
      if (o.mercek) q('[data-use]').setAttribute('transform', 'translate(525 235) scale(2.1) translate(-356 ' + (-y).toFixed(2) + ')');
    }
    var hareket = S.yayla(ciz);
    this.as = function (id, N) { q('[data-cis]').innerHTML = id ? '<path d="M320 250v12" stroke="#4b5c73" stroke-width="3"/><g transform="translate(272 256) scale(.96)">' + (id === 'agirlik' ? agirlikCiz(N) : CISIM[id].c) + '</g>' : ''; me.kuvvet(id ? N : 0); };
    this.kuvvet = function (N) { hareket.git(Math.min(N / d.max, 1.04)); };
    this.oran = hareket.hedef;
  }
  /* 1 N'luk diskler (çengelli ağırlık) */
  function agirlikCiz(n) { var s = '<path d="M50 0v18" stroke="#4b5c73" stroke-width="5"/>'; for (var i = 0; i < n; i++) s += '<rect x="18" y="' + (16 + i * 15) + '" width="64" height="13" rx="3" fill="' + (i % 2 ? '#c99a3c' : '#e0b456') + '" stroke="#8a6415"/><text x="50" y="' + (26.5 + i * 15) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#4a350a">1 N</text>'; return s; }

  /* ---------- 1. Tanıyalım ---------- */
  var PARCA = [
    { ad: 'Üst kanca', y: 'Dinamometreyi asmaya ya da elle tutmaya yarar.', x: 320, yy: 62, ex: 452 },
    { ad: 'Sarmal yay', y: 'Kuvvet uygulanınca uzar, kuvvet kalkınca eski boyuna döner. Dinamometre, yayın bu esneklik özelliğiyle çalışır.', x: 326, yy: 120, ex: 186 },
    { ad: 'Gösterge (ibre)', y: 'Yayın ucuna bağlıdır. Yay uzadıkça aşağı iner ve ölçekte kuvvetin değerini gösterir.', x: 298, yy: 222, ex: 186 },
    { ad: 'Ölçek', y: 'Eşit aralıklı bölmelerdir. Kuvvetin birimi newtondur ve N ile gösterilir. Ölçekteki en büyük sayı, ölçülebilecek en büyük kuvvettir.', x: 398, yy: 262, ex: 486 },
    { ad: 'Alt kanca', y: 'Ağırlığı ölçülecek cisim buraya asılır ya da cisim buradan çekilir.', x: 328, yy: 468, ex: 452 }
  ];
  function tani(k) {
    k.innerHTML = '<h2>Dinamometreyi tanıyalım</h2><p class="giris">Numaralara ya da listedeki adlara dokun. Beş parçayı da incele.</p><div class="duzen"><div class="sahne-k"></div><div><div class="kart parca">' +
      PARCA.map(function (p, i) { return '<button type="button" data-p="' + i + '" aria-pressed="false"><span class="no">' + (i + 1) + '</span>' + p.ad + '<span class="ok"></span></button>'; }).join('') + '</div><div class="kart" aria-live="polite" id="tnA"><h3>Bir parça seç</h3><p>Görevi burada yazar.</p></div></div></div>';
    var ek = PARCA.map(function (p, i) { return '<g data-p="' + i + '" style="cursor:pointer"><path d="M' + p.x + ' ' + p.yy + 'H' + p.ex + '" stroke="#1e4e8c" stroke-width="3"/><circle cx="' + p.x + '" cy="' + p.yy + '" r="5" fill="#1e4e8c"/><circle class="yv" cx="' + p.ex + '" cy="' + p.yy + '" r="23" fill="#1e4e8c" stroke="#fff" stroke-width="3"/><text x="' + p.ex + '" y="' + (p.yy + 8) + '" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">' + (i + 1) + '</text></g>'; }).join('');
    var sh = new Sahne($('.sahne-k', k), { etiket: 'Elma asılı dinamometre; beş parçası numaralı', ek: ek }), gor = {};
    sh.olcek(DIN[5]); sh.as('elma', 2);
    k.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return; var i = +b.dataset.p; gor[i] = 1;
      k.querySelectorAll('.parca button').forEach(function (x, n) { x.setAttribute('aria-pressed', n === i); $('.ok', x).textContent = gor[n] ? '✓' : ''; });
      k.querySelectorAll('.yv').forEach(function (x, n) { x.setAttribute('fill', n === i ? '#c2540a' : '#1e4e8c'); });
      $('#tnA', k).innerHTML = '<h3>' + PARCA[i].ad + '</h3><p>' + PARCA[i].y + '</p>';
      if (Object.keys(gor).length === PARCA.length) S.bitti('tani');
    });
  }

  /* ---------- 2. Ağırlık ölçelim ---------- */
  var olc = { din: 10, yer: 'dunya', cisim: null, kayit: [] };
  function olcme(k) {
    k.innerHTML = '<h2>Cisimlerin ağırlığını ölçelim</h2><p class="giris">Uygun dinamometreyi seç, cismi sahneye sürükle ya da üstüne dokun. İbrenin gösterdiği değeri kendin oku ve tabloya yaz. Üç farklı cismi ölç.</p><div class="duzen"><div class="sahne-k"></div><div>' +
      '<div class="kart"><h3>Dinamometre (ölçebileceği en büyük kuvvet)</h3><div class="sec" id="olD">' + [5, 10, 50].map(function (n) { return '<button type="button" data-d="' + n + '">' + n + ' N</button>'; }).join('') + '</div></div>' +
      '<div class="kart"><h3>Cisimler</h3><div class="raf" id="olC">' + Object.keys(CISIM).filter(function (c) { return c !== 'paket'; }).map(function (c) { return '<button type="button" data-cisim="' + c + '">' + resim(c) + CISIM[c].ad + '<small>' + CISIM[c].m + ' g</small></button>'; }).join('') + '</div><button type="button" class="btn" id="olX" style="margin-top:.6rem" disabled>Cismi çıkar</button></div>' +
      '<div class="kart"><h3>İbre kaç newton gösteriyor?</h3><form class="satir" id="olF"><input id="olI" inputmode="decimal" autocomplete="off" aria-label="Okuduğun değer, newton"> N <button class="btn ana">Tabloya yaz</button></form><div class="mesaj" id="olM" aria-live="polite"></div></div>' +
      '<div class="kart"><h3>Ölçümlerim</h3><div id="olT"></div></div>' +
      '<div class="kart"><h3>Aynı cismi başka yerde ölç</h3><div class="sec" id="olY">' + Object.keys(YER).map(function (y) { return '<button type="button" data-y="' + y + '">' + YER[y].ad + '</button>'; }).join('') + '</div><p style="margin:.6rem 0 0">Kütle her yerde aynıdır. Ağırlık ise yer çekimine göre değişir: Ay’daki ağırlık, Dünya’dakinin yaklaşık altıda biridir.</p></div></div></div>';
    var sk = $('.sahne-k', k), sh = new Sahne(sk, { etiket: 'Askıda dinamometre ve ölçeği büyüten mercek', mercek: true }), M = $('#olM', k);
    function N() { return olc.cisim ? agirlik(olc.cisim, olc.yer) : 0; }
    function asti() { return N() > olc.din + 1e-9; }
    function guncelle() {
      sh.zemin(olc.yer); sh.olcek(DIN[olc.din]); sh.as(olc.cisim, N());
      [['#olD', 'd', olc.din], ['#olC', 'cisim', olc.cisim], ['#olY', 'y', olc.yer]].forEach(function (x) { $(x[0], k).querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset[x[1]] === String(x[2])); }); });
      $('#olX', k).disabled = !olc.cisim; $('#olI', k).value = '';
      if (asti()) S.mesaj(M, 'kotu', 'Ölçüm sınırı aşıldı. Bu dinamometre en çok ' + olc.din + ' N ölçer; daha ağır cisimlerde yayı bozulur. ' + (olc.din < 50 ? 'Ölçüm sınırı daha büyük bir dinamometre seç.' : ''));
      else S.mesaj(M, '', olc.cisim ? 'Ölçekte iki çizgi arası ' + sayi(DIN[olc.din].bolme) + ' N. Değeri büyüteçten okuyabilirsin.' : '');
    }
    function tablo() {
      $('#olT', k).innerHTML = olc.kayit.length ? '<table><thead><tr><th>Cisim</th><th>Kütle (g)</th><th>Yer</th><th>Ağırlık (N)</th><th></th></tr></thead><tbody>' + olc.kayit.map(function (r, i) { return '<tr><td>' + CISIM[r.c].ad + '</td><td>' + CISIM[r.c].m + '</td><td>' + YER[r.y].ad + '</td><td>' + sayi(r.n) + '</td><td><button type="button" data-sil="' + i + '" aria-label="' + CISIM[r.c].ad + ' ölçümünü sil">✕</button></td></tr>'; }).join('') + '</tbody></table>' : '<p style="margin:0;color:var(--soluk)">Henüz ölçüm yok.</p>';
    }
    $('#olD', k).onclick = function (e) { var b = e.target.closest('button'); if (b) { olc.din = +b.dataset.d; guncelle(); } };
    $('#olY', k).onclick = function (e) { var b = e.target.closest('button'); if (b) { olc.yer = b.dataset.y; guncelle(); } };
    $('#olX', k).onclick = function () { olc.cisim = null; guncelle(); };
    $('#olT', k).onclick = function (e) { var b = e.target.closest('[data-sil]'); if (b) { olc.kayit.splice(+b.dataset.sil, 1); tablo(); } };
    S.surukle($('#olC', k), sk, function (c) { olc.cisim = c; guncelle(); });
    $('#olF', k).onsubmit = function (e) {
      e.preventDefault(); var v = S.oku($('#olI', k).value), b = DIN[olc.din].bolme, g = N();
      if (!olc.cisim) return S.mesaj(M, 'kotu', 'Önce bir cisim as.');
      if (asti()) return S.mesaj(M, 'kotu', 'Bu dinamometreyle ölçülemez. Ölçüm sınırı daha büyük olanı seç.');
      if (v == null) return S.mesaj(M, 'kotu', 'Okuduğun değeri sayıyla yaz (örnek: 2,5).');
      if (Math.abs(v - g) > b / 2 + 1e-9) return S.mesaj(M, 'kotu', 'Bir daha bak. İki çizgi arası ' + sayi(b) + ' N; 0’dan başlayıp ibreye kadar say.');
      olc.kayit = olc.kayit.filter(function (r) { return !(r.c === olc.cisim && r.y === olc.yer); }); olc.kayit.push({ c: olc.cisim, y: olc.yer, n: v }); tablo();
      var d = Math.abs(v - g) < .011, obur = olc.yer !== 'dunya' && olc.kayit.filter(function (r) { return r.c === olc.cisim && r.y === 'dunya'; })[0];
      S.mesaj(M, 'iyi', CISIM[olc.cisim].ad + ', ' + YER[olc.yer].de + ' ' + sayi(v) + ' N olarak kaydedildi.' + (obur ? ' Dünya’da ' + sayi(obur.n) + ' N ölçmüştün; kütlesi yine ' + CISIM[olc.cisim].m + ' g.' : '') + (d ? '' : ' İbre iki çizginin arasında; bölmeleri daha küçük bir dinamometre daha kesin ölçer.'));
      if (new Set(olc.kayit.map(function (r) { return r.c; })).size >= 3) S.bitti('olc');
    };
    guncelle(); tablo();
  }

  /* ---------- 3. Yay ne kadar uzar? ---------- */
  var YAY = {
    ince: { ad: 'İnce telli yay', c: 2, tel: 2.2, renk: '#d9630f', sekil: 'ucgen', max: 6, sor: 2.5 },
    orta: { ad: 'Orta telli yay', c: 1, tel: 3.8, renk: '#2a72c9', sekil: 'daire', max: 8, sor: 9 },
    kalin: { ad: 'Kalın telli yay', c: .5, tel: 6, renk: '#1f8a55', sekil: 'kare', max: 8, sor: 10 }
  };
  var yu = { yay: 'orta', n: 0, p: { ince: [], orta: [], kalin: [] } };
  function uzama(k) {
    k.innerHTML = '<h2>Yay ne kadar uzar?</h2><p class="giris">Yaya 1 N’luk ağırlıklar ekle, cetvelden uzamayı izle ve her ölçümü kaydet. Sabit tutulan: yayın cinsi. Değiştirilen: asılan ağırlık. Ölçülen: uzama miktarı.</p><div class="duzen"><div class="sahne-k"><svg class="sahne" viewBox="0 0 640 740" role="img" aria-label="Askıda yay, ağırlıklar ve cetvel">' + tanimlar('u') + zemin('u', 'dunya') + ayak().replace('#PP', '#up').replace('#PA', '#ua') +
      '<g id="uzC"></g><path id="uzA" fill="none" stroke="#6a7a8f"/><path id="uzO" fill="none" stroke="#34465e"/><g id="uzH"><path d="M300 0h106" stroke="#c4281f" stroke-width="3"/><path d="M300 0v18" stroke="#4b5c73" stroke-width="5"/><g id="uzD" transform="translate(250 14)"></g></g></svg></div><div>' +
      '<div class="kart"><h3>Yay</h3><div class="sec" id="uzY">' + Object.keys(YAY).map(function (y) { return '<button type="button" data-y="' + y + '">' + YAY[y].ad + '</button>'; }).join('') + '</div></div>' +
      '<div class="kart"><h3>Asılan ağırlık</h3><div class="satir"><button type="button" class="btn" id="uzE" aria-label="1 N azalt">− 1 N</button><span class="sayac" id="uzN"></span><button type="button" class="btn" id="uzT" aria-label="1 N ekle">+ 1 N</button><button type="button" class="btn ana" id="uzK">Ölçümü kaydet</button></div><div class="mesaj" id="uzM" aria-live="polite"></div></div>' +
      '<div class="kart"><h3>Uzama – ağırlık grafiği</h3><div id="uzG"></div><div id="uzL" class="satir" style="font-size:.9rem"></div></div>' +
      '<div class="kart"><h3>Tahmin et</h3><p id="uzS"></p><form class="satir" id="uzF"><input id="uzI" inputmode="decimal" autocomplete="off" aria-label="Tahminin, santimetre"> cm <button class="btn ana">Kontrol et</button></form><div class="mesaj" id="uzR" aria-live="polite"></div></div></div></div>';
    var CM = 21, Y0 = 190, c = '<rect x="400" y="' + (Y0 - 24) + '" width="62" height="' + (13 * CM + 40) + '" rx="5" fill="#f7d774" stroke="#b58a1c" stroke-width="2"/><text x="432" y="' + (Y0 - 9) + '" font-size="12" font-weight="700" fill="#4a350a">cm</text>';
    for (var i = 0; i <= 26; i++) { var y = Y0 + i * CM / 2; c += '<path d="M400 ' + y + 'h' + (i % 2 ? 10 : 18) + '" stroke="#4a350a" stroke-width="' + (i % 2 ? 1.3 : 2.2) + '"/>' + (i % 2 ? '' : '<text x="424" y="' + (y + 5) + '" font-size="14" font-weight="700" fill="#4a350a">' + i / 2 + '</text>'); }
    $('#uzC', k).innerHTML = c;
    var h = S.yayla(function (cm) { var y = Y0 + cm * CM, s = S.yay(300, 52, y - 12, 24, 11); $('#uzA', k).setAttribute('d', s.arka); $('#uzO', k).setAttribute('d', s.on + 'M300 ' + (y - 4) + 'v4'); $('#uzH', k).setAttribute('transform', 'translate(0 ' + y.toFixed(2) + ')'); });
    var M = $('#uzM', k);
    function guncelle() {
      var Y = YAY[yu.yay]; $('#uzA', k).setAttribute('stroke-width', Y.tel); $('#uzO', k).setAttribute('stroke-width', Y.tel + .6); $('#uzD', k).innerHTML = agirlikCiz(yu.n); $('#uzN', k).textContent = yu.n + ' N';
      $('#uzY', k).querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.y === yu.yay); }); $('#uzE', k).disabled = !yu.n; h.git(yu.n * Y.c); sor();
    }
    function sor() {
      var P = yu.p[yu.yay], Y = YAY[yu.yay], hz = P.length >= 4;
      $('#uzS', k).textContent = hz ? Y.ad + ' için: ' + sayi(Y.sor) + ' N asılırsa yay kaç cm uzar? Grafikten ya da oran kurarak bul.' : 'Bu yay için en az 4 farklı ağırlıkta ölçüm kaydet (' + P.length + ' / 4).'; $('#uzF', k).hidden = !hz;
    }
    function grafik() {
      var L = Object.keys(YAY).filter(function (y) { return yu.p[y].length; });
      $('#uzG', k).innerHTML = S.grafik(L.map(function (y) { return { renk: YAY[y].renk, sekil: YAY[y].sekil, noktalar: yu.p[y] }; }), { x: 'Ağırlık (N)', y: 'Uzama (cm)', xMax: 10, yMax: 12, xAdim: 1, yAdim: 2 });
      $('#uzL', k).innerHTML = L.map(function (y) { return '<span><span style="color:' + YAY[y].renk + '" aria-hidden="true">' + { ucgen: '▲', daire: '●', kare: '■' }[YAY[y].sekil] + '</span> ' + YAY[y].ad + '</span>'; }).join('');
    }
    $('#uzY', k).onclick = function (e) { var b = e.target.closest('button'); if (b) { yu.yay = b.dataset.y; yu.n = 0; S.mesaj(M); S.mesaj($('#uzR', k)); $('#uzI', k).value = ''; guncelle(); } };
    $('#uzT', k).onclick = function () { if (yu.n >= YAY[yu.yay].max) return S.mesaj(M, 'kotu', yu.yay === 'ince' ? 'Daha fazla asılmaz: yay esneklik sınırını aşar ve eski boyuna dönemez.' : 'Takımda 8 ağırlık var.'); yu.n++; S.mesaj(M); guncelle(); };
    $('#uzE', k).onclick = function () { if (yu.n) yu.n--; S.mesaj(M); guncelle(); };
    $('#uzK', k).onclick = function () { var P = yu.p[yu.yay], u = yu.n * YAY[yu.yay].c; yu.p[yu.yay] = P.filter(function (x) { return x[0] !== yu.n; }).concat([[yu.n, u]]); S.mesaj(M, 'iyi', yu.n + ' N → ' + sayi(u) + ' cm uzama kaydedildi.'); grafik(); sor(); };
    $('#uzF', k).onsubmit = function (e) {
      e.preventDefault(); var Y = YAY[yu.yay], v = S.oku($('#uzI', k).value), R = $('#uzR', k); if (v == null) return S.mesaj(R, 'kotu', 'Tahminini sayıyla yaz.');
      if (Math.abs(v - Y.sor * Y.c) > .011) return S.mesaj(R, 'kotu', 'Olmadı. Tablondaki 1 N kaç cm uzatıyor? Onu ' + sayi(Y.sor) + ' ile çarp.');
      S.mesaj(R, 'iyi', 'Doğru. Bu yay her 1 N için ' + sayi(Y.c) + ' cm uzuyor; ağırlık kaç katına çıkarsa uzama da o kadar katına çıkıyor.'); S.bitti('uzama');
    };
    guncelle(); grafik();
  }

  /* ---------- 4. Kendi dinamometreni yap ---------- */
  var ta = { n: 0, isaret: [], gizli: 0, paket: false };
  function tasarla(k) {
    k.innerHTML = '<h2>Kendi dinamometreni yap</h2><p class="giris">Bu dinamometrenin ölçeği boş. Bilinen ağırlıkları asıp ibrenin durduğu yeri işaretle, sonra gizemli paketin ağırlığını kendi ölçeğinle bul.</p><div class="duzen"><div class="sahne-k"></div><div>' +
      '<div class="kart"><h3>1. Ölçeği hazırla</h3><div class="satir"><button type="button" class="btn" id="taE" aria-label="1 N azalt">− 1 N</button><span class="sayac" id="taN"></span><button type="button" class="btn" id="taT" aria-label="1 N ekle">+ 1 N</button><button type="button" class="btn ana" id="taI">İbrenin yerini işaretle</button></div><div class="mesaj" id="taM" aria-live="polite"></div></div>' +
      '<div class="kart"><h3>2. Gizemli paketi ölç</h3><button type="button" class="btn" id="taP">Paketi as</button><form class="satir" id="taF" style="margin-top:.7rem" hidden><input id="taV" inputmode="decimal" autocomplete="off" aria-label="Paketin ağırlığı, newton"> N <button class="btn ana">Kontrol et</button></form><div class="mesaj" id="taR" aria-live="polite"></div></div><button type="button" class="btn" id="taS">Baştan başla</button></div></div>';
    var sh = new Sahne($('.sahne-k', k), { etiket: 'Ölçeği boş dinamometre ve mercek', mercek: true });
    function guncelle() {
      sh.olcek({ max: 5, tel: 1.8, isaret: ta.isaret }); if (ta.paket) sh.as('paket', ta.gizli); else sh.as(ta.n ? 'agirlik' : null, ta.n);
      $('#taN', k).textContent = ta.paket ? '?' : ta.n + ' N'; $('#taE', k).disabled = ta.paket || !ta.n; $('#taT', k).disabled = ta.paket || ta.n >= 5; $('#taI', k).disabled = ta.paket || ta.isaret.indexOf(ta.n) >= 0;
      $('#taP', k).disabled = ta.isaret.length < 6; $('#taP', k).textContent = ta.paket ? 'Başka paket as' : 'Paketi as'; $('#taF', k).hidden = !ta.paket;
    }
    $('#taT', k).onclick = function () { ta.n++; guncelle(); }; $('#taE', k).onclick = function () { ta.n--; guncelle(); };
    $('#taI', k).onclick = function () {
      ta.isaret.push(ta.n); var e = [0, 1, 2, 3, 4, 5].filter(function (x) { return ta.isaret.indexOf(x) < 0; });
      S.mesaj($('#taM', k), e.length ? '' : 'iyi', e.length ? (ta.n === 0 ? 'Ağırlık yokken ibrenin yeri 0 oldu. ' : '') + 'Kalan: ' + e.join(', ') + ' N' : 'Ölçek hazır. Çizgiler eşit aralıklı, çünkü yay her 1 N’da aynı miktarda uzuyor.'); guncelle();
    };
    $('#taP', k).onclick = function () { var S1 = [1.5, 2.5, 3.5, 4.5].filter(function (x) { return x !== ta.gizli; }); ta.gizli = S1[Math.floor(Math.random() * S1.length)]; ta.paket = true; $('#taV', k).value = ''; S.mesaj($('#taR', k)); guncelle(); };
    $('#taF', k).onsubmit = function (e) {
      e.preventDefault(); var v = S.oku($('#taV', k).value), R = $('#taR', k); if (v == null) return S.mesaj(R, 'kotu', 'Okuduğun değeri sayıyla yaz (örnek: 1,5).');
      if (Math.abs(v - ta.gizli) > .2) return S.mesaj(R, 'kotu', 'Olmadı. İbre hangi iki işaretin arasında duruyor?');
      S.mesaj(R, 'iyi', 'Doğru, paket ' + sayi(ta.gizli) + ' N. Kendi yaptığın dinamometreyle bilinmeyen bir ağırlığı ölçtün.'); S.bitti('tasarla');
    };
    $('#taS', k).onclick = function () { ta.n = 0; ta.isaret = []; ta.paket = false; S.mesaj($('#taM', k)); S.mesaj($('#taR', k)); guncelle(); };
    guncelle();
  }

  /* ---------- 5. Sorular ---------- */
  var SORU = [
    { s: 'Dinamometre ile ne ölçülür?', sik: ['Kütle', 'Kuvvet', 'Sıcaklık', 'Uzunluk'], d: 1, a: 'Dinamometre kuvveti ölçer. Ağırlık da bir kuvvettir.' },
    { s: 'Kuvvetin birimi hangisidir?', sik: ['Kilogram (kg)', 'Santimetre (cm)', 'Newton (N)', 'Derece (°C)'], d: 2, a: 'Kuvvetin birimi newtondur, N ile gösterilir.' },
    { s: 'Dinamometrenin çalışması yayın hangi özelliğine dayanır?', sik: ['Esneklik', 'Renk', 'Parlaklık', 'Sertlik'], d: 0, a: 'Yay kuvvetle uzar, kuvvet kalkınca eski boyuna döner. Bu özellik esnekliktir.' },
    { s: 'Ölçüm sınırı 10 N olan bir dinamometreye 25 N ağırlığında bir cisim asılırsa ne olur?', sik: ['25 N gösterir', 'Yay hiç uzamaz', 'Yay sınırını aşar ve bozulabilir', 'Cisim hafifler'], d: 2, a: 'Dinamometre, ölçeğindeki en büyük değerden fazlasını ölçemez; yayı bozulabilir.' },
    { s: 'En çok 50 N ölçen bir dinamometrenin ölçeği 10 eşit bölmeye ayrılmıştır. Bir bölme kaç newtondur?', sik: ['1 N', '5 N', '10 N', '50 N'], d: 1, a: '50 N ÷ 10 bölme = 5 N.' },
    { s: 'Bir yaya 2 N asılınca 4 cm uzuyor. Esneklik sınırı aşılmadan 5 N asılırsa kaç cm uzar?', sik: ['5 cm', '7 cm', '8 cm', '10 cm'], d: 3, a: '1 N için 2 cm uzar. 5 N için 5 × 2 = 10 cm.' },
    { s: 'Aynı cisim ince telli ve kalın telli iki yaya ayrı ayrı asılıyor. Yayların boyu ve telinin cinsi aynıysa hangisi daha çok uzar?', sik: ['İnce telli yay', 'Kalın telli yay', 'İkisi eşit uzar', 'İkisi de uzamaz'], d: 0, a: 'Kalın telli yayı uzatmak daha zordur. Bu yüzden büyük kuvvetler kalın yaylı dinamometreyle ölçülür.' },
    { s: 'Dünya’dan Ay’a götürülen bir çanta için hangisi doğrudur?', sik: ['Kütlesi ve ağırlığı azalır', 'Kütlesi değişmez, ağırlığı azalır', 'Kütlesi azalır, ağırlığı değişmez', 'İkisi de değişmez'], d: 1, a: 'Kütle madde miktarıdır, her yerde aynıdır. Ay’da yer çekimi daha küçük olduğu için ağırlık azalır.' }
  ];

  S.kur({ ad: 'Dinamometre Laboratuvarı', sekmeler: [
    { id: 'tani', ad: 'Tanıyalım', gorev: true, kur: tani }, { id: 'olc', ad: 'Ağırlık ölç', gorev: true, kur: olcme }, { id: 'uzama', ad: 'Yayın uzaması', gorev: true, kur: uzama },
    { id: 'tasarla', ad: 'Dinamometre yap', gorev: true, kur: tasarla }, { id: 'soru', ad: 'Sorular', gorev: true, kur: function (k) { S.sorular(k, SORU, 6, function () { S.bitti('soru'); }); } }
  ] });
  window.DINTEST = { YER: YER, DIN: DIN, CISIM: CISIM, YAY: YAY, SORU: SORU, agirlik: agirlik, ta: ta, olc: olc, yu: yu };
})();
