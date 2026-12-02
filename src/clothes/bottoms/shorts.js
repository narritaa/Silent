import { smP, buildLimbContour, lerp } from '../../core/math.js';
import { wrapTorso } from '../helpers.js';

export default {
  id: 'shorts',
  slot: 'bottom',
  name: 'Quần short (Shorts)',
  draw(ctx, char, pal, lwScale) {
    const { lm } = char.anat;
    const w = wrapTorso(char, 0.62, 0.90, 2.5, 0);
    const cr = lm.crotch;
    ctx.save();
    ctx.globalAlpha *= char.skirtOp;
    const poly = [...w.L, [cr.x, cr.y + 4], ...w.R.slice().reverse()];
    smP(ctx, poly, 1);
    ctx.fillStyle = pal.sk;
    ctx.fill();
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.15 * lwScale;
    ctx.stroke();
    ctx.restore();
  },
  drawLeg(ctx, char, sTag, stations, pal, lwScale) {
    const legC = buildLimbContour(stations.slice(0, 3), 2.5);
    const cut = Math.floor(legC.L.length * 0.68);
    const sL = legC.L.slice(0, cut), sR = legC.R.slice(0, cut);
    if (sL.length < 2) return;
    ctx.save();
    ctx.globalAlpha *= char.skirtOp;
    smP(ctx, [...sL, ...sR.slice().reverse()], 1);
    ctx.fillStyle = pal.sk;
    ctx.fill();
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.1 * lwScale;
    ctx.stroke();
    ctx.restore();
  }
};
