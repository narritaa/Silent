export default {
  id: 'scratch',
  name: 'Vết trầy xước',
  draw(ctx, mark, char, lwScale) {
    const r = mark.radius;
    const sev = mark.severity ?? 0.85;
    ctx.save();
    ctx.rotate(mark.angle || -0.35);
    ctx.strokeStyle = `rgba(168,36,52,${0.86 * sev})`;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const y = i * r * 0.26;
      const len = r * (i === 0 ? 0.95 : 0.72);
      ctx.lineWidth = (i === 0 ? 1.45 : 1.05) * lwScale;
      ctx.beginPath();
      ctx.moveTo(-len, y - 0.8);
      ctx.quadraticCurveTo(0, y + 1.2, len, y - 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }
};
