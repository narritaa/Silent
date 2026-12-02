import { clamp, lerp, smP, stk, wBn } from '../core/math.js';

export default {
  id: 'skeletal',
  name: 'Khung xương (Skeleton)',
  layer: 'skeleton',
  order: 10,

  buildLandmarks({ add, chest, pelvis, H, vp }) {
    if (chest) {
      add('internal.spine.thoracic', chest, 0, chest.len * 0.55);
      add('internal.sternumBone', chest, vp.sinY * 0.14 * H, chest.len * 0.55);
      add('internal.ribs.L', chest, -0.18 * H * Math.max(0.3, vp.absCos), chest.len * 0.48);
      add('internal.ribs.R', chest, 0.18 * H * Math.max(0.3, vp.absCos), chest.len * 0.48);
    }
    if (pelvis) {
      add('internal.pelvisBone', pelvis, 0, pelvis.len * 0.45);
    }
  },

  draw(ctx, char, lm, vp) {
    const B = char.bones;
    const H = char.getEffectiveBody().H;
    const sx = Math.max(0.36, vp.absCos);
    const skull = B.head;

    ctx.save();
    // Skull cranium & jaw
    if (skull) {
      wBn(ctx, skull, () => {
        const s = H / 255;
        ctx.save();
        ctx.translate(0, -72 * s);
        ctx.scale(s * (0.72 + 0.28 * sx), s);
        ctx.fillStyle = 'rgba(232,240,252,0.22)';
        ctx.strokeStyle = 'rgba(205,228,255,0.68)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, -18, 56, 62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Eye sockets
        const eyeOff = 24 * vp.cosY;
        const shiftX = vp.sinY * 22;
        ctx.fillStyle = 'rgba(12,18,38,0.68)';
        for (const sf of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(shiftX + sf * eyeOff, 10, 12 * Math.max(0.4, vp.absCos), 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Jawline
        ctx.beginPath();
        ctx.moveTo(shiftX - 30 * sx, 38);
        ctx.quadraticCurveTo(shiftX, 78, shiftX + 30 * sx, 38);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Spine vertebrae
    const spineIds = ['neckUpper', 'neckMid', 'neckBase', 'chest', 'thorax', 'abdomen', 'lumbar', 'pelvis'];
    const spinePts = spineIds.map(id => B[id]).filter(Boolean).map(b => [b.wx, b.wy]);
    if (spinePts.length >= 2) {
      stk(ctx, spinePts, 'rgba(180,222,255,0.52)', 2.8, 1, 's');
      for (const bId of spineIds) {
        const bn = B[bId];
        if (!bn) continue;
        ctx.fillStyle = 'rgba(220,238,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(bn.wx, bn.wy, 4.2 * sx + 1.5, 2.4, bn.wrot, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Clavicles
    const sn = lm['neck.sternalNotch'];
    const cL = lm['clavicle.L'];
    const cR = lm['clavicle.R'];
    if (sn && cL && cR) {
      stk(ctx, [[cL.x, cL.y], [sn.x, sn.y], [cR.x, cR.y]], 'rgba(220,240,255,0.68)', 2.4, 1, 's');
    }

    // Sternum + 10 Rib Pairs
    const stn = lm.sternum;
    if (sn && stn && B.chest) {
      stk(ctx, [[sn.x, sn.y], [stn.x, stn.y + 8]], 'rgba(225,242,255,0.62)', 3.0, 1, 's');
      const ribBaseW = char.anat.ribW;
      for (let ri = 0; ri < 7; ri++) {
        const t = ri / 6;
        const ry = lerp(sn.y + 8, stn.y + 0.16 * H, t);
        const rxShift = vp.sinY * 0.04 * H;
        const rw = ribBaseW * (0.66 + Math.sin(t * Math.PI * 0.85) * 0.34);
        ctx.beginPath();
        ctx.ellipse(stn.x + rxShift, ry, rw, 4.8 + t * 1.4, B.chest.wrot, 0, Math.PI);
        ctx.strokeStyle = 'rgba(195,230,255,0.46)';
        ctx.lineWidth = 1.45;
        ctx.stroke();
      }
    }

    // Iliac pelvis crest
    const pB = B.pelvis;
    if (pB && lm['hip.L'] && lm['hip.R']) {
      const hL = lm['hip.L'];
      const hR = lm['hip.R'];
      ctx.beginPath();
      ctx.ellipse((hL.x + hR.x) * 0.5, (hL.y + hR.y) * 0.5, Math.max(8, Math.abs(hR.x - hL.x) * 0.44), 0.16 * H, pB.wrot, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(205,232,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(205,232,255,0.52)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Limb long bones
    for (const s of ['L', 'R']) {
      for (const bid of [`upperArm.${s}`, `elbow.${s}`, `thigh.${s}`, `knee.${s}`]) {
        const bn = B[bid];
        if (!bn) continue;
        stk(ctx, [[bn.wx, bn.wy], [bn.ex, bn.ey]], 'rgba(210,235,255,0.42)', 2.4, 1, 's');
        ctx.fillStyle = 'rgba(232,245,255,0.52)';
        ctx.beginPath();
        ctx.arc(bn.wx, bn.wy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
};
