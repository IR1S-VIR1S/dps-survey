'use strict';
// Minimal but strict stand-ins for the Google Apps Script services the data system uses.
// Ranges throw on zero or out-of-sheet sizes, protections and sharing are enforced for
// simulated user edits, and data validation rules are evaluated with a small formula engine.
const crypto = require('crypto');

const S = {
  user: null, owner: null, files: new Map(), props: {}, triggers: [], mails: [],
  ui: { prompts: [], alerts: [], answers: [], yesno: [] }, seq: 1, now: Date.UTC(2027, 1, 10, 6, 0, 0),
  consumer: true, log: []
};
const id = (p) => p + '_' + (S.seq++);
const User = (email) => ({ getEmail: () => email });
const emailOf = (x) => (typeof x === 'string' ? x : x.getEmail()).toLowerCase();

// ---------------------------------------------------------------- values and display
function colLetter(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function colIndex(L) { let n = 0; for (const ch of L) n = n * 26 + ch.charCodeAt(0) - 64; return n; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function serial(d) { return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) / 864e5 + 25569; }
function fromSerial(x) { const ms = Math.round((x - 25569) * 864e5); const u = new Date(ms); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds()); }
function isDate(v) { return v instanceof Date; }

// Parse a string the way Sheets does when it is typed or written by a script into a cell
function parseInput(text, format) {
  if (typeof text !== 'string') return text;
  if (text.startsWith("'")) return text.slice(1);
  if (/^[=+]/.test(text) && format !== '@') return '#FORMULA ' + text;            // Sheets would run it as a formula
  if (format === '@') return text;
  const s = text.trim();
  if (s === '') return '';
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) { const d = new Date(+m[1], +m[2] - 1, +m[3]); if (d.getMonth() === +m[2] - 1) return d; }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);                       // en_GB day/month/year
  if (m) { const d = new Date(+m[3], +m[2] - 1, +m[1]); if (d.getMonth() === +m[2] - 1 && d.getDate() === +m[1]) return d; }
  m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (m && +m[1] < 24 && +m[2] < 60) return new Date(1899, 11, 30, +m[1], +m[2], 0);
  return s;
}
function display(v, format) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (isDate(v) || (typeof v === 'number' && format && /y|h/.test(format) && format !== '@')) {
    const d = isDate(v) ? v : fromSerial(v);
    if (format === 'hh:mm') return pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (format === 'yyyy-mm-dd') return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (format === 'yyyy-mm-dd hh:mm') return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + (d.getHours() || d.getMinutes() ? ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : '');
  }
  return String(v);
}

// ---------------------------------------------------------------- Range, Sheet, Spreadsheet
class Range {
  constructor(sheet, r, c, nr, nc) {
    if (!(nr >= 1) || !(nc >= 1)) throw new Error(`The number of rows and columns in the range must be at least 1 (${sheet.name} ${r},${c},${nr},${nc})`);
    if (r < 1 || c < 1 || r + nr - 1 > sheet.maxRows || c + nc - 1 > sheet.maxCols) throw new Error(`The coordinates of the range are outside the dimensions of the sheet (${sheet.name} rows ${r}-${r + nr - 1} of ${sheet.maxRows}, cols ${c}-${c + nc - 1} of ${sheet.maxCols})`);
    Object.assign(this, { sheet, r, c, nr, nc });
  }
  each(fn) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) fn(this.sheet.cell(this.r + i, this.c + j, true), i, j); }
  grid(fn) { const out = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(fn(this.sheet.cell(this.r + i, this.c + j, false))); out.push(row); } return out; }
  getValues() { return this.grid((x) => (x && x.v !== undefined ? x.v : '')); }
  getValue() { return this.getValues()[0][0]; }
  getDisplayValues() { return this.grid((x) => (x ? display(x.v, x.f) : '')); }
  getDisplayValue() { return this.getDisplayValues()[0][0]; }
  setValues(m) {
    if (!Array.isArray(m) || m.length !== this.nr || m.some((row) => !Array.isArray(row) || row.length !== this.nc)) throw new Error(`The number of rows or columns in the data does not match the range (${this.sheet.name} ${this.getA1Notation()})`);
    this.each((x, i, j) => { const v = m[i][j]; x.v = typeof v === 'string' ? parseInput(v, x.f) : v; });
    return this;
  }
  setValue(v) { return this.setValues([[v]]); }
  clearContent() { this.each((x) => { x.v = ''; }); return this; }
  setNotes(m) { this.each((x, i, j) => { x.n = m[i][j]; }); return this; }
  setNote(n) { this.each((x) => { x.n = n; }); return this; }
  getNote() { const x = this.sheet.cell(this.r, this.c, false); return x && x.n ? x.n : ''; }
  setNumberFormat(f) { this.each((x) => { x.f = f; }); return this; }
  getNumberFormats() { return this.grid((x) => (x && x.f ? x.f : 'General')); }
  setNumberFormats(m) { this.each((x, i, j) => { x.f = m[i][j] === 'General' ? undefined : m[i][j]; }); return this; }
  setDataValidation(rule) { this.each((x) => { x.dv = rule; }); return this; }
  clearDataValidations() { this.each((x) => { x.dv = null; }); return this; }
  getDataValidations() { return this.grid((x) => (x && x.dv ? x.dv : null)); }
  setBackground() { return this; } setFontWeight() { return this; } setFontSize() { return this; } setWrap() { return this; } setVerticalAlignment() { return this; }
  protect() { return new Protection('RANGE', this.sheet.ss, this.sheet, this); }
  getA1Notation() { const a = colLetter(this.c) + this.r; return this.nr === 1 && this.nc === 1 ? a : a + ':' + colLetter(this.c + this.nc - 1) + (this.r + this.nr - 1); }
  getRow() { return this.r; } getColumn() { return this.c; } getLastRow() { return this.r + this.nr - 1; }
  getNumRows() { return this.nr; } getNumColumns() { return this.nc; } getSheet() { return this.sheet; }
  covers(r, c) { return r >= this.r && r < this.r + this.nr && c >= this.c && c < this.c + this.nc; }
}

