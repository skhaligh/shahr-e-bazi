// The rules of the game, with no drawing and no timing: tiles and their mirror images, and the four
// kinds of board. Everything the screen shows is read from the plain objects made here.
import { WHOLE } from './shapes.js';
export { WHOLE };

// ---------- turning and mirroring ----------
// A move of the plane is [r, f]: flip left to right when f is 1, then turn r eighths clockwise.
const mod8 = (n) => ((n % 8) + 8) % 8;
export const MOVES = {
  none: [0, 0],
  leftRight: [0, 1],
  upDown: [4, 1],
  diagonal: [6, 1],      // swaps across the line from top left to bottom right
  antiDiagonal: [2, 1],
  quarter: [2, 0],
  half: [4, 0],
  threeQuarter: [6, 0],
};
/** Do `first`, then `second`. */
export const compose = ([r2, f2], [r1, f1]) => [mod8(r2 + (f2 ? -r1 : r1)), f1 ^ f2];

// The moves that leave a motif looking the same.
const all = []; for (let r = 0; r < 8; r++) all.push([r, 0], [r, 1]);
const corner = [[0, 0], [6, 1]];
const SAME = {
  solid: all, star: all, size: all,
  cross: all.filter(([r]) => r % 2 === 0),
  half: corner, quarter: corner, kite: corner,
  tri: [[0, 0], [0, 1]],
  boteh: [[0, 0]],
  petals: [[0, 0]],
};
const isRing = (m) => m.length === 5 && m.slice(0, 4) === 'kite';

/** A name for how a tile looks: two tiles with the same name cannot be told apart. */
export function key(tile) {
  const { m, a } = tile; const b = tile.b || a; const r = tile.r || 0; const f = tile.f || 0; const n = tile.n || 0;
  if (isRing(m)) return f ? `${m}.${b}${a}` : `${m}.${a}${b}`;
  if (m === 'solid') return `solid.${a}`;
  const names = SAME[m].map((s) => { const [R, F] = compose([r, f], s); return `${m}.${a}${b}.${R}${F}.${n}`; });
  // A half tile is the same tile with its colours swapped and turned half way round.
  if (m === 'half') SAME.half.forEach((s) => { const [R, F] = compose(compose([r, f], [4, 0]), s); names.push(`half.${b}${a}.${R}${F}.0`); });
  return names.sort()[0];
}
export const same = (x, y) => !!x && !!y && key(x) === key(y);

/** How a tile looks after a move of the whole panel. */
export function moved(tile, move) {
  if (isRing(tile.m)) return move[1] ? { ...tile, f: tile.f ? 0 : 1 } : { ...tile };
  const [r, f] = compose(move, [tile.r || 0, tile.f || 0]);
  return { ...tile, r, f };
}
export const mirror = (tile) => moved(tile, MOVES.leftRight);

/** Where a square of a cols × rows panel lands after a move. */
export function movedCell(c, r, cols, rows, move) {
  const x = c * 2 - (cols - 1); const y = r * 2 - (rows - 1);
  const X = move[1] ? -x : x; const a = move[0] / 2; let p = [X, y];
  for (let i = 0; i < a; i++) p = [-p[1], p[0]];
  return [(p[0] + cols - 1) / 2, (p[1] + rows - 1) / 2];
}

// ---------- boards made of places: borders, mirrored panels, big stars ----------
// places: [{ want: tile, fixed: already laid }]. The tray holds exactly the missing tiles, plus some extras.

