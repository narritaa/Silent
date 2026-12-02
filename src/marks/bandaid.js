export default {
  id: 'bandaid',
  name: 'Băng cá nhân',
  draw(ctx, mark, char, lwScale) {
    const w = mark.radius * 1.9;
    const h = mark.radius * 0.68;
    ctx.save();
    ctx.rotate(mark.angle || -0.3);

    ctx.fillStyle = '#f6dfc8';
    ctx.strokeStyle = '#9c7258';
    ctx.lineWidth = 0.9 * lwScale;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.35);
    else ctx.rect(-w * 0.5, -h * 0.5, w, h);
    ctx.fill();
    ctx.stroke();

    // Center gauze pad
    ctx.fillStyle = '#fff6ee';
    ctx.fillRect(-w * 0.18, -h * 0.36, w * 0.36, h * 0.72);
    ctx.restore();
  }
};
