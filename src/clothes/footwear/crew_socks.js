import { smP, stk } from '../../core/math.js';

export default {
  id: 'crew_socks',
  slot: 'socks',
  name: 'Tất cổ ngắn (Crew Socks)',
  drawLeg(ctx, char, legC, pK, H, pal, lwScale, isFar) {
    const cutIdx = Math.floor(legC.L.length * 0.82);
    const sL = legC.L.slice(cutIdx), sR = legC.R.slice(cutIdx);
    if (sL.length < 2) return;
    const topL = sL[0], topR = sR[0];
    ctx.save();
    if (isFar) ctx.filter = 'brightness(0.88)';
    ctx.globalAlpha *= char.sockOp;
    smP(ctx, [topL, topR, ...sR.slice(1), ...sL.slice(1).reverse()], 1);
    ctx.fillStyle = pal.sck;
    ctx.fill();
    ctx.restore();
    stk(ctx, [topL, topR], pal.sckH, 1.4 * lwScale, char.sockOp, 's');
  }
};
