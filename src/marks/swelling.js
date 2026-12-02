export default {
  id: 'swelling',
  name: 'Sưng đỏ / Dấu tát',
  draw(ctx, mark, char, lwScale) {
    const r = mark.radius;
    const sev = mark.severity ?? 0.8;
    ctx.save();
    ctx.rotate(mark.angle || 0.2);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
    g.addColorStop(0, `rgba(242,84,96,${0.58 * sev})`);
    g.addColorStop(0.7, `rgba(244,120,126,${0.28 * sev})`);
    g.addColorStop(1, 'rgba(244,120,126,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.15, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anime slap/impact hash lines
    ctx.strokeStyle = `rgba(218,54,74,${0.52 * sev})`;
    ctx.lineWidth = 1.0 * lwScale;
    for (const dx of [-r * 0.4, 0, r * 0.4]) {
      ctx.beginPath();
      ctx.moveTo(dx - 1.5, -r * 0.25);
      ctx.lineTo(dx + 1.5, r * 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }
};
