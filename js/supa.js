/* Supabase: eski sitedeki aynı proje ve aynı giriş. Öğretmen/okul/müdür bilgisi oradan gelir. */
(function () {
  var URL = 'https://vaocsboltekfjknovpih.supabase.co', KEY = 'sb_publishable_kctB4Az-JC9la65xOcLHmg_1n9XAufj';
  var client = (window.supabase && window.supabase.createClient) ? window.supabase.createClient(URL, KEY) : null;
  window.FEN = window.FEN || {};
  window.FEN.supa = {
    var: !!client,
    async oturum() { if (!client) return null; var r = await client.auth.getSession(); return (r.data && r.data.session) || null; },
    async giris(email, parola) {
      if (!client) throw new Error('Bağlantı kütüphanesi yüklenemedi (internet?).');
      var r = await client.auth.signInWithPassword({ email: email, password: parola });
      if (r.error) throw new Error(/invalid/i.test(r.error.message) ? 'E-posta veya parola yanlış.' : r.error.message);
      return r.data.session;
    },
    // Yeni öğretmen: eski sitenin kullandığı register_teacher işlevi (hesabı onaylı açar, okulu bulur ya da açar), sonra giriş
    async kaydol(o) {
      if (!client) throw new Error('Bağlantı kütüphanesi yüklenemedi (internet?).');
      if (!o.ad || !o.email || !o.okul || !o.mudur) throw new Error('Ad, e-posta, okul ve müdür gerekli.');
      var r = await client.rpc('register_teacher', { target_email: o.email, target_password: o.parola, target_name: o.ad, target_subject: o.brans, target_school: o.okul, target_principal: o.mudur, target_deputies: o.yardimcilar || '' });
      if (r.error) throw new Error(/register_teacher|schema cache|does not exist|could not find/i.test(r.error.message || '') ? 'Kayıt veritabanında açık değil (register_teacher işlevi yok).' : r.error.message);
      return this.giris(o.email, o.parola);
    },
    istemci: function () { return client; },
    async yoneticiId() { if (!client) return ''; var r = await client.from('teachers').select('id').eq('is_admin', true).limit(1); return ((r.data || [])[0] || {}).id || ''; },
    async cikis() { if (client) await client.auth.signOut(); },
    // Giriş yapmış öğretmenin bilgileri
    async ben() {
      var ses = await this.oturum(); if (!ses) return null;
      var u = ses.user, t = await client.from('teachers').select('*').eq('user_id', u.id);
      var row = (t.data || [])[0];
      if (!row && u.email) { var t2 = await client.from('teachers').select('*').ilike('email', u.email); row = (t2.data || [])[0]; }
      if (!row) throw new Error('Bu hesap için öğretmen kaydı bulunamadı.');
      return this.bilgi(row);
    },
    // Yönetici "öğretmen gibi gir": o öğretmenin satırından aynı biçimde bilgi
    async ogretmen(id) {
      var t = await client.from('teachers').select('*').eq('id', id); if (t.error) throw new Error(t.error.message);
      var row = (t.data || [])[0]; if (!row) throw new Error('Öğretmen bulunamadı.');
      return this.bilgi(row);
    },
    async bilgi(row) {
      var sch = row.school_id ? await client.from('schools').select('*').eq('id', row.school_id) : { data: [] };
      var br = await client.from('branches').select('grade, branch_name').eq('teacher_id', row.id);
      var okul = (sch.data || [])[0] || {};
      var subeler = (br.data || []).map(function (b) { return String(b.branch_name || '').trim(); }).filter(Boolean);
      subeler = subeler.filter(function (x, i) { return subeler.indexOf(x) === i; }).sort(function (a, b) { return a.localeCompare(b, 'tr', { numeric: true }); });
      return { id: row.id, okulId: row.school_id || null, ogretmen: row.full_name || '', ders: row.subject || '', okul: okul.name || '', yil: okul.academic_year || '', mudur: okul.principal || '',
        yardimcilar: String(okul.deputies || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean), subeler: subeler, admin: !!row.is_admin };
    }
  };
})();
