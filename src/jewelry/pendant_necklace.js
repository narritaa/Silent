import { stk } from '../core/math.js';

export default {
  id: 'pendant_necklace',
  name: 'Dây chuyền đá quý',
  hook: 'neck',
  draw(ctx, char, pal, lwScale) {
    const { lm } = char.anat;
    const vp = char.viewProj;
    const sn = lm['neck.sternalNotch'];
    const cL = lm['clavicle.L'], cR = lm['clavicle.R'];
    if (!sn || !cL || !cR) return;

    if (vp.backVisibility > 0.55) {
      stk(ctx, [[sn.x - 10, sn.y + 2], [sn.x, sn.y + 6], [sn.x + 10, sn.y + 2]], pal.gold, 1.0 * lwScale, 1, 's');
    } else if (vp.profileBlend > 0.55) {
      const d = vp.sideSign;
      stk(ctx, [[sn.x - d * 8, sn.y - 1], [sn.x + d * 2, sn.y + 5], [sn.x + d * 5, sn.y + 13]], pal.gold, 1.15 * lwScale, 1, 's');
      ctx.beginPath();
      ctx.ellipse(sn.x + d * 5, sn.y + 15, 2, 3.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.gem;
      ctx.fill();
    } else {
      const pX = lm.sternum.x, pY = lm.sternum.y - 6;
      stk(ctx, [[sn.x - 10, sn.y + 1], [cL.x + 8, cL.y + 4], [pX, pY], [cR.x - 8, cR.y + 4], [sn.x + 10, sn.y + 1]], pal.gold, 1.15 * lwScale, 1, 's');
      ctx.beginPath();
      ctx.moveTo(pX, pY + 1);
      ctx.bezierCurveTo(pX - 4.2, pY + 6, pX - 4.6, pY + 12.5, pX, pY + 15);
      ctx.bezierCurveTo(pX + 4.6, pY + 12.5, pX + 4.2, pY + 6, pX, pY + 1);
      ctx.fillStyle = pal.gold;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(pX, pY + 8.5, 2.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.gem;
      ctx.fill();
    }
  }
};
