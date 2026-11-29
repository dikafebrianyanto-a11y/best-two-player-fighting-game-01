// The match: rounds, timer, hit resolution, projectiles, particles, banners. The world steps
// in fixed 1/60 s ticks and takes two plain input objects per tick — held directions plus
// edge-triggered presses — so the live game, the screenshot autopilot and a headless test all
// drive the exact same rules. Nothing here touches the DOM or the clock.
import {
  ARENA, CHIP_DAMAGE, GRAVITY, GROUND_Y, MAX_METER, ROUNDS_TO_WIN, ROUND_TIME,
  SPECIAL_COST, STEP, FIGHTERS,
} from './config.js';
import {
  ST_BLOCK, ST_CROUCH, ST_HIT, ST_IDLE, ST_INTRO, ST_JUMP, ST_KO, ST_WALK, ST_WIN,
  attackBox, bodyBox, boxesOverlap, createFighter, isAttacking, isBusy, moveDuration,
  moveIsActive, resetFighter, startMove,
} from './fighter.js';

export const EVENT_HIT = 1;
export const EVENT_KO = 2;
export const EVENT_ROUND = 4;
export const EVENT_MATCH = 8;
export const EVENT_BLOCK = 16;
export const EVENT_SPECIAL = 32;

const INTRO_SECONDS = 1.7;
const ROUND_END_SECONDS = 2.4;
const HIT_STUN = 0.3;
const HIT_STOP_LIGHT = 0.055;
const HIT_STOP_HEAVY = 0.09;
const KO_SLOWMO = 1.15;

export function createWorld(random) {
  const world = {
    random,
    fighters: [createFighter(FIGHTERS.raka, 430, 1), createFighter(FIGHTERS.sinta, 850, -1)],
    projectiles: [],
    particles: [],
    phase: 'intro',
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME,
    banner: { text: 'ROUND 1', sub: 'First to 2 rounds', t: 0, dur: 0.9 },
    hitStop: 0,
    shake: 0,
    sounds: [],
    koWinner: null,
    matchWinner: null,
    pendingBanner: null,
    replayRound: false,
  };
  return world;
}

export function resetMatch(world) {
  for (const f of world.fighters) {
    f.roundsWon = 0;
    f.meter = 0;
  }
  world.round = 1;
  world.matchWinner = null;
  world.koWinner = null;
  resetRound(world);
}

function resetRound(world) {
  const [a, b] = world.fighters;
  resetFighter(a, 430, 1);
  resetFighter(b, 850, -1);
  world.projectiles.length = 0;
  world.particles.length = 0;
  world.phase = 'intro';
  world.phaseT = 0;
  world.timer = ROUND_TIME;
  world.hitStop = 0;
  world.shake = 0;
  world.pendingBanner = null;
  world.banner = { text: `ROUND ${world.round}`, sub: 'First to 2 rounds', t: 0, dur: 0.95 };
}

function setBanner(world, text, sub, dur) {
  world.banner = { text, sub, t: 0, dur };
}

function addParticles(world, x, y, count, color, speed, life, size, kind) {
  for (let i = 0; i < count; i += 1) {
    if (world.particles.length > 260) return;
    const a = world.random() * Math.PI * 2;
    const v = speed * (0.3 + world.random() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25,
      life: life * (0.6 + world.random() * 0.6), maxLife: life,
      size: size * (0.6 + world.random() * 0.8), color, kind: kind || 'spark',
    });
  }
}

function burst(world, x, y, color, heavy) {
  addParticles(world, x, y, heavy ? 22 : 12, color, heavy ? 520 : 380, 0.45, heavy ? 7 : 5, 'spark');
  addParticles(world, x, y, 4, '#ffffff', 200, 0.25, 9, 'ring');
}

function dust(world, x, y, count) {
  addParticles(world, x, y, count, '#c9b18c', 90, 0.6, 8, 'dust');
}

function spawnProjectile(world, f) {
  const p = f.def.projectile;
  world.projectiles.push({
    x: f.x + f.facing * 46,
    y: f.y - f.def.height * 0.62,
    vx: f.facing * f.def.special.speed,
    owner: f,
    def: f.def,
    radius: p.radius,
    life: 2.2,
  });
  world.sounds.push('special');
}

