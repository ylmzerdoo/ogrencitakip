/* FAZ 7: Bilgilerim (eski script.js openMyInfo / saveMyInfo). Adres #/bilgilerim.
   Ad soyad + branş → teachers (öğretmen yalnız kendi satırını yazar); okul adı, müdür, müdür yardımcıları → schools (kendi okulu; KURULUM.sql RLS).
   Okul adı başka kayıtlı okulun adıyla aynıysa öğretmen o okula geçer; değilse kendi okulunun adı değişir (eski davranış).
   İngilizce öğretmeni program türünü seçer (FEN.programTur; branş yazısına ek). Şifre: supabase auth.updateUser (yönetici "öğretmen gibi" girdiyse kapalı). */
(function (root) {
  'use strict';
  var F = root.FEN;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // FAZ 16: yalnız 6 ana branş; İnkılap kaydı Sosyal Bilgiler olarak gösterilir (8. sınıfta ders adı İnkılap olur)
  var BRANSLAR = ['Fen Bilimleri', 'Türkçe', 'Matematik', 'Sosyal Bilgiler', 'Yabancı Dil (İngilizce)', 'Din Kültürü ve Ahlak Bilgisi'];
  function buyuk(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR'); }
  function sade(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr'); }
  // kayıtlı branş yazısının listedeki karşılığı (program eki atılmış hâli üzerinden)
  function bransSecili(ders) {
    var P = F.programTur, temel = P ? P.subjectYaz(ders, 'normal') : String(ders || ''), id = F.dersBul(temel);
    if (id === 'inkilap') return 'Sosyal Bilgiler';
    return BRANSLAR.filter(function (b) { return b === temel; })[0] || BRANSLAR.filter(function (b) { return id && id !== 'diger' && F.dersBul(b) === id; })[0] || temel;
  }
  // kaydedilecek değerler (saf; test edilir)
  function hazirla(f, okullar, ben) {
    var ad = buyuk(f.ad); if (!ad) throw new Error('Ad soyad gerekli.');
    var okulAd = String(f.okul || '').trim().replace(/\s+/g, ' '); if (!okulAd) throw new Error('Okul adı gerekli.');
    var P = F.programTur, subject = P ? P.subjectYaz(f.brans, f.program) : f.brans;
    var baska = (okullar || []).filter(function (o) { return o.id !== ben.okulId && sade(o.name) === sade(okulAd); })[0] || null;
    if (!ben.okulId && !baska) throw new Error('"' + okulAd + '" adlı okul sistemde yok. Okul listesinden seç ya da yöneticiye yaz.');
    // başka okula geçişte o okulun idaresine dokunulmaz (formdaki müdür eski okulundur); yeni okulun bilgileri form yeniden açılınca gelir
    return { ogretmen: { full_name: ad, subject: subject, school_id: baska ? baska.id : ben.okulId }, okulId: baska ? baska.id : ben.okulId, okulDegisti: !!baska, okulAd: baska ? baska.name : okulAd,
      okul: baska ? null : { name: okulAd, principal: buyuk(f.mudur), deputies: String(f.yardimcilar || '').split(/\n|,/).map(buyuk).filter(Boolean).join('\n') } };
  }

  // "ayşe kaya" → "Ayşe KAYA" (son kelime soyad, büyük)
  function buyukAd(s) { var p = String(s || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean); if (!p.length) return ''; return p.map(function (w, i) { return i === p.length - 1 ? w.toLocaleUpperCase('tr-TR') : w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR'); }).join(' '); }
  // Kişisel ayarlar (okul rehber öğretmeni): öğretmenin kendi klasöründe 'ayar/bilgi.json' (depo.kisi; veritabanı tablosu değişmez). Evrak formu buradan okur.
  F.ayar = {
    _id: null, _v: null,
    async oku(id) { if (this._v && this._id === id) return this._v; var v = null; try { v = await F.depo.kisi.oku('ayar/bilgi.json'); } catch (e) {} this._id = id; this._v = v && typeof v === 'object' ? v : {}; return this._v; },
    async yaz(id, v) { this._id = id; this._v = v; return F.depo.kisi.kaydet('ayar/bilgi.json', v); }
  };
  async function render(app, ctx) {
    var BEN = ctx.BEN, cl = F.supa.istemci && F.supa.istemci();
    if (!BEN || !cl) { app.innerHTML = '<h1>Bilgilerim</h1><div class="note">Bu bölüm portal hesabıyla çalışır.</div>'; return; }
    app.innerHTML = '<p class="mut">Yükleniyor...</p>';
    var okullar = [], okul = {};
    try { var r = await cl.from('schools').select('id, name, principal, deputies'); okullar = (r.data || []).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'tr'); }); okul = okullar.filter(function (o) { return o.id === BEN.okulId; })[0] || {}; } catch (e) {}
    var P = F.programTur, ing = P && P.ingilizceMi(BEN.ders), sec = bransSecili(BEN.ders), liste = BRANSLAR.indexOf(sec) >= 0 ? BRANSLAR : BRANSLAR.concat([sec]);
    var gibi = !!BEN.gibi, ayar = await F.ayar.oku(BEN.id), kilit = gibi || !BEN.admin; /* öğretmen paneli (yönetici "öğretmen gibi" girse de) branşı değiştiremez */
    app.innerHTML = '<div class="btns no-print"><a class="btn x" href="#/ana">← Ana Sayfa</a></div><h1>Bilgilerim</h1>' +
      (gibi ? '<div class="note">' + esc(BEN.ogretmen) + ' öğretmeninin bilgilerini düzenliyorsun (yönetici). Şifre buradan değişmez.</div>' : '') +
      '<div class="panel"><h2 style="margin-top:0">Kişisel ve okul bilgileri</h2>' +
      '<form id="bF"><div class="grid2"><label>Ad soyad<input id="bAd" value="' + esc(BEN.ogretmen) + '" required></label>' +
      // 5: öğretmen branşını değiştiremez (yalnız ekran; yönetici "öğretmen gibi" girdiğinde ve Yönetim ekranlarında eskisi gibi)
      (kilit ? '<label>Branş<input id="bBrG" value="' + esc(sec) + '" readonly disabled aria-readonly="true" class="kilitli"><small class="mut">Branş yönetici tarafından değiştirilir.</small></label>'
        : '<label>Branş<select id="bBr">' + liste.map(function (b) { return '<option' + (b === sec ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></label>') +
      '<label id="bPrL"' + (ing ? '' : ' style="display:none"') + '>İngilizce Müfredat / Program Türü<select id="bPr">' + ['normal', 'cydem'].map(function (t) { return '<option value="' + t + '"' + (P && P.tur(BEN.ders) === t ? ' selected' : '') + '>' + esc(P ? P.ad(t) : t) + '</option>'; }).join('') + '</select></label>' +
      '<label>Okul adı<input id="bOk" list="bOkL" value="' + esc(okul.name || BEN.okul || '') + '" required></label><datalist id="bOkL">' + okullar.map(function (o) { return '<option value="' + esc(o.name) + '">'; }).join('') + '</datalist>' +
      '<label>Okul müdürü<input id="bMu" value="' + esc(okul.principal != null ? okul.principal : BEN.mudur || '') + '"></label>' +
      '<label>Müdür yardımcıları (her satıra bir ad)<textarea id="bMy" rows="3" style="width:100%">' + esc(okul.deputies != null ? okul.deputies : (BEN.yardimcilar || []).join('\n')) + '</textarea></label></div>' +
      '<label>Okul rehber öğretmeni<span class="satir-dug"><input id="bRe" value="' + esc(ayar.rehber || '') + '" placeholder="Ad SOYAD"><button type="button" class="btn r" id="bReSil"' + (ayar.rehber ? '' : ' hidden') + '>Sil</button></span></label>' +
      '<p id="bH"></p><div class="btns"><button class="btn o">Kaydet</button></div></form></div>' +
      (gibi ? '' : '<div class="panel"><h2 style="margin-top:0">Şifre değiştir</h2><form id="bS"><div class="grid2"><label>Yeni şifre (en az 6 karakter)<input id="bS1" type="password" autocomplete="new-password" minlength="6" required></label>' +
        '<label>Yeni şifre (tekrar)<input id="bS2" type="password" autocomplete="new-password" minlength="6" required></label></div><p id="bSH"></p><div class="btns"><button class="btn o">Şifreyi değiştir</button></div></form></div>') +
      /* App Store 5.1.1(v): hesap uygulamanın içinden silinebilmeli (yönetici ve "öğretmen gibi" görünümde yok) */
      (gibi || BEN.admin ? '' : '<div class="panel hesap-sil"><h2 style="margin-top:0">Hesabımı sil</h2><p>Giriş hesabın, şubelerin, öğrenci listelerin, notların, ders içeriklerin ve kaydettiğin belgeler kalıcı olarak silinir. Geri alınamaz.</p>' +
        '<p id="bXH"></p><div class="btns"><button type="button" class="btn r" id="bX">Hesabımı kalıcı olarak sil</button></div></div>');
    var $ = function (id) { return document.getElementById(id); };
    $('bReSil').onclick = async function () { $('bRe').value = ''; ayar.rehber = ''; await F.ayar.yaz(BEN.id, ayar); this.hidden = true; var h = $('bH'); h.className = 'ok'; h.textContent = 'Rehber öğretmen silindi.'; };
    $('bRe').oninput = function () { $('bReSil').hidden = !this.value.trim(); };
    if ($('bBr')) $('bBr').onchange = function () { $('bPrL').style.display = P && P.ingilizceMi(this.value) ? '' : 'none'; };
    $('bF').onsubmit = async function (e) {
      e.preventDefault(); var h = $('bH'), b = this.querySelector('button'); h.className = ''; h.textContent = '';
      var kayitli = P ? P.subjectYaz(BEN.ders, 'normal') : BEN.ders; // kilitliyken kayıttaki branş yazısı aynen kalır (İngilizce program türü yine seçilebilir)
      var k; try { k = hazirla({ ad: $('bAd').value, brans: kilit ? kayitli : $('bBr').value, program: $('bPr').value, okul: $('bOk').value, mudur: $('bMu').value, yardimcilar: $('bMy').value }, okullar, BEN); }
      catch (x) { h.className = 'bad'; h.textContent = x.message; return; }
      b.disabled = true; b.textContent = 'Kaydediliyor...';
      try {
        var r1 = await cl.from('teachers').update(k.ogretmen).eq('id', BEN.id).select('id');
        if (r1.error) throw new Error(r1.error.message); if (r1.data && !r1.data.length) throw new Error('Öğretmen kaydı değiştirilemedi (yetki yok).');
        var uy = '';
        if (k.okulId && k.okul) {
          var r2 = await cl.from('schools').update(k.okul).eq('id', k.okulId).select('id');
          if (r2.error) uy = 'Okul bilgileri kaydedilemedi: ' + r2.error.message; else if (r2.data && !r2.data.length) uy = 'Okul bilgileri kaydedilemedi (yalnız kendi okulunun bilgilerini değiştirebilirsin).';
        }
        var re = buyukAd($('bRe').value); if (re !== (ayar.rehber || '')) { ayar.rehber = re; if (!(await F.ayar.yaz(BEN.id, ayar))) uy = uy || F.depo.kisi.uyari; }
        if (ctx.yenile) await ctx.yenile();
        if (ctx.benAl) BEN = ctx.benAl() || BEN; // sonraki kayıt yeni okul kimliğiyle yapılsın
        if (k.okulDegisti && !uy) { // yeni okulun müdür/yardımcıları forma gelsin
          await render(app, Object.assign({}, ctx, { BEN: BEN }));
          var h2 = document.getElementById('bH'); if (h2) { h2.className = 'ok'; h2.textContent = 'Kaydedildi. Okulun değişti: ' + k.okulAd + '. Müdür ve yardımcılar bu okulun kaydından geldi; gerekirse düzeltip yeniden kaydet.'; }
          return;
        }
        h.className = uy ? 'bad' : 'ok'; h.textContent = uy || 'Kaydedildi. Evraklar bundan sonra bu bilgileri kullanır.';
      } catch (x) { h.className = 'bad'; h.textContent = x.message; }
      b.disabled = false; b.textContent = 'Kaydet';
    };
    if ($('bS')) $('bS').onsubmit = async function (e) {
      e.preventDefault(); var h = $('bSH'), b = this.querySelector('button'), s1 = $('bS1').value, s2 = $('bS2').value; h.className = 'bad';
      if (s1.length < 6) { h.textContent = 'Şifre en az 6 karakter olsun.'; return; }
      if (s1 !== s2) { h.textContent = 'İki şifre aynı değil.'; return; }
      b.disabled = true; h.textContent = '';
      try { var r = await cl.auth.updateUser({ password: s1 }); if (r.error) throw new Error(/same|different/i.test(r.error.message) ? 'Yeni şifre eskisiyle aynı olamaz.' : r.error.message); h.className = 'ok'; h.textContent = 'Şifren değişti. Bir sonraki girişte yeni şifreyi kullan.'; $('bS1').value = ''; $('bS2').value = ''; }
      catch (x) { h.textContent = x.message; }
      b.disabled = false;
    };
    if ($('bX')) $('bX').onclick = async function () {
      var h = $('bXH'), b = this; h.className = 'bad'; h.textContent = '';
      if (!confirm('Hesabın ve bütün verilerin kalıcı olarak silinecek. Geri alınamaz.\n\nDevam edilsin mi?')) return;
      if ((prompt('Onay için büyük harflerle SİL yaz:', '') || '').trim().toLocaleUpperCase('tr-TR') !== 'SİL') { h.textContent = 'Onay yazısı eşleşmedi, hesap silinmedi.'; return; }
      b.disabled = true; h.className = 'mut'; h.textContent = 'Siliniyor...';
      try { await hesapSil(cl, BEN); }
      catch (x) { h.className = 'bad'; h.textContent = /hesabimi_sil|function|schema cache/i.test(x.message) ? 'Hesap silme şu an kullanılamıyor (sunucu ayarı eksik). Lütfen yöneticiye bildir.' : 'Silinemedi: ' + x.message; b.disabled = false; return; }
      try { await cl.auth.signOut(); } catch (e) {}
      try { Object.keys(localStorage).filter(function (k) { return /^fen_/.test(k); }).forEach(function (k) { localStorage.removeItem(k); }); sessionStorage.clear(); } catch (e) {}
      alert('Hesabın silindi.'); location.hash = '#/ana'; location.reload();
    };
  }
  /* depodaki kendi dosyaları (office-files düz klasör, lesson-files alt klasörlü) önce silinir, sonra veritabanı işlevi */
  async function klasorSil(cl, kova, onek, derin) {
    var r = await cl.storage.from(kova).list(onek, { limit: 1000 }); if (r.error || !r.data) return;
    var dosyalar = [], i;
    for (i = 0; i < r.data.length; i++) { var o = r.data[i], p = onek + '/' + o.name; if (o.id) dosyalar.push(p); else if (derin < 6) await klasorSil(cl, kova, p, derin + 1); }
    for (i = 0; i < dosyalar.length; i += 100) await cl.storage.from(kova).remove(dosyalar.slice(i, i + 100));
  }
  async function hesapSil(cl, ben) {
    if (!ben || !ben.id || ben.admin || ben.gibi) throw new Error('Bu hesap buradan silinemez.');
    for (var k of ['office-files', 'lesson-files']) { try { await klasorSil(cl, k, ben.id, 0); } catch (e) { console.warn('depo silinemedi', k, e); } }
    var r = await cl.rpc('hesabimi_sil'); if (r && r.error) throw new Error(r.error.message);
  }
  F.bilgilerimUI = { render: render, hazirla: hazirla, bransSecili: bransSecili, BRANSLAR: BRANSLAR, hesapSil: hesapSil };
})(window);
