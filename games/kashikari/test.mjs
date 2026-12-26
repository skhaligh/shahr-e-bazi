// Tests for کاشی‌کاری. Run:  node --test games/kashikari/test.mjs
// They prove that every panel can be finished, that a finished mirror panel really is mirrored,
// and that no panel for two can be finished from one tray.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './js/shapes.js';
import * as R from './js/rules.js';
import { LEVELS, WALLS, findLevel } from './js/levels.js';
import * as K from './js/save.js';

const near = (a, b) => Math.abs(a - b) < 1e-6;
const DRAW = (tile) => S.polygons(tile);
/** What a tile looks like: its polygons as sets of rounded corners, in any order. */
const look = (polys) => polys.map(({ c, l, p }) => `${c}${l}:` + p.map(([x, y]) => `${Math.round(x * 100) || 0},${Math.round(y * 100) || 0}`).sort().join(' ')).sort().join('|');
const movePolys = (polys, [r, f]) => polys.map((q) => ({ ...q, p: q.p.map((v) => S.turnPoint(v, r, f)) }));
const SIDES = [['small', 'small'], ['small', 'large'], ['large', 'small'], ['large', 'large']];
const solo = LEVELS.filter((l) => !l.duo); const duo = LEVELS.filter((l) => l.duo);
/** The same random numbers every time. */
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

test('four walls of twelve panels, each with its own id', () => {
  assert.deepEqual(WALLS.map((w) => w.levels.length), [12, 12, 12, 12]);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, 48);
  assert.equal(duo.length, 12);
});

test('the mirror image of a tile is its mirror image, point for point', () => {
  const tiles = [];
  LEVELS.forEach((l) => { (l.places || []).forEach((p) => tiles.push(p.want)); (l.extra || []).forEach((t) => tiles.push(t)); (l.palette || []).forEach((t) => tiles.push(t)); });
  assert.ok(tiles.length > 200);
  tiles.forEach((t) => {
    if (t.m === 'petals') return; // only used in borders, never mirrored
    assert.equal(look(DRAW(R.mirror(t))), look(movePolys(DRAW(t), R.MOVES.leftRight)), R.key(t));
    if (t.m.startsWith('kite') && t.m.length === 5) return;
    ['upDown', 'quarter', 'half', 'diagonal'].forEach((m) => {
      assert.equal(look(DRAW(R.moved(t, R.MOVES[m]))), look(movePolys(DRAW(t), R.MOVES[m])), `${R.key(t)} ${m}`);
    });
  });
});

test('two tiles share a name exactly when they look the same', () => {
  const tiles = [];
  ['solid', 'star', 'cross', 'half', 'quarter', 'kite', 'tri', 'boteh'].forEach((m) => {
    ['tw', 'wt'].forEach((ab) => { for (let r = 0; r < 8; r += 2) for (let f = 0; f < 2; f++) tiles.push({ m, a: ab[0], b: m === 'solid' ? ab[0] : ab[1], r, f }); });
  });
  for (let n = 1; n <= 8; n++) tiles.push({ m: 'petals', a: 't', b: 'w', r: 0, f: 0, n });
  for (let n = 1; n <= 3; n++) tiles.push({ m: 'size', a: 't', b: 'w', r: 0, f: 0, n });
  for (let k = 0; k < 3; k++) ['tw', 'wt', 'tt'].forEach((ab) => [0, 1].forEach((f) => tiles.push({ m: 'kite' + k, a: ab[0], b: ab[1], r: 0, f })));
  tiles.forEach((x) => tiles.forEach((y) => assert.equal(R.same(x, y), look(DRAW(x)) === look(DRAW(y)), `${R.key(x)} / ${R.key(y)}`)));
});

test('every panel of places can be finished, in any order, and a wrong tile changes nothing', () => {
  const rnd = dice(7);
  solo.filter((l) => l.places).forEach((l) => {
    const game = R.newPlaces(l);
    const missing = l.places.filter((p) => !p.fixed).length; const extras = (l.extra || []).length;
    assert.ok(missing >= 2 && missing <= 18, `${l.id} asks for ${missing}`);
    assert.equal(game.tray.reduce((s, t) => s + t.count, 0), missing + extras, l.id);
    assert.ok(game.tray.length <= 10, `${l.id} has ${game.tray.length} stacks`);
    const order = l.places.map((p, i) => i).filter((i) => !l.places[i].fixed).sort(() => rnd() - 0.5);
    order.forEach((i) => {
      const before = JSON.stringify(game);
      game.tray.forEach((s) => { if (s.key !== R.key(l.places[i].want)) assert.equal(R.putTile(game, s.key, i), false); });
      assert.equal(JSON.stringify(game), before);
      assert.equal(R.placesDone(game), false);
      assert.ok(R.putTile(game, R.key(l.places[i].want), i), `${l.id} place ${i}`);
    });
    assert.ok(R.placesDone(game));
    assert.equal(R.nextTile(game), null);
    // Following the hints alone also finishes it.
    const again = R.newPlaces(l);
    for (let h = R.nextTile(again); h; h = R.nextTile(again)) assert.ok(R.putTile(again, h.key, h.place));
    assert.ok(R.placesDone(again));
  });
});

