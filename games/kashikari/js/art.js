// Everything you see, as SVG text made from the shapes in shapes.js. No document here: screens put the text in place.
import { polygons, outline, SQUARE, STAR_CORE, STAR_R, RINGS, BAR, WHOLE, slice, petals, edgePoint, khatam, starPoly } from './shapes.js';
import { mirror, PARTS } from './rules.js';

export const GLAZE = {
  t: { base: '#17A59F', light: '#54D3C7', edge: '#0C7274' },
  c: { base: '#2147B4', light: '#4F7BE4', edge: '#122C78' },
  s: { base: '#F3A61C', light: '#FFD06A', edge: '#BD7306' },
  w: { base: '#FCF6E8', light: '#E3D5B2', edge: '#C2B08A' },
  k: { base: '#8FCBEE', light: '#C3E6F8', edge: '#5897C2' },
};
const NIGHT = '#152357';
const MORTAR = '#EBDDBB';
const CLAY = '#CFAF7B';
const n2 = (v) => Math.round(v * 100) / 100;
const pts = (p) => p.map(([x, y]) => n2(x) + ' ' + n2(y)).join(' ');
const poly = (p, fill, more = '') => `<polygon points="${pts(p)}" fill="${fill}" ${more}/>`;
const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
export { fa };

/** Shared gradients: put once in the page. */
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="kk-shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".38" stop-color="#fff" stop-opacity=".06"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0A1638" stop-opacity=".22"/></linearGradient>
  <radialGradient id="kk-dome" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#7BE3D8"/><stop offset=".45" stop-color="#1FAFA8"/><stop offset="1" stop-color="#0B6A70"/></radialGradient>
  <radialGradient id="kk-plate" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#243A86"/><stop offset="1" stop-color="#101B47"/></radialGradient>
  <linearGradient id="kk-pit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A98450"/><stop offset=".16" stop-color="${CLAY}"/><stop offset="1" stop-color="#DDC294"/></linearGradient>
  <linearGradient id="kk-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B1C4A"/><stop offset="1" stop-color="#15224F"/></linearGradient>
</defs></svg>`;

export const svg = (box, inner, cls = '') => `<svg class="${cls}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

// ---------- one tile ----------
export function tileArt(tile) {
  const body = polygons(tile).map(({ c, l, p }) => {
    const g = GLAZE[c]; const col = l ? g.light : g.base;
    return poly(p, col, l ? 'opacity=".75"' : `stroke="${col}" stroke-width=".8"`);
  }).join('');
  const edge = outline(tile);
  return `${body}${poly(edge, 'url(#kk-shine)', `stroke="${MORTAR}" stroke-width="3" stroke-linejoin="round"`)}`;
}
/** A tile on its own, for a tray or for flying: { size of its box, html }. */
export function loneTile(tile) {
  const ys = outline(tile).map((p) => p[1]); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  const w = Math.max(...outline(tile).map((p) => Math.abs(p[0]))); const s = Math.max(w, (y1 - y0) / 2) + 3;
  return { size: s * 2, html: svg(`${n2(-s)} ${n2((y0 + y1) / 2 - s)} ${n2(s * 2)} ${n2(s * 2)}`, tileArt(tile)) };
}
const pitArt = (shape) => {
  const mx = shape.reduce((t, p) => t + p[0], 0) / shape.length; const my = shape.reduce((t, p) => t + p[1], 0) / shape.length;
  const inner = shape.map(([x, y]) => [mx + (x - mx) * 0.86, my + (y - my) * 0.86]);
  return `${poly(shape, '#BE9A62')}${poly(inner, 'url(#kk-pit)', 'stroke="#A07C48" stroke-width="2.5" stroke-linejoin="round"')}`;
};

