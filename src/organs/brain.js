import { wBn, stk } from '../core/math.js';

export default {
  id: 'brain',
  name: 'Não & Tủy sống (Nervous)',
  layer: 'nervous',
  order: 20,

  buildLandmarks({ add, head, H, vp }) {
    if (head) {
      add('internal.brain', head, vp.sinY * 0.04 * H, -0.48 * H, 0.22 * H);
    }
  },

  draw(ctx, char, lm, vp, state) {
    const B = char.bones;
    const H = char.getEffectiveBody().H;
    const head = B.head;
    if (!head) return;

    const dmg = state.organDamage?.['internal.brain'] || 0;
    const shock = state.organShock?.['internal.brain'] || 0;
    const pulse = 1 + Math.sin(char.t * 4) * 0.015 + shock * 0.08;

    ctx.save();
    wBn(ctx, head, () => {
      const s = (H / 255) * pulse;
      ctx.save();
      ctx.translate(vp.sinY * 4 * s, -122 * s);
      ctx.scale(s * (0.76 + 0.24 * vp.absCos), s);

      // Cerebrum
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 34, 0, 0, Math.PI * 2);
      ctx.fillStyle = shock > 0.05 ? 'rgba(255,110,130,0.72)' : 'rgba(248,186,214,0.58)';
      ctx.fill();
      ctx.strokeStyle = dmg > 0 ? '#ff6b8b' : 'rgba(255,210,232,0.86)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Gyri folds
      ctx.strokeStyle = 'rgba(214,116,162,0.68)';
      ctx.lineWidth = 1.25;
      for (const yOff of [-14, -2, 10]) {
        ctx.beginPath();
        ctx.moveTo(-28, yOff);
        ctx.bezierCurveTo(-12, yOff - 7, 8, yOff + 7, 28, yOff - 2);
        ctx.stroke();
      }
      // Hemisphere fissure
      if (vp.absCos > 0.25) {
        ctx.beginPath();
        ctx.moveTo(0, -32);
        ctx.lineTo(0, 32);
        ctx.stroke();
      }

      // Cerebellum & Brainstem
      ctx.beginPath();
      ctx.ellipse(-vp.sinY * 14, 28, 17, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(232,148,190,0.62)';
      ctx.fill();
      ctx.restore();
    });

    // Spinal cord glow
    const cord = ['neckUpper', 'neckBase', 'chest', 'abdomen', 'lumbar']
      .map(id => B[id])
      .filter(Boolean)
      .map(b => [b.wx, b.wy]);
    if (cord.length >= 2) {
      stk(ctx, cord, 'rgba(255,222,138,0.55)', 1.5, 1, 's');
    }
    ctx.restore();
  }
};
