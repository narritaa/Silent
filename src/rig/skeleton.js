import { D2R, clamp, dAng, lerp, lerpA, computeViewProjection } from '../core/math.js';
import { POSES } from './pose-library.js';
import { HAND_POSES, ik2 } from './ik.js';
import { stepBoneSpring } from './physics.js';

/**
 * Build skeleton definition array cached per body proportion + gender morph + yaw/pitch key.
 */
export function getSkeletonDefs(char) {
  const b = char.getEffectiveBody();
  const vp = computeViewProjection(char.yaw, char.pitch);
  const yawQuant = Math.round(vp.yaw * 2) / 2;
  const pitchQuant = Math.round(vp.pitch * 2) / 2;
  const key = `${b.H.toFixed(2)}|${b.heads.toFixed(2)}|${b.sh.toFixed(3)}|${b.bust.toFixed(3)}|${b.waist.toFixed(3)}|${b.hip.toFixed(3)}|${yawQuant}|${pitchQuant}`;
  if (char._skelCache && char._skelKey === key) return char._skelCache;

  const H = b.H;
  const sc = b.heads / 6.6;
  const cosAbs = Math.max(0.16, vp.absCos);
  const cosSigned = vp.cosY;
  const sideBlend = vp.absSin;

  // 2.5D Pitch foreshortening (looking from above compresses lower body slightly & enlarges head; from below elongates)
  const pForeshorten = 0.86 + 0.14 * vp.cosP;
  const headPitchScale = 1 + vp.sinP * 0.10;
  const legPitchScale = pForeshorten * (1 - vp.sinP * 0.12);

  const baseShX = 0.405 * H * b.sh;
  const baseHipX = 0.225 * H * b.hip;
  const shX = baseShX * (0.14 + 0.86 * cosAbs);
  const hipX = baseHipX * (0.16 + 0.84 * cosAbs);
  const bD = 0.24 * H * b.bust;

  const j = [
    { id: 'pelvis', p: null, x: 0, y: vp.sinP * 0.12 * H, len: 0.44 * H * sc * pForeshorten, min: -40, max: 40, hit: 0.48 * H, drag: 1 },
    { id: 'lumbar', p: 'pelvis', at: 0, len: -0.27 * H * sc * pForeshorten, min: -22, max: 22, hit: 0.28 * H, drag: 1 },
    { id: 'abdomen', p: 'lumbar', at: 1, len: -0.28 * H * sc * pForeshorten, min: -22, max: 22, hit: 0.28 * H, drag: 1 },
    { id: 'thorax', p: 'abdomen', at: 1, len: -0.30 * H * sc * pForeshorten, min: -22, max: 22, hit: 0.30 * H, drag: 1 },
    { id: 'chest', p: 'thorax', at: 1, len: -0.70 * H * sc * pForeshorten, min: -26, max: 26, hit: 0.46 * H, drag: 1 },
    { id: 'neckBase', p: 'chest', at: 0.95, len: -0.07 * H * pForeshorten, min: -12, max: 12, hit: 0.16 * H, drag: 1 },
    { id: 'neckMid', p: 'neckBase', at: 1, len: -0.07 * H * pForeshorten, min: -12, max: 12, hit: 0.16 * H, drag: 1 },
    { id: 'neckUpper', p: 'neckMid', at: 1, len: -0.07 * H * pForeshorten, min: -12, max: 12, hit: 0.16 * H, drag: 1 },
    { id: 'head', p: 'neckUpper', at: 0.65, len: -0.82 * H * headPitchScale, min: -28, max: 28, hit: 0.52 * H, drag: 1 },

    // World-gravity hair chains anchored cleanly at the upper cranium/occiput so hair NEVER detaches on tilt or Yaw 90°/-180°
    { id: 'hairBack0', p: 'head', x: -0.15 * H * vp.sinY, at: 0.64, len: 0.62 * H * sc, sp: 1, k: 48, d: 8.2, g: 1.0 },
    { id: 'hairBack1', p: 'hairBack0', at: 1, len: 0.58 * H * sc, sp: 1, k: 40, d: 7.6, g: 1.0 },
    { id: 'hairBack2', p: 'hairBack1', at: 1, len: 0.58 * H * sc, sp: 1, k: 34, d: 7.0, g: 1.0 },
    { id: 'hairBack3', p: 'hairBack2', at: 1, len: 0.56 * H * sc, sp: 1, k: 28, d: 6.4, g: 1.0 },
    { id: 'hairBack4', p: 'hairBack3', at: 1, len: 0.54 * H * sc, sp: 1, k: 24, d: 5.8, g: 1.0 },

    { id: 'hairSide.L', p: 'head', x: lerp(-0.35 * H * cosSigned, 0.02 * H * vp.sideSign, sideBlend), at: 0.45, len: 0.86 * H * sc, sp: 1, k: 32, d: 6.2, g: 1.0 },
    { id: 'hairSideTip.L', p: 'hairSide.L', at: 1, len: 0.84 * H * sc, sp: 1, k: 24, d: 5.4, g: 1.0 },
    { id: 'hairSide.R', p: 'head', x: lerp(0.35 * H * cosSigned, 0.02 * H * vp.sideSign, sideBlend), at: 0.45, len: 0.86 * H * sc, sp: 1, k: 32, d: 6.2, g: 1.0 },
    { id: 'hairSideTip.R', p: 'hairSide.R', at: 1, len: 0.84 * H * sc, sp: 1, k: 24, d: 5.4, g: 1.0 },

    { id: 'ponytail0', p: 'head', x: vp.projectX(0.36 * H, -0.24 * H), at: 0.72, len: 0.58 * H * sc, sp: 1, k: 34, d: 6.4, g: 1.0 },
    { id: 'ponytail1', p: 'ponytail0', at: 1, len: 0.60 * H * sc, sp: 1, k: 26, d: 5.6, g: 1.0 },
    { id: 'ponytail2', p: 'ponytail1', at: 1, len: 0.56 * H * sc, sp: 1, k: 20, d: 5.0, g: 1.0 },

    { id: 'bangs', p: 'head', at: 0.55, len: 0.26 * H, sp: 1, k: 36, d: 6.4, g: 0.35 },

    // 2D Bust & Glute Springs
    { id: 'bust.L', p: 'chest', x: lerp(-baseShX * 0.40 * cosSigned, (0.18 * H + bD * 0.35) * vp.sideSign, sideBlend), at: 0.48, len: 0.14 * H, sp: 1, sp2D: 1, k: 46, d: 5.2, g: 0.28, hit: 0.22 * H },
    { id: 'nipple.L', p: 'bust.L', at: 1, len: 0.07 * H, sp: 1, sp2D: 1, k: 56, d: 4.6, g: 0.22 },
    { id: 'bust.R', p: 'chest', x: lerp(baseShX * 0.40 * cosSigned, (0.18 * H + bD * 0.35) * vp.sideSign, sideBlend), at: 0.48, len: 0.14 * H, sp: 1, sp2D: 1, k: 46, d: 5.2, g: 0.28, hit: 0.22 * H },
    { id: 'nipple.R', p: 'bust.R', at: 1, len: 0.07 * H, sp: 1, sp2D: 1, k: 56, d: 4.6, g: 0.22 },
    { id: 'butt.L', p: 'pelvis', x: lerp(-baseHipX * 0.88 * cosSigned, -0.34 * H * b.hip * vp.sideSign, sideBlend), at: 0.52, len: 0.20 * H, sp: 1, sp2D: 1, k: 48, d: 5.6, g: 0.24, hit: 0.28 * H },
    { id: 'butt.R', p: 'pelvis', x: lerp(baseHipX * 0.88 * cosSigned, -0.34 * H * b.hip * vp.sideSign, sideBlend), at: 0.52, len: 0.20 * H, sp: 1, sp2D: 1, k: 48, d: 5.6, g: 0.24, hit: 0.28 * H }
  ];

  // Smooth yaw-interpolated knee & elbow limits
  const kneeMin = lerp(-18, -4, sideBlend);
  const kneeMax = lerp(18, 142, sideBlend);
  const elbowMax = lerp(138, 8, sideBlend * 0.6);

  for (const s of ['L', 'R']) {
    const d = s === 'L' ? -1 : 1;
    // Smooth continuous lateral offset across Yaw -180..+180 (NO instant flip at 90°!)
    const dSmooth = d * cosSigned;
    const clavW = 0.12 * H;
    const armSideSign = vp.sideSign;

    j.push(
      { id: `clavicle.${s}`, p: 'chest', x: dSmooth * clavW, at: 0.86, rot: 0, len: 0.12 * H, min: -10, max: 10, hit: 0.16 * H, drag: 1 },
      { id: `shoulder.${s}`, p: `clavicle.${s}`, x: dSmooth * Math.max(0, baseShX - clavW) + sideBlend * d * 0.02 * H * armSideSign, y: 0.062 * H * (1 - sideBlend * 0.45), at: 0, rot: 0, len: 0.11 * H, min: -20, max: 20, hit: 0.18 * H, drag: 1 },
      { id: `upperArm.${s}`, p: `shoulder.${s}`, at: 0, rot: lerp(-dSmooth * 6.5, d * 3.5, sideBlend), len: 0.86 * H * sc * pForeshorten, min: -170, max: 170, hit: 0.26 * H, drag: 1 },
      { id: `elbow.${s}`, p: `upperArm.${s}`, at: 1, rot: lerp(dSmooth * 6.5, -6 * armSideSign, sideBlend), len: 0.78 * H * sc * pForeshorten, min: -140, max: 140, hit: 0.25 * H, drag: 1, sideMax: elbowMax },
      { id: `wrist.${s}`, p: `elbow.${s}`, at: 1, rot: 0, len: 0.08 * H, min: -60, max: 60, hit: 0.18 * H, drag: 1 },
      { id: `palm.${s}`, p: `wrist.${s}`, at: 1, rot: 0, len: 0.12 * H, min: -65, max: 65, hit: 0.32 * H, drag: 1 },
      { id: `thumb.${s}`, p: `palm.${s}`, x: -dSmooth * 0.028 * H, at: 0.35, rot: d * 28 * (cosSigned >= 0 ? 1 : -1), len: 0.095 * H, min: -65, max: 65, hit: 0.13 * H, drag: 1 },
      { id: `index.${s}`, p: `palm.${s}`, x: -dSmooth * 0.022 * H, at: 0.95, rot: d * 5 * (cosSigned >= 0 ? 1 : -1), len: 0.112 * H, min: -70, max: 70, hit: 0.12 * H, drag: 1 },
      { id: `middle.${s}`, p: `palm.${s}`, x: -dSmooth * 0.006 * H, at: 0.98, rot: d * 1.5 * (cosSigned >= 0 ? 1 : -1), len: 0.122 * H, min: -70, max: 70, hit: 0.12 * H, drag: 1 },
      { id: `ring.${s}`, p: `palm.${s}`, x: dSmooth * 0.010 * H, at: 0.96, rot: -d * 2 * (cosSigned >= 0 ? 1 : -1), len: 0.112 * H, min: -70, max: 70, hit: 0.12 * H, drag: 1 },
      { id: `pinky.${s}`, p: `palm.${s}`, x: dSmooth * 0.024 * H, at: 0.92, rot: -d * 6 * (cosSigned >= 0 ? 1 : -1), len: 0.092 * H, min: -70, max: 70, hit: 0.12 * H, drag: 1 },

      { id: `hipJoint.${s}`, p: 'pelvis', x: dSmooth * baseHipX, at: 0.55, rot: 0, len: 0.08 * H, min: -20, max: 20, hit: 0.18 * H, drag: 1 },
      { id: `thigh.${s}`, p: `hipJoint.${s}`, at: 0, rot: lerp(-dSmooth * 1.4, d * 3, sideBlend), len: 1.38 * H * sc * legPitchScale, min: -125, max: 125, hit: 0.35 * H, drag: 1 },
      { id: `knee.${s}`, p: `thigh.${s}`, at: 1, rot: lerp(dSmooth * 1.4, 4, sideBlend), len: 1.32 * H * sc * legPitchScale, min: kneeMin, max: kneeMax, hit: 0.28 * H, drag: 1 },
      { id: `ankle.${s}`, p: `knee.${s}`, at: 1, rot: 0, len: 0.08 * H, min: -42, max: 42, hit: 0.18 * H, drag: 1 },
      { id: `foot.${s}`, p: `ankle.${s}`, at: 1, rot: 0, len: 0.16 * H, min: -48, max: 55, hit: 0.32 * H, drag: 1 },
      { id: `toe.${s}`, p: `foot.${s}`, at: 1, rot: 0, len: 0.08 * H, min: -35, max: 35, hit: 0.16 * H, drag: 1 }
    );
  }

  char._skelCache = j;
  char._skelKey = key;
  return j;
}

