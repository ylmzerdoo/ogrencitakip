/* FENOMENAL simülasyonları: ortak kalıp (SIM).
   SIM.kur({ ad, sekmeler: [{ id, ad, gorev: true|false, kur: function (kutu) {} }] })
   Görev bitince SIM.bitti(sekmeId). İlerleme, sayfa site içinde gömülüyse üst pencereye bildirilir:
   { fenSim: true, yuzde: 0..100, tamam: bool } (ogrenci-ui.js dinler).
   Yardımcılar: sayi, oku, yay (sarmal yay çizgisi), yayla (sönümlü salınım), surukle, grafik, sorular. */
(function (root) {
  var S = {}, sekmeler = [], bitenler = {}, secili = null;
  function $(s, k) { return (k || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  S.$ = $; S.esc = esc;
  /* 2.5 → "2,5"; en çok iki basamak */
  S.sayi = function (n, b) { var k = Math.pow(10, b == null ? 2 : b); return String(Math.round(n * k) / k).replace('.', ','); };
  /* "2,5" → 2.5; sayı değilse null */
  S.oku = function (t) { t = String(t || '').trim().replace(/\s*(N|cm)$/i, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? +t : null; };

  function hatirla(ad, v) { try { if (v === undefined) return localStorage.getItem('fen_sim_' + ad) === '1'; localStorage.setItem('fen_sim_' + ad, v ? '1' : '0'); } catch (e) { return false; } }

  S.kur = function (o) {
    sekmeler = o.sekmeler; document.title = o.ad + ' · FENOMENAL';
    var K = document.documentElement;
    document.body.innerHTML = '<header class="ust"><div class="baslik">' + (root.parent === root ? '<a class="marka" href="index.html" title="Bütün simülasyonlar">FENOMENAL<i></i></a>' : '<span class="marka">FENOMENAL<i></i></span>') + '<h1>' + esc(o.ad) + '</h1></div>' +
      '<div class="ilerle" aria-live="polite"><span><i id="simC"></i></span><em id="simT" style="font-style:normal"></em></div>' +
      '<div class="araclar"><button type="button" id="simA" aria-pressed="false" title="Yazıları ve düğmeleri büyütür">Tahta<span class="uzun"> kipi</span></button>' +
      '<button type="button" id="simK" aria-pressed="false">Koyu</button><button type="button" id="simE">Tam ekran</button></div></header>' +
      '<div class="sekmeler" role="tablist">' + sekmeler.map(function (s) { return '<button type="button" role="tab" id="sk_' + s.id + '" aria-controls="sp_' + s.id + '" data-sekme="' + s.id + '">' + esc(s.ad) + '<span class="tik" hidden>✓</span></button>'; }).join('') + '</div>' +
      '<main>' + sekmeler.map(function (s) { return '<section role="tabpanel" id="sp_' + s.id + '" aria-labelledby="sk_' + s.id + '" hidden></section>'; }).join('') + '</main>';
    function kip(dugme, sinif) {
      var b = $(dugme), ac = hatirla(sinif);
      function uygula() { K.classList.toggle(sinif, ac); b.setAttribute('aria-pressed', ac); }
      b.onclick = function () { ac = !ac; hatirla(sinif, ac); uygula(); }; uygula();
    }
    kip('#simA', 'tahta'); kip('#simK', 'koyu');
    var e = $('#simE');
    if (!K.requestFullscreen) e.hidden = true;
    e.onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else K.requestFullscreen().catch(function () {}); };
    document.addEventListener('fullscreenchange', function () { e.textContent = document.fullscreenElement ? 'Küçült' : 'Tam ekran'; });
    $('.sekmeler').onclick = function (ev) { var b = ev.target.closest('[data-sekme]'); if (b) S.ac(b.dataset.sekme); };
    $('.sekmeler').onkeydown = function (ev) {
      var i = sekmeler.findIndex(function (s) { return s.id === secili; }), y = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : -1;
      if (sekmeler[y]) { S.ac(sekmeler[y].id); $('#sk_' + sekmeler[y].id).focus(); ev.preventDefault(); }
    };
    ciz(); S.ac((sekmeler.filter(function (s) { return '#' + s.id === location.hash; })[0] || sekmeler[0]).id);
  };
  S.ac = function (id) {
    secili = id;
    sekmeler.forEach(function (s) {
      var p = $('#sp_' + s.id), b = $('#sk_' + s.id), ac = s.id === id;
      p.hidden = !ac; b.setAttribute('aria-selected', ac); b.tabIndex = ac ? 0 : -1;
      if (ac && !s.kuruldu) { s.kuruldu = true; s.kur(p); }
      if (ac && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  };
  S.durum = function () {
    var G = sekmeler.filter(function (s) { return s.gorev; }), n = G.filter(function (s) { return bitenler[s.id]; }).length;
    return { biten: n, toplam: G.length, yuzde: G.length ? Math.round(n * 100 / G.length) : 0, tamam: !!G.length && n === G.length };
  };
  function ciz() {
    var d = S.durum(); $('#simC').style.width = d.yuzde + '%'; $('#simT').textContent = d.tamam ? 'Bütün bölümler bitti' : d.biten + ' / ' + d.toplam + ' bölüm bitti';
    sekmeler.forEach(function (s) { $('#sk_' + s.id + ' .tik').hidden = !bitenler[s.id]; });
  }
  S.bitti = function (id) {
    if (bitenler[id]) return; bitenler[id] = true; ciz();
    if (root.parent !== root) { var d = S.durum(); root.parent.postMessage({ fenSim: true, yuzde: d.yuzde, tamam: d.tamam }, '*'); }
  };
  S.mesaj = function (el, tur, yazi) { el.className = 'mesaj' + (tur ? ' ' + tur : ''); el.textContent = yazi || ''; };

  /* Sarmal yay: arka (koyu) ve ön (parlak) yarım sarımlar ayrı yol olarak döner */
  S.yay = function (cx, y1, y2, r, n) {
    var on = '', arka = '', N = n * 14, onceki = null;
    for (var i = 0; i <= N; i++) {
      var t = i / N * n * 2 * Math.PI, x = cx + r * Math.sin(t), y = y1 + (y2 - y1) * i / N - r * .22 * Math.cos(t) + r * .22, b = Math.cos(t) >= 0;
      var nk = x.toFixed(1) + ' ' + y.toFixed(1);
      if (onceki) { if (b) on += 'M' + onceki + 'L' + nk; else arka += 'M' + onceki + 'L' + nk; }
      onceki = nk;
    }
    return { on: on, arka: arka };
  };
  /* Sönümlü salınım: yaz(değer) her karede çağrılır. Pencere görünmüyorsa ya da hareket azaltılmışsa doğrudan son değere gider. */
  S.yayla = function (yaz) {
    var deger = 0, hiz = 0, hedef = 0, is = 0, son = 0, az = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function kare(z) {
      var dt = Math.min(.032, (z - son) / 1000 || .016); son = z;
      for (var k = 0; k < 4; k++) { hiz += ((hedef - deger) * 130 - hiz * 6.5) * dt / 4; deger += hiz * dt / 4; }
      if (Math.abs(hedef - deger) < .0008 && Math.abs(hiz) < .004) { deger = hedef; hiz = 0; is = 0; yaz(deger); return; }
      yaz(deger); is = requestAnimationFrame(kare);
    }
    return { git: function (h) { hedef = h; if (az || document.hidden) { cancelAnimationFrame(is); is = 0; deger = h; hiz = 0; yaz(h); return; } if (!is) { son = performance.now(); is = requestAnimationFrame(kare); } }, hedef: function () { return hedef; } };
  };
  /* Raftan sahneye sürükleme; kısa dokunuş da aynı işi yapar (klavye: Enter). */
  S.surukle = function (raf, sahne, sec) {
    var D = null;
    raf.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-cisim]'); if (!b || e.button) return;
      D = { b: b, x: e.clientX, y: e.clientY, g: null }; try { b.setPointerCapture(e.pointerId); } catch (x) {}
    });
    raf.addEventListener('pointermove', function (e) {
      if (!D) return;
      if (!D.g) { if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 8) return; D.g = D.b.querySelector('svg').cloneNode(true); D.g.setAttribute('class', 'hayalet'); document.body.appendChild(D.g); }
      D.g.style.left = e.clientX + 'px'; D.g.style.top = e.clientY + 'px'; sahne.classList.toggle('birak', ust(e));
    });
    function ust(e) { var k = sahne.getBoundingClientRect(); return e.clientX > k.left && e.clientX < k.right && e.clientY > k.top && e.clientY < k.bottom; }
    function son(e) {
      if (!D) return; var d = D; D = null; sahne.classList.remove('birak');
      if (d.g) { d.g.remove(); d.b._surukledi = true; setTimeout(function () { d.b._surukledi = false; }, 50); if (e.type === 'pointerup' && ust(e)) sec(d.b.dataset.cisim); }
    }
    raf.addEventListener('pointerup', son); raf.addEventListener('pointercancel', son);
    raf.addEventListener('click', function (e) { var b = e.target.closest('[data-cisim]'); if (b && !b._surukledi) sec(b.dataset.cisim); });
  };

  /* Nokta grafiği. seriler: [{ ad, renk, sekil: 'daire'|'kare'|'ucgen', noktalar: [[x, y]] }] */
  S.grafik = function (seriler, o) {
    var G = 460, Y = 300, sol = 52, alt = 46, ust = 14, sag = 16, w = G - sol - sag, h = Y - ust - alt;
    function X(v) { return sol + v / o.xMax * w; } function YY(v) { return ust + h - v / o.yMax * h; }
    var s = '<svg class="grafik" viewBox="0 0 ' + G + ' ' + Y + '" role="img" aria-label="' + esc(o.y + ' – ' + o.x + ' grafiği') + '" font-family="inherit" font-size="13" fill="var(--soluk)">';
    for (var i = 0; i <= o.xMax + 1e-9; i += o.xAdim) s += '<path d="M' + X(i) + ' ' + ust + 'V' + (ust + h) + '" stroke="var(--cizgi)"/><text x="' + X(i) + '" y="' + (ust + h + 18) + '" text-anchor="middle">' + S.sayi(i) + '</text>';
    for (i = 0; i <= o.yMax + 1e-9; i += o.yAdim) s += '<path d="M' + sol + ' ' + YY(i) + 'H' + (sol + w) + '" stroke="var(--cizgi)"/><text x="' + (sol - 8) + '" y="' + (YY(i) + 4) + '" text-anchor="end">' + S.sayi(i) + '</text>';
    s += '<path d="M' + sol + ' ' + ust + 'V' + (ust + h) + 'H' + (sol + w) + '" fill="none" stroke="var(--soluk)" stroke-width="1.5"/><text x="' + (sol + w / 2) + '" y="' + (Y - 6) + '" text-anchor="middle" font-weight="600">' + esc(o.x) + '</text><text transform="translate(14 ' + (ust + h / 2) + ') rotate(-90)" text-anchor="middle" font-weight="600">' + esc(o.y) + '</text>';
    seriler.forEach(function (r) {
      var N = r.noktalar.slice().sort(function (a, b) { return a[0] - b[0]; }); if (!N.length) return;
      if (N.length > 1) s += '<path d="M' + N.map(function (n) { return X(n[0]) + ' ' + YY(n[1]); }).join('L') + '" fill="none" stroke="' + r.renk + '" stroke-width="2.5"/>';
      N.forEach(function (n) {
        var x = X(n[0]), y = YY(n[1]);
        s += r.sekil === 'kare' ? '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="10" height="10" fill="' + r.renk + '"/>' : r.sekil === 'ucgen' ? '<path d="M' + x + ' ' + (y - 7) + 'l7 12h-14z" fill="' + r.renk + '"/>' : '<circle cx="' + x + '" cy="' + y + '" r="5.5" fill="' + r.renk + '"/>';
      });
    });
    return s + '</svg>';
  };

  /* Soru istasyonu. liste: [{ s, sik: [...], d: doğru sıra no, a: açıklama, sekil?: svg }] */
  S.sorular = function (kutu, liste, sinir, bitince) {
    var i = 0, puan = 0;
    function goster() {
      var q = liste[i], cevap = false;
      kutu.innerHTML = '<div class="kart soru"><p class="ilerle" style="margin:0">Soru ' + (i + 1) + ' / ' + liste.length + ' · Doğru: ' + puan + '</p><p class="metin">' + esc(q.s) + '</p>' + (q.sekil || '') +
        '<div class="siklar">' + q.sik.map(function (k, n) { return '<button type="button" data-n="' + n + '"><b>' + 'ABCD'[n] + '</b><span>' + esc(k) + '</span></button>'; }).join('') + '</div><div class="mesaj" aria-live="polite"></div><div class="satir" style="margin-top:.8rem"><button type="button" class="btn ana" id="srI" hidden>' + (i + 1 < liste.length ? 'Sonraki soru' : 'Sonucu gör') + '</button></div></div>';
      $('.siklar', kutu).onclick = function (e) {
        var b = e.target.closest('button'); if (!b || cevap) return; cevap = true; var iyi = +b.dataset.n === q.d; if (iyi) puan++;
        this.querySelectorAll('button').forEach(function (x, n) { if (n === q.d) x.className = 'dogru'; x.setAttribute('aria-disabled', 'true'); }); if (!iyi) b.className = 'yanlis';
        S.mesaj($('.mesaj', kutu), iyi ? 'iyi' : 'kotu', (iyi ? 'Doğru. ' : 'Yanlış, doğru cevap ' + 'ABCD'[q.d] + '. ') + q.a);
        var s = $('#srI', kutu); s.hidden = false; s.focus(); s.onclick = function () { i++; if (i < liste.length) goster(); else son(); };
      };
    }
    function son() {
      var ok = puan >= sinir;
      kutu.innerHTML = '<div class="kart soru"><h2>' + liste.length + ' soruda ' + puan + ' doğru</h2><p>' + (ok ? 'Bu bölümü tamamladın.' : 'Bölümün tamamlanması için en az ' + sinir + ' doğru gerekiyor. Deneylere bakıp yeniden dene.') + '</p><button type="button" class="btn ana">Yeniden çöz</button></div>';
      $('button', kutu).onclick = function () { i = 0; puan = 0; goster(); };
      if (ok) bitince();
    }
    goster();
  };
  root.SIM = S;
})(window);