class Sheet {
  constructor(ss, name) { Object.assign(this, { ss, name, cells: new Map(), maxRows: 1000, maxCols: 26, cf: [] }); }
  key(r, c) { return r + ',' + c; }
  cell(r, c, create) { const k = this.key(r, c); let x = this.cells.get(k); if (!x && create) { x = { v: '', f: null, n: '', dv: null }; this.cells.set(k, x); } return x; }
  getName() { return this.name; } setName(n) { this.name = n; return this; } getParent() { return this.ss; }
  getSheetId() { if (this._id === undefined) this._id = (Sheet._n = (Sheet._n || 100) + 1); return this._id; }
  getRange(r, c, nr, nc) { return new Range(this, r, c, nr === undefined ? 1 : nr, nc === undefined ? 1 : nc); }
  getMaxRows() { return this.maxRows; } getMaxColumns() { return this.maxCols; }
  getLastRow() { let m = 0; for (const [k, x] of this.cells) if (x.v !== '' && x.v !== undefined && x.v !== null) m = Math.max(m, +k.split(',')[0]); return m; }
  getLastColumn() { let m = 0; for (const [k, x] of this.cells) if (x.v !== '' && x.v !== undefined && x.v !== null) m = Math.max(m, +k.split(',')[1]); return m; }
  shift(fn) { const next = new Map(); for (const [k, x] of this.cells) { const [r, c] = k.split(',').map(Number); const nk = fn(r, c); if (nk) next.set(this.key(nk[0], nk[1]), x); } this.cells = next; }
  insertRowsAfter(after, n) { this.shift((r, c) => [r > after ? r + n : r, c]); this.maxRows += n; return this; }
  insertColumnsAfter(after, n) { this.shift((r, c) => [r, c > after ? c + n : c]); this.maxCols += n; return this; }
  deleteRow(row) { this.shift((r, c) => (r === row ? null : [r > row ? r - 1 : r, c])); this.maxRows -= 1; return this; }
  appendRow(arr) { const r = this.getLastRow() + 1; if (r > this.maxRows) this.maxRows = r; if (arr.length > this.maxCols) this.maxCols = arr.length; this.getRange(r, 1, 1, arr.length).setValues([arr]); return this; }
  clear() { for (const x of this.cells.values()) { x.v = ''; x.f = null; x.n = ''; } return this; }
  hideSheet() { this.hidden = true; return this; } isSheetHidden() { return !!this.hidden; }
  setFrozenRows() { return this; } setFrozenColumns() { return this; } setRowHeight() { return this; } setColumnWidths() { return this; } setColumnWidth() { return this; } setTabColor() { return this; }
  setConditionalFormatRules(r) { this.cf = r; return this; } getConditionalFormatRules() { return this.cf; }
  protect() { const ex = this.ss.protections.find((p) => p.type === 'SHEET' && p.sheet === this); return ex || new Protection('SHEET', this.ss, this, null); }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
}

class Protection {
  constructor(type, ss, sheet, range) {
    Object.assign(this, { type, ss, sheet, range, desc: '', domain: false });
    const f = S.files.get(ss.id);
    this.editors = new Set([f.owner].concat([...f.editors]));
    ss.protections.push(this);
  }
  setDescription(d) { this.desc = d; return this; } getDescription() { return this.desc; }
  addEditor(x) { this.editors.add(emailOf(x)); return this; }
  addEditors(a) { a.forEach((x) => this.addEditor(x)); return this; }
  removeEditors(a) { const owner = S.files.get(this.ss.id).owner; a.forEach((x) => { const e = emailOf(x); if (e !== owner) this.editors.delete(e); }); return this; }
  getEditors() { return [...this.editors].map(User); }
  canDomainEdit() { return this.domain; } setDomainEdit(b) { this.domain = b; return this; }
  remove() { const i = this.ss.protections.indexOf(this); if (i >= 0) this.ss.protections.splice(i, 1); }
  covers(sheet, r, c) { return this.sheet === sheet && (this.type === 'SHEET' || this.range.covers(r, c)); }
}

class Spreadsheet {
  constructor(name) {
    Object.assign(this, { id: id('ss'), name, sheets: [], protections: [], tz: 'America/New_York', locale: 'en_US' });
    this.sheets.push(new Sheet(this, 'Sheet1'));
    S.files.set(this.id, new DFile(this.id, name, this));
  }
  getId() { return this.id; } getName() { return this.name; }
  getSheets() { return this.sheets.slice(); }
  getSheetByName(n) { return this.sheets.find((s) => s.name === n) || null; }
  insertSheet(n) { if (this.getSheetByName(n)) throw new Error('A sheet with the name "' + n + '" already exists.'); const s = new Sheet(this, n); this.sheets.push(s); return s; }
  deleteSheet(s) { if (this.sheets.length === 1) throw new Error('cannot delete the only sheet'); this.sheets.splice(this.sheets.indexOf(s), 1); }
  setActiveSheet(s) { this.active = s; return s; }
  moveActiveSheet(pos) { const i = this.sheets.indexOf(this.active); this.sheets.splice(i, 1); this.sheets.splice(pos - 1, 0, this.active); }
  getProtections(t) { return this.protections.filter((p) => p.type === t); }
  setSpreadsheetTimeZone(tz) { this.tz = tz; } getSpreadsheetTimeZone() { return this.tz; }
  setSpreadsheetLocale(l) { this.locale = l; }
}

