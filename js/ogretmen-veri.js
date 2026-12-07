/* Öğretmen paneli veri katmanı (Supabase). Tablolar eski siteyle aynı:
   branches, students(plus,minus,quiz,scale), units_sections, activities, lesson_contents, student_progress, quiz_results, report_templates.
   Eski hatalar düzeltildi:
   - Eski kod tüm tabloları süzmeden çekiyordu (select('*') tüm okullar). Burada her sorgu teacher_id ile sınırlı.
   - Eski kod öğrenciyi grade+branch+school_no ile güncelliyordu: aynı şube adına sahip BAŞKA öğretmenin öğrencisi de değişiyordu. Burada id ile.
   - Toplu eklemede "Not Bilgisi" satırları tüm öğretmenlerden siliniyordu. Burada yalnızca kendi şuben. */
(function (root) {
  'use strict';
  var F = root.FEN, O = F.ogretmen, KOVA = 'lesson-files';
  function hata(r) { if (r && r.error) throw new Error(r.error.message || String(r.error)); return r ? r.data : null; }

  function Veri(client, ben) {
    this.c = client; this.ben = ben; this.adminler = null;
    this.d = { subeler: {}, uniteler: {}, etkinlikler: {}, icerikler: {} }; // sınıf → ...
  }
  Veri.prototype.damga = function (satir) { var x = Object.assign({}, satir); x.teacher_id = this.ben.id; if (this.ben.okulId) x.school_id = this.ben.okulId; return x; };
  // Müfredat (ünite, etkinlik, rapor şablonu): kendi + branşı tutan yönetici satırları (yonetici.mufredatSuz)
  Veri.prototype.mufredatSahipleri = async function () {
    if (this.adminler) return this.adminler;
    var r = hata(await this.c.from('teachers').select('id, subject, is_admin').eq('is_admin', true)) || [];
    this.adminSatir = r;
    var ids = r.map(function (t) { return t.id; });
    if (ids.indexOf(this.ben.id) < 0) ids.unshift(this.ben.id);
    return (this.adminler = ids);
  };
  Veri.prototype.suz = function (satirlar) { return F.yonetici.mufredatSuz(satirlar, this.ben.id, this.ben.ders, this.adminSatir || [], F.dersBul); };
  Veri.prototype.yukle = async function () {
    var c = this.c, id = this.ben.id, sah = await this.mufredatSahipleri(), d = { subeler: {}, uniteler: {}, etkinlikler: {}, icerikler: {} }, BS = F.yonetici.bransliSorgu;
    var res = await Promise.all([
      c.from('branches').select('id, grade, branch_name').eq('teacher_id', id),
      c.from('students').select('id, grade, branch, school_no, name, plus, minus, quiz, scale').eq('teacher_id', id),
      BS(function (k) { return c.from('units_sections').select(k).in('teacher_id', sah); }, 'grade, unit_name, section_name, teacher_id'),
      BS(function (k) { return c.from('activities').select(k).in('teacher_id', sah); }, 'grade, unit_name, section_name, activity_name, criteria, scale_type, teacher_id'),
      c.from('lesson_contents').select('*').eq('teacher_id', id).eq('is_active', true).order('sort_order', { ascending: true })
    ]);
    var br = hata(res[0]) || [], st = hata(res[1]) || [], us = this.suz(hata(res[2]) || []), ac = this.suz(hata(res[3]) || []), lc = hata(res[4]) || [];
    var sube = function (g, b) { g = String(g); (d.subeler[g] = d.subeler[g] || {}); return (d.subeler[g][b] = d.subeler[g][b] || []); };
    br.forEach(function (r) { if (r.grade && r.branch_name) sube(r.grade, r.branch_name); });
    st.forEach(function (r) {
      if (!r.grade || !r.branch) return;
      sube(r.grade, r.branch).push({ id: r.id, no: r.school_no, ad: r.name || '', plus: r.plus || 0, minus: r.minus || 0, quiz: r.quiz || {}, scale: r.scale || {} });
    });
    Object.keys(d.subeler).forEach(function (g) { Object.keys(d.subeler[g]).forEach(function (b) { d.subeler[g][b].sort(function (x, y) { return (parseInt(x.no, 10) || 0) - (parseInt(y.no, 10) || 0); }); }); });
    us.forEach(function (r) {
      var g = String(r.grade || ''), u = String(r.unit_name || '').trim(); if (!g || !u) return;
      var L = (d.uniteler[g] = d.uniteler[g] || []), x = L.filter(function (k) { return k.ad === u; })[0];
      if (!x) L.push(x = { ad: u, bolumler: [] });
      var s = String(r.section_name || '').trim(); if (s && s !== 'Genel' && x.bolumler.indexOf(s) < 0) x.bolumler.push(s);
    });
    ac.forEach(function (r) {
      var g = String(r.grade || ''); if (!g) return;
      var a = { name: String(r.activity_name || '').trim(), unit: String(r.unit_name || '').trim(), section: String(r.section_name || '').trim(), criteria: r.criteria || null, scale_type: r.scale_type || '1-4' };
      var L = (d.etkinlikler[g] = d.etkinlikler[g] || []);
      if (!L.some(function (k) { return k.name === a.name && k.unit === a.unit && k.section === a.section; })) L.push(a);
    });
    lc.forEach(function (r) {
      var g = String(r.grade || ''); if (!g) return;
      (d.icerikler[g] = d.icerikler[g] || []).push({ id: r.id, unit: r.unit_name, section: r.section_name, type: r.content_type, title: r.title, description: r.description || '',
        file_url: r.file_url, file_path: r.file_path, experiment_url: r.experiment_url, quiz_data: r.quiz_data || [], sort_order: r.sort_order || 0, locked: O.kilitli(r), _ham: r });
    });
    this.d = d; return d;
  };

  /* ---- şube ---- */
  // Aynı derste şube başka öğretmendeyse eklenmez (eski branchTaken)
  Veri.prototype.subeEkle = async function (sinif, tam) {
    var c = this.c, var_ = hata(await c.from('branches').select('teacher_id').eq('grade', sinif).eq('branch_name', tam)) || [];
    var digerIds = var_.map(function (r) { return r.teacher_id; }).filter(function (x) { return x && x !== this.ben.id; }, this);
    if (var_.some(function (r) { return r.teacher_id === this.ben.id; }, this)) throw new Error('Bu şube zaten listende.');
    if (digerIds.length) {
      var t = hata(await c.from('teachers').select('id, subject, school_id').in('id', digerIds)) || [], ben = this.ben, bd = F.dersBul ? F.dersBul(ben.ders) : ben.ders;
      if (t.some(function (x) { return (F.dersBul ? F.dersBul(x.subject) : x.subject) === bd && (!ben.okulId || x.school_id === ben.okulId); })) throw new Error('Bu şube bu derste başka bir öğretmende.');
    }
    hata(await c.from('branches').insert([this.damga({ grade: sinif, branch_name: tam })]));
  };
  Veri.prototype.subeSil = async function (sinif, tam) {
    hata(await this.c.from('students').delete().eq('teacher_id', this.ben.id).eq('grade', sinif).eq('branch', tam));
    hata(await this.c.from('branches').delete().eq('teacher_id', this.ben.id).eq('grade', sinif).eq('branch_name', tam));
  };

  /* ---- öğrenci ---- */
  Veri.prototype.ogrenciEkle = async function (sinif, sube, liste) {
    var mevcut = {}; ((this.d.subeler[sinif] || {})[sube] || []).forEach(function (s) { mevcut[parseInt(s.no, 10)] = 1; });
    var yeni = liste.filter(function (s) { return !mevcut[s.no]; }).map(function (s) { return this.damga({ grade: sinif, branch: sube, school_no: s.no, name: s.ad, plus: 0, minus: 0, quiz: {}, scale: {} }); }, this);
    // e-Okul'dan yanlışlıkla gelen "Not Bilgisi" satırları: yalnızca bu öğretmenin bu şubesinde
    await this.c.from('students').delete().eq('teacher_id', this.ben.id).eq('grade', sinif).eq('branch', sube).or('name.ilike.%Not Bilgisi%,name.ilike.%NOT BILGISI%,name.ilike.%NOT BİLGİSİ%');
    if (yeni.length) hata(await this.c.from('students').insert(yeni));
    return { eklenen: yeni.length, atlanan: liste.length - yeni.length };
  };
  Veri.prototype.ogrenciGuncelle = async function (id, alanlar) { hata(await this.c.from('students').update(alanlar).eq('id', id).eq('teacher_id', this.ben.id)); };
  Veri.prototype.ogrenciSil = async function (id) { hata(await this.c.from('students').delete().eq('id', id).eq('teacher_id', this.ben.id)); };

  /* ---- ünite / bölüm (öğretmenin kendi müfredat satırı) ---- */
  Veri.prototype.uniteEkle = async function (sinif, unite, bolum) { hata(await this.c.from('units_sections').insert([this.damga({ grade: sinif, unit_name: unite, section_name: bolum || 'Genel' })])); };

  /* ---- rapor şablonu ---- */
  Veri.prototype.raporMetni = async function (sinif, unite, bolum) {
    var sah = await this.mufredatSahipleri(), id = this.ben.id, c = this.c;
    var r = this.suz(hata(await F.yonetici.bransliSorgu(function (k) { return c.from('report_templates').select(k).in('teacher_id', sah).eq('grade', sinif).eq('unit_name', unite).eq('section_name', bolum); }, 'report_text, teacher_id')) || []);
    var kendi = r.filter(function (x) { return x.teacher_id === id && x.report_text; })[0], ortak = r.filter(function (x) { return x.report_text; })[0];
    return (kendi || ortak || {}).report_text || '';
  };

  /* ---- içerik ---- */
  Veri.prototype.dosyaYukle = async function (yol, dosya) {
    var s = this.c.storage.from(KOVA), up = await s.upload(yol, dosya, { upsert: false, contentType: dosya.type || undefined });
    if (up.error) throw new Error('Dosya yüklenemedi: ' + up.error.message);
    var url = '';
    try { var sg = await s.createSignedUrl(yol, 60 * 60 * 24 * 365); if (!sg.error && sg.data) url = sg.data.signedUrl; } catch (e) {}
    if (!url) url = s.getPublicUrl(yol).data.publicUrl;
    return url;
  };
  Veri.prototype.icerikEkle = async function (satir) {
    var L = this.d.icerikler[satir.grade] || [];
    satir.sort_order = L.length ? Math.max.apply(null, L.map(function (l) { return l.sort_order || 0; })) + 1 : 0;
    hata(await this.c.from('lesson_contents').insert([this.damga(satir)]));
  };
  Veri.prototype.icerikSil = async function (l) {
    if (l.file_path) { try { await this.c.storage.from(KOVA).remove([l.file_path]); } catch (e) {} }
    hata(await this.c.from('lesson_contents').delete().eq('id', l.id).eq('teacher_id', this.ben.id));
  };
  // Bölümdeki tüm içerikleri kilitle/aç. 'locked' sütunu yoksa açıklamadaki |LOCKED işareti kullanılır (eski siteyle uyumlu)
  Veri.prototype.kilitle = async function (liste, kilit) {
    for (var i = 0; i < liste.length; i++) {
      var l = liste[i], desc = O.kilitAciklama(l.description, kilit);
      var r = await this.c.from('lesson_contents').update({ description: desc, locked: kilit }).eq('id', l.id).eq('teacher_id', this.ben.id);
      if (r.error) hata(await this.c.from('lesson_contents').update({ description: desc }).eq('id', l.id).eq('teacher_id', this.ben.id));
    }
  };
  /* ---- ilerleme / quiz sonuçları ---- */
  Veri.prototype.ilerleme = async function (ogrIds, icerikIds) {
    if (!ogrIds.length || !icerikIds.length) return { progress: [], quizler: [] };
    var r = await Promise.all([
      this.c.from('student_progress').select('*').in('student_id', ogrIds).in('content_id', icerikIds),
      this.c.from('quiz_results').select('student_id, content_id, score, is_finished, finished_at').in('student_id', ogrIds).in('content_id', icerikIds)
    ]);
    return { progress: hata(r[0]) || [], quizler: hata(r[1]) || [] };
  };

  F.OgretmenVeri = Veri;
})(typeof window !== 'undefined' ? window : globalThis);
