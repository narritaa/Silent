import { renderBackHairChain, drawLayeredSideStrand } from './helpers.js';

function drawBunSphere(ctx, bx, by, r, pal, lwScale) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  const bg = ctx.createRadialGradient(bx + r * 0.28, by - r * 0.32, r * 0.1, bx, by, r * 1.05);
  bg.addColorStop(0, pal.hairM);
  bg.addColorStop(0.58, pal.hair);
  bg.addColorStop(1, pal.hairD);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Layered spiral hair wrap strokes + glossy highlight arc
  ctx.strokeStyle = pal.hairD;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(bx - r * 0.12, by - r * 0.12, r * 0.66, 0.35, 4.15);
  ctx.stroke();

  ctx.strokeStyle = pal.hairM;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(bx + r * 0.16, by + r * 0.10, r * 0.54, 3.3, 6.05);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,250,242,0.44)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(bx + r * 0.12, by - r * 0.12, r * 0.72, 3.85, 5.45);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.strokeStyle = pal.hairL;
  ctx.lineWidth = 2.1 * lwScale;
  ctx.stroke();
}

export default {
  id: 'bun',
  name: 'Hair Bun (Búi xoắn)',
  drawBackWorld(ctx, char, pal, rc, lwScale, isFrontLayer) {
    const vp = char.viewProj;
    if (vp.backVisibility <= 0.5 || !isFrontLayer) return;
    renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx: 1, numLocks: 3, dropLen: 4, flareScale: 0.08 });
  },
  drawHeadCrown(ctx, char, pal, lwScale) {
    const vp = char.viewProj;
    if (vp.backVisibility > 0.5) {
      drawBunSphere(ctx, 0, -138, 48, pal, lwScale);
      ctx.fillStyle = pal.gold;
      ctx.beginPath();
      ctx.moveTo(-24, -97);
      ctx.lineTo(24, -97);
      ctx.quadraticCurveTo(27, -97, 27, -93.25);
      ctx.quadraticCurveTo(27, -89.5, 24, -89.5);
      ctx.lineTo(-24, -89.5);
      ctx.quadraticCurveTo(-27, -89.5, -27, -93.25);
      ctx.quadraticCurveTo(-27, -97, -24, -97);
      ctx.closePath();
      ctx.fill();
    } else if (vp.profileBlend > 0.4) {
      const bx = -86 * vp.sideSign;
      drawBunSphere(ctx, bx, -74, 42, pal, lwScale);
    } else {
      drawBunSphere(ctx, 0, -146, 44, pal, lwScale);
    }
  },
  drawSideStrands(ctx, char, pal, swL, swR, lwScale = 1) {
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: -1,
      sw: swL,
      isLitSide: false,
      outerPts: [
        [-92, -4], [-94, 26], [-88 + swL * 0.2, 54], [-76 + swL * 0.3, 80],
        [-82, 54], [-84, 26], [-82, -4]
      ],
      wispPts: [[-80, -2], [-77, 22], [-66, 54], [-74, 30], [-74, 0]]
    });
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: 1,
      sw: swR,
      isLitSide: true,
      outerPts: [
        [90, -4], [92, 26], [86 + swR * 0.2, 54], [74 + swR * 0.3, 80],
        [80, 54], [82, 26], [80, -4]
      ],
      wispPts: [[79, -2], [76, 22], [65, 52], [73, 28], [73, 0]]
    });
  }
};