// ---------------------------------------------------------------- Drive
class DFile {
  constructor(fid, name, ss, content, mime) {
    Object.assign(this, { fid, name, ss, content, mime, owner: S.user, editors: new Set(), viewers: new Set(), parent: null, trashed: false, sharing: 'ANYONE_WITH_LINK', shareable: true });
  }
  getId() { return this.fid; } getName() { return this.name; } getOwner() { return User(this.owner); }
  getEditors() { return [...this.editors].map(User); } getViewers() { return [...this.viewers].map(User); }
  addEditor(e) { this.editors.add(emailOf(e)); this.viewers.delete(emailOf(e)); return this; }
  addViewer(e) { this.viewers.add(emailOf(e)); return this; }
  removeEditor(x) { this.editors.delete(emailOf(x)); return this; }
  removeViewer(x) { this.viewers.delete(emailOf(x)); return this; }
  setSharing(a) { this.sharing = a; return this; } setShareableByEditors(b) { this.shareable = b; return this; }
  moveTo(folder) { this.parent = folder; return this; }
  makeCopy(name, folder) {
    if (!this.ss) { const f = new DFile(id('file'), name || this.name, null, this.content, this.mime); f.parent = folder || null; S.files.set(f.fid, f); return f; }
    const c = new Spreadsheet(name || this.name);
    c.sheets = this.ss.sheets.map((sh) => { const n = new Sheet(c, sh.name); for (const [k, x] of sh.cells) n.cells.set(k, Object.assign({}, x)); n.maxRows = sh.maxRows; n.maxCols = sh.maxCols; return n; });
    const f = S.files.get(c.id); if (folder) f.parent = folder; return f;
  }
  setTrashed(b) { this.trashed = b; return this; } isTrashed() { return this.trashed; }
  getContent() { return this.content; }
  getBlob() { if (!this.blob) throw new Error('not a binary file'); return this.blob; }
}
class DFolder {
  constructor(name, parent) { Object.assign(this, { fid: id('folder'), name, parent, trashed: false }); S.files.set(this.fid, this); }
  getId() { return this.fid; } getName() { return this.name; } getUrl() { return 'https://drive.google.com/drive/folders/' + this.fid; }
  isTrashed() { let f = this; while (f) { if (f.trashed) return true; f = f.parent; } return false; }
  setTrashed(b) { this.trashed = b; return this; }
  createFolder(n) { return new DFolder(n, this); }
  children() { return [...S.files.values()].filter((x) => x.parent === this); }
  getFolders() { return iter(this.children().filter((x) => x instanceof DFolder && !x.trashed)); }
  getFoldersByName(n) { return iter(this.children().filter((x) => x instanceof DFolder && !x.trashed && x.name === n)); }
  getFiles() { return iter(this.children().filter((x) => x instanceof DFile && !x.trashed)); }
  createFile(name, content, mime) {
    if (name && name.isBlob) { const b = name, f = new DFile(id('file'), b.getName(), null, null, b.getContentType()); f.blob = b; f.parent = this; S.files.set(f.fid, f); return f; }
    if (typeof content !== 'string') throw new Error('createFile expects text content');
    const f = new DFile(id('file'), name, null, content, mime); f.parent = this; S.files.set(f.fid, f); return f;
  }
}
function iter(list) { let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; }
function hasAccess(f, user) { return f.owner === user || f.editors.has(user) || f.viewers.has(user); }

