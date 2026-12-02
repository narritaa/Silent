export default {
  id: 'bruise',
  name: 'Vết bầm tím',
  draw(ctx, mark, char, lwScale) {
    const r = mark.radius;
    const sev = mark.severity ?? 0.8;
    ctx.save();
    ctx.rotate(mark.angle || 0);
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    g.addColorStop(0, `rgba(68,26,92,${0.62 * sev})`);
    g.addColorStop(0.55, `rgba(128,46,112,${0.42 * sev})`);
    g.addColorStop(0.85, `rgba(168,94,126,${0.20 * sev})`);
    g.addColorStop(1, 'rgba(168,94,126,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.15, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle capillary speckling
    ctx.fillStyle = `rgba(54,18,74,${0.32 * sev})`;
    ctx.beginPath();
    ctx.arc(-r * 0.25, r * 0.1, Math.max(0.8, r * 0.16), 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.15, Math.max(0.7, r * 0.12), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
