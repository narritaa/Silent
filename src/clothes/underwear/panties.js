export default {
  id: 'panties',
  slot: 'underwearBottom',
  name: 'Quần lót nữ (Panties)',
  draw(ctx, char, pal, lwScale) {
    const { lm } = char.anat;
    const { torsoL, torsoR, sampleSide } = char.contour;
    const vp = char.viewProj;
    const hL = sampleSide(torsoL, 0.74), hR = sampleSide(torsoR, 0.74);
    const gL = lm['groin.L'], gR = lm['groin.R'], cr = lm.crotch, pb = lm.pubis;

    ctx.save();
    ctx.globalAlpha *= char.underOp;
    ctx.beginPath();
    if (vp.profileBlend > 0.55) {
      ctx.moveTo(hL[0] - 1, hL[1]);
      ctx.quadraticCurveTo(pb.x, pb.y - 2, hR[0] + 1, hR[1]);
      ctx.quadraticCurveTo(gR.x, gR.y, cr.x, cr.y + 1.5);
      ctx.quadraticCurveTo(hL[0] + 4, cr.y - 4, hL[0] - 1, hL[1]);
    } else {
      const midTop = [(hL[0] + hR[0]) * 0.5, (hL[1] + hR[1]) * 0.5 + 5];
      ctx.moveTo(hL[0] - 1, hL[1]);
      ctx.quadraticCurveTo(midTop[0], midTop[1], hR[0] + 1, hR[1]);
      ctx.lineTo(hR[0] + 1, hR[1] + 4);
      ctx.quadraticCurveTo(gR.x, gR.y - 1, cr.x + 3, cr.y + 1.5);
      ctx.lineTo(cr.x - 3, cr.y + 1.5);
      ctx.quadraticCurveTo(gL.x, gL.y - 1, hL[0] - 1, hL[1] + 4);
    }
    ctx.closePath();
    ctx.fillStyle = pal.pan;
    ctx.fill();
    ctx.strokeStyle = pal.lineSoft;
    ctx.lineWidth = 0.95 * lwScale;
    ctx.stroke();

    if (vp.profileBlend <= 0.55) {
      const bowX = (hL[0] + hR[0]) * 0.5;
      const bowY = (hL[1] + hR[1]) * 0.5 + 5;
      ctx.fillStyle = pal.bra;
      ctx.beginPath();
      ctx.arc(bowX, bowY, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};
