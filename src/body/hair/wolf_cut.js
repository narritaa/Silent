import { renderBackHairChain, drawLayeredSideStrand } from './helpers.js';

export default {
  id: 'wolf_cut',
  name: 'Wolf Cut (Layer cá tính)',
  drawBackWorld(ctx, char, pal, rc, lwScale, isFrontLayer) {
    const vp = char.viewProj;
    const isBack = vp.backVisibility > 0.5;
    if ((isBack && !isFrontLayer) || (!isBack && isFrontLayer)) return;
    renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx: 3, numLocks: 6, dropLen: 15, flareScale: 0.30, widthScale: 1.08 });
  },
  drawSideStrands(ctx, char, pal, swL, swR, lwScale = 1) {
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: -1,
      sw: swL,
      isLitSide: false,
      innerPts: [
        [-88, -12], [-92, 36], [-86 + swL * 0.18, 88], [-64 + swL * 0.30, 150],
        [-74 + swL * 0.18, 102], [-76, 46], [-74, -8]
      ],
      outerPts: [
        [-97, -14], [-99, 34], [-92 + swL * 0.2, 84], [-72 + swL * 0.35, 138],
        [-82 + swL * 0.22, 96], [-82, 44], [-78, -10]
      ],
      wispPts: [[-80, -8], [-76, 26], [-54, 72], [-66, 38], [-72, -4]]
    });
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: 1,
      sw: swR,
      isLitSide: true,
      innerPts: [
        [88, -12], [92, 36], [86 + swR * 0.18, 88], [64 + swR * 0.30, 150],
        [74 + swR * 0.18, 102], [76, 46], [74, -8]
      ],
      outerPts: [
        [97, -14], [99, 34], [92 + swR * 0.2, 84], [72 + swR * 0.35, 138],
        [82 + swR * 0.22, 96], [82, 44], [78, -10]
      ],
      wispPts: [[80, -8], [76, 26], [54, 72], [66, 38], [72, -4]]
    });
  }
};
