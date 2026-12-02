import { clamp, lerp } from '../core/math.js';
import { ik2 } from '../rig/ik.js';
import { resolveTargetPoint } from '../organs/hitboxes.js';
import { easeOutBack, easeOutExpo, easeInOutCubic } from './runner.js';

export default {
  id: 'punch',
  name: 'Đấm (Targeted Punch)',
  duration: 0.72,
  onStart(actor, opts, ctx) {
    ctx.impactFired = false;
    ctx.arcSpawned = false;
    ctx.startX = actor.x;
  },
  update(actor, t, dur, opts = {}, ctx) {
    const target = opts.target;
    const partId = opts.part || 'face.cheek.L';
    const power = clamp(opts.power ?? 0.9, 0.25, 1.4);
    const p = t / dur;

    const H = actor.getEffectiveBody().H;
    const resolved = target ? resolveTargetPoint(target, partId) : null;
    const fallbackPt = [actor.x + (opts.dirX ?? 1) * H * 1.35, actor.y - 1.2 * H];
    const targetPt = resolved ? resolved.worldPos : fallbackPt;

    const dirX = Math.sign(targetPt[0] - actor.x) || 1;
    const side = opts.hand || (dirX >= 0 ? 'R' : 'L');
    const offSide = side === 'L' ? 'R' : 'L';
    const d = side === 'L' ? -1 : 1;
    const od = offSide === 'L' ? -1 : 1;

    // Smooth step-in to optimal punching distance
    let lungeX = 0;
    if (target && opts.autoStep !== false) {
      const dx = targetPt[0] - ctx.startX;
      const absDx = Math.abs(dx);
      const idealDist = 1.32 * H;
      if (absDx > idealDist) {
        const neededStep = absDx - idealDist;
        const stepEnv = p < 0.34
          ? easeInOutCubic(p / 0.34)
          : (p < 0.64 ? 1 : easeInOutCubic(clamp((1 - p) / 0.36, 0, 1)));
        lungeX = dirX * neededStep * stepEnv;
      }
    }

    // Windup (0..0.26) -> Explosive Snap (0.26..0.44) -> Follow-through (0.44..0.62) -> Recover (0.62..1.0)
    let wind = 0;
    let strike = 0;
    if (p < 0.26) {
      wind = easeInOutCubic(p / 0.26);
    } else if (p < 0.44) {
      const k = (p - 0.26) / 0.18;
      wind = 1 - easeOutExpo(k);
      strike = easeOutExpo(k);
    } else if (p < 0.62) {
      const fk = (p - 0.44) / 0.18;
      strike = lerp(1.06, 1.0, easeOutBack(fk));
    } else {
      strike = 1 - easeInOutCubic((p - 0.62) / 0.38);
    }

    // Spawn curved anime smear arc during explosive strike phase
    if (!ctx.arcSpawned && p >= 0.30) {
      ctx.arcSpawned = true;
      const up = actor.bones?.[`upperArm.${side}`];
      const cx = up ? lerp(up.wx, targetPt[0], 0.55) : (actor.x + dirX * H * 0.8);
      const cy = up ? lerp(up.wy, targetPt[1], 0.55) : targetPt[1];
      ctx.spawnVFX?.({
        kind: 'arc',
        x: cx,
        y: cy,
        r: 0.72 * H,
        startAngle: dirX >= 0 ? -0.95 : Math.PI - 0.75,
        endAngle: dirX >= 0 ? 0.75 : Math.PI + 0.95,
        thickness: 9 * clamp(power, 0.7, 1.3),
        col: '#fff7f2',
        glowCol: '#ff7597',
        max: 0.18
      });
    }

    const yawTwist = dirX * (lerp(0, -34, wind) + lerp(0, 46, clamp(strike, 0, 1.06)));
    const torsoLean = dirX * (-8 * wind + 14 * strike);

    let armOverrides = {};
    if (strike > 0.04 && actor.bones) {
      const up = actor.bones[`upperArm.${side}`];
      const el = actor.bones[`elbow.${side}`];
      const cl = actor.bones[`clavicle.${side}`];
      if (up && el) {
        const bd = dirX >= 0 ? -1 : 1;
        const cockPt = [up.wx - dirX * 0.38 * H, up.wy + 0.08 * H];
        const reachWeight = clamp(strike, 0, 1);
        const aimPt = [lerp(cockPt[0], targetPt[0], strike), lerp(cockPt[1], targetPt[1], reachWeight)];
        const res = ik2(up, el, up.len, el.len, aimPt[0], aimPt[1], bd, -135, 135);
        armOverrides = {
          [`clavicle.${side}`]: { rot: (cl ? -d * 10 * reachWeight : 0), ignoreLimits: true },
          [`shoulder.${side}`]: { rot: -d * 10 * reachWeight, ignoreLimits: true },
          [`upperArm.${side}`]: { rot: res.u * reachWeight, ignoreLimits: true },
          [`elbow.${side}`]: { rot: res.l * reachWeight, ignoreLimits: true }
        };
      }
    } else {
      armOverrides = {
        [`upperArm.${side}`]: { rot: -dirX * 36 * wind },
        [`elbow.${side}`]: { rot: -d * 108 * wind }
      };
    }

    const stanceEnv = Math.max(wind, clamp(strike, 0, 1));
    actor.actionState = {
      expr: power > 0.65 ? 'angry' : 'confident',
      [`handPose${side}`]: 'fist',
      [`handPose${offSide}`]: 'fist',
      yawOffset: yawTwist,
      xOffset: lungeX + dirX * 14 * strike,
      overHeadArm: strike > 0.25 ? side : null
    };
    actor.actionOverrides = {
      pelvis: { rot: torsoLean * 0.4, y: 7 * stanceEnv },
      lumbar: { rot: torsoLean * 0.25 },
      abdomen: { rot: torsoLean * 0.35 },
      chest: { rot: torsoLean },
      head: { rot: -dirX * 6 * stanceEnv },
      [`upperArm.${offSide}`]: { rot: -od * 12 * stanceEnv, ignoreLimits: true },
      [`elbow.${offSide}`]: { rot: od * 116 * stanceEnv, ignoreLimits: true },
      'thigh.L': { rot: 14 * stanceEnv, ignoreLimits: true },
      'knee.L': { rot: -8 * stanceEnv, ignoreLimits: true },
      'thigh.R': { rot: -16 * stanceEnv, ignoreLimits: true },
      'knee.R': { rot: 10 * stanceEnv, ignoreLimits: true },
      ...armOverrides
    };

    if (!ctx.impactFired && p >= 0.44 && target && resolved) {
      ctx.impactFired = true;
      ctx.spawnVFX?.({
        kind: 'starburst',
        x: resolved.worldPos[0],
        y: resolved.worldPos[1],
        r: 10,
        maxR: 58 * power,
        points: 12,
        col: '#fff7c2',
        strokeCol: '#ff4d7d',
        max: 0.22
      });
      ctx.shakeCamera?.(6.2 * power, 0.16);
      ctx.emitStage('impact', {
        type: 'punch',
        actor,
        target,
        partId: resolved.partId,
        organId: resolved.organId,
        boneId: resolved.boneId,
        zone: resolved.zone,
        label: resolved.label,
        worldPos: [...resolved.worldPos],
        dirX,
        dirY: -0.15,
        power
      });
    }
  }
};
