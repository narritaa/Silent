import { clamp } from '../core/math.js';
import { applyImpactImpulse } from '../rig/physics.js';

export default {
  id: 'flinch',
  name: 'Giật mình / Né đòn (Flinch)',
  duration: 0.65,
  onStart(actor, opts = {}) {
    const dir = opts.dirX ?? -1;
    const power = opts.power ?? 0.8;
    applyImpactImpulse(actor, dir, -0.3, 125 * power);
  },
  update(actor, t, dur, opts = {}) {
    const p = t / dur;
    const env = Math.sin(p * Math.PI) * (1 - p * 0.4);
    const dir = opts.dirX ?? 1;
    const power = clamp(opts.power ?? 0.8, 0.2, 1.5);

    actor.actionState = {
      expr: power > 0.55 ? 'pain' : 'surprised',
      xOffset: dir * 18 * power * env
    };
    actor.actionOverrides = {
      pelvis: { rot: dir * 7 * power * env },
      abdomen: { rot: dir * 10 * power * env },
      chest: { rot: dir * 12 * power * env },
      head: { rot: dir * 20 * power * env },
      'upperArm.L': { rot: 28 * env },
      'elbow.L': { rot: -74 * env },
      'upperArm.R': { rot: -28 * env },
      'elbow.R': { rot: 74 * env }
    };
  }
};
