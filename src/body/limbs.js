import { buildLimbContour, jCrease, lerp, smP, stk, toW, wBn } from '../core/math.js';
import { createBodySkinGradient } from './torso.js';
import { ClothesRegistry } from '../clothes/index.js';
import { JewelryRegistry } from '../jewelry/index.js';
import { renderMarksForBone } from '../marks/index.js';

/**
 * Draw an articulated anime leg with sculpted thigh-to-calf S-curve, 2-tone cel-shading,
 * knee highlight & dimple, seamless ankle->foot connection, trousers/shorts/socks/shoes, and marks.
 */
export function renderLeg(ctx, char, sTag, pal, rc, lwScale, isFar = false) {
  const B = char.bones;
  const body = char.getEffectiveBody();
  const H = body.H;
  const lt = body.limbThickness || 1;
  const vp = char.viewProj;
  const b1 = B[`thigh.${sTag}`], bK = B[`knee.${sTag}`], b3 = B[`ankle.${sTag}`], b4 = B[`foot.${sTag}`];
  const d = sTag === 'L' ? -1 : 1;
  const hp = body.hip;

  const pH = [b1.wx, b1.wy], pK = [bK.wx, bK.wy], pA = [b3.wx, b3.wy];
  // Reach cleanly down into the foot/shoe collar (-0.05*H) so zero ankle gap ever appears
  const pFootCollar = toW(b4, 0, 0.036 * H);
  const pThMid = [lerp(pH[0], pK[0], 0.50) + d * 0.015 * H, lerp(pH[1], pK[1], 0.50)];
  const pPreK = [lerp(pH[0], pK[0], 0.85), lerp(pH[1], pK[1], 0.85)];
  const pPostK = [lerp(pK[0], pA[0], 0.14), lerp(pK[1], pA[1], 0.14)];
  const pCalf = [lerp(pK[0], pA[0], 0.34) + d * 0.018 * H, lerp(pK[1], pA[1], 0.34)];
  const pLowShin = [lerp(pK[0], pA[0], 0.74), lerp(pK[1], pA[1], 0.74)];

  // Start cleanly AT hip pivot pH (no rectangular pRoot sticking below groin!) with sculpted thigh->calf S-curve
  const rHipOut = 0.242 * H * hp * lt;
  const rHipIn = 0.194 * H * hp * lt;
  const stations = [
    { pt: pH, rL: d < 0 ? rHipOut : rHipIn, rR: d > 0 ? rHipOut : rHipIn },
    { pt: pThMid, rL: (d < 0 ? 0.196 : 0.170) * H * hp * lt, rR: (d > 0 ? 0.196 : 0.170) * H * hp * lt },
    { pt: pPreK, rL: 0.128 * H * lt, rR: 0.128 * H * lt },
    { pt: pK, rL: 0.108 * H * lt, rR: 0.108 * H * lt },
    { pt: pPostK, rL: 0.114 * H * lt, rR: 0.114 * H * lt },
    { pt: pCalf, rL: (d < 0 ? 0.138 : 0.112) * H * lt, rR: (d > 0 ? 0.138 : 0.112) * H * lt },
    { pt: pLowShin, rL: 0.075 * H * lt, rR: 0.075 * H * lt },
    { pt: pA, rL: 0.053 * H * lt, rR: 0.053 * H * lt },
    { pt: pFootCollar, rL: 0.050 * H * lt, rR: 0.050 * H * lt }
  ];
  const legC = buildLimbContour(stations, 0);

  const sharedSkin = createBodySkinGradient(ctx, char, pal);

  // Rotationally invariant ball-and-socket circle centered at exact pivot pH matching shared torso skin gradient
  ctx.save();
  if (isFar) ctx.filter = `brightness(${Math.round(lerp(100, 89, vp.absSin))}%)`;
  ctx.beginPath();
  ctx.arc(pH[0], pH[1], rHipOut, 0, Math.PI * 2);
  ctx.fillStyle = sharedSkin;
  ctx.fill();
  ctx.restore();

  ctx.save();
  if (isFar) ctx.filter = `brightness(${Math.round(lerp(100, 89, vp.absSin))}%)`;
  smP(ctx, legC.poly, 1);
  ctx.fillStyle = sharedSkin;
  ctx.fill();
  ctx.clip();

  // Crisp 2-tone cel-shadow fading smoothly to transparent at hip pivot pH (seamless pelvis->thigh transition)
  const shPoly = [
    ...legC.L.map(p => [p[0] - 5, p[1]]),
    ...legC.L.map((p, i) => [lerp(p[0], legC.R[i][0], 0.30), lerp(p[1], legC.R[i][1], 0.30)]).reverse()
  ];
  smP(ctx, shPoly, 1);
  const shFade = ctx.createLinearGradient(pH[0], pH[1], pThMid[0], pThMid[1]);
  shFade.addColorStop(0, 'rgba(196,106,104,0)');
  shFade.addColorStop(1, 'rgba(196,106,104,0.16)');
  ctx.fillStyle = shFade;
  ctx.fill();

  if (!isFar && d > 0) stk(ctx, legC.R, `rgba(${rc.col},${0.72 * rc.alpha})`, 2.3, 1, 's');
  if (vp.backVisibility < 0.6) {
    // Subtle warm anime knee highlight & delicate dimple
    ctx.beginPath();
    ctx.ellipse(pK[0] + 0.006 * H, pK[1] - 0.004 * H, 0.026 * H, 0.036 * H, bK.wrot, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,245,0.46)';
    ctx.fill();

    stk(ctx, [[pK[0] - 0.020 * H, pK[1] + 0.018 * H], [pK[0] - 0.011 * H, pK[1] - 0.014 * H]], pal.lineSoft, 0.75 * lwScale, 0.42, 's');
  }
  ctx.restore();

  const outerLegEdge = d < 0 ? legC.L : legC.R;
  const innerLegEdge = d < 0 ? legC.R.slice(6) : legC.L.slice(6);
  stk(ctx, outerLegEdge, d < 0 ? pal.line : pal.lineSoft, 1.30 * lwScale, 1, 'b');
  stk(ctx, innerLegEdge, d < 0 ? pal.lineSoft : pal.line, 1.05 * lwScale, 1, 'b');
  if (vp.absSin > 0.35) {
    jCrease(ctx, pH, pK, pA, 0.095 * H, pal.lineSoft, 0.75 * lwScale);
  }

  // Leg wounds/marks
  renderMarksForBone(ctx, char, `thigh.${sTag}`, lwScale);
  renderMarksForBone(ctx, char, `knee.${sTag}`, lwScale);

  // Socks
  if (char.eq.sck) {
    const sockItem = ClothesRegistry.get(char.outfit.socks || 'thigh_highs');
    if (sockItem?.drawLeg) sockItem.drawLeg(ctx, char, legC, pK, H, pal, lwScale, isFar);
  }

  // Trousers / Shorts leg extension
  if (char.eq.sk) {
    const botItem = ClothesRegistry.get(char.outfit.bottom || 'pleated_skirt');
    if (botItem?.drawLeg) botItem.drawLeg(ctx, char, sTag, stations, pal, lwScale);
  }

  // Grounded Foot / Shoe anchored up over the ankle collar (-0.05 * H)
  const isSide = vp.profileBlend > 0.55;
  const isBack = vp.backVisibility > 0.55;
  wBn(ctx, b4, () => {
    ctx.save();
    if (isFar) ctx.filter = 'brightness(0.88)';
    const toeTurn = isSide ? 0 : d * 0.08 * (1 - vp.absSin);
    ctx.rotate(toeTurn);
    const shoeItem = char.eq.shoe ? ClothesRegistry.get(char.outfit.shoes || 'mary_janes') : null;
    if (shoeItem?.drawFoot) {
      shoeItem.drawFoot(ctx, char, H, pal, lwScale, isSide, isBack, vp.sideSign);
    } else if (isSide) {
      const sd = vp.sideSign;
      ctx.beginPath();
      ctx.moveTo(-0.048 * H * sd, -0.05 * H);
      ctx.bezierCurveTo(-0.086 * H * sd, 0.05 * H, -0.092 * H * sd, 0.13 * H, -0.068 * H * sd, 0.165 * H);
      ctx.lineTo(0.11 * H * sd, 0.165 * H);
      ctx.bezierCurveTo(0.185 * H * sd, 0.166 * H, 0.235 * H * sd, 0.155 * H, 0.238 * H * sd, 0.132 * H);
      ctx.bezierCurveTo(0.232 * H * sd, 0.102 * H, 0.145 * H * sd, 0.072 * H, 0.055 * H * sd, -0.05 * H);
      ctx.closePath();
      if (char.eq.sck) {
        ctx.fillStyle = pal.sck;
      } else {
        const fg = ctx.createLinearGradient(-0.08 * H, 0, 0.18 * H, 0);
        fg.addColorStop(0, pal.sh);
        fg.addColorStop(0.5, pal.skin);
        fg.addColorStop(1, pal.skinL);
        ctx.fillStyle = fg;
      }
      ctx.fill();
      ctx.strokeStyle = char.eq.sck ? '#110d16' : pal.line;
      ctx.lineWidth = 1.1 * lwScale;
      ctx.stroke();
    } else {
      // Seamless ankle-to-foot fill using identical leg skin gradient and open top stroke (NO horizontal cut line across ankle!)
      ctx.beginPath();
      ctx.moveTo(-0.049 * H, -0.05 * H);
      ctx.bezierCurveTo(-0.064 * H, 0.05 * H, -0.066 * H, 0.135 * H, -0.044 * H, 0.168 * H);
      ctx.quadraticCurveTo(0, 0.180 * H, 0.044 * H, 0.168 * H);
      ctx.bezierCurveTo(0.066 * H, 0.135 * H, 0.064 * H, 0.05 * H, 0.049 * H, -0.05 * H);
      ctx.closePath();
      if (char.eq.sck) {
        ctx.fillStyle = pal.sck;
      } else {
        const fg = ctx.createLinearGradient(-0.07 * H, 0, 0.07 * H, 0);
        fg.addColorStop(0, pal.sh);
        fg.addColorStop(0.4, pal.skin);
        fg.addColorStop(0.85, pal.skinL);
        fg.addColorStop(1, pal.sh);
        ctx.fillStyle = fg;
      }
      ctx.fill();

      // Open U-shaped contour stroke ONLY (leaving ankle top open & seamless!)
      ctx.beginPath();
      ctx.moveTo(-0.049 * H, -0.045 * H);
      ctx.bezierCurveTo(-0.064 * H, 0.05 * H, -0.066 * H, 0.135 * H, -0.044 * H, 0.168 * H);
      ctx.quadraticCurveTo(0, 0.180 * H, 0.044 * H, 0.168 * H);
      ctx.bezierCurveTo(0.066 * H, 0.135 * H, 0.064 * H, 0.05 * H, 0.049 * H, -0.045 * H);
      ctx.strokeStyle = char.eq.sck ? '#110d16' : pal.lineSoft;
      ctx.lineWidth = 1.05 * lwScale;
      ctx.stroke();

      if (!char.eq.sck && !isBack) {
        ctx.fillStyle = 'rgba(196,106,104,0.16)';
        ctx.beginPath();
        ctx.ellipse(0, 0.165 * H, 0.042 * H, 0.011 * H, 0, 0, Math.PI * 2);
        ctx.fill();
        const toeOffsets = [-d * 0.028 * H, -d * 0.013 * H, 0, d * 0.013 * H, d * 0.025 * H];
        const toeLens = [0.022 * H, 0.020 * H, 0.018 * H, 0.016 * H, 0.013 * H];
        const toeRads = [0.0115 * H, 0.0095 * H, 0.0088 * H, 0.0078 * H, 0.0068 * H];
        for (let ti = 0; ti < 5; ti++) {
          ctx.beginPath();
          ctx.ellipse(toeOffsets[ti], 0.164 * H, toeRads[ti], toeLens[ti] * 0.52, 0, 0, Math.PI * 2);
          ctx.fillStyle = pal.skin;
          ctx.fill();
          ctx.strokeStyle = pal.lineSoft;
          ctx.lineWidth = 0.72 * lwScale;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  });
}

/**
 * Draw an articulated anime arm with sculpted deltoid->bicep->elbow->forearm->wrist silhouette,
 * zero shoulder seam pop, 2-tone cel-shading + SSS + rim light, clenched-fist / open-hand support, sleeves, wrist jewelry, and marks.
 */
export function renderArm(ctx, char, sTag, pal, lwScale, isFar = false) {
  const B = char.bones;
  const body = char.getEffectiveBody();
  const H = body.H;
  const lt = body.limbThickness || 1;
  const vp = char.viewProj;
  const b1 = B[`upperArm.${sTag}`], bE = B[`elbow.${sTag}`], b3 = B[`wrist.${sTag}`], b4 = B[`palm.${sTag}`];
  const d = sTag === 'L' ? -1 : 1;

  const pS = [b1.wx, b1.wy], pE = [bE.wx, bE.wy], pW = [b3.ex, b3.ey];
  const pAx = [lerp(pS[0], pE[0], 0.18), lerp(pS[1], pE[1], 0.18)];
  const pBicep = [lerp(pS[0], pE[0], 0.46), lerp(pS[1], pE[1], 0.46)];
  const pPreE = [lerp(pS[0], pE[0], 0.85), lerp(pS[1], pE[1], 0.85)];
  const pPostE = [lerp(pE[0], pW[0], 0.15), lerp(pE[1], pW[1], 0.15)];
  const pFore = [lerp(pE[0], pW[0], 0.34), lerp(pE[1], pW[1], 0.34)];

  // Sculpted anime arm: rounded deltoid -> soft bicep -> tapered elbow -> graceful forearm -> slim wrist
  const stations = [
    { pt: pS, rL: 0.096 * H * lt, rR: 0.096 * H * lt },
    { pt: pAx, rL: 0.086 * H * lt, rR: 0.086 * H * lt },
    { pt: pBicep, rL: 0.079 * H * lt, rR: 0.079 * H * lt },
    { pt: pPreE, rL: 0.066 * H * lt, rR: 0.066 * H * lt },
    { pt: pE, rL: 0.062 * H * lt, rR: 0.062 * H * lt },
    { pt: pPostE, rL: 0.066 * H * lt, rR: 0.066 * H * lt },
    { pt: pFore, rL: 0.068 * H * lt, rR: 0.068 * H * lt },
    { pt: pW, rL: 0.039 * H * lt, rR: 0.039 * H * lt }
  ];
  const armC = buildLimbContour(stations, 0);

  const handPoseKey = sTag === 'L' ? (char.actionState?.handPoseL || char.handPoseL) : (char.actionState?.handPoseR || char.handPoseR);
  const isFist = handPoseKey === 'fist';

  const fNames = ['thumb', 'index', 'middle', 'ring', 'pinky'];
  const fRads = [[0.0155, 0.0105], [0.013, 0.009], [0.014, 0.009], [0.013, 0.0085], [0.011, 0.007]];
  const fSegs = fNames.map((fn, idx) => {
    const fb = B[`${fn}.${sTag}`];
    return { a: [fb.wx, fb.wy], b: [fb.ex, fb.ey], r0: fRads[idx][0] * H, r1: fRads[idx][1] * H };
  });

  ctx.save();
  if (isFar) ctx.filter = `brightness(${Math.round(lerp(100, 89, vp.absSin))}%)`;

  const hlw = 0.85 * lwScale;

  const topCloth = char.eq.top ? ClothesRegistry.get(char.outfit.top || char.topStyle) : null;
  const hasFullShoulderSleeve = !!(topCloth && (topCloth.id === 'tshirt' || topCloth.id === 'blazer'));

  const ag = createBodySkinGradient(ctx, char, pal);

  // Rounded semicircular deltoid cap around pS joining armC.R[0] -> top dome -> armC.L[0]
  const rDelt = 0.096 * H * lt;
  const angR = Math.atan2(armC.R[0][1] - pS[1], armC.R[0][0] - pS[0]);
  const capPts = [];
  for (let i = 1; i <= 7; i++) {
    const a = angR - (i / 8) * Math.PI;
    capPts.push([pS[0] + Math.cos(a) * rDelt, pS[1] + Math.sin(a) * rDelt]);
  }
  const armFullPoly = [...armC.L, ...armC.R.slice().reverse(), ...capPts];

  // Tapered anime open hand + smooth rounded-cap finger capsules
  const pL0 = toW(b4, -0.028 * H, 0), pR0 = toW(b4, 0.028 * H, 0);
  const pL1 = toW(b4, -0.041 * H, b4.len * 0.92), pR1 = toW(b4, 0.041 * H, b4.len * 0.92);
  const pTip = toW(b4, 0, b4.len * 1.05);
  if (!isFist) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = d < 0 ? pal.line : pal.lineSoft;
    smP(ctx, [pL0, pL1, pTip, pR1, pR0], 1);
    ctx.lineWidth = hlw * 1.75;
    ctx.strokeStyle = d < 0 ? pal.line : pal.lineSoft;
    ctx.stroke();
    ctx.fill();
    for (const f of fSegs) {
      ctx.beginPath();
      ctx.moveTo(f.a[0], f.a[1]);
      ctx.lineTo(f.b[0], f.b[1]);
      ctx.strokeStyle = d < 0 ? pal.line : pal.lineSoft;
      ctx.lineWidth = f.r0 + f.r1 + hlw * 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Arm skin fill + crisp 2-tone anime cel-shading fading smoothly at shoulder pivot pS
  ctx.save();
  smP(ctx, armFullPoly, 1);
  ctx.fillStyle = ag;
  ctx.fill();
  ctx.clip();

  // Cel-shadow band along left edge fading out cleanly toward deltoid top
  const armSh = [
    ...armC.L.map(p => [p[0] - 4, p[1]]),
    ...armC.L.map((p, i) => [lerp(p[0], armC.R[i][0], 0.28), lerp(p[1], armC.R[i][1], 0.28)]).reverse()
  ];
  smP(ctx, armSh, 1);
  const armShFade = ctx.createLinearGradient(pS[0], pS[1], pBicep[0], pBicep[1]);
  armShFade.addColorStop(0, 'rgba(196,106,104,0)');
  armShFade.addColorStop(1, 'rgba(196,106,104,0.14)');
  ctx.fillStyle = armShFade;
  ctx.fill();

  // Rim highlight on right edge
  stk(ctx, armC.R, 'rgba(255,248,238,0.45)', 1.8, 1, 's');
  ctx.restore();

  // Continuous outer edge curving cleanly over top deltoid & inner edge starting at armpit
  const outerEdge = d < 0 ? [...capPts.slice(3), ...armC.L] : [...capPts.slice(0, 4).reverse(), ...armC.R];
  const innerEdge = d < 0 ? armC.R.slice(14) : armC.L.slice(14);
  stk(ctx, outerEdge, d < 0 ? pal.line : pal.lineSoft, 1.2 * lwScale, 1, 'b');
  stk(ctx, innerEdge, d < 0 ? pal.lineSoft : pal.line, 1.05 * lwScale, 1, 'b');

  if (isFist) {
    wBn(ctx, b4, () => {
      const rF = 0.062 * H * lt;
      ctx.beginPath();
      ctx.ellipse(0, b4.len * 0.45, rF * 0.94, rF * 0.86, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.skin;
      ctx.fill();
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1.25 * lwScale;
      ctx.stroke();
      for (const kx of [-0.45, -0.15, 0.15, 0.45]) {
        stk(ctx, [[kx * rF, b4.len * 0.2], [kx * rF, b4.len * 0.65]], pal.lineSoft, 0.85 * lwScale, 0.75, 's');
      }
      ctx.beginPath();
      ctx.ellipse(-d * rF * 0.35, b4.len * 0.25, rF * 0.52, rF * 0.26, d * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = pal.skinL;
      ctx.fill();
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 0.95 * lwScale;
      ctx.stroke();
    });
  } else {
    smP(ctx, [pL0, pL1, pTip, pR1, pR0], 1);
    ctx.fillStyle = ag;
    ctx.fill();
    // Subtle warm palm blush shading
    wBn(ctx, b4, () => {
      ctx.fillStyle = 'rgba(232,126,122,0.16)';
      ctx.beginPath();
      ctx.ellipse(0, b4.len * 0.55, 0.024 * H, b4.len * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const f of fSegs) {
      ctx.beginPath();
      ctx.moveTo(f.a[0], f.a[1]);
      ctx.lineTo(f.b[0], f.b[1]);
      ctx.strokeStyle = ag;
      ctx.lineWidth = f.r0 + f.r1;
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 1; i < 4; i++) {
      const f = fSegs[i];
      stk(ctx, [f.a, [lerp(f.a[0], f.b[0], 0.85), lerp(f.a[1], f.b[1], 0.85)]], pal.lineSoft, 0.55 * lwScale, 0.52, 's');
    }
  }

  jCrease(ctx, pS, pE, pW, 0.055 * H, pal.line, 0.95 * lwScale);

  // Arm marks
  renderMarksForBone(ctx, char, `upperArm.${sTag}`, lwScale);
  renderMarksForBone(ctx, char, `elbow.${sTag}`, lwScale);

  // Top sleeve hook
  if (char.eq.top) {
    const topItem = ClothesRegistry.get(char.outfit.top || char.topStyle);
    if (topItem?.drawSleeve) {
      if (topItem.id === 'blazer') topItem.drawSleeve(ctx, char, sTag, pS, pE, pW, pal, lwScale);
      else topItem.drawSleeve(ctx, char, sTag, pS, pE, pal, lwScale);
    }
  }

  // Wrist jewelry
  if (char.eq.acc) {
    for (const jId of char.jewelry) {
      const jMod = JewelryRegistry.get(jId);
      if (jMod?.hook === 'wrist') jMod.draw(ctx, char, pal, lwScale, { wristBone: b3, side: sTag });
    }
  }
  ctx.restore();
}
