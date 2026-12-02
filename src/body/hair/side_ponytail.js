import { lerp, sCR, smP, stk, tap } from '../../core/math.js';
import { renderBackHairChain, drawLayeredSideStrand } from './helpers.js';

export default {
  id: 'side_ponytail',
  name: 'Side Ponytail (Đuôi ngựa)',
  drawBackWorld(ctx, char, pal, rc, lwScale, isFrontLayer) {
    const B = char.bones;
    const H = char.getEffectiveBody().H;
    const vp = char.viewProj;
    const isBack = vp.backVisibility > 0.5;

    const p0 = B.ponytail0, p1 = B.ponytail1, p2 = B.ponytail2;
    if (p0 && p1 && p2) {
      const ponyInFront = isBack || (vp.sinY <= 0.12 && vp.frontVisibility > 0.4);
      const showInPass = ponyInFront ? isFrontLayer : !isFrontLayer;
      if (showInPass) {
        const pts = [[p0.wx, p0.wy], [p1.wx, p1.wy], [p2.wx, p2.wy], [p2.ex, p2.ey]];
        const sp = sCR(pts, 0, 12, 0.45);
        const L = [], R = [];
        for (let i = 0; i < sp.length; i++) {
          const t = i / (sp.length - 1);
          const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)];
          const dx = b[0] - a[0], dy = b[1] - a[1], ln = Math.hypot(dx, dy) || 1;
          const nx = -dy / ln, ny = dx / ln;
          const w = (0.036 + Math.sin(t * Math.PI) * 0.078) * (1 - t * 0.62) * H;
          L.push([sp[i][0] + nx * w, sp[i][1] + ny * w]);
          R.push([sp[i][0] - nx * w, sp[i][1] - ny * w]);
        }
        const poly = [...L, ...R.slice().reverse()];
        ctx.save();
        smP(ctx, poly, 1);
        const pg = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[3][0], pts[3][1]);
        pg.addColorStop(0, pal.hairD);
        pg.addColorStop(0.32, pal.hair);
        pg.addColorStop(0.72, pal.hairM);
        pg.addColorStop(1, pal.hairD);
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.clip();

        // Multi-lock strands + crisp sheen highlight along ponytail curve
        for (const [f, isLit] of [[-0.45, false], [0.05, true], [0.42, false]]) {
          const midS = sp.map((pt, idx) => [lerp(L[idx][0], R[idx][0], 0.5 + f * 0.5), pt[1]]);
          stk(ctx, midS, isLit ? 'rgba(255,248,236,0.28)' : pal.hairD, isLit ? 2.0 : 1.9, isLit ? 0.8 : 0.48, 's');
        }
        tap(ctx, R, 3.2, `rgba(${rc.col},${0.72 * rc.alpha})`, 's');
        ctx.restore();
        stk(ctx, L, pal.hairL, 1.5 * lwScale, 1, 'b');
        stk(ctx, R, pal.hairLSoft, 1.2 * lwScale, 1, 'b');

        // Sculpted ribbon bow tie
        ctx.save();
        ctx.translate(p0.wx, p0.wy);
        ctx.rotate(p0.wrot);
        ctx.fillStyle = pal.topL;
        ctx.strokeStyle = pal.hairL;
        ctx.lineWidth = 0.9 * lwScale;
        ctx.beginPath();
        ctx.ellipse(-6.5, -2, 6.8, 3.9, -0.32, 0, Math.PI * 2);
        ctx.ellipse(6.5, -2, 6.8, 3.9, 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.gold;
        ctx.beginPath();
        ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    if (isBack && isFrontLayer) {
      renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx: 1, numLocks: 4, dropLen: 6, flareScale: 0.1 });
    }
  },
  drawSideStrands(ctx, char, pal, swL, swR, lwScale = 1) {
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: -1,
      sw: swL,
      isLitSide: false,
      outerPts: [
        [-94, -8], [-95, 36], [-86 + swL * 0.22, 78], [-64 + swL * 0.35, 118],
        [-74 + swL * 0.18, 80], [-80, 40], [-78, -6]
      ],
      wispPts: [[-80, -4], [-75, 32], [-56, 74], [-68, 42], [-72, -2]]
    });
    drawLayeredSideStrand(ctx, pal, lwScale, {
      side: 1,
      sw: swR,
      isLitSide: true,
      outerPts: [
        [92, -6], [93, 34], [85 + swR * 0.22, 74], [65 + swR * 0.35, 112],
        [75 + swR * 0.18, 76], [80, 38], [78, -6]
      ],
      wispPts: [[79, -4], [74, 30], [57, 70], [67, 40], [71, -2]]
    });
  }
};
