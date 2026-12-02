import { renderBackHairChain, drawLayeredSideStrand } from './helpers.js';

export default {
  id: 'sleek_bob',
  name: 'Sleek Bob (Ngắn)',
  drawBackWorld(ctx, char, pal, rc, lwScale, isFrontLayer) {
    const vp = char.viewProj;
    const isBack = vp.backVisibility > 0.5;
    if ((isBack && !isFrontLayer) || (!isBack && isFrontLayer)) return;
    renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx: 2, numLocks: 4, dropLen: 5, flareScale: 0.16 });
  },
  drawSideStrands(ctx, char, pal, swL, swR, lwScale = 1) {
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: -1,
      sw: swL,
      isLitSide: false,
      innerPts: [
        [-84, -8], [-86, 34], [-78 + swL * 0.18, 72], [-58 + swL * 0.30, 102],
        [-68 + swL * 0.15, 72], [-73, 36], [-74, -6]
      ],
      outerPts: [
        [-95, -8], [-97, 36], [-86 + swL * 0.22, 78], [-62 + swL * 0.35, 114],
        [-74 + swL * 0.18, 80], [-80, 40], [-78, -6]
      ],
      wispPts: [[-82, -6], [-77, 28], [-54, 68], [-68, 36], [-73, -4]]
    });
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: 1,
      sw: swR,
      isLitSide: true,
      innerPts: [
        [83, -6], [85, 32], [77 + swR * 0.18, 68], [59 + swR * 0.30, 98],
        [68 + swR * 0.15, 68], [72, 34], [73, -6]
      ],
      outerPts: [
        [93, -6], [95, 34], [85 + swR * 0.22, 74], [63 + swR * 0.35, 108],
        [75 + swR * 0.18, 76], [80, 38], [78, -6]
      ],
      wispPts: [[80, -4], [76, 28], [55, 66], [68, 36], [72, -2]]
    });
  }
};
