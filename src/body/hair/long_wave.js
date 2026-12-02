import { renderBackHairChain, drawLayeredSideStrand } from './helpers.js';

export default {
  id: 'long_wave',
  name: 'Long Wave (Xõa dài)',
  drawBackWorld(ctx, char, pal, rc, lwScale, isFrontLayer) {
    const vp = char.viewProj;
    const isBack = vp.backVisibility > 0.5;
    if ((isBack && !isFrontLayer) || (!isBack && isFrontLayer)) return;
    renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx: 5, numLocks: 6, dropLen: 13, flareScale: 0.34 });
  },
  drawSideStrands(ctx, char, pal, swL, swR, lwScale = 1) {
    const vp = char.viewProj;
    if (vp.absCos > 0.25) {
      // Long flowing front-shoulder waves with inner shadow depth
      drawLayeredSideStrand(ctx, pal, lwScale, {
        side: -1,
        sw: swL,
        isLitSide: false,
        innerPts: [
          [-92, -16], [-96, 48], [-92 + swL * 0.25, 118], [-82 + swL * 0.72, 244],
          [-78 + swL * 0.55, 192], [-78 + swL * 0.25, 122], [-78, -12]
        ],
        outerPts: [
          [-100, -18], [-107, 46], [-103 + swL * 0.55, 182], [-75 + swL * 0.88, 268],
          [-86 + swL * 0.65, 232], [-86 + swL * 0.20, 126], [-85, -14]
        ]
      });
      drawLayeredSideStrand(ctx, pal, lwScale, {
        side: 1,
        sw: swR,
        isLitSide: true,
        innerPts: [
          [90, -12], [94, 42], [90 + swR * 0.25, 108], [76 + swR * 0.68, 210],
          [74 + swR * 0.45, 165], [76 + swR * 0.20, 106], [78, -10]
        ],
        outerPts: [
          [98, -12], [105, 42], [99 + swR * 0.52, 162], [69 + swR * 0.84, 232],
          [81 + swR * 0.62, 200], [82 + swR * 0.18, 112], [85, -10]
        ]
      });
    }

    // Cheek-framing locks + delicate wisps
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: -1,
      sw: swL,
      isLitSide: false,
      outerPts: [
        [-94, -8], [-96, 36], [-86 + swL * 0.22, 78], [-64 + swL * 0.35, 118],
        [-74 + swL * 0.18, 80], [-80, 40], [-78, -6]
      ],
      wispPts: [[-80, -4], [-76, 34], [-56, 76], [-70, 42], [-73, -2]]
    });
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: 1,
      sw: swR,
      isLitSide: true,
      outerPts: [
        [92, -6], [94, 34], [85 + swR * 0.22, 74], [65 + swR * 0.35, 112],
        [75 + swR * 0.18, 76], [80, 38], [78, -6]
      ],
      wispPts: [[79, -4], [75, 32], [57, 72], [69, 40], [72, -2]]
    });
  }
};