// ---------- frames ----------
/** A frame of little triangles round a w × h field that starts at 0,0. */
function frame(w, h, t = 30) {
  const R = 12; let teeth = '';
  const run = (len, put) => { const n = Math.max(2, Math.round(len / 25)); const d = len / n; for (let i = 0; i < n; i++) put(i * d, d, i); };
  const a = t * 0.36; const b = t * 0.78;
  run(w, (x, d, i) => {
    const c = i % 2 ? GLAZE.t.base : GLAZE.w.base;
    teeth += poly([[x + 1, -a], [x + d - 1, -a], [x + d / 2, -b]], c) + poly([[x + 1, h + a], [x + d - 1, h + a], [x + d / 2, h + b]], c);
  });
  run(h, (y, d, i) => {
    const c = i % 2 ? GLAZE.t.base : GLAZE.w.base;
    teeth += poly([[-a, y + 1], [-a, y + d - 1], [-b, y + d / 2]], c) + poly([[w + a, y + 1], [w + a, y + d - 1], [w + b, y + d / 2]], c);
  });
  const corner = [[-t / 2, -t / 2], [w + t / 2, -t / 2], [w + t / 2, h + t / 2], [-t / 2, h + t / 2]]
    .map(([x, y]) => `<g transform="translate(${x} ${y})">${poly(khatam(t * 0.36), GLAZE.s.base)}${poly(khatam(t * 0.14), NIGHT)}</g>`).join('');
  return `<rect x="${-t}" y="${-t + 5}" width="${w + t * 2}" height="${h + t * 2}" rx="${R}" fill="#5B3B1A" opacity=".28"/>
    <rect x="${-t}" y="${-t}" width="${w + t * 2}" height="${h + t * 2}" rx="${R}" fill="${NIGHT}"/>
    <rect x="${-t + 3}" y="${-t + 3}" width="${w + t * 2 - 6}" height="${h + t * 2 - 6}" rx="${R - 3}" fill="none" stroke="${GLAZE.s.base}" stroke-width="2"/>
    ${teeth}${corner}
    <rect x="-5" y="-5" width="${w + 10}" height="${h + 10}" rx="3" fill="${GLAZE.s.base}"/><rect x="-2" y="-2" width="${w + 4}" height="${h + 4}" fill="${MORTAR}"/>`;
}
/** A round frame with beads. */
function ring(r0, r1, beads, bead) {
  let dots = ''; const mid = (r0 + r1) / 2;
  for (let i = 0; i < beads; i++) { const a = (i / beads) * Math.PI * 2; dots += bead(mid * Math.sin(a), -mid * Math.cos(a), i, (i / beads) * 360); }
  return `<circle cy="5" r="${r1}" fill="#5B3B1A" opacity=".28"/><circle r="${r1}" fill="${NIGHT}"/><circle r="${r1 - 2.5}" fill="none" stroke="${GLAZE.s.base}" stroke-width="2"/>${dots}
    <circle r="${r0 + 2}" fill="${GLAZE.s.base}"/><circle r="${r0}" fill="url(#kk-plate)"/>`;
}

// ---------- a panel made of places ----------
const FRAME = 30;
/** Where everything goes: { box: [x, y, w, h], cells: [{ x, y, turn, hit: [x, y], size }] }. `tall` stands a border upright. */
export function panelPlan(level, tall = false) {
  if (level.star) {
    const cells = level.places.map(({ ring: k, j }) => {
      const R = RINGS[k]; const turn = j * 45 + R.shift * 22.5; const a = (turn * Math.PI) / 180; const m = (R.from + R.to) / 2;
      return { x: 0, y: 0, turn, hit: [m * Math.sin(a), -m * Math.cos(a)], size: (R.to - R.from) * 0.95 };
    });
    const r = STAR_R + 24;
    return { box: [-r, -r, r * 2, r * 2], cells };
  }
  const { rows } = level; const cols = level.cols; const upright = level.kind === 'border' && tall;
  const w = (upright ? 1 : cols) * 100; const h = (upright ? cols : rows) * 100;
  const n = level.duo ? cols * rows : level.places.length; const cells = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols; const r = Math.floor(i / cols);
    // Borders are read from the right, like Farsi.
    const x = level.kind === 'border' ? (upright ? 50 : (cols - 1 - i) * 100 + 50) : c * 100 + 50;
    const y = level.kind === 'border' ? (upright ? i * 100 + 50 : 50) : r * 100 + 50;
    cells.push({ x, y, turn: 0, hit: [x, y], size: 100 });
  }
  const f = FRAME; return { box: [-f, -f, w + f * 2, h + f * 2], cells, w, h };
}
/** The square a pair of facing places have: place i of a half, on side 0 (left) or 1 (right). */
export const pairCell = (level, side, i) => { const H = level.cols / 2; const out = i % H; const r = Math.floor(i / H); return r * level.cols + (side === 0 ? H - 1 - out : H + out); };

