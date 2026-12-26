// Small helpers shared by the screens.
export function make(tag, cls, html = '') { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
export function button(cls, label, html, fn) {
  const b = make('button', cls, html); b.type = 'button'; b.setAttribute('aria-label', label);
  b.addEventListener('click', fn);
  return b;
}
/** Run an animation; does nothing where the browser has none. */
export function animate(el, frames, opts) { try { return el.animate(frames, opts); } catch (e) { return null; } }
export const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/** Keeps the timers of one screen, so none of them fires after it is gone. */
export function timers() {
  const live = new Set();
  return {
    after(ms, fn) { const id = setTimeout(() => { live.delete(id); fn(); }, ms); live.add(id); return id; },
    stop(id) { clearTimeout(id); live.delete(id); },
    clear() { live.forEach((id) => clearTimeout(id)); live.clear(); },
  };
}

/** A burst of little stars. */
export function sparkle(layer, x, y, { count = 10, reach = 90, starSvg }) {
  if (calm()) count = Math.min(count, 4);
  for (let i = 0; i < count; i++) {
    const s = make('div', 'spark', starSvg[i % starSvg.length]); layer.appendChild(s);
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.6; const d = reach * (0.55 + Math.random() * 0.6);
    const dx = Math.cos(a) * d; const dy = Math.sin(a) * d - reach * 0.25;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    const an = animate(s, [
      { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(1) rotate(160deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx * 1.1}px,${dy + reach * 0.6}px) scale(.4) rotate(300deg)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' });
    setTimeout(() => s.remove(), an ? 1300 : 0);
  }
}