test('the laid part of a border settles what comes next', () => {
  LEVELS.filter((l) => l.wall === 'border').forEach((l) => {
    const keys = l.places.map((p) => R.key(p.want)); const seen = l.places.map((p) => p.fixed);
    const fits = (p) => keys.every((k, i) => { for (let j = i + p; j < keys.length; j += p) if (seen[i] && seen[j] && keys[j] !== k) return false; return true; });
    let period = 1; while (period < keys.length && !fits(period)) period++;
    if (new Set(keys).size < keys.length) {
      // The shortest rhythm that agrees with what is laid also gives every missing tile.
      keys.forEach((k, i) => { if (!seen[i]) assert.ok(keys.some((x, j) => seen[j] && (j - i) % period === 0 && x === k), `${l.id} place ${i}`); });
    } else {
      // Nothing comes twice: one petal more each time, or one eighth of a turn more.
      assert.ok(l.places.every((p, i) => p.want.n === i + 1) || l.places.every((p, i) => p.want.r === i), l.id);
    }
  });
});

test('a finished mirror panel is unchanged by its own mirrors', () => {
  const sym = { v: ['leftRight'], h: ['upDown'], vh: ['leftRight', 'upDown'], r4: ['quarter'] };
  LEVELS.filter((l) => l.wall === 'mirror' && !l.star).forEach((l) => {
    const at = (c, r) => l.places[r * l.cols + c].want;
    sym[l.sym].forEach((name) => l.places.forEach((p, i) => {
      const c = i % l.cols; const r = Math.floor(i / l.cols); const [C, Rr] = R.movedCell(c, r, l.cols, l.rows, R.MOVES[name]);
      assert.ok(R.same(at(C, Rr), R.moved(p.want, R.MOVES[name])), `${l.id} ${name} ${c},${r}`);
    }));
    assert.ok(l.places.some((p) => p.fixed) && l.places.some((p) => !p.fixed));
  });
  LEVELS.filter((l) => l.star).forEach((l) => {
    const at = (ring, j) => l.places[ring * 8 + ((j % 8) + 8) % 8].want;
    for (let ring = 0; ring < 3; ring++) for (let j = 0; j < 8; j++) {
      if (l.sym === 'c8') assert.ok(R.same(at(ring, j), at(ring, j + 1)), l.id); // an eighth of a turn
      else { // mirrored left to right, and by a quarter turn, so by all four lines
        assert.ok(R.same(at(ring, ring === 1 ? -j : -1 - j), R.mirror(at(ring, j))), `${l.id} ${ring} ${j}`);
        assert.ok(R.same(at(ring, j), at(ring, j + 2)), l.id);
      }
      assert.ok(l.places.slice(ring * 8, ring * 8 + 8).some((p) => p.fixed), 'each ring shows at least one');
    }
  });
});

test('a part of a whole covers exactly its share', () => {
  ['circle', 'oct', 'hex', 'star8', 'star6', 'bar'].forEach((shape) => {
    const total = S.area(S.slice(shape, 0, 24));
    [3, 4, 6, 8, 12].forEach((u) => { for (let at = 0; at + u <= 24; at++) [0, 1].forEach((side) => assert.ok(near(S.area(S.slice(shape, at, at + u, side)) / total, u / 24), `${shape} ${at}+${u}`)); });
    assert.equal(S.petals(shape, 0, 24).length, 24);
  });
});

test('parts look the same wherever they land', () => {
  const size = (p) => p.map(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length]; return Math.round(Math.hypot(X - x, Y - y) * 1000); }).sort().join();
  LEVELS.filter((l) => l.kind === 'whole' && l.shape !== 'circle' && l.shape !== 'bar').forEach((l) => {
    const parts = l.duo ? [...new Set(l.trays.flatMap((t) => [...t.small, ...t.large]))] : [...new Set([...l.tray, ...l.laid])];
    const step = Math.min(...parts);
    parts.forEach((u) => { assert.equal(u % step, 0, l.id); for (let at = 0; at + u <= 24; at += step) assert.equal(size(S.slice(l.shape, at, at + u)), size(S.slice(l.shape, 0, u)), `${l.id} ${u} at ${at}`); });
  });
});