// The pale sheet on top (class lit) is what glows: Safari cannot brighten a part of a drawing.
const cellMark = (cell, i, inner, cls, edge) => `<g class="cell ${cls}" data-i="${i}" transform="translate(${n2(cell.x)} ${n2(cell.y)}) rotate(${cell.turn})"><g class="in">${inner}</g>${poly(edge, '#FFF3B8', 'class="lit"')}</g>`;
export const pitInCell = (tile) => pitArt(tile ? outline(tile) : SQUARE);

/** The gold lines that say where the mirror is; for a turning panel, arrows round the middle. */
function mirrorMarks(level) {
  const gold = 'stroke="#FFD25E" stroke-width="7" stroke-linecap="round"'; const under = 'stroke="#7A4B05" stroke-width="12" stroke-linecap="round" opacity=".45"';
  const line = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" ${under}/><path d="M${x1} ${y1}L${x2} ${y2}" ${gold}/>`;
  const gem = (x, y) => `<g transform="translate(${x} ${y})">${poly(khatam(13), '#FFD25E', 'stroke="#7A4B05" stroke-width="3" stroke-linejoin="round"')}</g>`;
  if (level.star) {
    let out = '';
    const n = level.sym === 'd4' ? 4 : 0;
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; out += gem(n2((STAR_R + 12) * Math.sin(a)), n2(-(STAR_R + 12) * Math.cos(a))); }
    return out;
  }
  const w = level.cols * 100; const h = level.rows * 100; let out = '';
  if (level.kind === 'pair' || level.sym === 'v' || level.sym === 'vh') out += line(w / 2, -14, w / 2, h + 14) + gem(w / 2, -15) + gem(w / 2, h + 15);
  if (level.sym === 'h' || level.sym === 'vh') out += line(-14, h / 2, w + 14, h / 2) + gem(-15, h / 2) + gem(w + 15, h / 2);
  if (level.sym === 'r4') {
    for (let k = 0; k < 4; k++) out += `<g transform="translate(${w / 2} ${h / 2}) rotate(${k * 90})"><path d="M5 -29A30 30 0 0 1 25 -15" fill="none" ${under}/><path d="M5 -29A30 30 0 0 1 25 -15" fill="none" ${gold}/>${poly([[33, -22], [31, -3], [16, -13]], '#FFD25E', 'stroke="#7A4B05" stroke-width="2" stroke-linejoin="round"')}</g>`;
  }
  return out;
}

/** A whole panel. `have` holds the tile in each place, or null. */
export function panelArt(level, have, { tall = false, marks = true } = {}) {
  const plan = panelPlan(level, tall);
  const cells = plan.cells.map((c, i) => {
    const want = level.duo ? null : level.places[i].want;
    return cellMark(c, i, have[i] ? tileArt(have[i]) : pitArt(want ? outline(want) : SQUARE), have[i] ? 'laid' : 'pit', want ? outline(want) : SQUARE);
  }).join('');
  if (level.star) {
    const r = STAR_R + 24; const tone = GLAZE.t.base;
    const back = ring(STAR_R + 2, r, 32, (x, y, i) => (i % 2 ? `<circle cx="${n2(x)}" cy="${n2(y)}" r="3" fill="${GLAZE.w.base}"/>` : `<g transform="translate(${n2(x)} ${n2(y)})">${poly(khatam(6), tone)}</g>`));
    let gaps = ''; for (let j = 0; j < 8; j++) gaps += `<g transform="rotate(${j * 45})">${poly([[0, -126], [9, -138], [0, -151], [-9, -138]], GLAZE.t.base)}</g>`;
    const core = poly(STAR_CORE, GLAZE.s.base, `stroke="${MORTAR}" stroke-width="3" stroke-linejoin="round"`) + poly(khatam(20), GLAZE.w.base) + poly(khatam(10), GLAZE.c.base) + poly(STAR_CORE, 'url(#kk-shine)');
    return back + gaps + core + cells + (marks ? mirrorMarks(level) : '');
  }
  return frame(plan.w, plan.h) + cells + (marks ? `<g class="marks">${mirrorMarks(level)}</g>` : '');
}

