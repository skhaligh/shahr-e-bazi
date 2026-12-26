// The free workshop: lay loose tiles or draw with a finger, and watch every mirror do the same.
import { ICON, HAND, GLAZE, svg, looseArt, itemArt, pieceArt, copies, mirrorLines, LOOSE_SIZE, backdrop } from './art.js';
import { WORK_SHAPES, COLOURS, MIRRORS, GALLERY_MAX, PIECE_MAX, STROKE_MAX } from './save.js';
import { button, make, animate, sparkle, timers } from './ui.js';
import { STARS } from './building.js';

const SVG = 'http://www.w3.org/2000/svg';
const LABEL = { star: 'ستاره', cross: 'چلیپا', kite: 'لوزی', tri: 'سه‌گوش', boteh: 'بته‌جقه', disc: 'گِرد', t: 'فیروزه‌ای', c: 'لاجوردی', s: 'زعفرانی', w: 'سفید' };
const FA = { 1: '۱', 2: '۲', 4: '۴', 8: '۸' };
const copy = (piece) => JSON.parse(JSON.stringify(piece));

export function workshopScreen(app) {
  const { data, sound } = app; const time = timers(); const el = make('div', 'screen workshop');
  let piece = data.draft; let tool = 'star'; let colour = 't'; let size = 2; let swept = null;
  const pens = new Map(); // pointerId → what that finger is laying
  const board = make('div', 'board'); const layer = make('div', 'layer'); const left = make('div', 'tools'); const right = make('div', 'tools');
  let geo = null; let master = null; let hand = null;
  const store = () => { data.draft = piece; app.save.write(); };

  // ---------- the board ----------
  function draw() {
    board.innerHTML = svg('-500 -500 1000 1000', `${pieceArt(piece, 'wk')}<g class="lines" stroke="#C98A14" stroke-width="3.5" stroke-dasharray="2 13" stroke-linecap="round" opacity=".75">${mirrorLines(piece.mirrors)}</g>`);
    master = board.querySelector('#wk');
  }
  /** An SVG node for one item; the copies follow it by themselves. */
  function node(it) { const g = document.createElementNS(SVG, 'g'); g.innerHTML = itemArt(it); return g; }
  function local(e) { const r = board.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1000 - 500, ((e.clientY - r.top) / r.height) * 1000 - 500]; }
  const inside = (x, y) => Math.abs(x) < 490 && Math.abs(y) < 490;
  const outward = (x, y) => (Math.hypot(x, y) < 26 ? 0 : (Math.atan2(x, -y) * 180) / Math.PI);

  function begin(p, x, y) {
    if (piece.items.length + pens.size > PIECE_MAX) { wobble(board); p.full = true; return; }
    p.item = tool === 'brush' ? { k: 'b', c: colour, s: size, p: [x, y, x + 0.1, y] } : { k: 't', m: tool, c: colour, x, y, r: outward(x, y), s: size };
    p.node = node(p.item); master.appendChild(p.node); swept = null;
  }
  function down(e) {
    stopHint(); if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (el.querySelector('.gallery')) return;
    const b = e.target.closest ? e.target.closest('[data-tool]') : null; const onBoard = e.target.closest && e.target.closest('.board');
    if (!b && !onBoard) return;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer in a test */ }
    const p = { item: null, node: null, x: 0, y: 0 }; pens.set(e.pointerId, p);
    if (b) { tool = b.dataset.tool; sound.clack(0, 0.15); show(); return; } // it can be dragged straight onto the board
    const [x, y] = local(e); begin(p, x, y); if (tool !== 'brush') sound.lift();
  }
  function move(e) {
    const p = pens.get(e.pointerId); if (!p || p.full) return; const [x, y] = local(e);
    if (!p.item) { if (inside(x, y)) begin(p, x, y); return; }
    if (p.item.k === 'b') {
      const q = p.item.p; const n = q.length; if (Math.hypot(x - q[n - 2], y - q[n - 1]) < 9 || n >= STROKE_MAX * 2) return;
      q.push(clip(x), clip(y)); p.node.firstChild.setAttribute('points', q.map((v) => Math.round(v * 10) / 10).join(' ')); return;
    }
    p.item.x = clip(x); p.item.y = clip(y); p.item.r = outward(x, y); p.item.off = !inside(x, y);
    p.node.firstChild.setAttribute('transform', `translate(${p.item.x} ${p.item.y}) rotate(${p.item.r}) scale(${LOOSE_SIZE[p.item.s]})`); p.node.style.opacity = p.item.off ? '.25' : '';
  }
  const clip = (v) => Math.max(-600, Math.min(600, v));
  function up(e) {
    const p = pens.get(e.pointerId); if (!p) return; pens.delete(e.pointerId); if (!p.item) return;
    // A tile let go outside the board is taken away again.
    if (p.item.off) { p.node.remove(); sound.back(); return; }
    delete p.item.off; const it = p.item; const r1 = (v) => Math.round(v * 10) / 10;
    if (it.k === 't') { it.x = r1(it.x); it.y = r1(it.y); it.r = r1(it.r); sound.clack(); } else it.p = it.p.map(r1);
    piece.items.push(it); store();
    const n = Math.min(9, Math.round(Math.hypot(it.k === 't' ? it.x : it.p[0], it.k === 't' ? it.y : it.p[1]) / 60)); for (let i = 0; i < Math.min(4, piece.mirrors); i++) sound.pluck(n + i * 2, i * 0.07, 0.14);
  }
  const wobble = (x) => animate(x, [{ transform: 'rotate(0)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'rotate(0)' }], { duration: 260 });

  // ---------- tools ----------
  const tools = {};
  const add = (id, label, html, fn, cls = '') => { const b = button('tool ' + cls, label, html, fn || (() => {})); tools[id] = b; return b; };
  const loose = (m, c) => svg('-50 -50 100 100', looseArt(m, c));
  WORK_SHAPES.forEach((m) => { add(m, LABEL[m], loose(m, colour)).dataset.tool = m; });
  add('brush', 'قلم‌مو', ICON.brush).dataset.tool = 'brush';
  add('size', 'اندازه', '', () => { size = (size % 3) + 1; sound.pluck(6 - size * 2); show(); });
  COLOURS.forEach((c) => { const b = add('col-' + c, LABEL[c], '', () => { colour = c; sound.clack(0, 0.15); show(); }, 'colour'); b.style.setProperty('--c', GLAZE[c].base); });
  MIRRORS.forEach((n) => add('mir-' + n, `${FA[n]} آینه`, svg('-50 -50 100 100', `<circle r="44" fill="#F1E3C0" stroke="#152357" stroke-width="5"/>${Array.from({ length: n }, (_, i) => `<path d="M0 -42V42" transform="rotate(${(180 / n) * i})" stroke="#152357" stroke-width="${n > 4 ? 4 : 6}"/>`).join('')}`), () => { piece.mirrors = n; store(); draw(); [0, 1, 2].forEach((i) => sound.pluck(MIRRORS.indexOf(n) + i * 2, i * 0.08)); show(); }));
  add('undo', 'برگرد', ICON.undo, () => { if (!piece.items.length && swept) { piece.items = swept; swept = null; } else if (piece.items.length) piece.items.pop(); else { wobble(board); return; } sound.back(); store(); draw(); });
  add('clear', 'کاشی تازه', ICON.clear, () => { if (!piece.items.length) { wobble(board); return; } swept = piece.items; piece = { mirrors: piece.mirrors, items: [] }; sound.clack(); store(); draw(); });
  add('frame', 'در قاب بگذار', ICON.frame, keep);
  add('gallery', 'نمایشگاه', ICON.gallery, () => { sound.pluck(3); gallery(); });
  const ORDER = ['star', 'cross', 'kite', 'tri', 'boteh', 'disc', 'brush', 'size', 'undo', 'clear', 'col-t', 'col-c', 'col-s', 'col-w', 'frame', 'mir-1', 'mir-2', 'mir-4', 'mir-8', 'gallery'];
  const RIGHT = ['mir-1', 'mir-2', 'mir-4', 'mir-8', 'undo', 'clear', 'frame', 'gallery'];
  function show() {
    WORK_SHAPES.concat('brush').forEach((m) => { tools[m].classList.toggle('on', tool === m); if (m !== 'brush') tools[m].innerHTML = loose(m, colour); });
    COLOURS.forEach((c) => tools['col-' + c].classList.toggle('on', c === colour)); MIRRORS.forEach((n) => tools['mir-' + n].classList.toggle('on', n === piece.mirrors));
    tools.size.innerHTML = svg('0 0 64 64', [1, 2, 3].map((s) => `<circle cx="${[10, 26, 48][s - 1]}" cy="${[42, 39, 34][s - 1]}" r="${[6, 9, 14][s - 1]}" fill="${s === size ? GLAZE[colour].base : '#D9CDB0'}" stroke="#152357" stroke-width="${s === size ? 5 : 2.5}"/>`).join(''));
  }

  // ---------- the gallery ----------
  function keep() {
    if (!piece.items.length) { wobble(board); return; }
    const last = data.gallery[data.gallery.length - 1];
    if (last && JSON.stringify(last) === JSON.stringify(piece)) { gallery(); return; }
    if (data.gallery.length >= GALLERY_MAX) { sound.back(); gallery(); return; }
    data.gallery.push(copy(piece)); store(); sound.done();
    const r = board.getBoundingClientRect(); const o = el.getBoundingClientRect(); sparkle(layer, r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, { count: 16, reach: r.width * 0.45, starSvg: STARS });
    animate(board, [{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 420 });
    animate(tools.gallery, [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 500, delay: 350 });
  }
  function gallery() {
    const old = el.querySelector('.gallery'); if (old) old.remove();
    const g = make('div', 'gallery'); const shelf = make('div', 'shelf'); g.appendChild(shelf);
    const W = el.clientWidth; const H = el.clientHeight; const land = W > H; const inX = land ? 84 : 34; const top = land ? 16 : 92; const cols = land ? 8 : 4; const gap = 14;
    const rows = GALLERY_MAX / cols; const s = Math.min((W - inX * 2 - gap * (cols - 1)) / cols, (H - top - 20 - gap * (rows - 1)) / rows);
    shelf.style.cssText = `top:${top}px;grid-template-columns:repeat(${cols},${s}px);grid-auto-rows:${s}px;grid-gap:${gap}px`;
    for (let i = 0; i < GALLERY_MAX; i++) { const p = data.gallery[i]; shelf.appendChild(p ? button('piece', `کار ${i + 1}`, svg('-500 -500 1000 1000', pieceArt(p, 'g' + i)), () => { sound.pluck(4); look(g, i); }) : make('div', 'piece empty')); }
    const keys = make('div', 'keys'); keys.appendChild(button('key', 'برگرد', ICON.brush, () => { sound.pluck(0); g.remove(); })); g.appendChild(keys); el.appendChild(g);
  }
  function look(g, i) {
    const W = el.clientWidth; const H = el.clientHeight; const s = Math.min(W - 60, H - 130, 620); const v = make('div', 'look'); const p = data.gallery[i];
    const pic = make('div', 'piece', svg('-500 -500 1000 1000', pieceArt(p, 'big'))); pic.style.cssText = `width:${s}px;height:${s}px;left:${(W - s) / 2}px;top:${(H - s - 100) / 2}px`;
    const acts = make('div', 'acts'); acts.style.cssText = `left:0;width:100%;top:${(H - s - 100) / 2 + s + 18}px`;
    const first = [button('tool', 'برگرد', ICON.gallery, () => v.remove()), button('tool', 'ادامه بده', ICON.brush, () => { piece = copy(p); swept = null; store(); draw(); show(); g.remove(); sound.pluck(5); }), button('tool', 'بردار', ICON.bin, () => { sound.back(); wobble(pic); put(second); })];
    // Taking a piece down asks once more.
    const second = [button('tool', 'نه، بماند', ICON.undo, () => { sound.pluck(3); put(first); }), button('tool warn', 'بله، بردار', ICON.bin, () => { data.gallery.splice(i, 1); store(); sound.clack(); gallery(); })];
    const put = (list) => { acts.textContent = ''; list.forEach((b) => acts.appendChild(b)); };
    put(first); v.append(pic, acts); g.appendChild(v);
  }

  // ---------- layout ----------
  const keys = make('div', 'keys');
  keys.appendChild(button('key', 'به ساختمان برگرد', ICON.wall, () => { sound.pluck(0); app.go('home'); })); keys.appendChild(app.muteButton());
  const back = make('div', 'back'); el.append(back, board, left, right, keys, layer);
  function resize() {
    const W = el.clientWidth; const H = el.clientHeight; const land = W > H; el.classList.toggle('land', land); stopHint();
    const gap = 8; const old = el.querySelector('.gallery'); if (old) gallery();
    const fill = (box, ids, cols, t) => { box.textContent = ''; ids.forEach((id) => { const b = tools[id]; b.style.width = b.style.height = t + 'px'; box.appendChild(b); }); box.style.gridTemplateColumns = `repeat(${cols}, ${t}px)`; box.style.gridGap = gap + 'px'; box.style.width = cols * (t + gap) - gap + 'px'; };
    let s; let x; let y;
    if (land) {
      const L = ORDER.filter((id) => RIGHT.indexOf(id) < 0); const short = H < 560; const lc = short ? 3 : 2; const rc = short ? 2 : 1;
      const fit = (n, c) => Math.min(92, Math.floor((H - 28 - gap * (Math.ceil(n / c) - 1)) / Math.ceil(n / c))); const lt = Math.min(fit(L.length, lc), short ? 66 : 84); const rt = Math.min(fit(RIGHT.length, rc), short ? 66 : 84);
      fill(left, L, lc, lt); fill(right, RIGHT, rc, rt); const lw = lc * (lt + gap) + 14; const rw = rc * (rt + gap) + 84;
      s = Math.min(H - 24, W - lw - rw - 16); x = lw + (W - lw - rw - s) / 2; y = (H - s) / 2;
      const place = (box, bx, n, t) => { box.style.left = bx + 'px'; box.style.top = (H - (n * (t + gap) - gap)) / 2 + 'px'; }; place(left, 14, Math.ceil(L.length / lc), lt); place(right, W - 84 - rc * (rt + gap) + gap, Math.ceil(RIGHT.length / rc), rt); right.style.display = '';
    } else {
      const cols = W < 640 ? 5 : 10; const n = Math.ceil(ORDER.length / cols); const t = Math.min(84, Math.floor((W - 24 - gap * (cols - 1)) / cols));
      fill(left, ORDER, cols, t); right.style.display = 'none'; const th = n * (t + gap) - gap;
      s = Math.min(W - 68, H - 86 - th - 30); x = (W - s) / 2; const free = H - 86 - s - th - 12; y = 86 + free / 3; left.style.left = (W - (cols * (t + gap) - gap)) / 2 + 'px'; left.style.top = y + s + free / 3 + 6 + 'px';
    }
    back.innerHTML = backdrop(W, H); geo = { x, y, s }; board.style.left = x + 'px'; board.style.top = y + 'px'; board.style.width = board.style.height = s + 'px';
  }

  // ---------- the hand that shows the first move ----------
  function stopHint() { if (hand) { hand.h.remove(); if (hand.g) hand.g.remove(); cancelAnimationFrame(hand.id); hand = null; } }
  function showHint() {
    if (pens.size || piece.items.length || !geo || el.querySelector('.gallery')) return; stopHint();
    const o = el.getBoundingClientRect(); const b = tools.star.getBoundingClientRect(); const from = [b.left - o.left + b.width / 2, b.top - o.top + b.height / 2]; const to = [geo.x + geo.s * 0.66, geo.y + geo.s * 0.3];
    const h = make('div', 'fly'); h.appendChild(make('div', 'hand', HAND)); layer.appendChild(h); const it = { k: 't', m: 'star', c: colour, x: 0, y: 0, r: 0, s: 2 }; const g = node(it); g.style.opacity = '0'; master.appendChild(g);
    const t0 = performance.now(); hand = { h, g, id: 0 };
    const step = (now) => {
      if (!hand) return; const t = (now - t0) / 1000; if (t > 4.6) { stopHint(); return; }
      const k = Math.max(0, Math.min(1, (t - 0.4) / 1.3)); const e = k * k * (3 - 2 * k); const turn = Math.max(0, t - 1.8) * 1.1;
      const x = from[0] + (to[0] - from[0]) * e + Math.sin(turn) * geo.s * 0.1; const y = from[1] + (to[1] - from[1]) * e + (1 - Math.cos(turn)) * geo.s * 0.1;
      h.style.transform = `translate(${x}px,${y}px)`; const X = ((x - geo.x) / geo.s) * 1000 - 500; const Y = ((y - geo.y) / geo.s) * 1000 - 500;
      if (inside(X, Y)) { g.style.opacity = '.85'; g.firstChild.setAttribute('transform', `translate(${X} ${Y}) rotate(${outward(X, Y)}) scale(${LOOSE_SIZE[2]})`); }
      hand.id = requestAnimationFrame(step);
    };
    hand.id = requestAnimationFrame(step);
  }
  [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]].forEach(([t, fn]) => el.addEventListener(t, fn));
  draw(); show();
  return { el, resize, enter: () => { time.after(900, showHint); }, leave: () => { time.clear(); stopHint(); store(); } };
}
