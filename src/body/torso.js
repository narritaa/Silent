import { clamp, lerp, smP, stk, toW } from '../core/math.js';
import { renderMarksForBone } from '../marks/index.js';

/**
 * Shared horizontal skin gradient across torso, hip sockets, and thighs
 * so pelvis-to-thigh transitions never show a color seam.
 */
export function createBodySkinGradient(ctx, char, pal) {
  const cx = char.bones.pelvis?.wx ?? char.x;
  const span = 0.56 * (char.anat?.H || 64);
  const g = ctx.createLinearGradient(cx - span, 0, cx + span, 0);
  g.addColorStop(0, pal.sh);
  g.addColorStop(0.38, pal.skin);
  g.addColorStop(0.86, pal.skinL);
  g.addColorStop(1, pal.skinL);
  return g;
}

/**
 * Render seamless 2.5D neck and torso with 2-tone anime cel-shading,
 * sternocleidomastoid & collarbone shading, warm SSS edge, and rim light.
 */
export function renderTorsoAndNeck(ctx, char, pal, rc, lwScale) {
  const B = char.bones;
  const { lm, H } = char.anat;
  const { torsoL, torsoR } = char.contour;
  const vp = char.viewProj;
  const body = char.getEffectiveBody();
  const morph = char.getGenderMorph();
  const fem = morph.femininity;

  // 1. Torso Silhouette FIRST with smooth yaw-responsive directional cel-shading & rim light
  const isSide = vp.profileBlend > 0.55;
  const tPoly = isSide
    ? [...torsoL, [lm.crotch.x, lm.crotch.y], ...torsoR.slice().reverse()]
    : [...torsoL, [lm['groin.L'].x, lm['groin.L'].y], [lm.crotch.x, lm.crotch.y], [lm['groin.R'].x, lm['groin.R'].y], ...torsoR.slice().reverse()];

  ctx.save();
  smP(ctx, tPoly, 1);
  ctx.fillStyle = createBodySkinGradient(ctx, char, pal);
  ctx.fill();
  ctx.clip();

  // Yaw-responsive soft directional anime shadow plane + warm SSS contour + subtle rib/waist shading
  const shShift = clamp(0.24 - vp.sinY * 0.08, 0.14, 0.36);
  const ssInner = torsoL.map((p, i) => [lerp(p[0], torsoR[i][0], shShift), lerp(p[1], torsoR[i][1], shShift)]);
  smP(ctx, [...torsoL.map(p => [p[0] - 8, p[1]]), ...ssInner.reverse()], 1);
  const shGrad = ctx.createLinearGradient(torsoL[2][0], 0, ssInner[3][0], 0);
  shGrad.addColorStop(0, 'rgba(196,106,104,0.22)');
  shGrad.addColorStop(0.68, 'rgba(222,134,122,0.12)');
  shGrad.addColorStop(1, 'rgba(255,215,198,0)');
  ctx.fillStyle = shGrad;
  ctx.fill();

  // Soft waist/rib hollow shading for natural torso dimensionality
  if (lm.navel && lm.sternum) {
    const wg = ctx.createRadialGradient(lm.navel.x - 4, lm.navel.y - 10, 4, lm.navel.x, lm.navel.y - 6, 0.28 * H);
    wg.addColorStop(0, 'rgba(206,118,112,0.10)');
    wg.addColorStop(1, 'rgba(206,118,112,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(torsoL[3][0] - 20, torsoL[3][1] - 10, Math.abs(torsoR[3][0] - torsoL[3][0]) + 40, Math.abs(lm.crotch.y - torsoL[3][1]) + 20);
  }

  // Lit rim highlight along right contour (ending smoothly at thighOutRoot)
  stk(ctx, torsoR, `rgba(${rc.col},${0.76 * rc.alpha})`, 2.4, 1, 's');
  ctx.restore();

  // Stroke continuous shoulder->waist->hip->thighOutRoot contours (zero stroke across groin/thigh bottom!)
  stk(ctx, torsoL, pal.line, 1.3 * lwScale, 1, 'b');
  stk(ctx, torsoR, pal.lineSoft, 1.05 * lwScale, 1, 'b');

  // 2. Seamless Neck ON TOP tapering into upper chest with transparent bottom blend (no neck-base cut seam!)
  const nB = B.neckBase;
  const nU = B.neckUpper;
  const nw = 0.095 * H * (body.neckWidth || 1);
  const nPoly = [
    toW(nB, -nw * 1.45, 14),
    toW(nB, -nw * 0.92, nB.len * 0.68),
    toW(nU, -nw * 0.86, nU.len * 1.35),
    toW(nU, nw * 0.86, nU.len * 1.35),
    toW(nB, nw * 0.92, nB.len * 0.68),
    toW(nB, nw * 1.45, 14)
  ];
  ctx.save();
  smP(ctx, nPoly, 1);
  ctx.fillStyle = createBodySkinGradient(ctx, char, pal);
  ctx.fill();
  ctx.clip();

  // Soft shadow plane along left neck (no opaque square neck fade box!)
  const nShPoly = [
    nPoly[0],
    nPoly[1],
    nPoly[2],
    [lerp(nPoly[2][0], nPoly[3][0], 0.34), nPoly[2][1]],
    [lerp(nPoly[1][0], nPoly[4][0], 0.28), nPoly[1][1]],
    [lerp(nPoly[0][0], nPoly[5][0], 0.26), nPoly[0][1]]
  ];
  smP(ctx, nShPoly, 1);
  const nShFade = ctx.createLinearGradient(0, nPoly[2][1], 0, nPoly[0][1]);
  nShFade.addColorStop(0, 'rgba(204,114,108,0.20)');
  nShFade.addColorStop(0.72, 'rgba(204,114,108,0.12)');
  nShFade.addColorStop(1, 'rgba(204,114,108,0)');
  ctx.fillStyle = nShFade;
  ctx.fill();

  // Crisp cel-shaded chin cast-shadow onto upper neck
  const chP = lm['head.chin'];
  if (chP) {
    ctx.beginPath();
    ctx.ellipse(chP.x + vp.sinY * nw * 0.25, chP.y + 2.5, nw * 1.32, 0.092 * H, B.head.wrot, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(186,96,98,0.32)';
    ctx.fill();
  }

  // Subtle Adam's apple shading for masculine morphs in front/3-4 views
  if (morph.face.adamApple > 0.25 && vp.frontVisibility > 0.3 && B.neckMid) {
    const [ax, ay] = toW(B.neckMid, vp.sinY * nw * 0.6, 0);
    ctx.beginPath();
    ctx.ellipse(ax, ay, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(176,96,92,${0.26 * morph.face.adamApple})`;
    ctx.fill();
  }
  ctx.restore();
  stk(ctx, [nPoly[2], nPoly[1], [lerp(nPoly[1][0], nPoly[0][0], 0.68), lerp(nPoly[1][1], nPoly[0][1], 0.68)]], pal.line, 1.15 * lwScale, 1, 'b');
  stk(ctx, [nPoly[3], nPoly[4], [lerp(nPoly[4][0], nPoly[5][0], 0.68), lerp(nPoly[4][1], nPoly[5][1], 0.68)]], pal.lineSoft, 0.9 * lwScale, 1, 'b');

  // 3. View-specific anatomical details (Front / 3-4 / Side / Back)
  const frontAlpha = vp.frontVisibility;
  const backAlpha = vp.backVisibility;

  if (frontAlpha > 0.08) {
    ctx.save();
    ctx.globalAlpha *= frontAlpha;
    const sn = lm['neck.sternalNotch'];

    // Sternocleidomastoid (SCM) muscle V-shading & delicate sternal notch accent
    if (nU && sn) {
      const [scmL0, scmR0] = [toW(nU, -nw * 0.72, nU.len * 0.8), toW(nU, nw * 0.72, nU.len * 0.8)];
      stk(ctx, [scmL0, [lerp(scmL0[0], sn.x, 0.55), lerp(scmL0[1], sn.y, 0.55)], [sn.x - 2, sn.y]], pal.lineSoft, 0.85 * lwScale, 0.24, 's');
      stk(ctx, [scmR0, [lerp(scmR0[0], sn.x, 0.55), lerp(scmR0[1], sn.y, 0.55)], [sn.x + 2, sn.y]], pal.lineSoft, 0.75 * lwScale, 0.18, 's');
    }

    // Subtle collarbone hollow arc (no opaque pink oval!)
    stk(ctx, [[sn.x - 3.6, sn.y + 1.4], [sn.x, sn.y + 2.8], [sn.x + 3.6, sn.y + 1.4]], pal.lineSoft, 0.85 * lwScale, 0.34, 's');

    for (const s of ['L', 'R']) {
      const d = s === 'L' ? -1 : 1;
      const cl = lm[`clavicle.${s}`];
      const midX = (sn.x + cl.x) * 0.5;
      // Soft supraclavicular shadow
      ctx.fillStyle = 'rgba(206,116,110,0.16)';
      ctx.beginPath();
      ctx.ellipse(midX, cl.y - 1.5, Math.abs(cl.x - sn.x) * 0.42, 3.2, d * -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Crisp collarbone ink & subtle top highlight ridge
      stk(ctx, [[sn.x + d * 4, sn.y + 2.5], [midX, cl.y + 3], [cl.x + d * 5, cl.y + 1]], pal.lineSoft, 1.1 * lwScale, 0.78, 's');
      stk(ctx, [[sn.x + d * 6, sn.y + 1.0], [midX, cl.y + 1.4], [cl.x + d * 2, cl.y - 0.5]], 'rgba(255,250,246,0.55)', 1.1, 1, 's');
    }

    const nv = lm.navel;
    const stn = lm.sternum;
    stk(ctx, [[stn.x, stn.y + 18], [nv.x - 0.3, nv.y - 6]], 'rgba(214,124,118,0.24)', 1.05 * lwScale, 1, 's');
    ctx.beginPath();
    ctx.ellipse(nv.x - 1, nv.y, 2, 3.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(218,124,118,0.32)';
    ctx.fill();
    stk(ctx, [[nv.x + 0.3, nv.y - 2.4], [nv.x - 0.7, nv.y], [nv.x + 0.2, nv.y + 2.5]], pal.lineSoft, 1.05 * lwScale, 0.80, 's');

    // Masculine Pectorals & Ab definition when pecDef > 0.22
    if (body.pecDef > 0.22 && vp.absSin < 0.75) {
      const pecA = body.pecDef * (1 - vp.absSin * 0.8);
      for (const s of ['L', 'R']) {
        const bc = lm[`bust.${s}`];
        const d = s === 'L' ? -1 : 1;
        const w = 0.16 * H * Math.max(0.4, vp.absCos);
        stk(ctx, [
          [stn.x + d * 3, stn.y + 10],
          [bc.x, bc.y + 10],
          [bc.x + d * w * 0.75, bc.y - 4]
        ], pal.lineSoft, 1.15 * lwScale, 0.62 * pecA, 's');
      }
      for (const row of [0.28, 0.56]) {
        const ay = lerp(stn.y + 20, nv.y - 8, row);
        stk(ctx, [[stn.x - 9 * vp.absCos, ay], [stn.x + 9 * vp.absCos, ay]], pal.lineSoft, 0.85 * lwScale, 0.28 * pecA, 's');
      }
    }

    // Female/Morph Teardrop Breasts with blended upper slope & yaw-shifted under-bust accent
    const hideNipples = (char.eq.top && char.topOp >= 0.92) || (char.eq.bra && char.underOp >= 0.92);
    if (body.bust > 0.25 && vp.absSin < 0.82) {
      const rB = (0.102 + body.bust * 0.082) * H;
      const bScaleX = Math.max(0.42, vp.absCos);
      for (const s of ['L', 'R']) {
        const bc = lm[`bust.${s}`];
        const ar = lm[`areola.${s}`];
        const np = lm[`nipple.${s}`];
        const d = s === 'L' ? -1 : 1;
        const bx = bc.x + vp.sinY * rB * 0.22;

        // Soft upper-slope specular + skin blend (never an isolated flat circle)
        const mg = ctx.createRadialGradient(bx + 2, bc.y - rB * 0.26, 1, bx, bc.y + rB * 0.06, rB * 1.24);
        mg.addColorStop(0, pal.skinL);
        mg.addColorStop(0.55, pal.skin);
        mg.addColorStop(1, 'rgba(253,235,225,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(bx, bc.y, rB * 1.02 * bScaleX, rB * 1.08, d * -0.14, 0, Math.PI * 2);
        ctx.fill();

        const femFade = Math.min(1, (body.bust - 0.22) * 2.4) * clamp(1 - vp.absSin * 0.35, 0.25, 1);
        ctx.save();
        ctx.globalAlpha *= femFade;
        ctx.beginPath();
        ctx.moveTo(bx + d * rB * 0.80 * bScaleX, bc.y + rB * 0.14);
        ctx.bezierCurveTo(bx + d * rB * 0.52 * bScaleX, bc.y + rB * 0.92, bx - d * rB * 0.20 * bScaleX, bc.y + rB * 0.90, bx - d * rB * 0.46 * bScaleX, bc.y + rB * 0.32);
        ctx.bezierCurveTo(bx - d * rB * 0.12 * bScaleX, bc.y + rB * 0.58, bx + d * rB * 0.44 * bScaleX, bc.y + rB * 0.58, bx + d * rB * 0.80 * bScaleX, bc.y + rB * 0.14);
        ctx.closePath();
        ctx.fillStyle = 'rgba(196,108,104,0.18)';
        ctx.fill();
        ctx.restore();

        // Delicate feathered under-bust contour arc only
        stk(ctx, [
          [bx + d * rB * 0.68 * bScaleX, bc.y + rB * 0.22],
          [bx + d * rB * 0.32 * bScaleX, bc.y + rB * 0.70],
          [bx - d * rB * 0.20 * bScaleX, bc.y + rB * 0.58]
        ], pal.lineSoft, 0.95 * lwScale, 0.52 * femFade, 's');

        if (!hideNipples) {
          const ag = ctx.createRadialGradient(ar.x, ar.y, 1, ar.x, ar.y, ar.r);
          ag.addColorStop(0, pal.areola);
          ag.addColorStop(0.75, pal.areola);
          ag.addColorStop(1, 'rgba(228,139,148,0)');
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.arc(ar.x, ar.y, ar.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(np.x, np.y, np.r * 0.90, 0, Math.PI * 2);
          ctx.fillStyle = pal.nip;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(np.x + np.r * 0.32, np.y - np.r * 0.3, Math.max(0.75, np.r * 0.38), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,250,248,0.85)';
          ctx.fill();
        }
      }
      if (body.bust > 0.45) {
        stk(ctx, [[lm.cleavage.x - 1.5, lm.cleavage.y - rB * 0.18], [lm.cleavage.x, lm.cleavage.y + rB * 0.14], [lm.cleavage.x, lm.cleavage.y + rB * 0.42]], pal.lineSoft, 0.95 * lwScale, 0.56, 's');
      }
    } else if (body.bust <= 0.25 && vp.absSin < 0.82 && !hideNipples) {
      for (const s of ['L', 'R']) {
        const np = lm[`nipple.${s}`];
        ctx.beginPath();
        ctx.arc(np.x, np.y, 0.016 * H, 0, Math.PI * 2);
        ctx.fillStyle = pal.areola;
        ctx.globalAlpha = 0.55;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Lower Pelvic Anatomy (Gender-morphed cleanly)
    const pb = lm.pubis, vg = lm.vaginalOpening, cl = lm.clitoris, cr = lm.crotch, lL = lm['labia.L'], lR = lm['labia.R'];
    for (const s of ['L', 'R']) {
      const d = s === 'L' ? -1 : 1, gr = lm[`groin.${s}`], hp = lm[`hip.${s}`];
      stk(ctx, [[hp.x - d * 11 * vp.absCos, hp.y - 3], [gr.x, gr.y], [cr.x + d * 5 * vp.absCos, cr.y - 2]], d < 0 ? pal.line : pal.lineSoft, 0.95 * lwScale, 0.38, 's');
    }

    if (fem > 0.45 && vp.absSin < 0.72) {
      ctx.save();
      ctx.globalAlpha *= clamp((fem - 0.45) * 2, 0, 1);
      smP(ctx, [[pb.x, pb.y + 5], [lL.x, lL.y], [vg.x, vg.y + 1.5], [lR.x, lR.y]], 1);
      ctx.fillStyle = pal.intm;
      ctx.globalAlpha *= 0.38;
      ctx.fill();
      ctx.restore();
      stk(ctx, [[cl.x, cl.y], [cl.x, (cl.y + vg.y) * 0.5], [vg.x, vg.y + 1.5]], pal.intLine, 1.0 * lwScale, 0.74 * fem, 's');
    } else if (fem <= 0.45) {
      const mAlpha = clamp((0.55 - fem) * 2, 0, 1);
      const pn = lm.penis, gl = lm.glans, sc = lm.scrotum;
      if (pn && gl && sc) {
        ctx.save();
        ctx.globalAlpha *= mAlpha;

        if (vp.absSin < 0.72) {
          const hL = lm['hip.L'], hR = lm['hip.R'];
          if (hL && hR) {
            stk(ctx, [[hL.x + 0.08 * H, hL.y - 0.05 * H], [pb.x - 0.08 * H, pb.y + 0.02 * H]], pal.lineSoft, 0.9 * lwScale, 0.45, 's');
            stk(ctx, [[hR.x - 0.08 * H, hR.y - 0.05 * H], [pb.x + 0.08 * H, pb.y + 0.02 * H]], pal.lineSoft, 0.9 * lwScale, 0.45, 's');
          }
        }

        const scRx = lerp(0.044 * H, 0.032 * H, vp.absSin);
        const scRy = 0.048 * H;
        ctx.beginPath();
        ctx.ellipse(sc.x - vp.sinY * 0.015 * H, sc.y + 0.01 * H, scRx, scRy, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.sh;
        ctx.fill();
        ctx.strokeStyle = pal.lineSoft;
        ctx.lineWidth = 0.95 * lwScale;
        ctx.stroke();
        if (vp.absSin < 0.6) {
          stk(ctx, [[sc.x, sc.y - 0.02 * H], [sc.x, sc.y + scRy * 0.85]], pal.lineSoft, 0.8 * lwScale, 0.48, 's');
        }

        const shW = lerp(0.032 * H, 0.028 * H, vp.absSin);
        const tipX = gl.x + vp.sinY * 0.035 * H;
        const tipY = gl.y + 0.045 * H;
        const baseX = pn.x;
        const baseY = pn.y - 0.04 * H;
        ctx.beginPath();
        ctx.moveTo(baseX - shW, baseY);
        ctx.quadraticCurveTo(lerp(baseX, tipX, 0.5) - shW * 0.95, lerp(baseY, tipY, 0.5), tipX - shW * 0.86, tipY - 0.025 * H);
        ctx.bezierCurveTo(tipX - shW * 0.95, tipY + 0.03 * H, tipX + shW * 0.95, tipY + 0.03 * H, tipX + shW * 0.86, tipY - 0.025 * H);
        ctx.quadraticCurveTo(lerp(baseX, tipX, 0.5) + shW * 0.95, lerp(baseY, tipY, 0.5), baseX + shW, baseY);
        ctx.closePath();
        const pg = ctx.createLinearGradient(baseX - shW, baseY, baseX + shW, tipY);
        pg.addColorStop(0, pal.sh);
        pg.addColorStop(0.45, pal.skin);
        pg.addColorStop(1, pal.intm || pal.sh);
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.0 * lwScale;
        ctx.stroke();

        stk(ctx, [[tipX - shW * 0.82, tipY - 0.022 * H], [tipX, tipY - 0.012 * H], [tipX + shW * 0.82, tipY - 0.022 * H]], pal.intLine || pal.lineSoft, 0.9 * lwScale, 0.72, 's');
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Side profile nipple
  if (vp.profileBlend > 0.55) {
    const sTag = vp.sideSign >= 0 ? 'R' : 'L';
    const ar = lm[`areola.${sTag}`], np = lm[`nipple.${sTag}`];
    if (ar && np) {
      ctx.beginPath();
      ctx.ellipse(ar.x, ar.y, 2.8, ar.r * 0.82, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.areola;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(np.x + vp.sideSign * 1.5, np.y, 2.3, 1.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.nip;
      ctx.fill();
    }
  }

  // Back view spine & glutes
  if (backAlpha > 0.15) {
    ctx.save();
    ctx.globalAlpha *= backAlpha;
    stk(ctx, [[lm['neck.sternalNotch'].x, lm['neck.sternalNotch'].y + 8], [lm.sternum.x, lm.sternum.y], [lm['waist.C'].x, lm['waist.C'].y], [lm.crotch.x, lm.crotch.y - 24]], pal.lineSoft, 1.1 * lwScale, 0.55, 's');
    const rb = (0.23 + (body.hip - 1) * 0.18) * H;
    for (const s of ['L', 'R']) {
      const d = s === 'L' ? -1 : 1, bc = lm[`butt.${s}`];
      ctx.beginPath();
      ctx.ellipse(bc.x, bc.y - 2, rb * 0.75, rb * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,248,242,0.28)';
      ctx.fill();
      stk(ctx, [[bc.x + d * rb * 0.84, bc.y + 1], [bc.x + d * rb * 0.24, lm.crotch.y - 1], [lm.crotch.x, lm.crotch.y - 3]], d < 0 ? pal.line : pal.lineSoft, 1.3 * lwScale, 0.85, 's');
    }
    stk(ctx, [[lm.crotch.x, lm.crotch.y - rb], [lm.anus.x, lm.anus.y], [lm.crotch.x, lm.crotch.y]], pal.line, 1.1 * lwScale, 0.78, 's');
    ctx.restore();
  }

  // Surface wounds/bruises/scars on torso bones
  for (const bId of ['neckBase', 'chest', 'abdomen', 'pelvis']) {
    renderMarksForBone(ctx, char, bId, lwScale);
  }

  return tPoly;
}
