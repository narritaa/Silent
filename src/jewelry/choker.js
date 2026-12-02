import { stk } from '../core/math.js';

export default {
  id: 'choker',
  name: 'Vòng cổ Choker',
  hook: 'neck',
  draw(ctx, char, pal, lwScale) {
    const { lm, H } = char.anat;
    const sn = lm['neck.sternalNotch'];
    if (!sn) return;
    const nw = 0.095 * H * (char.getEffectiveBody().neckWidth || 1);
    const y = sn.y - 0.09 * H;
    stk(ctx, [[sn.x - nw, y], [sn.x, y + 2], [sn.x + nw, y]], '#1a121b', 3.4 * lwScale, 0.92, 's');
    ctx.fillStyle = pal.gold;
    ctx.beginPath();
    ctx.arc(sn.x, y + 2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
};
