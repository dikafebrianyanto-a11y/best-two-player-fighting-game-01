// One fighter: position, velocity, health, meter, and the state machine that drives both the
// rules (world.js) and the drawing (render.js). A fighter is always in exactly one state, and
// `t` counts seconds inside that state. Attacks are data from config.js: the move's frame
// windows decide when the hitbox is live, so the rules never hard-code a move.
import { GROUND_Y } from './config.js';

export const ST_IDLE = 'idle';
export const ST_WALK = 'walk';
export const ST_JUMP = 'jump';
export const ST_CROUCH = 'crouch';
export const ST_BLOCK = 'block';
export const ST_PUNCH = 'punch';
export const ST_KICK = 'kick';
export const ST_SWEEP = 'sweep';
export const ST_SPECIAL = 'special';
export const ST_HIT = 'hit';
export const ST_KO = 'ko';
export const ST_WIN = 'win';
export const ST_INTRO = 'intro';

const ATTACK_STATE = { punch: ST_PUNCH, kick: ST_KICK, sweep: ST_SWEEP, special: ST_SPECIAL };

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: ST_INTRO,
    t: 0,
    move: null,
    swingId: 0,
    hitDone: false,
    blocking: false,
    onGround: true,
    flash: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = GROUND_Y;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = 100;
  f.meter = 0;
  f.state = ST_INTRO;
  f.t = 0;
  f.move = null;
  f.hitDone = false;
  f.blocking = false;
  f.onGround = true;
  f.flash = 0;
}

/** Start `moveName` on the fighter: sets the state, zeroes the timer, arms a fresh swing. */
export function startMove(f, moveName) {
  f.state = ATTACK_STATE[moveName];
  f.t = 0;
  f.move = f.def[moveName];
  f.swingId += 1;
  f.hitDone = false;
  f.vx = 0;
}

/** Seconds the current move lasts in total. */
export function moveDuration(f) {
  if (!f.move) return 0;
  return (f.move.startup + f.move.active + f.move.recover) / 60;
}

/** True while the move's hitbox is live this frame. */
export function moveIsActive(f) {
  if (!f.move) return false;
  const frame = Math.floor(f.t * 60);
  return frame >= f.move.startup && frame < f.move.startup + f.move.active;
}

export function isAttacking(f) {
  return f.state === ST_PUNCH || f.state === ST_KICK || f.state === ST_SWEEP || f.state === ST_SPECIAL;
}

export function isBusy(f) {
  return isAttacking(f) || f.state === ST_HIT || f.state === ST_KO;
}

/** The body box: what an opponent's hitbox has to overlap. Crouching halves the height. */
export function bodyBox(f) {
  const h = f.state === ST_CROUCH || f.state === ST_SWEEP ? f.def.height * 0.62 : f.def.height;
  const w = f.def.width;
  return { x0: f.x - w / 2, x1: f.x + w / 2, top: f.y - h, bottom: f.y, height: h };
}

/** The live attack box, or null when no move is active. Sweeps stay low; punches mid-body. */
export function attackBox(f) {
  if (!moveIsActive(f) || !f.move) return null;
  const reach = f.move.range;
  const low = f.state === ST_SWEEP;
  const top = low ? f.y - 46 : f.y - f.def.height * 0.72;
  const bottom = low ? f.y - 6 : f.y - f.def.height * 0.3;
  if (f.facing > 0) return { x0: f.x, x1: f.x + reach, top, bottom };
  return { x0: f.x - reach, x1: f.x, top, bottom };
}

export function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.top < b.bottom && a.bottom > b.top;
}
