// Everything the eye sees: the dusk arena, the two fighters drawn as parametric vector
// figures (every limb placed from the fighter's state and its timer, so a punch, a block and a
// knockout each read at a glance), particles, projectiles, and the HUD. The renderer keeps only
// presentation state — the ghost health bars that drain after the real ones — and never changes
// the world.
import { ARENA, GROUND_Y, SPECIAL_COST, VIEW } from './config.js';
import { bodyBox } from './fighter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const shown = [100, 100];
  let time = 0;

  function lerp(a, b, k) {
    return a + (b - a) * k;
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, '#1c0b3d');
    g.addColorStop(0.45, '#6d2358');
    g.addColorStop(0.75, '#c14b32');
    g.addColorStop(1, '#ff8a3c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
    // Low sun with a halo.
    const sunX = 640;
    const sunY = 470;
    const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255, 214, 138, 0.85)');
    halo.addColorStop(1, 'rgba(255, 122, 60, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds.
    ctx.fillStyle = 'rgba(43, 16, 85, 0.55)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 + time * (6 + i * 2)) % 1500) - 110;
      const cy = 96 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 120, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 70, cy + 8, 80, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Temple silhouette on the horizon: stepped terraces and bell stupas.
    ctx.fillStyle = '#2a1040';
    ctx.fillRect(0, 512, VIEW.width, 96);
    for (let i = 0; i < 7; i += 1) {
      const x = 60 + i * 180;
      const w = 120 - Math.abs(i - 3) * 10;
      ctx.fillRect(x, 470 - i * 2, w, 44);
      ctx.beginPath();
      ctx.arc(x + w / 2, 468 - i * 2, 16, Math.PI, 0);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(560, 512);
    ctx.lineTo(640, 428);
    ctx.lineTo(720, 512);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(640, 424, 18, Math.PI, 0);
    ctx.fill();
  }

  function drawTorches() {
    for (const x of [150, 1130]) {
      const flick = Math.sin(time * 11 + x) * 3 + Math.sin(time * 23 + x * 2) * 2;
      ctx.strokeStyle = '#4a2c14';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x, GROUND_Y - 96);
      ctx.stroke();
      const glow = ctx.createRadialGradient(x, GROUND_Y - 108, 4, x, GROUND_Y - 108, 74);
      glow.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
      glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 80, GROUND_Y - 190, 160, 160);
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath();
      ctx.moveTo(x - 11, GROUND_Y - 98);
      ctx.quadraticCurveTo(x + flick, GROUND_Y - 142, x, GROUND_Y - 128 - Math.abs(flick));
      ctx.quadraticCurveTo(x - flick, GROUND_Y - 142, x + 11, GROUND_Y - 98);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(x - 5, GROUND_Y - 100);
      ctx.quadraticCurveTo(x, GROUND_Y - 122, x + 5, GROUND_Y - 100);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFloor() {
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
    g.addColorStop(0, '#5a3a28');
    g.addColorStop(1, '#2c1a12');
    ctx.fillStyle = g;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const y = GROUND_Y + 12 + i * 12;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    for (let i = -6; i < 14; i += 1) {
      ctx.beginPath();
      ctx.moveTo(640 + i * 130, GROUND_Y);
      ctx.lineTo(640 + i * 260, VIEW.height);
      ctx.stroke();
    }
    // Centre emblem on the floor.
    ctx.strokeStyle = 'rgba(255, 217, 138, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, GROUND_Y + 62, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, GROUND_Y + 62, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawCrowd() {
    ctx.fillStyle = 'rgba(20, 8, 32, 0.85)';
    for (let i = 0; i < 46; i += 1) {
      const x = 20 + i * 27 + Math.sin(i * 7.3) * 6;
      const bob = Math.sin(time * 2 + i * 1.7) * 3;
      const h = 26 + (i % 3) * 7;
      ctx.beginPath();
      ctx.arc(x, GROUND_Y - 4 + bob - h + 12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 11, GROUND_Y - 4 + bob - h + 18, 22, h);
      if (i % 5 === 0) {
        ctx.fillRect(x + 8, GROUND_Y - 30 + bob - h + 18, 5, 26);
      }
    }
  }

  function limb(x0, y0, x1, y1, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  /** Pose numbers for a state: lean (rad, + is toward facing), crouch 0..1, arm/leg extension. */
  function poseFor(f) {
    const t = f.t;
    const bob = Math.sin(time * 3 + (f.def.id === 'raka' ? 0 : 2)) * 2;
    const p = { lean: 0.08, crouch: 0, armExt: 0, legExt: 0, armUp: 0, bob, jumpTuck: 0 };
    switch (f.state) {
      case 'idle': p.lean = 0.1; break;
      case 'walk': p.lean = 0.16; p.legSwing = Math.sin(t * 11) * 0.9; break;
      case 'jump': p.jumpTuck = 1; p.lean = 0.05; break;
      case 'crouch': p.crouch = 1; p.lean = 0.22; break;
      case 'block': p.lean = -0.06; p.armExt = -0.4; break;
      case 'punch': {
        const k = Math.min(1, t * 60 / Math.max(1, f.move ? f.move.startup : 4));
        p.armExt = k;
        p.lean = 0.1 + k * 0.22;
        break;
      }
      case 'kick': {
        const k = Math.min(1, t * 60 / Math.max(1, f.move ? f.move.startup : 6));
        p.legExt = k;
        p.lean = 0.08 - k * 0.18;
        break;
      }
      case 'sweep': {
        const k = Math.min(1, t * 60 / Math.max(1, f.move ? f.move.startup : 8));
        p.legExt = k;
        p.crouch = 1;
        p.lean = 0.28;
        break;
      }
      case 'special': {
        const k = Math.min(1, t * 60 / Math.max(1, f.move ? f.move.startup : 11));
        p.armExt = k * 0.9;
        p.armUp = k * 0.5;
        p.lean = 0.1 + k * 0.15;
        break;
      }
      case 'hit': p.lean = -0.3; p.armExt = -0.3; break;
      case 'ko': break;
      case 'win': p.armUp = 1; p.bob = Math.abs(Math.sin(t * 5)) * -10; break;
      case 'intro': p.lean = 0.1; break;
      default: break;
    }
    return p;
  }

  function drawFighter(f, scale) {
    const s = scale || 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(s, s);
    ctx.translate(-f.x, -f.y);
    const d = f.def;
    const h = d.height;
    const dir = f.facing;
    const p = poseFor(f);
    const crouchDrop = p.crouch * h * 0.24;
    const airLift = f.y < GROUND_Y ? 0 : 0;
    void airLift;
    const feetY = f.y + p.bob * (f.state === 'win' ? 1 : 0.15);
    const hipY = feetY - h * 0.5 + crouchDrop;
    const hipX = f.x - Math.sin(p.lean) * h * 0.2;
    const shoulderY = hipY - h * 0.36 + crouchDrop * 0.4;
    const shoulderX = hipX + Math.sin(p.lean) * h * 0.3;
    const headR = h * 0.085;
    const headX = shoulderX + Math.sin(p.lean) * h * 0.1;
    const headY = shoulderY - h * 0.1;

    // Shadow.
    const heightAbove = Math.max(0, GROUND_Y - f.y);
    const shScale = Math.max(0.4, 1 - heightAbove / 500);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, 46 * shScale, 9 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.state === 'ko') {
      const y = GROUND_Y - 14;
      ctx.save();
      ctx.translate(f.x, y);
      ctx.rotate(dir * 0.06);
      limb(-52, 0, 52, 4, 26, d.pants);
      limb(-50, -4, -58, -16, 12, d.skin);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(62, -8, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.color;
      ctx.fillRect(58, -headR - 12, 12, 8);
      ctx.restore();
      ctx.restore();
      return;
    }

    const front = dir;
    const back = -dir;
    const swing = p.legSwing || 0;
    const frontFootX = f.x + front * (26 + p.legExt * 46);
    const frontFootY = feetY - p.legExt * 26 - p.jumpTuck * 26;
    const backFootX = f.x + back * (24 - swing * 14);
    const backFootY = feetY - Math.max(0, swing) * 10 - p.jumpTuck * 34;
    const frontKneeX = (hipX + frontFootX) / 2 + front * 8;
    const frontKneeY = (hipY + frontFootY) / 2 + 6;
    const backKneeX = (hipX + backFootX) / 2 - front * 6;
    const backKneeY = (hipY + backFootY) / 2 + 6;

    // Back leg, back arm.
    limb(hipX, hipY, backKneeX, backKneeY, 13, d.dark);
    limb(backKneeX, backKneeY, backFootX, backFootY, 11, d.dark);
    const backHandX = shoulderX - front * 14;
    const backHandY = shoulderY + 30;
    limb(shoulderX, shoulderY, (shoulderX + backHandX) / 2, (shoulderY + backHandY) / 2 + 8, 11, d.dark);
    limb((shoulderX + backHandX) / 2, (shoulderY + backHandY) / 2 + 8, backHandX, backHandY, 10, d.skin);

    // Torso.
    limb(hipX, hipY, shoulderX, shoulderY, 26, d.color);
    ctx.fillStyle = d.trim;
    ctx.fillRect(Math.min(hipX, shoulderX) - 4, hipY - 8, Math.abs(shoulderX - hipX) + 8, 7);
    // Belt.
    ctx.fillStyle = d.accent;
    ctx.fillRect(hipX - 16, hipY - 6, 32, 7);

    // Head.
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(headX, headY - headR * 0.25, headR, Math.PI, 0);
    ctx.fill();
    if (d.id === 'raka') {
      ctx.fillStyle = d.accent;
      ctx.fillRect(headX - headR, headY - headR - 3, headR * 2, 6);
      const wave = Math.sin(time * 9) * 4;
      ctx.beginPath();
      ctx.moveTo(headX - headR, headY - headR);
      ctx.quadraticCurveTo(headX - headR - 16, headY - headR + 8 + wave, headX - headR - 24, headY - headR + 18 + wave);
      ctx.lineTo(headX - headR - 14, headY - headR + 16);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#2c1a12';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.7, headY - headR * 0.8);
      ctx.quadraticCurveTo(headX - headR * 2.2, headY - headR * 0.4 + Math.sin(time * 6) * 3, headX - headR * 1.6, headY + headR * 1.4);
      ctx.stroke();
    }
    // Eye.
    ctx.fillStyle = '#1a0c08';
    ctx.beginPath();
    ctx.arc(headX + front * headR * 0.4, headY - headR * 0.1, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Front leg.
    limb(hipX, hipY, frontKneeX, frontKneeY, 13, d.pants);
    limb(frontKneeX, frontKneeY, frontFootX, frontFootY, 11, d.pants);
    // Front arm: guard, punch extension, or raised in victory.
    const reach = 20 + p.armExt * 58;
    const armY = shoulderY + 16 - p.armUp * 46;
    const handX = shoulderX + front * reach;
    const handY = armY + (p.armExt < 0 ? 6 : 0) - p.armUp * 10;
    const elbowX = shoulderX + front * reach * 0.45;
    const elbowY = (shoulderY + handY) / 2 + 10 - p.armUp * 8;
    limb(shoulderX, shoulderY, elbowX, elbowY, 12, d.color);
    limb(elbowX, elbowY, handX, handY, 10, d.skin);
    // Wrapped fist.
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(handX, handY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hit flash.
    if (f.state === 'hit' && f.t < 0.12) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(headX, headY, headR + 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Special charge glow.
    if (f.state === 'special') {
      const glowR = 26 + Math.sin(time * 20) * 6;
      const g = ctx.createRadialGradient(handX, handY, 2, handX, handY, glowR);
      g.addColorStop(0, d.projectile.core);
      g.addColorStop(0.5, d.projectile.color);
      g.addColorStop(1, 'rgba(255, 122, 46, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(handX, handY, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProjectiles(world) {
    for (const pr of world.projectiles) {
      const p = pr.def.projectile;
      const trail = ctx.createLinearGradient(pr.x - pr.vx * 0.09, pr.y, pr.x, pr.y);
      trail.addColorStop(0, 'rgba(255, 255, 255, 0)');
      trail.addColorStop(1, p.color);
      ctx.strokeStyle = trail;
      ctx.lineWidth = pr.radius * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pr.x - pr.vx * 0.09, pr.y);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();
      const g = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.radius * 1.8);
      g.addColorStop(0, p.core);
      g.addColorStop(0.45, p.color);
      g.addColorStop(1, 'rgba(255, 122, 46, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.core;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(world) {
    for (const pt of world.particles) {
      const k = Math.max(0, pt.life / pt.maxLife);
      if (pt.kind === 'spark') {
        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = k;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - pt.vx * 0.03, pt.y - pt.vy * 0.03);
        ctx.stroke();
      } else if (pt.kind === 'ring') {
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = k * 0.8;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size + (1 - k) * 46, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'dust') {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = k * 0.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.6 - k * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = k;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function healthBar(x, y, w, hp, ghost, alignRight, color) {
    ctx.save();
    // A right-aligned bar grows from its right edge: mirror around the bar's right side.
    ctx.translate(x + (alignRight ? w : 0), y);
    if (alignRight) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(10, 4, 20, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w - 14, 26);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    const innerW = w - 8;
    ctx.fillStyle = '#3d0d0d';
    ctx.fillRect(4, 4, innerW, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(4, 4, innerW * (ghost / 100), 18);
    const grad = ctx.createLinearGradient(0, 0, innerW, 0);
    grad.addColorStop(0, '#ffdf3d');
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, '#a31212');
    ctx.fillStyle = grad;
    ctx.fillRect(4, 4, innerW * (hp / 100), 18);
    ctx.restore();
  }

  function drawHUD(world, screen) {
    const [a, b] = world.fighters;
    for (let i = 0; i < 2; i += 1) {
      const f = world.fighters[i];
      shown[i] = lerp(shown[i], f.hp, 0.06);
      if (Math.abs(shown[i] - f.hp) < 0.4) shown[i] = f.hp;
    }
    ctx.textBaseline = 'alphabetic';
    // Names and round pips.
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(a.def.name, 62, 42);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, 1218, 42);
    for (let i = 0; i < 2; i += 1) {
      const cx = 62 + i * 30;
      ctx.fillStyle = i < a.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(cx, 58, 7, 0, Math.PI * 2);
      ctx.fill();
      const cx2 = 1218 - i * 30;
      ctx.fillStyle = i < b.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(cx2, 58, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    healthBar(60, 66, 500, a.hp, shown[0], false, '#e8442e');
    healthBar(720, 66, 500, b.hp, shown[1], true, '#19b8a6');
    // Timer.
    ctx.fillStyle = '#14081f';
    ctx.beginPath();
    ctx.arc(640, 82, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = world.timer <= 10 && world.phase === 'fight' ? '#ff5a3c' : '#ffffff';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(world.timer)), 640, 93);
    // Meter bars.
    for (let i = 0; i < 2; i += 1) {
      const f = world.fighters[i];
      const x = i === 0 ? 60 : 1000;
      const ready = f.meter >= SPECIAL_COST;
      ctx.fillStyle = 'rgba(10, 4, 20, 0.8)';
      ctx.fillRect(x, 668, 220, 16);
      const mg = ctx.createLinearGradient(x, 0, x + 220, 0);
      mg.addColorStop(0, '#7a5cff');
      mg.addColorStop(1, ready ? '#ffd23d' : '#b18cff');
      ctx.fillStyle = mg;
      ctx.fillRect(x + 2, 670, 216 * (f.meter / 100), 12);
      ctx.strokeStyle = ready ? '#ffd23d' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = ready ? 2 : 1;
      ctx.strokeRect(x, 668, 220, 16);
      ctx.fillStyle = ready ? '#ffd23d' : '#cfc4ee';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = i === 0 ? 'left' : 'right';
      ctx.fillText(ready ? `${f.def.projectile.name.toUpperCase()} READY — ${i === 0 ? 'H' : 'L'}` : 'METER', i === 0 ? x : x + 220, 660);
    }
    // Round banner — the results screen draws its own banner, so skip it there.
    const bn = world.banner;
    if (screen !== SCREEN_OVER && bn.t < bn.dur) {
      const k = Math.min(1, bn.t / 0.18);
      const pop = 1 + (1 - k) * 0.6;
      const alpha = bn.t > bn.dur - 0.25 ? Math.max(0, (bn.dur - bn.t) / 0.25) : 1;
      ctx.save();
      ctx.translate(640, 300);
      ctx.scale(pop, pop);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.font = '900 92px system-ui, sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeStyle = 'rgba(20, 4, 32, 0.9)';
      ctx.strokeText(bn.text, 0, 0);
      const tg = ctx.createLinearGradient(0, -70, 0, 10);
      tg.addColorStop(0, '#fff3c4');
      tg.addColorStop(0.5, '#ffd23d');
      tg.addColorStop(1, '#ff7a2e');
      ctx.fillStyle = tg;
      ctx.fillText(bn.text, 0, 0);
      if (bn.sub) {
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeText(bn.sub, 0, 48);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(bn.sub, 0, 48);
      }
      ctx.restore();
    }
  }

  function controlsLine(y) {
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.textAlign = 'center';
  }

  function drawTitle(world) {
    const [a, b] = world.fighters;
    ctx.textAlign = 'center';
    ctx.font = '900 118px system-ui, sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(20, 4, 32, 0.95)';
    ctx.strokeText('SENJA DUEL', 640, 168);
    const tg = ctx.createLinearGradient(0, 70, 0, 175);
    tg.addColorStop(0, '#fff3c4');
    tg.addColorStop(0.55, '#ffd23d');
    tg.addColorStop(1, '#ff7a2e');
    ctx.fillStyle = tg;
    ctx.fillText('SENJA DUEL', 640, 168);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Two fighters. One keyboard. Dusk decides.', 640, 210);
    // Fighter plates, above each fighter's head.
    for (const [f, x] of [[a, 430], [b, 850]]) {
      ctx.font = '900 40px system-ui, sans-serif';
      ctx.fillStyle = f.def.color;
      ctx.fillText(f.def.name, x, 330);
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillStyle = '#e8ddff';
      ctx.fillText(f.def.title, x, 356);
    }
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('RAKA — A/D move · W jump · S block · F punch · G kick · H Ember Wave', 640, 548);
    ctx.fillText('SINTA — ←/→ move · ↑ jump · ↓ block · J punch · K kick · L Wind Blade', 640, 576);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#cfc4ee';
    ctx.fillText('Best of 3 rounds · 60 seconds · First to 2 wins · Hold back to block', 640, 612);
    const pulse = 0.65 + Math.sin(time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23d';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 668);
    ctx.globalAlpha = 1;
  }

  function drawOver(world) {
    ctx.fillStyle = 'rgba(16, 5, 32, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = world.matchWinner;
    ctx.textAlign = 'center';
    ctx.font = '900 96px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20, 4, 32, 0.95)';
    const text = w ? `${w.def.name} WINS!` : 'DRAW';
    ctx.strokeText(text, 640, 300);
    const tg = ctx.createLinearGradient(0, 220, 0, 305);
    tg.addColorStop(0, '#fff3c4');
    tg.addColorStop(1, '#ff7a2e');
    ctx.fillStyle = tg;
    ctx.fillText(text, 640, 300);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(w ? `${w.def.name} takes the dusk — ${w.roundsWon} rounds to ${world.fighters.find((f) => f !== w).roundsWon}` : 'Evenly matched under the dusk sun', 640, 350);
    const pulse = 0.65 + Math.sin(time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23d';
    ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 420);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16, 5, 32, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#cfc4ee';
    ctx.fillText('P or Esc to resume', 640, 388);
  }

  function draw(world, screen) {
    time += 1 / 60;
    ctx.save();
    if (world.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    drawSky();
    drawCrowd();
    drawFloor();
    drawTorches();
    if (screen === SCREEN_TITLE) {
      // Dim the arena first so the fighters and text read, then draw the fighters at full
      // brightness over the dimmed background.
      ctx.fillStyle = 'rgba(16, 5, 32, 0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawFighter(world.fighters[0], 1.3);
      drawFighter(world.fighters[1], 1.3);
      drawParticles(world);
      drawTitle(world);
    } else {
      for (const f of world.fighters) drawFighter(f);
      drawProjectiles(world);
      drawParticles(world);
      drawHUD(world, screen);
      if (screen === SCREEN_OVER) drawOver(world);
      if (screen === SCREEN_PAUSED) drawPaused();
    }
    ctx.restore();
  }

  return { draw };
}