// ---------------------------------------------------------------- formula engine (data validation and flag rules)
function tokenize(s) {
  const t = []; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"') { let j = i + 1, out = ''; while (j < s.length) { if (s[j] === '"') { if (s[j + 1] === '"') { out += '"'; j += 2; continue; } break; } out += s[j++]; } if (j >= s.length) throw new Error('Unterminated string in ' + s); t.push({ t: 'str', v: out }); i = j + 1; continue; }
    const two = s.slice(i, i + 2);
    if (['<=', '>=', '<>'].includes(two)) { t.push({ t: 'op', v: two }); i += 2; continue; }
    if ('=<>+-*/&(),'.includes(ch)) { t.push({ t: ch === '(' || ch === ')' || ch === ',' ? ch : 'op', v: ch }); i++; continue; }
    let m = /^\d*\.?\d+/.exec(s.slice(i));
    if (m && /\d/.test(ch)) { t.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    m = /^(TRUE|FALSE)(?![A-Z0-9_(])/.exec(s.slice(i));
    if (m) { t.push({ t: 'bool', v: m[0] === 'TRUE' }); i += m[0].length; continue; }
    m = /^[A-Z_][A-Z0-9_.]*(?=\()/.exec(s.slice(i));
    if (m) { t.push({ t: 'fn', v: m[0] }); i += m[0].length; continue; }
    m = /^\$?[A-Z]{1,3}\$?\d*(?::\$?[A-Z]{1,3}\$?\d*)?/.exec(s.slice(i));
    if (m && m[0].length) { t.push({ t: 'ref', v: m[0] }); i += m[0].length; continue; }
    throw new Error('Cannot tokenize at "' + s.slice(i) + '" in ' + s);
  }
  return t;
}
function parse(src) {
  const toks = tokenize(src.replace(/^=/, '')); let p = 0;
  const peek = () => toks[p], take = (tt, v) => { const k = toks[p]; if (!k || k.t !== tt || (v !== undefined && k.v !== v)) throw new Error('Parse error near ' + JSON.stringify(k) + ' in ' + src); p++; return k; };
  const cmp = () => { let l = cat(); while (peek() && peek().t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(peek().v)) { const o = toks[p++].v; l = { k: 'bin', o, l, r: cat() }; } return l; };
  const cat = () => { let l = add(); while (peek() && peek().t === 'op' && peek().v === '&') { p++; l = { k: 'bin', o: '&', l, r: add() }; } return l; };
  const add = () => { let l = mul(); while (peek() && peek().t === 'op' && ['+', '-'].includes(peek().v)) { const o = toks[p++].v; l = { k: 'bin', o, l, r: mul() }; } return l; };
  const mul = () => { let l = un(); while (peek() && peek().t === 'op' && ['*', '/'].includes(peek().v)) { const o = toks[p++].v; l = { k: 'bin', o, l, r: un() }; } return l; };
  const un = () => { if (peek() && peek().t === 'op' && peek().v === '-') { p++; return { k: 'neg', e: un() }; } return prim(); };
  const prim = () => {
    const k = peek();
    if (!k) throw new Error('Unexpected end in ' + src);
    if (k.t === 'num' || k.t === 'str' || k.t === 'bool') { p++; return { k: 'lit', v: k.v }; }
    if (k.t === 'ref') { p++; return { k: 'ref', v: k.v }; }
    if (k.t === 'fn') { p++; take('('); const args = []; if (peek() && peek().t !== ')') { args.push(cmp()); while (peek() && peek().t === ',') { p++; args.push(cmp()); } } take(')'); return { k: 'fn', name: k.v, args }; }
    if (k.t === '(') { p++; const e = cmp(); take(')'); return e; }
    throw new Error('Unexpected token ' + JSON.stringify(k) + ' in ' + src);
  };
  const tree = cmp();
  if (p !== toks.length) throw new Error('Trailing tokens in ' + src);
  return tree;
}
const ERR = (m) => ({ err: m });
const isErr = (x) => x && typeof x === 'object' && 'err' in x;
function refRange(ref, ctx, sheet) {
  const [a, b] = ref.split(':');
  const one = (x, isEnd) => {
    const m = /^(\$?)([A-Z]{1,3})(\$?)(\d*)$/.exec(x); if (!m) throw new Error('Bad ref ' + x);
    const c = colIndex(m[2]) + (m[1] ? 0 : ctx.colOff);
    let r = m[4] === '' ? (isEnd ? sheet.maxRows : 1) : +m[4] + (m[3] ? 0 : ctx.rowOff);
    return [r, c];
  };
  const [r1, c1] = one(a, false), [r2, c2] = b ? one(b, true) : [r1, c1];
  return { range: true, sheet, r1, c1, r2, c2 };
}
function cellVal(sheet, r, c) { const x = sheet.cell(r, c, false); const v = x ? x.v : ''; if (isDate(v)) return serial(v); return v === undefined || v === null ? '' : v; }
function scalar(v) {
  if (v && v.range) { if (v.r1 !== v.r2 || v.c1 !== v.c2) return ERR('#VALUE!'); return cellVal(v.sheet, v.r1, v.c1); }
  return v;
}
function cells(v) { const out = []; for (let r = v.r1; r <= v.r2; r++) { const row = []; for (let c = v.c1; c <= v.c2; c++) row.push(cellVal(v.sheet, r, c)); out.push(row); } return out; }
function matches(cell, crit) {
  if (crit === '') return cell === '';
  const cn = typeof cell === 'number' ? cell : (cell !== '' && !isNaN(Number(cell)) ? Number(cell) : null);
  const kn = typeof crit === 'number' ? crit : (crit !== '' && !isNaN(Number(crit)) ? Number(crit) : null);
  if (kn !== null && cn !== null) return kn === cn;
  return String(cell).toLowerCase() === String(crit).toLowerCase();
}
function truthy(v) { if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === '') return false; return ERR('#VALUE!'); }
function compare(o, a, b) {
  if (isErr(a)) return a; if (isErr(b)) return b;
  const norm = (x) => (typeof x === 'string' ? x.toLowerCase() : x);
  if (o === '=') {
    if (a === '' && b === '') return true;
    if (typeof a === typeof b) return norm(a) === norm(b);
    return (a === '' && b === 0) || (b === '' && a === 0);
  }
  if (o === '<>') return !compare('=', a, b);
  if (typeof a === 'number' && typeof b === 'number') return o === '<' ? a < b : o === '>' ? a > b : o === '<=' ? a <= b : a >= b;
  if (typeof a === 'string' && typeof b === 'string') { const x = a.toLowerCase(), y = b.toLowerCase(); return o === '<' ? x < y : o === '>' ? x > y : o === '<=' ? x <= y : x >= y; }
  if (a === '' && typeof b === 'number') return compare(o, 0, b);
  if (b === '' && typeof a === 'number') return compare(o, a, 0);
  const rank = (x) => (typeof x === 'number' ? 0 : typeof x === 'string' ? 1 : 2);
  return o === '<' ? rank(a) < rank(b) : o === '>' ? rank(a) > rank(b) : o === '<=' ? rank(a) <= rank(b) : rank(a) >= rank(b);
}
function evalNode(n, ctx) {
  switch (n.k) {
    case 'lit': return n.v;
    case 'ref': return refRange(n.v, ctx, ctx.sheet);
    case 'neg': { const v = scalar(evalNode(n.e, ctx)); return isErr(v) ? v : typeof v === 'number' ? -v : ERR('#VALUE!'); }
    case 'bin': {
      const a = scalar(evalNode(n.l, ctx)), b = scalar(evalNode(n.r, ctx));
      if (['=', '<>', '<', '>', '<=', '>='].includes(n.o)) return compare(n.o, a, b);
      if (isErr(a)) return a; if (isErr(b)) return b;
      if (n.o === '&') return String(a) + String(b);
      const x = a === '' ? 0 : Number(a), y = b === '' ? 0 : Number(b);
      if (isNaN(x) || isNaN(y)) return ERR('#VALUE!');
      return n.o === '+' ? x + y : n.o === '-' ? x - y : n.o === '*' ? x * y : y === 0 ? ERR('#DIV/0!') : x / y;
    }
    case 'fn': return callFn(n.name, n.args, ctx);
  }
  throw new Error('bad node');
}
function callFn(name, args, ctx) {
  const ev = (i) => evalNode(args[i], ctx), sv = (i) => scalar(ev(i));
  switch (name) {
    case 'AND': case 'OR': {
      const vals = args.map((a, i) => truthy(sv(i)));
      const e = vals.find(isErr); if (e) return e;
      return name === 'AND' ? vals.every(Boolean) : vals.some(Boolean);
    }
    case 'IFERROR': { const v = sv(0); return isErr(v) ? sv(1) : v; }
    case 'ISNUMBER': { const v = sv(0); return typeof v === 'number'; }
    case 'INT': { const v = sv(0); return isErr(v) ? v : typeof v === 'number' ? Math.floor(v) : ERR('#VALUE!'); }
    case 'LEN': { const v = sv(0); return isErr(v) ? v : String(v).length; }
    case 'TO_TEXT': { const v = sv(0); return isErr(v) ? v : String(v); }
    case 'VALUE': { const v = sv(0); if (isErr(v)) return v; if (typeof v === 'number') return v; const x = Number(String(v).trim()); return String(v).trim() === '' ? 0 : isNaN(x) ? ERR('#VALUE!') : x; }
    case 'RIGHT': { const v = sv(0), k = sv(1); return isErr(v) ? v : String(v).slice(-k); }
    case 'EXACT': { const a = sv(0), b = sv(1); return String(a) === String(b); }
    case 'REGEXMATCH': { const v = sv(0), re = sv(1); if (isErr(v)) return v; if (typeof v !== 'string') return ERR('#VALUE! REGEXMATCH needs text'); return new RegExp(re).test(v); }
    case 'INDIRECT': {
      const ref = sv(0), m = /^([^!]+)!(.+)$/.exec(ref); if (!m) throw new Error('INDIRECT needs sheet!range: ' + ref);
      const sh = ctx.ss.getSheetByName(m[1]); if (!sh) return ERR('#REF! no sheet ' + m[1]);
      return refRange(m[2], { rowOff: 0, colOff: 0 }, sh);
    }
    case 'COUNTIF': { const r = ev(0), crit = sv(1); if (!r.range) return ERR('#VALUE!'); return cells(r).flat().filter((c) => matches(c, crit)).length; }
    case 'COUNTIFS': {
      const pairs = []; for (let i = 0; i < args.length; i += 2) pairs.push([ev(i), sv(i + 1)]);
      const grids = pairs.map(([r]) => cells(r)); const h = grids[0].length, w = grids[0][0].length;
      if (grids.some((g) => g.length !== h || g[0].length !== w)) return ERR('#VALUE! COUNTIFS ranges differ in size');
      let n = 0; for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) if (pairs.every((p, k) => matches(grids[k][i][j], p[1]))) n++;
      return n;
    }
  }
  throw new Error('Function not supported by the test engine: ' + name);
}
function evalFormula(formula, sheet, row, col, firstRow, firstCol) {
  const tree = parse(formula);
  const v = scalar(evalNode(tree, { sheet, ss: sheet.ss, rowOff: row - firstRow, colOff: col - firstCol }));
  return v;
}

