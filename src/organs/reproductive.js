import { smP, stk } from '../core/math.js';

export default {
  id: 'reproductive',
  name: 'Hệ sinh sản (Theo giới tính)',
  layer: 'reproductive',
  order: 28,

  buildLandmarks({ add, pelvis, H, vp }) {
    if (!pelvis) return;
    const sY = vp.sinY;
    add('internal.uterus', pelvis, sY * 0.05 * H, pelvis.len * 0.46, 0.11 * H);
    add('internal.cervix', pelvis, sY * 0.02 * H, pelvis.len * 0.68, 0.08 * H);
    add('internal.prostate', pelvis, sY * 0.04 * H, pelvis.len * 0.66, 0.09 * H);
    add('internal.testes', pelvis, sY * 0.16 * H, pelvis.len * 0.94, 0.08 * H);
  },

  draw(ctx, char, lm, vp, state) {
    const H = char.getEffectiveBody().H;
    const sx = 0.58 + 0.42 * vp.absCos;
    const morph = char.getGenderMorph();
    const fem = morph.femininity;

    ctx.save();
    if (fem >= 0.35) {
      const ut = lm['internal.uterus'];
      const cx = lm['internal.cervix'];
      if (ut && cx) {
        const sh = state.organShock?.['internal.uterus'] || 0;
        const uw = 0.095 * H * sx;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, fem * 1.3);
        smP(ctx, [[ut.x - uw, ut.y - 5], [ut.x, ut.y - 9], [ut.x + uw, ut.y - 5], [cx.x + 2.5, cx.y], [cx.x - 2.5, cx.y]], 1);
        ctx.fillStyle = sh > 0.05 ? 'rgba(255,40,96,0.92)' : 'rgba(255,78,136,0.82)';
        ctx.fill();
        ctx.strokeStyle = '#ffa8c4';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        for (const sf of [-1, 1]) {
          const ox = ut.x + sf * uw * 1.55;
          const oy = ut.y - 2;
          stk(ctx, [[ut.x + sf * uw * 0.85, ut.y - 5], [ox, oy - 4], [ox, oy]], '#ffa8c4', 1.4, 0.8, 's');
          ctx.beginPath();
          ctx.ellipse(ox, oy + 2, 0.032 * H * sx, 0.022 * H, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,152,190,0.82)';
          ctx.fill();
        }
        ctx.restore();
      }
    }

    if (fem < 0.65) {
      // Complete male internal anatomy: prostate, seminal vesicles, vas deferens, urethra, testes & epididymis
      const pr = lm['internal.prostate'];
      const ts = lm['internal.testes'];
      const bl = lm['internal.bladder'];
      const cr = lm.crotch;
      if (pr && cr) {
        const sh = state.organShock?.['internal.prostate'] || state.organShock?.['internal.testes'] || 0;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, (1 - fem) * 1.3);

        // Seminal vesicles
        for (const sf of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(pr.x + sf * 0.058 * H * sx, pr.y - 0.038 * H, 0.028 * H * sx, 0.016 * H, sf * -0.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(130,192,255,0.75)';
          ctx.fill();
          ctx.strokeStyle = '#cce4ff';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }

        // Prostate
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 0.056 * H * sx, 0.042 * H, pr.b.wrot, 0, Math.PI * 2);
        ctx.fillStyle = sh > 0.05 ? 'rgba(255,80,120,0.92)' : 'rgba(138,176,255,0.78)';
        ctx.fill();
        ctx.strokeStyle = '#b8d4ff';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Urethral duct down to glans
        const gl = lm.glans || cr;
        stk(ctx, [[pr.x, pr.y + 3], [gl.x, gl.y]], '#cfe4ff', 1.8, 0.85, 's');

        // Testes + Vas Deferens loops
        if (ts) {
          for (const sf of [-1, 1]) {
            const tx = ts.x + sf * 0.024 * H * sx;
            const ty = ts.y;
            if (bl) {
              stk(ctx, [[tx, ty - 2], [tx + sf * 0.04 * H * sx, bl.y - 0.04 * H], [pr.x + sf * 0.04 * H * sx, pr.y - 0.02 * H]], '#9ec8ff', 1.2, 0.72, 's');
            }
            ctx.beginPath();
            ctx.ellipse(tx, ty, 0.024 * H * sx, 0.032 * H, 0, 0, Math.PI * 2);
            ctx.fillStyle = sh > 0.05 ? 'rgba(255,90,130,0.9)' : 'rgba(162,202,255,0.82)';
            ctx.fill();
            ctx.strokeStyle = '#dcebff';
            ctx.lineWidth = 1.0;
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
};