// ---------- fractions ----------
const PART_COLOUR = { 12: 'c', 8: 'w', 6: 't', 4: 'k', 3: 's' };
const PETAL_COLOUR = { 12: 's', 8: 'c', 6: 'w', 4: 'c', 3: 'w' };
/** A written fraction as SVG, middle at 0,0. */
const written = (top, bottom, s = 1) => `<g transform="scale(${s})" font-family="Vazirmatn, sans-serif" font-weight="900" font-size="17" text-anchor="middle" fill="${NIGHT}"><text y="-3.5">${fa(top)}</text><path d="M-8 0H8" stroke="${NIGHT}" stroke-width="2.4" stroke-linecap="round"/><text y="16">${fa(bottom)}</text></g>`;

/** Where the number of a part sits. */
function middle(shape, u0, u1, side) {
  const m = (u0 + u1) / 2;
  if (shape === 'bar') return [(side === 0 ? -1 : 1) * (BAR.w / 2 - (m * BAR.w) / WHOLE), 0];
  const p = edgePoint(shape, ((side === 0 ? -1 : 1) * m) / WHOLE); const k = u1 - u0 >= 12 ? 0.5 : 0.62;
  return [p[0] * k, p[1] * k];
}
export function partArt(shape, u0, u, side, show) {
  const u1 = u0 + u; const body = slice(shape, u0, u1, side); const g = GLAZE[PART_COLOUR[u]]; const g2 = GLAZE[PETAL_COLOUR[u]];
  const flowers = petals(shape, u0, u1, side).map((p) => poly(p, g2.base, 'opacity=".9"')).join('');
  let badge = '';
  if (show) { const [x, y] = middle(shape, u0, u1, side); const [a, b] = PARTS[u]; badge = `<g transform="translate(${n2(x)} ${n2(y)})"><g class="num"><circle r="${shape === 'bar' ? 26 : 20}" fill="#FFFDF4" stroke="${NIGHT}" stroke-width="2"/>${written(a, b, shape === 'bar' ? 1.2 : 0.88)}</g></g>`; }
  return `${poly(body, g.base)}${flowers}${poly(body, 'url(#kk-shine)', `stroke="${MORTAR}" stroke-width="3" stroke-linejoin="round"`)}${badge}`;
}
/** A part on its own, pointing up. The box is centred on the part, `scale` keeps all parts of a tray in proportion. */
export function partSvg(shape, u, show) {
  if (shape === 'bar') { const w = (BAR.w * u) / WHOLE; return { w: w + 6, h: BAR.h + 6, html: svg(`${-w / 2 - 3} ${-BAR.h / 2 - 3} ${w + 6} ${BAR.h + 6}`, `<g transform="translate(${n2(-BAR.w / 2 + w / 2)} 0)">${partArt('bar', 0, u, 1, show)}</g>`) }; }
  const p = slice(shape, 0, u); const a = -(u / WHOLE) * 180; const c = Math.cos((a * Math.PI) / 180); const s = Math.sin((a * Math.PI) / 180);
  const q = p.map(([x, y]) => [x * c - y * s, x * s + y * c]); const xs = q.map((v) => v[0]); const ys = q.map((v) => v[1]);
  const x0 = Math.min(...xs) - 3; const y0 = Math.min(...ys) - 3; const w = Math.max(...xs) + 3 - x0; const h = Math.max(...ys) + 3 - y0;
  const art = partArt(shape, 0, u, 1, show).replace('<g class="num">', `<g class="num" transform="rotate(${n2(-a)})">`);
  return { w, h, up: y0 + h / 2, html: svg(`${n2(x0)} ${n2(y0)} ${n2(w)} ${n2(h)}`, `<g transform="rotate(${n2(a)})">${art}</g>`) };
}
export function wholePlan(shape) {
  if (shape === 'bar') { const w = BAR.w; const h = BAR.h; return { box: [-w / 2 - 34, -h / 2 - 34, w + 68, h + 68], bar: true }; }
  return { box: [-138, -138, 276, 276], bar: false };
}
const bed = (p) => poly(p, 'url(#kk-pit)', 'stroke="#8A6A38" stroke-width="2.5" stroke-linejoin="round"');
export function wholeBack(shape) {
  if (shape === 'bar') {
    const w = BAR.w; const h = BAR.h; let ticks = '';
    for (let i = 0; i <= WHOLE; i++) { const x = -w / 2 + (i * w) / WHOLE; const big = i % 6 === 0; ticks += `<circle cx="${x}" cy="${h / 2 + 17}" r="${big ? 4.5 : 2}" fill="${big ? GLAZE.s.base : GLAZE.w.base}"/><circle cx="${x}" cy="${-h / 2 - 17}" r="${big ? 4.5 : 2}" fill="${big ? GLAZE.s.base : GLAZE.w.base}"/>`; }
    return `<rect x="${-w / 2 - 34}" y="${-h / 2 - 29}" width="${w + 68}" height="${h + 68}" rx="16" fill="#5B3B1A" opacity=".28"/><rect x="${-w / 2 - 34}" y="${-h / 2 - 34}" width="${w + 68}" height="${h + 68}" rx="16" fill="url(#kk-plate)"/><rect x="${-w / 2 - 30}" y="${-h / 2 - 30}" width="${w + 60}" height="${h + 60}" rx="13" fill="none" stroke="${GLAZE.s.base}" stroke-width="2"/>${ticks}${bed(slice('bar', 0, WHOLE))}`;
  }
  const back = ring(117, 137, 24, (x, y, i) => (i % 3 === 0 ? `<g transform="translate(${n2(x)} ${n2(y)})">${poly(khatam(i % 6 ? 5 : 7.5), i % 6 ? GLAZE.t.light : GLAZE.s.base)}</g>` : `<circle cx="${n2(x)}" cy="${n2(y)}" r="2.2" fill="${GLAZE.w.base}"/>`));
  return back + bed(slice(shape, 0, WHOLE));
}
export function wholeArt(shape, laid, show) {
  return wholeBack(shape) + [0, 1].map((side) => { let at = 0; return laid[side].map((u) => { const s = partArt(shape, at, u, side, show); at += u; return s; }).join(''); }).join('');
}

