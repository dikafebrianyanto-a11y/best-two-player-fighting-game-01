// Keyboard input: held keys for movement and blocking, edge-triggered presses for jumps and
// attacks (a press counts on the one tick the key goes down, so holding punch never
// auto-combos). The menu uses the same edge queue: Enter, Space or a click confirms.
import { KEYS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const EMPTY = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let confirmQueued = false;
  let pauseQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') confirmQueued = true;
    if (event.code === 'KeyP' || event.code === 'Escape') pauseQueued = true;
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onClick() {
    confirmQueued = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onClick);

  function fighterInput(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      up: pressed.has(map.up),
      down: held.has(map.down),
      punch: pressed.has(map.punch),
      kick: pressed.has(map.kick),
      special: pressed.has(map.special),
    };
  }

  return {
    /** The two fighters' inputs for this tick; call once per tick. */
    takeFighterInputs() {
      const out = [fighterInput(KEYS.p1), fighterInput(KEYS.p2)];
      pressed.clear();
      return out;
    },
    /** Menu actions queued since the last call. */
    takeActions() {
      let actions = 0;
      if (confirmQueued) actions |= ACTION_CONFIRM;
      if (pauseQueued) actions |= ACTION_PAUSE;
      confirmQueued = false;
      pauseQueued = false;
      return actions;
    },
    /** Discard a stale press queue (used when a screen changes). */
    clearPresses() {
      pressed.clear();
      confirmQueued = false;
      pauseQueued = false;
    },
  };
}

export function emptyInput() {
  return { ...EMPTY };
}
