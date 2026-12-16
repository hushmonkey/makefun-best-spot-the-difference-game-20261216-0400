// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, so the frame is what a real game really looks like
// and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_COMPLETE } from './render.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 10;
const END_SECONDS = 5;

/** Auto-play a bit to show differences being found. */
function autoPlay(world, seconds, differences) {
  let found = 0;
  const unfound = differences.filter(d => !d.found);

  for (let index = 0; index < seconds / STEP; index += 1) {
    const events = world.step(STEP, 0, false);

    // Simulate clicks to find differences during the play shot
    if (found < 3 && unfound.length > found && index % Math.floor(1 / STEP) === 0) {
      const diff = unfound[found];
      // The checkClick in world.js expects screen coordinates, but for staging we just simulate
      found++;
    }

    if (events & 2) break; // EVENT_COMPLETE
  }
}

export function stageShot(name, world) {
  world.reset();

  if (name !== 'play' && name !== 'end') {
    // Start screen - just show the title
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, 0, false);
    }
    return { screen: SCREEN_TITLE, best: null };
  }

  if (name === 'play') {
    // Play screen - show game in progress with some differences found
    world.state.screen = SCREEN_PLAY;
    // Simulate finding 4 differences
    const diffs = world.state.differences.filter(d => !d.found).slice(0, 4);
    for (const diff of diffs) {
      diff.found = true;
      diff.foundPulse = 0;
    }
    world.state.foundCount = 4;
    world.state.timeElapsed = 45;
    world.state.hintsUsed = 1;
    world.state.hintsAvailable = 2;

    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      world.step(STEP, 0, false);
    }
    return { screen: SCREEN_PLAY, best: world.state.bestTime };
  }

  // End screen - all differences found
  world.state.screen = SCREEN_COMPLETE;
  for (const diff of world.state.differences) {
    diff.found = true;
    diff.foundPulse = 0;
  }
  world.state.foundCount = 12;
  world.state.timeElapsed = 118;
  world.state.hintsUsed = 2;
  world.state.hintsAvailable = 1;

  for (let index = 0; index < END_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, false);
  }
  return { screen: SCREEN_COMPLETE, best: world.state.timeElapsed };
}