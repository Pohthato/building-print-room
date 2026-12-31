// Building Print Room. Everything runs in the browser; nothing typed here is sent anywhere.
{
const CFG = window.BPR || {}, KIT = false, FREE = KIT || !CFG.buy ? Infinity : 30;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = (v, d, lo, hi) => { v = parseFloat(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const PAGE = { letter: [850, 1100, '8.5in', '11in'], a4: [827, 1169, '210mm', '297mm'] };   // hundredths of an inch
const FONT = 'Franklin,FranklinX,system-ui,sans-serif';
const cx = document.createElement('canvas').getContext('2d');
const width = (t, wt = 600) => { cx.font = `${wt} 100px ${FONT}`; return cx.measureText(t).width / 100; };
const fit = (t, w, max, wt) => Math.min(max, w / Math.max(.01, width(t, wt)));
const text = (t, x, y, size, o = {}) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="${FONT}" font-size="${size.toFixed(2)}" font-weight="${o.wt || 600}" fill="${o.fill || '#000'}" text-anchor="${o.at || 'middle'}">${esc(t)}</text>`;

const DEF = { building: 'Maple Court', list: '101, Rivera\n102, Okafor\n103, Lindqvist\n104, Nguyen\n201, Haddad\n202, Kowalski & Park\n203, Vacant\n204, Moreau', paper: 'letter', unit: 'in', measured: '',
  sw: '3', sh: '0.75', show: 'both', same: true, invert: false, copies: '1',
  pw: '2.5', ph: '4.75', title: 'Resident parking', prefix: 'M', start: '1', count: '12', digits: '3', valid: 'Valid through Dec 31, 2027', note: 'Hang from mirror, number facing out', color: '#1746d1', hole: true, back: false,
  vw: '3.8', vh: '5.1', vtitle: 'Visitor parking', vprefix: 'V', vstart: '1', vcount: '8', vdigits: '3', vlines: 'Plate\nFrom\nUntil\nApproved by', vnote: 'Place face up on the dashboard', vcolor: '#b3261e',
  kw: '1.25', kh: '0.75', per: '2', khole: true, dtitle: '', sort: 'name', cols: '2', dark: true, dshow: 'both', codes: {}, logo: '' };
const KEY = KIT ? 'bpr-kit' : 'bpr';
let book = { cur: 'Building 1', all: {} }, S = { ...DEF };
const load = () => { try { const b = JSON.parse(localStorage.getItem(KEY)); if (b?.all) { book = b; S = { ...DEF, ...b.all[b.cur] }; } } catch {} };
const save = () => { book.all[book.cur] = S; try { localStorage.setItem(KEY, JSON.stringify(book)); } catch {} };
load();

const people = () => S.list.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
  const uq = t => t.trim().replace(/^"([\s\S]*)"$/, '$1').replace(/""/g, '"').trim();   // spreadsheet quoting
  const m = l.match(/^("(?:[^"]|"")*"|[^,\t]*)[,\t](.*)$/); return m ? { unit: uq(m[1]), name: uq(m[2]) } : { unit: uq(l), name: '' }; }).filter(p => p.unit || p.name);
const inches = v => num(v, 1, .01, 5000) / (S.unit === 'mm' ? 25.4 : 1) * 100;
const scale = () => { const m = parseFloat(S.measured), want = S.unit === 'mm' ? 150 : 6; const k = want / m; return m && k > .8 && k < 1.25 ? k : 1; };
const svg = (body, bg = '') => { const [w, h, a, b] = PAGE[S.paper]; return `<svg xmlns="http://www.w3.org/2000/svg" width="${a}" height="${b}" viewBox="0 0 ${w} ${h}">${bg}${body}</svg>`; };

// Lay cells of an exact size on as many pages as needed. The grid is centred so backs line up with fronts.
function sheets(items, w, h, draw, gap = 0, back) {
  const k = scale(), [W, H] = PAGE[S.paper], m = 25, cw = w * k, ch = h * k, g = gap * k;
  const nx = Math.floor((W - 2 * m + g + .01) / (cw + g)), ny = Math.floor((H - 2 * m + g + .01) / (ch + g));
  if (nx < 1 || ny < 1) return { error: 'That size does not fit on the page. Make it smaller or switch the paper.' };
  const x0 = (W - nx * cw - (nx - 1) * g) / 2, y0 = (H - ny * ch - (ny - 1) * g) / 2, out = [];
  const page = (part, fn, mirror) => svg(part.map((it, i) => { let c = i % nx; if (mirror) c = nx - 1 - c;
    return `<g transform="translate(${(x0 + c * (cw + g)).toFixed(3)} ${(y0 + Math.floor(i / nx) * (ch + g)).toFixed(3)}) scale(${k.toFixed(5)})">${fn(it)}</g>`; }).join(''));
  for (let i = 0; i < items.length; i += nx * ny) { const part = items.slice(i, i + nx * ny); out.push(page(part, draw)); if (back) out.push(page(part, back, true)); }
  return { pages: out, per: nx * ny };
}
function table(title, heads, widths, rows) {           // register pages
  const [W, H] = PAGE[S.paper], m = 50, rh = 26, top = 120, tot = widths.reduce((a, b) => a + b), xs = []; let x = m;
  for (const w of widths) { xs.push(x); x += w / tot * (W - 2 * m); } xs.push(x);
  const per = Math.floor((H - top - m) / rh) - 1, out = [];
  for (let i = 0; i < Math.max(rows.length, 1); i += per) {
    let b = text(title, m, 80, fit(title, W - 2 * m, 26, 600), { at: 'start' });
    const row = (cells, y, wt) => cells.map((c, j) => { const w = xs[j + 1] - xs[j] - 10; return c ? text(c, xs[j] + 5, y + 18, fit(c, w, 12, wt), { at: 'start', wt }) : ''; }).join('');
    const part = rows.slice(i, i + per); b += row(heads, top, 700);
    part.forEach((r, j) => b += row(r, top + rh * (j + 1), 400));
    for (let j = 0; j <= part.length + 1; j++) b += `<path d="M${m} ${top + rh * j}H${W - m}" stroke="#777" stroke-width="${j == 1 ? 1.4 : .5}"/>`;
    xs.forEach(v => b += `<path d="M${v} ${top}V${top + rh * (part.length + 1)}" stroke="#777" stroke-width=".5"/>`);
    out.push(svg(b));
  }
  return out;
}
const cut = (w, h) => `<rect width="${w}" height="${h}" fill="none" stroke="#999" stroke-width=".6"/>`;
const cap = (a, r) => { if (a.length > FREE) { r.capped = a.length; return a.slice(0, FREE); } return a; };

const numbers = (pre, start, count, digits) => { const s = Math.round(num(start, 1, 0, 999999)), c = Math.round(num(count, 1, 1, 2000)), d = Math.round(num(digits, 3, 1, 6)); return Array.from({ length: c }, (_, i) => pre + String(s + i).padStart(d, '0')); };
const paint = v => { const c = /^#[0-9a-f]{6}$/i.test(v) ? v : '#1746d1', l = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return [c, l[0] * .299 + l[1] * .587 + l[2] * .114 > 150 ? '#000' : '#fff']; };

const T = {
  strips: { name: 'Name strips', make() {
    const r = {}, w = inches(S.sw), h = inches(S.sh), n = Math.round(num(S.copies, 1, 1, 20)), fg = S.invert ? '#fff' : '#000';
    const items = cap(people(), r).flatMap(p => Array(n).fill(S.show === 'unit' ? p.unit : S.show === 'name' ? p.name || p.unit : [p.unit, p.name].filter(Boolean).join('  ')));
    const pad = Math.min(12, w * .06), max = h * .62; let sizes = items.map(t => fit(t, w - 2 * pad, max));
    if (S.same && sizes.length) sizes = sizes.fill(Math.min(...sizes));
    const small = Math.min(...sizes) * .72;            // hundredths of an inch to points
    let i = 0; const q = items.map(t => [t, sizes[i++]]);
    Object.assign(r, sheets(q, w, h, ([t, s]) => (S.invert ? `<rect width="${w}" height="${h}"/>` : '') + text(t, w / 2, h / 2 + s * .35, s, { fill: fg }) + cut(w, h)));
    if (small < 6 && items.length) r.warn = 'The longest name makes the lettering very small. Shorten it, or turn off “Same letter size on every strip”.';
    r.count = items.length + ' strips'; return r; } },
  permits: { name: 'Parking permits', nums: () => numbers(S.prefix, S.start, S.count, S.digits), make() {
    const r = {}, w = inches(S.pw), h = inches(S.ph), items = cap(this.nums(), r);
    const [c, on] = paint(S.color);
    const hr = S.hole ? Math.min(62, w * .24) : 0, top = S.hole ? hr * 2 + 34 : h * .06, iw = w * .86, rest = h - top;
    if (rest < h * .35) { r.error = 'This permit is too short for a mirror hole. Make it taller, or turn the hole off.'; return r; }
    const face = n => { let b = `<rect width="${w}" height="${h}" fill="${c}"/>`;
      if (S.hole) b += `<circle cx="${w / 2}" cy="${hr + 18}" r="${hr}" fill="#fff" stroke="#999" stroke-width=".6"/><path d="M${w / 2 - hr * .97} ${hr + 18 + hr * .24}L0 ${hr + 40 + hr * .24}" stroke="${on}" stroke-width=".8" stroke-dasharray="4 3"/>`;

      const o = S.logo ? rest * .15 : 0, g = rest - o, y = f => top + o + g * f;
      b += text(S.building, w / 2, y(.1), fit(S.building, iw, g * .085), { fill: on, wt: 500 }) + text(S.title, w / 2, y(.23), fit(S.title, iw, g * .12), { fill: on, wt: 700 });
      b += `<rect x="${w * .07}" y="${y(.3)}" width="${iw}" height="${g * .38}" fill="#fff"/>` + text(n, w / 2, y(.49) + fit(n, iw * .9, g * .32, 800) * .36, fit(n, iw * .9, g * .32, 800), { wt: 800 });
      return b + text(S.valid, w / 2, y(.79), fit(S.valid, iw, g * .07), { fill: on, wt: 600 }) + text(S.note, w / 2, y(.9), fit(S.note, iw, g * .05), { fill: on, wt: 400 }) + cut(w, h); };
    Object.assign(r, sheets(items, w, h, face, 12, S.back ? face : null)); r.count = items.length + ' permits'; return r; },
    reg() { const r = {}, ns = cap(this.nums(), r); return { file: 'parking-permit-register.csv', title: `${S.building}: parking permits`, heads: ['Permit', 'Unit', 'Resident', 'Vehicle', 'Plate', 'Issued', 'Returned'], widths: [2, 1.4, 3, 3, 2, 2, 2], rows: ns.map(n => [n, '', '', '', '', '', '']) }; } },
  visitors: { name: 'Visitor passes', nums: () => numbers(S.vprefix, S.vstart, S.vcount, S.vdigits), make() {
    const r = {}, w = inches(S.vw), h = inches(S.vh), [c, on] = paint(S.vcolor), items = cap(this.nums(), r), iw = w * .88, lines = S.vlines.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 6);
    const face = n => { let b = `<rect width="${w}" height="${h}" fill="#fff"/><rect width="${w}" height="${h * .22}" fill="${c}"/>` + text(S.vtitle, w / 2, h * .115, fit(S.vtitle, iw, h * .075, 700), { fill: on, wt: 700 }) + text(S.building, w / 2, h * .185, fit(S.building, iw, h * .042, 500), { fill: on, wt: 500 });
      const s = fit(n, iw, h * .17, 800); b += text(n, w / 2, h * .33 + s * .36, s, { wt: 800 });
      const top = h * .46, step = h * .44 / Math.max(1, lines.length), sz = Math.min(step * .4, h * .036);
      lines.forEach((l, i) => { const y = top + step * (i + .8), z = fit(l, w * .4, sz, 500); b += text(l, w * .06, y, z, { at: 'start', wt: 500 }) + `<path d="M${w * .08 + width(l, 500) * z} ${y + 2}H${w * .94}" stroke="#444" stroke-width=".8"/>`; });
      return b + text(S.vnote, w / 2, h * .965, fit(S.vnote, iw, h * .03, 400), { wt: 400 }) + cut(w, h); };
    Object.assign(r, sheets(items, w, h, face, 12)); r.count = items.length + ' passes'; return r; },
    reg() { const ns = cap(this.nums(), {}); return { file: 'visitor-pass-register.csv', title: `${S.building}: visitor passes`, heads: ['Pass', 'Unit visited', 'Plate', 'From', 'Until', 'Approved by'], widths: [1.4, 2, 2, 2, 2, 2.4], rows: ns.map(n => [n, '', '', '', '', '']) }; } },
  keys: { name: 'Key tags', rows(r = {}) { const n = Math.round(num(S.per, 1, 1, 10)), A = 'ACDEFHJKMNPRTUVWXY34679', used = new Set(Object.values(S.codes)); let fresh = false;
      const out = cap(people(), r).flatMap(p => Array.from({ length: n }, (_, i) => { const id = p.unit + '#' + (i + 1);
        if (!Object.hasOwn(S.codes, id)) { let c; do { c = [...crypto.getRandomValues(new Uint32Array(4))].map(v => A[v % A.length]).join(''); } while (used.has(c)); used.add(c); S.codes[id] = c; fresh = true; }
        return { code: S.codes[id], unit: p.unit, copy: i + 1 }; })); if (fresh) save(); return out; }, make() {
    const r = {}, w = inches(S.kw), h = inches(S.kh), items = this.rows(r), hr = S.khole ? Math.min(12, h * .16) : 0, l = S.khole ? hr * 2 + 14 : 6, iw = w - l - 6;
    if (iw < 15) { r.error = 'This tag is too narrow. Make it wider, or turn the hole mark off.'; return r; }
    const s = Math.min(h * .55, ...items.map(t => fit(t.code, iw, h * .55, 700)));
    Object.assign(r, sheets(items, w, h, t => { return (S.khole ? `<circle cx="${hr + 8}" cy="${h / 2}" r="${hr}" fill="none" stroke="#999" stroke-width=".6"/>` : '') + text(t.code, l + iw / 2, h / 2 + s * .35, s, { wt: 700 }) + cut(w, h); }));
    r.count = items.length + ' tags'; return r; },
    reg() { return { file: 'key-register.csv', title: `${S.building}: key register`, heads: ['Code', 'Unit', 'Copy', 'Given to', 'Date out', 'Date back'], widths: [1.4, 1.4, 1, 4, 2, 2], rows: this.rows().map(t => [t.code, t.unit, String(t.copy), '', '', '']) }; } },
  directory: { name: 'Lobby directory', make() {
    const r = {}, [W, H] = PAGE[S.paper], fg = S.dark ? '#fff' : '#000', co = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const ps = cap(people(), r).sort((a, b) => S.sort === 'unit' ? co.compare(a.unit, b.unit) : co.compare(a.name || a.unit, b.name || b.unit));
    const m = 80, n = +S.cols, per = Math.max(1, Math.ceil(ps.length / n)), g = 50, cw = (W - 2 * m - g * (n - 1)) / n, top = 250, rh = Math.min(58, (H - top - m) / per), sz = rh * .56, k = scale();
    const head = S.dtitle || S.building; let b = text(head, m, 165, fit(head, W - 2 * m, 70, 600), { at: 'start', fill: fg }) + `<path d="M${m} 200H${W - m}" stroke="${fg}" stroke-width="2"/>`;
    ps.forEach((p, i) => { const x = m + Math.floor(i / per) * (cw + g), y = top + (i % per) * rh + sz, names = S.dshow === 'both', left = names ? p.name || p.unit : p.unit, u = names && p.name ? p.unit : '', us = u ? fit(u, cw * .35, sz) : 0, uw = u ? width(u) * us + 12 : 0;
      b += text(left, x, y, fit(left, cw - uw, sz, 500), { at: 'start', fill: fg, wt: 500 }) + (u ? text(u, x + cw, y, us, { at: 'end', fill: fg }) : ''); });
    r.pages = [svg(k === 1 ? b : `<g transform="translate(${W / 2 * (1 - k)} ${H / 2 * (1 - k)}) scale(${k})">${b}</g>`, S.dark ? `<rect width="${W}" height="${H}" fill="#17191b"/>` : '')];
    r.count = ps.length + ' lines'; if (sz * .72 < 9) r.warn = 'This many lines makes small print. Add a column, or split the list in two.'; return r; } } };

const F = {                                             // id, label, hint, type or options, full width
  building: ['Building name', '', 'text', 1], list: ['Units and residents', 'One per line: unit, name. You can paste two columns from a spreadsheet.', 'area', 1],
  paper: ['Paper', '', { letter: 'US Letter', a4: 'A4' }], unit: ['Measure in', '', { in: 'Inches', mm: 'Millimeters' }],
  sw: ['Strip width', ''], sh: ['Strip height', ''], show: ['Print', '', { both: 'Unit and name', name: 'Name only', unit: 'Unit only' }], copies: ['Copies of each', '', 'number'],
  same: ['Same letter size on every strip', '', 'chk', 1], invert: ['White letters on black', '', 'chk', 1],
  title: ['Heading', '', 'text', 1], pw: ['Permit width', ''], ph: ['Permit height', ''], prefix: ['Letters before number', '', 'text'], digits: ['Digits', '', 'number'], start: ['First number', '', 'number'], count: ['How many', '', 'number'],
  valid: ['Validity line', '', 'text', 1], note: ['Small print', '', 'text', 1], color: ['Color', 'Change it each year so old permits stand out.', 'color', 1], hole: ['Cut-out for the mirror', '', 'chk', 1], back: ['Print the same number on the back', 'Print two-sided, flip on long edge.', 'chk', 1],
  vtitle: ['Heading', '', 'text', 1], vw: ['Pass width', ''], vh: ['Pass height', ''], vprefix: ['Letters before number', '', 'text'], vdigits: ['Digits', '', 'number'], vstart: ['First number', '', 'number'], vcount: ['How many', '', 'number'], vlines: ['Lines to fill in by hand', 'One per line, up to six.', 'area', 1], vnote: ['Small print', '', 'text', 1], vcolor: ['Color', 'Use a different color from resident permits.', 'color', 1],
  kw: ['Tag width', ''], kh: ['Tag height', ''], per: ['Keys per unit', '', 'number'], khole: ['Mark a hole for the ring', '', 'chk', 1],
  dtitle: ['Heading', 'Leave empty to use the building name.', 'text', 1], sort: ['Order by', '', { name: 'Name', unit: 'Unit' }], cols: ['Columns', '', { 1: 'One', 2: 'Two', 3: 'Three' }], dshow: ['Show', '', { both: 'Names and units', unit: 'Units only' }], dark: ['White letters on black', '', 'chk', 1] };
const FIELDS = { strips: 'list unit paper sw sh show copies same invert', permits: 'building title unit paper pw ph prefix digits start count valid note color hole back', visitors: 'building vtitle unit paper vw vh vprefix vdigits vstart vcount vlines vnote vcolor', keys: 'building list unit paper kw kh per khole', directory: 'building list dtitle sort cols dshow paper dark' };
const SIZES = { sw: 1, sh: 1, pw: 1, ph: 1, vw: 1, vh: 1, kw: 1, kh: 1 };

const app = document.getElementById('app'), printBox = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'print' })), pageCss = document.head.appendChild(document.createElement('style'));
let cur = app?.dataset.tool || 'strips', at = 0, res;
const $ = id => document.getElementById(id);
const field = id => { const [l, hint, t = 'size', full] = F[id], v = S[id], h = hint ? `<em>${hint}</em>` : '', c = full ? ' class="full"' : '';
  if (t === 'chk') return `<label class="chk full"><input type="checkbox" id="${id}"${v ? ' checked' : ''}><span>${l}${h}</span></label>`;
  if (t === 'area') return `<label${c}>${l}${h}<textarea id="${id}" spellcheck="false">${esc(v)}</textarea></label>`;
  if (typeof t === 'object') return `<label${c}>${l}<select id="${id}">${Object.entries(t).map(([k, n]) => `<option value="${k}"${k == v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  return `<label${c}>${l}${h}<input id="${id}" value="${esc(v)}"${t === 'number' || t === 'size' ? ' inputmode="decimal"' : ` type="${t}"`}></label>`; };
function ui() {
  const t = T[cur], reg = !!t.reg;
  app.innerHTML = `
  <div class="tool"><div><div class="panel">${FIELDS[cur].split(' ').map(field).join('')}</div>
  <details style="margin-top:18px"${S.measured ? ' open' : ''}><summary>Prints the wrong size? Fix your printer’s scale</summary><p>Choose “Actual size” or 100% when you print. If it is still off, print the test line and measure it.</p><div class="acts"><button class="btn alt" id="ruler">Print test line</button></div><label>Measured length (should be <span id="want"></span>)<input id="measured" inputmode="decimal" value="${esc(S.measured)}"></label></details>
  <details><summary>Clear what I typed</summary><p>Your entries are kept in this browser only, so they are here next time. On a shared computer, clear them when you finish.${cur === 'keys' ? ' This also erases the key codes, so save the register first.' : ''}</p><button class="btn alt" id="clear">Clear everything</button></details></div>
  <div class="view"><div class="acts"><button class="btn" id="go">Print or save as PDF</button>${reg ? '<button class="btn alt" id="regp">Print register</button><button class="btn alt" id="csv">Save register as CSV</button>' : ''}</div><p class="status" id="status" role="status"></p><div class="paper" id="sheet"></div><div class="pager" id="pager"><button class="btn alt" id="prev">Previous</button><span id="pg"></span><button class="btn alt" id="next">Next</button></div></div></div>`;
  draw();
}
function draw() {
  $('want').textContent = S.unit === 'mm' ? '150 mm' : '6 in';
  res = T[cur].make(); const n = res.pages?.length || 0; at = Math.min(at, Math.max(0, n - 1));
  const st = $('status'); st.className = 'status' + (res.error || res.warn ? ' warn' : '');
  st.textContent = res.error || res.warn || (n ? `${res.count} on ${n} ${n === 1 ? 'page' : 'pages'}, true size` : 'Add at least one unit to see your sheet.');
  if (res.capped) st.innerHTML = `${esc(st.textContent)}. Free sheets cover ${FREE} at a time; you have ${res.capped}. <a href="${esc(CFG.buy)}">Get the kit for bigger buildings</a>`;
  $('sheet').innerHTML = n ? res.pages[at] : ''; $('go').disabled = !n; $('pager').hidden = n < 2; $('pg').textContent = `Page ${at + 1} of ${n}`;
}
const file = async (name, data, type) => { if (window.claude?.use) { const d = await claude.use('downloads'); if (d) { try { await d.save({ filename: name, data }); } catch {} } else $('status').textContent = 'Saving files is not available in this preview.'; return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
function print(pages) {
  if (!pages?.length) return; const [, , w, h] = PAGE[S.paper], css = `@page{size:${w} ${h};margin:0}`;
  if (window.claude?.use) return file('print-me.html', `<!DOCTYPE html><meta charset="utf-8"><title>Print at actual size</title><style>${css}body{margin:0}svg{display:block;break-after:page}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}</style>${pages.join('')}<script>print()<\/script>`, 'text/html');
  pageCss.textContent = css; printBox.innerHTML = pages.join(''); window.print();
}
const csv = r => '\ufeff' + [r.heads, ...r.rows].map(a => a.map(c => { c = String(c); if (/^[=+\-@\t]/.test(c)) c = "'" + c; return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(',')).join('\r\n');
if (app) {
  app.addEventListener('input', e => { const id = e.target.id; if (!(id in DEF) || id === 'logo') return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (id === 'unit' && v !== S.unit) { for (const k in SIZES) { const x = parseFloat(S[k]); if (x) S[k] = String(v === 'mm' ? Math.round(x * 254) / 10 : Math.round(x / 25.4 * 1000) / 1000); if ($(k)) $(k).value = S[k]; } S.measured = ''; $('measured').value = ''; }
    S[id] = v; at = 0; save(); draw(); });
  app.addEventListener('change', e => { const f = e.target.files?.[0], id = e.target.id;


 });
  app.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = T[cur];
    if (b.dataset.tab) { cur = b.dataset.tab; at = 0; ui(); }
    if (b.id === 'go') print(res.pages);
    if (b.id === 'prev' || b.id === 'next') { at = Math.max(0, Math.min(res.pages.length - 1, at + (b.id === 'next' ? 1 : -1))); draw(); }
    if (b.id === 'regp') { const r = t.reg(); print(table(r.title, r.heads, r.widths, r.rows)); }
    if (b.id === 'csv') { const r = t.reg(); file(r.file, csv(r), 'text/csv'); }
    if (b.id === 'ruler') { const mm = S.unit === 'mm', L = mm ? 150 / .254 : 600; print([svg(`<path d="M100 200H${100 + L}M100 170V230M${100 + L} 170V230" stroke="#000" stroke-width="1.5"/>` + text(`Measure between the end marks. It should be ${mm ? '150 mm' : '6 inches'}.`, 100, 270, 18, { at: 'start', wt: 500 }))]); }
    if (b.id === 'clear') { S = { ...DEF, list: '', building: '', codes: {} }; save(); at = 0; ui(); }

 });
  const go = () => ui(); go(); document.fonts?.load(`600 20px Franklin`).then(() => document.fonts.ready).then(draw);
}
}
