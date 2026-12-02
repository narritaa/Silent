import { stk } from '../core/math.js';

export default {
  id: 'lungs',
  name: 'Phổi & Khí quản (Respiratory)',
  layer: 'respiratory',
  order: 30,

  buildLandmarks({ add, chest, ribW, H, vp }) {
    if (!chest) return;
    const xSpread = ribW * 0.45 * Math.max(0.28, vp.absCos);
    const sideShift = vp.sinY * 0.04 * H;
    add('internal.trachea', chest, sideShift, chest.len * 0.86, 0.08 * H);
    add('internal.lung.L', chest, sideShift - xSpread, chest.len * 0.56, 0.16 * H);
    add('internal.lung.R', chest, sideShift + xSpread, chest.len * 0.56, 0.16 * H);
  },

  draw(ctx, char, lm, vp, state) {
    const H = char.getEffectiveBody().H;
    const sx = 0.54 + 0.46 * vp.absCos;
    const bScale = 1 + (state.dyn?.breath || 0) * 0.045;
    const tr = lm['internal.trachea'];
    const sn = lm['neck.sternalNotch'];

    ctx.save();
    // Trachea & Bronchi
    if (tr && sn) {
      stk(ctx, [[sn.x, sn.y - 0.12 * H], [tr.x, tr.y]], 'rgba(218,238,255,0.68)', 3.6, 1, 's');
      for (const s of ['L', 'R']) {
        const lg = lm[`internal.lung.${s}`];
        if (lg) stk(ctx, [[tr.x, tr.y], [lg.x, lg.y - 0.04 * H]], 'rgba(218,238,255,0.52)', 2.0, 1, 's');
      }
    }

    for (const s of ['L', 'R']) {
      const m = lm[`internal.lung.${s}`];
      if (!m) continue;
      const shock = state.organShock?.[`internal.lung.${s}`] || 0;
      const dmg = state.organDamage?.[`internal.lung.${s}`] || 0;
      const rx = 0.125 * H * sx * bScale;
      const ry = 0.195 * H * bScale;

      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.b.wrot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, s === 'L' ? 0.08 : -0.08, 0, Math.PI * 2);
      ctx.fillStyle = shock > 0.05 ? 'rgba(255,74,118,0.68)' : 'rgba(255,148,186,0.46)';
      ctx.fill();
      ctx.strokeStyle = dmg > 0 ? '#ff5478' : 'rgba(255,120,168,0.88)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Lobe divider line
      ctx.beginPath();
      ctx.moveTo(-rx * 0.7, 0);
      ctx.quadraticCurveTo(0, ry * 0.25, rx * 0.7, -ry * 0.15);
      ctx.strokeStyle = 'rgba(255,215,228,0.42)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
};
