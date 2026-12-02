import { smP } from '../../core/math.js';
import { wrapTorso } from '../helpers.js';

export default {
  id: 'boxers',
  slot: 'underwearBottom',
  name: 'Quần lót nam (Boxers)',
  draw(ctx, char, pal, lwScale) {
    const { lm, H } = char.anat;
    const w = wrapTorso(char, 0.68, 0.86, 1.2, 0);
    const cr = lm.crotch;

    ctx.save();
    ctx.globalAlpha *= char.underOp;
    const legDrop = 0.045 * H;
    const poly = [
      w.L[0],
      w.L[10],
      [w.L[10][0] + 2, cr.y + legDrop],
      [cr.x - 4, cr.y + legDrop * 0.65],
      [cr.x, cr.y + 1],
      [cr.x + 4, cr.y + legDrop * 0.65],
      [w.R[10][0] - 2, cr.y + legDrop],
      w.R[10],
      w.R[0]
    ];
    smP(ctx, poly, 1);
    ctx.fillStyle = pal.topD || '#1b2236';
    ctx.fill();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 0.9 * lwScale;
    ctx.stroke();

    ctx.fillStyle = pal.gold;
    ctx.fillRect(w.L[0][0], w.L[0][1] - 2, w.R[0][0] - w.L[0][0], 4.2);
    ctx.restore();
  }
};
