export default {
  id: 'sweat',
  name: 'Giọt mồ hôi',
  draw(ctx, mark, char, lwScale) {
    const r = mark.radius || 5.5;
    const bob = Math.sin((char.t || 0) * 5) * 1.5;
    ctx.save();
    ctx.translate(0, bob);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.72, 0, r * 0.65, r * 0.9, 0, r * 0.95);
    ctx.bezierCurveTo(-r * 0.65, r * 0.9, -r * 0.72, 0, 0, -r);
    ctx.closePath();
    ctx.fillStyle = 'rgba(195,235,255,0.88)';
    ctx.fill();
    ctx.strokeStyle = '#5a94c2';
    ctx.lineWidth = 0.9 * lwScale;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.18, r * 0.25, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