// ---------- small pictures of panels, in a box of 100 × 100 ----------
export function thumb(level, wall, done) {
  if (level.kind === 'whole') {
    const p = wholePlan(level.shape); const laid = done && wall ? wall : hintParts(level);
    if (p.bar) {
      const one = `<g transform="scale(.166)">${wholeArt('bar', laid, false)}</g>`;
      return `<rect width="100" height="100" rx="4" fill="${NIGHT}"/><g transform="translate(50 26)">${one}</g><g transform="translate(50 74) scale(-1 1)">${one}</g>`;
    }
    return `<rect width="100" height="100" rx="4" fill="${done ? GLAZE.c.base : NIGHT}"/>${cornersArt()}<g transform="translate(50 50) scale(.34)">${wholeArt(level.shape, laid, false)}</g>`;
  }
  if (level.star) {
    const have = level.places.map((p) => (done || p.fixed ? p.want : null));
    return `<rect width="100" height="100" rx="4" fill="${GLAZE.c.base}"/>${cornersArt()}<g transform="translate(50 50) scale(.265)">${panelArt(level, have, { marks: false })}</g>`;
  }
  if (level.kind === 'border') {
    // Three bands of four, so the rhythm still shows in a small square.
    let out = `<rect width="100" height="100" rx="4" fill="${NIGHT}"/>`;
    [0, 1, 2].forEach((row) => {
      for (let i = 0; i < 4; i++) { const p = level.places[(i + row * 4) % level.places.length]; out += `<g transform="translate(${82.5 - i * 21.7} ${19 + row * 31}) scale(.205)">${done || p.fixed ? tileArt(p.want) : pitArt(SQUARE)}</g>`; }
    });
    return out;
  }
  const { cols, rows } = level; const have = level.duo ? pairTiles(level, done ? wall : [0]) : level.places.map((p) => (done || p.fixed ? p.want : null));
  const k = 88 / Math.max(cols, rows) / 100; const up = Math.max(1, Math.round(cols / rows)); let out = `<rect width="100" height="100" rx="4" fill="${NIGHT}"/>`;
  for (let rep = 0; rep < up; rep++) have.forEach((t, i) => { const c = i % cols; const r = Math.floor(i / cols); const y = (r + 0.5 + rep * rows - (rows * up) / 2) * k * 100 + 50; out += `<g transform="translate(${n2((c + 0.5 - cols / 2) * k * 100 + 50)} ${n2(y)}) scale(${k})">${t ? tileArt(t) : pitArt(SQUARE)}</g>`; });
  return out;
}
/** An unfinished whole shows what is laid already, or a first part to give it some colour. */
const hintParts = (level) => (level.duo ? [[level.trays[0].small[1]], [level.trays[1].small[1]]] : [[], level.laid.length ? level.laid.slice() : [level.tray[level.tray.length - 1]]]);
const cornersArt = () => [[10, 10], [90, 10], [10, 90], [90, 90]].map(([x, y]) => `<g transform="translate(${x} ${y})">${poly(khatam(8), GLAZE.t.base)}${poly(khatam(3.4), GLAZE.w.base)}</g>`).join('');
/** The tiles of a finished panel for two, from what was saved: for each pair, which tile the left half has. */
export function pairTiles(level, wall) {
  const have = Array(level.cols * level.rows).fill(null);
  if (wall) wall.forEach((k, i) => { const t = level.palette[k]; if (t) { have[pairCell(level, 0, i)] = t; have[pairCell(level, 1, i)] = mirror(t); } });
  return have;
}

