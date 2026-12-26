// Every panel in the building. Data only: the rules are in rules.js, the shapes in shapes.js.
import { MOVES, moved, movedCell } from './rules.js';

// ---------- short names for tiles: colours are motif then ground ----------
const CORNER = { tl: 0, tr: 2, br: 4, bl: 6 };
const POINT = { up: 0, right: 2, down: 4, left: 6 };
const make = (m) => (ab, r = 0, f = 0) => ({ m, a: ab[0], b: ab[1] || ab[0], r, f });
const star = make('star'); const cross = make('cross'); const boteh = make('boteh'); const solid = make('solid');
const half = (ab, c) => make('half')(ab, CORNER[c]);
const disc = (ab, c) => make('quarter')(ab, CORNER[c]);
const kite = (ab, c) => make('kite')(ab, CORNER[c]);
const tri = (ab, d) => make('tri')(ab, typeof d === 'number' ? d : POINT[d]);
const petals = (ab, n) => ({ ...make('petals')(ab), n });
const size = (ab, n) => ({ ...make('size')(ab), n });

// ---------- 1. borders ----------
const cycle = (tiles, n) => Array.from({ length: n }, (_, i) => tiles[i % tiles.length]);
const border = (seq, blanks, extra = []) => ({
  kind: 'border', cols: seq.length, rows: 1, extra,
  places: seq.map((want, i) => ({ want, fixed: !blanks.includes(i) })),
});
const turns = (fn, step, n, from = 0) => Array.from({ length: n }, (_, i) => fn(i, (from + i * step) % 8));

const BORDERS = [
  // AB
  border(cycle([star('tw'), cross('sc')], 6), [4, 5]),
  border(cycle([tri('ct', 'up'), tri('sw', 'down')], 8), [5, 6, 7], [star('tw')]),
  // ABB, ABC
  border(cycle([star('sc'), kite('tw', 'bl'), kite('tw', 'br')], 8), [5, 6, 7]),
  border(cycle([cross('tw'), star('sc'), size('wt', 2)], 8), [5, 6, 7], [cross('tw')]),
  // AABB: quarter discs that roll into a wave
  border(cycle([disc('cw', 'br'), disc('cw', 'bl'), disc('st', 'tr'), disc('st', 'tl')], 8), [5, 6, 7], [disc('cw', 'tr')]),
  // holes in the middle
  border(cycle([star('wc'), tri('st', 'up'), cross('tw')], 8), [4, 6, 7], [star('wt'), tri('st', 'down')]),
  // growing, then starting again
  border(cycle([size('sc', 1), size('sc', 2), size('sc', 3)], 8), [4, 5, 7], [size('sc', 1)]),
  // a quarter turn each time
  border(turns((i, r) => tri('tw', r), 2, 8), [5, 6, 7], [tri('tw', 'up')]),
  // turning, and two colours
  border(turns((i, r) => boteh(i % 2 ? 'sc' : 'tw', r), 2, 8), [5, 6, 7], [boteh('sc', 2), boteh('tw', 0)]),
  // one more petal each time, up to the whole star
  border(Array.from({ length: 8 }, (_, i) => petals('sc', i + 1)), [4, 6, 7], [petals('sc', 1)]),
  // an eighth of a turn each time
  border(turns((i, r) => tri('ws', r), 1, 8), [4, 6, 7], [tri('ws', 0), tri('ws', 4)]),
  // two rules at once: one more petal, and three colours in turn
  border(Array.from({ length: 8 }, (_, i) => petals(['tw', 'sc', 'ct'][i % 3], i + 1)), [3, 5, 6, 7], [petals('tw', 8), petals('ct', 7), petals('sc', 6)]),
];

