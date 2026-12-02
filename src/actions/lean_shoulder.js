import { clamp, lerp } from '../core/math.js';
import { easeInOutCubic } from './runner.js';

export default {
  id: 'lean_shoulder',
  name: 'Tựa vai (Lean on Shoulder)',
  duration: 2.8,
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
    if (p < 0.28) env = easeInOutCubic(p / 0.28);
    else if (p < 0.76) env = 1;
    else env = 1 - easeInOutCubic((p - 0.76) / 0.24);

    let stepX = 0;
    if (hasPartner) {
      const dist = Math.abs(target.x - ctx.startX);
      const idealDist = 0.74 * H;
      if (dist > idealDist) {
        stepX = dirX * (dist - idealDist) * env;
      }
    }

    const innerSide = dirX >= 0 ? 'R' : 'L';
    const sd = innerSide === 'L' ? -1 : 1;

    actor.blushB = Math.max(actor.blushB, 0.48 * env);
    actor.actionState = {
      expr: 'soft',
      handPoseL: 'relaxed',
      handPoseR: 'relaxed',
      yawOffset: dirX * 14 * env,
      xOffset: stepX
    };
    actor.actionOverrides = {
      lumbar: { rot: dirX * 4 * env },
      abdomen: { rot: dirX * 6 * env },
      chest: { rot: dirX * 11 * env },
      neckUpper: { rot: dirX * 8 * env },
      head: { rot: dirX * 22 * env },
      [`upperArm.${innerSide}`]: { rot: -sd * 12 * env },
      [`elbow.${innerSide}`]: { rot: sd * 18 * env }
    };

    if (hasPartner) {
      if (ctx.hasActiveAction?.(target)) {
        ctx.droveTarget = false;
      } else {
        ctx.droveTarget = true;
        target.blushB = Math.max(target.blushB, 0.42 * env);
        target.react.expr = 'soft';
        target.react.timer = Math.max(target.react.timer, 0.5);
        target.actionState = {
          expr: 'soft',
          handPoseL: 'relaxed',
          handPoseR: 'relaxed',
          yawOffset: -dirX * 10 * env
        };
        target.actionOverrides = {
          head: { rot: -dirX * 11 * env },
          neckUpper: { rot: -dirX * 4 * env }
        };
      }
    }

    const worldPos = hasPartner
      ? [lerp(actor.bones?.head?.wx ?? actor.x, target.bones?.chest?.wx ?? target.x, 0.55), (target.bones?.chest?.wy ?? (target.y - 1.6 * H)) - 0.45 * H]
      : [actor.x, actor.y - 1.8 * H];

    if (!ctx.vfxFired && p >= 0.30) {
      ctx.vfxFired = true;
      ctx.spawnVFX?.({ kind: 'aura', x: worldPos[0], y: worldPos[1], r: 42, maxR: 98, col: '#ffb3d1', col2: '#ffe1a8', alpha: 0.4, max: 1.7 });
      for (let i = 0; i < 5; i++) {
        ctx.spawnVFX?.({
          kind: 'heart',
          x: worldPos[0] + (Math.random() - 0.5) * 48,
          y: worldPos[1] - 10 + (Math.random() - 0.5) * 20,
          size: 6.5 + Math.random() * 3.5,
          vy: -22 - Math.random() * 14
        });
      }
      for (let i = 0; i < 4; i++) {
        ctx.spawnVFX?.({
          kind: 'sparkle',
          x: worldPos[0] + (Math.random() - 0.5) * 60,
          y: worldPos[1] + (Math.random() - 0.5) * 40,
          col: '#fff4b8'
        });
      }
    }

    if (!ctx.affectionFired && p >= 0.35) {
      ctx.affectionFired = true;
      ctx.emitStage('affection', {
        type: 'lean_shoulder',
        actor,
        target: target || actor,
        worldPos
      });
    }
  }
};
