// The building: its front with five arches, and one wall of twelve panels.
import { WALLS, findWall, findLevel } from './levels.js';
import { ICON, BIRD, GLAZE, svg, thumb, tileArt, partArt, wholeBack, pitInCell, looseArt, fa, pieceArt, ARCH } from './art.js';
import { button, make, animate, sparkle, timers } from './ui.js';
import { khatam } from './shapes.js';

export const NAMES = { border: 'الگو', mirror: 'آینه', two: 'دو نفره', whole: 'کسر', workshop: 'کارگاه' };
const P = (p, fill, more = '') => `<polygon points="${p.map((v) => v.map((x) => Math.round(x * 10) / 10).join(' ')).join(' ')}" fill="${fill}" ${more}/>`;
export const STARS = ['s', 't', 'w', 'c'].map((c) => svg('-50 -50 100 100', P(khatam(46), GLAZE[c].base, 'stroke="#152357" stroke-width="5" stroke-linejoin="round"')));

/** The twelve places round an arch, from the bottom right, over the top, down to the bottom left. */
function around(cols, rows) {
  const out = []; const side = rows - 1;
  for (let i = 0; i < side; i++) out.push([cols - 1, rows - 1 - i]);
  for (let i = 0; i < cols; i++) out.push([cols - 1 - i, 0]);
  for (let i = 0; i < side; i++) out.push([0, 1 + i]);
  return out;
}

