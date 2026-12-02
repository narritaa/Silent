export const D2R = Math.PI / 180;
export const R2D = 180 / Math.PI;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
};
export const dAng = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
export const lerpA = (a, b, t) => a + dAng(a, b) * t;

/** Transform bone-local (lx, ly) into world coordinates. */
export const toW = (b, lx, ly) => [b.wx + lx * b.c - ly * b.s, b.wy + lx * b.s + ly * b.c];

/** Inverse transform world (wx, wy) into bone-local coordinates. */
export const fromW = (b, wx, wy) => {
  const dx = wx - b.wx;
  const dy = wy - b.wy;
  return [dx * b.c + dy * b.s, -dx * b.s + dy * b.c];
};

export const PROF = {
  s: t => Math.pow(Math.sin(t * Math.PI), 0.62),
  b: t => 0.32 + 0.68 * Math.sin(t * Math.PI),
  st: t => Math.pow(1 - t, 0.88) * (0.20 + 0.80 * Math.min(1, t * 8))
};

export const sCub = (p, st = 14) => {
  const o = [];
  for (let i = 0; i + 3 < p.length; i += 3) {
    const [a, b, c, d] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
    for (let s = i ? 1 : 0; s <= st; s++) {
      const t = s / st;
      const m = 1 - t;
      o.push([
        m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * d[0],
        m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * d[1]
      ]);
    }
  }
  return o;
};

