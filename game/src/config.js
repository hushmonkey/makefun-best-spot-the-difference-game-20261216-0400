// Every tuning number and colour in one place. The playfield is a fixed 1600x900 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1600, height: 900 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Game screens */
export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_COMPLETE = 3;

/** Total differences to find */
export const TOTAL_DIFFERENCES = 12;

/** Panel dimensions (each panel) */
export const PANEL = { width: 720, height: 720, gap: 40 };

/** Difference marker */
export const MARKER = { radius: 18, pulseSpeed: 4 };

/** Hint system */
export const HINT = { cooldown: 10, maxHints: 3 };

/** Time limit in seconds (0 = no limit) */
export const TIME_LIMIT = 300;

/** Where the best time is kept between visits (this browser only). */
export const BEST_TIME_KEY = 'spot-diff.bestTime';

export const PALETTE = {
  backdrop: '#0d0f14',
  panelBg: '#1a1d26',
  panelBorder: '#2d3242',
  accent: '#4fc3f7',
  accentDim: '#2a6b8a',
  success: '#66bb6a',
  warning: '#ffa726',
  danger: '#ef5350',
  text: '#eef1f5',
  muted: '#8b93a3',
  hint: '#ab47bc',
  foundRing: '#4fc3f7',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;