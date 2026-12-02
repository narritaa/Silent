import { lerp, smP, stk, buildLimbContour } from '../../core/math.js';
import { wrapTorso } from '../helpers.js';

export default {
  id: 'tshirt',
  slot: 'top',
  name: 'Áo thun (T-Shirt)',
  draw(ctx, char, pal, lwScale) {
    const B = char.bones;
    const { lm, H } = char.anat;
    const w = wrapTorso(char, 0.22, 0.72, 3.8, 1);
    const sn = lm['neck.sternalNotch'];
    const uaL = B['upperArm.L'], uaR = B['upperArm.R'];
    const neckY = sn ? sn.y - 0.04 * H : w.L[0][1] - 0.14 * H;
    const neckX = sn ? sn.x : (w.L[0][0] + w.R[0][0]) * 0.5;
    const collarW = 0.14 * H;

    const pSL = uaL ? [uaL.wx - 0.06 * H, uaL.wy - 0.06 * H] : [w.L[0][0] - 0.04 * H, neckY + 0.04 * H];
    const pSR = uaR ? [uaR.wx + 0.06 * H, uaR.wy - 0.06 * H] : [w.R[0][0] + 0.04 * H, neckY + 0.04 * H];
    const axL = uaL ? [uaL.wx + 0.03 * H, uaL.wy + 0.08 * H] : w.L[1];
    const axR = uaR ? [uaR.wx - 0.03 * H, uaR.wy + 0.08 * H] : w.R[1];

    const hM = [(w.L[10][0] + w.R[10][0]) * 0.5, (w.L[10][1] + w.R[10][1]) * 0.5 + 3];
    const poly = [
      [neckX - collarW, neckY],
      pSL,
      axL,
      ...w.L.slice(1),
      hM,
      ...w.R.slice(1).reverse(),
      axR,
      pSR,
      [neckX + collarW, neckY],
      [neckX, neckY + 0.12 * H]
    ];

    ctx.save();
    ctx.globalAlpha *= char.topOp;
    smP(ctx, poly, 1);
    const tg = ctx.createLinearGradient(w.L[0][0], w.L[0][1], w.R[10][0], w.R[10][1]);
    tg.addColorStop(0, pal.topD);
    tg.addColorStop(0.5, pal.top);
    tg.addColorStop(1, pal.topL);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.clip();

    const shI = w.L.map((p, i) => [lerp(p[0], w.R[i][0], 0.25), lerp(p[1], w.R[i][1], 0.25)]);
    smP(ctx, [...w.L.map(p => [p[0] - 8, p[1]]), ...shI.reverse()], 1);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fill();

    stk(ctx, [[w.L[7][0] + 6, w.L[7][1]], [hM[0] - 4, hM[1] - 7]], 'rgba(255,255,255,0.12)', 1.1, 1, 's');
    stk(ctx, [[w.R[7][0] - 6, w.R[7][1]], [hM[0] + 6, hM[1] - 9]], 'rgba(0,0,0,0.18)', 1.1, 1, 's');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= Math.min(1, char.topOp + 0.14);
    smP(ctx, poly, 1);
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.15 * lwScale;
    ctx.stroke();
    stk(ctx, [[neckX - collarW, neckY], [neckX, neckY + 0.12 * H], [neckX + collarW, neckY]], pal.topL, 2.4 * lwScale, 1, 's');
    ctx.restore();
  },

  drawSleeve(ctx, char, sTag, pS, pE, pal, lwScale) {
    const H = char.getEffectiveBody().H;
    const { lm } = char.anat;
    const cl = lm[`clavicle.${sTag}`];
    const sIn = cl ? [lerp(cl.x, pS[0], 0.18), lerp(cl.y, pS[1] - 0.02 * H, 0.25)] : pS;
    const sLow = [lerp(pS[0], pE[0], 0.42), lerp(pS[1], pE[1], 0.42)];
    const slC = buildLimbContour([
      { pt: sIn, rL: 0.095 * H, rR: 0.095 * H },
      { pt: pS, rL: 0.114 * H, rR: 0.114 * H },
      { pt: sLow, rL: 0.096 * H, rR: 0.096 * H }
    ], 0);
    ctx.save();
    ctx.globalAlpha *= char.topOp;
    smP(ctx, slC.poly, 1);
    ctx.fillStyle = pal.top;
    ctx.fill();
    stk(ctx, slC.L.slice(2), pal.hairL, 1.1 * lwScale, 1, 's');
    stk(ctx, slC.R.slice(2), pal.hairLSoft, 1.1 * lwScale, 1, 's');
    stk(ctx, [slC.L[slC.L.length - 1], slC.R[slC.R.length - 1]], pal.hairL, 1.1 * lwScale, 1, 's');
    ctx.restore();
  }
};
