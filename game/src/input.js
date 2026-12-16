// Keyboard and pointer input for spot-the-difference. Mouse clicks on panels; keyboard for pause/hint.
// One-shot presses are queued as bit flags and taken once by the loop.
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_HINT } from './config.js';

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HINT_KEY = new Set(['KeyH']);

export function createInput(target) {
  let actions = 0;
  let lastClick = null;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HINT_KEY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else return;
    event.preventDefault();
  });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    actions |= ACTION_CONFIRM;
    lastClick = { x, y };
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const click = lastClick;
      lastClick = null;
      return click;
    },
    direction() {
      return 0; // Not used in this game
    },
  };
}