function applyHit(world, attacker, defender, move, isProjectile, hitX, hitY) {
  const facingAttacker = defender.facing === (defender.x < attacker.x ? 1 : -1);
  const blocked = defender.onGround && defender.blocking && facingAttacker && !isBusy(defender);
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - CHIP_DAMAGE);
    defender.x = Math.max(ARENA.left, Math.min(ARENA.right, defender.x + (defender.x < attacker.x ? -1 : 1) * 10));
    addParticles(world, hitX, hitY, 8, '#9fd8ff', 300, 0.3, 4, 'spark');
    world.sounds.push('block');
    return EVENT_BLOCK;
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter + 4);
  defender.meter = Math.min(MAX_METER, defender.meter + move.meter * 0.5);
  const dir = defender.x < attacker.x ? -1 : 1;
  defender.vx = dir * (move.push ?? 200);
  if (!defender.onGround) defender.vy = -260;
  burst(world, hitX, hitY, attacker.def.accent, move.damage >= 9);
  world.hitStop = move.damage >= 9 ? HIT_STOP_HEAVY : HIT_STOP_LIGHT;
  world.shake = Math.max(world.shake, move.damage >= 9 ? 9 : 5);
  world.sounds.push(move.damage >= 9 ? 'heavy' : 'hit');
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.state = ST_KO;
    defender.t = 0;
    defender.vx = dir * 420;
    defender.vy = -420;
    world.koWinner = attacker;
    world.phase = 'roundEnd';
    world.phaseT = 0;
    world.hitStop = KO_SLOWMO * 0.4;
    setBanner(world, 'K.O.!', `${attacker.def.name} takes round ${world.round}`, 1.5);
    world.sounds.push('ko');
    return EVENT_HIT | EVENT_KO;
  }
  defender.state = ST_HIT;
  defender.t = 0;
  defender.move = null;
  return EVENT_HIT;
}

function updateFighter(world, f, foe, input) {
  f.t += STEP;
  f.flash = Math.max(0, f.flash - STEP * 4);
  if (f.state === ST_KO) {
    if (f.onGround) f.vx *= 0.86;
  } else if (f.state === ST_WIN || f.state === ST_INTRO) {
    f.vx = 0;
  } else if (f.state === ST_HIT) {
    f.vx *= 0.88;
    if (f.t >= HIT_STUN) {
      f.state = ST_IDLE;
      f.t = 0;
    }
  } else if (isAttacking(f)) {
    if (f.state === 'special' && !f.projectileSpawned && f.t * 60 >= f.move.startup) {
      f.projectileSpawned = true;
      spawnProjectile(world, f);
    }
    if (f.t >= moveDuration(f)) {
      f.state = ST_IDLE;
      f.t = 0;
      f.move = null;
      f.projectileSpawned = false;
    }
  } else {
    f.blocking = false;
    const toward = foe.x > f.x ? 1 : -1;
    const away = -toward;
    const holdingAway = (away === -1 && input.left) || (away === 1 && input.right);
    if (f.onGround) {
      f.facing = toward;
      if (input.down) {
        f.state = ST_CROUCH;
        f.blocking = true;
        f.vx = 0;
        if (input.kick) startMove(f, 'sweep');
        else if (input.punch) startMove(f, 'punch');
      } else if (holdingAway && !input.left && !input.right) {
        f.state = ST_BLOCK;
        f.blocking = true;
        f.vx = 0;
      } else if (holdingAway) {
        f.state = ST_BLOCK;
        f.blocking = true;
        f.vx = 0;
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        f.vx = dir * f.def.walkSpeed;
        f.state = ST_WALK;
      } else {
        f.vx = 0;
        f.state = ST_IDLE;
      }
      if (input.up) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = ST_JUMP;
        f.blocking = false;
        dust(world, f.x, f.y, 5);
        world.sounds.push('jump');
      } else if (input.punch && f.state !== ST_CROUCH) startMove(f, 'punch');
      else if (input.kick && f.state !== ST_CROUCH) startMove(f, 'kick');
      else if (input.special && f.meter >= SPECIAL_COST && f.state !== ST_CROUCH) {
        f.meter -= SPECIAL_COST;
        startMove(f, 'special');
        world.sounds.push('special');
      }
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = dir * f.def.walkSpeed * 0.75;
      if (input.punch) startMove(f, 'punch');
      else if (input.kick) startMove(f, 'kick');
    }
  }

  if (!f.onGround) {
    f.vy += GRAVITY * STEP;
    if (f.state !== ST_HIT && !isAttacking(f)) f.state = ST_JUMP;
  }
  f.x += f.vx * STEP;
  f.y += f.vy * STEP;
  if (f.y >= GROUND_Y) {
    if (!f.onGround && f.vy > 300) dust(world, f.x, GROUND_Y, 6);
    f.y = GROUND_Y;
    f.vy = 0;
    f.onGround = true;
    if (f.state === ST_JUMP) {
      f.state = ST_IDLE;
      f.t = 0;
    }
  }
  f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
}

