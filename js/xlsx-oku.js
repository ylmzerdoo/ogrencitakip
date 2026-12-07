/* Minimal .xlsx okuyucu (JSZip ile): her sayfayı satır dizisine çevirir (SheetJS sheet_to_json header:1 karşılığı). Dış kütüphane gerekmez. */
(function (root) {
  function kolonNo(ref) { var s = /^[A-Z]+/.exec(ref)[0], n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n - 1; }
  function dom(JSZip, xml) { return new DOMParser().parseFromString(xml, 'application/xml'); }
  function metinler(d) { // <si> içindeki tüm <t> (zengin metin parçaları dahil, fonetik <rPh> hariç)
    var out = []; var sis = d.getElementsByTagName('si');
    for (var i = 0; i < sis.length; i++) { var t = '', ts = sis[i].getElementsByTagName('t'); for (var j = 0; j < ts.length; j++) { var p = ts[j].parentNode; if (p && p.nodeName === 'rPh') continue; t += ts[j].textContent; } out.push(t); }
    return out;
  }
  async function oku(buf, parser) {
    var JSZip = root.JSZip || (typeof require !== 'undefined' ? require('jszip') : null);
    var P = parser || (typeof DOMParser !== 'undefined' ? function (x) { return new DOMParser().parseFromString(x, 'application/xml'); } : null);
    var z = await JSZip.loadAsync(buf);
    var wb = P(await z.file('xl/workbook.xml').async('string')), rel = P(await z.file('xl/_rels/workbook.xml.rels').async('string'));
    var ss = z.file('xl/sharedStrings.xml') ? metinler(P(await z.file('xl/sharedStrings.xml').async('string'))) : [];
    var hedef = {}; Array.prototype.forEach.call(rel.getElementsByTagName('Relationship'), function (r) { hedef[r.getAttribute('Id')] = r.getAttribute('Target'); });
    var out = {}, sheets = wb.getElementsByTagName('sheet');
    for (var i = 0; i < sheets.length; i++) {
      var ad = sheets[i].getAttribute('name'), rid = sheets[i].getAttribute('r:id') || sheets[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      var yol = hedef[rid]; if (!yol) continue; yol = yol.replace(/^\//, ''); if (yol.indexOf('xl/') !== 0) yol = 'xl/' + yol;
      var f = z.file(yol); if (!f) continue; var sd = P(await f.async('string')), rows = [], rs = sd.getElementsByTagName('row');
      for (var r = 0; r < rs.length; r++) {
        var no = parseInt(rs[r].getAttribute('r'), 10) - 1, cells = rs[r].getElementsByTagName('c'), row = [];
        for (var c = 0; c < cells.length; c++) {
          var ce = cells[c], ref = ce.getAttribute('r'), tip = ce.getAttribute('t'), v = ce.getElementsByTagName('v')[0], val = '';
          if (tip === 'inlineStr') { var ts = ce.getElementsByTagName('t'); for (var k = 0; k < ts.length; k++) val += ts[k].textContent; }
          else if (v) { val = v.textContent; if (tip === 's') val = ss[parseInt(val, 10)] || ''; else if (tip === 'b') val = val === '1'; else if (tip !== 'str' && tip !== 'e' && val !== '' && !isNaN(+val)) val = +val; }
          var kn = kolonNo(ref); while (row.length < kn) row.push(''); row[kn] = val;
        }
        while (rows.length < no) rows.push([]); rows[no] = row;
      }
      // Birleştirilmiş hücreler (değerler değişmez; isteyen rows.birlesik ile kullanır): [{r1,c1,r2,c2}] 0 tabanlı
      rows.birlesik = Array.prototype.map.call(sd.getElementsByTagName('mergeCell'), function (m) {
        var p = String(m.getAttribute('ref') || '').split(':'), a = /^([A-Z]+)(\d+)$/.exec(p[0]), b = /^([A-Z]+)(\d+)$/.exec(p[1] || p[0]);
        return a && b ? { r1: +a[2] - 1, c1: kolonNo(a[1]), r2: +b[2] - 1, c2: kolonNo(b[1]) } : null;
      }).filter(Boolean);
      out[ad] = rows;
    }
    return out;
  }
  var api = { oku: oku }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FEN = Object.assign(root.FEN || {}, { xlsx: api });
})(typeof window !== 'undefined' ? window : globalThis);
