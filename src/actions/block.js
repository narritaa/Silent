import { clamp } from '../core/math.js';
import { easeOutExpo, easeInOutCubic } from './runner.js';

export default {
  id: 'block',
  name: 'Đỡ đòn (Parry Block)',
  duration: 0.72,
  onStart(actor, opts, ctx) {
    ctx.shieldSpawned = false;
    ctx.evEmitted = false;
  },
  update(actor, t, dur, opts = {}, ctx) {
    const p = t / dur;
    const H = actor.getEffectiveBody().H;
    const target = opts.target;
    const dirX = target ? (Math.sign(target.x - actor.x) || 1) : (opts.dirX ?? 1);

    let env = 0;
    if (p < 0.22) {
      env = easeOutExpo(p / 0.22);
    } else if (p < 0.66) {
      env = 1;
    } else {
      env = 1 - easeInOutCubic((p - 0.66) / 0.34);
    }

    const shieldX = actor.x + dirX * 0.45 * H;
    const shieldY = actor.y - 1.7 * H;

    if (!ctx.shieldSpawned && p >= 0.16) {
      ctx.shieldSpawned = true;
      ctx.spawnVFX?.({
        kind: 'shield',
        x: shieldX,
        y: shieldY,
        r: 14,
        maxR: 56,
        dirX,
        col: '#5ce1ff',
        coreCol: '#e0fbff',
        max: 0.36
      });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6 - 0.5) * 1.8 + (dirX >= 0 ? 0 : Math.PI);
        const spd = 110 + Math.random() * 110;
        ctx.spawnVFX?.({
          kind: 'spark',
          x: shieldX,
          y: shieldY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          gravity: 0,
          col: i % 2 ? '#7ce8ff' : '#ffffff',
          max: 0.24
        });
      }
      ctx.shakeCamera?.(3.8, 0.12);
    }

    if (!ctx.evEmitted && p >= 0.18) {
      ctx.evEmitted = true;
      ctx.emitStage('block', {
        actor,
        target: target || null,
        dirX,
        worldPos: [shieldX, shieldY]
      });
    }

    actor.actionState = {
      expr: 'angry',
      handPoseL: 'fist',
      handPoseR: 'fist',
      yawOffset: dirX * 16 * env,
      xOffset: -dirX * 10 * env,
      overHeadArm: 'R'
    };
    actor.actionOverrides = {
      pelvis: { rot: -dirX * 6 * env, y: 8 * env },
      chest: { rot: -dirX * 8 * env },
      head: { rot: dirX * 10 * env },
      'clavicle.L': { rot: 10 * env, ignoreLimits: true },
      'upperArm.L': { rot: 46 * env, ignoreLimits: true },
      'elbow.L': { rot: -124 * env, ignoreLimits: true },
      'clavicle.R': { rot: -10 * env, ignoreLimits: true },
      'upperArm.R': { rot: -46 * env, ignoreLimits: true },
      'elbow.R': { rot: 124 * env, ignoreLimits: true },
      'thigh.L': { rot: 14 * env, ignoreLimits: true },
      'knee.L': { rot: -12 * env, ignoreLimits: true },
      'thigh.R': { rot: -14 * env, ignoreLimits: true },
      'knee.R': { rot: 12 * env, ignoreLimits: true }
    };
  }
};