/**
 * Compute world bone transforms for one simulation step, smoothly blending 2.5D yaw/pitch,
 * user pose overrides, active action overrides, hand poses, springs, and foot pinning.
 */
export function solveSkeleton(char, dt, tracking = true) {
  const pulse = 1.55 + char.react.pulse * 1.4 + (char.arousal / 100) * 0.95;
  const br = char.mot ? Math.sin(char.t * pulse) : 0;
  const sw = char.mot ? Math.sin(char.t * 1.05) * 2.5 : 0;

  const vp = computeViewProjection(char.yaw + (char.actionState?.yawOffset || 0), char.pitch + (char.actionState?.pitchOffset || 0));
  char.viewProj = vp;
  char.view = vp.mode;

  const defs = getSkeletonDefs(char);
  const pose = POSES[char.pose] || {};
  const uo = char.uo;
  const ao = char.actionOverrides || {};
  const suppressManual = !!char.actionState && !char.actionState.preserveManualPose;
  const snap = char.lastYaw !== null && Math.abs(dAng(char.lastYaw, vp.yaw)) > 75;
  char.lastYaw = vp.yaw;

  const k = snap ? 1 : clamp(dt * 13, 0, 1);
  const out = {};
  let gY = -Infinity;

  const sideBlend = vp.absSin;
  const pk = (o, key, fb) => {
    if (!o) return fb;
    const base = o[key] !== undefined ? o[key] : fb;
    if (o.side && o.side[key] !== undefined) {
      return lerp(base, o.side[key], sideBlend);
    }
    return base;
  };

  const fl = char.react.flinch;
  const trX = tracking ? char.gaze.x : 0;
  const trY = tracking ? char.gaze.y : 0;

  const handPoseL = HAND_POSES[char.actionState?.handPoseL || char.handPoseL || 'relaxed'] || HAND_POSES.relaxed;
  const handPoseR = HAND_POSES[char.actionState?.handPoseR || char.handPoseR || 'relaxed'] || HAND_POSES.relaxed;

  const fingerMap = {};
  for (const fn of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
    fingerMap[`${fn}.L`] = handPoseL[fn];
    fingerMap[`${fn}.R`] = handPoseR[fn];
  }

  // Real-time locomotion & stance blend (walk stride, jump air-tuck, crouch) when no scripted action is playing
  const loco = !char.actionState && char.loco ? char.loco : null;
  const locoW = loco ? clamp(loco.walkWeight || 0, 0, 1) : 0;
  const locoSin = loco ? Math.sin(loco.walkPhase || 0) : 0;
  const locoJump = loco ? clamp((loco.jumpY || 0) / 70, 0, 1) : 0;
  const locoCrouch = loco ? clamp(loco.crouch || 0, 0, 1) : 0;
  const locoH = char.getEffectiveBody().H;
  const faceSign = vp.sinY >= 0 ? -1 : 1;

  for (const d of defs) {
    const pb = pose[d.id];
    const u = suppressManual ? null : uo[d.id];
    const a = ao[d.id];
    let bRot = pk(pb, 'rot', pk(d, 'rot', 0));

    // Smoothly flip left/right pose symmetry toward back view
    if (vp.cosY < -0.25 && !pb?.side && (d.id.endsWith('.L') || d.id.endsWith('.R'))) {
      bRot = lerp(bRot, -bRot, vp.backVisibility);
    }

    if (d.id === 'chest') bRot += fl * 2.6 + (tracking ? trX * 1.5 : 0);
    if (d.id === 'neckUpper') bRot += tracking ? trX * 2.2 : 0;
    if (d.id === 'head') bRot += -fl * 3.4 + (tracking ? trX * 4.5 : 0);
    if (d.id === 'upperArm.L') bRot -= fl * 3.8;
    if (d.id === 'upperArm.R') bRot += fl * 3.8;

    let locoRot = 0;
    let locoY = 0;
    if (loco) {
      if (!d.p) {
        locoY = locoCrouch * 0.42 * locoH - (loco.jumpY || 0) - Math.abs(locoSin) * 0.055 * locoH * locoW;
      } else if (d.id === 'thorax') {
        locoRot = faceSign * (locoW * 4.5 + locoCrouch * 8 - locoJump * 4);
      } else if (d.id === 'thigh.L') {
        locoRot = locoSin * 24 * locoW + locoJump * 16 + locoCrouch * 18;
      } else if (d.id === 'thigh.R') {
        locoRot = -locoSin * 24 * locoW - locoJump * 16 - locoCrouch * 18;
      } else if (d.id === 'knee.L') {
        locoRot = Math.max(0, locoSin) * 28 * locoW + locoJump * 32 + locoCrouch * 14;
      } else if (d.id === 'knee.R') {
        locoRot = Math.max(0, -locoSin) * 28 * locoW + locoJump * 32 + locoCrouch * 14;
      } else if (d.id === 'upperArm.L') {
        locoRot = -locoSin * 18 * locoW + locoJump * 28 + locoCrouch * 8;
      } else if (d.id === 'upperArm.R') {
        locoRot = locoSin * 18 * locoW - locoJump * 28 - locoCrouch * 8;
      } else if (d.id === 'elbow.L') {
        locoRot = -locoW * 12 - locoJump * 16;
      } else if (d.id === 'elbow.R') {
        locoRot = locoW * 12 + locoJump * 16;
      }
    }

    const tx = pk(d, 'x', 0) + pk(pb, 'x', 0) + (u?.x || 0) + (a?.x || 0);
    const ty = pk(d, 'y', 0) + pk(pb, 'y', 0) + (u?.y || 0) + (a?.y || 0) + locoY + (d.id === 'chest' ? -br * 1.0 - fl * 1.5 + (tracking ? trY * 1.2 : 0) : 0);

    let lenScale = pk(pb, 'len', 1);
    if (typeof lenScale !== 'number' || lenScale >= 3) lenScale = 1;
    const fPose = fingerMap[d.id];
    if (fPose) lenScale *= fPose.len;
    if (a?.lenScale) lenScale *= a.lenScale;
    const len = d.len * lenScale;

    const brA = d.id === 'upperArm.L' ? Math.sin(char.t * pulse - 0.45) * 0.9 : d.id === 'upperArm.R' ? -Math.sin(char.t * pulse - 0.45) * 0.9 : 0;
    const min = a?.ignoreLimits ? -175 : pk(d, 'min', d.min ?? -170);
    const max = a?.ignoreLimits ? 175 : pk(d, 'max', d.max ?? 170);

    const fingerRotOffset = fPose ? (fPose.rot * (d.id.endsWith('.L') ? -1 : 1) - d.rot) : 0;
    const userRot = u?.rot !== undefined ? u.rot : 0;
    const actRot = a?.rot !== undefined ? a.rot : 0;
    const trot = clamp(bRot + brA + locoRot + fingerRotOffset + userRot + actRot, min, max);

    let stL = char.rigL.get(d.id);
    if (!stL || snap) {
      stL = { x: tx, y: ty, rot: trot, len };
      char.rigL.set(d.id, stL);
    } else {
      const rate = a ? clamp(dt * 24, 0, 1) : k;
      stL.x = lerp(stL.x, tx, rate);
      stL.y = lerp(stL.y, ty, rate);
      stL.len = lerp(stL.len, len, rate);
      const e = Math.abs(dAng(stL.rot, trot));
      stL.rot = e < 1e-3 ? trot : lerpA(stL.rot, trot, rate);
    }

    let wx = stL.x;
    let wy = stL.y;
    let pRot = 0;
    if (d.p && out[d.p]) {
      const p = out[d.p];
      const ly = (d.at ?? 1) * p.len + stL.y;
      wx = p.wx + stL.x * p.c - ly * p.s;
      wy = p.wy + stL.x * p.s + ly * p.c;
      pRot = p.wrot;
    } else if (!d.p) {
      wx += char.x + (char.actionState?.xOffset || 0);
      wy += char.y + (char.actionState?.yOffset || 0);
    }

    let spA = 0;
    let spY = 0;
    if (d.sp) {
      let sp = char.rigS.get(d.id);
      if (!sp || snap) {
        sp = { a: 0, v: 0, y: 0, vy: 0, px: wx, py: wy, fax: 0, fay: 0 };
        char.rigS.set(d.id, sp);
      } else {
        stepBoneSpring(sp, d, wx, wy, pRot, stL.rot, dt, char.t, char.mot, br);
      }
      spA = sp.a;
      spY = sp.y;
    }

    const wrot = pRot + (stL.rot + spA) * D2R;
    const c = Math.cos(wrot);
    const s = Math.sin(wrot);
    const b = (out[d.id] = {
      id: d.id,
      p: d.p,
      wx,
      wy,
      ex: wx - stL.len * s,
      ey: wy + stL.len * c,
      wrot,
      pRot,
      c,
      s,
      len: stL.len,
      bRot,
      min,
      max,
      sp: !!d.sp,
      drag: !!d.drag,
      hit: d.hit || 0,
      spA,
      spY
    });
    if (!d.id.startsWith('hair') && !d.id.startsWith('ponytail')) gY = Math.max(gY, wy, b.ey);
  }

  if (char.footPin) {
    for (const s of ['L', 'R']) {
      const an = out[`ankle.${s}`];
      const th = out[`thigh.${s}`];
      const kn = out[`knee.${s}`];
      if (!char.pinnedFeet[s]) char.pinnedFeet[s] = [an.ex, an.ey];
      const target = char.pinnedFeet[s];
      const bd = (vp.mode === 'side' ? vp.sideSign : s === 'L' ? -1 : 1) * (s === 'L' ? char.flipIK.legL : char.flipIK.legR);
      const ik = ik2(th, kn, th.len, kn.len, target[0], target[1], bd, kn.min, kn.max);
      char.uo[`thigh.${s}`] = { ...char.uo[`thigh.${s}`], rot: ik.u };
      char.uo[`knee.${s}`] = { ...char.uo[`knee.${s}`], rot: ik.l };
      for (const bid of [`thigh.${s}`, `knee.${s}`, `ankle.${s}`, `foot.${s}`, `toe.${s}`]) {
        const def = defs.find(x => x.id === bid);
        const pb = pose[bid];
        const u = char.uo[bid];
        const p = out[def.p];
        const bRot = pk(pb, 'rot', pk(def, 'rot', 0));
        const bMin = pk(def, 'min', def.min);
        const bMax = pk(def, 'max', def.max);
        const rot = u?.rot !== undefined ? clamp(bRot + u.rot, bMin, bMax) : bRot;
        const ly = (def.at ?? 1) * p.len;
        const nwx = p.wx - ly * p.s;
        const nwy = p.wy + ly * p.c;
        const nwrot = p.wrot + rot * D2R;
        const nc = Math.cos(nwrot);
        const ns = Math.sin(nwrot);
        const ob = out[bid];
        ob.wx = nwx;
        ob.wy = nwy;
        ob.wrot = nwrot;
        ob.pRot = p.wrot;
        ob.c = nc;
        ob.s = ns;
        ob.ex = nwx - ob.len * ns;
        ob.ey = nwy + ob.len * nc;
        gY = Math.max(gY, ob.wy, ob.ey);
      }
    }
  } else {
    char.pinnedFeet = { L: null, R: null };
  }

  char.bones = out;
  char.groundY = gY + (char.loco?.jumpY || 0);
  return { breath: br, sway: sw, pulse, handPoseL, handPoseR, viewProj: vp };
}