// ---------- 2. mirrors ----------
const TURNS = {
  v: [MOVES.none, MOVES.leftRight],
  h: [MOVES.none, MOVES.upDown],
  vh: [MOVES.none, MOVES.leftRight, MOVES.upDown, MOVES.half],
  r4: [MOVES.none, MOVES.quarter, MOVES.half, MOVES.threeQuarter],
};
/** `part` is the laid piece of the panel, from the top left; the moves of `sym` make the rest from it. */
function mirrored(sym, cols, rows, part, { extra = [], laid = [0] } = {}) {
  const places = Array(cols * rows).fill(null);
  TURNS[sym].forEach((move, k) => part.forEach((line, r) => line.forEach((tile, c) => {
    const [C, R] = movedCell(c, r, cols, rows, move);
    places[R * cols + C] = { want: moved(tile, move), fixed: laid.includes(k) };
  })));
  return { kind: 'mirror', sym, cols, rows, places, extra };
}
/** The big star: three rings of eight kites. Each ring repeats its list of tiles; `laid` says which are there already. */
const ringTile = (ring) => (ab) => ({ m: 'kite' + ring, a: ab[0], b: ab[1] || ab[0], r: 0, f: 0 });
function bigStar(sym, rings, laid, extra = []) {
  const places = [];
  rings.forEach((list, ring) => { for (let j = 0; j < 8; j++) places.push({ want: ringTile(ring)(list[j % list.length]), fixed: laid[ring].includes(j), ring, j }); });
  return { kind: 'mirror', sym, star: true, places, extra: extra.map(([ring, ab]) => ringTile(ring)(ab)) };
}
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];

const MIRRORS = [
  // one mirror, side by side
  mirrored('v', 4, 2, [[star('tw'), cross('sc')], [cross('ct'), star('ws')]]),
  // a heart
  mirrored('v', 4, 4, [[disc('sc', 'br'), disc('sc', 'bl')], [solid('s'), star('ws')], [half('sc', 'tr'), solid('s')], [star('tc'), half('sc', 'tr')]]),
  // a butterfly
  mirrored('v', 4, 4, [[disc('tw', 'br'), half('tw', 'bl')], [half('tw', 'tr'), star('st')], [half('cw', 'br'), star('sc')], [disc('cw', 'tr'), half('cw', 'tl')]], { extra: [half('tw', 'bl'), disc('cw', 'tr')] }),
  // one mirror, above and below: hills and the sun in the water
  mirrored('h', 4, 4, [[star('wk'), disc('sk', 'br'), disc('sk', 'bl'), star('wk')], [half('ck', 'br'), half('ck', 'bl'), half('tk', 'br'), half('tk', 'bl')]], { extra: [half('tk', 'br')] }),
  // two mirrors
  mirrored('vh', 4, 4, [[star('tc'), half('sc', 'bl')], [half('sc', 'tr'), star('ws')]], { laid: [0, 1] }),
  mirrored('vh', 4, 4, [[disc('tw', 'br'), disc('cw', 'tl')], [disc('cw', 'tl'), disc('sw', 'br')]], { extra: [disc('cw', 'tr'), disc('tw', 'tl')] }),
  mirrored('vh', 4, 4, [[boteh('ts', 2), kite('sc', 'br')], [kite('wc', 'br'), boteh('cw', 6, 1)]], { laid: [0, 3], extra: [boteh('ts', 2), boteh('cw', 6, 1)] }),
  // a quarter turn
  mirrored('r4', 4, 4, [[half('cw', 'tr'), half('cw', 'bl')], [star('sw'), half('ts', 'tr')]], { laid: [0, 2] }),
  mirrored('r4', 4, 4, [[boteh('tw', 6), disc('sc', 'bl')], [tri('ws', 'up'), boteh('ct', 2)]], { laid: [0, 2], extra: [boteh('tw', 0, 1), boteh('ct', 0, 1)] }),
  // the eight-fold star
  bigStar('c8', [['s'], ['t'], ['c']], [EIGHT, [0, 2, 4, 6], [0, 2, 4, 6]], [[1, 's'], [2, 't']]),
  bigStar('c8', [['w'], ['ct'], ['sw']], [EIGHT, [0, 1], [0, 1]], [[1, 'tc'], [2, 'ws']]),
  bigStar('d4', [['st', 'ts'], ['c', 'w'], ['tc', 'ct']], [[0, 1, 4, 5], [0, 1], [0, 1]], [[1, 'c'], [2, 'tc'], [2, 'ct']]),
];

