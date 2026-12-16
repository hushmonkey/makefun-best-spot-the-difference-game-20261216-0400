// The spot-the-difference game state: differences, found markers, timer, hints, panels.
// No drawing, no browser. step() advances time and returns events as bit flags.
import { FIELD, PANEL, TOTAL_DIFFERENCES, HINT, TIME_LIMIT, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_COMPLETE } from './config.js';

export const EVENT_FOUND = 1;
export const EVENT_COMPLETE = 2;
export const EVENT_HINT_USED = 4;
export const EVENT_TIME_UP = 8;

/** Generate differences for a given seed. Returns array of {x, y, radius, panel, description}. */
function generateDifferences(random, seed) {
  const diffs = [];
  const rng = createRandom(seed + 1);
  const leftX = (FIELD.width - PANEL.width * 2 - PANEL.gap) / 2;
  const rightX = leftX + PANEL.width + PANEL.gap;
  const panelY = (FIELD.height - PANEL.height) / 2;

  // Generate 12 differences with various types and difficulties
  const diffTemplates = [
    // Type: color change
    { type: 'color', weight: 3 },
    // Type: missing object
    { type: 'missing', weight: 3 },
    // Type: moved object
    { type: 'moved', weight: 2 },
    // Type: size change
    { type: 'size', weight: 2 },
    // Type: shape change
    { type: 'shape', weight: 1 },
    // Type: text/number change
    { type: 'text', weight: 1 },
  ];

  const totalWeight = diffTemplates.reduce((sum, t) => sum + t.weight, 0);
  let remaining = TOTAL_DIFFERENCES;

  for (const tmpl of diffTemplates) {
    const count = Math.round(TOTAL_DIFFERENCES * tmpl.weight / totalWeight);
    const actualCount = Math.min(count, remaining);
    remaining -= actualCount;

    for (let i = 0; i < actualCount; i++) {
      const panel = rng() < 0.5 ? 'left' : 'right';
      const baseX = panel === 'left' ? leftX : rightX;
      const margin = 60;
      const x = baseX + margin + rng() * (PANEL.width - margin * 2);
      const y = panelY + margin + rng() * (PANEL.height - margin * 2);
      const radius = 14 + rng() * 18; // 14-32px

      diffs.push({
        x, y, radius,
        panel,
        type: tmpl.type,
        found: false,
        pulsePhase: rng() * Math.PI * 2,
        id: diffs.length,
      });
    }
  }

  // If we have fewer due to rounding, add more
  while (diffs.length < TOTAL_DIFFERENCES) {
    const panel = rng() < 0.5 ? 'left' : 'right';
    const baseX = panel === 'left' ? leftX : rightX;
    const margin = 60;
    const x = baseX + margin + rng() * (PANEL.width - margin * 2);
    const y = panelY + margin + rng() * (PANEL.height - margin * 2);
    const radius = 14 + rng() * 18;
    diffs.push({
      x, y, radius,
      panel,
      type: 'color',
      found: false,
      pulsePhase: rng() * Math.PI * 2,
      id: diffs.length,
    });
  }

  return diffs.slice(0, TOTAL_DIFFERENCES);
}

/** Mulberry32 for local use in this module. */
function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(random, seedParam) {
  const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(random() * 4294967296);
  const differences = generateDifferences(random, seed);

  const state = {
    differences,
    seed,
    foundCount: 0,
    timeElapsed: 0,
    hintsUsed: 0,
    hintsAvailable: HINT.maxHints,
    hintCooldown: 0,
    screen: SCREEN_TITLE,
    bestTime: readBestTime(),
    lastFoundId: -1,
  };

  function readBestTime() {
    try {
      const saved = window.localStorage.getItem('spot-diff.bestTime');
      return saved ? Number.parseInt(saved, 10) : null;
    } catch {
      return null;
    }
  }

  function saveBestTime(time) {
    try {
      window.localStorage.setItem('spot-diff.bestTime', String(time));
    } catch {
      // Storage can be off (private windows)
    }
  }

  function reset() {
    for (const diff of differences) diff.found = false;
    state.foundCount = 0;
    state.timeElapsed = 0;
    state.hintsUsed = 0;
    state.hintsAvailable = HINT.maxHints;
    state.hintCooldown = 0;
    state.screen = SCREEN_PLAY;
    state.lastFoundId = -1;
  }

  function startGame() {
    state.screen = SCREEN_PLAY;
    reset();
  }

  function pauseGame() {
    if (state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSED;
    else if (state.screen === SCREEN_PAUSED) state.screen = SCREEN_PLAY;
  }

  function useHint() {
    if (state.hintsAvailable <= 0 || state.hintCooldown > 0 || state.screen !== SCREEN_PLAY) return false;

    // Find an unfound difference
    const unfound = differences.filter(d => !d.found);
    if (unfound.length === 0) return false;

    const hintDiff = unfound[Math.floor(random() * unfound.length)];
    hintDiff.hintHighlight = true;
    hintDiff.hintTimer = 3; // Show hint for 3 seconds

    state.hintsAvailable -= 1;
    state.hintsUsed += 1;
    state.hintCooldown = HINT.cooldown;

    return true;
  }

  function checkClick(clickX, clickY) {
    if (state.screen !== SCREEN_PLAY) return false;

    for (const diff of differences) {
      if (diff.found) continue;
      const dx = clickX - diff.x;
      const dy = clickY - diff.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= diff.radius + 8) { // Slightly generous hit area
        diff.found = true;
        diff.foundTime = state.timeElapsed;
        diff.foundPulse = 0;
        state.foundCount += 1;
        state.lastFoundId = diff.id;

        if (state.foundCount === TOTAL_DIFFERENCES) {
          state.screen = SCREEN_COMPLETE;
          if (state.bestTime === null || state.timeElapsed < state.bestTime) {
            state.bestTime = state.timeElapsed;
            saveBestTime(state.timeElapsed);
          }
          return { event: EVENT_COMPLETE, diff };
        }
        return { event: EVENT_FOUND, diff };
      }
    }
    return false;
  }

  function step(dt) {
    if (state.screen !== SCREEN_PLAY) return 0;

    let events = 0;
    state.timeElapsed += dt;

    if (state.hintCooldown > 0) state.hintCooldown = Math.max(0, state.hintCooldown - dt);

    // Update hint highlights
    for (const diff of differences) {
      if (diff.hintHighlight) {
        diff.hintTimer -= dt;
        if (diff.hintTimer <= 0) {
          diff.hintHighlight = false;
        }
      }
      if (diff.found && diff.foundPulse !== undefined) {
        diff.foundPulse += dt * 8;
      }
    }

    // Check time limit
    if (TIME_LIMIT > 0 && state.timeElapsed >= TIME_LIMIT) {
      state.screen = SCREEN_COMPLETE;
      events |= EVENT_TIME_UP;
    }

    return events;
  }

  return { state, reset, startGame, pauseGame, useHint, checkClick, step, readBestTime, saveBestTime };
}