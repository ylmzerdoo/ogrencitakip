/* MEB öğretim programı (ünite/tema) sayfası: iki sütunlu metni (etiket | değer) bölümlere ayırır.
   Girdi: pdftotext -layout çıktısı (tarayıcıda pdf.js konumlarından aynı biçim kurulur). */
(function (root) {
  var KANON = [ // [standart tür, [etiketler]]
    ['ders_saati', ['ders saati']], ['alan', ['alan becerileri']], ['kavramsal', ['kavramsal beceriler']], ['egilim', ['eğilimler']],
    ['sdb', ['sosyal-duygusal öğrenme becerileri']], ['deger', ['değerler']], ['okuryazarlik', ['okuryazarlık becerileri']],
    ['disiplin', ['disiplinler arası ilişkiler']], ['beceri_iliski', ['beceriler arası ilişkiler']],
    ['cikti', ['öğrenme çıktıları ve süreç bileşenleri', 'öğrenme çıktıları']], ['icerik', ['içerik çerçevesi']], ['kavram', ['anahtar kavramlar']],
    ['kanit', ['öğrenme kanıtları (ölçme ve değerlendirme)', 'öğrenme kanıtları']], ['kabul', ['temel kabuller']], ['on', ['ön değerlendirme süreci']],
    ['kopru', ['köprü kurma']], ['uygulama', ['öğrenme-öğretme uygulamaları']], ['zengin', ['zenginleştirme']], ['destek', ['destekleme']],
    ['atolye', ['atölye çalışmaları']], ['baslik_pab', ['programlar arası bileşenler']], ['baslik_yasanti', ['öğrenme-öğretme yaşantıları']], ['baslik_farklilastirma', ['farklılaştırma']]
  ];
  function n(s) { return s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); }
  function kanonBul(buf, tam) { var b = n(buf); for (var i = 0; i < KANON.length; i++) for (var j = 0; j < KANON[i][1].length; j++) { var e = KANON[i][1][j]; if (tam ? b === e : (e.indexOf(b) === 0 && b.length >= 4)) return KANON[i][0]; } return null; }
  function sutun(satirlar) { // değer sütununun başlangıcı: etiket+değer satırlarında ikinci kümenin en sık başlangıç kolonu
    var say = {}; satirlar.forEach(function (l) { var m = /^( {2,8})\S.*?( {3,})\S/.exec(l); if (m) { var c = m[0].length - 1; say[c] = (say[c] || 0) + 1; } });
    var en = 0, kol = 40; Object.keys(say).forEach(function (k) { if (say[k] > en) { en = say[k]; kol = +k; } }); return kol; }
  function ayristir(metin) {
    var L = metin.split('\n'), V = sutun(L), bol = [], cur = null, buf = '', bekle = [];
    L.forEach(function (l) {
      if (/^\s*https?:\/\//.test(l) || /^\d+\.\d+\.\d{4}/.test(l.trim()) || /^\s*Güncelleme tarihi/.test(l)) return;
      var sol = l.slice(0, V - 1).trim(), sag = l.slice(V - 1).trim(), girinti = (/^ */.exec(l)[0] || '').length;
      if (sol && girinti <= 8) {
        var tam = kanonBul(buf ? buf + ' ' + sol : sol, true), onek = kanonBul(buf ? buf + ' ' + sol : sol, false);
        if (tam || onek || (!buf && sag && sol.length < 45)) {
          buf = buf ? buf + ' ' + sol : sol;
          if (!tam && onek && sag) bekle.push(sag);
          if (tam || !onek) { cur = { ad: buf, tur: kanonBul(buf, true) || 'diger', metin: bekle.splice(0) }; bol.push(cur); buf = ''; }
          if (sag && cur && (tam || !onek)) cur.metin.push(sag);
          return;
        }
        if (buf) { buf = ''; }
      }
      if (cur) { var t = sol && girinti > 8 ? sol : ''; var par = (t + ' ' + sag).trim(); if (par) cur.metin.push(par); }
    });
    return bol.map(function (b) { return { ad: b.ad, tur: b.tur, metin: b.metin.join('\n') }; });
  }
  var api = { ayristir: ayristir, KANON: KANON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { program: api });
})(typeof window !== 'undefined' ? window : globalThis);
