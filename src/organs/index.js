import { Registry } from '../core/registry.js';
import { D2R, clamp, dAng, lerp, smP, stk, toW, computeViewProjection } from '../core/math.js';

import skeletal from './skeletal.js';
import brain from './brain.js';
import lungs from './lungs.js';
import heart from './heart.js';
import digestive from './digestive.js';
import urinary from './urinary.js';
import reproductive from './reproductive.js';

export const OrganRegistry = new Registry('OrganRegistry').registerMany([
  skeletal,
  brain,
  lungs,
  heart,
  digestive,
  urinary,
  reproductive
]);

export const ORGAN_LAYERS = [
  { id: 'skeleton', label: 'Khung xương' },
  { id: 'nervous', label: 'Não & Thần kinh' },
  { id: 'respiratory', label: 'Phổi & Khí quản' },
  { id: 'circulatory', label: 'Tim & Mạch máu' },
  { id: 'digestive', label: 'Hệ tiêu hóa' },
  { id: 'urinary', label: 'Thận & Tiết niệu' },
  { id: 'reproductive', label: 'Hệ sinh sản' }
];

/**
 * Solve external & internal anatomical landmarks plus continuous 2.5D torso contour.
 */
export function solveAnatomy(char) {
  const B = char.bones;
  const b = char.getEffectiveBody();
  const H = b.H;
  const vp = char.viewProj || computeViewProjection(char.yaw, char.pitch);
  const cosAbs = Math.max(0.28, vp.absCos);
  const cosSigned = vp.cosY;
  const sideBlend = vp.absSin;
  const profT = vp.profileBlend;
  const widthScale = 0.28 + 0.72 * Math.max(0.16, vp.absCos);

  const baseShW = 0.475 * H * b.sh;
  const baseRibW = 0.320 * H * (0.74 + b.sh * 0.26) * (b.ribScale || 1);
  const wNorm = clamp((b.waist - 0.40) / 0.32, 0, 1);
  const baseWaistW = lerp(0.215 * H, Math.min(baseRibW * 0.88, 0.31 * H), wNorm);
  const baseHipW = 0.475 * H * b.hip;

  const shW = baseShW * lerp(1, 0.45, sideBlend * 0.85);
  const ribW = baseRibW * lerp(1, 0.68, sideBlend * 0.85);
  const waistW = baseWaistW * lerp(1, 0.78, sideBlend * 0.85);
  const hipW = baseHipW * lerp(1, 0.62, sideBlend * 0.85);
  const bD = 0.23 * H * b.bust;

  const lm = {};
  const add = (n, bn, lx, ly, r = 0.06 * H) => {
    if (bn) {
      const [x, y] = toW(bn, lx, ly);
      lm[n] = { n, x, y, r, b: bn };
    }
  };

  const { head, neckBase: nB, chest, abdomen, pelvis } = B;
  const bL = B['bust.L'];
  const bR = B['bust.R'];
  const nLs = B['nipple.L'];
  const nRs = B['nipple.R'];
  const gL = B['butt.L'];
  const gR = B['butt.R'];

  if (head) {
    const faceShift = vp.sinY * 0.22 * H;
    add('head.crown', head, 0, -0.80 * H, 0.32 * H);
    add('head.chin', head, faceShift * 0.9, 0.09 * H);
    add('face.eye.L', head, faceShift - 0.135 * H * cosSigned, -0.20 * H);
    add('face.eye.R', head, faceShift + 0.135 * H * cosSigned, -0.20 * H);
    add('face.cheek.L', head, faceShift - 0.16 * H * cosSigned, -0.11 * H, 0.15 * H);
    add('face.cheek.R', head, faceShift + 0.16 * H * cosSigned, -0.11 * H, 0.15 * H);
    add('face.nose', head, vp.sinY * 0.31 * H, -0.085 * H);
    add('face.mouth', head, vp.sinY * 0.23 * H, -0.005 * H, 0.13 * H);
  }
  if (nB) add('neck.sternalNotch', nB, vp.sinY * 0.09 * H, 0.03 * H);

  if (chest) {
    const sxL = (bL ? Math.sin(bL.spA * D2R) * 0.085 * H : 0) + (nLs ? Math.sin(nLs.spA * D2R) * 0.038 * H : 0);
    const syL = (bL ? bL.spY * 0.45 : 0) + (nLs ? nLs.spY * 0.30 : 0);
    const sxR = (bR ? Math.sin(bR.spA * D2R) * 0.085 * H : 0) + (nRs ? Math.sin(nRs.spA * D2R) * 0.038 * H : 0);
    const syR = (bR ? bR.spY * 0.45 : 0) + (nRs ? nRs.spY * 0.30 : 0);
    const drop = (0.014 + clamp(b.bust, 0.1, 1.25) * 0.028) * H;
    const bSpan = Math.min(baseShW * 0.39, baseRibW * 0.68);

    add('clavicle.L', chest, -shW * 0.50 * (cosSigned >= 0 ? 1 : -1), chest.len * 0.86);
    add('clavicle.R', chest, shW * 0.50 * (cosSigned >= 0 ? 1 : -1), chest.len * 0.86);
    add('shoulder.L', chest, -shW * (cosSigned >= 0 ? 1 : -1), chest.len * 0.78);
    add('shoulder.R', chest, shW * (cosSigned >= 0 ? 1 : -1), chest.len * 0.78);
    add('sternum', chest, vp.sinY * 0.16 * H, chest.len * 0.52);
    add('cleavage', chest, vp.sinY * (0.18 * H + bD * 0.42), chest.len * 0.43);

    const bxL = (-bSpan * cosSigned) + vp.sinY * (0.08 * H + bD * 0.30) + sxL;
    const bxR = (bSpan * cosSigned) + vp.sinY * (0.08 * H + bD * 0.30) + sxR;
    const axL = (-bSpan * 1.03 * cosSigned) + vp.sinY * (0.09 * H + bD * 0.42) + sxL * 1.2;
    const axR = (bSpan * 1.03 * cosSigned) + vp.sinY * (0.09 * H + bD * 0.42) + sxR * 1.2;

    add('bust.L', chest, bxL, chest.len * 0.44 + drop + syL, 0.14 * H + bD * 0.26);
    add('bust.R', chest, bxR, chest.len * 0.44 + drop + syR, 0.14 * H + bD * 0.26);
    add('areola.L', chest, axL, chest.len * 0.40 + drop * 1.06 + syL * 1.12, (0.040 + b.bust * 0.014) * H);
    add('areola.R', chest, axR, chest.len * 0.40 + drop * 1.06 + syR * 1.12, (0.040 + b.bust * 0.014) * H);
    add('nipple.L', chest, axL + vp.sinY * 0.02 * H, chest.len * 0.39 + drop * 1.08 + syL * 1.18, 0.018 * H);
    add('nipple.R', chest, axR + vp.sinY * 0.02 * H, chest.len * 0.39 + drop * 1.08 + syR * 1.18, 0.018 * H);
  }

  if (abdomen) {
    add('waist.C', abdomen, 0, abdomen.len * 0.5, 0.22 * H);
    add('waist.L', abdomen, -waistW, abdomen.len * 0.5);
    add('waist.R', abdomen, waistW, abdomen.len * 0.5);
    add('navel', abdomen, vp.sinY * waistW * 0.82, abdomen.len * 0.05, 0.15 * H);
  }

  if (pelvis) {
    const sL = gL ? Math.sin(gL.spA * D2R) * 0.08 * H : 0;
    const sR = gR ? Math.sin(gR.spA * D2R) * 0.08 * H : 0;
    const syL = gL ? gL.spY * 0.4 : 0;
    const syR = gR ? gR.spY * 0.4 : 0;
    const pRot = pelvis.wrot;
    const abdL = B['thigh.L'] ? clamp(dAng(0, (B['thigh.L'].wrot - pRot) * 57.2958) / 95, 0, 1) : 0;
    const abdR = B['thigh.R'] ? clamp(-dAng(0, (B['thigh.R'].wrot - pRot) * 57.2958) / 95, 0, 1) : 0;

    add('hip.L', pelvis, -(hipW + abdL * 0.045 * H), pelvis.len * (0.48 - abdL * 0.12));
    add('hip.R', pelvis, hipW + abdR * 0.045 * H, pelvis.len * (0.48 - abdR * 0.12));
    add('groin.L', pelvis, -(hipW * lerp(0.36, 0.28, abdL)) * cosSigned + vp.sinY * hipW * 0.22, pelvis.len * lerp(0.75, 0.60, abdL));
    add('groin.R', pelvis, (hipW * lerp(0.36, 0.28, abdR)) * cosSigned + vp.sinY * hipW * 0.22, pelvis.len * lerp(0.75, 0.60, abdR));
    add('pubis', pelvis, vp.sinY * hipW * 0.36, pelvis.len * 0.66, 0.22 * H);
    add('clitoris', pelvis, vp.sinY * hipW * 0.18, pelvis.len * 0.80, 0.08 * H);
    add('vaginalOpening', pelvis, vp.sinY * hipW * 0.02, pelvis.len * 0.93);
    add('labia.L', pelvis, -0.028 * H * cosSigned + vp.sinY * hipW * 0.08, pelvis.len * 0.86);
    add('labia.R', pelvis, 0.028 * H * cosSigned + vp.sinY * hipW * 0.08, pelvis.len * 0.86);
    add('penis', pelvis, vp.sinY * hipW * 0.30, pelvis.len * 0.84, 0.12 * H);
    add('glans', pelvis, vp.sinY * hipW * 0.32, pelvis.len * 1.02, 0.06 * H);
    add('scrotum', pelvis, vp.sinY * hipW * 0.20, pelvis.len * 0.92, 0.10 * H);
    add('anus', pelvis, -vp.sinY * hipW * 0.26, pelvis.len * 0.88);
    add('crotch', pelvis, 0, pelvis.len * 0.96);
    add('butt.L', pelvis, (-baseHipW * 0.46 * cosSigned) - vp.sinY * baseHipW * 0.56 + sL - abdL * 0.05 * H, pelvis.len * 0.56 + syL, 0.26 * H);
    add('butt.R', pelvis, (baseHipW * 0.46 * cosSigned) - vp.sinY * baseHipW * 0.56 + sR + abdR * 0.05 * H, pelvis.len * 0.56 + syR, 0.26 * H);
  }

  // Populate all modular internal organ landmarks
  for (const organ of OrganRegistry.values()) {
    if (typeof organ.buildLandmarks === 'function') {
      organ.buildLandmarks({ add, B, head, neckBase: nB, chest, abdomen, pelvis, H, ribW, waistW, hipW, vp });
    }
  }

  // Continuous 2.5D Torso Contour (smooth interpolation across front, 3/4, side, back!)
  const torsoL = [];
  const torsoR = [];
  const sY = vp.sinY;
  const sideBustBulge = Math.max(0, (b.bust - 0.70) * 0.072 * H);
  const pRot = pelvis.wrot;

  const frontLeft = (s) => {
    const sTag = s < 0 ? 'L' : 'R';
    const screenSideTag = cosSigned >= 0 ? sTag : (sTag === 'L' ? 'R' : 'L');
    const clB = B[`clavicle.${screenSideTag}`];
    const shB = B[`shoulder.${screenSideTag}`];
    const uaB = B[`upperArm.${screenSideTag}`];
    const thB = B[`thigh.${screenSideTag}`];
    const armAng = uaB ? Math.abs(dAng(0, uaB.wrot * 57.2958)) : 0;
    const lift = clamp((armAng - 30) / 115, 0, 1);
    const abd = thB ? clamp((s < 0 ? 1 : -1) * dAng(0, (thB.wrot - pRot) * 57.2958) / 95, 0, 1) : 0;

    // Lockstep 2.5D torso: anchored directly to screen-side shoulder & thigh root at ALL yaws
    const neckEdge = toW(nB, s * 0.105 * H * (b.neckWidth || 1) * widthScale, 0);
    const shPt = shB ? [shB.wx, shB.wy - lift * 0.025 * H] : toW(chest, s * shW * 0.94, chest.len * 0.72);
    const trapPt = clB
      ? [lerp(neckEdge[0], shPt[0], 0.56), lerp(neckEdge[1], shPt[1], 0.44) - lift * 0.015 * H]
      : [lerp(neckEdge[0], shPt[0], 0.54), lerp(neckEdge[1], shPt[1], 0.44)];
    const waistPt = toW(abdomen, s * baseWaistW * widthScale, abdomen.len * 0.48);
    const rHipOut = 0.242 * H * b.hip * (b.limbThickness || 1);
    const thighOutRoot = thB ? toW(thB, s * rHipOut, 0) : toW(pelvis, s * baseHipW * 0.90 * widthScale, pelvis.len * 0.62);
    const standHipPt = [lerp(waistPt[0], thighOutRoot[0], 0.62) + s * 0.032 * H * vp.absCos, lerp(waistPt[1], thighOutRoot[1], 0.54)];
    const abductHipPt = [lerp(waistPt[0], thighOutRoot[0], 0.56), lerp(waistPt[1], thighOutRoot[1], 0.52)];
    const hipCurvePt = [lerp(standHipPt[0], abductHipPt[0], abd), lerp(standHipPt[1], abductHipPt[1], abd)];

    const frontPts = [
      neckEdge,
      trapPt,
      shPt,
      toW(chest, s * (baseRibW * widthScale + sideBustBulge * vp.absCos + lift * 0.04 * H), chest.len * (0.36 + lift * 0.18)),
      waistPt,
      hipCurvePt,
      thighOutRoot
    ];

    // 3D Profile silhouette at ±90° with graceful anime S-curve meeting thigh at pH.y
    const facingRight = sY >= 0;
    const isFrontEdge = (s > 0 && facingRight) || (s < 0 && !facingRight);
    const sign = s < 0 ? -1 : 1;

    const profPts = isFrontEdge
      ? [
          toW(nB, sign * 0.095 * H * (b.neckWidth || 1), 0),
          toW(chest, sign * 0.145 * H, chest.len * 0.84),
          toW(chest, sign * (0.195 * H + bD * 0.68), chest.len * 0.62),
          toW(chest, sign * (0.215 * H + bD * 1.05), chest.len * 0.36),
          toW(abdomen, sign * baseWaistW * 0.82, abdomen.len * 0.48),
          toW(pelvis, sign * baseHipW * 0.56, pelvis.len * 0.44),
          toW(pelvis, sign * 0.24 * H * b.hip, pelvis.len * 0.56)
        ]
      : [
          toW(nB, sign * 0.095 * H * (b.neckWidth || 1), 0),
          toW(chest, sign * 0.155 * H, chest.len * 0.84),
          toW(chest, sign * 0.225 * H, chest.len * 0.62),
          toW(chest, sign * 0.235 * H, chest.len * 0.36),
          toW(abdomen, sign * baseWaistW * 0.78, abdomen.len * 0.48),
          toW(pelvis, sign * baseHipW * 0.94, pelvis.len * 0.54),
          toW(pelvis, sign * 0.24 * H * b.hip, pelvis.len * 0.56)
        ];

    return frontPts.map((pt, idx) => [
      lerp(pt[0], profPts[idx][0], profT),
      lerp(pt[1], profPts[idx][1], profT)
    ]);
  };

  torsoL.push(...frontLeft(-1));
  torsoR.push(...frontLeft(1));

  const sampleSide = (arr, t) => {
    const sg = arr.length - 1;
    const f = clamp(t, 0, 1) * sg;
    const i = Math.min(sg - 1, Math.floor(f));
    const u = f - i;
    return [lerp(arr[i][0], arr[i + 1][0], u), lerp(arr[i][1], arr[i + 1][1], u)];
  };

  char.anat = { lm, H, shW, ribW, waistW, hipW, bD, baseShW, baseRibW, baseWaistW, baseHipW };
  char.contour = { torsoL, torsoR, sampleSide };
}

