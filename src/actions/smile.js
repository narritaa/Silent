export default {
  id: 'smile',
  name: 'Mỉm cười',
  duration: 2.2,
  update(actor, t, dur) {
    const p = t / dur;
    const w = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.min(1, (1 - p) * 4);
    actor.actionState = { expr: 'smile', handPoseL: 'relaxed', handPoseR: 'relaxed' };
    actor.actionOverrides = {
      head: { rot: -4 * w },
      neckUpper: { rot: -2 * w }
    };
  }
};
