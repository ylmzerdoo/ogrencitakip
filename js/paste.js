/* E-okul'dan kopyalanan tabloyu çözer. Excel'in yaptığı gibi birleşik hücreleri (rowspan/colspan) açar. */
(function (root) {
  var core = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./core.js') : root.FEN;

  function htmlGrid(doc) {
    var rows = Array.prototype.slice.call(doc.querySelectorAll('tr')), grid = [], hold = [];
    rows.forEach(function (tr, r) {
      grid[r] = grid[r] || [];
      var c = 0;
      Array.prototype.forEach.call(tr.children, function (td) {
        if (!/^(td|th)$/i.test(td.tagName)) return;
        while (grid[r][c] !== undefined) c++;
        var rs = Math.max(1, parseInt(td.getAttribute('rowspan') || '1', 10) || 1);
        var cs = Math.max(1, parseInt(td.getAttribute('colspan') || '1', 10) || 1);
        var text = (td.textContent || '').replace(/\s+/g, ' ').trim();
        for (var i = 0; i < rs; i++) for (var j = 0; j < cs; j++) { (grid[r + i] = grid[r + i] || [])[c + j] = text; }
        c += cs;
      });
    });
    return grid.map(function (row) { var o = []; for (var i = 0; i < row.length; i++) o.push(row[i] === undefined ? '' : row[i]); return o; });
  }
  function textGrid(text) {
    return String(text || '').replace(/\r/g, '').split('\n').map(function (l) { return l.split('\t').map(function (x) { return x.trim(); }); })
      .filter(function (r) { return r.some(function (x) { return x !== ''; }); });
  }
  var isNo = function (x) { return /^\d{1,6}$/.test(String(x || '').trim()); };
  var isName = function (x) { x = String(x || '').trim(); return x.length > 2 && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(x) && !/^\d+([.,]\d+)?$/.test(x); };

  // grid -> öğrenci listesi. Bir öğrenci = "Okul No + Ad Soyad" ile başlayan satır ve ondan sonraki satırlar.
  function ogrenciler(grid, profil) {
    var starts = [];
    grid.forEach(function (row, i) {
      // ilk iki doluluğa bak: no, ad (bazı tablolarda başa sıra numarası gelebilir)
      for (var off = 0; off <= 1; off++) if (isNo(row[off]) && isName(row[off + 1])) {
        // birleşik hücre (rowspan) açılınca no/ad bir sonraki satıra da kopyalanır: bu devam satırıdır
        var pv = starts[starts.length - 1];
        var dup = pv && pv.i === i - 1 && pv.off === off && grid[pv.i][off] === row[off] && grid[pv.i][off + 1] === row[off + 1];
        if (!dup) starts.push({ i: i, off: off });
        break;
      }
    });
    return starts.map(function (s, k) {
      var end = k + 1 < starts.length ? starts[k + 1].i : Math.min(grid.length, s.i + 2);
      var rows = grid.slice(s.i, Math.min(end, s.i + 2));
      var v = {};
      profil.alanlar.forEach(function (a) {
        var row = rows[a.row || 0];
        v[a.id] = row ? core.notaCevir(row[a.col + s.off]) : null;
      });
      return { no: String(grid[s.i][s.off]).trim(), ad: String(grid[s.i][s.off + 1]).trim(), v: v };
    });
  }
  var api = { htmlGrid: htmlGrid, textGrid: textGrid, ogrenciler: ogrenciler };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { paste: api });
})(typeof window !== 'undefined' ? window : globalThis);