// Data validation builder: keeps the criteria so the harness can enforce them
class DVBuilder {
  constructor() { this.rule = { allowInvalid: true, help: '', kind: null }; }
  setAllowInvalid(b) { this.rule.allowInvalid = b; return this; }
  setHelpText(t) { this.rule.help = t; return this; }
  requireValueInList(v) { this.rule.kind = 'list'; this.rule.values = v; return this; }
  requireNumberBetween(a, b) { this.rule.kind = 'number'; this.rule.min = a; this.rule.max = b; return this; }
  requireDateOnOrAfter(d) { this.rule.kind = 'dateAfter'; this.rule.date = d; return this; }
  requireFormulaSatisfied(f) { parse(f); this.rule.kind = 'formula'; this.rule.formula = f; return this; }   // parse now: a typo fails setup
  build() { if (!this.rule.kind) throw new Error('validation rule has no criteria'); return Object.assign({}, this.rule); }
}
function ruleAccepts(rule, sheet, r, c, value) {
  if (!rule) return true;
  if (value === '' || value === undefined) return true;
  if (rule.kind === 'list') return typeof value === 'string' && rule.values.includes(value);
  if (rule.kind === 'number') return typeof value === 'number' && value >= rule.min && value <= rule.max;
  if (rule.kind === 'dateAfter') return isDate(value) && value >= rule.date;
  if (rule.kind === 'formula') {
    const firstRow = 2, firstCol = c;                         // every rule here applies to one column starting at row 2
    const out = evalFormula(rule.formula, sheet, r, c, firstRow, firstCol);
    return out === true;
  }
  throw new Error('unknown rule ' + rule.kind);
}
class CFBuilder {
  constructor() { this.r = {}; }
  whenFormulaSatisfied(f) { parse(f); this.r.formula = f; return this; }
  setBackground(c) { this.r.bg = c; return this; } setRanges(r) { this.r.ranges = r; return this; }
  build() { return this.r; }
}