/**
 * Render layered anatomical X-Ray cutaway with organ shock highlights.
 */
export function renderXRay(ctx, char, dyn, tPoly) {
  if (!char.xr.body || char.xr.op <= 0.01) return;
  const lm = char.anat.lm;
  const vp = char.viewProj;
  const layers = char.xr.layers;
  const showAll = !layers || layers === 'all' || (layers instanceof Set && layers.has('all'));

  const organList = OrganRegistry.values().slice().sort((a, b) => (a.order || 0) - (b.order || 0));

  ctx.save();
  ctx.globalAlpha = char.xr.op;

  // Clip torso organs cleanly, while allowing skull/brain to render on head
  ctx.save();
  smP(ctx, tPoly, 1);
  ctx.fillStyle = 'rgba(10,16,36,0.78)';
  ctx.fill();
  ctx.restore();

  const state = {
    dyn,
    organDamage: char.organDamage,
    organShock: char.organShock
  };

  for (const organ of organList) {
    if (!showAll) {
      if (layers instanceof Set && !layers.has(organ.layer)) continue;
      if (Array.isArray(layers) && !layers.includes(organ.layer)) continue;
    }
    if (organ.layer !== 'skeleton' && organ.layer !== 'nervous') {
      ctx.save();
      smP(ctx, tPoly, 1);
      ctx.clip();
      organ.draw(ctx, char, lm, vp, state);
      ctx.restore();
    } else {
      organ.draw(ctx, char, lm, vp, state);
    }
  }

  // Organ trauma pulse ring when recently struck
  for (const [orgId, shock] of Object.entries(char.organShock || {})) {
    if (shock <= 0.05) continue;
    const m = lm[orgId];
    if (!m) continue;
    ctx.save();
    ctx.globalAlpha = clamp(shock, 0, 1) * char.xr.op;
    ctx.strokeStyle = '#ff4d7d';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(m.x, m.y, (0.11 + (1 - shock) * 0.18) * char.getEffectiveBody().H, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
