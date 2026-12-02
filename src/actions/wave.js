import { clamp } from '../core/math.js';

export default {
  id: 'wave',
  name: 'Vẫy tay (Wave)',
  duration: 2.4,
  update(actor, t, dur, opts = {}) {
    const side = opts.hand === 'L' ? 'L' : 'R';
    const d = side === 'L' ? -1 : 1;
    const p = t / dur;
    const env = clamp(Math.min(p * 4.5, (1 - p) * 4.5), 0, 1);
    const osc = Math.sin(t * 14) * 26 * env;

    actor.actionState = {
      expr: 'smile',
      [`handPose${side}`]: 'wave',
      overHeadArm: side
    };
    actor.actionOverrides = {
      [`clavicle.${side}`]: { rot: -d * 8 * env },
      [`shoulder.${side}`]: { rot: -d * 10 * env },
      [`upperArm.${side}`]: { rot: -d * 124 * env },
      [`elbow.${side}`]: { rot: -d * (42 * env + osc) },
      [`wrist.${side}`]: { rot: osc * 0.45 },
      head: { rot: -d * 5 * env }
    };
  }
};