function separateFighters(a, b) {
  const boxA = bodyBox(a);
  const boxB = bodyBox(b);
  if (boxA.x1 <= boxB.x0 || boxB.x1 <= boxA.x0) return;
  if (Math.abs(a.y - b.y) > 60) return;
  const overlap = Math.min(boxA.x1, boxB.x1) - Math.max(boxA.x0, boxB.x0);
  const push = overlap / 2 + 1;
  if (a.x < b.x) {
    a.x = Math.max(ARENA.left, a.x - push);
    b.x = Math.min(ARENA.right, b.x + push);
  } else {
    a.x = Math.min(ARENA.right, a.x + push);
    b.x = Math.max(ARENA.left, b.x - push);
  }
}

function updateParticles(world) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= STEP;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    if (p.kind === 'spark') p.vy += 900 * STEP;
    if (p.kind === 'dust') {
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    if (p.kind === 'ember') {
      p.vy -= 26 * STEP;
      p.vx += Math.sin(p.life * 9 + p.size) * 14 * STEP;
    }
  }
  if (world.phase === 'fight' || world.phase === 'intro') {
    if (world.random() < 0.25) {
      world.particles.push({
        x: 120 + world.random() * 1040, y: GROUND_Y + 4,
        vx: (world.random() - 0.5) * 12, vy: -22 - world.random() * 30,
        life: 2.5 + world.random() * 2, maxLife: 4.5,
        size: 2 + world.random() * 2.5, color: world.random() < 0.5 ? '#ff9a3c' : '#ffd98a',
        kind: 'ember',
      });
    }
  }
}

function updateProjectiles(world) {
  for (let i = world.projectiles.length - 1; i >= 0; i -= 1) {
    const pr = world.projectiles[i];
    pr.life -= STEP;
    pr.x += pr.vx * STEP;
    const foe = world.fighters.find((f) => f !== pr.owner);
    let dead = pr.life <= 0 || pr.x < ARENA.left - 60 || pr.x > ARENA.right + 60;
    if (!dead) {
      const box = bodyBox(foe);
      if (pr.x + pr.radius > box.x0 && pr.x - pr.radius < box.x1 && pr.y > box.top && pr.y < box.bottom) {
        applyHit(world, pr.owner, foe, pr.def.special, true, pr.x, pr.y);
        dead = true;
      }
    }
    for (let j = world.projectiles.length - 1; j >= 0 && !dead; j -= 1) {
      const other = world.projectiles[j];
      if (other !== pr && Math.abs(other.x - pr.x) < pr.radius + other.radius && Math.abs(other.y - pr.y) < 30) {
        burst(world, (pr.x + other.x) / 2, pr.y, '#ffffff', true);
        world.projectiles.splice(Math.max(i, j), 1);
        world.projectiles.splice(Math.min(i, j), 1);
        world.sounds.push('block');
        dead = true;
        break;
      }
    }
    if (dead && world.projectiles[i] === pr) world.projectiles.splice(i, 1);
  }
}

function resolveAttacks(world) {
  let events = 0;
  for (const f of world.fighters) {
    if (!moveIsActive(f) || f.hitDone || f.state === 'special') continue;
    const foe = world.fighters.find((o) => o !== f);
    const box = attackBox(f);
    if (!box) continue;
    if (boxesOverlap(box, bodyBox(foe))) {
      f.hitDone = true;
      const hitX = f.facing > 0 ? box.x1 : box.x0;
      const hitY = (box.top + box.bottom) / 2;
      events |= applyHit(world, f, foe, f.move, false, hitX, hitY);
    }
  }
  return events;
}

