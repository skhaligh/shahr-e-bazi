// What stays on the device: one key, checked piece by piece when it is read, so a damaged save loses
// only the damaged part (or everything, if it cannot be read at all) and never stops the game.
import { findLevel } from './levels.js';
import { WHOLE } from './shapes.js';

export const SAVE_KEY = 'kashikari.save';
export const GALLERY_MAX = 24;
export const PIECE_MAX = 400;   // tiles and strokes in one workshop piece
export const STROKE_MAX = 240;  // points in one stroke
export const WORK_SHAPES = ['star', 'cross', 'kite', 'tri', 'boteh', 'disc'];
export const COLOURS = ['t', 'c', 's', 'w'];
export const MIRRORS = [1, 2, 4, 8];

export const fresh = () => ({ v: 1, done: {}, wall: {}, gallery: [], draft: { mirrors: 4, items: [] }, mute: false, sides: ['small', 'small'] });

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x, lo, hi) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi;

function cleanItem(it) {
  if (!isObj(it) || COLOURS.indexOf(it.c) < 0) return null;
  if (it.k === 't') {
    if (WORK_SHAPES.indexOf(it.m) < 0 || !num(it.x, -700, 700) || !num(it.y, -700, 700) || !num(it.r, -720, 720) || !num(it.s, 1, 3)) return null;
    return { k: 't', m: it.m, c: it.c, x: it.x, y: it.y, r: it.r, s: Math.round(it.s) };
  }
  if (it.k === 'b') {
    if (!Array.isArray(it.p) || it.p.length < 2 || it.p.length % 2 || it.p.length > STROKE_MAX * 2 || !it.p.every((v) => num(v, -700, 700)) || !num(it.s, 1, 3)) return null;
    return { k: 'b', c: it.c, s: Math.round(it.s), p: it.p.slice() };
  }
  return null;
}
export function cleanPiece(p) {
  if (!isObj(p) || MIRRORS.indexOf(p.mirrors) < 0 || !Array.isArray(p.items)) return null;
  return { mirrors: p.mirrors, items: p.items.slice(0, PIECE_MAX).map(cleanItem).filter(Boolean) };
}

const tileOk = (t) => isObj(t) && typeof t.m === 'string';
/** What the child laid on a finished panel: parts of a whole, or places in the palette of a mirrored panel for two. */
function cleanWall(level, w) {
  if (level.kind === 'whole') {
    if (!Array.isArray(w) || w.length !== 2 || !w.every((side) => Array.isArray(side) && side.length <= WHOLE && side.every((u) => [3, 4, 6, 8, 12].indexOf(u) >= 0))) return null;
    return w[0].concat(w[1]).reduce((a, b) => a + b, 0) === WHOLE ? [w[0].slice(), w[1].slice()] : null;
  }
  if (level.kind === 'pair') {
    const n = (level.cols / 2) * level.rows;
    if (!Array.isArray(w) || w.length !== n || !w.every((i) => num(i, 0, level.palette.length - 1) && i === Math.floor(i) && tileOk(level.palette[i]))) return null;
    return w.slice();
  }
  return null;
}

export function readSave(text) {
  const out = fresh(); let raw = null;
  try { raw = JSON.parse(text); } catch (e) { return out; }
  if (!isObj(raw)) return out;
  if (isObj(raw.done)) Object.keys(raw.done).forEach((id) => { if (findLevel(id) && raw.done[id]) out.done[id] = 1; });
  if (isObj(raw.wall)) Object.keys(raw.wall).forEach((id) => { const l = findLevel(id); const w = l && out.done[id] ? cleanWall(l, raw.wall[id]) : null; if (w) out.wall[id] = w; });
  if (Array.isArray(raw.gallery)) out.gallery = raw.gallery.map(cleanPiece).filter((p) => p && p.items.length).slice(0, GALLERY_MAX);
  out.draft = cleanPiece(raw.draft) || out.draft;
  out.mute = raw.mute === true;
  if (Array.isArray(raw.sides) && raw.sides.length === 2 && raw.sides.every((s) => s === 'small' || s === 'large')) out.sides = raw.sides.slice();
  return out;
}

/** The save of this device. Private browsing or a full disk only means that nothing is remembered. */
export function openSave(store) {
  let text = null;
  try { text = store.getItem(SAVE_KEY); } catch (e) { /* not allowed: start afresh */ }
  const data = readSave(text);
  const write = () => { try { store.setItem(SAVE_KEY, JSON.stringify(data)); return true; } catch (e) { return false; } };
  return { data, write };
}