// ---------------------------------------------------------------- services
const UI = {
  ButtonSet: { OK: 'OK', OK_CANCEL: 'OK_CANCEL', YES_NO: 'YES_NO' },
  Button: { OK: 'ok', CANCEL: 'cancel', YES: 'yes', NO: 'no', CLOSE: 'close' },
  prompt(title, msg) {
    S.ui.prompts.push({ title, msg });
    if (!S.ui.answers.length) throw new Error('No scripted answer for prompt: ' + title + ' / ' + msg.slice(0, 60));
    const a = S.ui.answers.shift();
    return { getSelectedButton: () => a.button || 'ok', getResponseText: () => a.text || '' };
  },
  alert(title, msg, buttons) {
    S.ui.alerts.push({ title, msg: msg || '' });
    if (buttons === 'YES_NO') return S.ui.yesno.length ? S.ui.yesno.shift() : 'yes';
    if (buttons === 'OK_CANCEL' && S.ui.okcancel && S.ui.okcancel.length) return S.ui.okcancel.shift();
    return 'ok';
  },
  createMenu(name) { const m = { name, items: [], addItem(cap, fn) { m.items.push(fn); return m; }, addSeparator() { return m; }, addToUi() { S.menu = m; } }; return m; }
};
const SpreadsheetApp = {
  _active: null,
  getActive() { return this._active; }, getActiveSpreadsheet() { return this._active; },
  openById(i) { const f = S.files.get(i); if (!f || !f.ss) throw new Error('Unexpected error while getting the method or property openById'); if (!hasAccess(f, S.user)) throw new Error('You do not have permission to access the requested document.'); return f.ss; },
  create(n) { return new Spreadsheet(n); },
  newDataValidation() { return new DVBuilder(); },
  newConditionalFormatRule() { return new CFBuilder(); },
  flush() {}, getUi() { return UI; },
  ProtectionType: { SHEET: 'SHEET', RANGE: 'RANGE' }
};
const DriveApp = {
  Access: { PRIVATE: 'PRIVATE', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' }, Permission: { NONE: 'NONE', VIEW: 'VIEW', EDIT: 'EDIT' },
  getFileById(i) { const f = S.files.get(i); if (!f || !(f instanceof DFile)) throw new Error('No item with the given ID could be found'); if (!hasAccess(f, S.user)) throw new Error('Access denied: DriveApp.'); return f; },
  getFolderById(i) { const f = S.files.get(i); if (!f || !(f instanceof DFolder)) throw new Error('No folder with the given ID'); return f; },
  createFolder(n) { return new DFolder(n, null); }
};
const Session = {
  getActiveUser: () => User(S.activeBlank ? '' : S.user),
  getEffectiveUser: () => User(S.user),
  getScriptTimeZone: () => 'America/New_York'
};
const PropertiesService = { getScriptProperties: () => ({
  getProperty: (k) => (k in S.props ? S.props[k] : null), setProperty(k, v) { if (String(v).length > 9216) throw new Error('Argument too large: value (' + k + ', ' + String(v).length + ' bytes; Google allows about 9 KB per property)'); S.props[k] = String(v); return this; },
  setProperties(o) { Object.keys(o).forEach((k) => this.setProperty(k, o[k])); return this; },
  deleteProperty(k) { delete S.props[k]; return this; }, getProperties: () => Object.assign({}, S.props) }) };
const lockState = { held: false };
const LockService = {
  getScriptLock: () => ({ tryLock: () => { if (lockState.held) return false; lockState.held = true; return true; }, waitLock: () => { if (lockState.held) throw new Error('lock busy'); lockState.held = true; }, releaseLock: () => { lockState.held = false; } }),
  getDocumentLock() { return this.getScriptLock(); }
};
const ScriptApp = {
  getScriptId: () => 'SCRIPT_ID_TEST', getOAuthToken: () => 'token-test',
  getService: () => ({ getUrl: () => S.webAppUrl || null }),
  getProjectTriggers: () => S.triggers.slice(),
  deleteTrigger: (t) => { S.triggers.splice(S.triggers.indexOf(t), 1); },
  newTrigger(fn) {
    const t = { fn, getHandlerFunction: () => fn, owner: S.user, uid: id('trig') };
    t.getUniqueId = () => t.uid;
    const done = () => { S.triggers.push(t); return t; };
    return {
      forSpreadsheet(x) { t.source = typeof x === 'string' ? x : x.getId(); return { onEdit: () => { t.kind = 'onEdit'; return { create: done }; }, onChange: () => { t.kind = 'onChange'; return { create: done }; } }; },
      timeBased() { t.kind = 'clock'; const b = { everyHours(n) { t.hours = n; return b; }, everyDays(n) { t.days = n; return b; }, atHour(h) { t.atHour = h; return b; }, inTimezone(z) { t.tz = z; return b; }, after(ms) { t.after = ms; return b; }, create: done }; return b; }
    };
  }
};

// A stand-in for the web: GitHub serves S.web.github, and Google's Apps Script API is a small project store in S.web.api
const UrlFetchApp = {
  fetch(url, opt) {
    opt = opt || {}; const W = S.web || (S.web = {}); const reply = (code, body) => ({ getResponseCode: () => code, getContentText: () => (typeof body === 'string' ? body : JSON.stringify(body)) });
    W.calls = W.calls || [];
    if (/googleapis\.com\/(upload\/)?drive\/v3\/files/.test(url)) {           // Google Drive text recognition: upload as a Doc, export the text, delete
      W.calls.push({ url, method: opt.method || 'GET' }); W.ocr = W.ocr || { up: 0, del: 0, live: {} };
      if (/\/upload\//.test(url)) { if (W.ocrFail) return reply(403, 'forbidden'); const id = 'ocr' + (++W.ocr.up); W.ocr.live[id] = true; W.ocr.lastUrl = url; return reply(200, { id }); }
      const ex = /files\/([^/?]+)\/export/.exec(url); if (ex) return reply(200, Array.isArray(W.ocrTexts) && W.ocrTexts.length ? W.ocrTexts.shift() : W.ocrText || '');      // ocrTexts: one text per reading, in order
      const dl = /files\/([^/?]+)$/.exec(url); if (dl && (opt.method || '').toLowerCase() === 'delete') { delete W.ocr.live[dl[1]]; W.ocr.del++; return reply(204, ''); }
      return reply(404, 'unknown');
    }
    W.calls.push({ url, method: opt.method || 'GET', body: opt.payload ? JSON.parse(opt.payload) : null });
    if (/raw\.githubusercontent\.com/.test(url)) { if (W.githubDown) throw new Error('DNS error'); return reply(W.githubCode || 200, W.github || ''); }
    const m = /script\.googleapis\.com\/v1\/projects\/([^/]+)\/(content|versions|deployments)(?:\/([^/?]+))?/.exec(url);
    if (!m) return reply(404, 'unknown');
    const A = W.api; if (!A) return reply(404, 'no project');
    if (A.error) return reply(A.error.code, A.error.body);
    const method = opt.method || 'GET', body = opt.payload ? JSON.parse(opt.payload) : null;
    if (m[2] === 'content') { if (method === 'GET') return reply(200, { files: A.files.map((f) => ({ name: f.name, type: f.type, source: f.source })) }); A.files = body.files; A.puts = (A.puts || 0) + 1; return reply(200, { files: A.files }); }
    if (m[2] === 'versions') { A.versions.push({ description: body.description, files: A.files.map((f) => Object.assign({}, f)) }); return reply(200, { versionNumber: A.versions.length }); }
    if (m[2] === 'deployments') {
      if (method === 'GET') return reply(200, { deployments: A.deployments });
      const d = A.deployments.filter((x) => x.deploymentId === m[3])[0]; if (!d) return reply(404, 'no deployment');
      d.deploymentConfig = body.deploymentConfig; return reply(200, d);
    }
    return reply(400, 'bad');
  }
};
const cacheStore = new Map();
const CacheService = { getScriptCache: () => ({ get: (k) => (cacheStore.has(k) ? cacheStore.get(k) : null), put: (k, v) => { if (String(v).length > 100000) throw new Error('Argument too large'); cacheStore.set(k, String(v)); }, remove: (k) => cacheStore.delete(k) }), _store: cacheStore };
const MailApp = { sendEmail(to, subject, body) { if (!to || /(^|,)(,|$)/.test(to)) throw new Error('Invalid email: ' + to); S.mails.push({ to, subject, body }); } };
const Utilities = {
  DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
  getUuid: () => crypto.randomUUID(),
  computeDigest(alg, s) { const h = crypto.createHash(alg); if (Array.isArray(s)) h.update(Buffer.from(s.map((b) => b & 255))); else h.update(s, 'utf8'); return [...h.digest()].map((b) => (b > 127 ? b - 256 : b)); },
  base64Decode(t) { return [...Buffer.from(String(t), 'base64')].map((b) => (b > 127 ? b - 256 : b)); },
  base64Encode(bytes) { return Buffer.from(bytes.map((b) => b & 255)).toString('base64'); },
  newBlob(bytes, mime, name) { const b = { bytes: typeof bytes === 'string' ? [...Buffer.from(bytes, 'utf8')].map((x) => (x > 127 ? x - 256 : x)) : bytes.slice(), mime, name, getBytes: () => b.bytes.slice(), getContentType: () => b.mime, getName: () => b.name, setContentType: (m) => { b.mime = m; return b; }, setName: (n) => { b.name = n; return b; }, getDataAsString: () => Buffer.from(b.bytes.map((x) => x & 255)).toString('utf8'), getAs: (m) => { const c = Utilities.newBlob(b.bytes.slice(), m, b.name); c.convertedFrom = b.mime; return c; }, isBlob: true }; return b; },
  // A real (stored, uncompressed) zip, as Utilities.zip makes a real one; entry names keep their folders.
  zip(blobs, name) {
    const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const parts = [], central = []; let off = 0;
    for (const b of blobs) {
      const data = Buffer.from(b.getBytes().map((x) => x & 255)), nm = Buffer.from(b.getName(), 'utf8'), c = crc(data);
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE(0, 8); h.writeUInt32LE(0, 10); h.writeUInt32LE(c, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26); h.writeUInt16LE(0, 28);
      parts.push(h, nm, data);
      const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt32LE(c, 16); cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(off, 42);
      central.push(cd, nm); off += 30 + nm.length + data.length;
    }
    const cdBuf = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(blobs.length, 8); end.writeUInt16LE(blobs.length, 10); end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(off, 16);
    return Utilities.newBlob([...Buffer.concat(parts.concat([cdBuf, end]))].map((x) => (x > 127 ? x - 256 : x)), 'application/zip', name || 'Archive.zip');
  },
  formatDate(d, tz, fmt) {
    const parts = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' })
      .formatToParts(d).forEach((p) => { parts[p.type] = p.value; });
    const hh = parts.hour === '24' ? '00' : parts.hour;
    return fmt.replace('yyyy', parts.year).replace('MM', parts.month).replace('dd', parts.day).replace('HH', hh).replace('mm', parts.minute).replace('EEE', parts.weekday);
  }
};
const MimeType = { CSV: 'text/csv', PLAIN_TEXT: 'text/plain' };
const ContentService = { MimeType: { JSON: 'application/json' },
  createTextOutput(s) { const o = { s, mime: 'text/plain', getContent: () => o.s, setMimeType(m) { o.mime = m; return o; } }; return o; } };

// ---------------------------------------------------------------- simulated people
function canEdit(ss, sheet, r, c, user) {
  const f = S.files.get(ss.id);
  if (f.owner !== user && !f.editors.has(user)) return false;
  return ss.protections.filter((p) => p.covers(sheet, r, c)).every((p) => p.editors.has(user) || f.owner === user);
}
// A person types into a cell. Returns 'ok', 'denied' or 'rejected'. On 'ok' the installable
// onEdit triggers for that file run as their owner, as they do in Google.
function type(user, ss, tab, row, key, text) {
  const sh = ss.getSheetByName(tab); if (!sh) throw new Error('no tab ' + tab);
  const head = sh.getRange(1, 1, 1, sh.getMaxColumns()).getDisplayValues()[0];
  const c = head.indexOf(key) + 1; if (c < 1) throw new Error('no column ' + key + ' in ' + tab);
  if (!canEdit(ss, sh, row, c, user)) return 'denied';
  const x = sh.cell(row, c, true), value = parseInput(String(text), x.f), old = x.v;
  x.v = value;                                                   // Sheets checks the rule with the new value in place
  let accepted = true;
  try { accepted = !x.dv || x.dv.allowInvalid || ruleAccepts(x.dv, sh, row, c, value); } catch (e) { x.v = old; throw e; }
  if (!accepted) { x.v = old; return 'rejected'; }
  fireEdit(ss, sh.getRange(row, c), user, old, text);
  return 'ok';
}
function fireEdit(ss, range, user, old, text) {
  S.triggers.filter((t) => t.kind === 'onEdit' && t.source === ss.id).forEach((t) => {
    const saved = S.user, savedBlank = S.activeBlank;
    S.user = t.owner; S.activeBlank = true;
    try {
      S.ctx.__ev = { range, source: ss, value: text, oldValue: old instanceof Date ? serial(old) : (old === '' ? undefined : old), user: User(S.consumer && user !== t.owner ? '' : user) };
      S.run(t.fn + '(__ev)');
    } finally { S.user = saved; S.activeBlank = savedBlank; }
  });
}
// A person deletes a whole row: onEdit does not fire, onChange does
function deleteRow(user, ss, tab, row) {
  const sh = ss.getSheetByName(tab);
  sh.deleteRow(row);
  S.triggers.filter((t) => t.kind === 'onChange' && t.source === ss.id).forEach((t) => {
    const saved = S.user; S.user = t.owner;
    try { S.ctx.__ev = { changeType: 'REMOVE_ROW', triggerUid: t.uid, user: User(S.consumer && user !== t.owner ? '' : user) }; S.run(t.fn + '(__ev)'); } finally { S.user = saved; }
  });
}
// A person pastes a block (plain paste): values land and the pasted cells lose their checks
function plainPaste(user, ss, tab, row, col, matrix) {
  const sh = ss.getSheetByName(tab);
  for (let i = 0; i < matrix.length; i++) for (let j = 0; j < matrix[i].length; j++) {
    if (!canEdit(ss, sh, row + i, col + j, user)) return 'denied';
  }
  matrix.forEach((r, i) => r.forEach((v, j) => { const x = sh.cell(row + i, col + j, true); x.v = parseInput(String(v), x.f); x.dv = null; }));
  fireEdit(ss, sh.getRange(row, col, matrix.length, matrix[0].length), user, '', '');
  return 'ok';
}

module.exports = { CacheService, ContentService, S, SpreadsheetApp, DriveApp, Session, PropertiesService, LockService, ScriptApp, UrlFetchApp, MailApp, Utilities, MimeType, UI,
  Spreadsheet, DFolder, type, plainPaste, deleteRow, canEdit, parse, evalFormula, ruleAccepts, colLetter, display, lockState };