/** A pointed arch that stretches to any size, with a quiet lattice of stars inside. */
export const ARCH = `<svg class="arch-pic" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1.500 101V44Q2 17 50 1.500 98 17 98.500 44V101Z" fill="url(#kk-door)" stroke="${GLAZE.s.base}" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>`;

/** The wall behind a panel: a shallow brick arch, and a band of small tiles along the floor. */
export function backdrop(W, H) {
  const m = W > H ? W * 0.045 : -W * 0.06; const top = Math.max(H * 0.02, 6); const spring = H * 0.46; const band = H < 500 ? 12 : 22; const n = Math.ceil(W / (band * 1.5)); const d = W / n; let teeth = '';
  for (let i = 0; i < n; i++) teeth += poly([[i * d, H], [i * d + d / 2, H - band], [(i + 1) * d, H]], [GLAZE.t.base, GLAZE.w.base, GLAZE.s.base, GLAZE.w.base][i % 4]);
  const arch = (o) => `M${m + o} ${H}V${spring}Q${m + o} ${H * 0.2 + o} ${W / 2} ${top + o}Q${W - m - o} ${H * 0.2 + o} ${W - m - o} ${spring}V${H}`;
  return svg(`0 0 ${W} ${H}`, `<path d="${arch(0)}" fill="#7A4E18" fill-opacity=".09" stroke="#7A4E18" stroke-opacity=".2" stroke-width="5"/><path d="${arch(14)}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3"/><rect y="${H - band - 4}" width="${W}" height="${band + 4}" fill="${GLAZE.c.base}"/><rect y="${H - band - 5}" width="${W}" height="3" fill="${NIGHT}"/>${teeth}`, 'backdrop');
}

