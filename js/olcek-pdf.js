/* FAZ 8: PDF'ten etkinlik ölçeği okuma (eski script.js parseScalesFromPdf; aynı sezgisel kurallar).
   coz(sayfalar): sayfalar = [[{x, y, t}]] (pdf.js getTextContent öğeleri) → [{title, criteria (≤40), scale_type}]  (saf; test edilir)
   oku(buf): pdf.js ile metni çıkarır, coz'u çağırır.
   adlar(olcekler, taban, etkinlik): eski globalAddActivity ad kuralı → activity_name listesi
     etkinlik seçiliyse "Etkinlik - Başlık"; seçili değilse tek ölçekte dosya adı, birden çok ölçekte "Dosya - Başlık". Aynı ad tekrar ederse (2), (3) eklenir. */
(function (root) {
  'use strict';
  function fold(s) {
    return String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
  }
  function intOf(item) { var m = String(item.t).match(/^(\d{1,2})\.?$/); return m ? parseInt(m[1], 10) : 0; }
  function junk(text, allowShort) {
    var f = fold(text);
    if (!text || text.length < (allowShort ? 3 : 8)) return true;
    if (/^[.\-_\s]+$/.test(text)) return true;
    if (f.indexOf('toplam') >= 0 || f.indexOf('formdan') >= 0 || f.indexOf('ogretmen gorus') >= 0) return true;
    if (f.indexOf('tercih edilen') >= 0 || f.indexOf('puan araligi') >= 0 || f.indexOf('genel degerlendirme') >= 0) return true;
    if (f.indexOf('adi soyad') >= 0 || f.indexOf('kanit') >= 0) return true;
    if (/^(a|b|c|d|e|f)\)/.test(f)) return true;
    if (f === 'olcutler' || f === 'olcut' || f === 'puanlama' || f === 'gozlenecek davranis') return true;
    if (f.indexOf('degerlendirme olcut') >= 0 || f.indexOf('basari duzeyi') >= 0) return true;
    if (f.indexOf('kontrol list') >= 0) return true;
    return false;
  }
  function enKucuk(L) { return Math.min.apply(null, L); }
  function findScoreHeader(items) {
    var groups = {};
    items.forEach(function (i) { var n = intOf(i); if (n < 1 || n > 5) return; var key = Math.round(i.y / 3) * 3; (groups[key] = groups[key] || []).push(i); });
    var best = null;
    Object.keys(groups).forEach(function (k) {
      var seen = {};
      groups[k].forEach(function (i) { var n = intOf(i); if (!seen[n] || i.x < seen[n].x) seen[n] = i; });
      var nums = Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
      if (nums.length < 3) return;
      var xs = nums.map(function (n) { return seen[n].x; });
      if (Math.max.apply(null, xs) - enKucuk(xs) < 30) return;
      if (!best || nums.length > best.nums.length) best = { y: parseInt(k, 10), nums: nums, max: nums[nums.length - 1], xCut: enKucuk(xs) };
    });
    return best;
  }
  function findYesNo(items) {
    function exact(w) { return items.filter(function (i) { return i.f === w; }); }
    var kismen = exact('kismen');
    function pair(a, b) {
      var hit = null;
      a.forEach(function (x) { b.forEach(function (y) { if (Math.abs(x.y - y.y) < 8) { var row = { y: Math.max(x.y, y.y), xCut: Math.min(x.x, y.x) }; if (!hit || row.xCut < hit.xCut) hit = row; } }); });
      return hit;
    }
    var eh = pair(exact('evet'), exact('hayir'));
    if (eh) return { y: eh.y, xCut: eh.xCut, mode: kismen.length ? 'evet-hayir' : 'eh' };
    var vy = pair(exact('var'), exact('yok'));
    if (vy) return { y: vy.y, xCut: vy.xCut, mode: 'var-yok' };
    return null;
  }
  function titleOn(items, fallback) {
    var f = fold(items.map(function (i) { return i.t; }).join(' '));
    if (f.indexOf('butuncul') >= 0) return 'Bütüncül Puanlama Anahtarı';
    if (f.indexOf('analitik dereceli') >= 0) return 'Analitik Dereceli Puanlama Anahtarı';
    if (f.indexOf('oz degerlendirme') >= 0) return 'Öz Değerlendirme Formu';
    if (f.indexOf('akran') >= 0 && f.indexOf('form') >= 0) return 'Akran Değerlendirme Formu';
    if (f.indexOf('gozlem formu') >= 0) {
      var head = items.filter(function (i) { return fold(i.t).indexOf('gozlem formu') >= 0; }).sort(function (a, b) { return b.y - a.y; })[0];
      return head ? head.t : 'Gözlem Formu';
    }
    if (f.indexOf('kontrol list') >= 0) return 'Kontrol Listesi';
    return fallback;
  }
  function numberedCriteria(items, textXMax, headerY) {
    var pool = items.filter(function (i) { var n = intOf(i); return n >= 1 && n <= 40 && i.x < textXMax - 30 && (headerY == null || i.y < headerY - 6); });
    var cols = {};
    pool.forEach(function (i) { var key = Math.round(i.x / 12) * 12; (cols[key] = cols[key] || []).push(i); });
    var nums = [];
    Object.keys(cols).forEach(function (k) {
      var seq = cols[k].slice().sort(function (a, b) { return b.y - a.y; }), inc = 0;
      for (var i = 1; i < seq.length; i++) if (intOf(seq[i]) === intOf(seq[i - 1]) + 1) inc++;
      if (seq.length >= 3 && inc >= seq.length - 2 && (!nums.length || seq.length > nums.length)) nums = seq;
    });
    if (nums.length < 3) return [];
    var out = [];
    nums.forEach(function (num) {
      var bits = items.filter(function (i) {
        if (i === num || intOf(i)) return false;
        if (i.x < num.x + 8 || i.x >= textXMax - 8) return false;
        return Math.abs(i.y - num.y) <= 16;
      }).sort(function (a, b) { return b.y - a.y || a.x - b.x; });
      var text = bits.map(function (i) { return i.t; }).join(' ').replace(/\s+/g, ' ').trim();
      text = text.replace(/([A-Za-zÇĞİÖŞÜçğıöşü])\s*-\s+([a-zçğıöşü])/g, '$1$2');
      if (!junk(text)) out.push(text);
    });
    return out;
  }
  function satirlar(L, anahtar) { var rows = {}; L.forEach(function (i) { var k = anahtar(i); (rows[k] = rows[k] || []).push(i); }); return rows; }
  function leftNames(items, header) {
    var pool = items.filter(function (i) { return i.y < header.y - 8 && i.x < header.xCut - 8 && !intOf(i) && i.t.length > 1; });
    var groups = satirlar(pool, function (i) { return Math.round(i.x / 20) * 20; }), chosen = null;
    Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) { if (chosen == null && groups[k].length >= 2) chosen = k; });
    if (chosen == null) return [];
    var xs = groups[chosen].map(function (i) { return i.x; }).sort(function (a, b) { return a - b; }), med = xs[Math.floor(xs.length / 2)];
    var rows = satirlar(pool.filter(function (i) { return Math.abs(i.x - med) <= 36; }), function (i) { return Math.round(i.y); });
    var ys = Object.keys(rows).map(Number).sort(function (a, b) { return b - a; }), clusters = [], cur = [], last = null;
    ys.forEach(function (y) { if (last != null && last - y > 22) { if (cur.length) clusters.push(cur); cur = []; } cur.push(y); last = y; });
    if (cur.length) clusters.push(cur);
    var names = [];
    clusters.forEach(function (group) {
      var text = group.map(function (y) { return rows[y].sort(function (a, b) { return a.x - b.x; }).map(function (i) { return i.t; }).join(' '); }).join(' ').replace(/\s+/g, ' ').trim();
      if (!junk(text, true) && text.length < 80) names.push(text);
    });
    return names;
  }
  function questionCriteria(items, header) {
    var rows = satirlar(items.filter(function (i) { return i.y <= header.y - 4 && i.x < header.xCut - 8; }), function (i) { return Math.round(i.y); });
    var lines = Object.keys(rows).map(Number).sort(function (a, b) { return b - a; }).map(function (y) {
      return rows[y].sort(function (a, b) { return a.x - b.x; }).map(function (i) { return i.t; }).join(' ').replace(/\s+/g, ' ').trim();
    }).filter(function (t) { return t && !junk(t); });
    var blob = lines.join(' '), criteria = [];
    if ((blob.match(/\?/g) || []).length >= 2) blob.split('?').forEach(function (part) { var q = part.replace(/\s+/g, ' ').trim(); if (q.length > 12 && !junk(q)) criteria.push(q + '?'); });
    else lines.forEach(function (t) { if (t.length > 12) criteria.push(t); });
    return criteria;
  }
  function verticalHolistic(items) {
    var cols = satirlar(items.filter(function (i) { var n = intOf(i); return n >= 1 && n <= 5; }), function (i) { return Math.round(i.x / 8) * 8; }), levels = null;
    Object.keys(cols).forEach(function (k) {
      var seen = {};
      cols[k].forEach(function (i) { seen[intOf(i)] = i; });
      var nums = Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
      if (nums.length < 3 || nums.length > 5) return;
      for (var i = 0; i < nums.length; i++) if (nums[i] !== i + 1) return;
      var arr = nums.map(function (n) { return seen[n]; });
      if (!levels || arr.length > levels.length) levels = arr;
    });
    if (!levels) return null;
    var max = levels[levels.length - 1], x0 = levels[0].x, ys = levels.map(function (i) { return i.y; }).sort(function (a, b) { return b - a; });
    var lines = items.filter(function (i) {
      if (intOf(i) || i.x < x0 + 18 || i.x > x0 + 280) return false;
      return !(i.y > ys[0] + 28 || i.y < ys[ys.length - 1] - 55);
    }).map(function (i) { return { y: i.y, t: i.t }; }).filter(function (i) { return !junk(i.t); });
    if (lines.length < levels.length * 3) return null;
    var bounds = [];
    for (var b = 0; b < ys.length - 1; b++) bounds.push((ys[b] + ys[b + 1]) / 2 - 14);
    var top = [];
    lines.forEach(function (line) { var idx = 0; while (idx < bounds.length && line.y <= bounds[idx]) idx++; if (idx === ys.length - 1) top.push(line); });
    top.sort(function (a, b) { return b.y - a.y; });
    var criteria = [];
    top.forEach(function (line) {
      var prev = criteria[criteria.length - 1], done = prev && /[.?!]$/.test(prev.t.trim());
      if (!prev || prev.y - line.y > 22 || done) criteria.push({ y: line.y, t: line.t }); else prev.t += ' ' + line.t;
    });
    var names = criteria.map(function (c) { return c.t.replace(/\s+/g, ' ').trim(); }).filter(function (t) { return t.length > 8; });
    if (names.length < 2) return null;
    return { title: titleOn(items, 'Bütüncül Puanlama Anahtarı'), criteria: names, scale_type: '1-' + intOf(max) };
  }
  function holistic(items) {
    var blob = fold(items.map(function (i) { return i.t; }).join(' '));
    if (blob.indexOf('cok iyi') < 0 || blob.indexOf('puan') < 0) return null;
    var rows = satirlar(items, function (i) { return Math.round(i.y); });
    var list = Object.keys(rows).map(Number).sort(function (a, b) { return b - a; }).map(function (y) {
      var arr = rows[y].sort(function (a, b) { return a.x - b.x; });
      return { y: y, level: arr.filter(function (i) { return i.x < 140; }).map(function (i) { return i.t; }).join(' '), crit: arr.filter(function (i) { return i.x >= 145 && i.x < 370; }).map(function (i) { return i.t; }).join(' ') };
    });
    var centers = [], pending = '', pendingY = 0;
    list.forEach(function (r) {
      if (!r.level) return;
      if (!pending || Math.abs(r.y - pendingY) > 24) pending = r.level; else pending += ' ' + r.level;
      pendingY = r.y;
      var f = fold(pending), num = pending.match(/(\d+)\s*puan/i);
      if (num && (f.indexOf('iyi') >= 0 || f.indexOf('yeter') >= 0 || f.indexOf('gelis') >= 0)) { centers.push({ y: r.y, score: parseInt(num[1], 10) }); pending = ''; }
    });
    if (!centers.length) return null;
    function joinWrap(prev, next) {
      var token = next.split(/\s+/)[0], stem = token.replace(/[.,;:]+$/, ''), punct = token.slice(stem.length), after = next.slice(token.length).replace(/^\s*/, '');
      if (/^(tir|mistir|dur|dir|de|da|te|ta)$/.test(fold(stem))) return (prev + stem + punct + (after ? ' ' + after : '')).replace(/\s+/g, ' ').trim();
      return (prev + ' ' + next).replace(/\s+/g, ' ').trim();
    }
    var bullets = [];
    list.forEach(function (r) {
      if (!r.crit || fold(r.crit) === 'olcutler') return;
      var text = r.crit.replace(/^[●•]\s*/, '').trim(); if (!text) return;
      if (/^[●•]/.test(r.crit) || !bullets.length) bullets.push({ y: r.y, text: text }); else bullets[bullets.length - 1].text = joinWrap(bullets[bullets.length - 1].text, text);
    });
    var maxScore = centers.reduce(function (m, c) { return Math.max(m, c.score); }, 0), criteria = [];
    bullets.forEach(function (b) {
      var best = centers[0], bestD = Math.abs(b.y - best.y);
      centers.forEach(function (c) { var d = Math.abs(b.y - c.y); if (d < bestD) { best = c; bestD = d; } });
      if (best.score === maxScore) criteria.push(b.text.replace(/\s+/g, ' ').trim());
    });
    criteria = criteria.filter(function (c) { return c.length > 8; });
    if (criteria.length < 2) return null;
    return { title: 'Bütüncül Puanlama Anahtarı', criteria: criteria, scale_type: maxScore >= 5 ? '1-5' : '1-4' };
  }
  function pageScale(items) {
    var vert = verticalHolistic(items); if (vert) return vert;
    var header = findScoreHeader(items), yes = findYesNo(items);
    if (header && header.nums.length >= 3) {
      var numbered = numberedCriteria(items, header.xCut, header.y);
      if (numbered.length >= 3) return { title: titleOn(items, header.max + ' Ölçek'), criteria: numbered, scale_type: '1-' + header.max };
      var names = leftNames(items, header);
      if (names.length >= 2) return { title: titleOn(items, '1-' + header.max + ' Ölçek'), criteria: names, scale_type: '1-' + header.max };
    }
    if (yes) {
      var numbered2 = numberedCriteria(items, yes.xCut, yes.y), criteria = numbered2.length >= 3 ? numbered2 : questionCriteria(items, yes);
      if (criteria.length >= 2) return { title: titleOn(items, yes.mode === 'eh' ? 'Kontrol Listesi' : 'Değerlendirme Formu'), criteria: criteria, scale_type: yes.mode };
    }
    return holistic(items);
  }
  function continuation(items) {
    var nums = items.filter(function (i) { return intOf(i) >= 1; }); if (nums.length < 2) return [];
    var x = nums.slice().sort(function (a, b) { return a.x - b.x; })[Math.floor(nums.length / 2)].x;
    if (nums.filter(function (i) { return Math.abs(i.x - x) < 15; }).length < 2) return [];
    return numberedCriteria(items, x + 260, 9999);
  }
  function coz(sayfalar) {
    var scales = [];
    (sayfalar || []).forEach(function (ham) {
      var items = (ham || []).filter(function (i) { return i && String(i.t || '').trim(); }).map(function (i) { var t = String(i.t).trim(); return { x: +i.x, y: +i.y, t: t, f: fold(t) }; });
      var found = pageScale(items);
      if (found) { scales.push(found); return; }
      if (!scales.length) return;
      var more = continuation(items); if (more.length) scales[scales.length - 1].criteria = scales[scales.length - 1].criteria.concat(more);
    });
    // 1-5 dışı ölçek türü (ör. "1-2") sistemde yok: en yakın tanınana çevrilir
    return scales.map(function (s) {
      var st = s.scale_type; if (/^1-[12]$/.test(st)) st = '1-3';
      return { title: s.title, criteria: s.criteria.slice(0, 40), scale_type: st };
    });
  }
  async function oku(buf) {
    var F = root.FEN, lib = F && F.pdfMetin && await F.pdfMetin.yukle(); if (!lib) throw new Error('PDF okuyucu (pdf.js) yüklenemedi.');
    var doc = await lib.getDocument({ data: new Uint8Array(buf.slice ? buf.slice(0) : buf) }).promise, sayfalar = [];
    for (var p = 1; p <= doc.numPages; p++) {
      var c = await (await doc.getPage(p)).getTextContent();
      sayfalar.push(c.items.map(function (it) { return { x: it.transform[4], y: it.transform[5], t: it.str }; }));
    }
    return { olcekler: coz(sayfalar), sayfa: doc.numPages, metinVar: sayfalar.some(function (s) { return s.some(function (i) { return String(i.t || '').trim(); }); }) };
  }
  function adlar(olcekler, taban, etkinlik) {
    var e = String(etkinlik || '').trim(), t = String(taban || '').trim() || 'Ölçek', gor = {};
    return (olcekler || []).map(function (s) {
      var ad = e ? e + ' - ' + s.title : (olcekler.length > 1 ? t + ' - ' + s.title : t), k = ad, n = 1;
      while (gor[k]) k = ad + ' (' + (++n) + ')';
      gor[k] = 1; return k;
    });
  }
  var API = { coz: coz, oku: oku, adlar: adlar, fold: fold };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.FEN = Object.assign(root.FEN || {}, { olcekPdf: API });
})(typeof window !== 'undefined' ? window : globalThis);