// ---------- 3. fractions, in 24ths: ½ = 12, ⅓ = 8, ¼ = 6, ⅙ = 4, ⅛ = 3 ----------
const whole = (shape, tray, { laid = [], show = false } = {}) => ({ kind: 'whole', shape, tray, laid, show });
const FRACTIONS = [
  whole('circle', [12, 12]),
  whole('oct', [12, 6, 6]),
  whole('star8', [12, 6, 6, 6, 6]),
  whole('hex', [8, 8, 8, 4, 4]),
  whole('star8', [12, 6, 6, 3, 3, 3, 3]),
  whole('star6', [12, 8, 8, 4, 4, 4]),
  // from here on each part wears its number, and the sum is written as it grows
  whole('circle', [12, 6, 6, 3, 3], { show: true }),
  whole('bar', [12, 8, 8, 4, 4, 4], { show: true }),
  whole('oct', [12, 6, 6, 3, 3], { laid: [3, 6], show: true }),
  whole('circle', [12, 8, 6, 6, 4, 4], { show: true }),
  whole('bar', [8, 6, 6, 6, 4, 3, 3], { show: true }),
  whole('circle', [12, 8, 6, 6, 4, 4, 3, 3], { laid: [3, 4], show: true }),
];

// ---------- 4. for two ----------
/** Mirrored panels: each child lays one half. The list of tiles must hold the mirror image of each of its tiles. */
const pair = (cols, rows, palette) => ({ duo: true, kind: 'pair', cols, rows, palette });
/** Fractions: small and large trays for the left and the right child. */
const share = (shape, left, right, { show = false } = {}) => ({ duo: true, kind: 'whole', shape, trays: [left, right], laid: [], show });

const TWO = [
  pair(4, 2, [star('tw'), cross('sc'), star('ws'), cross('ct'), size('st', 2), cross('wt')]),
  share('circle', { small: [12, 6], large: [6, 6, 3, 3] }, { small: [12, 6], large: [6, 6, 3, 3] }),
  pair(4, 3, [disc('tw', 'br'), star('sc'), disc('tw', 'bl'), disc('tw', 'tr'), disc('tw', 'tl'), cross('wc')]),
  share('star8', { small: [6, 6], large: [6, 3, 3, 3] }, { small: [12, 6], large: [12, 3, 3] }),
  pair(4, 3, [half('cw', 'br'), half('cw', 'bl'), star('sc'), half('cw', 'tr'), half('cw', 'tl'), star('cs')]),
  share('hex', { small: [8, 8], large: [8, 4, 4, 4] }, { small: [8, 4], large: [12, 4, 4] }, { show: true }),
  pair(4, 4, [tri('st', 'left'), tri('st', 'right'), cross('wt'), tri('st', 'up'), tri('st', 'down'), star('tw')]),
  share('bar', { small: [12, 4], large: [8, 6, 4, 3] }, { small: [6, 6], large: [6, 4, 3, 3] }, { show: true }),
  pair(4, 4, [kite('sc', 'br'), kite('sc', 'bl'), star('wc'), kite('tw', 'tr'), kite('tw', 'tl'), cross('cw')]),
  share('oct', { small: [6, 3, 3], large: [6, 6, 3, 3] }, { small: [12, 3], large: [12, 6, 3] }, { show: true }),
  pair(4, 5, [boteh('ts', 0), boteh('ts', 0, 1), star('sc'), boteh('ts', 4), boteh('ts', 4, 1), cross('wc')]),
  share('circle', { small: [8, 6], large: [8, 6, 4, 3] }, { small: [6, 4], large: [6, 4, 3, 3] }, { show: true }),
];

// ---------- the four walls of the building ----------
const wall = (id, letter, list) => ({ id, levels: list.map((l, i) => ({ ...l, id: letter + (i + 1), wall: id, number: i + 1 })) });
export const WALLS = [
  wall('border', 'b', BORDERS),
  wall('mirror', 'm', MIRRORS),
  wall('two', 'd', TWO),
  wall('whole', 'f', FRACTIONS),
];
export const LEVELS = WALLS.reduce((out, w) => out.concat(w.levels), []);
export const findLevel = (id) => LEVELS.find((l) => l.id === id) || null;
export const findWall = (id) => WALLS.find((w) => w.id === id) || null;
