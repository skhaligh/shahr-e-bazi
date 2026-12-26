// Tile geometry: every tile is a list of flat polygons, worked out from numbers. No drawing here, so
// the tests can check that "the mirror image of a tile" really is its mirror image, point for point.
//
// A tile is a small object:
//   m  motif (star, cross, half, quarter, kite, tri, boteh, petals, size, solid)
//   a  colour of the motif,  b  colour of the ground (t turquoise, c cobalt, s saffron, w white, k sky)
//   r  turn, in eighths of a full turn, clockwise,  f  1 when it is flipped left to right first
//   n  how many petals, or how big
// Square tiles live in a box from -50 to 50. The pieces of a round star (kite0, kite1, kite2) are drawn
// pointing up from the middle of the star, which is at 0,0.

const TAU = Math.PI * 2;
const pt = (radius, turn) => [radius * Math.sin(turn * TAU), -radius * Math.cos(turn * TAU)];

export const SQUARE = [[-50, -50], [50, -50], [50, 50], [-50, 50]];

/** Star outline: `points` tips at radius R, notches at radius q, first tip pointing up. */
export function starPoly(points, R, q) {
  const out = [];
  for (let i = 0; i < points * 2; i++) out.push(pt(i % 2 ? q : R, i / (points * 2)));
  return out;
}
/** The eight-point star made by two crossed squares (شمسه). */
export const khatam = (R) => starPoly(8, R, R * 0.7654);

function bezier(p0, p1, p2, p3, steps = 9) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const t = i / steps; const u = 1 - t;
    out.push([0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]));
  }
  return out;
}

// The bent-top almond (بته). It is the one motif that no turn can make into its own mirror image.
const BOTEH = [
  ...bezier([-2, 43], [-34, 43], [-42, 8], [-22, -12]),
  ...bezier([-22, -12], [-12, -22], [-4, -28], [-6, -44]),
  ...bezier([-6, -44], [16, -42], [30, -26], [18, -8]),
  ...bezier([18, -8], [15, -3], [19, 0], [23, 6]),
  ...bezier([23, 6], [36, 24], [22, 43], [-2, 43]),
];
const near = (poly, cx, cy, k) => poly.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);

const CROSS = (() => {
  const arm = [[13, -13], [13, -30], [0, -43], [-13, -30]];
  const out = [];
  for (let k = 0; k < 4; k++) arm.slice().reverse().forEach(([x, y]) => { let p = [x, y]; for (let i = 0; i < k; i++) p = [-p[1], p[0]]; out.push(p); });
  return out;
})();

const CORNER_DISC = (R) => {
  const out = [[-50, -50]];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; out.push([-50 + R * Math.cos(a), -50 + R * Math.sin(a)]); }
  return out;
};
const CORNER_RING = (R1, R2) => {
  const out = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; out.push([-50 + R2 * Math.cos(a), -50 + R2 * Math.sin(a)]); }
  for (let i = 16; i >= 0; i--) { const a = (i / 16) * Math.PI / 2; out.push([-50 + R1 * Math.cos(a), -50 + R1 * Math.sin(a)]); }
  return out;
};

const PETAL = [[0, -10], [11, -27], [0, -44], [-11, -27]];
const SIZES = [0, 17, 29, 43];

