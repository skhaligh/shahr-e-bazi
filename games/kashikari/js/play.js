// Laying one panel. Every finger is followed on its own, by its pointerId, so two children can drag at once.
import * as R from './rules.js';
import { ICON, BIRD, HAND, svg, fa, panelArt, panelPlan, pairCell, tileArt, loneTile, partSvg, partArt, wholePlan, wholeArt, backdrop } from './art.js';
import { slice, WHOLE } from './shapes.js';
import { button, make, animate, sparkle, timers, calm } from './ui.js';
import { STARS } from './building.js';

const SVG = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function playScreen(app, level) {
  const { sound } = app; const time = timers();
  const el = make('div', 'screen play'); const sides = level.duo ? app.data.sides.slice() : null;
  const whole = level.kind === 'whole'; const pairs = level.kind === 'pair';
  const mySides = level.duo ? [0, 1] : [1];
  let game = null; let over = false; let geo = null; let misses = 0;
  const drags = new Map();           // pointerId → the piece it holds
  const picked = [null, null];       // a tile chosen with a tap, for each side
  let quiet = 0;                     // time since the last touch, for the hint

  const panel = make('div', 'panel'); const layer = make('div', 'layer'); const perch = make('div', 'perch', BIRD);
  const sum = level.show ? make('div', 'sum') : null;
  const trays = [0, 1].map((s) => (mySides.indexOf(s) < 0 ? null : make('div', 'tray' + (sides ? ' ' + sides[s] : ''))));
  const keys = make('div', 'keys');
  keys.appendChild(button('key', 'به دیوار برگرد', ICON.wall, () => { sound.pluck(0); app.go('wall', { wall: level.wall }); }));
  keys.appendChild(app.muteButton());
  keys.appendChild(button('key', 'نشانم بده', ICON.hint, () => { sound.chirp(); showHint(); }));
  const back = make('div', 'back'); el.append(back, panel, perch); if (sum) el.appendChild(sum); trays.forEach((t) => t && el.appendChild(t)); el.append(keys, layer);

  // ---------- what the board looks like ----------
  /** The tile in each square of the drawing. */
  function drawn() {
    if (!pairs) return game.have;
    const out = Array(level.cols * level.rows).fill(null);
    [0, 1].forEach((s) => game.have[s].forEach((t, i) => { out[pairCell(level, s, i)] = t; }));
    return out;
  }
  function drawPanel() {
    if (whole) panel.innerHTML = svg(geo.box.join(' '), wholeArt(level.shape, [[], []], false) + '<g class="parts"></g><g class="ghosts"></g>');
    else panel.innerHTML = svg(geo.box.join(' '), panelArt(level, drawn(), { tall: geo.tall }));
    if (whole) drawParts();
    drawSum();
  }
  function drawParts() {
    const g = panel.querySelector('.parts');
    g.innerHTML = [0, 1].map((side) => { let at = 0; return game.laid[side].map((p, i) => { const s = `<g class="part" data-side="${side}" data-n="${i}">${partArt(level.shape, at, p.u, side, level.show)}</g>`; at += p.u; return s; }).join(''); }).join('');
  }
  const cellEl = (i) => panel.querySelector(`.cell[data-i="${i}"]`);
  function setCell(i, tile) { const c = cellEl(i); if (!c) return; c.querySelector('.in').innerHTML = tileArt(tile); c.classList.remove('pit', 'may', 'glow', 'near'); c.classList.add('laid'); }
  function flash(list) { list.forEach((i) => { const c = cellEl(i); if (!c) return; c.classList.remove('flash'); void c.getBoundingClientRect(); c.classList.add('flash'); }); }

  const frac = (a, b) => `<span class="fr"><b>${fa(a)}</b><b>${fa(b)}</b></span>`;
  function drawSum() {
    if (!sum) return;
    const parts = game.laid[0].concat(game.laid[1].slice().reverse()); const total = R.filled(game); const full = total === WHOLE;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a); const g = gcd(total, WHOLE);
    const soFar = full ? `<span class="so-far">= ${fa(1)}</span>` : parts.length > 1 ? `<span class="so-far">= ${frac(total / g, WHOLE / g)}</span>` : '';
    sum.innerHTML = `<div class="paper">${parts.map((p) => frac(R.PARTS[p.u][0], R.PARTS[p.u][1])).join('<span>+</span>')}${soFar}</div>`;
    sum.classList.toggle('full', full); sum.classList.toggle('tiny', el.clientWidth < 500 || el.clientHeight < 500);
  }

  // ---------- trays ----------
  /** The pockets of a tray: [{ id, count, w, h, html, tile | u }]. */
  function pockets(side) {
    if (whole) return game.trays[side].map((s) => { const p = partSvg(level.shape, s.u, level.show); return { id: s.u, u: s.u, count: s.count, w: p.w, h: p.h, up: p.up, html: p.html }; });
    const list = pairs ? game.hands[side].map((t, i) => ({ id: 'h' + i, tile: t, count: 1 })) : game.tray.map((s) => ({ id: s.key, tile: s.tile, count: s.count }));
    return list.map((s) => { const p = loneTile(s.tile); return { ...s, w: p.size, h: p.size, html: p.html }; });
  }
  /** Rows of pockets that fit in w × h, at the largest scale up to `most`. Pockets are never under 64 px where there is room. */
  function flow(items, w, h, most) {
    const gap = 12;
    for (let least = 64; least >= 48; least -= 4) {
      for (let k = most; k > 0.16; k *= 0.96) {
        const rows = []; let row = null; let wide = true;
        items.forEach((it) => {
          const sw = Math.max(least, it.w * k + gap); const sh = Math.max(least, it.h * k + gap); if (sw > w) wide = false;
          if (!row || row.w + sw > w) { row = { w: 0, h: 0, list: [] }; rows.push(row); }
          row.list.push({ x: row.w, w: sw, h: sh }); row.w += sw; row.h = Math.max(row.h, sh);
        });
        const tall = rows.reduce((s, r) => s + r.h, 0);
        if (!wide || tall > h) continue;
        const W = Math.max(...rows.map((r) => r.w)); const slots = []; let y = 0;
        rows.forEach((r) => { r.list.forEach((s) => slots.push({ x: s.x + (W - r.w) / 2, y, w: s.w, h: r.h })); y += r.h; });
        return { k, slots, w: W, h: tall };
      }
    }
    return { k: 0.2, slots: items.map((it, i) => ({ x: 0, y: i * 48, w: 48, h: 48 })), w: 48, h: items.length * 48 };
  }
  const inHand = (side, id) => { let n = 0; drags.forEach((d) => { if (d.side === side && d.item.id === id) n++; }); return n; };
  function drawTray(side) {
    const t = trays[side]; const f = geo.trays[side]; const items = pockets(side);
    t.innerHTML = '';
    items.forEach((it, i) => {
      const s = f.slots[i]; const p = make('div', 'pocket'); p.dataset.side = side; p.dataset.n = i;
      p.style.left = s.x + 'px'; p.style.top = s.y + 'px'; p.style.width = s.w + 'px'; p.style.height = s.h + 'px';
      const left = pairs ? 1 : it.count - inHand(side, it.id); const show = Math.min(3, left);
      for (let k = show - 1; k >= 0; k--) {
        const b = make('div', 'bit', it.html); const w = it.w * f.k; const h = it.h * f.k; const off = (k - (show - 1) / 2) * 5;
        b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.left = (s.w - w) / 2 + off + 'px'; b.style.top = (s.h - h) / 2 - off + 'px'; p.appendChild(b);
      }
      if (picked[side] === it.id && left > 0) p.classList.add('picked');
      t.appendChild(p);
    });
  }
  const drawTrays = () => mySides.forEach(drawTray);

  // ---------- places ----------
  function resize() {
    dropAll();
    const W = el.clientWidth; const H = el.clientHeight; const land = W > H; el.classList.toggle('land', land);
    const inX = land ? 84 : 34; const top = land ? 12 : 86; const small = H < 500; const foot = small ? 16 : 32; const pad = 14;
    const sumH = sum ? (small || W < 500 ? 50 : 66) : 0; const mode = level.duo ? (land || W >= 700 ? 'sides' : 'split') : level.kind === 'border' || !land ? 'under' : 'left';
    const tall = level.kind === 'border' && !land;
    const plan = whole ? wholePlan(level.shape) : panelPlan(level, tall); const [bx, by, bw, bh] = plan.box;
    const birdH = small || W < 500 ? 0 : 74; let k = 9; let area = null; const f = [null, null];
    // Twice: a tile in the tray should not be bigger than its place on the panel, which depends on the tray.
    for (let pass = 0; pass < 2; pass++) {
      const cap = Math.min(k, whole ? 1.1 : level.star ? 1.7 : 1.15);
      if (mode === 'sides') {
        const tw = clamp(W * 0.2, 136, 216);
        mySides.forEach((s) => { f[s] = flow(pockets(s), tw, H - (land ? 24 : 200) - pad * 2, cap); });
        const x = inX + Math.max(f[0].w, f[1].w) + pad * 2 + 16; area = { x, y: top + sumH, w: W - x * 2, h: H - top - sumH - foot };
        if (!land) { area.y = top; area.h = H - top - foot; }
      } else if (mode === 'split') {
        const tw = W / 2 - 8 - pad * 2; mySides.forEach((s) => { f[s] = flow(pockets(s), tw, H * 0.3, cap); });
        const th = Math.max(f[0].h, f[1].h) + pad * 2; area = { x: inX, y: top, w: W - inX * 2, h: H - top - th - foot - 14 };
      } else if (mode === 'under') {
        const list = pockets(1); const line = tall && list.length <= 5; // one row leaves an upright border more room
        f[1] = flow(list, (land ? W - inX * 2 : W - 20) - pad * 2, line ? Math.max(84, H * 0.12) : H * (land ? 0.32 : 0.27), cap);
        area = { x: inX, y: top, w: W - inX * 2, h: H - top - f[1].h - pad * 2 - foot - 16 };
      } else {
        f[1] = flow(pockets(1), (W - inX * 2) * 0.36, H - 24 - pad * 2, cap);
        const x = inX + f[1].w + pad * 2 - 40; area = { x, y: top + sumH, w: W - inX - x, h: H - top - sumH - foot };
      }
      k = Math.min(area.w / bw, (area.h - birdH - (sum && (mode !== 'sides' && mode !== 'left') ? sumH : 0)) / bh, whole ? 3 : 1.75);
    }
    const over0 = birdH + (sum ? sumH : 0); const pw = bw * k; const ph = bh * k;
    const px = area.x + (area.w - pw) / 2; const sumIn = sum && (mode === 'under' || mode === 'split' || (mode === 'sides' && !land));
    const lead = sumIn ? over0 : birdH; let py = area.y + lead + Math.max(0, (area.h - lead - ph) / 2);
    geo = { box: plan.box, cells: plan.cells || [], k, x: px - bx * k, y: py - by * k, px, py, pw, ph, tall, trays: f };
    panel.style.left = px + 'px'; panel.style.top = py + 'px'; panel.style.width = pw + 'px'; panel.style.height = ph + 'px';
    mySides.forEach((s) => {
      const w = f[s].w + pad * 2; const h = f[s].h + pad * 2; let x; let y;
      if (mode === 'sides') { x = s === 0 ? inX : W - inX - w; y = clamp(py + ph / 2 - h / 2, top, H - foot - h); }
      else if (mode === 'split') { x = (s === 0 ? W / 4 : (W * 3) / 4) - w / 2; y = H - foot - h; }
      else if (mode === 'under') { x = (W - w) / 2; const free = H - foot - (py + ph) - h; y = py + ph + 16 + Math.max(0, free - 16) / 2; }
      else { x = inX - 60; y = (H - h) / 2; }
      const t = trays[s]; t.style.left = x + 'px'; t.style.top = y + 'px'; t.style.width = w + 'px'; t.style.height = h + 'px'; t.style.padding = '0';
      geo.trays[s].x = x + pad; geo.trays[s].y = y + pad; f[s].slots.forEach((q) => { q.x += pad - 4; q.y += pad - 4; });
    });
    if (sum) { sum.style.left = px - 60 + 'px'; sum.style.width = pw + 120 + 'px'; sum.style.top = (sumIn ? py - lead : top) + 'px'; sum.style.height = sumH - 6 + 'px'; }
    perch.style.display = birdH ? '' : 'none'; perch.style.width = perch.style.height = '92px'; perch.style.top = py - 82 + 'px';
    back.innerHTML = backdrop(W, H); drawPanel(); drawTrays(); cues();
  }
  const toScreen = ([x, y]) => [geo.x + x * geo.k, geo.y + y * geo.k];
  const pocketMiddle = (side, id) => { const n = pockets(side).findIndex((p) => p.id === id); const t = trays[side].getBoundingClientRect(); const o = el.getBoundingClientRect(); const s = geo.trays[side].slots[n]; return [t.left - o.left + 4 + s.x + s.w / 2, t.top - o.top + 4 + s.y + s.h / 2]; };

  /** Where the next part of `side` lands: { x, y } on the screen, and how far it is turned. */
  function landing(side, u, from = null) {
    const at = from === null ? game.laid[side].reduce((s, p) => s + p.u, 0) : from;
    if (level.shape === 'bar') { const b = slice('bar', at, at + u, side); const [x, y] = toScreen([(b[0][0] + b[1][0]) / 2, 0]); return { x, y, turn: 0 }; }
    const turn = ((at + u / 2) / WHOLE) * 360 * (side === 0 ? -1 : 1); const up = partSvg(level.shape, u, false).up; const a = (turn * Math.PI) / 180;
    const [x, y] = toScreen([-up * Math.sin(a), up * Math.cos(a)]); return { x, y, turn };
  }

  /** Lights that say whose move it is, where, without a word. */
  function cues() {
    if (!pairs) { perch.style.left = geo.px + geo.pw * (whole ? 0.5 : 0.8) - 46 + 'px'; return; }
    panel.querySelectorAll('.cell').forEach((c) => c.classList.remove('ask', 'glow', 'may'));
    if (over) return;
    [0, 1].forEach((s) => {
      const w = R.waiting(game, s); const starts = R.canStart(game, s);
      if (w >= 0) { cellEl(pairCell(level, 1 - s, w)).classList.add('ask'); if (sides[s] === 'small') cellEl(pairCell(level, s, w)).classList.add('glow'); }
      if (starts) game.have[s].forEach((t, i) => { if (!t && !game.have[1 - s][i]) cellEl(pairCell(level, s, i)).classList.add('may'); });
      trays[s].classList.toggle('rest', w < 0 && !starts);
    });
    // The bird sits with the child who may start the next pair, or in the middle when both may.
    const a = R.canStart(game, 0); const b = R.canStart(game, 1);
    perch.style.left = geo.px + geo.pw * (a === b ? 0.5 : a ? 0.16 : 0.84) - 46 + 'px';
  }

  // ---------- carrying ----------
  function carry(side, item, x, y) {
    const f = make('div', 'fly'); const t = make('div', 'turn', item.html); const w = item.w * geo.k; const h = item.h * geo.k;
    t.style.width = w + 'px'; t.style.height = h + 'px'; t.style.left = -w / 2 + 'px'; t.style.top = -h / 2 + 'px';
    f.appendChild(t); layer.appendChild(f);
    const start = geo.trays[side].k / geo.k; t.style.transform = `scale(${start})`; f.style.transform = `translate(${x}px,${y}px)`;
    return { f, t, small: start };
  }
  const moveTo = (d, x, y) => { d.x = x; d.y = y; d.fly.f.style.transform = `translate(${x}px,${y}px)`; };
  const local = (e) => { const o = el.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top]; };

  function down(e) {
    quiet = 0; stopHint();
    if (over || drags.has(e.pointerId) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const hit = e.target.closest ? e.target : null; if (!hit || hit.closest('.keys')) return;
    const [x, y] = local(e); const pocket = hit.closest('.pocket');
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer in a test */ }
    if (pocket) {
      const side = +pocket.dataset.side; const item = pockets(side)[+pocket.dataset.n];
      if (!item || (!pairs && item.count - inHand(side, item.id) < 1)) return;
      const [cx, cy] = pocketMiddle(side, item.id);
      const d = { id: e.pointerId, side, item, sx: x, sy: y, cx, cy, moved: false, touch: e.pointerType === 'touch', fly: null, spot: null };
      drags.set(e.pointerId, d); return;
    }
    const part = hit.closest('.part');
    if (part && whole) {
      const side = +part.dataset.side; const n = +part.dataset.n;
      if (picked.every((p) => p === null) && game.laid[side][n] && !game.laid[side][n].fixed) { drags.set(e.pointerId, { id: e.pointerId, side, lift: n, sx: x, sy: y, moved: false, touch: e.pointerType === 'touch' }); return; }
    }
    tapPanel(x, y);
  }
  function begin(d, x, y) {
    if (d.lift !== undefined) {
      const part = game.laid[d.side][d.lift]; if (!part || !R.liftPart(game, d.side, d.lift)) { drags.delete(d.id); return; }
      d.item = pockets(d.side).find((p) => p.id === part.u); d.lift = undefined; d.cx = x; d.cy = y; d.sx = x; d.sy = y; drawParts(); drawSum();
    }
    d.moved = true; if (picked[d.side] !== null) picked[d.side] = null;
    d.fly = carry(d.side, d.item, d.cx, d.cy); void d.fly.t.getBoundingClientRect(); d.fly.t.style.transform = 'scale(1.06)';
    drawTray(d.side); sound.lift();
  }
  function move(e) {
    const d = drags.get(e.pointerId); if (!d) return;
    const [x, y] = local(e);
    if (!d.moved) { if (Math.hypot(x - d.sx, y - d.sy) < 8) return; begin(d, x, y); if (!drags.has(e.pointerId)) return; }
    // Under a finger the piece floats a little higher, so it can be seen.
    moveTo(d, d.cx + x - d.sx, d.cy + y - d.sy - (d.touch ? Math.min(34, 20 + d.item.h * geo.k * 0.15) : 0)); aim(d);
  }
  /** Which place is under the piece: lights it, and turns the piece to fit. */
  function aim(d) {
    if (whole) {
      const on = overWhole(d.x, d.y); const l = on ? landing(d.side, d.item.u) : null;
      if (on !== d.on) { d.on = on; d.fly.t.style.transform = `rotate(${on && level.shape !== 'bar' ? short(l.turn) : 0}deg) scale(${on ? 1 : 1.06})`; ghosts(); }
      return;
    }
    const spot = nearest(d.side, d.item.tile, d.x, d.y);
    if (spot === d.spot) return;
    if (d.spot !== null) { const c = cellEl(d.spot); if (c) c.classList.remove('near'); }
    d.spot = spot; if (spot !== null) cellEl(spot).classList.add('near');
    d.fly.t.style.transform = `rotate(${spot === null ? 0 : short(geo.cells[spot].turn)}deg) scale(${spot === null ? 1.06 : 1})`;
  }
  const short = (a) => { const v = ((a % 360) + 540) % 360 - 180; return v; };
  function overWhole(x, y) {
    const [bx, by, bw, bh] = geo.box; const [l, t] = toScreen([bx, by]); const m = 20;
    if (level.shape === 'bar') return x > l - m && x < l + bw * geo.k + m && y > t - m && y < t + bh * geo.k + m;
    const [cx, cy] = toScreen([0, 0]); return Math.hypot(x - cx, y - cy) < 142 * geo.k;
  }
  /** Pale outlines of where the held parts will land. */
  function ghosts() {
    const g = panel.querySelector('.ghosts'); if (!g) return; let out = '';
    drags.forEach((d) => {
      if (!d.on || !d.item) return;
      const at = game.laid[d.side].reduce((s, p) => s + p.u, 0); const fits = R.filled(game) + d.item.u <= WHOLE; const to = Math.min(WHOLE, at + d.item.u);
      out += `<g class="ghost"><polygon points="${slice(level.shape, at, to, d.side).map((p) => p.join(' ')).join(' ')}" fill="${fits ? '#FFF3B8' : '#E0713A'}" stroke="${fits ? '#fff' : '#8A2F0C'}" stroke-width="4" stroke-dasharray="${fits ? '' : '7 6'}"/></g>`;
    });
    g.innerHTML = out;
  }
  /** The empty place nearest to a point, among those this tile could go into by its shape, on the child's own half. */
  function nearest(side, tile, x, y) {
    let best = null; let far = 1; const board = drawn();
    geo.cells.forEach((c, i) => {
      if (board[i]) return;
      if (pairs && (i % level.cols < level.cols / 2 ? 0 : 1) !== side) return;
      if (level.star && level.places[i].want.m !== tile.m) return;
      const [cx, cy] = toScreen(c.hit); const reach = Math.max(c.size * geo.k * (level.star ? 1.15 : 0.78), 40); const d = Math.hypot(x - cx, y - cy) / reach;
      if (d < far) { far = d; best = i; }
    });
    return best;
  }
  function up(e) {
    const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId);
    if (!d.moved) {
      if (e.type === 'pointercancel') return;
      if (d.lift !== undefined) { takeOff(d.side, d.lift); return; }
      picked[d.side] = picked[d.side] === d.item.id ? null : d.item.id; sound.clack(0, 0.15); drawTray(d.side); return;
    }
    const [x, y] = local(e);
    if (e.type === 'pointercancel') { goHome(d, false); return; }
    if (whole) { d.on = false; ghosts(); if (overWhole(d.x, d.y) || overWhole(x, y)) lay(d); else goHome(d, false); return; }
    let spot = nearest(d.side, d.item.tile, d.x, d.y); if (spot === null) spot = nearest(d.side, d.item.tile, x, y);
    if (d.spot !== null) { const c = cellEl(d.spot); if (c) c.classList.remove('near'); }
    if (spot === null) goHome(d, false); else put(d, spot);
  }
  /** Back to the tray, with a wobble when it was a try. */
  function goHome(d, tried) {
    const { f, t, small } = d.fly; const items = pockets(d.side); const there = items.some((p) => p.id === d.item.id) ? d.item.id : items[0].id; const [x, y] = pocketMiddle(d.side, there);
    drags.set(d.fly, { side: d.side, item: d.item, fly: d.fly, home: true }); // still counts as out of the tray while it hops
    const go = () => { f.classList.add('home'); f.style.transform = `translate(${x}px,${y}px)`; t.style.transform = `scale(${small})`; };
    if (tried) { sound.back(); mood('puzzled', 900); animate(t, [{ transform: 'rotate(0)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(11deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(0)' }], { duration: 330 }); time.after(300, go); } else go();
    time.after(tried ? 660 : 360, () => { f.remove(); drags.delete(d.fly); if (!over) drawTray(d.side); });
  }
  function dropAll() { drags.forEach((d) => { if (d.fly) d.fly.f.remove(); }); drags.clear(); layer.textContent = ''; picked[0] = picked[1] = null; }

  /** A tile tried on a place, whether dragged or tapped there. */
  function put(d, spot) {
    let ok;
    if (pairs) { const c = spot % level.cols; const H = level.cols / 2; const r = Math.floor(spot / level.cols); const i = r * H + (d.side === 0 ? H - 1 - c : c - H); ok = R.putMirror(game, d.side, d.item.tile, i); d.pair = i; } else ok = R.putTile(game, d.item.id, spot);
    if (!ok) { goHome(d, true); miss(); return; }
    misses = 0; const c = geo.cells[spot]; const [x, y] = toScreen(c.hit);
    d.fly.f.classList.add('land'); d.fly.f.style.transform = `translate(${x}px,${y}px)`; d.fly.t.style.transform = `rotate(${short(c.turn)}deg) scale(1)`;
    picked[d.side] = null; if (pairs) drawTrays(); else drawTray(d.side);
    const ends = pairs ? R.pairsDone(game) : R.placesDone(game); if (ends) finish();
    time.after(130, () => {
      d.fly.f.remove(); setCell(spot, d.item.tile); sound.clack();
      animate(cellEl(spot).querySelector('.in'), [{ transform: 'scale(1.14)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 260 });
      if (pairs) {
        const other = pairCell(level, 1 - d.side, d.pair); const row = Math.floor(spot / level.cols);
        sound.pluck(row + (d.side ? 4 : 2));
        if (ok === 'pair') { flash([spot, other]); sound.pluck(row + 5, 0.1); sound.pluck(row + 7, 0.2); [spot, other].forEach((i) => { const [sx, sy] = toScreen(geo.cells[i].hit); sparkle(layer, sx, sy, { count: 6, reach: 60, starSvg: STARS }); }); }
        cues();
      } else { sound.pluck(note(spot)); flash(level.kind === 'mirror' ? twins(spot) : [spot]); }
    });
  }
  /** Each kind of tile has its own note, so a border is also a tune. */
  const notes = {}; let used = 0;
  if (level.kind === 'border') level.places.forEach((p, i) => { const k = R.key(p.want); if (!(k in notes)) notes[k] = p.want.n && level.places.length === new Set(level.places.map((q) => R.key(q.want))).size ? i : [0, 3, 5, 7, 2, 4, 6, 8][used++ % 8]; });
  const note = (i) => (level.kind === 'border' ? notes[R.key(level.places[i].want)] : level.star ? level.places[i].ring * 2 + 3 : 7 - Math.floor(i / level.cols));
  /** The laid places that mirror each other with this one. */
  function twins(spot) {
    if (level.star) { const { ring } = level.places[spot]; return level.places.map((p, i) => i).filter((i) => level.places[i].ring === ring && game.have[i]); }
    const moves = { v: ['leftRight'], h: ['upDown'], vh: ['leftRight', 'upDown', 'half'], r4: ['quarter', 'half', 'threeQuarter'] }[level.sym];
    const c = spot % level.cols; const r = Math.floor(spot / level.cols);
    return [spot].concat(moves.map((m) => { const [C, Q] = R.movedCell(c, r, level.cols, level.rows, R.MOVES[m]); return Q * level.cols + C; })).filter((i) => game.have[i]);
  }

  /** A part of a whole. It always closes up to the part before it. */
  function lay(d) {
    const l = landing(d.side, d.item.u);
    if (!R.layPart(game, d.side, d.item.u)) { goHome(d, true); miss(); return; }
    misses = 0; d.fly.f.classList.add('land'); d.fly.f.style.transform = `translate(${l.x}px,${l.y}px)`; d.fly.t.style.transform = `rotate(${short(l.turn)}deg) scale(1)`;
    picked[d.side] = null; drawTray(d.side); if (R.wholeDone(game)) finish();
    time.after(130, () => {
      d.fly.f.remove(); drawParts(); drawSum(); ghosts(); sound.clack(); sound.pluck(Math.round(R.filled(game) / 3));
      if (R.stuck(game)) time.after(700, () => { if (R.stuck(game) && !over) { sound.chirp(); mood('puzzled', 900); wiggle(); } });
    });
  }
  function wiggle() { panel.querySelectorAll('.part').forEach((p) => { const q = game.laid[+p.dataset.side][+p.dataset.n]; if (q && !q.fixed) animate(p, [{ transform: 'rotate(0)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-2.5deg)' }, { transform: 'rotate(0)' }], { duration: 260, iterations: 2 }); }); }
  function takeOff(side, n) {
    const part = game.laid[side][n]; if (!part) return;
    const at = game.laid[side].slice(0, n).reduce((s, p) => s + p.u, 0); const l = landing(side, part.u, at);
    if (!R.liftPart(game, side, n)) return;
    const item = pockets(side).find((p) => p.id === part.u); const fly = carry(side, item, l.x, l.y); fly.t.style.transform = `rotate(${short(l.turn)}deg)`; void fly.t.getBoundingClientRect();
    sound.lift(); drawParts(); drawSum(); goHome({ side, item, fly }, false);
  }
  /** A tap on the panel puts down the tile that was picked with a tap. */
  function tapPanel(x, y) {
    const [l, t] = [geo.px, geo.py]; if (x < l - 10 || y < t - 10 || x > l + geo.pw + 10 || y > t + geo.ph + 10) return;
    let side = 1; if (level.duo) { side = x < geo.px + geo.pw / 2 ? 0 : 1; if (picked[side] === null && whole) side = 1 - side; }
    if (picked[side] === null) { trays.forEach((q) => q && !drags.size && animate(q, [{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], { duration: 260 })); return; }
    const item = pockets(side).find((p) => p.id === picked[side]); if (!item) { picked[side] = null; return; }
    const spot = whole ? 0 : nearest(side, item.tile, x, y); if (spot === null || (whole && !overWhole(x, y))) return;
    const [cx, cy] = pocketMiddle(side, item.id); const d = { side, item, x: cx, y: cy, spot: null, fly: carry(side, item, cx, cy) };
    void d.fly.t.getBoundingClientRect(); if (whole) lay(d); else put(d, spot);
  }

  // ---------- help ----------
  let moodId = 0;
  function mood(cls, ms) { perch.classList.remove('happy', 'puzzled'); perch.classList.add(cls); time.stop(moodId); moodId = time.after(ms, () => perch.classList.remove(cls)); }
  function miss() { misses++; if (misses >= 2) { misses = 0; time.after(900, () => { if (!drags.size) showHint(); }); } }
  let hands = [];
  function stopHint() { hands.forEach((h) => h.remove()); hands = []; }
  /** A ghost hand carries a tile from the tray to where it could go. */
  function showHint() {
    if (over || !geo) return; stopHint();
    if (whole) {
      const off = R.nextLift(game);
      if (off) { const at = game.laid[off.side].slice(0, off.i).reduce((s, p) => s + p.u, 0); const u = game.laid[off.side][off.i].u; const l = landing(off.side, u, at); wiggle(); guide(null, off.side, [l.x, l.y], pocketMiddle(off.side, u), 0, 0); return; }
      const n = R.nextPart(game); if (!n) return; const l = landing(n.side, n.u); guide(pockets(n.side).find((p) => p.id === n.u), n.side, pocketMiddle(n.side, n.u), [l.x, l.y], short(l.turn), 0); return;
    }
    if (pairs) {
      // Show the whole exchange: one lays, the other lays its mirror image.
      const moves = [0, 1].map((s) => R.nextMirror(game, s)); const answers = moves.findIndex((m) => m && !m.start);
      const show = (s, m, wait) => { const n = game.hands[s].findIndex((t) => R.same(t, m.tile)); const item = n >= 0 ? pockets(s)[n] : { ...pockets(s)[0], tile: m.tile, html: loneTile(m.tile).html }; const c = geo.cells[pairCell(level, s, m.place)]; guide(item, s, pocketMiddle(s, n >= 0 ? item.id : 'h0'), toScreen(c.hit), 0, wait); };
      if (answers >= 0) { show(answers, moves[answers], 0); return; }
      const s = moves[0] ? 0 : 1; if (!moves[s]) return;
      show(s, moves[s], 0); if (!app.data.done.d1) show(1 - s, { place: moves[s].place, tile: R.mirror(moves[s].tile) }, 1500); return;
    }
    const n = R.nextTile(game); if (!n) return; const c = geo.cells[n.place];
    guide(pockets(1).find((p) => p.id === n.key), 1, pocketMiddle(1, n.key), toScreen(c.hit), short(c.turn), 0);
    if (level.kind === 'mirror') { const more = twins(n.place); flash(more); }
  }
  function guide(item, side, from, to, turn, wait) {
    const h = make('div', 'fly'); h.style.opacity = '0';
    if (item) { const w = item.w * geo.k; const hh = item.h * geo.k; const t = make('div', 'turn', item.html); t.style.cssText = `width:${w}px;height:${hh}px;left:${-w / 2}px;top:${-hh / 2}px;opacity:.8`; h.appendChild(t); animate(t, [{ transform: `scale(${geo.trays[side].k / geo.k})` }, { transform: `scale(${geo.trays[side].k / geo.k})`, offset: 0.2 }, { transform: `rotate(${turn}deg) scale(1)`, offset: 0.65 }, { transform: `rotate(${turn}deg) scale(1)` }], { duration: 1900, iterations: 2, delay: wait, fill: 'both' }); }
    h.appendChild(make('div', 'hand', HAND)); layer.appendChild(h); hands.push(h);
    const at = ([x, y]) => `translate(${x}px,${y}px)`;
    const a = animate(h, [{ transform: at(from), opacity: 0 }, { transform: at(from), opacity: 1, offset: 0.12 }, { transform: at(from), opacity: 1, offset: 0.22, easing: 'ease-in-out' }, { transform: at(to), opacity: 1, offset: 0.68 }, { transform: at(to), opacity: 1, offset: 0.88 }, { transform: at(to), opacity: 0 }], { duration: 1900, iterations: 2, delay: wait, fill: 'both' });
    const end = () => { h.remove(); hands = hands.filter((x) => x !== h); }; if (a) a.onfinish = end; else { h.style.opacity = '1'; h.style.transform = at(to); time.after(1500, end); }
  }
  function idle() { quiet += 1; if (quiet >= 13 && !over && !drags.size && !document.hidden) { quiet = 0; showHint(); } time.after(1000, idle); }

  // ---------- the end ----------
  function finish() {
    over = true; stopHint(); const { data } = app.save;
    data.done[level.id] = 1;
    if (whole) data.wall[level.id] = game.laid.map((l) => l.map((p) => p.u));
    if (pairs) data.wall[level.id] = game.have[0].map((t) => level.palette.findIndex((p) => R.same(p, t)));
    app.save.write();
    // Anything still in another hand goes back.
    [...drags.keys()].forEach((k) => { const d = drags.get(k); if (d.home) return; drags.delete(k); if (d.fly) goHome(d, false); });
    time.after(420, () => { celebrate(); });
  }
  function celebrate() {
    if (pairs) cues(); trays.forEach((t) => { if (t) { t.classList.remove('rest'); animate(t, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }); } });
    mood('happy', 6000); let ms = 1500;
    const bounce = (i, wait) => time.after(wait, () => { flash([i]); const c = cellEl(i); animate(c.querySelector('.in'), [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 320 }); });
    if (level.kind === 'border') { level.places.forEach((p, i) => { bounce(i, i * 230); sound.pluck(note(i), i * 0.23, 0.2); }); ms = level.places.length * 230 + 500; }
    else if (whole) {
      sound.done(); [...panel.querySelectorAll('.part')].forEach((p, i) => time.after(i * 90, () => animate(p, [{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 420 })));
      if (sum) { animate(sum, [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1.1)' }], { duration: 600, fill: 'forwards' }); ms = 2300; }
    } else {
      sound.done(); const [bx, by, bw, bh] = geo.box; const m = [bx + bw / 2, by + bh / 2];
      geo.cells.forEach((c, i) => bounce(i, Math.hypot(c.hit[0] - m[0], c.hit[1] - m[1]) * 2)); ms = 1700;
    }
    const [x, y] = [geo.px + geo.pw / 2, geo.py + geo.ph / 2]; const reach = Math.min(geo.pw, 420);
    sparkle(layer, x, y, { count: calm() ? 4 : 18, reach: reach * 0.7, starSvg: STARS }); time.after(450, () => { sparkle(layer, x - reach * 0.4, y, { count: 9, reach: reach * 0.4, starSvg: STARS }); sparkle(layer, x + reach * 0.4, y, { count: 9, reach: reach * 0.4, starSvg: STARS }); });
    time.after(ms, () => app.go('wall', { wall: level.wall, just: level.id }));
  }

  const wire = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]];
  wire.forEach(([t, fn]) => el.addEventListener(t, fn));
  game = whole ? R.newWhole(level, sides) : pairs ? R.newPairs(level, sides) : R.newPlaces(level);
  return {
    el, resize,
    enter() {
      // The first panel of each kind begins with the hand; later ones only when nobody has touched it for a while.
      const first = !app.data.done[level.wall === 'two' ? (pairs ? 'd1' : 'd2') : level.id.charAt(0) + '1'];
      if (first) time.after(900, () => { if (!drags.size) showHint(); });
      time.after(1000, idle);
    },
    leave() { time.clear(); drags.clear(); stopHint(); },
  };
}
