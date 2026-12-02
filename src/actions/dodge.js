import { clamp } from '../core/math.js';
import { easeOutExpo, easeInOutCubic } from './runner.js';

export default {
  id: 'dodge',
  name: 'Né đòn (Dodge)',
  duration: 0.56,
  onStart(actor, opts, ctx) {
    ctx.vfxSpawned = false;
    ctx.evEmitted = false;
  },
  update(actor, t, dur, opts = {}, ctx) {
    const p = t / dur;
    const H = actor.getEffectiveBody().H;
    const target = opts.target;
    const dirX = target ? (Math.sign(target.x - actor.x) || 1) : (opts.dirX ?? 1);

    // Quick explosive back-sway (0..0.34) -> Hold/slide (0.34..0.55) -> Smooth recovery (0.55..1.0)
    let env = 0;
    if (p < 0.34) {
      env = easeOutExpo(p / 0.34);
    } else if (p < 0.55) {
      env = 1;
    } else {
      env = 1 - easeInOutCubic((p - 0.55) / 0.45);
    }

    if (!ctx.vfxSpawned && p >= 0.08) {
      ctx.vfxSpawned = true;
      const baseX = actor.x;
      const baseY = actor.y - 1.1 * H;
      // Anime speed-line streaks along the dodge trajectory
      for (let i = 0; i < 7; i++) {
        const yy = baseY + (i - 3) * 0.28 * H;
        ctx.spawnVFX?.({
          kind: 'spark',
          x: baseX + dirX * 14,
          y: yy,
          vx: -dirX * (260 + Math.random() * 140),
          vy: (Math.random() - 0.5) * 18,
          drag: 0.88,
          gravity: 0,
          size: 2.0 + Math.random() * 1.2,
          col: i % 2 ? '#a8f0ff' : '#ffffff',
          max: 0.24
        });
      }
      ctx.spawnVFX?.({
        kind: 'ring',
        x: baseX,
        y: actor.groundY - 4,
        r: 6,
        maxR: 34,
        lineWidth: 2,
        col: '#cdeeff',
        max: 0.22
      });
    }

    if (!ctx.evEmitted && p >= 0.14) {
      ctx.evEmitted = true;
      ctx.emitStage('dodge', {
        actor,
        target: target || null,
        dirX,
        worldPos: [actor.x, actor.y - H]
      });
    }

    actor.actionState = {
      expr: 'confident',
      handPoseL: 'open',
      handPoseR: 'open',
      yawOffset: -dirX * 26 * env,
      xOffset: -dirX * 54 * env
    };
    actor.actionOverrides = {
      pelvis: { rot: -dirX * 14 * env, y: 12 * env },
      lumbar: { rot: -dirX * 8 * env },
      abdomen: { rot: -dirX * 10 * env },
      chest: { rot: -dirX * 12 * env },
      head: { rot: dirX * 18 * env },
      'upperArm.L': { rot: 36 * env, ignoreLimits: true },
      'elbow.L': { rot: -92 * env, ignoreLimits: true },
      'upperArm.R': { rot: -36 * env, ignoreLimits: true },
      'elbow.R': { rot: 92 * env, ignoreLimits: true },
      'thigh.L': { rot: 22 * env, ignoreLimits: true },
      'knee.L': { rot: -26 * env, ignoreLimits: true },
      'thigh.R': { rot: -20 * env, ignoreLimits: true },
      'knee.R': { rot: 24 * env, ignoreLimits: true }
    };
  }
};
