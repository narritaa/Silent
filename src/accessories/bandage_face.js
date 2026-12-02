export default {
  id: 'bandage_face',
  name: 'Băng cá nhân má',
  hook: 'headFront',
  draw(ctx, char, pal, lwScale) {
    const vp = char.viewProj;
    if (vp.backVisibility > 0.55) return;
    const x = vp.sinY * 26 + 38 * vp.cosY;
    ctx.save();
    ctx.translate(x, 42);
    ctx.rotate(-0.24);
    ctx.fillStyle = '#f7e0cb';
    ctx.strokeStyle = '#9e755c';
    ctx.lineWidth = 1.4 * lwScale;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-14, -5.5, 28, 11, 4);
    else ctx.rect(-14, -5.5, 28, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6ef';
    ctx.fillRect(-5, -4, 10, 8);
    ctx.restore();
  }
};