// Each motif before it is turned: [colour, points, lighter?]. 'a' and 'b' stand for the tile's own colours.
const MOTIFS = {
  solid: () => [],
  star: () => [['a', khatam(43)], ['b', khatam(21)], ['a', khatam(10)]],
  cross: () => [['a', CROSS], ['b', [[0, -12], [12, 0], [0, 12], [-12, 0]]]],
  quarter: () => [['a', CORNER_DISC(96)], ['b', CORNER_RING(62, 72)], ['a', CORNER_DISC(34), 1]],
  kite: () => [['a', [[-43, -43], [12, -25], [27, 27], [-25, 12]]], ['b', near([[-43, -43], [12, -25], [27, 27], [-25, 12]], -9, -9, 0.42)]],
  tri: () => [['a', [[0, -42], [37, 25], [-37, 25]]], ['b', near([[0, -42], [37, 25], [-37, 25]], 0, 5, 0.4)]],
  boteh: () => [['a', BOTEH], ['b', near(BOTEH, -1, 20, 0.52)], ['a', near(BOTEH, -1, 23, 0.2)]],
  petals: (n) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push(['a', PETAL.map((p) => turnPoint(p, i, 0))]);
    out.push(['a', khatam(7), 1]);
    return out;
  },
  size: (n) => [['a', khatam(SIZES[n])], ['b', khatam(SIZES[n] * 0.48)]],
};

/** Flip a point left to right (when f), then turn it r eighths clockwise. */
export function turnPoint([x, y], r, f) {
  const a = (r * TAU) / 8; const X = f ? -x : x;
  return [X * Math.cos(a) - y * Math.sin(a), X * Math.sin(a) + y * Math.cos(a)];
}

// Rings of the big star, each a circle of eight kites: where a kite starts, is widest, and ends.
export const STAR_R = 158;
export const RINGS = [
  { from: 27, wide: 46, to: 84, shift: 1 },   // between the points of the middle star
  { from: 46, wide: 84, to: 122, shift: 0 },  // on its points
  { from: 84, wide: 122, to: STAR_R, shift: 1 },
];
export const STAR_CORE = starPoly(8, 46, 27);
const ringOf = (m) => (m.slice(0, 4) === 'kite' && m.length === 5 ? RINGS[+m[4]] : null);

/** Outline of a tile, already turned: a square, or a kite of the big star. */
export function outline(tile) {
  const ring = ringOf(tile.m);
  if (!ring) return SQUARE;
  return [pt(ring.from, 0), pt(ring.wide, 1 / 16), pt(ring.to, 0), pt(ring.wide, -1 / 16)];
}

/** All the polygons of a tile, back to front: [{ c: colour, l: lighter, p: points }]. */
export function polygons(tile) {
  const { m, a, b, r = 0, f = 0, n = 0 } = tile;
  const col = (k) => (k === 'a' ? a : b);
  const ring = ringOf(m);
  if (ring) {
    // Two halves, left and right of the spine, each with a lighter heart.
    const [low, right, top, left] = outline(tile);
    const L = f ? b : a; const R = f ? a : b;
    const mid = (x) => { const q = [x, (low[1] + top[1] + left[1]) / 3]; return q; };
    const lc = mid(left[0] / 3); const rc = mid(right[0] / 3);
    return [
      { c: L, l: 0, p: [low, top, left] }, { c: R, l: 0, p: [low, right, top] },
      { c: L, l: 1, p: near([low, top, left], lc[0], lc[1], 0.42) }, { c: R, l: 1, p: near([low, right, top], rc[0], rc[1], 0.42) },
    ];
  }
  const T = (p) => p.map((q) => turnPoint(q, r, f));
  if (m === 'half') {
    const A = [[-50, -50], [50, -50], [-50, 50]]; const B = [[50, 50], [50, -50], [-50, 50]];
    return [
      { c: a, l: 0, p: T(A) }, { c: b, l: 0, p: T(B) },
      { c: a, l: 1, p: T(near(A, -19, -19, 0.42)) }, { c: b, l: 1, p: T(near(B, 19, 19, 0.42)) },
    ];
  }
  if (m === 'solid') return [{ c: a, l: 0, p: SQUARE }, { c: a, l: 1, p: khatam(20) }];
  return [{ c: b, l: 0, p: SQUARE }, ...MOTIFS[m](n).map(([k, p, l]) => ({ c: col(k), l: l || 0, p: T(p) }))];
}

