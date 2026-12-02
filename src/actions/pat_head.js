import { clamp, lerp } from '../core/math.js';
import { solveArmReach } from '../rig/ik.js';
import { resolveTargetPoint } from '../organs/hitboxes.js';

export default {
  id: 'pat_head',
  name: 'Xoa đầu (Pat Head)',
  duration: 2.2,
  onStart(actor, opts, ctx) {
    ctx.hitFired = false;
  },
  update(actor, t, dur, opts = {}, ctx) {
    const target = opts.target;
    const side = opts.hand === 'L' ? 'L' : 'R';
    const p = t / dur;
    const env = clamp(Math.min(p * 4, (1 - p) * 4), 0, 1);

    let targetPt = target ? resolveTargetPoint(target, 'head.crown')?.worldPos : null;
    if (!targetPt && actor.bones?.head) {
      targetPt = [actor.bones.head.wx + 50, actor.bones.head.wy - 40];
    }

    const patBob = Math.sin(t * 12) * 8 * env;
    const pt = targetPt ? [targetPt[0], targetPt[1] - 6 + patBob] : [actor.x + 60, actor.y - 120];
    const dirToTarget = target ? Math.sign(target.x - actor.x) || 1 : 1;
    const reach = actor.bones ? solveArmReach(actor.bones, side, pt, side === 'L' ? -1 : 1, env) : {};

    actor.actionState = {
      expr: 'soft',
      [`handPose${side}`]: 'open',
      yawOffset: dirToTarget * 18 * env,
      overHeadArm: side
    };
    actor.actionOverrides = {
      ...reach,
      head: { rot: dirToTarget * 3 * env }
    };

    if (!ctx.hitFired && p >= 0.35 && target) {
      ctx.hitFired = true;
      ctx.emitStage('pat', {
        actor,
        target,
        partId: 'head.crown',
        worldPos: targetPt
      });
    }
  }
};
