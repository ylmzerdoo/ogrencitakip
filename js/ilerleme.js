/* Öğrenci ilerleme takibi (video + slayt). Saf mantık; arayüz/Supabase ayrı.
   Video: yalnızca gerçekten OYNATILARAK geçen saniyeler sayılır; ileri sarma sayılmaz. Tamamlama eşiği %90 (benzersiz saniye).
   Slayt: bir slayt en az `minSn` saniye açık kaldıysa görülmüş sayılır; hepsi görülünce tamamlanır. */
(function (root) {
  function aralikEkle(a, bas, son) { // a: [[b,s],...] birleşik, sıralı
    var out = [], b = bas, s = son, yerlesti = false;
    a.forEach(function (r) { if (r[1] < b) out.push(r); else if (r[0] > s) { if (!yerlesti) { out.push([b, s]); yerlesti = true; } out.push(r); } else { b = Math.min(b, r[0]); s = Math.max(s, r[1]); } });
    if (!yerlesti) out.push([b, s]); return out;
  }
  function toplam(a) { return a.reduce(function (t, r) { return t + (r[1] - r[0]); }, 0); }
  function video(sure, kayit, opt) {
    opt = opt || {}; var esik = opt.esik || 90, ara = opt.aralik || 2, a = (kayit && kayit.izlenen) ? kayit.izlenen.map(function (r) { return r.slice(); }) : [], son = null, konum = (kayit && kayit.konum) || 0, bitti = !!(kayit && kayit.tamam);
    var o = {
      tik: function (t, oynuyor) { // her ~aralik sn'de çağır
        konum = t;
        if (!oynuyor) { son = null; return o.durum(); }
        if (son !== null) { var d = t - son; if (d > 0 && d <= ara * 2.5) a = aralikEkle(a, Math.floor(son), Math.ceil(t)); } // büyük sıçrama = sarma, sayılmaz
        son = t; if (o.yuzde() >= esik) bitti = true; return o.durum();
      },
      yuzde: function () { return sure > 0 ? Math.min(100, Math.round(toplam(a) / sure * 100)) : 0; },
      durum: function () { return { yuzde: o.yuzde(), konum: Math.floor(konum), izlenen: a, tamam: bitti }; }
    }; return o;
  }
  function slayt(sayfa, kayit, opt) {
    opt = opt || {}; var minSn = opt.minSn == null ? 3 : opt.minSn, gorulen = {}, bitti = !!(kayit && kayit.tamam), simdi = null, bas = 0, son = (kayit && kayit.konum) || 1;
    ((kayit && kayit.gorulen) || []).forEach(function (n) { gorulen[n] = 1; });
    var o = {
      ac: function (n, zaman) { o.kapat(zaman); simdi = n; son = n; bas = zaman; return o.durum(); },
      kapat: function (zaman) { o.yokla(zaman); simdi = null; },
      // açık slaytın süresini sıfırlamadan bakar (ekranda beklerken sayılması için)
      yokla: function (zaman) { if (simdi != null && zaman - bas >= minSn * 1000) gorulen[simdi] = 1; if (o.say() >= sayfa) bitti = true; return o.durum(); },
      // FAZ 7: "Sunumu Tamamladım" / son slaytta otomatik bitiş: tüm slaytlar görüldü, %100
      tamamla: function (zaman) { if (zaman != null) o.yokla(zaman); for (var i = 1; i <= sayfa; i++) gorulen[i] = 1; bitti = true; return o.durum(); },
      say: function () { return Object.keys(gorulen).length; },
      yuzde: function () { return sayfa > 0 ? Math.round(o.say() / sayfa * 100) : 0; },
      durum: function () { return { yuzde: o.yuzde(), konum: son, gorulen: Object.keys(gorulen).map(Number).sort(function (x, y) { return x - y; }), tamam: bitti }; }
    }; return o;
  }
  var API = { video: video, slayt: slayt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { ilerleme: API });
})(typeof window !== 'undefined' ? window : globalThis);
