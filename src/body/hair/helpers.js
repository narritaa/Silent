import { lerp, sCR, smP, stk, tap, toW } from '../../core/math.js';

/**
 * Shared Catmull-Rom world-gravity back-hair lock renderer with deeper multi-lock strands,
 * rounded cranium crown anchor (zero detachment on tilt or Yaw 90°/-180°), and bright rim light.
 */
export function renderBackHairChain(ctx, char, pal, rc, lwScale, { maxIdx = 5, widthScale = 1, numLocks = 5, dropLen = 11, flareScale = 0.32 } = {}) {
  const B = char.bones;
  const H = char.getEffectiveBody().H;
  const vp = char.viewProj;
  const hb0 = B.hairBack0, hb1 = B.hairBack1, hb2 = B.hairBack2, hb3 = B.hairBack3, hb4 = B.hairBack4;
  if (!hb0) return;

  const crownAnchor = B.head ? toW(B.head, -0.06 * H * vp.sinY, -0.78 * H) : [hb0.wx, hb0.wy - 0.25 * H];
  const chain = [
    crownAnchor,
    [hb0.wx, hb0.wy],
    [hb1.wx, hb1.wy],
    [hb2.wx, hb2.wy],
    [hb3.wx, hb3.wy],
    [hb4.wx, hb4.wy],
    [hb4.ex, hb4.ey]
  ];
  const sub = chain.slice(0, Math.max(3, maxIdx + 2));
  const sp = sCR(sub, 0, 10, 0.45);
  const L = [];
  const R = [];
  const baseW = lerp(0.35 * H, 0.23 * H, vp.absSin) * widthScale;

  for (let i = 0; i < sp.length; i++) {
    const t = i / (sp.length - 1);
    const a = sp[Math.max(0, i - 1)];
    const b = sp[Math.min(sp.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const ln = Math.hypot(dx, dy) || 1;
    const nx = -dy / ln;
    const ny = dx / ln;
    const crownTaper = t < 0.14 ? lerp(0.62, 1, t / 0.14) : 1;
    const w = baseW * crownTaper * (1 + Math.sin(t * Math.PI * 0.85) * flareScale + t * flareScale * 0.42);
    L.push([sp[i][0] + nx * w, sp[i][1] + ny * w]);
    R.push([sp[i][0] - nx * w, sp[i][1] - ny * w]);
  }

  const lockPts = [];
  for (let li = 0; li <= numLocks * 2; li++) {
    const u = li / (numLocks * 2);
    const bx = lerp(L[L.length - 1][0], R[R.length - 1][0], u);
    const by = lerp(L[L.length - 1][1], R[R.length - 1][1], u);
    const drop = li % 2 === 1 ? dropLen * (0.85 + Math.sin(u * Math.PI) * 0.45) : -1.5;
    lockPts.push([bx, by + drop]);
  }
  const poly = [...L, ...lockPts, ...R.slice().reverse()];
  const isBackVis = vp.backVisibility > 0.5;

  ctx.save();
  smP(ctx, poly, 1);
  const g = ctx.createLinearGradient(sp[0][0], sp[0][1] - 15, sp[sp.length - 1][0], sp[sp.length - 1][1]);
  if (isBackVis) {
    g.addColorStop(0, pal.hairD);
    g.addColorStop(0.28, pal.hair);
    g.addColorStop(0.66, pal.hairM);
    g.addColorStop(1, pal.hairD);
  } else {
    g.addColorStop(0, pal.hairD);
    g.addColorStop(0.45, pal.hairB);
    g.addColorStop(1, '#140810');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();

  // Deeper multi-lock strand crevices + lit mid-strands
  for (const [f, isLit] of [[-0.72, false], [-0.48, true], [-0.22, false], [0.06, true], [0.34, false], [0.60, true], [0.78, false]]) {
    const strand = sp.map((pt, idx) => [lerp(L[idx][0], R[idx][0], 0.5 + f * 0.46), pt[1]]);
    stk(ctx, strand, isLit ? pal.hairM : pal.hairD, isLit ? 1.8 : 2.3, isBackVis ? (isLit ? 0.36 : 0.48) : (isLit ? 0.22 : 0.68), 's');
  }

  if (isBackVis) {
    // Jagged angel-ring highlight ribbon across upper back hair
    const hY = lerp(sp[0][1], sp[sp.length - 1][1], 0.23);
    const centerX = (L[1][0] + R[1][0]) * 0.5;
    ctx.save();
    ctx.translate(centerX, hY + 55);
    ctx.scale(baseW / 68, 0.92);
    drawBangHighlight(ctx, rc, 0.95);
    ctx.restore();
  } else {
    // Soft inner shadow layer behind ears/neck so head & torso pop cleanly forward
    const shG = ctx.createLinearGradient(sp[0][0], sp[0][1], sp[0][0], sp[0][1] + H * 0.45);
    shG.addColorStop(0, 'rgba(14,5,14,0.62)');
    shG.addColorStop(0.55, 'rgba(18,7,18,0.38)');
    shG.addColorStop(1, 'rgba(18,7,18,0.12)');
    ctx.fillStyle = shG;
    ctx.fillRect(sp[0][0] - baseW * 1.3, sp[0][1] - 10, baseW * 2.6, H * 1.15);
  }

  // Bright rim highlight along right edge + subtle counter rim on left
  tap(ctx, R, 3.8, `rgba(${rc.col},${0.78 * rc.alpha})`, 's');
  tap(ctx, L, 1.8, `rgba(${rc.col},${0.26 * rc.alpha})`, 's');
  ctx.restore();

  stk(ctx, L, pal.hairL, 1.7 * lwScale, 1, 'b');
  stk(ctx, R, pal.hairLSoft, 1.4 * lwScale, 1, 'b');
  stk(ctx, lockPts, pal.hairL, 1.3 * lwScale, 1, 's');
}

/**
 * Delicate glossy anime hair sheen (soft curved translucent highlight arcs, never a white headband).
 */
export function drawBangHighlight(ctx, rc, alphaMul = 1) {
  ctx.save();
  const baseAl = 0.36 * rc.alpha * alphaMul;
  const curves = [
    [-68, -42, -34, -56, -8, -58],
    [4, -59, 32, -57, 66, -42]
  ];
  for (const [x0, y0, cx, cy, x1, y1] of curves) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,248,236,0)');
    g.addColorStop(0.4, `rgba(255,250,242,${baseAl})`);
    g.addColorStop(0.65, `rgba(255,252,246,${baseAl * 1.15})`);
    g.addColorStop(1, 'rgba(255,248,236,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255,255,255,${baseAl * 0.7})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0 + 8, y0 - 2);
    ctx.quadraticCurveTo(cx, cy - 2, x1 - 8, y1 - 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw a layered anime side strand with inner shadow lock, lit primary lock,
 * delicate framing cheek wisp, and crisp cel highlight streak.
 */
export function drawLayeredSideStrand(ctx, pal, lwScale, {
  side = -1,
  sw = 0,
  outerPts,
  innerPts,
  wispPts,
  isLitSide = false
}) {
  // 1. Soft inner shadow strand behind ear/cheek
  if (innerPts) {
    ctx.beginPath();
    ctx.moveTo(innerPts[0][0], innerPts[0][1]);
    ctx.bezierCurveTo(innerPts[1][0], innerPts[1][1], innerPts[2][0], innerPts[2][1], innerPts[3][0], innerPts[3][1]);
    ctx.bezierCurveTo(innerPts[4][0], innerPts[4][1], innerPts[5][0], innerPts[5][1], innerPts[6][0], innerPts[6][1]);
    ctx.closePath();
    ctx.fillStyle = pal.hairD;
    ctx.fill();
  }

  // 2. Primary sculpted lock with 2-tone gradient & crisp ink outline
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(outerPts[0][0], outerPts[0][1]);
  ctx.bezierCurveTo(outerPts[1][0], outerPts[1][1], outerPts[2][0], outerPts[2][1], outerPts[3][0], outerPts[3][1]);
  ctx.bezierCurveTo(outerPts[4][0], outerPts[4][1], outerPts[5][0], outerPts[5][1], outerPts[6][0], outerPts[6][1]);
  ctx.closePath();
  const lg = ctx.createLinearGradient(outerPts[0][0], outerPts[0][1], outerPts[3][0], outerPts[3][1]);
  lg.addColorStop(0, isLitSide ? pal.hair : pal.hairD);
  lg.addColorStop(0.55, isLitSide ? pal.hairM : pal.hair);
  lg.addColorStop(1, pal.hairD);
  ctx.fillStyle = lg;
  ctx.fill();
  ctx.clip();

  // Bright vertical sheen streak along the lock curve
  ctx.strokeStyle = isLitSide ? 'rgba(255,248,238,0.28)' : 'rgba(255,248,238,0.14)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lerp(outerPts[0][0], outerPts[6][0], 0.35), outerPts[0][1] + 6);
  ctx.quadraticCurveTo(lerp(outerPts[1][0], outerPts[5][0], 0.35), outerPts[1][1] + 10, lerp(outerPts[2][0], outerPts[4][0], 0.45), outerPts[3][1] - 10);
  ctx.stroke();
  ctx.restore();

  // Outer silhouette ink
  ctx.beginPath();
  ctx.moveTo(outerPts[0][0], outerPts[0][1]);
  ctx.bezierCurveTo(outerPts[1][0], outerPts[1][1], outerPts[2][0], outerPts[2][1], outerPts[3][0], outerPts[3][1]);
  ctx.strokeStyle = isLitSide ? pal.hairLSoft : pal.hairL;
  ctx.lineWidth = 1.35 * lwScale;
  ctx.lineCap = 'round';
  ctx.stroke();

  // 3. Delicate framing cheek wisp
  if (wispPts) {
    ctx.beginPath();
    ctx.moveTo(wispPts[0][0], wispPts[0][1]);
    ctx.quadraticCurveTo(wispPts[1][0], wispPts[1][1], wispPts[2][0] + sw * 0.14, wispPts[2][1]);
    ctx.quadraticCurveTo(wispPts[3][0], wispPts[3][1], wispPts[4][0], wispPts[4][1]);
    ctx.closePath();
    ctx.fillStyle = isLitSide ? pal.hairM : pal.hair;
    ctx.fill();
    ctx.strokeStyle = isLitSide ? pal.hairLSoft : pal.hairL;
    ctx.lineWidth = 0.85 * lwScale;
    ctx.stroke();
  }
}