const bird = (x, y, s, flip, body) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${BIRD.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/#17A59F/g, body)}</g>`;
const PICTURE = {
  border: () => `${[0, 1, 2, 3].map((i) => `<g transform="translate(100 ${100 + i * 36}) scale(.33)">${i < 3 ? tileArt({ m: i % 2 ? 'cross' : 'star', a: i % 2 ? 's' : 't', b: i % 2 ? 'c' : 'w' }) : pitInCell(null)}</g>`).join('')}`,
  mirror: () => {
    const half = khatam(40).filter(([x]) => x <= 0.01); const right = half.map(([x, y]) => [-x, y]);
    return `<g transform="translate(100 155)">${P([[0, -40], ...half.filter(([x]) => x < -0.01), [0, 40]].sort((a, b) => Math.atan2(a[0], a[1]) - Math.atan2(b[0], b[1])), GLAZE.s.base, 'stroke="#FCF6E8" stroke-width="2.5" stroke-linejoin="round"')}${P(right.sort((a, b) => Math.atan2(a[0], a[1]) - Math.atan2(b[0], b[1])), 'none', 'stroke="#FCF6E8" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"')}<path d="M0 -58V58" stroke="#FFD25E" stroke-width="5" stroke-linecap="round"/></g>`;
  },
  two: () => `<g transform="translate(100 128) scale(.5)">${tileArt({ m: 'star', a: 's', b: 'c' })}</g>${bird(56, 168, 0.44, false, '#17A59F')}${bird(144, 168, 0.44, true, '#F08A3C')}`,
  whole: () => `<g transform="translate(100 158) scale(.33)">${wholeBack('circle')}${partArt('circle', 0, 12, 1, false)}${partArt('circle', 12, 6, 1, false)}<g transform="translate(-26 -26)">${partArt('circle', 18, 6, 1, false).replace(/#17A59F/g, '#F3A61C')}</g></g>`,
  workshop: () => `<g transform="translate(100 156)">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g transform="rotate(${i * 45}) translate(0 -27) scale(.3)">${looseArt('kite', i % 2 ? 't' : 's')}</g>`).join('')}<g transform="scale(.3)">${looseArt('star', 'w')}</g></g>`,
};

function portal(id, pics) {
  const spots = around(4, 5).map(([c, r], i) => {
    const x = c * 50; const y = r * 50;
    return `<g transform="translate(${x + 3} ${y + 3}) scale(.44)">${pics[i] || '<rect width="100" height="100" rx="4" fill="#C9A56C"/><rect x="7" y="7" width="86" height="86" rx="3" fill="none" stroke="#A98450" stroke-width="3" stroke-dasharray="9 8"/>'}</g>`;
  }).join('');
  const arch = 'M54 250V122Q54 80 100 54Q146 80 146 122V250Z';
  return svg('0 0 200 262', `
    <rect x="-3" y="-3" width="206" height="265" rx="7" fill="#152357"/><rect x="-1" y="-1" width="202" height="254" rx="5" fill="#E9CF9C"/>
    <rect x="50" y="50" width="100" height="204" fill="${GLAZE.t.base}"/>
    ${[[62, 62], [138, 62]].map(([x, y]) => `<g transform="translate(${x} ${y})">${P(khatam(8), GLAZE.w.base)}${P(khatam(3.5), GLAZE.c.base)}</g>`).join('')}
    <path d="${arch}" fill="url(#kk-door)" stroke="${GLAZE.s.base}" stroke-width="4"/>
    ${spots}${PICTURE[id]()}
    <rect x="46" y="238" width="108" height="26" rx="6" fill="#FCF6E8" stroke="#152357" stroke-width="3"/>
    <text x="100" y="257" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-weight="900" font-size="17" fill="#152357">${NAMES[id]}</text>`, 'portal-pic');
}

const SKY = `<svg class="skyline" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  ${[230, 970].map((x) => `<g transform="translate(${x} 0)"><path d="M-22 300V70h44v230z" fill="#E2C084"/><path d="M-22 110h44M-22 150h44M-22 190h44M-22 230h44M-22 270h44" stroke="#17A59F" stroke-width="12"/><path d="M-32 70h64l-8-18h-48z" fill="#2147B4"/><path d="M-20 52V34h40v18z" fill="#E2C084"/><path d="M-24 34Q-20 12 0 0 20 12 24 34z" fill="url(#kk-dome)"/><circle cy="-6" r="5" fill="#F3A61C"/></g>`).join('')}
  <path d="M440 300v-62h320v62z" fill="#E2C084"/><path d="M432 238h336v16H432z" fill="#2147B4"/>${Array.from({ length: 14 }, (_, i) => `<g transform="translate(${444 + i * 24} 246)">${P(khatam(6), i % 2 ? '#FCF6E8' : '#F3A61C')}</g>`).join('')}
  <path d="M452 238C416 150 500 96 600 30c100 66 184 120 148 208z" fill="url(#kk-dome)"/>
  ${[-2, -1, 0, 1, 2].map((i) => `<path d="M${600 + i * 58} 236Q${600 + i * 62} 120 600 34" fill="none" stroke="#FCF6E8" stroke-width="3" opacity=".55"/>`).join('')}
  ${[-1.5, -0.5, 0.5, 1.5].map((i) => `<g transform="translate(${600 + i * 60} 190)">${P(khatam(13), '#F3A61C')}${P(khatam(6), '#2147B4')}</g><g transform="translate(${600 + i * 44} 134)">${P(khatam(9), '#FCF6E8')}</g>`).join('')}
  <path d="M600 32V6" stroke="#F3A61C" stroke-width="6" stroke-linecap="round"/><circle cx="600" cy="4" r="7" fill="#F3A61C"/>
