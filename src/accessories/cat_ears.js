export default {
  id: 'cat_ears',
  name: 'Tai mèo (Nekomimi)',
  hook: 'headTop',
  draw(ctx, char, pal, lwScale) {
    const vp = char.viewProj;
    const shiftX = vp.sinY * 14;
    const xOff = 54 * Math.max(0.45, vp.absCos);

    ctx.save();
    for (const sf of [-1, 1]) {
      const ex = shiftX + sf * xOff;
      ctx.save();
      ctx.translate(ex, -108);
      ctx.rotate(sf * 0.32);

      // Outer fur ear
      ctx.beginPath();
      ctx.moveTo(-24, 14);
      ctx.quadraticCurveTo(-8, -34, 4, -46);
      ctx.quadraticCurveTo(22, -24, 24, 14);
      ctx.closePath();
      ctx.fillStyle = pal.hair;
      ctx.fill();
      ctx.strokeStyle = pal.hairL;
      ctx.lineWidth = 2.0 * lwScale;
      ctx.stroke();

      // Inner pink ear
      if (vp.backVisibility < 0.6) {
        ctx.beginPath();
        ctx.moveTo(-13, 10);
        ctx.quadraticCurveTo(-4, -22, 3, -30);
        ctx.quadraticCurveTo(13, -15, 14, 10);
        ctx.closePath();
        ctx.fillStyle = '#f8b4c4';
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
};
