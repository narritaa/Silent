export default {
  id: 'hairpin',
  name: 'Kẹp tóc ngọc trai',
  hook: 'hair',
  draw(ctx, char, pal, lwScale) {
    if (char.viewProj.backVisibility > 0.6) return;
    ctx.save();
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 3 * lwScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(56, -34);
    ctx.lineTo(90, -18);
    ctx.stroke();
    ctx.fillStyle = '#fffaf4';
    ctx.beginPath();
    ctx.arc(66, -30, 3, 0, Math.PI * 2);
    ctx.arc(76, -25, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