// ---------- the bird, the hand, the building ----------
export const BIRD = svg('0 0 100 100', `
  <g class="bird-all">
    <path d="M22 62L2 74l8 4-4 9 22-9z" fill="#0C7274"/>
    <path d="M44 86v10M56 86v10M38 96h12M50 96h12" stroke="#BD7306" stroke-width="4" stroke-linecap="round" fill="none"/>
    <ellipse cx="48" cy="62" rx="30" ry="26" fill="#17A59F"/><ellipse cx="54" cy="70" rx="20" ry="16" fill="#FCF6E8"/>
    <g class="bird-wing"><path d="M22 54q22-8 34 8-8 18-28 14-10-6-6-22z" fill="#2147B4"/><path d="M28 60q12-3 20 5M30 68q9 0 13 4" stroke="#FFD06A" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g class="bird-head">
      <path d="M58 22L44 4l12 4 2-7 8 10 7-8 0 12z" fill="#F3A61C"/><path d="M44 4l6 2M58 1l4 5M73 3l0 5" stroke="#122C78" stroke-width="4" stroke-linecap="round"/>
      <circle cx="66" cy="34" r="20" fill="#17A59F"/><path d="M84 32l15 6-15 6z" fill="#F3A61C"/><circle cx="72" cy="31" r="6.5" fill="#fff"/><circle cx="74" cy="31.5" r="3.6" fill="#152357"/><circle cx="75.4" cy="30" r="1.2" fill="#fff"/><circle cx="66" cy="43" r="4" fill="#FF9F8E" opacity=".7"/>
    </g>
  </g>`, 'bird');

export const HAND = svg('0 0 80 96', `<path d="M27 6c5-3 11 1 11 7v26c3-4 11-4 13 1 4-4 11-2 12 3 5-2 11 1 11 7v16c0 16-9 27-26 27-14 0-20-7-26-18L7 52c-4-7 5-13 11-7l6 7V13c0-3 1-6 3-7z" fill="#fff" stroke="#152357" stroke-width="5" stroke-linejoin="round"/><path d="M38 40v16M51 42v14M63 45v11" stroke="#152357" stroke-width="4" stroke-linecap="round" opacity=".35"/>`, 'handpic');

const ico = (inner) => svg('0 0 64 64', inner, 'ico');
const S = `stroke="${NIGHT}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
export const ICON = {
  wall: ico(`<path d="M10 56V22h44v34z" fill="#E7C48C" ${S}/><path d="M22 56V40q0-9 10-14 10 5 10 14v16z" fill="#17A59F" ${S}/><path d="M6 22h52" ${S}/><path d="M22 21q0-13 10-15 10 2 10 15z" fill="#54D3C7" ${S}/>`),
  hint: ico(`<g transform="translate(13 5) scale(.52)"><path d="M27 6c5-3 11 1 11 7v26c3-4 11-4 13 1 4-4 11-2 12 3 5-2 11 1 11 7v16c0 16-9 27-26 27-14 0-20-7-26-18L7 52c-4-7 5-13 11-7l6 7V13c0-3 1-6 3-7z" fill="#fff" stroke="${NIGHT}" stroke-width="9" stroke-linejoin="round"/></g><path d="M12 14L7 9M24 6V1M37 12l5-5" ${S} fill="none"/>`),
  loud: ico(`<path d="M10 25h10l14-12v38L20 39H10z" fill="#F3A61C" ${S}/><path d="M43 24q6 8 0 16M50 16q13 16 0 32" fill="none" ${S}/>`),
  quiet: ico(`<path d="M10 25h10l14-12v38L20 39H10z" fill="#D9CDB0" ${S}/><path d="M43 25l14 14M57 25L43 39" fill="none" ${S}/>`),
  next: ico(`<path d="M52 24H34V12L10 32l24 20V40h18z" fill="#fff" ${S}/>`),
  again: ico(`<path d="M48 22A20 20 0 1 0 52 36" fill="none" ${S}/><path d="M52 10v14H38z" fill="${NIGHT}" ${S}/>`),
  undo: ico(`<path d="M22 14L8 26l14 12V31h14q10 0 10 9t-10 9H20" fill="none" ${S}/>`),
  clear: ico(`<rect x="12" y="12" width="40" height="40" rx="5" fill="#FCF6E8" ${S}/><path d="M32 23v18M23 32h18" fill="none" ${S}/>`),
  frame: ico(`<rect x="8" y="10" width="48" height="44" rx="5" fill="#F3A61C" ${S}/><rect x="18" y="20" width="28" height="24" fill="#FCF6E8" ${S}/><path d="M32 25l2.6 4.6 5 1-3.4 3.8.6 5.2L32 37.500l-4.800 2.100.6-5.200-3.400-3.800 5-1z" fill="#17A59F"/>`),
  gallery: ico(`<rect x="6" y="8" width="23" height="22" rx="3" fill="#17A59F" ${S}/><rect x="36" y="8" width="22" height="22" rx="3" fill="#F3A61C" ${S}/><rect x="6" y="36" width="23" height="21" rx="3" fill="#2147B4" ${S}/><rect x="36" y="36" width="22" height="21" rx="3" fill="#FCF6E8" ${S}/>`),
  bin: ico(`<path d="M16 22l4 34h24l4-34z" fill="#FCF6E8" ${S}/><path d="M10 20h44M25 18v-8h14v8M27 32l1 14M37 32l-1 14" fill="none" ${S}/>`),
  yes: ico(`<path d="M12 34l14 14 26-32" fill="none" stroke="${NIGHT}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`),
  brush: ico(`<path d="M50 6q8 2 6 10L36 40l-9-8z" fill="#E7C48C" ${S}/><path d="M27 32l9 8q0 14-26 16 7-6 6-12 0-11 11-12z" fill="#17A59F" ${S}/>`),
};