/** Every order of a list with repeats. */
function orders(list) {
  if (!list.length) return [[]];
  return [...new Set(list)].flatMap((x) => { const rest = list.slice(); rest.splice(rest.indexOf(x), 1); return orders(rest).map((o) => [x, ...o]); });
}
test('every combination that makes one whole is accepted, in every order', () => {
  solo.filter((l) => l.kind === 'whole').forEach((l) => {
    const start = R.newWhole(l); const ways = R.waysTo(24 - R.filled(start), start.trays[1]);
    assert.ok(ways.length >= 1, l.id);
    ways.forEach((way) => orders(way).forEach((order) => {
      const g = R.newWhole(l);
      order.forEach((u) => { assert.equal(R.wholeDone(g), false); assert.equal(R.stuck(g), false); assert.ok(R.layPart(g, 1, u)); });
      assert.ok(R.wholeDone(g), `${l.id} ${order}`);
    }));
  });
  const many = solo.filter((l) => l.kind === 'whole' && R.waysTo(24 - l.laid.reduce((a, b) => a + b, 0), R.newWhole(l).trays[1]).length > 1);
  assert.ok(many.length >= 9, 'most of them have more than one answer');
});

test('from any mess in a fraction panel, taking parts off leads back to a whole', () => {
  const rnd = dice(11);
  const run = (l, sides) => {
    const g = R.newWhole(l, sides);
    for (let i = 0; i < 40 && !R.wholeDone(g); i++) {
      const side = l.duo ? Math.floor(rnd() * 2) : 1; const stack = g.trays[side][Math.floor(rnd() * g.trays[side].length)];
      const sum = R.filled(g); const ok = R.layPart(g, side, stack.u);
      assert.ok(R.filled(g) <= 24); assert.equal(R.filled(g), sum + (ok ? stack.u : 0));
      if (!ok && rnd() < 0.5) { const s = l.duo ? Math.floor(rnd() * 2) : 1; R.liftPart(g, s, Math.floor(rnd() * g.laid[s].length)); }
    }
    for (let guard = 0; !R.wholeDone(g); guard++) {
      assert.ok(guard < 60, l.id);
      const next = R.nextPart(g);
      if (next) assert.ok(R.layPart(g, next.side, next.u));
      else { const off = R.nextLift(g); assert.ok(R.liftPart(g, off.side, off.i), l.id); }
    }
  };
  for (let i = 0; i < 30; i++) { solo.filter((l) => l.kind === 'whole').forEach((l) => run(l)); duo.filter((l) => l.kind === 'whole').forEach((l) => SIDES.forEach((s) => run(l, s))); }
});

test('laid parts of the panel itself cannot be taken off, and nothing leaves a finished whole', () => {
  const l = LEVELS.find((x) => x.kind === 'whole' && x.laid.length); const g = R.newWhole(l);
  assert.equal(R.liftPart(g, 1, 0), false);
  for (let p = R.nextPart(g); p; p = R.nextPart(g)) R.layPart(g, p.side, p.u);
  assert.ok(R.wholeDone(g)); assert.equal(R.liftPart(g, 1, g.laid[1].length - 1), false);
});

test('fractions for two: the trays together make a whole, one tray alone never does, whatever each child chose', () => {
  duo.filter((l) => l.kind === 'whole').forEach((l) => SIDES.forEach((sides) => {
    const g = R.newWhole(l, sides);
    assert.equal(R.waysTo(24, g.trays[0]).length, 0, `${l.id} left ${sides[0]}`);
    assert.equal(R.waysTo(24, g.trays[1]).length, 0, `${l.id} right ${sides[1]}`);
    for (let p = R.nextPart(g); p; p = R.nextPart(g)) assert.ok(R.layPart(g, p.side, p.u));
    assert.ok(R.wholeDone(g), `${l.id} ${sides}`);
    assert.ok(g.laid[0].length && g.laid[1].length, 'both children laid something');
  }));
});

