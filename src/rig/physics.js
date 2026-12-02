import { R2D, clamp, dAng, lerp } from '../core/math.js';

/**
 * Step a 1D/2D damped spring attached to a world-space bone origin.
 */
export function stepBoneSpring(sp, def, wx, wy, pRot, stLRot, dt, t, mot, breath) {
  const sdt = Math.min(dt, 0.033);
  if (sdt <= 0) return;

  const rawAx = clamp((wx - sp.px) / sdt, -320, 320);
  const rawAy = clamp((wy - sp.py) / sdt, -320, 320);
  sp.px = wx;
  sp.py = wy;

  const lp = clamp(sdt * 16, 0, 1);
  sp.fax = lerp(sp.fax, rawAx, lp);
  sp.fay = lerp(sp.fay, rawAy, lp);

  const gWeight = def.g ?? 0.4;
  const rest = def.g >= 0.9 ? dAng(pRot * R2D + stLRot, 0) * gWeight : -(pRot * R2D + stLRot) * gWeight;
  const wind = mot ? Math.sin(t * 1.25 + wx * 0.02 - 0.5) * 1.8 : 0;

  sp.v += ((rest + wind - sp.a) * (def.k ?? 26) - sp.fax * 0.032 - sp.v * (def.d ?? 5.5)) * sdt;
  const maxAng = def.g >= 0.9 ? 52 : 26;
  sp.a = clamp(sp.a + sp.v * sdt, -maxAng, maxAng);

  if (def.sp2D) {
    sp.vy += ((-sp.y) * (def.k ?? 46) - sp.fay * 0.05 + breath * 13 - sp.vy * (def.d ?? 5.2)) * sdt;
    sp.y = clamp(sp.y + sp.vy * sdt, -5.5, 5.5);
  }
}

/**
 * Apply directional impact velocity impulse to character springs (hair, bust, glutes, head).
 */
export function applyImpactImpulse(char, dirX = 1, dirY = 0, strength = 100, filterFn = null) {
  const impX = clamp(dirX * strength, -260, 260);
  const impY = clamp(dirY * strength, -220, 220);
  for (const [k, s] of char.rigS) {
    if (filterFn && !filterFn(k)) continue;
    s.v = clamp(s.v + impX, -260, 260);
    if (s.vy !== undefined) s.vy = clamp(s.vy + impY * 0.65, -220, 220);
  }
}