// ---------- the workshop: loose tiles and strokes, mirrored about the middle ----------
const LOOSE = { star: khatam(46), tri: [[0, -44], [40, 28], [-40, 28]], kite: [[0, -48], [24, -8], [0, 44], [-24, -8]], disc: starPoly(16, 42, 42) };
/** A tile without its square, for laying anywhere. */
export function looseArt(m, c) {
  const g = GLAZE[c]; const inner = GLAZE[c === 'w' ? 't' : 'w'].base; const line = `stroke="${c === 'w' ? '#B8A272' : g.edge}" stroke-width="3" stroke-linejoin="round"`;
  if (m === 'cross' || m === 'boteh') {
    const p = polygons({ m, a: c, b: c === 'w' ? 't' : 'w' }).slice(1);
    return p.map((q, i) => poly(q.p, GLAZE[q.c].base, i === 0 ? line : '')).join('');
  }
  const p = LOOSE[m];
  if (m === 'disc') return `<circle r="42" fill="${g.base}" ${line}/><circle r="26" fill="none" stroke="${inner}" stroke-width="7"/><circle r="9" fill="${g.light}"/>`;
  const cy = m === 'tri' ? 5 : 0;
  return poly(p, g.base, line) + poly(p.map(([x, y]) => [x * 0.46, cy + (y - cy) * 0.46]), inner) + (m === 'star' ? poly(khatam(10), g.base) : '');
}
export const LOOSE_SIZE = [0, 0.8, 1.35, 2.1];
export const BRUSH_SIZE = [0, 16, 30, 54];
const n1 = (v) => Math.round(v * 10) / 10;
export function itemArt(it) {
  if (it.k === 't') return `<g transform="translate(${n1(it.x)} ${n1(it.y)}) rotate(${n1(it.r)}) scale(${LOOSE_SIZE[it.s]})">${looseArt(it.m, it.c)}</g>`;
  return `<polyline points="${it.p.map(n1).join(' ')}" fill="none" stroke="${GLAZE[it.c].base}" stroke-width="${BRUSH_SIZE[it.s]}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
/** The transforms of all copies for n mirror lines through the middle, the first line standing upright. */
export function copies(n) { const out = []; for (let i = 0; i < n; i++) { const a = n1((360 / n) * i); out.push(`rotate(${a})`, `rotate(${a}) scale(-1 1)`); } return out; }
export function mirrorLines(n) { let out = ''; for (let i = 0; i < n; i++) out += `<path d="M0 -482V482" transform="rotate(${(180 / n) * i})"/>`; return out; }
/** A workshop piece, in a box from -500 to 500. `id` must be new on the page. */
export function pieceArt(piece, id) {
  return `<defs><clipPath id="${id}-c"><rect x="-480" y="-480" width="960" height="960" rx="30"/></clipPath><g id="${id}">${piece.items.map(itemArt).join('')}</g></defs>
    <rect x="-500" y="-500" width="1000" height="1000" rx="44" fill="#152357"/><rect x="-480" y="-480" width="960" height="960" rx="30" fill="#F1E3C0"/>
    <g clip-path="url(#${id}-c)">${copies(piece.mirrors).map((t) => `<use href="#${id}" transform="${t}"/>`).join('')}</g>`;
}
