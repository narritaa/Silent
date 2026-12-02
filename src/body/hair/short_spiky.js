import { renderBackHairChain, drawLayeredSideStrand } from './helpers.js';

export default {
  id: 'short_spiky',
  name: 'Short Spiky (Tóc ngắn nam)',
  drawBackWorld(ctx, char, pal, rc, lwScale, isFrontLayer) {
    const vp = char.viewProj;
    if (vp.backVisibility <= 0.5 || !isFrontLayer) return;
    renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx: 1, numLocks: 5, dropLen: 9, flareScale: 0.06 });
  },
  drawHeadCrown(ctx, char, pal, lwScale) {
    const vp = char.viewProj;
    if (vp.backVisibility > 0.5) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-78, -88);
    ctx.lineTo(-98, -124);
    ctx.lineTo(-56, -112);
    ctx.lineTo(-46, -154);
    ctx.lineTo(-10, -126);
    ctx.lineTo(15, -165);
    ctx.lineTo(35, -124);
    ctx.lineTo(76, -146);
    ctx.lineTo(66, -108);
    ctx.lineTo(98, -114);
    ctx.lineTo(78, -78);
    ctx.closePath();

    const cg = ctx.createLinearGradient(-80, -160, 80, -80);
    cg.addColorStop(0, pal.hairD);
    cg.addColorStop(0.45, pal.hair);
    cg.addColorStop(0.85, pal.hairM);
    cg.addColorStop(1, pal.hairD);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = pal.hairL;
    ctx.lineWidth = 1.85 * lwScale;
    ctx.stroke();

    // Inner spike crease shading
    ctx.strokeStyle = pal.hairD;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.45;
    for (const [sx, sy, ex, ey] of [[-42, -142, -26, -106], [13, -152, 8, -108], [68, -138, 44, -102]]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  },
  drawSideStrands(ctx, char, pal, swL, swR, lwScale = 1) {
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: -1,
      sw: swL,
      isLitSide: false,
      outerPts: [
        [-86, -16], [-86, 14], [-82 + swL * 0.1, 42], [-68 + swL * 0.15, 60],
        [-72, 34], [-74, 12], [-74, -14]
      ],
      wispPts: [[-76, -10], [-74, 14], [-60, 38], [-68, 18], [-70, -8]]
    });
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: 1,
      sw: swR,
      isLitSide: true,
      outerPts: [
        [86, -16], [86, 14], [82 + swR * 0.1, 42], [68 + swR * 0.15, 60],
        [72, 34], [74, 12], [74, -14]
      ],
      wispPts: [[76, -10], [74, 14], [60, 38], [68, 18], [70, -8]]
    });
  }
};
