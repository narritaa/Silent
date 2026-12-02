import { lerp, smP, stk } from '../../core/math.js';
import { drawTorsoTopBase } from '../helpers.js';

export default {
  id: 'halter_knit',
  slot: 'top',
  name: 'Halter Knit (Cổ yếm)',
  draw(ctx, char, pal, lwScale) {
    const { w, hM, poly, op, eO } = drawTorsoTopBase(ctx, char, pal, lwScale, { t0: 0.24, t1: 0.65, expand: 2.5, style: 'halter_knit' });

    ctx.save();
    ctx.globalAlpha *= op;
    smP(ctx, poly, 1);
    const tg = ctx.createLinearGradient(w.L[0][0], w.L[0][1], w.R[10][0], w.R[10][1]);
    tg.addColorStop(0, pal.topD);
    tg.addColorStop(0.46, pal.top);
    tg.addColorStop(0.86, pal.topL);
    tg.addColorStop(1, pal.topD);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.clip();

    const shI = w.L.map((p, i) => [lerp(p[0], w.R[i][0], 0.30), lerp(p[1], w.R[i][1], 0.30)]);
    smP(ctx, [...w.L.map(p => [p[0] - 8, p[1]]), ...shI.reverse()], 1);
    ctx.fillStyle = 'rgba(42,6,18,0.30)';
    ctx.fill();
    stk(ctx, [[w.L[8][0] + 4, w.L[8][1]], [hM[0] - 4, hM[1] - 6]], 'rgba(255,255,255,0.18)', 1.1, 1, 's');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= eO;
    smP(ctx, poly, 1);
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.05 * lwScale;
    ctx.stroke();
    ctx.restore();
  }
};
