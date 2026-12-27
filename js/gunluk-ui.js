/* Günlük plan ekranı. Yönetici (ya da girişsiz kullanım): çerçeve Excel'i ve program PDF'lerini yükler. Öğretmen: hafta seçer, Word indirir. */
(function (root) {
  var F = root.FEN;
  function kisa(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function slug(s) { return String(s || '').toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  function yilBas(yil) { var m = /(\d{4})/.exec(yil || ''); return m ? +m[1] : (new Date().getMonth() >= 8 ? new Date().getFullYear() : new Date().getFullYear() - 1); }
  // FAZ 15: FEN.indir.dosya ("PDF İndir" ile tetiklendiyse aynı Word PDF olarak iner)
  function indir(bytes, ad) { if (F.indir) return F.indir.dosya(bytes, ad, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); a.download = F.dosyaAdiUzanti ? F.dosyaAdiUzanti(ad) : ad; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 4000); }
  async function ocr(buf, ilerle) { // taranmış PDF için: tesseract.js (CDN) — metin katmanı olmayan program PDF'leri
    if (!root.Tesseract) await new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = res; s.onerror = function () { rej(new Error('OCR kütüphanesi yüklenemedi (internet?).')); }; document.head.appendChild(s); });
    var taban = new URL('vendor/pdfjs/', document.baseURI).href, lib = await import(taban + 'pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = taban + 'pdf.worker.min.mjs';
    var doc = await lib.getDocument({ data: buf.slice(0) }).promise, w = await root.Tesseract.createWorker('tur'), out = [];
    for (var p = 1; p <= doc.numPages; p++) {
      ilerle && ilerle(p, doc.numPages); var pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2.4 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push((await w.recognize(c)).data.text);
    }
    await w.terminate(); return out.join('\n').replace(/wv/g, 'vv').replace(/w/g, 'vv');
  }
  function render(app, ctx) {
    var S = ctx.S, BEN = ctx.BEN, esc = ctx.esc || kisa, G = F.gunluk, depo = F.depo;
    var yonetici = !BEN || BEN.admin;
    var dersId = (S.dersId && S.dersId !== 'diger' ? S.dersId : '') || (BEN && F.dersBul(BEN.ders)) || 'fen';
    try { var bd = sessionStorage.getItem('fen_gunluk_ders'); if (bd && yonetici) { sessionStorage.removeItem('fen_gunluk_ders'); dersId = bd; } } catch (e) {} // Yönetici > Branşlar'dan gelince
    // FAZ 7: İngilizce öğretmeni ÇYDEM programındaysa çerçeve/program 'ingilizce_cydem'
    if (dersId === 'ingilizce' && BEN && F.programTur && F.programTur.tur(BEN.ders) === 'cydem' && !(S.dersId && S.dersId !== 'ingilizce' && S.dersId !== 'diger')) dersId = 'ingilizce_cydem';
    var g0 = ((S.sinifSec || S.bilgi.sinif || '').match(/^\s*([3-8])/) || [])[1] || '5';
    // FAZ 16: Sosyal Bilgiler 8. sınıfta T.C. İnkılap Tarihi ve Atatürkçülük (çerçeve/program/ders adı); İnkılap 5-7'de Sosyal
    function sinifDers(id, g) { return id === 'sosyal' && g === '8' ? 'inkilap' : id === 'inkilap' && /^[5-7]$/.test(g) ? 'sosyal' : id; }
    var st = { dersId: sinifDers(dersId, g0), sinif: g0, haftalar: [], cerceveAd: '' };
    var DL = []; F.DERSLER.forEach(function (d) { if (d.id === 'diger') return; DL.push(d); if (d.id === 'ingilizce') DL.push({ id: 'ingilizce_cydem', ad: 'İngilizce (Çoklu Yabancı Dil / ÇYDEM)' }); });
    // Öğretmen yalnız Sınıf + Hafta seçer (ders kendi branşından); yönetici ders de seçer ve en altta çerçeve/program yükler
    var siniflar = [];
    ((BEN && BEN.subeler) || []).forEach(function (s) { var g = (String(s).match(/^\s*([5-8])/) || [])[1]; if (g && siniflar.indexOf(g) < 0) siniflar.push(g); });
    siniflar.sort(); if (yonetici || !siniflar.length) siniflar = ['5', '6', '7', '8'];
    if (siniflar.indexOf(st.sinif) < 0) { st.sinif = siniflar[0]; st.dersId = sinifDers(dersId, st.sinif); }
    function bas(s) { return String(s || '').toLocaleLowerCase('tr').replace(/(^|\s|\()(\S)/g, function (m, a, c) { return a + c.toLocaleUpperCase('tr'); }).replace(/\bVe\b/g, 've').replace(/^T\.c\./, 'T.C.'); }
    function dersAd() { var d = F.DERSLER.filter(function (x) { return x.id === (st.dersId === 'ingilizce_cydem' ? 'ingilizce' : st.dersId); })[0]; return d ? d.ad : ''; }
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="' + (yonetici ? '#/ana">← Ana Sayfa' : '#/evrak">← Evrak') + '</a></div><h1>Günlük Plan</h1>' +
      '<div class="panel"><div class="grid2">' +
      (yonetici ? '<label>Ders<select id="gDers">' + DL.map(function (d) { return '<option value="' + d.id + '"' + (d.id === st.dersId ? ' selected' : '') + '>' + esc(bas(d.ad)) + '</option>'; }).join('') + '</select></label>' : '') +
      '<label>Sınıf<select id="gSinif">' + siniflar.map(function (n) { return '<option value="' + n + '"' + (n === st.sinif ? ' selected' : '') + '>' + n + '. Sınıf</option>'; }).join('') + '</select></label>' +
      '<label>Hafta<select id="gHafta" disabled><option>Yükleniyor...</option></select></label></div>' +
      '<div id="gDurum"></div>' +
      '<div class="btns"><button class="btn o" id="gOlustur" disabled' + (F.belgeler ? ' data-ikiz="1">💾 Kaydet' : '>Word İndir') + '</button></div><div id="gSonuc"></div></div>' +
      '<div class="panel"><h2 style="margin-top:0">Günlük Planlarım</h2><div id="gBel" class="mut">Yükleniyor...</div></div>' +
      (yonetici ? '<details class="panel"><summary><b>Yönetici: çerçeve ve öğretim programı yükle</b></summary>' +
        '<div class="grid2" style="margin-top:10px"><div><label>Çerçeve Excel (.xlsx)<input id="gCer" type="file" accept=".xlsx"></label></div>' +
        '<div><label>Program PDF (birden çok seçilebilir)<input id="gPrg" type="file" accept=".pdf,application/pdf" multiple></label></div></div>' +
        '<label style="margin-top:8px"><input type="checkbox" id="gOcr" style="width:auto"> Metin katmanı olmayan PDF\'lerde OCR dene</label>' +
        '<div id="gYukDurum" style="margin-top:8px"></div><h2>Kayıtlı dosyalar</h2><div id="gListe" class="mut"></div></details>' : '');
    var $ = function (id) { return document.getElementById(id); };
    function planSinif(k) { if (k.sinif) return String(k.sinif).charAt(0); var m = /^(\d)\./.exec(k.ad || k.dosyaAdi || ''); return m ? m[1] : ''; }
    function belgeListe() { if (F.belgeler && F.belgeler.kutu) F.belgeler.kutu($('gBel'), function (k) { return k.aile === 'gunluk' && planSinif(k) === String(st.sinif); }); /* yalnız seçili sınıfın planları */ else $('gBel').textContent = ''; }
    belgeListe();
    /* 8. sınıf Maarif programları 'program/<ders>/8m/' altında: 2027-2028'den itibaren kullanılır (bu yılın 8. sınıf çerçevesi 2018 programı, ünite numaraları karışmasın) */
    async function programlar() {
      var kok = 'program/' + st.dersId + '/', ks = await depo.liste(kok + st.sinif + '/');
      if (st.sinif === '8' && yilBas(S.bilgi.yil) >= 2027) { var km = await depo.liste(kok + '8m/'); if (km.length) ks = km; }
      return (await Promise.all(ks.map(function (k) { return depo.oku(k); }))).filter(Boolean);
    }
    var SIRA = 0;
    async function yenile() {
      var tok = ++SIRA, hs = $('gHafta'), b = $('gOlustur'), du = $('gDurum'), hata = '';
      hs.disabled = true; b.disabled = true; du.innerHTML = '';
      var cer = await depo.oku('cerceve/' + st.dersId); if (tok !== SIRA) return; st.haftalar = []; st.sheets = null;
      if (!cer) hata = 'Bu dersin çerçeve planı henüz yüklenmedi.';
      else {
        try { st.sheets = await F.xlsx.oku(cer); var ad = F.gunlukUret.sayfaBul(st.sheets, st.sinif);
          if (!ad) hata = 'Çerçeve planında ' + st.sinif + '. sınıf yok.'; else { st.haftalar = F.cerceve.oku(st.sheets[ad]).filter(function (w) { return !w.tatil; }); if (!st.haftalar.length) hata = 'Çerçeve planında hafta okunamadı.'; } }
        catch (e) { hata = 'Çerçeve planı okunamadı: ' + e.message; }
      }
      if (tok !== SIRA) return;
      if (hata) { du.innerHTML = '<div class="note">' + esc(hata) + '</div>'; hs.innerHTML = '<option>—</option>'; }
      else {
        hs.innerHTML = st.haftalar.map(function (w) { return '<option value="' + w.hafta + '">' + w.hafta + '. hafta · ' + esc(w.tarih) + '</option>'; }).join('');
        var su = F.cerceve.suAnkiHafta(st.haftalar, yilBas(S.bilgi.yil)); if (su) hs.value = su; hs.disabled = false; b.disabled = false;
      }
      if (yonetici) await listele();
    }
    async function listele() {
      var cs = await depo.liste('cerceve/'), ps = await depo.liste('program/'), h = '';
      function satir(k, ad) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #e2e8f0"><span>' + esc(ad) + '</span><button class="btn r" style="padding:3px 10px" data-sil="' + esc(k) + '">Sil</button></div>'; }
      for (var i = 0; i < cs.length; i++) h += satir(cs[i], 'Çerçeve · ' + cs[i].split('/')[1]);
      if (ps.length) h += '<div style="padding:5px 0">Öğretim programı: ' + ps.length + ' ünite / tema</div>'; /* tek tek liste Branşlar > branş > Program'da */
      $('gListe').innerHTML = h || 'Henüz dosya yok.';
    }
    if ($('gDers')) $('gDers').onchange = function () { st.dersId = sinifDers(this.value, st.sinif); yenile(); };
    $('gSinif').onchange = function () { st.sinif = this.value; st.dersId = sinifDers($('gDers') ? $('gDers').value : dersId, st.sinif); yenile(); belgeListe(); };
    $('gOlustur').onclick = async function () {
      var b = S.bilgi, eksik = [!b.okul && 'okul adı', !b.yil && 'eğitim yılı', !b.ogretmen && 'öğretmen adı'].filter(Boolean), so = $('gSonuc');
      if (eksik.length) { so.innerHTML = '<div class="note">Eksik bilgi: <b>' + eksik.join(', ') + '</b>. <a href="#/bilgilerim">Bilgilerim</a> ekranından tamamla.</div>'; return; }
      var hf = +$('gHafta').value; so.innerHTML = '<span class="mut">Hazırlanıyor...</span>';
      try {
        var dA = dersAd(), r = await F.gunlukUret.uret({ sheets: st.sheets, sinif: st.sinif, programlar: await programlar(), JSZip: root.JSZip, haftaBas: hf, haftaSon: hf,
          bilgi: { okul: b.okul, yil: b.yil, ogretmen: b.ogretmen, mudur: b.mudur, dersAd: dA } });
        var gad = st.sinif + '. Sınıf ' + bas(dA) + ' Günlük Plan ' + hf + '. Hafta', dosya = gad + '.docx';
        if (!F.belgeler) indir(r.bytes, dosya); /* Kaydet: listeden PDF/Word indirilir */
        var gu = F.belgeler ? await F.belgeler.uretilen({ aile: 'gunluk', ad: gad, sablonAd: 'günlük plan', sinif: st.sinif, ders: dA, dosyaAdi: dosya }, r.bytes) : '';
        so.innerHTML = '<div class="ok">' + (F.belgeler ? (gu ? 'Plan oluşturuldu.' : 'Kaydedildi. Aşağıdaki listeden PDF ya da Word olarak indirebilirsin.') : 'İndirildi.') + (gu ? ' <span class="bad">' + F.belgeler.uyariHtml(gu) + '</span>' : '') + '</div>' + (r.uyarilar.length ? '<div class="note">' + r.uyarilar.map(esc).join('<br>') + '</div>' : '');
        belgeListe();
      } catch (e) { so.innerHTML = '<div class="bad">' + esc(e.message) + '</div>'; }
    };    if (yonetici) {
      $('gListe').onclick = async function (e) { var ts = e.target.closest && e.target.closest('[data-sil]'), k = ts && ts.getAttribute('data-sil'); if (k && confirm('Silinsin mi?')) { await depo.sil(k); yenile(); } };
      $('gCer').onchange = async function () {
        var f = this.files[0]; if (!f) return; var d = $('gYukDurum'); d.innerHTML = 'Okunuyor...';
        try { var buf = await f.arrayBuffer(), sh = await F.xlsx.oku(buf), rapor = [], say = 0;
          Object.keys(sh).forEach(function (n) { if (!/(?:^|\D)[3-8](?!\d)/.test(n)) return; var w = F.cerceve.oku(sh[n]), h = w.filter(function (x) { return !x.tatil; }), kz = h.filter(function (x) { return F.cerceve.kazanimBol(x.kazanimHam).length; }).length; say++; rapor.push(esc(n) + ': ' + h.length + ' hafta, ' + kz + ' kazanımlı, ' + (w.length - h.length) + ' tatil' + (h.length && kz < h.length / 2 ? ' <span class="bad">(kazanım kodu çoğu haftada tanınmadı)</span>' : '') + (!h.length ? ' <span class="bad">(hafta okunamadı)</span>' : '')); });
          if (!say) throw new Error('Sayfa adlarında sınıf numarası (3-8) bulunamadı.');
          await depo.kaydet('cerceve/' + st.dersId, buf); d.innerHTML = '<div class="ok">Çerçeve kaydedildi (' + esc((DL.filter(function (x) { return x.id === st.dersId; })[0] || {}).ad) + ').</div>' + rapor.join('<br>') + (depo.uyari ? '<div class="bad">' + esc(depo.uyari) + '</div>' : ''); yenile();
        } catch (x) { d.innerHTML = '<div class="bad">' + esc(x.message) + '</div>'; }
      };
      $('gPrg').onchange = async function () {
        var fs = Array.prototype.slice.call(this.files), d = $('gYukDurum'); if (!fs.length) return;
        var h = await programYukle(fs, $('gOcr').checked, d, st.dersId === 'ingilizce_cydem' ? ['ingilizce_cydem'] : null);
        d.innerHTML = h.join('<br>') + (depo.uyari ? '<div class="bad">' + esc(depo.uyari) + '</div>' : ''); this.value = ''; yenile();
      };
    }
    yenile();
  }
  // Öğretim programı PDF'leri: okunur, ders/sınıf/ünite başlıktan bulunur, 'program/<ders>/<sınıf>/<no>' olarak kaydedilir.
  // Yönetici Günlük Plan ekranından ve Branşlar > branş sayfasından kullanır. beklenen: ders kimliği (başka branşın PDF'i yüklenirse uyarır). Dönen: rapor satırları (HTML)
  // FAZ 18: sec = {kayitId, sinif, no, baslik} verilirse başlık tahmini yapılmaz; PDF doğrudan bu Branş + Sınıf + Ünite'ye kaydedilir
  async function programYukle(fs, ocrAcik, d, beklenen, sec) {
    var G = F.gunluk, depo = F.depo, esc = kisa, h = [];
    for (var i = 0; i < fs.length; i++) {
      if (d) d.innerHTML = (i + 1) + '/' + fs.length + ' okunuyor: ' + esc(fs[i].name);
      try {
        var buf = await fs[i].arrayBuffer(), r = await F.pdfMetin.oku(buf), bolumler, metin;
        if (r.bos) { if (!ocrAcik) { h.push('<span class="bad">' + esc(fs[i].name) + ': metin katmanı yok. "OCR dene" kutusunu işaretleyip tekrar yükle.</span>'); continue; } metin = await ocr(buf, function (p, n) { if (d) d.innerHTML = esc(fs[i].name) + ': OCR ' + p + '/' + n; }); bolumler = G.bolumlerDuz(metin); }
        else { metin = r.metin; bolumler = G.bolumlerLayout(metin); }
        if (sec) {
          var su = G.uniteKur(bolumler), sid = F.programTur ? F.programTur.coz(sec.kayitId)[0] : sec.kayitId, sad = F.programTur && F.programTur.dersAdi ? F.programTur.dersAdi(sid, sec.sinif) : sid;
          await depo.kaydet('program/' + sec.kayitId + '/' + sec.sinif + '/' + sec.no, { meta: { dersId: sid, dersAd: sad, sinif: sec.sinif, no: sec.no, baslik: sec.baslik, elle: true, dosya: fs[i].name }, bolumler: bolumler });
          var se = ['uygulama', 'zengin', 'destek', 'on', 'kopru'].filter(function (t) { return !(su.ham[t] || []).length; });
          h.push('<span class="ok">' + esc(sec.sinif + '. sınıf · ' + sec.baslik) + '</span> programı kaydedildi (' + esc(fs[i].name) + '): ' + su.ciktilar.length + ' öğrenme çıktısı' + (se.length ? ', <span class="bad">bulunamayan bölüm: ' + se.join(', ') + '</span>' : ''));
          continue;
        }
        var meta = G.metaOku(metin); if (!meta) { h.push('<span class="bad">' + esc(fs[i].name) + ': başlıktan ders/sınıf/ünite okunamadı.</span>'); continue; }
        var id = F.dersBul(meta.dersAd), u = G.uniteKur(bolumler), no = meta.no || slug(meta.baslik);
        // FAZ 7: beklenen 'ingilizce_cydem' ise İngilizce PDF'i ÇYDEM programına kaydedilir
        var kayitId = id;
        if (beklenen) { var es = beklenen.filter(function (b) { return (F.programTur ? F.programTur.coz(b)[0] : b) === id; })[0]; if (!es) { h.push('<span class="bad">' + esc(fs[i].name) + ': bu PDF ' + esc(meta.dersAd) + ' programı, bu branşın değil. Kaydedilmedi.</span>'); continue; } kayitId = es; }
        if (!u.ciktilar.length) { h.push('<span class="bad">' + esc(fs[i].name) + ': öğrenme çıktısı/kazanım bulunamadı, kaydedilmedi.</span>'); continue; }
        await depo.kaydet('program/' + kayitId + '/' + meta.sinif + '/' + no, { meta: { dersId: id, dersAd: meta.dersAd, sinif: meta.sinif, no: meta.no || no, baslik: meta.baslik }, bolumler: bolumler });
        var eksik = ['uygulama', 'zengin', 'destek', 'on', 'kopru'].filter(function (t) { return !(u.ham[t] || []).length; });
        h.push('<span class="ok">' + esc(meta.dersAd + ' ' + meta.sinif + '. sınıf ' + (meta.no ? meta.no + '. ' : '') + meta.baslik) + '</span>: ' + u.ciktilar.length + ' kazanım' + (eksik.length ? ', <span class="bad">bulunamayan bölüm: ' + eksik.join(', ') + '</span>' : ''));
      } catch (x) { h.push('<span class="bad">' + esc(fs[i].name) + ': ' + esc(x.message) + '</span>'); }
    }
    return h;
  }
  root.FEN = Object.assign(root.FEN || {}, { gunlukUI: { render: render, programYukle: programYukle } });
})(typeof window !== 'undefined' ? window : globalThis);
