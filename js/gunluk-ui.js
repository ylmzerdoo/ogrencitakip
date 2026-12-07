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
    app.innerHTML = '<h1>Günlük Plan</h1>' +
      '<div class="panel"><div class="grid2"><label>Ders<select id="gDers">' + DL.map(function (d) { return '<option value="' + d.id + '"' + (d.id === st.dersId ? ' selected' : '') + '>' + esc(d.ad) + '</option>'; }).join('') + '</select></label>' +
      '<label>Sınıf<select id="gSinif">' + [3, 4, 5, 6, 7, 8].map(function (n) { return '<option' + (String(n) === st.sinif ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></div>' +
      '<div id="gDurum" class="mut" style="margin-top:8px">Kontrol ediliyor...</div></div>' +
      '<div class="panel" id="gUret" style="display:none"><h2 style="margin-top:0">Günlük planı oluştur</h2>' +
      '<div class="grid2"><label>Başlangıç haftası<select id="gBas"></select></label><label>Bitiş haftası<select id="gSon"></select></label></div>' +
      '<div class="btns"><button class="btn x" id="gBuHafta">Bu hafta</button><button class="btn x" id="gTum">Tüm yıl</button><button class="btn o" id="gOlustur">⬇ Word indir</button></div><div id="gSonuc"></div></div>' +
      (yonetici ? '<div class="panel"><h2 style="margin-top:0">Yönetici: çerçeve ve öğretim programı</h2>' +
        '<p class="mut">Çerçeve: dersin yıllık plan Excel\'i (her sayfa bir sınıf). Program: o dersin ünite/tema PDF\'leri. Yüklenenler öğretmenlere otomatik gelir.</p>' +
        '<div class="grid2"><div><label>Çerçeve Excel (.xlsx)<input id="gCer" type="file" accept=".xlsx"></label></div>' +
        '<div><label>Program PDF (birden çok seçilebilir)<input id="gPrg" type="file" accept=".pdf,application/pdf" multiple></label></div></div>' +
        '<label style="margin-top:8px"><input type="checkbox" id="gOcr" style="width:auto"> Metin katmanı olmayan PDF\'lerde OCR dene (yavaş, internet gerekir)</label>' +
        '<div id="gYukDurum" style="margin-top:8px"></div><h2>Kayıtlı dosyalar</h2><div id="gListe" class="mut"></div></div>' : '');
    var $ = function (id) { return document.getElementById(id); };
    async function programlar() { var ks = await depo.liste('program/' + st.dersId + '/' + st.sinif + '/'), out = []; for (var i = 0; i < ks.length; i++) { var p = await depo.oku(ks[i]); if (p) out.push(p); } return out; }
    async function yenile() {
      var cer = await depo.oku('cerceve/' + st.dersId), pr = await programlar(); st.haftalar = []; st.sheets = null;
      var ozet = '<b>Çerçeve:</b> ' + (cer ? 'var' : '<span class="bad">yüklenmemiş</span>') + ' · <b>Program ünitesi (' + st.sinif + '. sınıf):</b> ' + (pr.length ? pr.length + ' ünite/tema' : '<span class="bad">yok</span> (programdan gelen bölümler boş kalır)');
      if (cer) {
        try { st.sheets = await F.xlsx.oku(cer); var ad = F.gunlukUret.sayfaBul(st.sheets, st.sinif);
          if (!ad) ozet += '<br><span class="bad">Çerçevede ' + st.sinif + '. sınıf sayfası yok.</span>'; else { st.haftalar = F.cerceve.oku(st.sheets[ad]).filter(function (w) { return !w.tatil; }); if (!st.haftalar.length) ozet += '<br><span class="bad">Çerçeve sayfasında hafta okunamadı.</span>'; else if (!st.haftalar.some(function (w) { return F.cerceve.kazanimBol(w.kazanimHam).length; })) ozet += '<br><span class="bad">Bu çerçevede kazanım kodu tanınmadı (bu dersin sütun düzeni henüz desteklenmiyor).</span>'; } }
        catch (e) { ozet += '<br><span class="bad">Çerçeve okunamadı: ' + esc(e.message) + '</span>'; }
      }
      $('gDurum').innerHTML = ozet; var hz = st.haftalar.length > 0; $('gUret').style.display = hz ? '' : 'none';
      if (hz) { var opt = st.haftalar.map(function (w) { return '<option value="' + w.hafta + '">' + w.hafta + '. hafta · ' + esc(w.tarih) + '</option>'; }).join(''); $('gBas').innerHTML = opt; $('gSon').innerHTML = opt; var su = F.cerceve.suAnkiHafta(st.haftalar, yilBas(S.bilgi.yil)); if (su) { $('gBas').value = su; $('gSon').value = su; } }
      if (yonetici) await listele();
    }
    async function listele() {
      var cs = await depo.liste('cerceve/'), ps = await depo.liste('program/'), h = '';
      function satir(k, ad) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #e2e8f0"><span>' + esc(ad) + '</span><button class="btn r" style="padding:3px 10px" data-sil="' + esc(k) + '">Sil</button></div>'; }
      for (var i = 0; i < cs.length; i++) h += satir(cs[i], 'Çerçeve · ' + cs[i].split('/')[1]);
      for (var j = 0; j < ps.length; j++) { var p = await depo.oku(ps[j]); h += satir(ps[j], 'Program · ' + (p && p.meta ? p.meta.dersAd + ' ' + p.meta.sinif + '. sınıf ' + (p.meta.no ? p.meta.no + '. ' : '') + p.meta.baslik : ps[j])); }
      $('gListe').innerHTML = h || 'Henüz dosya yok.';
    }
    $('gDers').onchange = function () { st.dersId = this.value; yenile(); };
    $('gSinif').onchange = function () { st.sinif = this.value; var y = sinifDers(st.dersId, st.sinif); if (y !== st.dersId) { st.dersId = y; $('gDers').value = y; } yenile(); };
    $('gBuHafta').onclick = function () { var su = F.cerceve.suAnkiHafta(st.haftalar, yilBas(S.bilgi.yil)); if (su) { $('gBas').value = su; $('gSon').value = su; } };
    $('gTum').onclick = function () { $('gBas').value = st.haftalar[0].hafta; $('gSon').value = st.haftalar[st.haftalar.length - 1].hafta; };
    $('gOlustur').onclick = async function () {
      var b = S.bilgi, eksik = [!b.okul && 'okul adı', !b.yil && 'eğitim yılı', !b.ogretmen && 'öğretmen adı'].filter(Boolean), so = $('gSonuc');
      if (eksik.length) { so.innerHTML = '<div class="note">Eksik bilgi: <b>' + eksik.join(', ') + '</b>. <a href="#/notlar">Ölçekler &gt; Ders ve bilgiler</a> ekranından tamamla.</div>'; return; }
      var bas = +$('gBas').value, son = +$('gSon').value; if (son < bas) { var t = bas; bas = son; son = t; }
      so.innerHTML = '<span class="mut">Hazırlanıyor...</span>';
      try {
        var d = F.DERSLER.filter(function (x) { return x.id === (st.dersId === 'ingilizce_cydem' ? 'ingilizce' : st.dersId); })[0], r = await F.gunlukUret.uret({ sheets: st.sheets, sinif: st.sinif, programlar: await programlar(), JSZip: root.JSZip, haftaBas: bas, haftaSon: son,
          bilgi: { okul: b.okul, yil: b.yil, ogretmen: b.ogretmen, mudur: b.mudur, dersAd: d ? d.ad : '' } });
        indir(r.bytes, (st.sinif + '_' + (d ? d.ad : 'ders') + '_gunluk_plan_' + bas + (son !== bas ? '-' + son : '') + '.docx').replace(/\s+/g, '_'));
        // FAZ 10: Öğretmen Dosyası > Günlük Planlar'a da kaydedilir (aynı ad → üzerine)
        var gad = st.sinif + '. sınıf ' + (d ? d.ad : '') + ' günlük plan ' + bas + (son !== bas ? '-' + son : '') + '. hafta', gu = '';
        if (F.belgeler) gu = await F.belgeler.uretilen({ aile: 'gunluk', ad: gad, sablonAd: 'günlük plan', sinif: st.sinif, ders: d ? d.ad : '', dosyaAdi: (st.sinif + '_' + (d ? d.ad : 'ders') + '_gunluk_plan_' + bas + (son !== bas ? '-' + son : '') + '.docx').replace(/\s+/g, '_') }, r.bytes);
        so.innerHTML = '<div class="ok">İndirildi: ' + r.ozet.length + ' hafta.' + (F.belgeler ? (gu ? ' <span class="bad">' + esc(gu) + '</span>' : ' Öğretmen Dosyası\'na kaydedildi.') : '') + '</div>' + (r.uyarilar.length ? '<div class="note"><b>Dikkat:</b><br>' + r.uyarilar.map(esc).join('<br>') + '</div>' : '');
      } catch (e) { so.innerHTML = '<div class="bad">' + esc(e.message) + '</div>'; }
    };
    if (yonetici) {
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
