export default {
  id: 'drop_earrings',
  name: 'Khuyên tai giọt lệ',
  hook: 'ears',
  draw(ctx, char, pal, lwScale, { earX, earY, headRot, sf }) {
    ctx.save();
    ctx.translate(earX, earY);
    ctx.rotate(-headRot + Math.sin(char.t * 1.5 + sf) * 0.07);
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 1.6 * lwScale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.ellipse(0, 15.5, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.gem;
    ctx.beginPath();
    ctx.arc(0, 16, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
