import { solveArmReach } from '../rig/ik.js';
import { toW } from '../core/math.js';

export default {
  id: 'cry',
  name: 'Khóc (Cry)',
  duration: 3.2,
  onStart(actor, opts = {}) {
    if (opts.addTears !== false) {
      actor.addMark({ type: 'tears', boneId: 'head', lx: -0.14 * actor.getEffectiveBody().H, ly: -0.15 * actor.getEffectiveBody().H, radius: 5, maxAge: 3.5 });
      actor.addMark({ type: 'tears', boneId: 'head', lx: 0.14 * actor.getEffectiveBody().H, ly: -0.15 * actor.getEffectiveBody().H, radius: 5, maxAge: 3.5, seed: 4 });
    }
  },
  update(actor, t, dur) {
    const p = t / dur;
    const env = Math.sin(Math.min(1, p * 5) * Math.PI * 0.5) * Math.min(1, (1 - p) * 4);
    const sob = Math.sin(t * 16) * 1.8 * env;
    const eyePt = actor.anat?.lm['face.cheek.R'] || (actor.bones?.head ? { x: actor.bones.head.wx, y: actor.bones.head.wy } : null);
    const reach = eyePt && actor.bones ? solveArmReach(actor.bones, 'R', [eyePt.x + 8, eyePt.y + 8], 1, env * 0.78) : {};

    actor.actionState = {
      expr: 'cry',
      handPoseR: 'relaxed',
      overHeadArm: env > 0.35 ? 'R' : null
    };
    actor.actionOverrides = {
      ...reach,
      chest: { rot: 3 * env, y: Math.abs(sob) * 0.6 },
      head: { rot: 6 * env + sob * 0.4 }
    };
  }
};
