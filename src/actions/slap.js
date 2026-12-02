import { clamp, lerp } from '../core/math.js';
import { solveArmReach } from '../rig/ik.js';
import { resolveTargetPoint } from '../organs/hitboxes.js';

export default {
  id: 'slap',
  name: 'Tát (Slap)',
  duration: 0.62,
  onStart(actor, opts, ctx) {
    ctx.impactFired = false;
    ctx.startX = actor.x;
  },
  update(actor, t, dur, opts = {}, ctx) {
    const target = opts.target;
    const partId = opts.part || 'face.cheek.L';
    const power = clamp(opts.power ?? 0.7, 0.2, 1.3);
    const p = t / dur;
    const H = actor.getEffectiveBody().H;

    const resolved = target ? resolveTargetPoint(target, partId) : null;
    const targetPt = resolved ? resolved.worldPos : [actor.x + (opts.dirX ?? 1) * H * 1.3, actor.y - 1.4 * H];
    const dirX = Math.sign(targetPt[0] - actor.x) || 1;
    const side = opts.hand || (dirX >= 0 ? 'L' : 'R');
    const d = side === 'L' ? -1 : 1;

    let lungeX = 0;
    if (target && opts.autoStep !== false) {
      const dx = targetPt[0] - ctx.startX;
      if (Math.abs(dx) > 1.55 * H) {
        const env = p < 0.4 ? p / 0.4 : (p < 0.65 ? 1 : clamp((1 - p) / 0.35, 0, 1));
        lungeX = dirX * (Math.abs(dx) - 1.45 * H) * env;
      }
    }

    const wind = p < 0.30 ? p / 0.30 : clamp(1 - (p - 0.30) / 0.14, 0, 1);
    const strike = p < 0.30 ? 0 : (p < 0.44 ? (p - 0.30) / 0.14 : (p < 0.60 ? 1 : clamp(1 - (p - 0.60) / 0.40, 0, 1)));

    let armOverrides = {};
    if (strike > 0.05 && actor.bones) {
      const sh = actor.bones[`shoulder.${side}`];
      const windPt = sh ? [sh.wx + dirX * 0.6 * H, sh.wy - 0.2 * H] : targetPt;
      const aimPt = [lerp(windPt[0], targetPt[0], strike), lerp(windPt[1], targetPt[1], strike)];
      armOverrides = solveArmReach(actor.bones, side, aimPt, d, strike);
    } else {
      armOverrides = {
        [`upperArm.${side}`]: { rot: d * 105 * wind },
        [`elbow.${side}`]: { rot: -d * 35 * wind }
      };
    }

    actor.actionState = {
      expr: 'angry',
      [`handPose${side}`]: 'open',
      yawOffset: dirX * (-20 * wind + 26 * strike),
      xOffset: lungeX,
      overHeadArm: strike > 0.25 ? side : null
    };
    actor.actionOverrides = {
      chest: { rot: dirX * 10 * strike },
      ...armOverrides
    };

    if (!ctx.impactFired && p >= 0.44 && target && resolved) {
      ctx.impactFired = true;
      ctx.emitStage('impact', {
        type: 'slap',
        actor,
        target,
        partId: resolved.partId,
        organId: resolved.organId,
        boneId: resolved.boneId,
        zone: resolved.zone,
        label: resolved.label,
        worldPos: [...resolved.worldPos],
        dirX,
        dirY: -0.05,
        power: power * 0.72
      });
    }
  }
};
