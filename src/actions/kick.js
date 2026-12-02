import { clamp, lerp } from '../core/math.js';
import { ik2 } from '../rig/ik.js';
import { resolveTargetPoint } from '../organs/hitboxes.js';
import { easeOutBack, easeOutExpo, easeInOutCubic } from './runner.js';

export default {
  id: 'kick',
  name: 'Đá (Targeted Kick)',
  duration: 0.78,
  onStart(actor, opts, ctx) {
    ctx.impactFired = false;
    ctx.arcSpawned = false;
    ctx.startX = actor.x;
  },
  update(actor, t, dur, opts = {}, ctx) {
    const target = opts.target;
    const partId = opts.part || 'abdomen';
    const power = clamp(opts.power ?? 0.95, 0.3, 1.5);
    const p = t / dur;
    const H = actor.getEffectiveBody().H;

    const resolved = target ? resolveTargetPoint(target, partId) : null;
    const targetPt = resolved ? resolved.worldPos : [actor.x + (opts.dirX ?? 1) * H * 1.5, actor.y - 0.3 * H];
    const dirX = Math.sign(targetPt[0] - actor.x) || 1;
    const legSide = opts.leg || (dirX >= 0 ? 'R' : 'L');
    const plantSide = legSide === 'L' ? 'R' : 'L';

    // Step within kicking range
    let lungeX = 0;
    if (target && opts.autoStep !== false) {
      const dx = targetPt[0] - ctx.startX;
      const absDx = Math.abs(dx);
      const idealDist = 1.85 * H;
      if (absDx > idealDist) {
        const stepEnv = p < 0.36
          ? easeInOutCubic(p / 0.36)
          : (p < 0.65 ? 1 : easeInOutCubic(clamp((1 - p) / 0.35, 0, 1)));
        lungeX = dirX * (absDx - idealDist) * stepEnv;
      }
    }

    const chamber = p < 0.28
      ? easeInOutCubic(p / 0.28)
      : (1 - easeOutExpo(clamp((p - 0.28) / 0.16, 0, 1)));

    let strike = 0;
    if (p < 0.26) strike = 0;
    else if (p < 0.45) strike = easeOutExpo((p - 0.26) / 0.19);
    else if (p < 0.62) strike = lerp(1.05, 1.0, easeOutBack((p - 0.45) / 0.17));
    else strike = 1 - easeInOutCubic((p - 0.62) / 0.38);

    const env = Math.max(chamber, clamp(strike, 0, 1));

    // Spawn curved anime smear arc along high/mid kick sweep
    if (!ctx.arcSpawned && p >= 0.31) {
      ctx.arcSpawned = true;
      const th = actor.bones?.[`thigh.${legSide}`];
      const cx = th ? lerp(th.wx, targetPt[0], 0.48) : (actor.x + dirX * H * 0.9);
      const cy = th ? lerp(th.wy, targetPt[1], 0.48) : targetPt[1];
      ctx.spawnVFX?.({
        kind: 'arc',
        x: cx,
        y: cy,
        r: 1.05 * H,
        startAngle: dirX >= 0 ? -0.65 : Math.PI - 1.15,
        endAngle: dirX >= 0 ? 1.15 : Math.PI + 0.65,
        thickness: 11 * clamp(power, 0.75, 1.35),
        col: '#fff7f2',
        glowCol: '#ff5c8a',
        max: 0.2
      });
    }

    let legOverrides = {};
    if (strike > 0.04 && actor.bones) {
      const th = actor.bones[`thigh.${legSide}`];
      const kn = actor.bones[`knee.${legSide}`];
      if (th && kn) {
        const bd = dirX >= 0 ? -1 : 1;
        const reachWeight = clamp(strike, 0, 1);
        const ik = ik2(th, kn, th.len, kn.len, targetPt[0], targetPt[1], bd, -130, 130);
        legOverrides = {
          [`thigh.${legSide}`]: { rot: ik.u * reachWeight, ignoreLimits: true },
          [`knee.${legSide}`]: { rot: ik.l * reachWeight, ignoreLimits: true },
          [`ankle.${legSide}`]: { rot: -dirX * 18 * reachWeight, ignoreLimits: true },
          [`foot.${legSide}`]: { rot: dirX * 22 * reachWeight, ignoreLimits: true }
        };
      }
    } else {
      legOverrides = {
        [`thigh.${legSide}`]: { rot: -dirX * 72 * chamber, ignoreLimits: true },
        [`knee.${legSide}`]: { rot: dirX * 92 * chamber, ignoreLimits: true }
      };
    }

    actor.actionState = {
      expr: 'angry',
      handPoseL: 'fist',
      handPoseR: 'fist',
      yawOffset: dirX * 64 * env,
      xOffset: lungeX
    };
    actor.actionOverrides = {
      pelvis: { rot: -dirX * 20 * env, y: 6 * env },
      lumbar: { rot: -dirX * 8 * env },
      abdomen: { rot: -dirX * 10 * env },
      chest: { rot: -dirX * 10 * env },
      head: { rot: dirX * 16 * env },
      [`thigh.${plantSide}`]: { rot: -dirX * 8 * env, ignoreLimits: true },
      [`knee.${plantSide}`]: { rot: dirX * 6 * env, ignoreLimits: true },
      'upperArm.L': { rot: 22 * env, ignoreLimits: true },
      'elbow.L': { rot: -108 * env, ignoreLimits: true },
      'upperArm.R': { rot: -22 * env, ignoreLimits: true },
      'elbow.R': { rot: 108 * env, ignoreLimits: true },
      ...legOverrides
    };

    if (!ctx.impactFired && p >= 0.45 && target && resolved) {
      ctx.impactFired = true;
      ctx.spawnVFX?.({
        kind: 'starburst',
        x: resolved.worldPos[0],
        y: resolved.worldPos[1],
        r: 12,
        maxR: 66 * power,
        points: 12,
        col: '#fff7c2',
        strokeCol: '#ff4d7d',
        max: 0.24
      });
      ctx.shakeCamera?.(7.2 * power, 0.18);
      ctx.emitStage('impact', {
        type: 'kick',
        actor,
        target,
        partId: resolved.partId,
        organId: resolved.organId,
        boneId: resolved.boneId,
        zone: resolved.zone,
        label: resolved.label,
        worldPos: [...resolved.worldPos],
        dirX,
        dirY: -0.25,
        power: power * 1.15
      });
    }
  }
};
