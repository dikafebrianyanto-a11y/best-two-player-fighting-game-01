// The screenshot scenes behind ?shot=title|fight|special|ko. Each one plays the real rules
// forward from a fresh match for a fixed number of ticks, steered by a small autopilot, so the
// frame is what a real game looks like and the same seed always gives the same frame.
import { SPECIAL_COST, STEP } from './config.js';
import { isBusy } from './fighter.js';
import { resetMatch, step } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { emptyInput } from './input.js';

const IDLE = () => emptyInput();

/** A simple fighting-game brain: close the distance, strike in range, block sometimes, and
 * spend the meter on a special the moment it is full. */
function autopilot(world, me, foe, aggression) {
  const input = emptyInput();
  if (isBusy(me) || me.state === 'ko' || me.state === 'win') return input;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const r = world.random;
  const foeAttacking = foe.state === 'punch' || foe.state === 'kick' || foe.state === 'sweep' || foe.state === 'special';
  if (foeAttacking && dist < 150 && r() < 0.3 * aggression) {
    if (toward > 0) input.left = true;
    else input.right = true;
    return input;
  }
  if (dist > 150) {
    if (toward > 0) input.right = true;
    else input.left = true;
    if (r() < 0.06) input.up = true;
    return input;
  }
  if (me.meter >= SPECIAL_COST && r() < 0.55) {
    input.special = true;
    return input;
  }
  const roll = r();
  if (roll < 0.08) {
    input.down = true;
    input.kick = true;
  } else if (roll < 0.55) {
    input.punch = true;
  } else if (roll < 0.85) {
    input.kick = true;
  } else if (toward > 0) {
    input.right = true;
  } else {
    input.left = true;
  }
  return input;
}

function runTicks(world, seconds, pilotA, pilotB) {
  const [a, b] = world.fighters;
  const n = Math.floor(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    step(world, pilotA ? pilotA(world, a, b) : IDLE(), pilotB ? pilotB(world, b, a) : IDLE());
  }
}

function skipIntro(world) {
  runTicks(world, 1.75, null, null);
}

/**
 * Set `world` to the named scene and return the screen to draw over it. Any unknown name is
 * the title scene.
 */
export function stageShot(name, world) {
  resetMatch(world);
  if (name === 'fight') {
    skipIntro(world);
    runTicks(world, 13, (w, a, b) => autopilot(w, a, b, 1), (w, b, a) => autopilot(w, b, a, 0.9));
    if (world.phase !== 'fight') {
      resetMatch(world);
      skipIntro(world);
      runTicks(world, 7, (w, a, b) => autopilot(w, a, b, 1), (w, b, a) => autopilot(w, b, a, 0.9));
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'special') {
    skipIntro(world);
    const [a] = world.fighters;
    a.meter = 100;
    const pressed = emptyInput();
    pressed.special = true;
    step(world, pressed, IDLE());
    runTicks(world, 0.45, null, null);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'ko') {
    // Raka wins the match against a passive Sinta: two quick rounds, then the win pose.
    let guard = 0;
    while (world.phase !== 'matchEnd' && guard < 24000) {
      const [a, b] = world.fighters;
      step(world, autopilot(world, a, b, 1), IDLE());
      guard += 1;
    }
    runTicks(world, 1.2, null, null);
    return { screen: SCREEN_OVER, best: 0 };
  }
  runTicks(world, 1.2, null, null);
  return { screen: SCREEN_TITLE, best: 0 };
}
