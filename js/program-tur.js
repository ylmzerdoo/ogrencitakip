/* FAZ 7: İngilizce iki program (FEN.programTur).
   "Normal İngilizce" ve "Çoklu Yabancı Dil Eğitim Modeli (Proje Okulu)" = ÇYDEM. Branş kartı tek (İngilizce); program ayrı:
   - yönetici: Branşlar > İngilizce sayfasının üstündeki seçimle her programın çerçevesi ('cerceve/ingilizce' | 'cerceve/ingilizce_cydem'),
     öğretim programı PDF'i ve ünite/bölümleri (brans sütunu 'ingilizce' | 'ingilizce_cydem') ayrı tutulur.
   - öğretmen: seçimi Bilgilerim'de yapar; teachers.subject'in sonuna " - Çoklu Yabancı Dil (ÇYDEM)" eklenir (yeni sütun gerekmez;
     dersBul yine 'ingilizce' bulur, öğrenci paneli öğretmen satırından aynı bilgiyi okur).
   Bu dosya saf: node ile de çalışır. */
(function (root) {
  'use strict';
  var EK = ' - Çoklu Yabancı Dil (ÇYDEM)';
  var ADLAR = { normal: 'Normal İngilizce', cydem: 'Çoklu Yabancı Dil Eğitim Modeli (Proje Okulu)' };
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr'); }
  function dersBul(s) { var f = root.FEN && root.FEN.dersBul; return f ? f(s) : ''; }
  function ingilizceMi(ders) { return dersBul(ders) === 'ingilizce' || /^ingilizce(_cydem)?$/.test(String(ders || '')); }
  // öğretmenin kayıtlı branş yazısından program: 'normal' | 'cydem'
  function tur(ders) { return ingilizceMi(ders) && /çoklu|cydem|çydem|proje okulu/.test(kucuk(ders)) ? 'cydem' : 'normal'; }
  // Bilgilerim kaydı: branş yazısına program eki (İngilizce dışında ek atılır)
  function subjectYaz(ders, t) {
    var temel = String(ders || '').replace(/\s*-\s*çoklu yabancı dil.*$/i, '').replace(/\s*-\s*Çoklu Yabancı Dil.*$/, '').replace(/\s*\(?ÇYDEM\)?\s*$/i, '').trim();
    return ingilizceMi(temel) && t === 'cydem' ? temel + EK : temel;
  }
  // Ders kimliği + program → çerçeve / müfredat anahtarı ('ingilizce' | 'ingilizce_cydem'; diğer dersler aynen)
  function anahtar(dersId, t) { return dersId === 'ingilizce' && t === 'cydem' ? 'ingilizce_cydem' : dersId; }
  // Öğretmenin bir sınıftaki çerçeve kimliği: Sosyal 8 → İnkılap, İnkılap 5-7 → Sosyal, İngilizce ÇYDEM → ingilizce_cydem
  function cerceveId(ders, g) {
    var d = dersBul(ders) || ''; g = String(g || '');
    if (d === 'sosyal' && g === '8') return 'inkilap';
    if (d === 'inkilap' && g && g !== '8') return 'sosyal';
    return anahtar(d, tur(ders));
  }
  // FAZ 16: belgede yazılacak ders adı. Sosyal Bilgiler öğretmeni: 5-7 "Sosyal Bilgiler", 8 "T.C. İnkılap Tarihi ve Atatürkçülük".
  // Sınıf bilinmiyorsa ya da başka dersse yazı aynen kalır. g: '8', 8, '8/A' gibi.
  var INKILAP = 'T.C. İnkılap Tarihi ve Atatürkçülük', SOSYAL = 'Sosyal Bilgiler';
  function dersAdi(ders, g) {
    var d = dersBul(ders) || '', s = String(g == null ? '' : g).trim().charAt(0);
    if ((d === 'sosyal' || d === 'inkilap') && /[5-8]/.test(s)) return s === '8' ? INKILAP : SOSYAL;
    return String(ders || '');
  }
  // anahtar → [ders kimliği, program]
  function coz(an) { return an === 'ingilizce_cydem' ? ['ingilizce', 'cydem'] : [an, 'normal']; }
  function ad(t) { return ADLAR[t] || ADLAR.normal; }
  var API = { EK: EK, ADLAR: ADLAR, ingilizceMi: ingilizceMi, tur: tur, subjectYaz: subjectYaz, anahtar: anahtar, cerceveId: cerceveId, coz: coz, ad: ad, dersAdi: dersAdi, INKILAP: INKILAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { programTur: API });
})(typeof window !== 'undefined' ? window : globalThis);
