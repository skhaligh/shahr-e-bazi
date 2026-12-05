// The three versions of Gulp, shown side by side on each version's opening card.
// Each version keeps its own save on this device; the tiles read them to show how far you got.
(() => {
  'use strict';
  const VERSIONS = [
    { id: 'v1', name: 'v1-2D-En', href: 'index.html', key: 'gulp.progress', run: 'gulp.run', icon: '🏘️',
      blurb: 'The classic town. Questions in English.' },
    { id: 'v2', name: 'v2-2D-Pictures', href: 'pictures.html', key: 'gulp-pictures.progress', run: 'gulp-pictures.run', icon: '🍎',
      blurb: 'For little ones: pictures, 123, ABC and الفبا. No reading needed.' },
    { id: 'v3', name: 'v3-3D-En', href: '3d.html', key: 'gulp-3d.progress', run: 'gulp-3d.run', icon: '🏙️',
      blurb: 'A big 3D city with hills, rivers, towers and flats. Harder.' },
  ];
  const LAST = 'gulp.lastVersion';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };

  const css = `
.versions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
@media (max-width:520px){.versions{grid-template-columns:1fr}}
.ver{position:relative;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:16px;background:var(--panel2);
  border:2px solid transparent;color:var(--fg);text-decoration:none;min-width:0;transition:transform .08s}
.ver:active{transform:scale(.98)}
.ver:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
.ver .vic{font-size:26px;line-height:1.1}
.ver b{font-family:var(--display);font-size:15px;font-weight:600;letter-spacing:.01em}
.ver small{font-size:12px;color:var(--muted);font-weight:700;line-height:1.3}
.ver .vprog{font-size:12px;font-weight:800;margin-top:auto;padding-top:4px}
.ver.cur{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,var(--panel2));cursor:default}
.ver .vbadge{position:absolute;top:8px;right:8px;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;
  padding:2px 7px;border-radius:99px;background:var(--accent);color:var(--accent-ink)}
.ver .vbadge.last{background:var(--sun);color:#2a1d05}
@media (max-width:520px){.ver{flex-direction:row;flex-wrap:wrap;align-items:center;column-gap:10px}.ver small{flex-basis:100%}.ver .vprog{margin-top:0;padding-top:0}}`;

  function progressLine(v) {
    const p = read(v.key);
    let run = read(v.run);
    if (run && !(run.n <= ((p && p.unlocked) || 1))) run = null; // the game ignores a run past its unlocked levels, so do we
    if (!p && !run) return 'New';
    const stars = p && p.stars ? Object.values(p.stars).reduce((a, b) => a + (b || 0), 0) : 0;
    const lvl = run && run.n ? run.n : (p && p.unlocked) || 1;
    return `${run ? '⏸ ' : ''}Level ${lvl}${stars ? ` · ★ ${stars}` : ''}`;
  }

  function mount(el, cur) {
    if (!el) return;
    if (!document.getElementById('gulp-versions-css')) {
      const s = document.createElement('style'); s.id = 'gulp-versions-css'; s.textContent = css; document.head.appendChild(s);
    }
    let last = null; try { last = localStorage.getItem(LAST); } catch (e) {}
    el.className = 'versions';
    el.setAttribute('role', 'navigation');
    el.setAttribute('aria-label', 'Game versions');
    el.innerHTML = '';
    for (const v of VERSIONS) {
      const a = document.createElement('a');
      a.className = 'ver' + (v.id === cur ? ' cur' : '');
      a.href = v.href;
      if (v.id === cur) { a.setAttribute('aria-current', 'page'); a.addEventListener('click', (e) => e.preventDefault()); }
      const badge = v.id === cur ? '<span class="vbadge">Playing</span>' : v.id === last ? '<span class="vbadge last">Last played</span>' : '';
      a.innerHTML = `${badge}<span class="vic" aria-hidden="true">${v.icon}</span><b>${v.name}</b><small>${v.blurb}</small><span class="vprog">${progressLine(v)}</span>`;
      el.appendChild(a);
    }
  }

  function remember(cur) { try { localStorage.setItem(LAST, cur); } catch (e) {} }

  window.GulpVersions = { list: VERSIONS, mount, remember };
})();
