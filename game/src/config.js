// SENJA DUEL — tuning and fighter definitions.
// One arena, two fighters, best of three rounds, 60 second rounds. All numbers here are the
// whole balance of the game: walk speed, jump, and every move's startup / active / recovery,
// reach, damage and pushback. A move only lands while its active frames overlap the other
// fighter's body, so reach and startup are what make the two fighters play differently.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 606;
export const ARENA = { left: 84, right: 1196 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2500;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const CHIP_DAMAGE = 1;

/** Frames are 1/60 s. startup: frames before the hitbox appears. active: frames it stays out. */
export const FIGHTERS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Ember Brawler',
    color: '#e8442e',
    dark: '#8a2013',
    accent: '#ffb347',
    trim: '#ffd98a',
    skin: '#e8b48a',
    pants: '#3a2a4d',
    height: 168,
    width: 62,
    walkSpeed: 268,
    jumpSpeed: 900,
    punch: { startup: 4, active: 3, recover: 9, range: 84, damage: 6, push: 170, lift: 0, meter: 7 },
    kick: { startup: 8, active: 4, recover: 13, range: 108, damage: 10, push: 300, lift: 0, meter: 10 },
    sweep: { startup: 9, active: 4, recover: 15, range: 102, damage: 8, push: 340, lift: 0, meter: 9 },
    special: { startup: 13, active: 6, recover: 20, damage: 15, push: 340, speed: 640, meter: 0 },
    projectile: { color: '#ff7a2e', core: '#ffe9a8', radius: 20, name: 'Ember Wave' },
  },
  sinta: {
    id: 'sinta',
    name: 'SINTA',
    title: 'Wind Dancer',
    color: '#19b8a6',
    dark: '#0b5e55',
    accent: '#b8fff2',
    trim: '#e8fff9',
    skin: '#f0c297',
    pants: '#12303a',
    height: 158,
    width: 56,
    walkSpeed: 335,
    jumpSpeed: 940,
    punch: { startup: 3, active: 3, recover: 7, range: 76, damage: 5, push: 140, lift: 0, meter: 6 },
    kick: { startup: 6, active: 4, recover: 11, range: 116, damage: 8, push: 260, lift: 0, meter: 9 },
    sweep: { startup: 8, active: 4, recover: 13, range: 110, damage: 7, push: 300, lift: 0, meter: 8 },
    special: { startup: 11, active: 6, recover: 18, damage: 13, push: 300, speed: 780, meter: 0 },
    projectile: { color: '#5ef2d6', core: '#ffffff', radius: 17, name: 'Wind Blade' },
  },
};

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', punch: 'KeyJ', kick: 'KeyK', special: 'KeyL' },
};