export const sCR = (p, cl = 0, st = 10, ten = 0.40) => {
  const n = p.length;
  if (n < 2) return p.slice();
  const o = [];
  const sg = cl ? n : n - 1;
  const k = ten / 3;
  for (let i = 0; i < sg; i++) {
    const p0 = p[cl ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[cl ? (i + 2) % n : Math.min(n - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) * k;
    const c1y = p1[1] + (p2[1] - p0[1]) * k;
    const c2x = p2[0] - (p3[0] - p1[0]) * k;
    const c2y = p2[1] - (p3[1] - p1[1]) * k;
    for (let s = i ? 1 : 0; s <= st; s++) {
      const t = s / st;
      const m = 1 - t;
      o.push([
        m * m * m * p1[0] + 3 * m * m * t * c1x + 3 * m * t * t * c2x + t * t * t * p2[0],
        m * m * m * p1[1] + 3 * m * m * t * c1y + 3 * m * t * t * c2y + t * t * t * p2[1]
      ]);
    }
  }
  return o;
};

export const tap = (ctx, pts, mw, col, pr = 's', al = 1) => {
  if (!pts || pts.length < 2) return;
  const fn = PROF[pr] || PROF.s;
  const L = [];
  const R = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const ln = Math.hypot(dx, dy) || 1;
    const nx = -dy / ln;
    const ny = dx / ln;
    const w = fn(i / (n - 1)) * mw * 0.5;
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  ctx.save();
  ctx.globalAlpha *= al;
  ctx.beginPath();
  ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
};

export const smP = (ctx, p, cl = 0, ten = 0.40) => {
  const n = p.length;
  if (n < 2) return;
  const k = ten / 3;
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (cl ? n : n - 1); i++) {
    const p0 = p[cl ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[cl ? (i + 2) % n : Math.min(n - 1, i + 2)];
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
      p2[0],
      p2[1]
    );
  }
  if (cl) ctx.closePath();
};

export const stk = (ctx, p, c, w, al = 1, pr = 'b') => {
  if (pr) {
    tap(ctx, sCR(p, 0, 10), w, c, pr, al);
    return;
  }
  ctx.save();
  ctx.globalAlpha *= al;
  smP(ctx, p, 0);
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
};

export const buildLimbContour = (stations, pad = 0) => {
  const L = [];
  const R = [];
  const n = stations.length;
  for (let i = 0; i < n; i++) {
    const prev = stations[Math.max(0, i - 1)].pt;
    const curr = stations[i].pt;
    const next = stations[Math.min(n - 1, i + 1)].pt;
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const ln = Math.hypot(dx, dy) || 1;
    let nx = -dy / ln;
    let ny = dx / ln;

    // Bevel miter scale when segment bends sharply so inner edge never kinks or inverts
    let miter = 1;
    if (i > 0 && i < n - 1) {
      const v1x = curr[0] - prev[0], v1y = curr[1] - prev[1], l1 = Math.hypot(v1x, v1y) || 1;
      const v2x = next[0] - curr[0], v2y = next[1] - curr[1], l2 = Math.hypot(v2x, v2y) || 1;
      const dot = (v1x / l1) * (v2x / l2) + (v1y / l1) * (v2y / l2);
      if (dot < 0.35) {
        miter = clamp(0.74 + (dot + 1) * 0.19, 0.72, 1);
      }
    }

    const s = stations[i];
    L.push([curr[0] + nx * (s.rL + pad) * miter, curr[1] + ny * (s.rL + pad) * miter]);
    R.push([curr[0] - nx * (s.rR + pad) * miter, curr[1] - ny * (s.rR + pad) * miter]);
  }
  const sL = sCR(L, 0, 8, 0.42);
  const sR = sCR(R, 0, 8, 0.42);
  return { L: sL, R: sR, poly: [...sL, ...sR.slice().reverse()] };
};

export const jCrease = (ctx, a, j, b, rj, col, lw = 1.0) => {
  const v1x = a[0] - j[0];
  const v1y = a[1] - j[1];
  const l1 = Math.hypot(v1x, v1y) || 1;
  const v2x = b[0] - j[0];
  const v2y = b[1] - j[1];
  const l2 = Math.hypot(v2x, v2y) || 1;
  const u1x = v1x / l1;
  const u1y = v1y / l1;
  const u2x = v2x / l2;
  const u2y = v2y / l2;
  const dot = u1x * u2x + u1y * u2y;
  if (dot < -0.82) return;
  const bx = u1x + u2x;
  const by = u1y + u2y;
  const bl = Math.hypot(bx, by) || 1;
  const d = Math.min(rj * 1.05, rj / Math.max(0.58, Math.sqrt((1 - dot) * 0.5)));
  const ix = j[0] + (bx / bl) * d;
  const iy = j[1] + (by / bl) * d;
  stk(ctx, [[ix, iy], [ix - (bx / bl) * rj * 0.42, iy - (by / bl) * rj * 0.42]], col, lw, clamp((dot + 0.82) * 1.1, 0, 0.64), 's');
};

export const wBn = (ctx, b, fn) => {
  ctx.save();
  ctx.translate(b.wx, b.wy);
  ctx.rotate(b.wrot);
  fn();
  ctx.restore();
};

/**
 * Compute continuous 2.5D projection metrics for yaw (-180..180 deg) and pitch (-30..30 deg).
 * yaw = 0: front, +90: right profile, -90: left profile, +-180: back.
 */
export function computeViewProjection(yawDeg = 0, pitchDeg = 0) {
  const normYaw = ((((yawDeg % 360) + 540) % 360) - 180);
  const yawRad = normYaw * D2R;
  const pitchClamped = clamp(pitchDeg, -35, 35);
  const pitchRad = pitchClamped * D2R;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const absCos = Math.abs(cosY);
  const absSin = Math.abs(sinY);
  const isBack = cosY < -0.20;
  const sideSign = sinY >= 0 ? 1 : -1;
  const frontVisibility = clamp((cosY + 0.22) / 0.52, 0, 1);
  const backVisibility = clamp((-cosY - 0.28) / 0.44, 0, 1);
  const profileBlend = smoothstep(0.68, 0.94, absSin) * (1 - smoothstep(0.25, 0.65, backVisibility));
  const mode = backVisibility > 0.55 ? 'back' : (profileBlend > 0.55 ? 'side' : 'front');

  return {
    yaw: normYaw,
    pitch: pitchClamped,
    yawRad,
    pitchRad,
    cosY,
    sinY,
    cosP,
    sinP,
    absCos,
    absSin,
    isBack,
    sideSign,
    frontVisibility,
    backVisibility,
    profileBlend,
    mode,
    projectX: (lx, lz = 0) => lx * cosY + lz * sinY,
    depthOf: (lx, lz = 0) => lz * cosY - lx * sinY
  };
}
