import { R2D, clamp, dAng, lerp } from '../core/math.js';

export const IK = {
  'palm.L': { u: 'upperArm.L', l: 'elbow.L', b: -1 },
  'wrist.L': { u: 'upperArm.L', l: 'elbow.L', b: -1 },
  'palm.R': { u: 'upperArm.R', l: 'elbow.R', b: 1 },
  'wrist.R': { u: 'upperArm.R', l: 'elbow.R', b: 1 },
  'foot.L': { u: 'thigh.L', l: 'knee.L', b: -1 },
  'ankle.L': { u: 'thigh.L', l: 'knee.L', b: -1 },
  'foot.R': { u: 'thigh.R', l: 'knee.R', b: 1 },
  'ankle.R': { u: 'thigh.R', l: 'knee.R', b: 1 }
};

/**
 * Analytical 2-Bone IK with soft-extension damping near full reach so limbs never snap or jitter.
 */
export function ik2(up, el, L1, L2, tx, ty, bd, elMin, elMax) {
  const dx = tx - up.wx;
  const dy = ty - up.wy;
  const rawD = Math.hypot(dx, dy);
  const maxReach = L1 + L2;
  const minReach = Math.abs(L1 - L2) + 1e-3;

  // Soft-knee / soft-elbow damping in the last 6% of extension
  const softStart = maxReach * 0.94;
  let d = rawD;
  if (d > softStart) {
    const excess = (d - softStart) / Math.max(1e-3, maxReach * 0.25);
    d = softStart + (maxReach - 1e-3 - softStart) * (1 - Math.exp(-excess * 1.8));
  }
  d = clamp(d, minReach, maxReach - 1e-3);

  const tA = Math.atan2(-dx, dy);
  const aA = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const aB = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  const uDeg = clamp((tA - bd * aA - up.pRot) * R2D, up.min, up.max);
  const lDeg = clamp(bd * (Math.PI - aB) * R2D, elMin ?? el.min, elMax ?? el.max);
  return { u: dAng(up.bRot, uDeg), l: dAng(el.bRot, lDeg) };
}

/**
 * Coordinated arm reach solver (clavicle + shoulder + upperArm + elbow) for punches, waves, and pats.
 */
export function solveArmReach(bones, side, targetWorld, bendSign = null, weight = 1) {
  const s = side === 'L' ? 'L' : 'R';
  const d = s === 'L' ? -1 : 1;
  const up = bones[`upperArm.${s}`];
  const el = bones[`elbow.${s}`];
  const cl = bones[`clavicle.${s}`];
  const sh = bones[`shoulder.${s}`];
  if (!up || !el) return {};

  const bd = bendSign !== null ? bendSign : d;
  const res = ik2(up, el, up.len, el.len, targetWorld[0], targetWorld[1], bd, el.min, el.max);

  const dx = targetWorld[0] - up.wx;
  const dy = targetWorld[1] - up.wy;
  const dist = Math.hypot(dx, dy);
  const stretch = clamp((dist - (up.len + el.len) * 0.72) / (up.len * 0.6), 0, 1);

  const clavRot = cl ? clamp(d * -stretch * 12 * weight + clamp(-dy * 0.08, -8, 8) * d, cl.min, cl.max) : 0;
  const shRot = sh ? clamp(d * -stretch * 14 * weight, sh.min, sh.max) : 0;

  return {
    [`clavicle.${s}`]: { rot: lerp(0, clavRot, weight) },
    [`shoulder.${s}`]: { rot: lerp(0, shRot, weight) },
    [`upperArm.${s}`]: { rot: res.u * weight },
    [`elbow.${s}`]: { rot: res.l * weight }
  };
}

/**
 * Hand & finger pose definitions. Lengths shrink slightly when curled into a fist.
 */
export const HAND_POSES = {
  relaxed: {
    thumb: { rot: 26, len: 1 },
    index: { rot: 5, len: 1 },
    middle: { rot: 1.5, len: 1 },
    ring: { rot: -2, len: 1 },
    pinky: { rot: -6, len: 1 },
    fistFactor: 0
  },
  open: {
    thumb: { rot: 38, len: 1.02 },
    index: { rot: 14, len: 1.02 },
    middle: { rot: 4, len: 1.02 },
    ring: { rot: -6, len: 1.02 },
    pinky: { rot: -16, len: 1.02 },
    fistFactor: 0
  },
  wave: {
    thumb: { rot: 34, len: 1.02 },
    index: { rot: 10, len: 1.02 },
    middle: { rot: 2, len: 1.02 },
    ring: { rot: -5, len: 1.02 },
    pinky: { rot: -12, len: 1.02 },
    fistFactor: 0
  },
  fist: {
    thumb: { rot: -28, len: 0.45 },
    index: { rot: -8, len: 0.28 },
    middle: { rot: -2, len: 0.28 },
    ring: { rot: 4, len: 0.28 },
    pinky: { rot: 10, len: 0.28 },
    fistFactor: 1
  },
  point: {
    thumb: { rot: -14, len: 0.55 },
    index: { rot: 2, len: 1.05 },
    middle: { rot: -4, len: 0.34 },
    ring: { rot: 2, len: 0.34 },
    pinky: { rot: 6, len: 0.34 },
    fistFactor: 0.35
  },
  peace: {
    thumb: { rot: -16, len: 0.52 },
    index: { rot: 14, len: 1.04 },
    middle: { rot: -12, len: 1.04 },
    ring: { rot: 4, len: 0.32 },
    pinky: { rot: 8, len: 0.32 },
    fistFactor: 0.2
  }
};
