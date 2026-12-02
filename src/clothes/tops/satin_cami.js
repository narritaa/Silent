import { lerp, smP, stk } from '../../core/math.js';
import { drawTorsoTopBase } from '../helpers.js';

export default {
  id: 'satin_cami',
  slot: 'top',
  name: 'Satin Cami (Dây mảnh)',
  draw(ctx, char, pal, lwScale) {
    const { lm } = char.anat;
    const { w, hM, poly, op, eO, H, vp } = drawTorsoTopBase(ctx, char, pal, lwScale, { t0: 0.21, t1: 0.66, expand: 3.0, style: 'satin_cami' });

    // Seamless spaghetti straps from shoulder/clavicle cleanly into bodice neckline
    for (const s of vp.profileBlend > 0.55 ? [vp.sideSign >= 0 ? 'R' : 'L'] : ['L', 'R']) {
      const cl = lm[`clavicle.${s}`], bs = lm[`bust.${s}`];
      if (!cl || !bs) continue;
      const strapTop = [cl.x, cl.y - 2.5];
      const strapMid = [lerp(cl.x, bs.x, 0.48), lerp(cl.y, bs.y - 12, 0.52) - 2.5];
      const strapEnd = [bs.x, bs.y - 12];
      stk(ctx, [strapTop, strapMid, strapEnd], pal.gold, 1.8 * lwScale, eO, 's');
      stk(ctx, [strapTop, strapMid, strapEnd], 'rgba(255,252,244,0.65)', 0.7 * lwScale, eO, 's');
    }

    ctx.save();
    ctx.globalAlpha *= op;
    smP(ctx, poly, 1);
    const tg = ctx.createLinearGradient(w.L[0][0], w.L[0][1], w.R[10][0], w.R[10][1]);
    tg.addColorStop(0, '#ead9ce');
    tg.addColorStop(0.46, '#fbf3ed');
    tg.addColorStop(0.84, '#fffbf7');
    tg.addColorStop(1, '#e6d3c6');
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.clip();

    // Warm cel-shaded satin shadow plane
    const shI = w.L.map((p, i) => [lerp(p[0], w.R[i][0], 0.30), lerp(p[1], w.R[i][1], 0.30)]);
    smP(ctx, [...w.L.map(p => [p[0] - 8, p[1]]), ...shI.reverse()], 1);
    ctx.fillStyle = 'rgba(190,154,144,0.24)';
    ctx.fill();

    // Diagonal pearlescent satin sheen band
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.moveTo(w.R[1][0] - 4, w.R[1][1] - 2);
    ctx.quadraticCurveTo(hM[0] + 2, w.R[4][1], w.L[7][0] + 8, w.L[7][1] + 5);
    ctx.lineTo(w.L[9][0] + 10, w.L[9][1] + 6);
    ctx.quadraticCurveTo(hM[0] + 10, w.R[6][1], w.R[3][0] - 2, w.R[3][1] + 4);
    ctx.closePath();
    ctx.fill();

    // Crisp bust fold lines & waist tension creases
    if (vp.frontVisibility > 0.5 && char.getEffectiveBody().bust > 0.25) {
      const rB = (0.096 + char.getEffectiveBody().bust * 0.075) * H;
      for (const s of ['L', 'R']) {
        const bc = lm[`bust.${s}`], d = s === 'L' ? -1 : 1;
        stk(ctx, [[bc.x + d * rB * 0.64, bc.y + rB * 0.26], [bc.x + d * rB * 0.20, bc.y + rB * 0.70], [bc.x - d * rB * 0.24, bc.y + rB * 0.48]], 'rgba(168,124,116,0.34)', 1.05, 1, 's');
      }
    }
    stk(ctx, [[w.L[8][0] + 4, w.L[8][1]], [hM[0] - 4, hM[1] - 6]], 'rgba(255,255,255,0.32)', 1.15, 1, 's');
    stk(ctx, [[w.R[8][0] - 4, w.R[8][1]], [hM[0] + 6, hM[1] - 8]], 'rgba(165,130,122,0.26)', 1.1, 1, 's');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= eO;
    smP(ctx, poly, 1);
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.05 * lwScale;
    ctx.stroke();
    ctx.restore();
  }
};
