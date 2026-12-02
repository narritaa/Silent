import { stk } from '../../core/math.js';

export default {
  id: 'mary_janes',
  slot: 'shoes',
  name: 'Giày Mary Jane',
  drawFoot(ctx, char, H, pal, lwScale, isSide, isBack, sideSign) {
    const hasSock = !!char.eq.sck;
    if (isSide) {
      const sd = sideSign;
      // Grounded patent Mary Jane in side profile resting flush at y = 0.168*H
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.050 * H * sd, -0.05 * H);
      ctx.bezierCurveTo(-0.088 * H * sd, 0.05 * H, -0.092 * H * sd, 0.13 * H, -0.068 * H * sd, 0.165 * H);
      ctx.lineTo(0.11 * H * sd, 0.165 * H);
      ctx.bezierCurveTo(0.185 * H * sd, 0.166 * H, 0.236 * H * sd, 0.155 * H, 0.238 * H * sd, 0.130 * H);
      ctx.bezierCurveTo(0.232 * H * sd, 0.098 * H, 0.145 * H * sd, 0.072 * H, 0.058 * H * sd, -0.05 * H);
      ctx.closePath();

      const sg = ctx.createLinearGradient(-0.08 * H * sd, 0.04 * H, 0.22 * H * sd, 0.16 * H);
      sg.addColorStop(0, '#18070d');
      sg.addColorStop(0.45, pal.shoe);
      sg.addColorStop(1, '#1c0910');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#14060a';
      ctx.lineWidth = 1.2 * lwScale;
      ctx.stroke();

      // Sock/skin cutout opening at instep
      ctx.beginPath();
      ctx.ellipse(0.03 * H * sd, 0.02 * H, 0.065 * H, 0.038 * H, sd * -0.35, 0, Math.PI * 2);
      ctx.fillStyle = hasSock ? pal.sck : pal.skin;
      ctx.fill();

      // Grounded flat outsole + low block heel flush at 0.165..0.178*H
      ctx.fillStyle = '#12060a';
      ctx.fillRect(sd > 0 ? -0.084 * H : 0.038 * H, 0.156 * H, 0.046 * H, 0.022 * H);
      stk(ctx, [[-0.068 * H * sd, 0.166 * H], [0.06 * H * sd, 0.166 * H], [0.224 * H * sd, 0.156 * H]], '#12060a', 2.2 * lwScale, 0.96, 's');

      // Instep strap + metallic gold buckle
      stk(ctx, [[-0.015 * H * sd, 0.040 * H], [0.072 * H * sd, 0.058 * H]], pal.shoe, 3.0 * lwScale, 1, 's');
      stk(ctx, [[-0.015 * H * sd, 0.040 * H], [0.072 * H * sd, 0.058 * H]], '#14060a', 1.1 * lwScale, 0.8, 's');
      ctx.fillStyle = pal.gold;
      ctx.fillRect(sd > 0 ? 0.036 * H : -0.058 * H, 0.042 * H, 0.022 * H, 0.020 * H);

      // Glossy patent toe highlight
      ctx.beginPath();
      ctx.ellipse(0.165 * H * sd, 0.120 * H, 0.036 * H, 0.012 * H, sd * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,244,240,0.34)';
      ctx.fill();
      ctx.restore();
    } else if (isBack) {
      ctx.beginPath();
      ctx.moveTo(-0.052 * H, -0.05 * H);
      ctx.bezierCurveTo(-0.068 * H, 0.05 * H, -0.064 * H, 0.14 * H, -0.042 * H, 0.168 * H);
      ctx.quadraticCurveTo(0, 0.180 * H, 0.042 * H, 0.168 * H);
      ctx.bezierCurveTo(0.064 * H, 0.14 * H, 0.068 * H, 0.05 * H, 0.052 * H, -0.05 * H);
      ctx.closePath();
      ctx.fillStyle = pal.shoe;
      ctx.fill();
      ctx.strokeStyle = '#14060a';
      ctx.lineWidth = 1.15 * lwScale;
      ctx.stroke();
      ctx.fillStyle = '#12060a';
      ctx.fillRect(-0.028 * H, 0.150 * H, 0.056 * H, 0.030 * H);
    } else {
      // Grounded front perspective Mary Jane: wraps ankle at -0.05*H and rests flat on sole at 0.178*H
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.052 * H, -0.05 * H);
      ctx.bezierCurveTo(-0.066 * H, 0.04 * H, -0.066 * H, 0.135 * H, -0.045 * H, 0.167 * H);
      ctx.quadraticCurveTo(0, 0.184 * H, 0.045 * H, 0.167 * H);
      ctx.bezierCurveTo(0.066 * H, 0.135 * H, 0.066 * H, 0.04 * H, 0.052 * H, -0.05 * H);
      ctx.closePath();

      const fg = ctx.createLinearGradient(-0.06 * H, 0.02 * H, 0.06 * H, 0.17 * H);
      fg.addColorStop(0, '#18070d');
      fg.addColorStop(0.42, pal.shoe);
      fg.addColorStop(0.85, pal.shoe);
      fg.addColorStop(1, '#1a080e');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = '#14060a';
      ctx.lineWidth = 1.15 * lwScale;
      ctx.stroke();

      // Grounded flat sole rim
      stk(ctx, [[-0.045 * H, 0.168 * H], [0, 0.181 * H], [0.045 * H, 0.168 * H]], '#12060a', 2.6 * lwScale, 0.96, 's');

      // Sock/skin cutout opening
      ctx.beginPath();
      ctx.ellipse(0, 0.032 * H, 0.039 * H, 0.043 * H, 0, 0, Math.PI * 2);
      ctx.fillStyle = hasSock ? pal.sck : pal.skin;
      ctx.fill();
      ctx.strokeStyle = '#14060a';
      ctx.lineWidth = 0.9 * lwScale;
      ctx.stroke();

      // Patent leather instep strap + outer metallic buckle
      stk(ctx, [[-0.050 * H, 0.042 * H], [0, 0.054 * H], [0.050 * H, 0.042 * H]], pal.shoe, 3.0 * lwScale, 1, 's');
      stk(ctx, [[-0.050 * H, 0.040 * H], [0, 0.052 * H], [0.050 * H, 0.040 * H]], '#14060a', 0.9 * lwScale, 0.85, 's');

      // Gold buckle clasp
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.5 * lwScale;
      ctx.strokeRect(0.030 * H, 0.037 * H, 0.017 * H, 0.016 * H);
      ctx.fillStyle = 'rgba(255,252,240,0.85)';
      ctx.beginPath();
      ctx.arc(0.034 * H, 0.041 * H, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Glossy patent toe-box highlight + secondary glint
      ctx.beginPath();
      ctx.ellipse(0.012 * H, 0.125 * H, 0.018 * H, 0.028 * H, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,244,240,0.32)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-0.016 * H, 0.106 * H, 0.006 * H, 0.014 * H, 0.18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,248,245,0.24)';
      ctx.fill();
      ctx.restore();
    }
  }
};
