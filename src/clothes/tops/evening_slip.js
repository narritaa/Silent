import { lerp, smP, stk, buildLimbContour } from '../../core/math.js';
import { drawTorsoTopBase } from '../helpers.js';

export default {
  id: 'evening_slip',
  slot: 'top',
  name: 'Silk Slip (Trễ vai)',
  draw(ctx, char, pal, lwScale) {
    const { lm } = char.anat;
    const { w, hM, poly, op, eO, H, vp } = drawTorsoTopBase(ctx, char, pal, lwScale, { t0: 0.22, t1: 0.65, expand: 2.5, style: 'evening_slip' });

    ctx.save();
    ctx.globalAlpha *= op;
    smP(ctx, poly, 1);
    const tg = ctx.createLinearGradient(w.L[0][0], w.L[0][1], w.R[10][0], w.R[10][1]);
    tg.addColorStop(0, pal.topD);
    tg.addColorStop(0.42, pal.top);
    tg.addColorStop(0.84, pal.topL);
    tg.addColorStop(1, pal.topD);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.clip();

    // Cel-shaded shadow plane
    const shI = w.L.map((p, i) => [lerp(p[0], w.R[i][0], 0.30), lerp(p[1], w.R[i][1], 0.30)]);
    smP(ctx, [...w.L.map(p => [p[0] - 8, p[1]]), ...shI.reverse()], 1);
    ctx.fillStyle = 'rgba(38,6,18,0.34)';
    ctx.fill();

    // Lustrous satin sheen ribbon sweeping across bust & waist
    const sheenG = ctx.createLinearGradient(w.L[2][0], w.L[2][1], w.R[6][0], w.R[6][1]);
    sheenG.addColorStop(0, 'rgba(255,248,244,0)');
    sheenG.addColorStop(0.48, 'rgba(255,248,244,0.22)');
    sheenG.addColorStop(0.62, 'rgba(255,255,255,0.30)');
    sheenG.addColorStop(1, 'rgba(255,248,244,0)');
    ctx.fillStyle = sheenG;
    ctx.beginPath();
    ctx.moveTo(w.R[1][0] - 4, w.R[1][1] - 4);
    ctx.quadraticCurveTo(hM[0], w.R[4][1], w.L[7][0] + 6, w.L[7][1] + 6);
    ctx.lineTo(w.L[9][0] + 8, w.L[9][1] + 8);
    ctx.quadraticCurveTo(hM[0] + 8, w.R[6][1], w.R[3][0] - 2, w.R[3][1] + 4);
    ctx.closePath();
    ctx.fill();

    // Crisp silk drape folds near waist & bust
    stk(ctx, [[w.L[8][0] + 4, w.L[8][1]], [hM[0] - 4, hM[1] - 6]], 'rgba(255,255,255,0.24)', 1.15, 1, 's');
    stk(ctx, [[w.R[8][0] - 4, w.R[8][1]], [hM[0] + 6, hM[1] - 8]], 'rgba(0,0,0,0.20)', 1.15, 1, 's');

    if (vp.frontVisibility > 0.5) {
      const rB = (0.102 + char.getEffectiveBody().bust * 0.082) * H;
      for (const s of ['L', 'R']) {
        const bc = lm[`bust.${s}`], d = s === 'L' ? -1 : 1;
        stk(ctx, [[bc.x + d * rB * 0.72, bc.y + rB * 0.26], [bc.x + d * rB * 0.24, bc.y + rB * 0.74], [bc.x - d * rB * 0.28, bc.y + rB * 0.52]], 'rgba(28,4,12,0.28)', 1.15, 1, 's');
        stk(ctx, [[bc.x - d * rB * 0.12, bc.y - rB * 0.22], [bc.x + d * rB * 0.34, bc.y - rB * 0.08]], 'rgba(255,252,248,0.28)', 1.3, 1, 's');
      }
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= eO;
    smP(ctx, poly, 1);
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.05 * lwScale;
    ctx.stroke();
    ctx.restore();
  },

  drawSleeve(ctx, char, sTag, pS, pE, pal, lwScale) {
    const H = char.getEffectiveBody().H;
    const { lm } = char.anat;
    const d = sTag === 'L' ? -1 : 1;
    const neckAnch = char.viewProj.profileBlend > 0.55 ? lm.sternum : lm[`bust.${sTag}`];
    if (!neckAnch) return;
    const sTop = [lerp(neckAnch.x, pS[0], 0.48), lerp(neckAnch.y - 8, pS[1] - 4, 0.48)];
    const sLow = [lerp(pS[0], pE[0], 0.36), lerp(pS[1], pE[1], 0.36)];
    const slC = buildLimbContour([
      { pt: sTop, rL: 0.064 * H, rR: 0.064 * H },
      { pt: pS, rL: 0.098 * H, rR: 0.098 * H },
      { pt: sLow, rL: 0.088 * H, rR: 0.088 * H }
    ], 0);
    ctx.save();
    ctx.globalAlpha *= char.topOp;
    smP(ctx, slC.poly, 1);
    const sg = ctx.createLinearGradient(pS[0] - 0.08 * H, pS[1], pS[0] + 0.08 * H, pS[1]);
    sg.addColorStop(0, pal.topD);
    sg.addColorStop(0.5, pal.top);
    sg.addColorStop(1, pal.topL);
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.clip();
    stk(ctx, [[sTop[0], sTop[1] + 4], [pS[0], pS[1] + 8]], 'rgba(255,250,248,0.24)', 1.4, 1, 's');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= Math.min(1, char.topOp + 0.14);
    const outer = d < 0 ? slC.L : slC.R;
    stk(ctx, outer, d < 0 ? pal.hairL : pal.hairLSoft, 1.05 * lwScale, 1, 'b');
    stk(ctx, [slC.L[slC.L.length - 1], slC.R[slC.R.length - 1]], pal.hairL, 1.05 * lwScale, 1, 's');
    ctx.restore();
  }
};
