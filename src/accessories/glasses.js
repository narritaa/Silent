export default {
  id: 'glasses',
  name: 'Kính cận anime',
  hook: 'headFront',
  draw(ctx, char, pal, lwScale) {
    const vp = char.viewProj;
    if (vp.backVisibility > 0.55) return;
    const shiftX = vp.sinY * 26;
    const eyeSep = 32 * vp.cosY;
    const rx = 22 * Math.max(0.45, vp.absCos);

    ctx.save();
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 2.4 * lwScale;
    ctx.fillStyle = 'rgba(220,242,255,0.14)';

    for (const sf of [-1, 1]) {
      const ex = shiftX + sf * eyeSep;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(ex - rx, 4, rx * 2, 32, 8);
      else ctx.rect(ex - rx, 4, rx * 2, 32);
      ctx.fill();
      ctx.stroke();

      // Specular glass glint
      ctx.beginPath();
      ctx.moveTo(ex - rx * 0.5, 8);
      ctx.lineTo(ex - rx * 0.1, 30);
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.strokeStyle = pal.hairL;
      ctx.lineWidth = 2.4 * lwScale;
    }

    // Bridge
    ctx.beginPath();
    ctx.moveTo(shiftX - eyeSep + rx, 16);
    ctx.quadraticCurveTo(shiftX, 12, shiftX + eyeSep - rx, 16);
    ctx.stroke();
    ctx.restore();
  }
};
