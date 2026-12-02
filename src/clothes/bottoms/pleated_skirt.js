import { clamp, dAng, lerp, stk } from '../../core/math.js';

export default {
  id: 'pleated_skirt',
  slot: 'bottom',
  name: 'Váy xếp ly (Pleated Skirt)',
  draw(ctx, char, pal, lwScale, dyn) {
    const B = char.bones;
    const H = char.getEffectiveBody().H;
    const { torsoL, torsoR, sampleSide } = char.contour;
    const vp = char.viewProj;
    const isSide = vp.profileBlend > 0.55;
    const sw = dyn?.sway || 0;

    const wL = sampleSide(torsoL, 0.59), wR = sampleSide(torsoR, 0.59);
    const beltL = sampleSide(torsoL, 0.65), beltR = sampleSide(torsoR, 0.65);
    const hL = sampleSide(torsoL, 0.86), hR = sampleSide(torsoR, 0.86);
    const pRot = B.pelvis.wrot;
    const thL = B['thigh.L'], thR = B['thigh.R'];
    const abdL = thL ? Math.max(0, dAng(0, (thL.wrot - pRot) * 57.2958)) * 0.58 : 0;
    const abdR = thR ? Math.max(0, -dAng(0, (thR.wrot - pRot) * 57.2958)) * 0.58 : 0;
    const dr = (1.12 - vp.sinP * 0.08) * H;
    const baseFl = lerp(0.24, 0.26, vp.absSin) * H * char.getEffectiveBody().hip;
    const bL = [hL[0] - baseFl - abdL + sw * 1.1, wL[1] + dr - abdL * 0.20];
    const bR = [hR[0] + baseFl + abdR + sw * 1.1, wR[1] + dr - abdR * 0.20];

    const op = char.skirtOp;
    const n = isSide ? 5 : 8;
    const hemPts = [];
    for (let i = 0; i <= n * 2; i++) {
      const t = i / (n * 2);
      const hx = lerp(bL[0], bR[0], t);
      const baseHy = lerp(bL[1], bR[1], t) + Math.sin(t * Math.PI) * 5.0;
      const wave = i % 2 === 1 ? -2.8 : 2.0;
      hemPts.push([hx, baseHy + wave]);
    }

    // 1. Inner under-hem shadow crescent (3D hollow skirt depth behind front pleats)
    ctx.save();
    ctx.globalAlpha *= op * 0.78;
    ctx.beginPath();
    ctx.moveTo(bL[0] + 6, bL[1] - 4);
    ctx.quadraticCurveTo((bL[0] + bR[0]) * 0.5, (bL[1] + bR[1]) * 0.5 + 11, bR[0] - 6, bR[1] - 4);
    ctx.quadraticCurveTo((bL[0] + bR[0]) * 0.5, (bL[1] + bR[1]) * 0.5 - 12, bL[0] + 6, bL[1] - 4);
    ctx.closePath();
    ctx.fillStyle = '#0c0812';
    ctx.fill();
    ctx.restore();

    // 2. Skirt body & alternating deep/lit accordion pleats
    ctx.save();
    ctx.globalAlpha *= op;
    ctx.beginPath();
    ctx.moveTo(wL[0], wL[1]);
    ctx.quadraticCurveTo(hL[0] - 4, hL[1], bL[0], bL[1]);
    for (const hp2 of hemPts) ctx.lineTo(hp2[0], hp2[1]);
    ctx.quadraticCurveTo(hR[0] + 4, hR[1], wR[0], wR[1]);
    ctx.closePath();
    const skG = ctx.createLinearGradient(bL[0], wL[1], bR[0], bR[1]);
    skG.addColorStop(0, pal.skD);
    skG.addColorStop(0.5, pal.sk);
    skG.addColorStop(0.85, pal.sckH || pal.sk);
    skG.addColorStop(1, pal.skD);
    ctx.fillStyle = skG;
    ctx.fill();
    ctx.clip();

    // Alternating deep shadow pleat wedges & lit ridge highlights
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const tMid = (i + 0.48) / n;
      const t1 = (i + 0.96) / n;

      // Deep inner fold shadow
      ctx.beginPath();
      ctx.moveTo(lerp(beltL[0], beltR[0], t0), lerp(beltL[1], beltR[1], t0) - 2);
      ctx.lineTo(lerp(beltL[0], beltR[0], tMid), lerp(beltL[1], beltR[1], tMid) - 2);
      ctx.lineTo(lerp(bL[0], bR[0], tMid), lerp(bL[1], bR[1], tMid) + 9);
      ctx.lineTo(lerp(bL[0], bR[0], t0), lerp(bL[1], bR[1], t0) + 9);
      ctx.closePath();
      ctx.fillStyle = pal.skD;
      ctx.globalAlpha = op * (i < n / 2 ? 0.72 : 0.44);
      ctx.fill();

      // Lit outer pleat highlight edge
      ctx.globalAlpha = op * 0.24;
      stk(
        ctx,
        [[lerp(beltL[0], beltR[0], tMid), lerp(beltL[1], beltR[1], tMid)], [lerp(bL[0], bR[0], tMid), lerp(bL[1], bR[1], tMid) + 4]],
        'rgba(255,250,248,0.65)',
        1.8,
        1,
        's'
      );

      // Crisp knife-edge pleat crease line
      ctx.globalAlpha = op * 0.85;
      stk(
        ctx,
        [[lerp(beltL[0], beltR[0], t1), lerp(beltL[1], beltR[1], t1)], [lerp(bL[0], bR[0], t1), lerp(bL[1], bR[1], t1) + 4]],
        pal.hairL,
        0.95 * lwScale,
        1,
        's'
      );
    }

    // Fitted waist belt with crisp top/bottom seams & subtle sheen
    ctx.globalAlpha = op;
    ctx.beginPath();
    ctx.moveTo(wL[0] - 2, wL[1]);
    ctx.quadraticCurveTo((wL[0] + wR[0]) * 0.5, wL[1] + 3.5, wR[0] + 2, wR[1]);
    ctx.lineTo(beltR[0] + 2, beltR[1]);
    ctx.quadraticCurveTo((beltL[0] + beltR[0]) * 0.5, beltL[1] + 4, beltL[0] - 2, beltL[1]);
    ctx.closePath();
    ctx.fillStyle = pal.skD;
    ctx.fill();
    stk(ctx, [wL, [(wL[0] + wR[0]) * 0.5, wL[1] + 3.5], wR], 'rgba(255,255,255,0.16)', 1.2, 1, 's');
    stk(ctx, [beltL, [(beltL[0] + beltR[0]) * 0.5, beltL[1] + 4], beltR], pal.hairL, 1.1 * lwScale, 0.9, 's');
    ctx.restore();

    const eO = clamp(op + 0.12, 0, 1);
    stk(ctx, [wL, [hL[0] - 4, hL[1]], bL], pal.hairL, 1.3 * lwScale, eO, 'b');
    stk(ctx, [wR, [hR[0] + 4, hR[1]], bR], pal.hairLSoft, 1.1 * lwScale, eO, 'b');
    stk(ctx, hemPts, pal.hairL, 1.15 * lwScale, eO, 's');
  }
};
