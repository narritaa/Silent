import { stk } from '../../core/math.js';

export default {
  id: 'sneakers',
  slot: 'shoes',
  name: 'Giày Sneakers',
  drawFoot(ctx, char, H, pal, lwScale, isSide, isBack, sideSign) {
    if (isSide) {
      const sd = sideSign;
      ctx.save();
      // Padded sneaker collar + raised tongue wrapping ankle up to -0.055*H
      ctx.beginPath();
      ctx.moveTo(-0.054 * H * sd, -0.052 * H);
      ctx.lineTo(-0.084 * H * sd, 0.168 * H);
      ctx.lineTo(0.242 * H * sd, 0.168 * H);
      ctx.quadraticCurveTo(0.252 * H * sd, 0.095 * H, 0.068 * H * sd, -0.018 * H);
      ctx.quadraticCurveTo(0.01 * H * sd, -0.060 * H, -0.054 * H * sd, -0.052 * H);
      ctx.closePath();

      const sg = ctx.createLinearGradient(-0.08 * H * sd, 0, 0.24 * H * sd, 0.16 * H);
      sg.addColorStop(0, '#181a24');
      sg.addColorStop(0.45, pal.shoe);
      sg.addColorStop(1, pal.shoe);
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#14141c';
      ctx.lineWidth = 1.2 * lwScale;
      ctx.stroke();

      // Side athletic stripe
      stk(ctx, [[-0.04 * H * sd, 0.09 * H], [0.05 * H * sd, 0.115 * H], [0.14 * H * sd, 0.08 * H]], '#f2eff0', 2.4 * lwScale, 0.88, 's');

      // Crisp flat white rubber outsole flush at 0.168*H
      ctx.fillStyle = '#f4f2f2';
      ctx.fillRect(sd > 0 ? -0.084 * H : -0.242 * H, 0.144 * H, 0.326 * H, 0.030 * H);
      ctx.strokeStyle = '#181922';
      ctx.lineWidth = 1.0 * lwScale;
      ctx.strokeRect(sd > 0 ? -0.084 * H : -0.242 * H, 0.144 * H, 0.326 * H, 0.030 * H);

      // Laces & collar rim
      stk(ctx, [[0.035 * H * sd, 0.01 * H], [0.115 * H * sd, 0.065 * H]], '#f2eff0', 1.6 * lwScale, 1, 's');
      stk(ctx, [[-0.052 * H * sd, -0.044 * H], [0.02 * H * sd, -0.028 * H]], pal.sckH || '#4a4e64', 2.0 * lwScale, 0.85, 's');
      ctx.restore();
    } else {
      // Grounded front/back sneaker with padded tongue collar (-0.055*H) and flat white outsole (0.165..0.185*H)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.064 * H, -0.052 * H);
      ctx.quadraticCurveTo(0, -0.068 * H, 0.064 * H, -0.052 * H);
      ctx.bezierCurveTo(0.082 * H, 0.05 * H, 0.084 * H, 0.14 * H, 0.056 * H, 0.168 * H);
      ctx.quadraticCurveTo(0, 0.188 * H, -0.056 * H, 0.168 * H);
      ctx.bezierCurveTo(-0.084 * H, 0.14 * H, -0.082 * H, 0.05 * H, -0.064 * H, -0.052 * H);
      ctx.closePath();

      const fg = ctx.createLinearGradient(-0.06 * H, 0, 0.06 * H, 0.16 * H);
      fg.addColorStop(0, '#171922');
      fg.addColorStop(0.45, pal.shoe);
      fg.addColorStop(1, '#1d202b');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = '#14141c';
      ctx.lineWidth = 1.2 * lwScale;
      ctx.stroke();

      // Grounded white rubber outsole + dark tread line + subtle toe-cap sheen
      stk(ctx, [[-0.056 * H, 0.164 * H], [0, 0.180 * H], [0.056 * H, 0.164 * H]], '#f4f2f2', 3.8 * lwScale, 1, 's');
      stk(ctx, [[-0.054 * H, 0.172 * H], [0, 0.186 * H], [0.054 * H, 0.172 * H]], '#1c1d26', 1.3 * lwScale, 0.92, 's');

      if (!isBack) {
        // Padded sneaker tongue + side stripes + criss-cross laces
        ctx.fillStyle = pal.sckH || '#363b4d';
        ctx.beginPath();
        ctx.ellipse(0, -0.030 * H, 0.032 * H, 0.028 * H, 0, 0, Math.PI * 2);
        ctx.fill();

        stk(ctx, [[-0.054 * H, 0.08 * H], [-0.034 * H, 0.12 * H]], '#f4f2f2', 1.7 * lwScale, 0.85, 's');
        stk(ctx, [[0.054 * H, 0.08 * H], [0.034 * H, 0.12 * H]], '#f4f2f2', 1.7 * lwScale, 0.85, 's');

        for (const ly of [0.015 * H, 0.048 * H]) {
          stk(ctx, [[-0.025 * H, ly], [0.025 * H, ly + 0.024 * H]], '#f4f2f2', 1.45 * lwScale, 1, 's');
          stk(ctx, [[0.025 * H, ly], [-0.025 * H, ly + 0.024 * H]], '#f4f2f2', 1.45 * lwScale, 1, 's');
        }
        // Subtle toe-box shine
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.ellipse(0.012 * H, 0.128 * H, 0.018 * H, 0.020 * H, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
};
