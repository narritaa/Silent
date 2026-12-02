export default {
  id: 'scar',
  name: 'Vết sẹo',
  draw(ctx, mark, char, lwScale) {
    const r = mark.radius;
    const sev = mark.severity ?? 0.9;
    ctx.save();
    ctx.rotate(mark.angle || -0.25);

    // Outer healed pink ridge
    ctx.strokeStyle = `rgba(196,112,118,${0.55 * sev})`;
    ctx.lineWidth = 2.6 * lwScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, r * 0.18, r, -r * 0.08);
    ctx.stroke();

    // Inner pale scar tissue
    ctx.strokeStyle = `rgba(255,232,226,${0.85 * sev})`;
    ctx.lineWidth = 1.2 * lwScale;
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, 0);
    ctx.quadraticCurveTo(0, r * 0.16, r * 0.92, -r * 0.06);
    ctx.stroke();

    // Cross-stitch / classic anime scar ticks
    ctx.strokeStyle = `rgba(176,92,98,${0.68 * sev})`;
    ctx.lineWidth = 0.9 * lwScale;
    for (const f of [-0.55, 0, 0.55]) {
      const cx = r * f;
      ctx.beginPath();
      ctx.moveTo(cx - 1.2, -r * 0.22);
      ctx.lineTo(cx + 1.2, r * 0.24);
      ctx.stroke();
    }
    ctx.restore();
  }
};
