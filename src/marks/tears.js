export default {
  id: 'tears',
  name: 'Nước mắt',
  draw(ctx, mark, char, lwScale) {
    const r = mark.radius || 5;
    const t = char.t || 0;
    const dropOffset = ((t * 18 + (mark.seed || 0)) % 14);
    ctx.save();
    // Teardrop trail
    const g = ctx.createLinearGradient(0, -r * 0.5, 0, r * 1.8);
    g.addColorStop(0, 'rgba(210,240,255,0.85)');
    g.addColorStop(1, 'rgba(170,224,255,0.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.6, r * 0.32, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();

    // Falling droplet
    ctx.beginPath();
    ctx.ellipse(0, dropOffset * 0.65, r * 0.28, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(235,250,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,192,235,0.75)';
    ctx.lineWidth = 0.7 * lwScale;
    ctx.stroke();
    ctx.restore();
  }
};