/** Group equal tiles into stacks, in a steady order that does not give the answer away. */
export function stacks(tiles) {
  const by = new Map();
  tiles.forEach((t) => { const k = key(t); if (by.has(k)) by.get(k).count++; else by.set(k, { key: k, tile: t, count: 1 }); });
  return [...by.values()].sort((x, y) => (hash(x.key) - hash(y.key)) || (x.key < y.key ? -1 : 1));
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function newPlaces(level) {
  const have = level.places.map((p) => (p.fixed ? p.want : null));
  const missing = level.places.filter((p) => !p.fixed).map((p) => p.want);
  return { level, kind: 'places', have, tray: stacks([...missing, ...(level.extra || [])]) };
}
/** Try a tile from the tray on a place. Nothing changes unless it is right. */
export function putTile(game, k, place) {
  const stack = game.tray.find((s) => s.key === k);
  if (!stack || stack.count < 1 || game.have[place] || !game.level.places[place]) return false;
  if (key(game.level.places[place].want) !== k) return false;
  stack.count--; game.have[place] = stack.tile;
  return true;
}
export const placesDone = (game) => game.have.every(Boolean);
export function nextTile(game) {
  const place = game.have.findIndex((t) => !t);
  return place < 0 ? null : { place, key: key(game.level.places[place].want) };
}

// ---------- fractions: fill a whole of 24 parts ----------
// laid[0] and laid[1] grow from the top towards each other (one child each). A panel for one child only uses side 1.
export const PARTS = { 12: [1, 2], 8: [1, 3], 6: [1, 4], 4: [1, 6], 3: [1, 8] };

export function newWhole(level, sides = null) {
  const trays = level.duo ? [level.trays[0][sides[0]], level.trays[1][sides[1]]] : [[], level.tray];
  const count = (list) => list.slice().sort((a, b) => b - a).reduce((out, u) => {
    const last = out[out.length - 1];
    if (last && last.u === u) last.count++; else out.push({ u, count: 1 });
    return out;
  }, []);
  return {
    level, kind: 'whole', trays: trays.map(count),
    laid: [[], (level.laid || []).map((u) => ({ u, fixed: true }))],
  };
}
const add = (list) => list.reduce((s, p) => s + p.u, 0);
export const filled = (game) => add(game.laid[0]) + add(game.laid[1]);
export const wholeDone = (game) => filled(game) === WHOLE;

export function layPart(game, side, u) {
  const stack = game.trays[side].find((s) => s.u === u);
  if (!stack || stack.count < 1 || filled(game) + u > WHOLE) return false;
  stack.count--; game.laid[side].push({ u, fixed: false });
  return true;
}
/** Take a part off again; the ones after it close up. */
export function liftPart(game, side, i) {
  const part = game.laid[side][i];
  if (!part || part.fixed || wholeDone(game)) return false;
  game.laid[side].splice(i, 1);
  game.trays[side].find((s) => s.u === part.u).count++;
  return true;
}
/** All the ways to reach `target` with the parts of a tray: lists of parts, big to small. */
export function waysTo(target, tray) {
  const out = [];
  const go = (left, i, used) => {
    if (left === 0) { out.push(used); return; }
    if (i >= tray.length || left < 0) return;
    for (let n = Math.min(tray[i].count, Math.floor(left / tray[i].u)); n >= 0; n--) go(left - n * tray[i].u, i + 1, [...used, ...Array(n).fill(tray[i].u)]);
  };
  go(target, 0, []);
  return out;
}
/** The two trays as one, keeping whose part is whose. */
const both = (game) => [...game.trays[0].map((s) => ({ ...s, side: 0 })), ...game.trays[1].map((s) => ({ ...s, side: 1 }))];

/** The next part that leads to a whole, or null when something has to come off first. */
export function nextPart(game, side = null) {
  const pool = both(game); const left = WHOLE - filled(game);
  if (left <= 0) return null;
  const go = (rest, i) => {
    if (rest === 0) return [];
    if (i >= pool.length || rest < 0) return null;
    for (let n = Math.min(pool[i].count, Math.floor(rest / pool[i].u)); n >= 0; n--) {
      const more = go(rest - n * pool[i].u, i + 1);
      if (more) return [...Array(n).fill({ side: pool[i].side, u: pool[i].u }), ...more];
    }
    return null;
  };
  const plan = go(left, 0);
  if (!plan) return null;
  return plan.find((p) => p.side === side) || plan[0];
}
export const stuck = (game) => !wholeDone(game) && !nextPart(game);
/** When stuck: the part to take off, { side, i }. One that opens the way at once, if there is one; else the last. */
export function nextLift(game) {
  if (!stuck(game)) return null;
  let last = null; let good = null;
  [0, 1].forEach((side) => game.laid[side].forEach((part, i) => {
    if (part.fixed) return;
    last = { side, i };
    const laid = game.laid.slice(); laid[side] = laid[side].filter((p, k) => k !== i);
    const trays = game.trays.slice(); trays[side] = trays[side].map((s) => (s.u === part.u ? { u: s.u, count: s.count + 1 } : s));
    if (nextPart({ laid, trays })) good = { side, i };
  }));
  return good || last;
}

// ---------- the mirrored panel for two ----------
// Each half has its own places; place i on one side faces place i on the other, counted outwards from the
// mirror. Either child may start a pair with any tile they like; the other lays its mirror image. Starting
// takes turns, and nobody starts a second pair while their first still waits for an answer.
export const SMALL_HAND = 3;

export function newPairs(level, sides) {
  const n = (level.cols / 2) * level.rows;
  const palette = level.palette;
  const hand = (side) => {
    const own = side === 0 ? palette : palette.map(mirror);
    return sides[side] === 'small' ? own.slice(0, SMALL_HAND) : own.slice();
  };
  return { level, kind: 'pairs', sides: sides.slice(), have: [Array(n).fill(null), Array(n).fill(null)], starter: Array(n).fill(null), started: [0, 0], hands: [hand(0), hand(1)], turn: 0 };
}
/** The place on `side` that waits for a mirror image, or -1. */
export const waiting = (game, side) => game.have[side].findIndex((t, i) => !t && game.have[1 - side][i]);
export const canStart = (game, side) => waiting(game, 1 - side) < 0 && game.started[side] <= game.started[1 - side] && game.have[side].some((t, i) => !t && !game.have[1 - side][i]);

/** 'pair' when it completes a pair, 'start' when it begins one, false when it does not go there. */
export function putMirror(game, side, tile, place) {
  if (place < 0 || place >= game.have[side].length || game.have[side][place]) return false;
  if (!game.level.palette.some((t) => same(t, tile))) return false;
  const facing = game.have[1 - side][place];
  if (facing) {
    if (!same(mirror(facing), tile)) return false;
    game.have[side][place] = tile;
    deal(game, side); deal(game, 1 - side);
    return 'pair';
  }
  if (!canStart(game, side)) return false;
  game.have[side][place] = tile; game.starter[place] = side; game.started[side]++;
  deal(game, 1 - side);
  return 'start';
}
/** A small tray shows three tiles; make sure the one that is needed is among them. */
function deal(game, side) {
  if (game.sides[side] !== 'small') return;
  const place = waiting(game, side);
  if (place < 0) return;
  const need = mirror(game.have[1 - side][place]); const hand = game.hands[side];
  if (hand.some((t) => same(t, need))) return;
  hand[game.turn++ % hand.length] = need;
}
export const pairsDone = (game) => game.have[0].every(Boolean) && game.have[1].every(Boolean);
/** Something `side` can do now: { place, tile } or null when it is the other child's move. */
export function nextMirror(game, side) {
  const place = waiting(game, side);
  if (place >= 0) return { place, tile: mirror(game.have[1 - side][place]), start: false };
  if (!canStart(game, side)) return null;
  const free = game.have[side].findIndex((t, i) => !t && !game.have[1 - side][i]);
  return { place: free, tile: game.hands[side][(free * 2 + side) % game.hands[side].length], start: true };
}
