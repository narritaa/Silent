import { lerp, smP, stk, buildLimbContour } from '../../core/math.js';
import { wrapTorso } from '../helpers.js';

export default {
  id: 'blazer',
  slot: 'top',
  name: 'Áo Blazer (Vest)',
  draw(ctx, char, pal, lwScale) {
    const B = char.bones;
    const { lm, H } = char.anat;
    const w = wrapTorso(char, 0.06, 0.72, 4.4, 1);
    const sn = lm['neck.sternalNotch'];
    const cL = lm['clavicle.L'], cR = lm['clavicle.R'];
    const uaL = B['upperArm.L'], uaR = B['upperArm.R'];
    const pSL = uaL ? [uaL.wx - 0.056 * H, uaL.wy - 0.066 * H] : w.L[0];
    const pSR = uaR ? [uaR.wx + 0.056 * H, uaR.wy - 0.066 * H] : w.R[0];

    const hM = [(w.L[10][0] + w.R[10][0]) * 0.5, (w.L[10][1] + w.R[10][1]) * 0.5 + 4];
    const poly = [
      [cL?.x ?? w.L[0][0], (cL?.y ?? w.L[0][1]) - 0.025 * H],
      pSL,
      ...w.L.slice(1),
      hM,
      ...w.R.slice(1).reverse(),
      pSR,
      [cR?.x ?? w.R[0][0], (cR?.y ?? w.R[0][1]) - 0.025 * H],
      [sn.x, sn.y + 6]
    ];

    ctx.save();
    ctx.globalAlpha *= char.topOp;
    smP(ctx, poly, 1);
    const tg = ctx.createLinearGradient(w.L[0][0], w.L[0][1], w.R[10][0], w.R[10][1]);
    tg.addColorStop(0, pal.topD);
    tg.addColorStop(0.45, pal.top);
    tg.addColorStop(0.84, pal.topL);
    tg.addColorStop(1, pal.topD);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.clip();

    // Cel-shadow left side + tailored waist dart folds
    const shI = w.L.map((p, i) => [lerp(p[0], w.R[i][0], 0.25), lerp(p[1], w.R[i][1], 0.25)]);
    smP(ctx, [...w.L.map(p => [p[0] - 8, p[1]]), ...shI.reverse()], 1);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fill();

    // Inner dress shirt V-placket + subtle collar/tie shadow
    if (char.viewProj.backVisibility < 0.5 && cL && cR && lm.sternum) {
      ctx.beginPath();
      ctx.moveTo(sn.x - 11, sn.y + 1);
      ctx.lineTo(lm.sternum.x, lm.sternum.y + 16);
      ctx.lineTo(sn.x + 11, sn.y + 1);
      ctx.closePath();
      ctx.fillStyle = '#f8f5f4';
      ctx.fill();

      // Subtle necktie / ribbon shadow down center of placket
      ctx.fillStyle = pal.skD || '#1a1520';
      ctx.beginPath();
      ctx.moveTo(sn.x - 2.5, sn.y + 4);
      ctx.lineTo(sn.x + 2.5, sn.y + 4);
      ctx.lineTo(lm.sternum.x + 3.2, lm.sternum.y + 13);
      ctx.lineTo(lm.sternum.x, lm.sternum.y + 16);
      ctx.lineTo(lm.sternum.x - 3.2, lm.sternum.y + 13);
      ctx.closePath();
      ctx.fill();
    }

    // Tailored waist dart & pocket flap creases
    stk(ctx, [[w.L[6][0] + 8, w.L[6][1]], [w.L[9][0] + 10, w.L[9][1] - 4]], 'rgba(0,0,0,0.24)', 1.1, 1, 's');
    stk(ctx, [[w.R[6][0] - 8, w.R[6][1]], [w.R[9][0] - 10, w.R[9][1] - 4]], 'rgba(255,255,255,0.14)', 1.1, 1, 's');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= Math.min(1, char.topOp + 0.14);
    smP(ctx, poly, 1);
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.2 * lwScale;
    ctx.stroke();

    // Crisp notched lapels & gleaming gold buttons
    if (char.viewProj.backVisibility < 0.5 && lm.sternum) {
      stk(ctx, [[sn.x - 11, sn.y + 2], [lm.sternum.x - 9, lm.sternum.y + 6], [lm.sternum.x - 5, lm.sternum.y + 11], [lm.sternum.x, lm.sternum.y + 18]], pal.topL, 2.8 * lwScale, 1, 's');
      stk(ctx, [[sn.x + 11, sn.y + 2], [lm.sternum.x + 9, lm.sternum.y + 6], [lm.sternum.x + 5, lm.sternum.y + 11], [lm.sternum.x, lm.sternum.y + 18]], pal.topL, 2.8 * lwScale, 1, 's');
      for (const by of [lm.sternum.y + 25, lm.sternum.y + 36]) {
        ctx.fillStyle = pal.gold;
        ctx.beginPath();
        ctx.arc(lm.sternum.x, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,252,240,0.85)';
        ctx.beginPath();
        ctx.arc(lm.sternum.x + 0.7, by - 0.7, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },

  drawSleeve(ctx, char, sTag, pS, pE, pW, pal, lwScale) {
    const H = char.getEffectiveBody().H;
    const { lm } = char.anat;
    const cl = lm[`clavicle.${sTag}`];
    const d = sTag === 'L' ? -1 : 1;
    const sClav = cl ? [lerp(cl.x, pS[0], 0.38), cl.y - 0.022 * H] : pS;
    const pCuff = [lerp(pE[0], pW[0], 0.88), lerp(pE[1], pW[1], 0.88)];

    const slC = buildLimbContour([
      { pt: sClav, rL: 0.096 * H, rR: 0.096 * H },
      { pt: pS, rL: 0.110 * H, rR: 0.110 * H },
      { pt: pE, rL: 0.086 * H, rR: 0.086 * H },
      { pt: pCuff, rL: 0.068 * H, rR: 0.068 * H }
    ], 0);

    // Crisp white shirt cuff peeking slightly at wrist
    const cuffPeek = buildLimbContour([
      { pt: [lerp(pE[0], pW[0], 0.84), lerp(pE[1], pW[1], 0.84)], rL: 0.058 * H, rR: 0.058 * H },
      { pt: [lerp(pE[0], pW[0], 0.94), lerp(pE[1], pW[1], 0.94)], rL: 0.054 * H, rR: 0.054 * H }
    ], 0);
    ctx.save();
    ctx.globalAlpha *= char.topOp;
    smP(ctx, cuffPeek.poly, 1);
    ctx.fillStyle = '#f6f3f2';
    ctx.fill();
    ctx.strokeStyle = pal.lineSoft;
    ctx.lineWidth = 0.9 * lwScale;
    ctx.stroke();

    // Blazer sleeve with 2-tone cel gradient & subtle elbow folds
    smP(ctx, slC.poly, 1);
    const sg = ctx.createLinearGradient(pE[0] - 0.1 * H, pE[1], pE[0] + 0.1 * H, pE[1]);
    sg.addColorStop(0, pal.topD);
    sg.addColorStop(0.45, pal.top);
    sg.addColorStop(1, pal.topL);
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.clip();
    stk(ctx, [[pE[0] - d * 0.03 * H, pE[1] - 0.02 * H], [pE[0] + d * 0.03 * H, pE[1] + 0.02 * H]], 'rgba(0,0,0,0.22)', 1.1, 1, 's');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= Math.min(1, char.topOp + 0.14);
    const outer = d < 0 ? slC.L : slC.R;
    const inner = d < 0 ? slC.R.slice(Math.floor(slC.R.length * 0.38)) : slC.L.slice(Math.floor(slC.L.length * 0.38));
    stk(ctx, outer, pal.hairL, 1.15 * lwScale, 1, 'b');
    stk(ctx, inner, pal.hairL, 1.1 * lwScale, 1, 'b');
    stk(ctx, [slC.L[slC.L.length - 1], slC.R[slC.R.length - 1]], pal.hairL, 1.2 * lwScale, 1, 's');
    ctx.restore();
  }
};
