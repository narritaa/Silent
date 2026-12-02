export default {
  id: 'ribbon_bow',
  name: 'Nơ cài tóc (Ribbon)',
  hook: 'headTop',
  draw(ctx, char, pal, lwScale) {
    const vp = char.viewProj;
    const bx = 62 * vp.cosY + vp.sinY * 16;
    ctx.save();
    ctx.translate(bx, -94);
    ctx.rotate(0.28 * vp.cosY);
    ctx.fillStyle = pal.topL;
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.8 * lwScale;
    for (const sf of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(sf * 18, -14, sf * 28, -4, sf * 24, 10);
      ctx.bezierCurveTo(sf * 16, 14, sf * 6, 6, 0, 0);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = pal.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
};
