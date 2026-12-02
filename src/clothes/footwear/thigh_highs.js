import { smP, stk } from '../../core/math.js';

export default {
  id: 'thigh_highs',
  slot: 'socks',
  name: 'Tất đùi (Thigh-Highs)',
  drawLeg(ctx, char, legC, pK, H, pal, lwScale, isFar) {
    const tCut = 0.46;
    const cutIdx = Math.floor(legC.L.length * tCut);
    const sL = legC.L.slice(cutIdx), sR = legC.R.slice(cutIdx);
    const topL = sL[0], topR = sR[0];
    const midTop = [(topL[0] + topR[0]) * 0.5, (topL[1] + topR[1]) * 0.5 + 3.2];

    ctx.save();
    if (isFar) ctx.filter = 'brightness(0.88)';
    ctx.globalAlpha *= char.sockOp;
    smP(ctx, [topL, midTop, topR, ...sR.slice(1), ...sL.slice(1).reverse()], 1);
    const sg = ctx.createLinearGradient(pK[0] - 0.16 * H, pK[1], pK[0] + 0.16 * H, pK[1]);
    sg.addColorStop(0, '#120e18');
    sg.addColorStop(0.34, pal.sck);
    sg.addColorStop(0.72, pal.sckH);
    sg.addColorStop(1, '#181320');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.clip();
    stk(ctx, [topL, midTop, topR], pal.sckH, 4.2, 0.85, 's');
    ctx.restore();

    stk(ctx, [topL, midTop, topR], '#110d16', 1.3 * lwScale, char.sockOp, 's');
    stk(ctx, [[topL[0] - 1.5, topL[1] - 3], [topL[0], topL[1] + 1]], pal.line, 1.2 * lwScale, 0.68, 's');
    stk(ctx, [[topR[0] + 1.5, topR[1] - 3], [topR[0], topR[1] + 1]], pal.lineSoft, 1.0 * lwScale, 0.68, 's');
  }
};
