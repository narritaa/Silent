import { smP, stk, buildLimbContour, toW } from '../../core/math.js';
import { wrapTorso } from '../helpers.js';

export default {
  id: 'trousers',
  slot: 'bottom',
  name: 'Quần dài (Trousers)',
  draw(ctx, char, pal, lwScale) {
    const { lm, H } = char.anat;
    const w = wrapTorso(char, 0.58, 0.86, 4.0, 0);
    const cr = lm.crotch;
    ctx.save();
    ctx.globalAlpha *= char.skirtOp;
    const poly = [...w.L, [cr.x, cr.y + 0.08 * H], ...w.R.slice().reverse()];
    smP(ctx, poly, 1);
    // Match trouser leg fill color seamlessly so waist-to-leg transition has zero dark flap!
    ctx.fillStyle = pal.sk;
    ctx.fill();

    stk(ctx, w.L, pal.hairL, 1.15 * lwScale, 1, 's');
    stk(ctx, w.R, pal.hairLSoft, 1.15 * lwScale, 1, 's');
    stk(ctx, [w.L[0], [(w.L[0][0] + w.R[0][0]) * 0.5, w.L[0][1] + 2], w.R[0]], pal.skD, 4.5, 0.85, 's');
    if (char.viewProj.frontVisibility > 0.4) {
      const midX = (w.L[0][0] + w.R[0][0]) * 0.5;
      stk(ctx, [[midX, w.L[0][1] + 4], [cr.x, cr.y - 0.03 * H]], pal.skD, 1.2 * lwScale, 0.72, 's');
    }
    ctx.restore();
  },
  drawLeg(ctx, char, sTag, stations, pal, lwScale) {
    const H = char.getEffectiveBody().H;
    const b1 = char.bones[`thigh.${sTag}`];
    const topAnchor = b1 ? toW(b1, 0, -0.18 * H) : stations[0].pt;
    const adjStations = [
      { pt: topAnchor, rL: stations[0].rL * 1.08, rR: stations[0].rR * 1.08 },
      ...stations.slice(0, stations.length - 1)
    ];
    const legC = buildLimbContour(adjStations, 3.4);
    ctx.save();
    ctx.globalAlpha *= char.skirtOp;
    smP(ctx, legC.poly, 1);
    ctx.fillStyle = pal.sk;
    ctx.fill();
    stk(ctx, legC.L.slice(3), pal.hairL, 1.15 * lwScale, 1, 's');
    stk(ctx, legC.R.slice(3), pal.hairLSoft, 1.1 * lwScale, 1, 's');
    stk(ctx, [legC.L[legC.L.length - 1], legC.R[legC.R.length - 1]], pal.hairL, 1.1 * lwScale, 1, 's');
    ctx.restore();
  }
};
