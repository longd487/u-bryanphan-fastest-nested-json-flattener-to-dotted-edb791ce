import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const name = readdirSync('/input')[0];
const rows = JSON.parse(readFileSync('/input/' + name, 'utf8'));

function quote(s) {
  return s.indexOf(',') < 0 && s.indexOf('"') < 0 && s.indexOf('\n') < 0 && s.indexOf('\r') < 0
    ? s
    : '"' + s.replace(/"/g, '""') + '"';
}

const colIndex = new Map();
const colNames = [];
// flat [colIdx, cellText, ...] across all rows; rowStart[r] = offset of row r
const flat = [];
const rowStart = new Int32Array(rows.length + 1);

function walk(obj, prefix) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const v = obj[key];
    const col = prefix === null ? key : prefix + '.' + key;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, col);
    } else {
      let idx = colIndex.get(col);
      if (idx === undefined) {
        idx = colNames.length;
        colIndex.set(col, idx);
        colNames.push(col);
      }
      flat.push(
        idx,
        v === null ? '' : typeof v === 'string' ? quote(v) : typeof v === 'object' ? quote(JSON.stringify(v)) : String(v),
      );
    }
  }
}
for (let r = 0; r < rows.length; r++) {
  rowStart[r] = flat.length;
  walk(rows[r], null);
}
rowStart[rows.length] = flat.length;

const sorted = colNames.slice().sort();
const remap = new Int32Array(colNames.length);
for (let i = 0; i < sorted.length; i++) remap[colIndex.get(sorted[i])] = i;
const ncols = sorted.length;

const parts = [sorted.map(quote).join(',')];
const cells = new Array(ncols);
const ent = [];
for (let r = 0; r < rows.length; r++) {
  const a = rowStart[r];
  const b = rowStart[r + 1];
  if ((b - a) * 2 < ncols) {
    // sparse row: emit comma runs instead of filling a wide cell array
    ent.length = 0;
    for (let i = a; i < b; i += 2) ent.push([remap[flat[i]], flat[i + 1]]);
    ent.sort((x, y) => x[0] - y[0]);
    let line = '';
    let prev = -1;
    for (let i = 0; i < ent.length; i++) {
      const ci = ent[i][0];
      line += ','.repeat(ci - prev - 1) + (prev < 0 ? '' : ',') + ent[i][1];
      prev = ci;
    }
    line += ','.repeat(prev < 0 ? Math.max(0, ncols - 1) : ncols - 1 - prev);
    parts.push(line);
  } else {
    cells.fill('');
    for (let i = a; i < b; i += 2) cells[remap[flat[i]]] = flat[i + 1];
    parts.push(cells.join(','));
  }
}
writeFileSync('/output/' + name.replace(/\.in$/, '.out'), parts.join('\n') + '\n');
