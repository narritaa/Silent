import { stk } from '../core/math.js';

export default {
  id: 'urinary',
  name: 'Thận & Bàng quang (Urinary)',
  layer: 'urinary',
  order: 20,

  buildLandmarks({ add, abdomen, pelvis, H, vp }) {
    const cY = vp.cosY;
    const sY = vp.sinY;
    if (abdomen) {
      add('internal.kidney.L', abdomen, (-0.14 * H * cY) - sY * 0.07 * H, abdomen.len * 0.58, 0.09 * H);
      add('internal.kidney.R', abdomen, (0.14 * H * cY) - sY * 0.07 * H, abdomen.len * 0.68, 0.09 * H);
    }
    if (pelvis) {
      add('internal.bladder', pelvis, sY * 0.08 * H, pelvis.len * 0.62, 0.10 * H);
    }
  },

  draw(ctx, char, lm, vp, state) {
    const H = char.getEffectiveBody().H;
    const sx = 0.65 + 0.35 * vp.absCos;
    const bl = lm['internal.bladder'];

    ctx.save();
    for (const s of ['L', 'R']) {
      const kd = lm[`internal.kidney.${s}`];
      if (!kd) continue;
      const sh = state.organShock?.[`internal.kidney.${s}`] || 0;
      ctx.save();
      ctx.translate(kd.x, kd.y);
      ctx.rotate(kd.b.wrot + (s === 'L' ? 0.16 : -0.16) * vp.cosY);
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.042 * H * sx, 0.068 * H, 0, 0, Math.PI * 2);
      ctx.fillStyle = sh > 0.05 ? 'rgba(255,95,120,0.88)' : 'rgba(182,78,98,0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(246,162,178,0.85)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      if (bl) {
        stk(ctx, [[kd.x, kd.y + 0.04 * H], [bl.x, bl.y]], 'rgba(250,218,162,0.45)', 1.2, 1, 's');
      }
    }

    if (bl) {
      const sh = state.organShock?.['internal.bladder'] || 0;
      ctx.beginPath();
      ctx.ellipse(bl.x, bl.y, 0.062 * H * sx, 0.052 * H, bl.b.wrot, 0, Math.PI * 2);
      ctx.fillStyle = sh > 0.05 ? 'rgba(255,105,125,0.8)' : 'rgba(245,204,132,0.58)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,232,178,0.82)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }
};
