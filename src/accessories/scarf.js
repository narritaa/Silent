import { smP, stk } from '../core/math.js';

export default {
  id: 'scarf',
  name: 'Khăn quàng cổ',
  hook: 'neck',
  draw(ctx, char, pal, lwScale) {
    const { lm, H } = char.anat;
    const sn = lm['neck.sternalNotch'];
    const cL = lm['clavicle.L'], cR = lm['clavicle.R'];
    if (!sn) return;
    const w = 0.22 * H;
    const sw = Math.sin(char.t * 1.4) * 3;

    ctx.save();
    // Hanging tail
    const tail = [
      [sn.x - 4, sn.y],
      [sn.x - 10 + sw * 0.5, sn.y + 0.34 * H],
      [sn.x + 8 + sw, sn.y + 0.36 * H],
      [sn.x + 10, sn.y]
    ];
    smP(ctx, tail, 1);
    ctx.fillStyle = pal.topL;
    ctx.fill();
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.1 * lwScale;
    ctx.stroke();

    // Neck wrap collar
    ctx.beginPath();
    ctx.ellipse(sn.x, sn.y - 2, Math.max(12, cL && cR ? Math.abs(cR.x - cL.x) * 0.42 : w * 0.72), 0.08 * H, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.top;
    ctx.fill();
    ctx.stroke();
    stk(ctx, [[sn.x - w * 0.45, sn.y - 3], [sn.x, sn.y + 2], [sn.x + w * 0.45, sn.y - 3]], pal.topD, 1.3 * lwScale, 0.65, 's');
    ctx.restore();
  }
};
