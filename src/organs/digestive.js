import { smP, stk } from '../core/math.js';

export default {
  id: 'digestive',
  name: 'Hệ tiêu hóa (Gan, Dạ dày, Ruột)',
  layer: 'digestive',
  order: 25,

  buildLandmarks({ add, chest, abdomen, pelvis, H, vp }) {
    const cY = vp.cosY;
    const sY = vp.sinY;
    if (chest && abdomen) {
      // Anatomical right = screen left in front view (-x), flips with cosY
      add('internal.liver', chest, (-0.11 * H * cY) + sY * 0.05 * H, chest.len * 0.12, 0.15 * H);
      add('internal.stomach', abdomen, (0.09 * H * cY) + sY * 0.06 * H, abdomen.len * 0.72, 0.14 * H);
      add('internal.spleen', abdomen, (0.18 * H * cY) - sY * 0.04 * H, abdomen.len * 0.78, 0.09 * H);
    }
    if (abdomen && pelvis) {
      add('internal.intestines', abdomen, sY * 0.05 * H, abdomen.len * 0.18, 0.20 * H);
    }
  },

  draw(ctx, char, lm, vp, state) {
    const H = char.getEffectiveBody().H;
    const sx = 0.62 + 0.38 * vp.absCos;
    const lv = lm['internal.liver'];
    const st = lm['internal.stomach'];
    const sp = lm['internal.spleen'];
    const it = lm['internal.intestines'];

    ctx.save();
    // Liver (wedge shape)
    if (lv) {
      const sh = state.organShock?.['internal.liver'] || 0;
      const d = vp.cosY >= 0 ? -1 : 1;
      ctx.save();
      ctx.translate(lv.x, lv.y);
      ctx.rotate(lv.b.wrot);
      ctx.beginPath();
      ctx.moveTo(-d * 0.13 * H * sx, -0.05 * H);
      ctx.quadraticCurveTo(d * 0.05 * H * sx, -0.07 * H, d * 0.12 * H * sx, 0.04 * H);
      ctx.quadraticCurveTo(0, 0.08 * H, -d * 0.13 * H * sx, 0.06 * H);
      ctx.closePath();
      ctx.fillStyle = sh > 0.05 ? 'rgba(255,80,100,0.84)' : 'rgba(176,56,74,0.74)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,138,152,0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Spleen
    if (sp) {
      const sh = state.organShock?.['internal.spleen'] || 0;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 0.048 * H * sx, 0.072 * H, sp.b.wrot, 0, Math.PI * 2);
      ctx.fillStyle = sh > 0.05 ? 'rgba(255,95,120,0.85)' : 'rgba(155,68,125,0.68)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,152,204,0.75)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }

    // J-shaped Stomach
    if (st) {
      const sh = state.organShock?.['internal.stomach'] || 0;
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.b.wrot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.095 * H * sx, 0.072 * H, -0.35 * vp.cosY, 0, Math.PI * 2);
      ctx.fillStyle = sh > 0.05 ? 'rgba(255,110,120,0.85)' : 'rgba(242,158,132,0.68)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,204,184,0.88)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Intestines (Large colon frame + coiled small intestine)
    if (it) {
      const sh = state.organShock?.['internal.intestines'] || 0;
      const w = 0.16 * H * sx;
      const h = 0.13 * H;
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.b.wrot);

      // Colon frame
      const colon = [
        [-w * 0.85, h * 0.8],
        [-w * 0.88, -h * 0.5],
        [0, -h * 0.65],
        [w * 0.88, -h * 0.5],
        [w * 0.85, h * 0.8]
      ];
      stk(ctx, colon, sh > 0.05 ? 'rgba(255,105,125,0.88)' : 'rgba(235,148,144,0.64)', 5.2, 1, 's');

      // Coiled small intestine loops
      ctx.strokeStyle = sh > 0.05 ? 'rgba(255,175,185,0.9)' : 'rgba(255,194,182,0.72)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const row of [-0.2, 0.15, 0.5]) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.52, h * row);
        ctx.bezierCurveTo(-w * 0.15, h * (row - 0.25), w * 0.15, h * (row + 0.25), w * 0.52, h * row);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
};
