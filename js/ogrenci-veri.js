/* Öğrenci paneli veri katmanı (Supabase, giriş yapmadan: anon anahtar). Eski siteyle aynı tablolar.
   Eski hatalar düzeltildi:
   - Eski giriş o sınıftaki TÜM okulların öğrencilerini çekip tarayıcıda arıyordu. Burada sınıf + okul no ile daraltılır.
   - Eski site içerik açılınca is_completed:true yazıyordu. Burada yalnızca ilerleme.js eşiği aşılınca.
   - schema_v3 (percent, last_position, watched, updated_at) çalıştırılmamışsa yalnızca eski sütunlar yazılır. */
(function (root) {
  'use strict';
  var F = root.FEN, OG = F.ogrenci;
  function hata(r) { if (r && r.error) throw new Error(r.error.message || String(r.error)); return r ? r.data : null; }
  var V3 = ['percent', 'last_position', 'watched', 'updated_at'];

  function Veri(client) { this.c = client; this.v3yok = false; }
  Veri.prototype.okullar = async function () { return (hata(await this.c.from('schools').select('id, name').order('name', { ascending: true })) || []); };
  Veri.prototype.okulAdlari = async function (ids) {
    ids = (ids || []).filter(Boolean); if (!ids.length) return {};
    var m = {}; (hata(await this.c.from('schools').select('id, name').in('id', ids)) || []).forEach(function (o) { m[o.id] = o.name; }); return m;
  };
  // sınıf ve şubeler (giriş listeleri). okulId verilmezse tüm okulların şubeleri birleşir (FAZ 4: girişte okul seçilmez)
  Veri.prototype.subeler = async function (okulId, sinif) {
    var q = this.c.from('branches').select('grade, branch_name'); if (okulId) q = q.eq('school_id', okulId); if (sinif) q = q.eq('grade', sinif);
    var r = hata(await q) || [], out = {};
    r.forEach(function (b) { var g = String(b.grade || ''), s = OG.subeKisa(b.branch_name); if (!g || !s) return; (out[g] = out[g] || []); if (out[g].indexOf(s) < 0) out[g].push(s); });
    Object.keys(out).forEach(function (g) { out[g].sort(function (a, b) { return a.localeCompare(b, 'tr'); }); });
    return out;
  };
  Veri.prototype.giris = async function (g) {
    var no = parseInt(g.no, 10); if (!(no > 0)) throw new Error('Okul numarasını yaz.');
    var satirlar = hata(await this.c.from('students').select('id, grade, branch, school_no, name, plus, minus, quiz, scale, teacher_id').eq('grade', g.sinif).eq('school_no', no)) || [];
    var tids = satirlar.map(function (r) { return r.teacher_id; }).filter(Boolean);
    var ogr = tids.length ? (hata(await this.c.from('teachers').select('id, full_name, subject, school_id').in('id', tids)) || []) : [];
    return OG.girisEsle(satirlar, ogr, g);
  };
  // Seçilen dersin müfredatı ve içerikleri (kilitli içerik öğrenciye gelmez)
  Veri.prototype.dersYukle = async function (d) {
    var c = this.c, adm = hata(await c.from('teachers').select('id, subject').eq('is_admin', true)) || [], Y = F.yonetici;
    var sah = [d.ogretmenId].concat(adm.map(function (t) { return t.id; })), suz = function (r) { if (r && !r.error) r.data = Y.mufredatSuz(r.data || [], d.ogretmenId, d.ders, adm, F.dersBul); return r; };
    var r = await Promise.all([
      Y.bransliSorgu(function (k) { return c.from('units_sections').select(k).eq('grade', d.sinif).in('teacher_id', sah); }, 'unit_name, section_name, teacher_id').then(suz),
      Y.bransliSorgu(function (k) { return c.from('activities').select(k).eq('grade', d.sinif).in('teacher_id', sah); }, 'unit_name, section_name, activity_name, criteria, scale_type, teacher_id').then(suz),
      // is_active boş (eski kayıt) içerik de gelir; yalnız açıkça false olan gizlenir (aşağıda)
      c.from('lesson_contents').select('*').eq('teacher_id', d.ogretmenId).eq('grade', d.sinif).order('sort_order', { ascending: true }),
      c.from('students').select('id, school_no, name, plus, minus, quiz, scale').eq('id', d.ogrenci.id),
      d.okulId ? c.from('schools').select('name, academic_year').eq('id', d.okulId) : Promise.resolve({ data: [] }),
      // bitmiş quiz sonucu olan quiz zincirde "bitti" sayılır (ilerleme satırı yazılamamış ya da eski kayıt olsa da sonraki içerik kilitli kalmasın)
      c.from('quiz_results').select('content_id, is_finished').eq('student_id', d.ogrenci.id).then(function (x) { return x; }, function () { return { data: [] }; })
    ]);
    var quizBitti = {}; ((r[5] && !r[5].error && r[5].data) || []).forEach(function (q) { if (q.is_finished !== false && q.content_id) quizBitti[q.content_id] = 1; });
    var uniteler = [];
    (hata(r[0]) || []).forEach(function (x) {
      var u = String(x.unit_name || '').trim(), b = String(x.section_name || '').trim(); if (!u) return;
      var k = uniteler.filter(function (y) { return y.ad === u; })[0]; if (!k) uniteler.push(k = { ad: u, bolumler: [] });
      if (b && b !== 'Genel' && k.bolumler.indexOf(b) < 0) k.bolumler.push(b);
    });
    var acts = [];
    (hata(r[1]) || []).forEach(function (x) {
      var a = { name: String(x.activity_name || '').trim(), unit: String(x.unit_name || '').trim(), section: String(x.section_name || '').trim(), criteria: x.criteria || null, scale_type: x.scale_type || '1-4' };
      if (!acts.some(function (y) { return y.name === a.name && y.unit === a.unit && y.section === a.section; })) acts.push(a);
    });
    var icerik = (hata(r[2]) || []).filter(function (l) { return l.is_active !== false && !F.ogretmen.kilitli(l); }).map(function (l) {
      return { id: l.id, grade: String(l.grade), unit: String(l.unit_name || '').trim(), section: String(l.section_name || '').trim(), type: OG.turDuz(l.content_type), title: l.title || '', description: l.description || '', file_url: l.file_url, experiment_url: l.experiment_url, quiz_data: OG.quizVeri(l.quiz_data), sort_order: l.sort_order || 0 };
    });
    // FAZ 5 quiz görünürlüğü: içeriğin ünite/bölümü müfredat listesinde yoksa (öğretmenin kendi eklediği bölüm, "Genel", yazım farkı) içerik hiç listelenmiyordu
    OG.icerikleriYerlestir(uniteler, icerik);
    var guncel = (hata(r[3]) || [])[0]; // notlar giriş anından sonra değişmiş olabilir
    if (guncel) Object.assign(d.ogrenci, { plus: guncel.plus || 0, minus: guncel.minus || 0, quiz: guncel.quiz || {}, scale: guncel.scale || {} });
    var okul = (hata(r[4]) || [])[0] || {};
    return { uniteler: uniteler, etkinlikler: acts, icerikler: icerik, quizBitti: quizBitti, okul: okul.name || '', yil: okul.academic_year || '' };
  };
  Veri.prototype.ilerlemeler = async function (ogrId) { return hata(await this.c.from('student_progress').select('*').eq('student_id', ogrId)) || []; };
  Veri.prototype.ilerlemeYaz = async function (satir) {
    var s = Object.assign({}, satir);
    if (this.v3yok) V3.forEach(function (k) { delete s[k]; });
    var r = await this.c.from('student_progress').upsert([s], { onConflict: 'student_id,content_id' });
    if (r.error && !this.v3yok && /percent|last_position|watched|updated_at|column/i.test(r.error.message || '')) {
      this.v3yok = true; return this.ilerlemeYaz(satir); // schema_v3 çalıştırılmamış
    }
    hata(r);
  };
  Veri.prototype.quizSonucu = async function (ogrId, icerikId) {
    return OG.sonDeneme(hata(await this.c.from('quiz_results').select('*').eq('student_id', ogrId).eq('content_id', icerikId)) || []);
  };
  // bir quizi bitiren bütün öğrencilerin sonuçları (sıralama için; yalnız puan, şube ve öğrenci kimliği)
  Veri.prototype.quizHerkes = async function (icerikId) { return hata(await this.c.from('quiz_results').select('student_id, branch, grade, score, correct_count, total_questions, is_finished, finished_at').eq('content_id', icerikId)) || []; };
  Veri.prototype.quizSonuclarim = async function (ogrId) { return hata(await this.c.from('quiz_results').select('*').eq('student_id', ogrId)) || []; };
  Veri.prototype.quizKaydet =async function (satir) { hata(await this.c.from('quiz_results').insert([satir])); };

  F.OgrenciVeri = Veri;
})(typeof window !== 'undefined' ? window : globalThis);
