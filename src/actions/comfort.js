import { clamp } from '../core/math.js';
import { solveArmReach } from '../rig/ik.js';
import { resolveTargetPoint } from '../organs/hitboxes.js';
import { easeInOutCubic } from './runner.js';

export default {
  id: 'comfort',
  name: 'An ủi (Comfort)',
  duration: 2.5,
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
    const side = opts.hand || (dirX >= 0 ? 'R' : 'L');

    let env = 0;
    if (p < 0.24) env = easeInOutCubic(p / 0.24);
    else if (p < 0.78) env = 1;
    else env = 1 - easeInOutCubic((p - 0.78) / 0.22);

    let stepX = 0;
    if (hasPartner) {
      const dist = Math.abs(target.x - ctx.startX);
      const idealDist = 1.05 * H;
      if (dist > idealDist) {
        stepX = dirX * (dist - idealDist) * env;
      }
    }

    const headPt = hasPartner
      ? resolveTargetPoint(target, 'head.crown')?.worldPos
      : [actor.x + dirX * 0.55 * H, actor.y - 1.9 * H];
    const patBob = Math.sin(t * 10) * 6 * env;
    const reachPt = headPt ? [headPt[0], headPt[1] - 4 + patBob] : [actor.x + dirX * 48, actor.y - 120];
    const reach = actor.bones ? solveArmReach(actor.bones, side, reachPt, side === 'L' ? -1 : 1, env) : {};

    actor.blushB = Math.max(actor.blushB, 0.30 * env);
    actor.actionState = {
      expr: 'soft',
      [`handPose${side}`]: 'open',
      yawOffset: dirX * 22 * env,
      xOffset: stepX,
      overHeadArm: side
    };
    actor.actionOverrides = {
      ...reach,
      head: { rot: dirX * 6 * env },
      chest: { rot: dirX * 4 * env }
    };

    // Clear target's crying state smoothly into relieved soft/smile
    if (hasPartner && p >= 0.25) {
      if (ctx.hasActiveAction?.(target)) {
        // Gently stop active cry animation if target is currently crying
        ctx.stopAction?.(target);
      }
      target.clearMarks?.('tears');
      target.react.flinch = 0;
      const calmExpr = p > 0.58 ? 'smile' : 'soft';
      target.react.expr = calmExpr;
      target.react.timer = Math.max(target.react.timer, 0.6);
      target.blushB = Math.max(target.blushB, 0.38 * env);
      ctx.droveTarget = true;
      target.actionState = {
        expr: calmExpr,
        yawOffset: -dirX * 14 * env
      };
      target.actionOverrides = {
        head: { rot: -dirX * 5 * env }
      };
    }

    const worldPos = reachPt;
    if (!ctx.vfxFired && p >= 0.28) {
      ctx.vfxFired = true;
      ctx.spawnVFX?.({ kind: 'aura', x: worldPos[0], y: worldPos[1] + 18, r: 38, maxR: 92, col: '#ffe29a', col2: '#ffc9de', alpha: 0.42, max: 1.5 });
      for (let i = 0; i < 9; i++) {
        ctx.spawnVFX?.({
          kind: 'sparkle',
          x: worldPos[0] + (Math.random() - 0.5) * 68,
          y: worldPos[1] + 10 + (Math.random() - 0.5) * 52,
          col: '#ffe89e'
        });
      }
    }

    if (!ctx.affectionFired && p >= 0.30) {
      ctx.affectionFired = true;
      ctx.emitStage('affection', {
        type: 'comfort',
        actor,
        target: target || actor,
        worldPos: [...worldPos]
      });
    }
  }
};
