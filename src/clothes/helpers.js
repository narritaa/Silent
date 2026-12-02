import { clamp, lerp } from '../core/math.js';

/**
 * Sample left/right torso contour edges from t0 to t1 with outward expansion and bust fit.
 */
export function wrapTorso(char, t0, t1, expand = 1.6, bustFit = 0) {
  const { torsoL, torsoR, sampleSide } = char.contour;
  const H = char.getEffectiveBody().H;
  const bust = char.getEffectiveBody().bust;
  const vp = char.viewProj;
  const sideScale = 1 - vp.absSin * 0.65;
  const L = [];
  const R = [];
  for (let i = 0; i <= 10; i++) {
    const t = lerp(t0, t1, i / 10);
    const a = sampleSide(torsoL, t);
    const b = sampleSide(torsoR, t);
    const exB = bustFit && vp.absSin < 0.7 ? Math.sin(clamp((t - 0.22) / 0.32, 0, 1) * Math.PI) * bust * 0.032 * H * sideScale : 0;
    L.push([a[0] - expand - exB, a[1]]);
    R.push([b[0] + expand + exB, b[1]]);
  }
  return { L, R };
}

/**
 * Shared torso top base renderer used by evening_slip, satin_cami, halter_knit, etc.
 */
export function drawTorsoTopBase(ctx, char, pal, lwScale, opts = {}) {
  const { t0 = 0.22, t1 = 0.65, expand = 2.5, style = 'evening_slip' } = opts;
  const { lm, H } = char.anat;
  const vp = char.viewProj;
  const isBack = vp.backVisibility > 0.55;
  const isSide = vp.profileBlend > 0.55;
  const op = char.topOp;
  const eO = clamp(op + 0.14, 0, 1);
  const w = wrapTorso(char, t0, t1, expand, 1);
  const hM = [(w.L[10][0] + w.R[10][0]) * 0.5, (w.L[10][1] + w.R[10][1]) * 0.5 + 3];

  let poly;
  if (style === 'halter_knit') {
    const sn = lm['neck.sternalNotch'];
    poly = isSide
      ? [[sn.x, sn.y + 2], ...w.L.slice(1), w.R[10], ...w.R.slice(1).reverse()]
      : [[sn.x - 10, sn.y + 2], ...w.L.slice(1), hM, ...w.R.slice(1).reverse(), [sn.x + 10, sn.y + 2]];
  } else if (isBack) {
    const backNeck = [(w.L[0][0] + w.R[0][0]) * 0.5, w.L[0][1] + 4];
    poly = [...w.L, hM, ...w.R.slice().reverse(), backNeck];
  } else {
    const nP = isSide ? [] : [[lm['bust.R'].x, lm['bust.R'].y - 10], [lm.cleavage.x, lm.cleavage.y + 2], [lm['bust.L'].x, lm['bust.L'].y - 10]];
    poly = [...w.L, hM, ...w.R.slice().reverse(), ...nP];
  }

  return { w, hM, poly, op, eO, H, vp };
}
