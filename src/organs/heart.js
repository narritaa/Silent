export default {
  id: 'heart',
  name: 'Tim & Động mạch (Circulatory)',
  layer: 'circulatory',
  order: 40,

  buildLandmarks({ add, chest, H, vp }) {
    if (!chest) return;
    const lx = (-0.06 * H * vp.cosY) + vp.sinY * 0.06 * H;
    add('internal.heart', chest, lx, chest.len * 0.43, 0.13 * H);
  },

  draw(ctx, char, lm, vp, state) {
    const hm = lm['internal.heart'];
    if (!hm) return;
    const H = char.getEffectiveBody().H;
    const shock = state.organShock?.['internal.heart'] || 0;
    const dmg = state.organDamage?.['internal.heart'] || 0;
    const rate = 2.2 + (char.arousal / 100) * 1.8 + shock * 3.0;
    const beat = 1 + Math.pow(Math.max(0, Math.sin(char.t * rate * Math.PI)), 3) * 0.11;

    ctx.save();
    ctx.translate(hm.x, hm.y);
    ctx.rotate(hm.b.wrot + 0.18 * vp.cosY);
    ctx.scale(beat * (0.78 + 0.22 * vp.absCos), beat);

    // Aortic arch
    ctx.beginPath();
    ctx.arc(0, -0.08 * H, 0.055 * H, Math.PI * 0.9, Math.PI * 2.05);
    ctx.strokeStyle = 'rgba(255,95,120,0.88)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Anatomical heart silhouette
    ctx.beginPath();
    ctx.moveTo(0, -0.075 * H);
    ctx.bezierCurveTo(0.085 * H, -0.095 * H, 0.105 * H, 0.02 * H, -0.015 * H, 0.11 * H);
    ctx.bezierCurveTo(-0.10 * H, 0.03 * H, -0.085 * H, -0.085 * H, 0, -0.075 * H);
    ctx.closePath();
    ctx.fillStyle = shock > 0.05 ? 'rgba(255,30,68,0.94)' : 'rgba(232,42,78,0.85)';
    ctx.fill();
    ctx.strokeStyle = dmg > 0 ? '#ffd166' : '#ff9eb2';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Coronary branch
    ctx.beginPath();
    ctx.moveTo(0, -0.04 * H);
    ctx.quadraticCurveTo(0.02 * H, 0.02 * H, -0.01 * H, 0.08 * H);
    ctx.strokeStyle = 'rgba(255,214,220,0.6)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.restore();
  }
};
