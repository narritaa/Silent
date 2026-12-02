import { clamp } from '../core/math.js';
import { solveArmReach } from '../rig/ik.js';
import { easeOutBack, easeInOutCubic } from './runner.js';

export default {
  id: 'confess',
  name: 'Tỏ tình (Confess)',
  duration: 2.8,
  onStart(actor, opts, ctx) {
    ctx.startX = actor.x;
    ctx.affectionFired = false;
    ctx.cascadeSpawned = false;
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

    let stepEnv = 0;
    if (p < 0.24) stepEnv = easeOutBack(p / 0.24);
    else if (p < 0.80) stepEnv = 1;
    else stepEnv = 1 - easeInOutCubic((p - 0.80) / 0.20);

    const env = clamp(stepEnv, 0, 1.05);

    // Step forward gently toward target without crowding
    let stepX = dirX * 18 * env;
    if (hasPartner) {
      const dist = Math.abs(target.x - ctx.startX);
      if (dist > 1.75 * H) {
        stepX = dirX * Math.min(dist - 1.55 * H, 46) * env;
      }
    }

    // Place right hand gently over chest/heart while stepping forward shyly
    const heartPt = actor.bones?.chest
      ? [actor.bones.chest.wx - dirX * 0.04 * H, actor.bones.chest.wy - 0.36 * H]
      : [actor.x, actor.y - 1.55 * H];
    const handToHeart = actor.bones ? solveArmReach(actor.bones, 'R', heartPt, 1, clamp(env, 0, 1)) : {};

    actor.blushB = Math.max(actor.blushB, 0.74 * clamp(env, 0, 1));
    actor.actionState = {
      expr: 'shy',
      handPoseL: 'relaxed',
      handPoseR: 'open',
      yawOffset: dirX * 26 * clamp(env, 0, 1),
      xOffset: stepX,
      overHeadArm: env > 0.25 ? 'R' : null
    };
    actor.actionOverrides = {
      ...handToHeart,
      chest: { rot: dirX * 6 * clamp(env, 0, 1) },
      head: { rot: -dirX * 7 * clamp(env, 0, 1) },
      'upperArm.L': { rot: 14 * clamp(env, 0, 1) },
      'elbow.L': { rot: -16 * clamp(env, 0, 1) }
    };

    if (hasPartner) {
      if (ctx.hasActiveAction?.(target)) {
        ctx.droveTarget = false;
      } else {
        ctx.droveTarget = true;
        target.blushB = Math.max(target.blushB, 0.68 * clamp(env, 0, 1));
        const tExpr = p < 0.42 ? 'surprised' : 'shy';
        target.react.expr = tExpr;
        target.react.timer = Math.max(target.react.timer, 0.5);
        target.actionState = {
          expr: tExpr,
          handPoseL: 'open',
          handPoseR: 'open',
          yawOffset: -dirX * 22 * clamp(env, 0, 1)
        };
        target.actionOverrides = {
          head: { rot: dirX * 4 * clamp(env, 0, 1) }
        };
      }
    }

    const midX = hasPartner ? (actor.x + target.x) * 0.5 : actor.x;
    const midY = actor.y - 1.5 * H;

    if (!ctx.cascadeSpawned && p >= 0.22) {
      ctx.cascadeSpawned = true;
      ctx.spawnVFX?.({ kind: 'aura', x: midX, y: midY, r: 52, maxR: 120, col: '#ffb3d6', col2: '#fff0b8', max: 2.0 });
      for (let i = 0; i < 15; i++) {
        ctx.spawnVFX?.({
          kind: 'petal',
          x: midX + (Math.random() - 0.5) * 145,
          y: midY - 70 - Math.random() * 60,
          vx: 16 + Math.random() * 26,
          vy: 16 + Math.random() * 20
        });
      }
      for (let i = 0; i < 9; i++) {
        ctx.spawnVFX?.({
          kind: 'sparkle',
          x: midX + (Math.random() - 0.5) * 95,
          y: midY - 15 + (Math.random() - 0.5) * 70,
          col: i % 2 ? '#fff4b8' : '#ffd1e8'
        });
      }
    }

    if (!ctx.affectionFired && p >= 0.34) {
      ctx.affectionFired = true;
      ctx.emitStage('affection', {
        type: 'confess',
        actor,
        target: target || actor,
        worldPos: [midX, midY]
      });
    }
  }
};
