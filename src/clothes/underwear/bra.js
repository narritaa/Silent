import { smP, stk } from '../../core/math.js';
import { wrapTorso } from '../helpers.js';

export default {
  id: 'bra',
  slot: 'underwearTop',
  name: 'Áo lót (Bra)',
  draw(ctx, char, pal, lwScale) {
    const { lm, H } = char.anat;
    const vp = char.viewProj;
    const w = wrapTorso(char, 0.30, 0.48, 1.6, 1);
    const op = char.underOp;

    ctx.save();
    ctx.globalAlpha *= op;

    if (vp.backVisibility > 0.55) {
      smP(ctx, [...w.L, ...w.R.slice().reverse()], 1);
      ctx.fillStyle = pal.bra;
      ctx.fill();
      ctx.strokeStyle = pal.lineSoft;
      ctx.lineWidth = 0.95 * lwScale;
      ctx.stroke();
      const midX = (w.L[5][0] + w.R[5][0]) * 0.5;
      const midY = (w.L[5][1] + w.R[5][1]) * 0.5;
      ctx.fillStyle = pal.lineSoft;
      ctx.fillRect(midX - 3, midY - 4, 6, 8);
      for (const s of ['L', 'R']) {
        const cl = lm[`clavicle.${s}`], bs = lm[`bust.${s}`];
        stk(ctx, [[cl.x, cl.y], [(cl.x + bs.x) * 0.5, bs.y - 14], [bs.x, bs.y - 8]], pal.bra, 1.7 * lwScale, op, 's');
      }
    } else if (vp.profileBlend > 0.55) {
      const sTag = vp.sideSign >= 0 ? 'R' : 'L';
      const bs = lm[`bust.${sTag}`], np = lm[`nipple.${sTag}`];
      const d = vp.sideSign;
      ctx.beginPath();
      ctx.moveTo(w.L[0][0], w.L[0][1]);
      ctx.quadraticCurveTo(bs.x, bs.y - 12, np.x + d * 3.5, np.y - 3);
      ctx.quadraticCurveTo(np.x + d * 3.5, np.y + 8, bs.x - d * 4, bs.y + 12);
      ctx.lineTo(w.L[10][0], w.L[10][1]);
      ctx.closePath();
      ctx.fillStyle = pal.bra;
      ctx.fill();
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 0.95 * lwScale;
      ctx.stroke();
      const cl = lm[`clavicle.${sTag}`];
      stk(ctx, [[cl.x, cl.y], [bs.x - d * 2, bs.y - 11]], pal.bra, 1.7 * lwScale, op, 's');
    } else {
      const bL = lm['bust.L'], bR = lm['bust.R'], clv = lm.cleavage;
      const bust = char.getEffectiveBody().bust;
      const rB = (0.118 + bust * 0.088) * H;
      ctx.beginPath();
      ctx.moveTo(w.L[3][0], w.L[3][1]);
      ctx.bezierCurveTo(bL.x - rB * 0.85, bL.y - rB * 0.65, bL.x + rB * 0.35, bL.y - rB * 0.78, clv.x, clv.y + 4);
      ctx.bezierCurveTo(bR.x - rB * 0.35, bR.y - rB * 0.78, bR.x + rB * 0.85, bR.y - rB * 0.65, w.R[3][0], w.R[3][1]);
      ctx.lineTo(w.R[9][0], w.R[9][1]);
      ctx.bezierCurveTo(bR.x + rB * 0.55, bR.y + rB * 0.92, clv.x + 3, clv.y + rB * 0.52, clv.x, clv.y + 10);
      ctx.bezierCurveTo(clv.x - 3, clv.y + rB * 0.52, bL.x - rB * 0.55, bL.y + rB * 0.92, w.L[9][0], w.L[9][1]);
      ctx.closePath();
      ctx.fillStyle = pal.bra;
      ctx.fill();
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 0.95 * lwScale;
      ctx.stroke();

      ctx.fillStyle = pal.topL;
      ctx.beginPath();
      ctx.arc(clv.x, clv.y + 7, 2.2, 0, Math.PI * 2);
      ctx.fill();
      for (const s of ['L', 'R']) {
        const cl = lm[`clavicle.${s}`], bs = lm[`bust.${s}`];
        const l1 = cl.x + (bs.x - cl.x) * 0.45;
        const l2 = cl.y + (bs.y - rB * 0.55 - cl.y) * 0.55 - 2;
        stk(ctx, [[cl.x, cl.y], [l1, l2], [bs.x, bs.y - rB * 0.55]], pal.bra, 1.7 * lwScale, op, 's');
      }
    }
    ctx.restore();
  }
};
