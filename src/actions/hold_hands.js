import { clamp, lerp } from '../core/math.js';
import { solveArmReach } from '../rig/ik.js';
import { easeInOutCubic } from './runner.js';

export default {
  id: 'hold_hands',
  name: 'Nắm tay (Hold Hands)',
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

    let env = 0;
    if (p < 0.25) env = easeInOutCubic(p / 0.25);
    else if (p < 0.78) env = 1;
    else env = 1 - easeInOutCubic((p - 0.78) / 0.22);

    let stepX = 0;
    if (hasPartner) {
      const dist = Math.abs(target.x - ctx.startX);
      const idealDist = 1.24 * H;
      if (dist > idealDist) {
        stepX = dirX * (dist - idealDist) * env;
      }
    }

    const actorSide = dirX >= 0 ? 'R' : 'L';
    const targetSide = dirX >= 0 ? 'L' : 'R';

    const aPelvis = actor.bones?.pelvis;
    const tPelvis = hasPartner ? target.bones?.pelvis : null;
    const midPt = hasPartner && aPelvis && tPelvis
      ? [(aPelvis.wx + tPelvis.wx) * 0.5, (aPelvis.wy + tPelvis.wy) * 0.5 + 0.16 * H + Math.sin(t * 3.2) * 3 * env]
      : [actor.x + dirX * 0.55 * H, actor.y - 0.75 * H];

    const reachA = actor.bones ? solveArmReach(actor.bones, actorSide, midPt, dirX >= 0 ? 1 : -1, env) : {};

    actor.blushB = Math.max(actor.blushB, 0.45 * env);
    actor.actionState = {
      expr: 'smile',
      [`handPose${actorSide}`]: 'relaxed',
      yawOffset: dirX * 16 * env,
      xOffset: stepX
    };
    actor.actionOverrides = {
      ...reachA,
      head: { rot: dirX * 5 * env },
      neckUpper: { rot: dirX * 3 * env }
    };

    if (hasPartner) {
      if (ctx.hasActiveAction?.(target)) {
        ctx.droveTarget = false;
      } else {
        ctx.droveTarget = true;
        target.blushB = Math.max(target.blushB, 0.50 * env);
        target.react.expr = 'shy';
        target.react.timer = Math.max(target.react.timer, 0.45);
        const reachT = target.bones ? solveArmReach(target.bones, targetSide, midPt, targetSide === 'L' ? -1 : 1, env) : {};
        target.actionState = {
          expr: 'smile',
          [`handPose${targetSide}`]: 'relaxed',
          yawOffset: -dirX * 16 * env
        };
        target.actionOverrides = {
          ...reachT,
          head: { rot: -dirX * 5 * env },
          neckUpper: { rot: -dirX * 3 * env }
        };
      }
    }

    if (!ctx.vfxFired && p >= 0.25) {
      ctx.vfxFired = true;
      ctx.spawnVFX?.({ kind: 'aura', x: midPt[0], y: midPt[1], r: 26, maxR: 68, col: '#ffd2e4', col2: '#ffe7a3', alpha: 0.46, max: 1.5 });
      for (let i = 0; i < 8; i++) {
        ctx.spawnVFX?.({
          kind: 'sparkle',
          x: midPt[0] + (Math.random() - 0.5) * 44,
          y: midPt[1] + (Math.random() - 0.5) * 34,
          col: i % 2 ? '#fff4b8' : '#ffb8d9'
        });
      }
      ctx.spawnVFX?.({ kind: 'heart', x: midPt[0], y: midPt[1] - 10, size: 8.5 });
    }

    if (!ctx.affectionFired && p >= 0.30) {
      ctx.affectionFired = true;
      ctx.emitStage('affection', {
        type: 'hold_hands',
        actor,
        target: target || actor,
        worldPos: [...midPt]
      });
    }
  }
};
