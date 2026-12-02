import { clamp, lerp } from '../core/math.js';
import { solveArmReach } from '../rig/ik.js';
import { easeInOutCubic } from './runner.js';

export default {
  id: 'hug',
  name: 'Ôm nhau (Hug)',
  duration: 2.6,
  onStart(actor, opts, ctx) {
    ctx.startX = actor.x;
    ctx.affectionFired = false;
    ctx.vfxFired = false;
    ctx.droveTarget = false;
  },
  onEnd(actor, opts, ctx) {
    const target = opts?.target;
    if (target && target !== actor && ctx.droveTarget && !ctx.hasActiveAction?.(target)) {
      target.actionState = null;
      target.actionOverrides = null;
    }
  },
  update(actor, t, dur, opts = {}, ctx) {
    const p = t / dur;
    const H = actor.getEffectiveBody().H;
    const target = opts.target;
    const hasPartner = target && target !== actor;
    const dirX = hasPartner ? (Math.sign(target.x - ctx.startX) || 1) : (opts.dirX ?? 1);

    // Smooth step-in (0..0.28) -> Hold embrace (0.28..0.76) -> Gentle release (0.76..1.0)
    let env = 0;
    if (p < 0.28) env = easeInOutCubic(p / 0.28);
    else if (p < 0.76) env = 1;
    else env = 1 - easeInOutCubic((p - 0.76) / 0.24);

    let stepX = 0;
    if (hasPartner) {
      const dist = Math.abs(target.x - ctx.startX);
      const idealDist = 0.78 * H;
      if (dist > idealDist) {
        stepX = dirX * (dist - idealDist) * env;
      }
    }

    // Wrap both arms gently around target's upper back / shoulders
    const tChest = hasPartner && target.bones?.chest
      ? [target.bones.chest.wx, target.bones.chest.wy - 0.35 * H]
      : [actor.x + dirX * 0.55 * H, actor.y - 1.65 * H];
    const ptL = [tChest[0] + dirX * 0.14 * H, tChest[1] - 0.08 * H];
    const ptR = [tChest[0] + dirX * 0.14 * H, tChest[1] + 0.06 * H];

    const reachL = actor.bones ? solveArmReach(actor.bones, 'L', ptL, -1, env) : {};
    const reachR = actor.bones ? solveArmReach(actor.bones, 'R', ptR, 1, env) : {};

    actor.blushB = Math.max(actor.blushB, 0.58 * env);
    actor.actionState = {
      expr: 'soft',
      handPoseL: 'open',
      handPoseR: 'open',
      yawOffset: dirX * 36 * env,
      xOffset: stepX,
      overHeadArm: dirX >= 0 ? 'L' : 'R'
    };
    actor.actionOverrides = {
      ...reachL,
      ...reachR,
      chest: { rot: dirX * 8 * env },
      head: { rot: dirX * 13 * env }
    };

    if (hasPartner) {
      if (ctx.hasActiveAction?.(target)) {
        ctx.droveTarget = false;
      } else {
        ctx.droveTarget = true;
        target.blushB = Math.max(target.blushB, 0.66 * env);
        target.react.expr = 'shy';
        target.react.timer = Math.max(target.react.timer, 0.45);
        const aChest = actor.bones?.chest
          ? [actor.bones.chest.wx, actor.bones.chest.wy - 0.25 * H]
          : [target.x - dirX * 0.4 * H, target.y - 1.55 * H];
        const tReachL = target.bones ? solveArmReach(target.bones, 'L', [aChest[0], aChest[1] + 0.05 * H], -1, env * 0.85) : {};
        const tReachR = target.bones ? solveArmReach(target.bones, 'R', [aChest[0], aChest[1] - 0.05 * H], 1, env * 0.85) : {};
        target.actionState = {
          expr: 'shy',
          handPoseL: 'open',
          handPoseR: 'open',
          yawOffset: -dirX * 32 * env
        };
        target.actionOverrides = {
          ...tReachL,
          ...tReachR,
          chest: { rot: -dirX * 6 * env },
          head: { rot: -dirX * 10 * env }
        };
      }
    }

    const worldPos = hasPartner
      ? [lerp(actor.bones?.chest?.wx ?? actor.x, target.bones?.chest?.wx ?? target.x, 0.5), (target.bones?.chest?.wy ?? (target.y - 1.5 * H)) - 0.2 * H]
      : [actor.x, actor.y - 1.6 * H];

    if (!ctx.vfxFired && p >= 0.28) {
      ctx.vfxFired = true;
      ctx.spawnVFX?.({ kind: 'aura', x: worldPos[0], y: worldPos[1], r: 46, maxR: 108, col: '#ff9ec4', col2: '#ffe1a8', max: 1.7 });
      for (let i = 0; i < 6; i++) {
        ctx.spawnVFX?.({
          kind: 'heart',
          x: worldPos[0] + (Math.random() - 0.5) * 56,
          y: worldPos[1] - 12 + (Math.random() - 0.5) * 28,
          size: 6.5 + Math.random() * 4,
          vy: -24 - Math.random() * 16
        });
      }
      for (let i = 0; i < 7; i++) {
        ctx.spawnVFX?.({
          kind: 'petal',
          x: worldPos[0] + (Math.random() - 0.5) * 100,
          y: worldPos[1] - 60 - Math.random() * 35,
          vx: 14 + Math.random() * 18,
          vy: 16 + Math.random() * 16
        });
      }
    }

    if (!ctx.affectionFired && p >= 0.32) {
      ctx.affectionFired = true;
      ctx.emitStage('affection', {
        type: 'hug',
        actor,
        target: target || actor,
        worldPos
      });
    }
  }
};