function endRound(world, winner, reason, keepBanner) {
  winner.roundsWon += 1;
  world.phase = 'roundEnd';
  world.phaseT = 0;
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    world.matchWinner = winner;
    world.phase = 'matchEnd';
    const loser = world.fighters.find((f) => f !== winner);
    loser.state = ST_KO;
    loser.t = 0;
    loser.y = GROUND_Y;
    loser.vy = 0;
    loser.onGround = true;
    winner.state = ST_WIN;
    winner.t = 0;
    winner.vx = 0;
    if (keepBanner) world.pendingBanner = { text: `${winner.def.name} WINS!`, sub: reason, dur: 3 };
    else setBanner(world, `${winner.def.name} WINS!`, reason, 3);
    world.sounds.push('win');
    return EVENT_ROUND | EVENT_MATCH;
  }
  if (keepBanner) world.pendingBanner = { text: `${winner.def.name} TAKES ROUND ${world.round}`, sub: reason, dur: 1.6 };
  else setBanner(world, `${winner.def.name} TAKES ROUND ${world.round}`, reason, 1.6);
  return EVENT_ROUND;
}

/** Advance the match one tick. `in1` and `in2` are the two players' inputs this tick. */
export function step(world, in1, in2) {
  world.sounds.length = 0;
  let events = 0;
  world.banner.t += STEP;
  world.shake = Math.max(0, world.shake - STEP * 26);

  if (world.phase === 'intro') {
    world.phaseT += STEP;
    if (world.phaseT > 0.95 && world.banner.text !== 'FIGHT!') setBanner(world, 'FIGHT!', '', 0.75);
    if (world.phaseT >= INTRO_SECONDS) {
      world.phase = 'fight';
      world.phaseT = 0;
      world.fighters[0].state = ST_IDLE;
      world.fighters[1].state = ST_IDLE;
    }
    updateParticles(world);
    return events;
  }

  if (world.phase === 'roundEnd' || world.phase === 'matchEnd') {
    world.phaseT += STEP;
    for (const f of world.fighters) {
      if (f.state === ST_KO || f.state === ST_WIN) f.t += STEP;
    }
    if (world.pendingBanner && world.banner.t >= world.banner.dur) {
      setBanner(world, world.pendingBanner.text, world.pendingBanner.sub, world.pendingBanner.dur);
      world.pendingBanner = null;
    }
    updateParticles(world);
    if (world.phase === 'roundEnd' && world.phaseT >= ROUND_END_SECONDS) {
      if (!world.replayRound) world.round += 1;
      world.replayRound = false;
      resetRound(world);
    }
    return events;
  }

  // phase === 'fight'
  if (world.hitStop > 0) {
    world.hitStop -= STEP;
    updateParticles(world);
    return events;
  }
  world.timer -= STEP;
  const [a, b] = world.fighters;
  updateFighter(world, a, b, in1);
  updateFighter(world, b, a, in2);
  separateFighters(a, b);
  events |= resolveAttacks(world);
  updateProjectiles(world);
  updateParticles(world);

  if (world.phase === 'fight' && world.timer <= 0) {
    world.timer = 0;
    const winner = a.hp === b.hp ? (a.meter >= b.meter ? a : b) : (a.hp > b.hp ? a : b);
    if (a.hp === b.hp && a.meter === b.meter) {
      setBanner(world, 'DRAW', 'Round replayed', 1.6);
      world.phase = 'roundEnd';
      world.phaseT = 0;
      world.replayRound = true;
      events |= EVENT_ROUND;
    } else {
      events |= endRound(world, winner, 'Time! Higher health takes it', false);
    }
  } else if (world.phase === 'roundEnd' && world.koWinner) {
    // A KO already moved us to roundEnd inside applyHit; award the round now, keeping the
    // K.O. banner up until it expires, then the round banner follows.
    const winner = world.koWinner;
    world.koWinner = null;
    events |= endRound(world, winner, '', true);
  }
  return events;
}

/** Read-only snapshot for the renderer: phase, timer, fighters, projectiles, particles, banner. */
export function snapshot(world) {
  return world;
}
