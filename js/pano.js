/* Pano görselleri (FEN.pano): belirli gün ve haftalar için renkli, yazdırılabilir A4 yatay sayfalar.
   Görseller KODDAN çizilir (SVG; internetten resim alınmaz): afiş (başlık + slogan + temaya göre süsler),
   harf kartları (başlığın her harfi renkli kartta, kesip panoya), söz kartları (çerçeveli), kesme süsleri.
   Öğretmenin kendi görselleri ayrı sayfaya sığdırılır.
   svgler(o) → [{tur, svg}] (ekran önizlemesi) ; resimler(o) → Promise [{veri: Uint8Array JPEG, gen: 750, yuk: 495}] (Word/PDF). */
(function (root) {
  var F = root.FEN = root.FEN || {};
  var W = 1500, H = 990, PX = 1600, PY = 1056;
  var FONT = '"Arial Black", "Arial Bold", Arial, sans-serif', FONT2 = 'Arial, Helvetica, sans-serif';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function UP(s) { return String(s == null ? '' : s).toLocaleUpperCase('tr-TR'); }
  function bos(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function rng(t) { var s = (t || 1) * 7919 % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* ---------- tema ---------- */
  var GOK = ['#e84a8a', '#3fa9f5', '#f7931e', '#57c84d', '#9b59d0', '#ffc61a', '#ef4444'];
  var TEMALAR = [
    { ad: 'engel', re: /engelli|otizm|disleksi/i, ikon: ['el', 'kalp', 'balon'], renk: GOK, zemin: 'koyu' },
    { ad: 'saglik', re: /sağlık|diş|diyabet|kanser|kızılay|yeşilay|ilk ?yardım|organ|lösemi|süt|iş sağlığı/i, ikon: ['arti', 'kalp', 'elma', 'dis'], renk: ['#e63946', '#2a9d8f', '#3fa9f5', '#f4a261', '#57c84d'], zemin: 'acik' },
    { ad: 'bayrak', re: /cumhuriyet|zafer|egemenlik|atatürk|şehit|gazi|istiklâl|istiklal|fethi|kût|demokrasi|kurtuluş|seçme ve seçilme|mehmet akif|ahilik/i, ikon: ['bayrak', 'yildiz', 'kalp', 'balon'], renk: ['#e30a17', '#1d3557', '#c1121f', '#e30a17', '#264b8c'], zemin: 'acik' },
    { ad: 'cocuk', re: /çocuk|öğrenci|ilköğretim/i, ikon: ['balon', 'yildiz', 'kalp', 'cicek'], renk: GOK, zemin: 'renkli' },
    { ad: 'doga', re: /orman|çevre|iklim|hava|su günü|enerji|hayvan|afet|turizm/i, ikon: ['agac', 'yaprak', 'damla', 'gunes', 'dunya'], renk: ['#2e9e44', '#3fa9f5', '#7cc242', '#f7b801', '#1d7fc4'], zemin: 'renkli' },
    { ad: 'bilim', re: /bilim|bilişim|teknoloji|girişimcilik|fikr|kişisel veri|madenci/i, ikon: ['atom', 'ampul', 'yildiz', 'dunya'], renk: ['#3a86ff', '#8338ec', '#ff006e', '#fb5607', '#06a77d'], zemin: 'koyu' },
    { ad: 'aile', re: /anne|baba|kadın|yaşlı/i, ikon: ['kalp', 'cicek', 'balon'], renk: ['#e84a8a', '#9b59d0', '#f7931e', '#ef4444', '#3fa9f5'], zemin: 'renkli' },
    { ad: 'egitim', re: /öğretmen|kütüphane|felsefe|hayat boyu|mevlana|etik|müze|tiyatro|vakıf|türk dünyası|vergi|tutum|tüketici|birleşmiş|insan hakları|mevlid/i, ikon: ['kitap', 'kalem', 'ampul', 'yildiz'], renk: GOK, zemin: 'acik' }
  ];
  var VARSAYILAN = { ad: 'genel', ikon: ['yildiz', 'balon', 'kalp', 'cicek'], renk: GOK, zemin: 'acik' };
  function tema(ad) { for (var i = 0; i < TEMALAR.length; i++) if (TEMALAR[i].re.test(ad || '')) return TEMALAR[i]; return VARSAYILAN; }

  function lum(h) { var r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255; return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  function karis(h, t) { var r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); function k(v) { return Math.round(v + (255 - v) * t).toString(16).padStart(2, '0'); } return '#' + k(r) + k(g) + k(b); }
  function koyu(h, t) { var r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); function k(v) { return Math.round(v * (1 - t)).toString(16).padStart(2, '0'); } return '#' + k(r) + k(g) + k(b); }

  /* ---------- süsler (100×100 kutuda) ---------- */
  function yildizNokta(cx, cy, R, r, aci) { var p = []; for (var i = 0; i < 10; i++) { var a = (aci || -90) * Math.PI / 180 + i * Math.PI / 5, q = i % 2 ? r : R; p.push((cx + q * Math.cos(a)).toFixed(1) + ',' + (cy + q * Math.sin(a)).toFixed(1)); } return p.join(' '); }
  var IKON = {
    kalp: function (c) { return '<path d="M50 90C20 66 4 50 4 30C4 14 16 4 30 4C40 4 47 10 50 18C53 10 60 4 70 4C84 4 96 14 96 30C96 50 80 66 50 90Z" fill="' + c + '"/><ellipse cx="27" cy="24" rx="8" ry="11" fill="#fff" opacity=".35" transform="rotate(-30 27 24)"/>'; },
    balon: function (c) { return '<path d="M50 72Q44 82 52 89T49 100" stroke="#666" stroke-width="1.6" fill="none"/><path d="M45 70L55 70L50 76Z" fill="' + koyu(c, .2) + '"/><ellipse cx="50" cy="38" rx="27" ry="33" fill="' + c + '"/><ellipse cx="40" cy="24" rx="6" ry="11" fill="#fff" opacity=".45" transform="rotate(20 40 24)"/>'; },
    yildiz: function (c) { return '<polygon points="' + yildizNokta(50, 53, 48, 20) + '" fill="' + c + '" stroke="' + koyu(c, .25) + '" stroke-width="2" stroke-linejoin="round"/>'; },
    el: function (c) {
      return '<g fill="' + c + '"><ellipse cx="50" cy="66" rx="25" ry="26"/><rect x="13" y="46" width="14" height="32" rx="7" transform="rotate(-42 20 62)"/>' +
        '<rect x="28" y="14" width="13" height="42" rx="6.5" transform="rotate(-12 34 42)"/><rect x="43.5" y="6" width="13" height="46" rx="6.5"/>' +
        '<rect x="59" y="12" width="13" height="42" rx="6.5" transform="rotate(10 65 40)"/><rect x="71" y="28" width="11" height="32" rx="5.5" transform="rotate(24 76 46)"/></g>';
    },
    bayrak: function () { return '<rect x="2" y="20" width="96" height="64" rx="3" fill="#e30a17"/><circle cx="34" cy="52" r="16" fill="#fff"/><circle cx="38" cy="52" r="12.8" fill="#e30a17"/><polygon points="' + yildizNokta(48, 52, 8, 3.2, 180) + '" fill="#fff"/>'; },
    arti: function (c) { return '<circle cx="50" cy="50" r="47" fill="#fff" stroke="' + c + '" stroke-width="5"/><rect x="38" y="16" width="24" height="68" rx="5" fill="' + c + '"/><rect x="16" y="38" width="68" height="24" rx="5" fill="' + c + '"/>'; },
    dis: function (c) { return '<path d="M30 8C14 8 8 24 12 42C16 58 21 70 25 88C27 97 36 97 38 87L44 65C46 59 54 59 56 65L62 87C64 97 73 97 75 88C79 70 84 58 88 42C92 24 86 8 70 8C62 8 56 13 50 13C44 13 38 8 30 8Z" fill="#fff" stroke="' + c + '" stroke-width="5"/><path d="M28 24Q34 18 42 22" stroke="' + c + '" stroke-width="4" fill="none" stroke-linecap="round"/>'; },
    elma: function (c) { return '<path d="M50 30C40 18 12 20 12 48C12 76 32 97 50 89C68 97 88 76 88 48C88 20 60 18 50 30Z" fill="' + c + '"/><path d="M50 30Q50 16 56 8" stroke="#6b4226" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="66" cy="16" rx="12" ry="6" fill="#57c84d" transform="rotate(-25 66 16)"/><ellipse cx="30" cy="42" rx="5" ry="10" fill="#fff" opacity=".35"/>'; },
    agac: function (c) { return '<rect x="44" y="58" width="12" height="38" rx="3" fill="#8b5a2b"/><circle cx="50" cy="36" r="28" fill="' + c + '"/><circle cx="30" cy="52" r="18" fill="' + koyu(c, .12) + '"/><circle cx="70" cy="52" r="18" fill="' + koyu(c, .12) + '"/>'; },
    yaprak: function (c) { return '<path d="M12 88C12 40 44 10 90 10C90 58 60 88 12 88Z" fill="' + c + '"/><path d="M14 86Q44 54 82 18" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>'; },
    damla: function (c) { return '<path d="M50 4C50 4 16 46 16 64C16 83 31 96 50 96C69 96 84 83 84 64C84 46 50 4 50 4Z" fill="' + c + '"/><ellipse cx="36" cy="64" rx="6" ry="12" fill="#fff" opacity=".45"/>'; },
    gunes: function (c) { var s = ''; for (var i = 0; i < 12; i++) s += '<rect x="47" y="2" width="6" height="18" rx="3" fill="' + c + '" transform="rotate(' + i * 30 + ' 50 50)"/>'; return s + '<circle cx="50" cy="50" r="26" fill="' + c + '"/>'; },
    dunya: function (c) { return '<circle cx="50" cy="50" r="45" fill="' + c + '"/><path d="M30 22C42 16 50 28 45 38C40 48 30 45 28 56C26 64 17 60 14 50C11 38 19 27 30 22Z" fill="#57c84d"/><path d="M62 52C72 47 85 56 80 70C76 81 63 85 58 76C54 67 55 56 62 52Z" fill="#57c84d"/><path d="M60 14C68 14 76 20 72 26C68 31 60 26 60 14Z" fill="#57c84d"/>'; },
    atom: function (c) { return '<g fill="none" stroke="' + c + '" stroke-width="5"><ellipse cx="50" cy="50" rx="45" ry="16"/><ellipse cx="50" cy="50" rx="45" ry="16" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="45" ry="16" transform="rotate(120 50 50)"/></g><circle cx="50" cy="50" r="9" fill="' + koyu(c, .2) + '"/>'; },
    ampul: function (c) { return '<path d="M50 6C32 6 20 20 20 36C20 50 30 56 34 66L66 66C70 56 80 50 80 36C80 20 68 6 50 6Z" fill="' + c + '"/><rect x="35" y="68" width="30" height="8" rx="3" fill="#9aa4b2"/><rect x="37" y="78" width="26" height="8" rx="3" fill="#7c8696"/><rect x="42" y="88" width="16" height="7" rx="3" fill="#5f6876"/><ellipse cx="38" cy="28" rx="6" ry="11" fill="#fff" opacity=".45"/>'; },
    kitap: function (c) { return '<path d="M50 26C38 16 20 16 6 22L6 84C20 78 38 78 50 88Z" fill="' + c + '"/><path d="M50 26C62 16 80 16 94 22L94 84C80 78 62 78 50 88Z" fill="' + koyu(c, .18) + '"/><g stroke="#fff" stroke-width="3" opacity=".75" stroke-linecap="round"><path d="M14 36Q28 32 42 38M14 48Q28 44 42 50M14 60Q28 56 42 62M58 38Q72 32 86 36M58 50Q72 44 86 48M58 62Q72 56 86 60"/></g>'; },
    kalem: function (c) { return '<g transform="rotate(45 50 50)"><rect x="40" y="2" width="20" height="14" rx="3" fill="#f4a6b8"/><rect x="40" y="16" width="20" height="6" fill="#bbb"/><rect x="40" y="22" width="20" height="54" fill="' + c + '"/><path d="M40 76L60 76L50 98Z" fill="#f2d2a0"/><path d="M46 90L54 90L50 98Z" fill="#333"/></g>'; },
    cicek: function (c) { var s = '<path d="M50 60Q48 80 52 98" stroke="#2e9e44" stroke-width="4" fill="none"/>'; for (var i = 0; i < 6; i++) s += '<circle cx="50" cy="20" r="15" fill="' + c + '" transform="rotate(' + i * 60 + ' 50 42)"/>'; return s + '<circle cx="50" cy="42" r="13" fill="#ffc61a"/>'; }
  };
  // güne özel semboller (js/pano-sembol.js) aynı kütüphaneye katılır
  if (F.panoSembol) Object.keys(F.panoSembol.S).forEach(function (k) { if (!IKON[k]) IKON[k] = F.panoSembol.S[k]; });
  // stk: çıkartma görünümü (beyaz kontur + hafif gölge; filtre svgAc'ın defs'inde)
  function ikon(ad, x, y, boy, renk, aci, stk) { var f = IKON[ad] || IKON.yildiz; return '<g' + (stk ? ' filter="url(#stk)"' : '') + ' transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (aci || 0).toFixed(1) + ') scale(' + (boy / 100).toFixed(3) + ') translate(-50 -50)">' + f(renk) + '</g>'; }
  var STK = '<defs><filter id="stk" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feFlood flood-color="#fff" result="f"/><feComposite in="f" in2="d" operator="in" result="w"/>' +
    '<feOffset in="d" dx="2" dy="3.5" result="o"/><feComponentTransfer in="o" result="g"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="g"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';

  /* ---------- yazı ölçüsü ---------- */
  var OLC = null;
  function olc(s, boy, font) {
    if (!OLC) { try { OLC = document.createElement('canvas').getContext('2d'); } catch (e) { OLC = null; } }
    if (!OLC) return String(s).length * boy * 0.62;
    OLC.font = (font === FONT2 ? '700 ' : '900 ') + boy + 'px ' + (font || FONT); return OLC.measureText(s).width;
  }
  function sar(metin, boy, gen, font) {
    var K = bos(metin).split(' ').filter(Boolean), L = [], s = '';
    K.forEach(function (k) { var t = s ? s + ' ' + k : k; if (s && olc(t, boy, font) > gen) { L.push(s); s = k; } else s = t; });
    if (s) L.push(s); return L;
  }
  function sigdir(metin, gen, enCok, buyuk, kucuk, font, yukSinir) {
    for (var b = buyuk; b >= kucuk; b -= 4) {
      var L = sar(metin, b, gen, font);
      if (L.length <= enCok && L.every(function (s) { return olc(s, b, font) <= gen; }) && (!yukSinir || L.length * b * 1.22 <= yukSinir)) return { boy: b, sat: L };
    }
    return { boy: kucuk, sat: sar(metin, kucuk, gen, font) };
  }

  /* ---------- zemin ---------- */
  function zeminBul(t, z) { return z === 'acik' || z === 'koyu' || z === 'renkli' ? z : t.zemin; }
  function zeminSvg(t, z, id) {
    if (z === 'koyu') return { svg: '<rect width="' + W + '" height="' + H + '" fill="#141a2e"/>', koyu: true };
    if (z === 'renkli') return { svg: '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + karis(t.renk[1], .78) + '"/><stop offset="1" stop-color="' + karis(t.renk[2] || t.renk[0], .8) + '"/></linearGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>', koyu: false };
    return { svg: '<rect width="' + W + '" height="' + H + '" fill="#fffdf7"/>', koyu: false };
  }
  function renkler(t, koyuZ) { var L = t.renk.filter(function (c) { var l = lum(c); return koyuZ ? l > 0.18 : l < 0.82; }); return L.length ? L : ['#e84a8a', '#3fa9f5']; }
  function kelimeSatiri(s, x, y, boy, R, bas, koyuZ) {
    var K = s.split(' '), sp = '';
    K.forEach(function (k, i) { sp += '<tspan fill="' + R[(bas + i) % R.length] + '">' + (i ? ' ' : '') + esc(k) + '</tspan>'; });
    var ort = 'x="' + x + '" y="' + y + '" font-size="' + boy + '" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" style="white-space:pre"';
    var golge = koyuZ ? '' : '<text ' + ort.replace('x="' + x + '" y="' + y + '"', 'x="' + (x + boy * 0.05) + '" y="' + (y + boy * 0.06) + '"') + ' fill="#000" opacity=".16" stroke="#000" stroke-width="' + (boy * 0.14).toFixed(1) + '" stroke-linejoin="round">' + esc(s) + '</text>';
    return golge + '<text ' + ort + ' stroke="#fff" stroke-width="' + (boy * 0.14).toFixed(1) + '" stroke-linejoin="round" paint-order="stroke">' + sp + '</text>';
  }
  function svgAc(ic, dikey) { var w = dikey ? DW : W, h = dikey ? DH : H; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + STK + ic + '</svg>'; }
  // güne özel konu (semboller, renkler, zemin, afiş düzeni); yoksa genel tema
  function temaGun(ad) {
    var t = tema(ad), k = F.panoSembol && F.panoSembol.konu(ad);
    return k ? { ad: t.ad, ikon: k.s, renk: k.r, zemin: k.z, duzen: k.d, ozel: true } : Object.assign({ duzen: 'cerceve' }, t);
  }
  // kenarlara serpiştirilmiş konfeti (yazı alanına girmez)
  function konfeti(r, R, n, kutu) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var x = 30 + r() * (W - 60), y = 30 + r() * (H - 60);
      if (kutu && x > kutu[0] && x < kutu[2] && y > kutu[1] && y < kutu[3]) continue;
      var c = R[i % R.length], b = 6 + r() * 10;
      s += i % 3 ? '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.toFixed(1) + '" fill="' + c + '" opacity=".55"/>' : '<polygon points="' + yildizNokta(x, y, b * 1.6, b * 0.7) + '" fill="' + c + '" opacity=".7"/>';
    }
    return s;
  }
  function yaziBlok(o, R, zm, x, gen, y0, y1, enCok, buyuk) {
    var p = [], tarih = bos(o.tarih), slogan = bos(o.slogan);
    // alan yüksekliğine sığana kadar başlık (ve onunla slogan) küçülür
    var T, S, yuk;
    for (var b = buyuk; ; b -= 6) {
      T = sigdir(UP(o.baslik), gen, enCok, b, 44); S = slogan ? sigdir(UP(slogan), gen - 20, 3, Math.min(72, Math.round(T.boy * 0.66)), 30) : null;
      yuk = (tarih ? 76 : 0) + T.sat.length * T.boy * 1.14 + (S ? 40 + S.sat.length * S.boy * 1.16 : 0);
      if (yuk <= y1 - y0 || b <= 50) break;
    }
    var y = y0 + Math.max(0, (y1 - y0 - yuk) / 2);
    if (tarih) { p.push('<text x="' + x + '" y="' + (y + 52) + '" font-size="52" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" fill="' + R[1 % R.length] + '" stroke="' + (zm.koyu ? '#141a2e' : '#fff') + '" stroke-width="8" paint-order="stroke">' + esc(UP(tarih)) + '</text>'); y += 76; }
    T.sat.forEach(function (st, k) { y += T.boy * 1.14; p.push(kelimeSatiri(st, x, y - T.boy * 0.2, T.boy, R, k * 2, zm.koyu)); });
    if (S) { y += 40; S.sat.forEach(function (st, k) { y += S.boy * 1.16; p.push(kelimeSatiri(st, x, y - S.boy * 0.2, S.boy, R, 3 + k * 2, zm.koyu)); }); }
    return p.join('');
  }
  function okulYaz(o, zm, y) { return o.okul ? '<text x="' + W / 2 + '" y="' + y + '" font-size="30" text-anchor="middle" font-family=\'' + FONT2 + '\' font-weight="700" fill="' + (zm.koyu ? '#dfe6f3' : '#4b5563') + '">' + esc(UP(o.okul)) + '</text>' : ''; }

  /* düzen 2 — büyük sembol: solda renkli dairede günün sembolü, sağda başlık */
  function afisKahraman(o, t, z) {
    var zm = zeminSvg(t, z, 'zK'), R = renkler(t, zm.koyu), r = rng(o.tohum || 7), s = zm.svg, cx = 390, cy = H / 2 - 10;
    s += konfeti(r, R, 46, [690, 60, 1460, 900]);
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="318" fill="' + (zm.koyu ? R[0] : karis(R[0], .78)) + '" opacity="' + (zm.koyu ? '.22' : '1') + '"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="345" fill="none" stroke="' + R[0] + '" stroke-width="6" stroke-dasharray="26 16" opacity=".8"/>';
    s += ikon(t.ikon[0], cx, cy, 470, R[0], 0, true);
    [[-58, 1], [52, 2], [148, 3]].forEach(function (p) { var a = p[0] * Math.PI / 180; s += ikon(t.ikon[p[1] % t.ikon.length], cx + 340 * Math.cos(a), cy + 340 * Math.sin(a), 150, R[p[1] % R.length], p[1] % 2 ? 12 : -12, true); });
    s += '<rect x="745" y="70" width="12" height="' + (H - 160) + '" rx="6" fill="' + R[1 % R.length] + '" opacity=".25"/>';
    s += yaziBlok(o, R, zm, 1110, 660, 60, H - 90, 4, 112);
    return svgAc(s + okulYaz(o, zm, H - 44));
  }

  /* düzen 3 — flama: üstte renkli bayrakçıklar, altta sembol dizisi */
  function afisFlama(o, t, z) {
    var zm = zeminSvg(t, z, 'zF'), R = renkler(t, zm.koyu), r = rng(o.tohum || 7), s = zm.svg, n = 15, ip = '';
    s += konfeti(r, R, 30, [120, 180, 1380, H - 260]);
    for (var i = 0; i <= n; i++) { var x = 20 + i * (W - 40) / n, y = 30 + Math.sin(i / n * Math.PI) * 58; ip += (i ? 'L' : 'M') + x.toFixed(0) + ' ' + y.toFixed(0); }
    s += '<path d="' + ip + '" fill="none" stroke="#6b4226" stroke-width="4"/>';
    for (i = 0; i < n; i++) {
      var x1 = 20 + i * (W - 40) / n, x2 = 20 + (i + 1) * (W - 40) / n, y1 = 30 + Math.sin(i / n * Math.PI) * 58, y2 = 30 + Math.sin((i + 1) / n * Math.PI) * 58, mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 96, c = R[i % R.length];
      s += '<path d="M' + x1.toFixed(0) + ' ' + y1.toFixed(0) + 'L' + x2.toFixed(0) + ' ' + y2.toFixed(0) + 'L' + mx.toFixed(0) + ' ' + my.toFixed(0) + 'Z" fill="' + c + '"/>';
      s += '<path d="M' + (x1 + 12).toFixed(0) + ' ' + (y1 + 10).toFixed(0) + 'L' + (x2 - 12).toFixed(0) + ' ' + (y2 + 10).toFixed(0) + '" stroke="#fff" stroke-width="3" stroke-dasharray="8 6" opacity=".6"/>';
      if (i % 2 === 1) s += ikon(t.ikon[(i >> 1) % t.ikon.length], mx, (y1 + y2) / 2 + 36, 44, '#ffffff', 0);
    }
    s += '<path d="M0 ' + (H - 120) + 'Q375 ' + (H - 170) + ' 750 ' + (H - 120) + 'T1500 ' + (H - 120) + 'V' + H + 'H0Z" fill="' + R[0] + '" opacity="' + (zm.koyu ? '.35' : '.18') + '"/>';
    var m = t.ikon.length, adet = Math.max(5, m);
    for (i = 0; i < adet; i++) { var px = 150 + i * (W - 300) / (adet - 1); s += ikon(t.ikon[i % m], px, H - 150 - (i % 2) * 22, i === Math.floor(adet / 2) ? 200 : 165, R[i % R.length], (i % 2 ? 1 : -1) * 8, true); }
    s += yaziBlok(o, R, zm, W / 2, 1160, 205, H - 285, 3, 118);
    return svgAc(s + okulYaz(o, zm, H - 22));
  }

  /* düzen 4 — şerit: üstte büyük sembol, başlık kurdele (şerit) üstünde */
  function afisSerit(o, t, z) {
    var zm = zeminSvg(t, z, 'zR'), R = renkler(t, zm.koyu), r = rng(o.tohum || 7), s = zm.svg, c = R[0], cd = koyu(c, .3);
    s += konfeti(r, R, 40, [140, 40, 1360, H - 60]);
    s += ikon(t.ikon[0], W / 2, 205, 300, c, 0, true);
    var tarih = bos(o.tarih), sl = bos(o.slogan), by = 400 + (tarih ? 54 : 0), x0 = 150, x1 = W - 150, T, S, bh;
    // slogan: köşe süslerinin üstünde biterse geniş, süslerin yanına inerse aralarına; hep okul adının üstünde
    for (var tb = 96; ; tb -= 6) {
      T = sigdir(UP(o.baslik), 1080, 3, tb, 44); bh = T.sat.length * T.boy * 1.14 + 60; S = null;
      if (by + bh + 30 > H - 215 && tb > 48) continue; // şerit alt süslere değmesin
      if (!sl) break;
      var ust = by + bh + 40, tamam = false;
      [[1120, H - 235, 40], [760, H - 84, 34]].forEach(function (g) {
        for (var sb = 62; sb >= g[2] && !tamam; sb -= 2) {
          var L = sar(UP(sl), sb, g[0]);
          if (ust + L.length * sb * 1.2 <= g[1] && L.every(function (st) { return olc(st, sb) * 1.0 + sb * 0.14 <= g[0]; })) { S = { boy: sb, sat: L }; tamam = true; }
        }
      });
      if (tamam) break;
      if (tb <= 48) { S = sigdir(UP(sl), 760, 9, 34, 20, FONT, H - 84 - ust); break; }
    }
    if (tarih) s += '<text x="' + W / 2 + '" y="' + (by - 22) + '" font-size="48" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" fill="' + R[1 % R.length] + '" stroke="' + (zm.koyu ? '#141a2e' : '#fff') + '" stroke-width="8" paint-order="stroke">' + esc(UP(tarih)) + '</text>';
    s += '<path d="M' + (x0 - 120) + ' ' + (by + 30) + 'H' + (x0 + 10) + 'V' + (by + bh + 30) + 'H' + (x0 - 120) + 'L' + (x0 - 70) + ' ' + (by + 30 + bh / 2) + 'Z" fill="' + cd + '"/>';
    s += '<path d="M' + (x1 + 120) + ' ' + (by + 30) + 'H' + (x1 - 10) + 'V' + (by + bh + 30) + 'H' + (x1 + 120) + 'L' + (x1 + 70) + ' ' + (by + 30 + bh / 2) + 'Z" fill="' + cd + '"/>';
    s += '<path d="M' + x0 + ' ' + (by + bh) + 'L' + (x0 + 10) + ' ' + (by + bh + 30) + 'V' + (by + bh) + 'Z M' + x1 + ' ' + (by + bh) + 'L' + (x1 - 10) + ' ' + (by + bh + 30) + 'V' + (by + bh) + 'Z" fill="' + koyu(c, .55) + '"/>';
    s += '<rect x="' + x0 + '" y="' + by + '" width="' + (x1 - x0) + '" height="' + bh + '" fill="' + c + '"/>';
    s += '<rect x="' + (x0 + 14) + '" y="' + (by + 12) + '" width="' + (x1 - x0 - 28) + '" height="' + (bh - 24) + '" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 10" opacity=".55"/>';
    T.sat.forEach(function (st, k) { s += '<text x="' + W / 2 + '" y="' + (by + 30 + (k + 1) * T.boy * 1.14 - T.boy * 0.22).toFixed(0) + '" font-size="' + T.boy + '" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" fill="#fff">' + esc(st) + '</text>'; });
    var y = by + bh + 40;
    if (S) S.sat.forEach(function (st, k) { y += S.boy * 1.2; s += kelimeSatiri(st, W / 2, y - S.boy * 0.2, S.boy, R, 1 + k * 2, zm.koyu); });
    [[110, H - 130, 1], [270, H - 90, 2], [W - 270, H - 90, 3], [W - 110, H - 130, 1]].forEach(function (p, j) { s += ikon(t.ikon[p[2] % t.ikon.length], p[0], p[1], j % 3 ? 130 : 170, R[(j + 1) % R.length], (j % 2 ? 10 : -10), true); });
    [[120, 140, 2], [W - 120, 140, 3]].forEach(function (p, j) { s += ikon(t.ikon[p[2] % t.ikon.length], p[0], p[1], 150, R[(j + 2) % R.length], j ? 12 : -12, true); });
    return svgAc(s + okulYaz(o, zm, H - 40));
  }

  /* günün sembolleri: her biri ayrı dikey A4, kesip panoya yapıştırmak için (ilki büyük merkez sembol) */
  function sembolSayfalari(o, t) {
    var R = renkler(t, false);
    return t.ikon.map(function (ad, i) {
      var s = '<rect width="' + DW + '" height="' + DH + '" fill="#fff"/>' + ikon(ad, DW / 2, 690, 860, R[i % R.length], 0, true) +
        '<text x="' + DW / 2 + '" y="' + (DH - 70) + '" font-size="40" text-anchor="middle" font-family=\'' + FONT2 + '\' font-weight="700" fill="#9aa4b2">' + esc(UP(o.baslik).slice(0, 60)) + ' · ' + (i + 1) + '/' + t.ikon.length + '</text>';
      return svgAc(s, true);
    });
  }

  /* ---------- afiş ---------- */
  var DUZENLER = { kahraman: afisKahraman, flama: afisFlama, serit: afisSerit };
  function afis(o, t, z) {
    var d = o.duzen && o.duzen !== 'oto' ? o.duzen : t.duzen;
    if (DUZENLER[d]) return DUZENLER[d](o, t, z);
    var zm = zeminSvg(t, z, 'zA'), R = renkler(t, zm.koyu), r = rng(o.tohum || 7), s = zm.svg;
    s += '<rect x="18" y="18" width="' + (W - 36) + '" height="' + (H - 36) + '" rx="40" fill="none" stroke="' + R[0] + '" stroke-width="10" stroke-dasharray="' + (zm.koyu ? '0' : '34 18') + '" opacity=".85"/>';
    // kenarlarda süsler (orta alan boş)
    var yer = [], i;
    for (i = 0; i < 5; i++) { yer.push([100 + r() * 70, 120 + i * 185 + r() * 40]); yer.push([W - 100 - r() * 70, 120 + i * 185 + r() * 40]); }
    [320, 470, W - 470, W - 320].forEach(function (x) { yer.push([x + (r() - .5) * 40, 95 + r() * 30]); });
    yer.push([330 + r() * 60, H - 95 - r() * 20]); yer.push([W - 330 - r() * 60, H - 95 - r() * 20]);
    yer.forEach(function (p, j) { s += ikon(t.ikon[j % t.ikon.length], p[0], p[1], 92 + r() * 46, R[(j + 2) % R.length], (r() - .5) * 44, t.ozel); });
    // yazılar
    var parca = [], tarih = bos(o.tarih), slogan = bos(o.slogan);
    var T = sigdir(UP(o.baslik), 1000, 3, 128, 52), S = slogan ? sigdir(UP(slogan), 980, 2, Math.min(76, Math.round(T.boy * 0.7)), 40) : null;
    var yuk = (tarih ? 78 : 0) + T.sat.length * T.boy * 1.14 + (S ? 46 + S.sat.length * S.boy * 1.16 : 0), y = (H - yuk) / 2 + (o.okul ? -16 : 0);
    if (tarih) { parca.push('<text x="' + W / 2 + '" y="' + (y + 52) + '" font-size="54" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" fill="' + R[1 % R.length] + '" stroke="' + (zm.koyu ? '#141a2e' : '#fff') + '" stroke-width="8" paint-order="stroke">' + esc(UP(tarih)) + '</text>'); y += 78; }
    T.sat.forEach(function (st, k) { y += T.boy * 1.14; parca.push(kelimeSatiri(st, W / 2, y - T.boy * 0.2, T.boy, R, k * 2, zm.koyu)); });
    if (S) { y += 46; S.sat.forEach(function (st, k) { y += S.boy * 1.16; parca.push(kelimeSatiri(st, W / 2, y - S.boy * 0.2, S.boy, R, 3 + k * 2, zm.koyu)); }); }
    if (o.okul) parca.push('<text x="' + W / 2 + '" y="' + (H - 52) + '" font-size="30" text-anchor="middle" font-family=\'' + FONT2 + '\' font-weight="700" fill="' + (zm.koyu ? '#dfe6f3' : '#4b5563') + '">' + esc(UP(o.okul)) + '</text>');
    return svgAc(s + parca.join(''));
  }

  /* ---------- harf kartları: pano harfleri gibi HER HARF AYRI DİKEY A4 (beyaz zemin, harf sayfayı doldurur, kenarından kesilir);
     altta ait olduğu kelime ve sıra no ("DÜNYA · 2/19") ---------- */
  var DW = 990, DH = 1500;
  function harfKartlari(baslik) {
    var kartlar = [];
    UP(baslik).split(/\s+/).filter(Boolean).forEach(function (kel) {
      var temiz = kel.replace(/[^A-ZÇĞİÖŞÜÂÎÛ0-9’']/g, '');
      Array.from(temiz).forEach(function (h) { if (/[’']/.test(h) && kartlar.length) { kartlar[kartlar.length - 1].h += '’'; return; } kartlar.push({ h: h, k: temiz }); });
    });
    return kartlar;
  }
  // harfin gerçek mürekkep kutusu (Ü noktaları, Ç/Ş çengeli dahil) → sayfaya sığdırma ölçeği
  function harfOlcu(h) {
    if (!OLC) { try { OLC = document.createElement('canvas').getContext('2d'); } catch (e) { OLC = null; } }
    if (!OLC) return { w: h.length * 80, a: 72, d: /[ÇŞ]/.test(h) ? 20 : 0, sol: 0 };
    OLC.font = '900 100px ' + FONT; var m = OLC.measureText(h);
    var sol = m.actualBoundingBoxLeft != null ? m.actualBoundingBoxLeft : 0, sag = m.actualBoundingBoxRight != null ? m.actualBoundingBoxRight : m.width;
    return { w: sol + sag, a: m.actualBoundingBoxAscent || 72, d: m.actualBoundingBoxDescent || 0, sol: sol, sag: sag };
  }
  function harfler(o, t) {
    var R = renkler(t, false), K = harfKartlari(o.baslik);
    return K.map(function (k, i) {
      var c = R[i % R.length], m = harfOlcu(k.h), AW = 860, AH = 1170, s = Math.min(AW / m.w, AH / (m.a + m.d)) * 100;
      var x = DW / 2 + ((m.sol || 0) - (m.sag != null ? m.sag : m.w)) * s / 200, y = 70 + (AH - (m.a + m.d) * s / 100) / 2 + m.a * s / 100, cz = Math.max(14, s * 0.028).toFixed(1);
      var ort = 'x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + s.toFixed(1) + '" font-family=\'' + FONT + '\' font-weight="900"';
      var svg = '<rect width="' + DW + '" height="' + DH + '" fill="#fff"/>' +
        '<text ' + ort.replace('x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '"', 'x="' + (x + s * 0.025).toFixed(1) + '" y="' + (y + s * 0.03).toFixed(1) + '"') + ' fill="' + koyu(c, .55) + '" opacity=".25">' + esc(k.h) + '</text>' +
        '<text ' + ort + ' fill="' + c + '" stroke="' + koyu(c, .45) + '" stroke-width="' + cz + '" stroke-linejoin="round" paint-order="stroke">' + esc(k.h) + '</text>' +
        '<text ' + ort + ' fill="none" stroke="#fff" stroke-width="' + (cz * 0.35).toFixed(1) + '" stroke-dasharray="' + (cz * 1.4).toFixed(0) + ' ' + (cz * 1.1).toFixed(0) + '" opacity=".55" transform="translate(0 0)">' + esc(k.h) + '</text>' +
        '<text x="' + DW / 2 + '" y="' + (DH - 70) + '" font-size="40" text-anchor="middle" font-family=\'' + FONT2 + '\' font-weight="700" fill="#9aa4b2">' + esc(k.k) + ' · ' + (i + 1) + '/' + K.length + '</text>';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + DW + ' ' + DH + '" width="' + DW + '" height="' + DH + '">' + svg + '</svg>';
    });
  }

  /* ---------- söz kartları ---------- */
  function sozler(o, t, z) {
    return (o.kartlar || []).map(function (kart, n) {
      var zm = zeminSvg(t, z, 'zS' + n), R = renkler(t, zm.koyu), c = R[n % R.length], s = zm.svg, bic = t.ozel ? n % 3 : 0, kx = W / 2, gen = 1060, ust = 0, kag = false;
      if (bic === 1) {
        // konuşma balonu: altta günün sembolü konuşuyor
        s += '<path d="M120 70H1380Q1440 70 1440 130V700Q1440 760 1380 760H420L300 880L330 760H120Q60 760 60 700V130Q60 70 120 70Z" fill="' + (zm.koyu ? '#1d2540' : '#ffffff') + '" stroke="' + c + '" stroke-width="16" stroke-linejoin="round"/>';
        s += ikon(t.ikon[n % t.ikon.length], 190, 860, 230, R[(n + 1) % R.length], -8, true);
        [[1290, 860, 1], [1400, 900, 2]].forEach(function (p, j) { s += ikon(t.ikon[(n + p[2]) % t.ikon.length], p[0], p[1], j ? 90 : 130, R[(n + j + 2) % R.length], j ? 14 : -6, true); });
        gen = 1220; ust = -125;
      } else if (bic === 2) {
        // not kâğıdı: hafif eğik, çizgili, bantlı
        kag = true;
        s += '<g transform="rotate(-1.6 750 495)"><rect x="130" y="70" width="1240" height="850" rx="10" fill="#000" opacity=".12" transform="translate(12 14)"/><rect x="130" y="70" width="1240" height="850" rx="10" fill="#fffbea"/>';
        for (var l = 0; l < 13; l++) s += '<path d="M170 ' + (190 + l * 56) + 'H1330" stroke="#9fd3f5" stroke-width="2.5"/>';
        s += '<path d="M250 80V910" stroke="#f4a6b8" stroke-width="3"/></g>';
        s += '<rect x="210" y="40" width="210" height="64" fill="' + karis(c, .35) + '" opacity=".85" transform="rotate(-12 315 72)"/><rect x="1080" y="40" width="210" height="64" fill="' + karis(R[(n + 1) % R.length], .35) + '" opacity=".85" transform="rotate(10 1185 72)"/>';
        s += ikon(t.ikon[n % t.ikon.length], 1290, 830, 190, c, 10, true);
        kx = W / 2 + 40; gen = 1000;
      } else {
        s += '<rect x="40" y="40" width="' + (W - 80) + '" height="' + (H - 80) + '" rx="50" fill="' + (zm.koyu ? '#1d2540' : '#ffffff') + '" stroke="' + c + '" stroke-width="18"/>';
        s += '<rect x="72" y="72" width="' + (W - 144) + '" height="' + (H - 144) + '" rx="34" fill="none" stroke="' + c + '" stroke-width="4" stroke-dasharray="20 14" opacity=".6"/>';
        [[110, 110], [W - 110, 110], [110, H - 110], [W - 110, H - 110]].forEach(function (p, j) { s += ikon(t.ikon[(n + j) % t.ikon.length], p[0], p[1], 120, R[(n + j + 1) % R.length], j % 2 ? 14 : -14, t.ozel); });
      }
      var metin = (kart.sat || []).join(' '), Y = sigdir(metin, gen, 9, 120, 30, FONT2, (kart.kim ? 560 : 640) + (bic === 1 ? 20 : 0)), lh = Y.boy * 1.22;
      var y0 = (H - Y.sat.length * lh - (kart.kim ? 70 : 0)) / 2 + Y.boy * 0.95 + ust / 2, renk = zm.koyu && !kag ? '#ffffff' : '#1f2937';
      Y.sat.forEach(function (st, k) { s += '<text x="' + kx + '" y="' + (y0 + k * lh).toFixed(1) + '" font-size="' + Y.boy + '" text-anchor="middle" font-family=\'' + FONT2 + '\' font-weight="700" fill="' + (k === 0 && Y.sat.length > 1 ? koyu(c, kag ? .1 : 0) : renk) + '">' + esc(st) + '</text>'; });
      if (kart.kim) s += '<text x="' + (kx + gen / 2 - 60) + '" y="' + (y0 + Y.sat.length * lh + 30).toFixed(1) + '" font-size="40" text-anchor="end" font-family=\'' + FONT2 + '\' font-style="italic" font-weight="700" fill="' + c + '">— ' + esc(kart.kim) + '</text>';
      return svgAc(s);
    });
  }

  /* ---------- kesme süsleri: 6 büyük süs ---------- */
  function susler(o, t) {
    var R = renkler(t, false), s = '<rect width="' + W + '" height="' + H + '" fill="#fff"/>', cw = W / 3, ch = H / 2;
    for (var j = 0; j < 6; j++) {
      var cx = cw * (j % 3) + cw / 2, cy = ch * Math.floor(j / 3) + ch / 2;
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="215" fill="none" stroke="#c3cad6" stroke-width="3" stroke-dasharray="12 10"/>';
      s += ikon(t.ikon[j % t.ikon.length], cx, cy, 340, R[j % R.length], 0, t.ozel);
    }
    return [svgAc(s)];
  }

  /* o: {baslik, tarih, slogan, okul, kartlar:[{sat:[], kim}], zemin:'oto'|'acik'|'koyu'|'renkli', parca:{afis, harf, soz, sus}, tohum} */
  function svgler(o) {
    var t = temaGun(o.baslik + ' ' + (o.ad || '')), z = zeminBul(t, o.zemin), p = Object.assign({ afis: true, harf: true, sembol: true, soz: true, sus: true }, o.parca || {}), L = [];
    if (p.afis) L.push({ tur: 'afis', svg: afis(o, t, z) });
    if (p.harf) harfler(o, t).forEach(function (s) { L.push({ tur: 'harf', svg: s, dikey: true }); });
    if (p.sembol && t.ozel) sembolSayfalari(o, t).forEach(function (s) { L.push({ tur: 'sembol', svg: s, dikey: true }); });
    if (p.soz) sozler(o, t, z).forEach(function (s) { L.push({ tur: 'soz', svg: s }); });
    if (p.sus) susler(o, t).forEach(function (s) { L.push({ tur: 'sus', svg: s }); });
    return L;
  }

  /* ---------- resme çevirme ---------- */
  function jpeg(c) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (!b) return no(new Error('Pano görseli oluşturulamadı.')); b.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }, no); }, 'image/jpeg', 0.86); }); }
  function resimYukle(src) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error('Görsel okunamadı.')); }; im.src = src; }); }
  function tuval(dikey) { var c = document.createElement('canvas'); c.width = dikey ? PY : PX; c.height = dikey ? PX : PY; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return { c: c, x: x }; }
  async function svgJpeg(svg, dikey) {
    var u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try { var im = await resimYukle(u), T = tuval(dikey); T.x.drawImage(im, 0, 0, T.c.width, T.c.height); return await jpeg(T.c); } finally { URL.revokeObjectURL(u); }
  }
  // kendi görseli (Blob/File ya da bayt) → beyaz A4 yatay sayfaya oranı korunarak sığdırılmış JPEG
  async function gorselJpeg(g) {
    var blob = g instanceof Blob ? g : new Blob([g.veri || g]), u = URL.createObjectURL(blob);
    try {
      var im = await resimYukle(u), T = tuval(), k = Math.min(PX / im.naturalWidth, PY / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      T.x.drawImage(im, (PX - w) / 2, (PY - h) / 2, w, h); return await jpeg(T.c);
    } finally { URL.revokeObjectURL(u); }
  }
  async function resimler(o) {
    var L = svgler(o), out = [];
    // dikey: A4 dikey yazı alanı 481,9 × 728,5 nk içinde aynı oran (990:1500)
    for (var i = 0; i < L.length; i++) out.push(L[i].dikey ? { veri: await svgJpeg(L[i].svg, true), gen: 470, yuk: 712, dikey: true, tur: L[i].tur } : { veri: await svgJpeg(L[i].svg), gen: 750, yuk: 495, tur: L[i].tur });
    var G = o.gorseller || [];
    for (var j = 0; j < G.length; j++) out.push({ veri: await gorselJpeg(G[j]), gen: 750, yuk: 495, tur: 'gorsel' });
    return out;
  }

  F.pano = { tema: tema, temaGun: temaGun, DUZENLER: ['oto', 'kahraman', 'flama', 'serit', 'cerceve'], svgler: svgler, resimler: resimler, gorselJpeg: gorselJpeg, IKON: Object.keys(IKON), _sar: sar };
})(typeof window !== 'undefined' ? window : globalThis);