// ---------- the wholes of the fraction panels ----------
// Every whole is cut from its middle, clockwise from the top, and measured in 24ths. The straight-sided
// ones have every side equally far from the middle, so an equal walk round the edge is an equal area.
export const WHOLE = 24;
const cornersOf = {
  circle: (() => { const out = []; for (let i = 0; i < 192; i++) out.push(pt(100, i / 192)); return out; })(),
  // The top of these is the middle of a side or a notch, so an eighth (or a sixth) is always one whole corner.
  oct: (() => { const R = 104; const h = R * Math.cos(Math.PI / 8); const out = []; for (let i = 0; i < 16; i++) out.push(pt(i % 2 ? R : h, i / 16)); return out; })(),
  hex: (() => { const R = 110; const h = R * Math.cos(Math.PI / 6); const out = []; for (let i = 0; i < 12; i++) out.push(pt(i % 2 ? R : h, i / 12)); return out; })(),
  star8: (() => { const out = []; for (let i = 0; i < 16; i++) out.push(pt(i % 2 ? 110 : 110 * 0.7654, i / 16)); return out; })(),
  star6: (() => { const out = []; for (let i = 0; i < 12; i++) out.push(pt(i % 2 ? 114 : 114 * 0.5774, i / 12)); return out; })(),
};
export const BAR = { w: 480, h: 116 };

/** The point on the edge of a whole after walking `t` of the way round from the top (t may be negative). */
export function edgePoint(shape, t) {
  const cs = cornersOf[shape]; const n = cs.length;
  const at = ((t % 1) + 1) % 1 * n; const i = Math.floor(at + 1e-9) % n; const u = Math.max(0, at - Math.floor(at + 1e-9));
  const p = cs[i]; const q = cs[(i + 1) % n];
  return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
}

/** Outline of the part of a whole from u0 to u1, in 24ths. `side` 0 walks counter-clockwise (or from the left of a bar). */
export function slice(shape, u0, u1, side = 1) {
  if (shape === 'bar') {
    const x = (u) => (side === 0 ? -BAR.w / 2 + (u * BAR.w) / WHOLE : BAR.w / 2 - (u * BAR.w) / WHOLE);
    return [[x(u0), -BAR.h / 2], [x(u1), -BAR.h / 2], [x(u1), BAR.h / 2], [x(u0), BAR.h / 2]];
  }
  const n = cornersOf[shape].length; const s = side === 0 ? -1 : 1;
  const out = u1 - u0 >= WHOLE - 1e-9 ? [] : [[0, 0]];
  out.push(edgePoint(shape, (s * u0) / WHOLE));
  for (let k = 1; k < n; k++) { const at = (k * WHOLE) / n; if (at > u0 + 1e-9 && at < u1 - 1e-9) out.push(edgePoint(shape, (s * k) / n)); }
  if (u1 - u0 < WHOLE - 1e-9) out.push(edgePoint(shape, (s * u1) / WHOLE));
  return out;
}

/** The petals on a slice, one for each 24th, so an eighth carries three and a half carries twelve. */
export function petals(shape, u0, u1, side = 1) {
  const out = [];
  for (let u = Math.round(u0); u < Math.round(u1); u++) {
    if (shape === 'bar') {
      const w = BAR.w / WHOLE; const x = side === 0 ? -BAR.w / 2 + (u + 0.5) * w : BAR.w / 2 - (u + 0.5) * w;
      out.push([[x, -44], [x + w * 0.36, -10], [x, 44], [x - w * 0.36, -10]]);
    } else {
      const s = side === 0 ? -1 : 1; const at = (k, t) => edgePoint(shape, (s * t) / WHOLE).map((v) => v * k);
      out.push([at(0.4, u + 0.5), at(0.68, u + 0.14), at(0.9, u + 0.5), at(0.68, u + 0.86)]);
    }
  }
  return out;
}

export function area(poly) {
  let s = 0;
  poly.forEach(([x, y], i) => { const [X, Y] = poly[(i + 1) % poly.length]; s += x * Y - X * y; });
  return Math.abs(s) / 2;
}
