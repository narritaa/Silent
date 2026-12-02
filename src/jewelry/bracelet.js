export default {
  id: 'bracelet',
  name: 'Vòng tay vàng (Bracelet)',
  hook: 'wrist',
  draw(ctx, char, pal, lwScale, { wristBone }) {
    if (!wristBone) return;
    const H = char.getEffectiveBody().H;
    ctx.save();
    ctx.translate(wristBone.wx, wristBone.wy);
    ctx.rotate(wristBone.wrot);
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 2.2 * lwScale;
    ctx.beginPath();
    ctx.moveTo(-0.044 * H, 0);
    ctx.lineTo(0.044 * H, 0);
    ctx.stroke();
    ctx.fillStyle = pal.gem;
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
