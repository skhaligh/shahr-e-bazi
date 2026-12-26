// Starts the game: one save, one sound box, one screen at a time.
import { DEFS, ICON } from './art.js';
import { openSave } from './save.js';
import { makeSound } from './sound.js';
import { button, make } from './ui.js';
import { homeScreen, wallScreen } from './building.js';
import { playScreen } from './play.js';
import { workshopScreen } from './workshop.js';
import { findLevel } from './levels.js';

const root = document.getElementById('app');
root.innerHTML = DEFS;
const stage = make('div', 'stage'); root.appendChild(stage);

let store = null;
try { store = window.localStorage; } catch (e) { /* not allowed: play without saving */ }
const save = openSave(store);

const app = {
  save, data: save.data,
  sound: makeSound(() => save.data.mute),
  /** The mute button, the same on every screen. */
  muteButton() {
    const b = button('key mute', '', '', () => { save.data.mute = !save.data.mute; save.write(); if (save.data.mute) app.sound.rest(); else { app.sound.wake(); app.sound.pluck(4); } show(); });
    const show = () => { b.innerHTML = save.data.mute ? ICON.quiet : ICON.loud; b.setAttribute('aria-label', save.data.mute ? 'صدا را روشن کن' : 'صدا را خاموش کن'); };
    show(); return b;
  },
  go(name, args = {}) {
    if (screen && screen.leave) screen.leave();
    stage.textContent = '';
    screen = SCREENS[name](app, args);
    stage.appendChild(screen.el);
    if (screen.resize) screen.resize();
    if (screen.enter) screen.enter();
  },
};
const SCREENS = {
  home: homeScreen,
  wall: wallScreen,
  play: (a, { id }) => playScreen(a, findLevel(id)),
  workshop: workshopScreen,
};
let screen = null;

let size = '';
function resized() {
  const now = stage.clientWidth + 'x' + stage.clientHeight;
  if (now === size || !stage.clientWidth) return;
  size = now;
  if (screen && screen.resize) screen.resize();
}
window.addEventListener('resize', resized);
window.addEventListener('orientationchange', () => setTimeout(resized, 250));

// The page never scrolls or zooms: every finger belongs to the tiles.
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'dragstart', 'selectstart'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));

app.go('home');