</svg>`;

export function homeScreen(app) {
  const el = make('div', 'screen home');
  const count = (w) => w.levels.filter((l) => app.data.done[l.id]).length;
  el.innerHTML = `<div class="sky"><i class="sun"></i><i class="cloud a"></i><i class="cloud b"></i></div><div class="facade">${SKY}<div class="sign"><h1>کاشی‌کاری</h1></div><div class="portals"></div></div><div class="ground"></div>`;
  const row = el.querySelector('.portals');
  const add = (id, pics, label, fn) => { const b = button('portal ' + id, label, portal(id, pics), () => { app.sound.pluck(2); fn(); }); row.appendChild(b); return b; };
  WALLS.forEach((w) => {
    const pics = w.levels.map((l) => (app.data.done[l.id] ? thumb(l, app.data.wall[l.id], true) : ''));
    add(w.id, pics, `${NAMES[w.id]}، ${fa(count(w))} از ${fa(12)}`, () => app.go('wall', { wall: w.id }));
  });
  const arts = app.data.gallery.slice(-12).map((p, i) => `<rect width="100" height="100" rx="4" fill="${GLAZE.s.base}"/><svg x="6" y="6" width="88" height="88" viewBox="-500 -500 1000 1000">${pieceArt(p, 'h' + i)}</svg>`);
  add('workshop', arts, NAMES.workshop, () => app.go('workshop'));
  const keys = make('div', 'keys'); keys.appendChild(app.muteButton()); el.appendChild(keys);

  function resize() {
    const W = el.clientWidth || innerWidth; const H = el.clientHeight || innerHeight; const land = W > H;
    el.classList.toggle('land', land);
    // Five arches in a row, or two, two and one.
    const side = land ? 40 : 36; const gap = land ? 10 : 12; const cols = land ? 5 : 2; const rows = land ? 1 : 3;
    const sign = Math.max(38, Math.min(84, H * 0.09)); const ground = Math.max(16, H * 0.05); const sky = land ? H * 0.17 : H * 0.12;
    const room = H - sky - sign - ground - 24;
    const w = Math.min((W - side * 2 - gap * (cols - 1)) / cols, ((room - gap * (rows - 1)) / rows) * (200 / 262));
    row.style.gridTemplateColumns = `repeat(${land ? 5 : 4}, ${land ? w : w / 2 + gap / 4 - gap / 2}px)`; row.style.gap = gap + 'px';
    const above = H - ground - sign - 24 - (land ? w * 1.31 : w * 1.31 * 3 + gap * 2); el.style.setProperty('--skyw', Math.min(W, (above - 22) * 4) + 'px');
    el.style.setProperty('--sign', sign + 'px'); el.style.setProperty('--ground', ground + 'px'); el.style.setProperty('--pw', w + 'px');
  }
  return { el, resize };
}

// ---------- one wall ----------
const TRAY_ICON = (n, c) => svg('0 0 100 62', `<rect x="3" y="6" width="94" height="52" rx="10" fill="#A8713A" stroke="#152357" stroke-width="4"/>${Array.from({ length: n }, (_, i) => { const k = n === 3 ? 0.24 : 0.19; const x = n === 3 ? 24 + i * 26 : 24 + (i % 3) * 26; const y = n === 3 ? 32 : 21 + Math.floor(i / 3) * 22; return `<g transform="translate(${x} ${y}) scale(${k})">${tileArt({ m: 'star', a: 'w', b: c })}</g>`; }).join('')}`);
const TRAYS = { small: ['فیروزه', TRAY_ICON(3, 't')], large: ['لاجورد', TRAY_ICON(6, 'c')] };

export function wallScreen(app, { wall, just = null }) {
  const w = findWall(wall); const el = make('div', 'screen wall'); const time = timers();
  const grid = make('div', 'slots'); const mid = make('div', 'arch', ARCH); const layer = make('div', 'layer');
  const next = w.levels.find((l) => !app.data.done[l.id]) || null;
  const buttons = w.levels.map((l) => {
    const done = !!app.data.done[l.id];
    const b = button(`slot ${done ? 'done' : 'open'}`, `${NAMES[wall]} ${fa(l.number)}`, svg('0 0 100 100', thumb(l, app.data.wall[l.id], done)) + (done ? '' : `<span class="no">${fa(l.number)}</span>`), () => { app.sound.pluck(l.number); app.go('play', { id: l.id }); });
    grid.appendChild(b); return b;
  });
  const start = next
    ? button('start', `${NAMES[wall]} ${fa(next.number)}`, svg('0 0 100 100', thumb(next, null, false)) + `<span class="go">${svg('0 0 64 64', '<path d="M22 14l28 18-28 18z" fill="#fff" stroke="#152357" stroke-width="5" stroke-linejoin="round"/>')}</span>`, () => { app.sound.pluck(5); app.go('play', { id: next.id }); })
    : make('div', 'start all', BIRD);
  // A little night sky inside the arch, and the bird above the next panel.
  [[50, 13, 20], [36, 22, 11], [65, 21, 13], [23, 36, 15], [78, 37, 11], [12, 56, 10], [89, 58, 14], [18, 80, 13], [82, 82, 10]].forEach(([x, y, z], i) => { const q = make('i', 'night-star', STARS[[0, 1, 2][i % 3]]); q.style.cssText = `left:${x}%;top:${y}%;width:${z}px;height:${z}px;margin:-${z / 2}px;animation-delay:-${i * 0.7}s`; mid.appendChild(q); });
  if (next) start.appendChild(make('span', 'on-top', BIRD));
  mid.appendChild(start);
  if (wall === 'two') [0, 1].forEach((side) => {
    const box = make('div', 'pick side' + side); const both = ['small', 'large'].map((size) => {
      const b = button('tray-pick ' + size, `${side ? 'سمت راست' : 'سمت چپ'}: ${TRAYS[size][0]}`, TRAYS[size][1] + `<span>${TRAYS[size][0]}</span>`, () => { app.data.sides[side] = size; app.save.write(); app.sound.clack(); show(); });
      b.dataset.size = size; box.appendChild(b); return b;
    });
    const show = () => both.forEach((b) => { const on = app.data.sides[side] === b.dataset.size; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    show(); mid.appendChild(box);
  });
  const keys = make('div', 'keys');
  keys.appendChild(button('key', 'به ساختمان برگرد', ICON.wall, () => { app.sound.pluck(0); app.go('home'); })); keys.appendChild(app.muteButton());
  grid.insertBefore(mid, grid.firstChild); el.append(grid, keys, layer);

  function resize() {
    const W = el.clientWidth; const H = el.clientHeight; const land = W > H; el.classList.toggle('land', land);
    const cols = land ? 6 : 4; const rows = land ? 4 : 5; const inX = land ? 84 : 34; const inTop = land ? 12 : 88; const gap = 8;
    const s = Math.floor(Math.min((W - inX * 2 - gap * (cols - 1)) / cols, (H - inTop - 14 - gap * (rows - 1)) / rows, 170));
    grid.style.gridTemplateColumns = `repeat(${cols}, ${s}px)`; grid.style.gridTemplateRows = `repeat(${rows}, ${s}px)`; grid.style.gap = gap + 'px'; grid.style.top = Math.max(inTop, (H + inTop - 14 - (s + gap) * rows + gap) / 2) + 'px';
    around(cols, rows).forEach(([c, r], i) => { buttons[i].style.gridColumn = String(c + 1); buttons[i].style.gridRow = String(r + 1); });
    mid.style.gridColumn = `2 / ${cols}`; mid.style.gridRow = `2 / ${rows + 1}`;
    el.style.setProperty('--slot', s + 'px'); el.classList.toggle('tight', s < 100);
  }
  function enter() {
    const nb = next && buttons[next.number - 1]; const wake = () => { if (nb) nb.classList.add('next'); if (start.tagName === 'BUTTON') start.classList.add('next'); };
    const l = just && findLevel(just);
    if (!l) { wake(); return; }
    // The panel that was just made flies up to its place on the wall.
    const b = buttons[l.number - 1]; const r = b.getBoundingClientRect(); const home = el.getBoundingClientRect();
    const fly = make('div', 'flying-panel', svg('0 0 100 100', thumb(l, app.data.wall[l.id], true))); layer.appendChild(fly);
    const big = Math.min(home.width, home.height) * 0.6; const x = home.width / 2 - big / 2; const y = home.height / 2 - big / 2; const k = r.width / big;
    fly.style.width = fly.style.height = big + 'px'; b.style.visibility = 'hidden';
    const land = `translate(${r.left - home.left}px,${r.top - home.top}px) scale(${k})`;
    fly.style.transform = land;
    animate(fly, [{ transform: `translate(${x}px,${y}px) scale(1)` }, { transform: `translate(${x}px,${y - 14}px) scale(1.03)`, offset: 0.25 }, { transform: land }], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' });
    time.after(900, () => {
      fly.remove(); b.style.visibility = ''; app.sound.clack(); app.sound.pluck(7, 0.05);
      sparkle(layer, r.left - home.left + r.width / 2, r.top - home.top + r.height / 2, { count: 12, reach: r.width * 0.9, starSvg: STARS });
      animate(b, [{ transform: 'scale(1.18)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 380 }); wake();
    });
  }
  return { el, resize, enter, leave: () => time.clear() };
}