const pairsLevels = duo.filter((l) => l.kind === 'pair');
test('mirror panels for two: one child alone always gets stuck after one tile', () => {
  pairsLevels.forEach((l) => SIDES.forEach((sides) => [0, 1].forEach((side) => {
    const g = R.newPairs(l, sides); const tiles = side ? l.palette.map(R.mirror) : l.palette; let laid = 0;
    for (let round = 0; round < 20; round++) tiles.forEach((t) => g.have[side].forEach((_, i) => { if (R.putMirror(g, side, t, i)) laid++; }));
    assert.equal(laid, 1, `${l.id} ${side}`); assert.equal(R.pairsDone(g), false);
    assert.ok(g.have[1 - side].every((t) => t === null));
  })));
});

test('mirror panels for two: whatever is laid, somebody can always go on, and it ends mirrored', () => {
  const rnd = dice(3);
  pairsLevels.forEach((l) => SIDES.forEach((sides) => {
    l.palette.forEach((t) => assert.ok(l.palette.some((x) => R.same(x, R.mirror(t))), `${l.id}: the mirror image of ${R.key(t)} is missing`));
    assert.equal(new Set(l.palette.map(R.key)).size, 6, l.id);
    for (let k = 0; k < 25; k++) {
      const g = R.newPairs(l, sides); const n = g.have[0].length;
      for (let guard = 0; !R.pairsDone(g); guard++) {
        assert.ok(guard < 900, `${l.id} got stuck`);
        assert.ok(R.nextMirror(g, 0) || R.nextMirror(g, 1), 'somebody can move');
        const side = rnd() < 0.5 ? 0 : 1; const hand = g.hands[side];
        assert.equal(hand.length, sides[side] === 'small' ? 3 : 6);
        const wait = R.waiting(g, side);
        // The tile that is needed is in the tray, even in a small one, and the hint is a move that works.
        if (wait >= 0) assert.ok(hand.some((t) => R.same(t, R.mirror(g.have[1 - side][wait]))), l.id);
        const hint = R.nextMirror(g, side);
        if (hint && rnd() < 0.3) { assert.ok(hand.some((t) => R.same(t, hint.tile))); assert.ok(R.putMirror(g, side, hint.tile, hint.place)); }
        else R.putMirror(g, side, hand[Math.floor(rnd() * hand.length)], Math.floor(rnd() * n));
        assert.ok(Math.abs(g.started[0] - g.started[1]) <= 1, 'they take turns to start');
      }
      assert.ok(g.have[0].every((t, i) => R.same(R.mirror(t), g.have[1][i])));
      assert.equal(g.started[0] + g.started[1], n);
    }
  }));
});

test('the save survives a round trip, and damage never stops the game', () => {
  const store = { v: null, getItem: () => store.v, setItem: (k, v) => { assert.equal(k, 'kashikari.save'); store.v = v; } };
  const a = K.openSave(store);
  assert.deepEqual(a.data, K.fresh());
  a.data.done = { b1: 1, f3: 1, d2: 1, d1: 1 }; a.data.wall = { f3: [[], [6, 6, 12]], d2: [[12], [6, 6]], d1: [0, 1, 2, 5] }; a.data.mute = true; a.data.sides = ['small', 'large'];
  a.data.gallery = [{ mirrors: 8, items: [{ k: 't', m: 'star', c: 't', x: 1.5, y: -20, r: 30, s: 2 }, { k: 'b', c: 's', s: 1, p: [0, 0, 5, 5] }] }];
  assert.ok(a.write()); assert.deepEqual(K.openSave(store).data, a.data);

  ['', 'null', '[]', '7', '"x"', '{', '{"done":[1,2]}', '{"done":null,"wall":3,"gallery":{},"sides":["a"],"mute":"yes","draft":9}', undefined].forEach((t) => assert.deepEqual(K.readSave(t), K.fresh(), String(t)));
  const part = K.readSave(JSON.stringify({ done: { b1: 1, zz: 1, f3: 1, d1: 1 }, wall: { f3: [[], [6, 6]], d1: [0, 1, 2, 99], b1: 4 }, gallery: [{ mirrors: 3, items: [] }, { mirrors: 2, items: [{ k: 't', m: 'star', c: 't', x: null, y: 0, r: 0, s: 1 }, { k: 't', m: 'star', c: 'w', x: 0, y: 0, r: 0, s: 1 }] }, 5] }));
  assert.deepEqual(part.done, { b1: 1, f3: 1, d1: 1 }); assert.deepEqual(part.wall, {}); assert.equal(part.gallery.length, 1); assert.equal(part.gallery[0].items.length, 1);
  const shut = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  assert.deepEqual(K.openSave(shut).data, K.fresh()); assert.equal(K.openSave(shut).write(), false);
  assert.equal(findLevel('nope'), null);
});
