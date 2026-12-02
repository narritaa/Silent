import { clamp, lerp, sCub, tap, wBn } from '../core/math.js';
import { ExpressionRegistry, blendExpressions } from '../expressions/index.js';
import { HairRegistry, drawBangHighlight } from './hair/index.js';
import { AccessoryRegistry } from '../accessories/index.js';
import { JewelryRegistry } from '../jewelry/index.js';
import { renderMarksForBone } from '../marks/index.js';

/**
 * Multi-layer Live2D/Pixiv cel-shaded anime eye with jewelled 4-stop iris,
 * radial iris fibers, 3-point catchlights, double-eyelid fold, and feathered lash wings.
 */
export function drawAnimeEye(ctx, sf, op, lx, ly, pal, wk, arousal = 0, ex = {}, faceMorph = {}) {
  const bl = 1 - clamp(op, 0, 1.08);
  const eyeScaleY = faceMorph.eyeHeightScale || 1;
  const lashMul = faceMorph.lashThickness || 1;
  const pScale = ex.pupilScale || 1;

  ctx.save();
  ctx.scale(1, eyeScaleY);
  if (sf === -1) ctx.scale(-1, 1);

  const tY = -14.8 + bl * 23.2;
  const bY = 14.2 - bl * 3.4;

  if (op > 0.06) {
    ctx.save();
    // Sclera aperture
    ctx.beginPath();
    ctx.moveTo(-19.8, 4.4);
    ctx.bezierCurveTo(-11.5, tY - 2.6, 10.5, tY - 2.8, 23.2, 0.8 + bl * 5.6);
    ctx.bezierCurveTo(13.8, bY + 1.5, -8.2, bY + 1.7, -19.8, 4.4);
    ctx.closePath();
    ctx.fillStyle = '#fefbf9';
    ctx.fill();
    ctx.clip();

    // Deep upper-lash sclera shadow (soft gradient + crisp cel-shaded overhang)
    const ss = ctx.createLinearGradient(0, tY - 3, 0, tY + 15);
    ss.addColorStop(0, 'rgba(98,74,126,0.52)');
    ss.addColorStop(0.55, 'rgba(116,88,136,0.22)');
    ss.addColorStop(1, 'rgba(116,88,136,0)');
    ctx.fillStyle = ss;
    ctx.fillRect(-24, tY - 5, 54, 24);

    // Subtle crisp cel-shadow rim right below the upper lash
    ctx.fillStyle = 'rgba(104,76,128,0.20)';
    ctx.beginPath();
    ctx.moveTo(-22, tY - 3);
    ctx.bezierCurveTo(-10, tY + 1.2, 10, tY + 1.0, 25, tY + 3.8);
    ctx.lineTo(25, tY - 6);
    ctx.lineTo(-22, tY - 6);
    ctx.closePath();
    ctx.fill();

    // Corner sclera warmth
    ctx.fillStyle = 'rgba(210,138,148,0.14)';
    ctx.beginPath();
    ctx.ellipse(-18.5, 4.2, 5.5, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris center & dimensions
    const ix = -0.3 + (sf === -1 ? -lx : lx) * 3.6;
    const iy = -1.0 + ly * 2.2;
    const rx = 15.2 * pScale;
    const ry = 18.6 * pScale;

    ctx.save();
    ctx.translate(ix, iy);

    // 1. Crisp colored limbal ring (deep irisT base)
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.irisT;
    ctx.fill();

    // 2. Jewelled 4-stop iris gradient clipped inside limbal ring
    ctx.beginPath();
    ctx.ellipse(0, 0.2, rx - 1.7, ry - 1.8, 0, 0, Math.PI * 2);
    const ig = ctx.createLinearGradient(0, -ry, 0, ry);
    ig.addColorStop(0, pal.irisT);
    ig.addColorStop(0.32, pal.irisM);
    ig.addColorStop(0.68, pal.irisB);
    ig.addColorStop(1, pal.irisGlow);
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.clip();

    // 3. 12 fine radial iris fiber spokes around the pupil
    const spokeCount = 12;
    for (let i = 0; i < spokeCount; i++) {
      const ang = (i / spokeCount) * Math.PI * 2 + 0.14;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rIn = 4.8 * pScale;
      const rOut = (i % 2 === 0 ? 14.4 : 13.0) * pScale;
      ctx.beginPath();
      ctx.moveTo(ca * rIn, sa * rIn * 1.16);
      ctx.lineTo(ca * rOut - sa * 0.7, sa * rOut * 1.18 + ca * 0.7);
      ctx.lineTo(ca * rOut + sa * 0.7, sa * rOut * 1.18 - ca * 0.7);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : pal.irisT;
      ctx.globalAlpha = i % 2 === 0 ? 0.55 : 0.24;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Luminous lower crescent caustic (irisGlow)
    const bg = ctx.createRadialGradient(0, 11.2, 1.0, 0, 10.6, 13.8);
    bg.addColorStop(0, pal.irisGlow);
    bg.addColorStop(0.55, pal.irisB);
    bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 10.8, 12.6, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp lower caustic U-arc
    ctx.strokeStyle = 'rgba(255,255,255,0.44)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(0, 2.2, 9.6 * pScale, 11.2 * pScale, 0, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // 5. Crisp upper-iris dark shadow band (2-step cel depth)
    ctx.fillStyle = 'rgba(16,14,44,0.58)';
    ctx.beginPath();
    ctx.moveTo(-19, -22);
    ctx.lineTo(19, -22);
    ctx.lineTo(19, -3.2);
    ctx.bezierCurveTo(8, 1.8, -8, 1.8, -19, -3.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(22,18,54,0.22)';
    ctx.beginPath();
    ctx.moveTo(-19, -3.2);
    ctx.bezierCurveTo(-8, 1.8, 8, 1.8, 19, -3.2);
    ctx.lineTo(19, 0.4);
    ctx.bezierCurveTo(8, 4.6, -8, 4.6, -19, 0.4);
    ctx.closePath();
    ctx.fill();

    // 6. Vertical-oval pupil with colored inner bounce
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 4.3 * pScale, 6.6 * pScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.irisT;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0.6, 2.8 * pScale, 4.6 * pScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,8,24,0.68)';
    ctx.fill();

    // Colored inner bounce at bottom of pupil
    ctx.strokeStyle = pal.irisB;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 3.2 * pScale, 4.6 * pScale, 0, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 7. 3-point glossy catchlights
    const hX = sf === -1 ? -6.0 : 6.0;
    // Soft bloom behind main catchlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(hX, -4.8, 5.6, 3.9, sf === -1 ? 0.34 : -0.34, 0, Math.PI * 2);
    ctx.fill();
    // Point 1: Tilted upper window highlight
    ctx.fillStyle = 'rgba(255,255,255,0.98)';
    ctx.beginPath();
    ctx.ellipse(hX, -4.9, 4.3, 2.85, sf === -1 ? 0.34 : -0.34, 0, Math.PI * 2);
    ctx.fill();
    // Point 2: Crisp lower-opposite sparkle dot (+ tiny companion pinpoint)
    ctx.fillStyle = 'rgba(246,255,254,0.96)';
    ctx.beginPath();
    ctx.arc(-hX * 0.86, 7.0, 2.0 + (arousal / 100) * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-hX * 0.45, 9.2, 0.95, 0, Math.PI * 2);
    ctx.fill();
    // Point 3: Soft bottom caustic glint
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.beginPath();
    ctx.ellipse(hX * 0.25, 11.4, 4.4, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  // Wet lower-lash tear shimmer when crying or flustered
  if ((ex.tearLevel || 0) > 0.15) {
    ctx.fillStyle = `rgba(212,244,255,${0.78 * clamp(ex.tearLevel, 0, 1)})`;
    ctx.beginPath();
    ctx.ellipse(2, bY - 0.8, 14.5, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft lower-lid peach/ivory highlight + delicate lower lash line
  if (op > 0.14) {
    ctx.fillStyle = 'rgba(255,248,244,0.44)';
    ctx.beginPath();
    ctx.ellipse(2.5, bY + 3.2, 12.5, 1.6, -0.04, 0, Math.PI * 2);
    ctx.fill();

    tap(ctx, sCub([[-6.5, bY + 1.0], [3, bY + 1.6], [12.5, bY + 0.4], [20.8, 3.2 + bl * 3.6]], 10), 1.35 * lashMul, '#8a554c', 's');
    // Subtle outer lower lash ticks
    if (op > 0.35) {
      ctx.strokeStyle = pal.lineSoft;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(13.8, bY + 0.1);
      ctx.lineTo(15.6, bY + 2.4);
      ctx.moveTo(17.4, bY - 1.2);
      ctx.lineTo(19.6, bY + 0.8);
      ctx.stroke();
    }
  }

  // Sweeping thick curved upper lash with 2-3 feathered outer lash wings
  const wl = wk ? bl * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-20.6, 4.4 + (wk ? bl * 1.3 : 0));
  ctx.bezierCurveTo(-11.2, tY - 4.8 * lashMul - wl, 9.2, tY - 5.4 * lashMul - wl, 23.8, -0.6 + bl * (wk ? 4.2 : 7));
  // Primary upper outer wing
  ctx.bezierCurveTo(26.2, -1.9 + bl * 5.8, 28.0, -3.5 + bl * 5.2, 29.2, -4.6 + bl * 4.8);
  ctx.bezierCurveTo(26.6, -0.4 + bl * 5.8, 24.4, 1.3 + bl * 5.8, 22.8, 1.4 + bl * 5.7);
  // Secondary lower outer lash flick
  ctx.lineTo(25.2, 2.2 + bl * 5.8);
  ctx.bezierCurveTo(22.6, 2.5 + bl * 5.8, 20.6, 2.0 + bl * 5.6, 19.0, 1.3 + bl * 5.6);
  ctx.bezierCurveTo(8.5, tY - 1.3 - wl, -10.2, tY - 1.3 - wl, -20.6, 4.4 + (wk ? bl * 1.3 : 0));
  ctx.closePath();
  ctx.fillStyle = pal.eyeL;
  ctx.fill();

  // Third delicate upper feathered winglet
  if (op > 0.22) {
    ctx.beginPath();
    ctx.moveTo(21.2, -1.4 + bl * 5.5);
    ctx.quadraticCurveTo(24.8, -4.2 + bl * 5.0, 26.8, -6.8 + bl * 4.6);
    ctx.quadraticCurveTo(24.0, -3.2 + bl * 5.2, 22.4, -0.6 + bl * 5.6);
    ctx.closePath();
    ctx.fillStyle = pal.eyeL;
    ctx.fill();
  }

  // Distinct upper double-eyelid fold crease (futae)
  const creaseLift = 5.4 + bl * 1.8;
  tap(
    ctx,
    sCub([
      [-14.5, tY - creaseLift + 3.2],
      [-2.0, tY - creaseLift - 0.6],
      [11.5, tY - creaseLift + 0.2],
      [21.5, -3.4 + bl * 5.4]
    ], 10),
    1.15,
    pal.lineSoft,
    's',
    0.84
  );

  ctx.restore();
}

/**
 * Draw expressive anime mouth across styles (smile, confident, soft, shy, wink, open, cry, angry, pain, neutral).
 */
function drawAnimeMouth(ctx, ex, pal, lwScale, shiftX = 0, scaleX = 1) {
  const my = 74.5;
  const st = ex.mouthStyle || 'confident';
  const op = ex.mouthOpen || 0;

  ctx.save();
  ctx.translate(shiftX, 0);
  ctx.scale(scaleX, 1);

  if (op > 0.25 && (st === 'open' || st === 'flustered' || st === 'cry' || st === 'pain' || st === 'angry')) {
    const w = (st === 'angry' || st === 'pain' ? 12.5 : 8.5) * clamp(op, 0.45, 1.15);
    const h = (st === 'pain' ? 6.2 : 8.5) * clamp(op, 0.4, 1.1);
    ctx.save();
    ctx.beginPath();
    if (st === 'cry' || st === 'pain') {
      ctx.moveTo(-w, my + 2);
      ctx.quadraticCurveTo(0, my - h * 0.7, w, my + 2);
      ctx.quadraticCurveTo(0, my + h * 1.1, -w, my + 2);
    } else {
      ctx.ellipse(0, my + 1, w, h, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = '#8a3144';
    ctx.fill();
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(0, my + 5.2, w * 0.78, h * 0.58, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ee859c';
    ctx.fill();
    // Subtle glossy tongue highlight
    ctx.beginPath();
    ctx.ellipse(w * 0.16, my + 4.4, w * 0.34, h * 0.18, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,220,228,0.45)';
    ctx.fill();
    if (st === 'angry' || st === 'pain') {
      ctx.fillStyle = '#fff9f7';
      ctx.fillRect(-w * 0.75, my - h * 0.55, w * 1.5, h * 0.36);
    }
    ctx.restore();
    ctx.strokeStyle = pal.lip;
    ctx.lineWidth = 1.45 * lwScale;
    ctx.stroke();
  } else {
    // Soft upper/lower lip tint
    ctx.fillStyle = 'rgba(232,126,134,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, my + 2.8, 7.6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const curves = {
      neutral: [[-10, my + 0.5], [-3, my + 1.0], [3, my + 1.0], [10, my + 0.5]],
      smile: [[-14.5, my - 2.2], [-5.2, my + 4.4], [5.2, my + 4.4], [14.5, my - 2.2]],
      confident: [[-12.5, my - 0.6], [-4.2, my + 2.5], [4.2, my + 2.5], [13, my - 1.6]],
      soft: [[-12.2, my - 1.0], [-4.2, my + 3.2], [4.2, my + 3.2], [12.2, my - 1.0]],
      wink: [[-11.5, my + 0.2], [-3.4, my + 2.6], [5.2, my + 1.6], [13.2, my - 2.4]],
      shy: [[-9.2, my + 0.4], [-3.0, my + 1.8], [3.0, my + 1.8], [9.2, my + 0.2]],
      cry: [[-11, my + 3.2], [-4, my - 1.4], [4, my - 1.4], [11, my + 3.2]],
      angry: [[-12, my + 2.5], [-4, my - 0.5], [4, my - 0.5], [12, my + 2.5]]
    };
    const mP = sCub(curves[st] || curves.confident, 14);
    tap(ctx, mP.filter(p => p[0] <= 1.2), 1.65, pal.lip, 'b');
    tap(ctx, mP.filter(p => p[0] >= 3.2), 1.55, pal.lip, 'b');

    // Glossy lower-lip shine + tiny crisp under-lip shadow
    ctx.fillStyle = 'rgba(255,250,248,0.72)';
    ctx.beginPath();
    ctx.ellipse(0.6, my + 5.2, 4.4, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(196,112,106,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, my + 8.2, 5.0, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw crisp cel-shaded forehead bangs cast-shadow across brow & upper temples.
 */
function drawForeheadBangsShadow(ctx, bangSw, shiftX) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-88, -32);
  ctx.bezierCurveTo(-72, -14, -56, -4, -44, 6);
  ctx.bezierCurveTo(-34, -4, -24, -12, -12 + bangSw * 0.7, 10);
  ctx.bezierCurveTo(0, -2, 12, -10, 22 + bangSw * 0.7, 8);
  ctx.bezierCurveTo(36, -4, 48, -12, 62, 4);
  ctx.bezierCurveTo(74, -8, 84, -18, 90, -34);
  ctx.lineTo(90, -118);
  ctx.lineTo(-88, -118);
  ctx.closePath();
  const sg = ctx.createLinearGradient(0, -76, 0, 14);
  sg.addColorStop(0, 'rgba(196,104,98,0.24)');
  sg.addColorStop(0.7, 'rgba(208,118,110,0.20)');
  sg.addColorStop(1, 'rgba(222,134,124,0.14)');
  ctx.fillStyle = sg;
  ctx.fill();

  // Warm SSS edge right along the scalloped bangs shadow contour
  ctx.strokeStyle = 'rgba(232,126,116,0.22)';
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();
}

/**
 * Render continuous 2.5D Live2D anime head (-180°..+180° yaw, -35°..+35° pitch),
 * seamlessly transitioning Front <-> 3/4 <-> Side Profile <-> Back!
 */
export function renderHead25D(ctx, char, dyn, pal, rc, lwScale) {
  const B = char.bones;
  const body = char.getEffectiveBody();
  const morph = char.getGenderMorph();
  const faceMorph = morph.face;
  const H = body.H;
  const vp = char.viewProj;
  const sw = dyn.sway;

  const baseExpr = ExpressionRegistry.get(char.expr) || ExpressionRegistry.get('confident');
  const reactExprId = char.react.timer > 0 && char.react.expr ? char.react.expr : char.actionState?.expr || null;
  const overrideExpr = reactExprId ? ExpressionRegistry.get(reactExprId) : null;
  const bx = overrideExpr ? blendExpressions(baseExpr, overrideExpr, 1) : baseExpr;

  const extraBlush = clamp(char.blushB + (char.arousal / 100) * 0.38, 0, 1);
  const ex = { ...bx, blink: char.blV, blush: clamp((bx.blush ?? 0.2) + extraBlush, 0, 1) };

  const hd = B.head;
  const s = H / 255;
  const swL = sw * 1.2 + ((B['hairSide.L']?.spA || 0) + (B['hairSideTip.L']?.spA || 0)) * 0.85;
  const swR = sw * 1.2 + ((B['hairSide.R']?.spA || 0) + (B['hairSideTip.R']?.spA || 0)) * 0.85;
  const bangSw = (B.bangs?.spA || 0) * 0.45;

  const hc = Math.cos(-hd.wrot), hs = Math.sin(-hd.wrot);
  const localGx = char.gaze.x * hc - char.gaze.y * hs;
  const localGy = char.gaze.x * hs + char.gaze.y * hc;
  const lx = localGx + (ex.gx || 0);
  const ly = localGy + (ex.gy || 0);

  const hairMod = HairRegistry.get(char.hairStyle) || HairRegistry.get('long_wave');

  wBn(ctx, hd, () => {
    const pitchScale = 1 + vp.sinP * 0.08;
    const pitchShiftY = vp.sinP * 12;
    ctx.translate(0, -72 * s * pitchScale);
    ctx.scale(s * pitchScale, s * pitchScale);

    // 1. BACK & BACK-3/4 HEAD (smoothly turns with sinY so Yaw 120°..180° never snaps abruptly!)
    if (vp.backVisibility > 0.55) {
      const backYawShift = vp.sinY * 22;
      if (char.hairStyle === 'bun' || char.hairStyle === 'side_ponytail') {
        for (const sf of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(sf * 70 + backYawShift * 0.3, 22 + pitchShiftY, 9, 17, sf * 0.1, 0, Math.PI * 2);
          ctx.fillStyle = pal.skin;
          ctx.fill();
          ctx.strokeStyle = pal.line;
          ctx.lineWidth = 1.8 * lwScale;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-42, 40 + pitchShiftY);
        ctx.quadraticCurveTo(0, 55 + pitchShiftY, 42, 40 + pitchShiftY);
        ctx.lineTo(36, 92);
        ctx.lineTo(-36, 92);
        ctx.closePath();
        ctx.fillStyle = pal.skin;
        ctx.fill();
      }
      if (hairMod?.drawHeadCrown) hairMod.drawHeadCrown(ctx, char, pal, lwScale);
      ctx.save();
      ctx.beginPath();
      const bxOff = backYawShift * 0.22;
      ctx.moveTo(-98, 12);
      ctx.bezierCurveTo(-104, -86, -72, -136, bxOff, -136);
      ctx.bezierCurveTo(72, -136, 104, -86, 98, 12);
      // Tapered layered nape tufts curving cleanly down toward the neck instead of a flat rounded cap
      ctx.quadraticCurveTo(86, 42, 68 + bxOff * 0.2, 54);
      ctx.quadraticCurveTo(54 + bxOff * 0.15, 34, 34 + bxOff * 0.2, 48);
      ctx.quadraticCurveTo(18 + bxOff * 0.2, 30, bxOff * 0.25, 58);
      ctx.quadraticCurveTo(-18 + bxOff * 0.2, 30, -34 + bxOff * 0.2, 48);
      ctx.quadraticCurveTo(-54 + bxOff * 0.15, 34, -68 + bxOff * 0.2, 54);
      ctx.quadraticCurveTo(-86, 42, -98, 12);
      ctx.closePath();
      const bhg = ctx.createLinearGradient(-90, -132, 90, 48);
      bhg.addColorStop(0, pal.hairD);
      bhg.addColorStop(0.45, pal.hair);
      bhg.addColorStop(0.80, pal.hairM);
      bhg.addColorStop(1, pal.hairD);
      ctx.fillStyle = bhg;
      ctx.fill();
      ctx.clip();
      drawBangHighlight(ctx, rc, 0.95);
      ctx.restore();
      ctx.strokeStyle = pal.hairL;
      ctx.lineWidth = 1.9 * lwScale;
      ctx.stroke();
      return;
    }

    // 2. SIDE PROFILE HEAD (smoothly activates around |yaw| ~ 70°..110°)
    if (vp.profileBlend > 0.55) {
      const sd = vp.sideSign;
      ctx.save();
      if (sd < 0) ctx.scale(-1, 1);

      if (hairMod?.drawHeadCrown) hairMod.drawHeadCrown(ctx, char, pal, lwScale);

      // Sculpted anime ear
      ctx.beginPath();
      ctx.ellipse(-12, 34, 9.5, 17.5, -0.05, 0, Math.PI * 2);
      ctx.fillStyle = pal.skin;
      ctx.fill();
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1.75 * lwScale;
      ctx.stroke();
      tap(ctx, sCub([[-14, 24], [-9, 30], [-10, 39], [-14, 43]], 6), 1.1, pal.lineSoft, 's', 0.7);

      if (char.eq.acc) {
        for (const jId of char.jewelry) {
          const jMod = JewelryRegistry.get(jId);
          if (jMod?.hook === 'ears') jMod.draw(ctx, char, pal, lwScale, { earX: -12, earY: 50, headRot: hd.wrot, sf: 1 });
        }
      }

      // Refined anime side-profile face contour: gentle forehead -> brow notch -> petite nose -> upper/lower lips -> clean chin & jaw
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-4, -108);
      ctx.bezierCurveTo(46, -108, 69, -68, 67, -10);
      ctx.quadraticCurveTo(65, 6, 68, 14);
      ctx.quadraticCurveTo(75, 27, 85, 39);
      ctx.quadraticCurveTo(81, 45, 72, 47);
      ctx.quadraticCurveTo(77, 53, 75, 57);
      ctx.quadraticCurveTo(70, 61, 70, 64);
      ctx.quadraticCurveTo(75, 68, 72, 74);
      ctx.bezierCurveTo(71, 83, 66, 92, 54, 96);
      ctx.bezierCurveTo(32, 102, 8, 92, -12, 56);
      ctx.bezierCurveTo(-56, 48, -86, 20, -86, -20);
      ctx.bezierCurveTo(-86, -74, -50, -108, -4, -108);
      ctx.closePath();
      const sfg = ctx.createRadialGradient(42, 18, 10, 10, 10, 114);
      sfg.addColorStop(0, pal.skinL);
      sfg.addColorStop(0.64, pal.skin);
      sfg.addColorStop(1, pal.sh);
      ctx.fillStyle = sfg;
      ctx.fill();
      ctx.clip();

      // Side profile bangs shadow + under-jaw shadow
      drawForeheadBangsShadow(ctx, bangSw, 12);
      ctx.fillStyle = 'rgba(196,110,104,0.22)';
      ctx.beginPath();
      ctx.moveTo(-24, 52);
      ctx.bezierCurveTo(6, 86, 36, 94, 62, 92);
      ctx.lineTo(62, 106);
      ctx.lineTo(-24, 106);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1.75 * lwScale;
      ctx.stroke();

      // Side cheek peach blush + /// strokes
      const blS = ctx.createRadialGradient(34, 46, 2, 34, 46, 22);
      blS.addColorStop(0, `rgba(246,126,122,${ex.blush * 0.90})`);
      blS.addColorStop(0.55, `rgba(246,136,128,${ex.blush * 0.34})`);
      blS.addColorStop(1, 'rgba(246,136,128,0)');
      ctx.fillStyle = blS;
      ctx.beginPath();
      ctx.ellipse(34, 46, 22, 12, -0.1, 0, Math.PI * 2);
      ctx.fill();
      if (ex.blush > 0.25) {
        const ha = Math.min(1, (ex.blush - 0.25) * 2.8) * 0.44;
        ctx.strokeStyle = `rgba(234,98,104,${ha})`;
        ctx.lineWidth = 1.15;
        for (const dx of [-6, 0, 6]) {
          ctx.beginPath();
          ctx.moveTo(34 + dx + 1.8, 43.5);
          ctx.lineTo(34 + dx - 1.8, 48.8);
          ctx.stroke();
        }
      }

      const oR = Math.max(0, 1 - clamp(Math.max(ex.blink || 0, ex.wR || 0, 1 - (ex.eyeOpenR ?? 1)), 0, 1));
      ctx.save();
      ctx.translate(45, 21);
      ctx.scale(0.66, 1);
      drawAnimeEye(ctx, 1, oR, lx, ly, pal, ex.wR > 0.5, char.arousal, ex, faceMorph);
      ctx.restore();
      tap(ctx, sCub([[30, -12 + (ex.browY || 0)], [44, -16 + (ex.browY || 0)], [56, -13 + (ex.browY || 0)], [64, -9 + (ex.browY || 0)]], 8), 2.1 * (faceMorph.browThickness || 1), pal.hairD, 's');

      if (ex.mouthOpen > 0.3) {
        ctx.beginPath();
        ctx.ellipse(67, 63, 5.2, 6.2, 0.15, 0, Math.PI * 2);
        ctx.fillStyle = '#8e3547';
        ctx.fill();
        ctx.strokeStyle = pal.lip;
        ctx.lineWidth = 1.4 * lwScale;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(60, 63);
        ctx.quadraticCurveTo(66, 65.2, 71, 61.5);
        ctx.strokeStyle = pal.lip;
        ctx.lineWidth = 1.8 * lwScale;
        ctx.stroke();
      }

      // Face accessories
      if (char.eq.acc) {
        for (const aId of char.accessories) {
          const aMod = AccessoryRegistry.get(aId);
          if (aMod?.hook === 'headFront') aMod.draw(ctx, char, pal, lwScale);
        }
      }

      // Multi-stop gradient Side Hair with feathered bang tips & hanging cheek lock
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-94, 54);
      ctx.bezierCurveTo(-108, -74, -60, -134, -4, -134);
      ctx.bezierCurveTo(58, -134, 94, -76, 86, -10);
      // Feathered bang tufts above brow & bridge
      ctx.quadraticCurveTo(75, -18, 66, 6);
      ctx.quadraticCurveTo(56, -16, 44, -8);
      ctx.quadraticCurveTo(32, -20, 22, -6);
      // Tapered anime cheek lock flowing past ear
      ctx.bezierCurveTo(10, 24, 2, 62, -10, 102);
      ctx.bezierCurveTo(-24, 82, -24, 52, -24, 34);
      ctx.quadraticCurveTo(-64, 72, -94, 54);
      ctx.closePath();
      const shg = ctx.createLinearGradient(-90, -130, 80, 74);
      shg.addColorStop(0, pal.hairD);
      shg.addColorStop(0.45, pal.hair);
      shg.addColorStop(0.84, pal.hairM);
      shg.addColorStop(1, pal.hairD);
      ctx.fillStyle = shg;
      ctx.fill();
      ctx.clip();
      drawBangHighlight(ctx, rc, 0.9);
      ctx.restore();
      ctx.strokeStyle = pal.hairL;
      ctx.lineWidth = 1.9 * lwScale;
      ctx.stroke();

      if (char.eq.acc) {
        for (const aId of char.accessories) {
          const aMod = AccessoryRegistry.get(aId);
          if (aMod?.hook === 'headTop') aMod.draw(ctx, char, pal, lwScale);
        }
      }
      ctx.restore();
      return;
    }

    // 3. CONTINUOUS FRONT & 3/4 VIEW HEAD (yaw -72°..+72°)
    const yawNorm = clamp(vp.sinY, -0.88, 0.88);
    const turn = Math.abs(yawNorm);
    const faceDir = yawNorm >= 0 ? 1 : -1;
    const shiftX = yawNorm * 28;
    const shiftY = (vp.pitch / 35) * 10;
    const jawSharp = faceMorph.jawSharpness || 0.25;
    const chinW = (faceMorph.chinWidth || 1) * (1 - turn * 0.14);

    // Ears & Gravity-Aligned Drop Earrings (far ear hides smoothly as yaw grows)
    for (const sf of [-1, 1]) {
      const earVis = clamp(1 - sf * yawNorm * 1.15, 0.1, 1);
      if (earVis <= 0.15) continue;
      const exPos = sf * (68 - turn * 6) + shiftX * 0.25;
      ctx.save();
      ctx.globalAlpha *= earVis;
      ctx.beginPath();
      ctx.moveTo(exPos, 17);
      ctx.bezierCurveTo(exPos + sf * 10.5, 16, exPos + sf * 12.5, 31, exPos + sf * 7.2, 44.5);
      ctx.bezierCurveTo(exPos + sf * 4, 49.5, exPos - sf * 1, 47, exPos - sf * 3, 39);
      ctx.closePath();
      ctx.fillStyle = sf < 0 ? pal.sh : pal.skin;
      ctx.fill();
      ctx.strokeStyle = sf < 0 ? pal.line : pal.lineSoft;
      ctx.lineWidth = 1.3 * lwScale;
      ctx.stroke();
      // Inner ear fold
      tap(ctx, sCub([[exPos + sf * 2, 23], [exPos + sf * 6, 28], [exPos + sf * 5, 36], [exPos + sf * 2, 40]], 6), 1.0, pal.lineSoft, 's', 0.65);

      if (char.eq.acc) {
        for (const jId of char.jewelry) {
          const jMod = JewelryRegistry.get(jId);
          if (jMod?.hook === 'ears') jMod.draw(ctx, char, pal, lwScale, { earX: exPos + sf * 7.5, earY: 45, headRot: hd.wrot, sf });
        }
      }
      ctx.restore();
    }

    // Asymmetric 3/4 anime cheek-to-chin taper (subtle orbital indent & cheek swell on the turned far edge!)
    const jawY = lerp(70, 79, jawSharp);
    const farIndentL = faceDir < 0 ? turn * 5.2 : 0;
    const farIndentR = faceDir > 0 ? turn * 5.2 : 0;
    const cheekL = 70.5 - turn * 3.5 + (faceDir < 0 ? turn * 3.8 : 0);
    const cheekR = 70.5 - turn * 3.5 + (faceDir > 0 ? turn * 3.8 : 0);
    const jawX = lerp(45, 52, jawSharp);
    const chinTipY = lerp(104.5, 102.5, jawSharp);
    const chinX = shiftX * 0.78;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.bezierCurveTo(-56, -110, -70 + farIndentL, -36, -cheekL + farIndentL, 6);
    ctx.bezierCurveTo(-cheekL - (faceDir < 0 ? 3.5 * turn : -2), 34, -jawX - 10 + shiftX * 0.25, jawY - 17, -jawX + shiftX * 0.42, jawY);
    ctx.bezierCurveTo(-28 * chinW + chinX * 0.65, 94, -10 * chinW + chinX, chinTipY - 1, chinX, chinTipY);
    ctx.bezierCurveTo(10 * chinW + chinX, chinTipY - 1, 28 * chinW + chinX * 0.65, 94, jawX + shiftX * 0.42, jawY);
    ctx.bezierCurveTo(jawX + 10 + shiftX * 0.25, jawY - 17, cheekR + (faceDir > 0 ? 3.5 * turn : -2), 34, cheekR - farIndentR, 6);
    ctx.bezierCurveTo(70 - farIndentR, -36, 56, -110, 0, -110);
    ctx.closePath();

    const fg = ctx.createRadialGradient(14 + shiftX * 0.4, 8, 12, shiftX * 0.2, 14, 116);
    fg.addColorStop(0, pal.skinL);
    fg.addColorStop(0.62, pal.skin);
    fg.addColorStop(0.92, pal.sh);
    fg.addColorStop(1, pal.sh2 || '#e8b9a6');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.clip();

    // Yaw-reactive anime cel-shading: shadow side cheek/jaw plane shifts with yawNorm
    const shEdgeX = -44 + shiftX * 0.65;
    const shMidX = -56 + shiftX * 0.52;
    ctx.beginPath();
    ctx.moveTo(-88, -114);
    ctx.lineTo(shEdgeX, -114);
    ctx.bezierCurveTo(shMidX, -34, shMidX - 2, 36, -34 + shiftX * 0.45, 80);
    ctx.bezierCurveTo(-18 + shiftX * 0.55, 95, -4 + chinX * 0.7, 102, 8 + chinX, 107);
    ctx.lineTo(-88, 107);
    ctx.closePath();
    ctx.fillStyle = 'rgba(216,132,122,0.18)';
    ctx.fill();

    // Warm forehead bangs cast-shadow
    drawForeheadBangsShadow(ctx, bangSw, shiftX);

    // Crisp cel-shaded chin shadow at lower jaw tip
    ctx.beginPath();
    ctx.ellipse(chinX - 2, chinTipY - 4.5, 16 * chinW, 6.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(206,118,110,0.20)';
    ctx.fill();

    // Lit cheek rim light tracking turned cheek
    tap(ctx, sCub([[cheekR - farIndentR - 1, -2], [cheekR - 2, 36], [jawX + shiftX * 0.35, jawY], [chinX + 10, chinTipY - 2]], 10), 2.7, `rgba(${rc.col},${0.76 * rc.alpha})`, 's');
    ctx.restore();

    // Clean tapered anime jawline ink
    tap(ctx, sCub([[-cheekL + farIndentL, 6], [-cheekL - (faceDir < 0 ? 3.5 * turn : -2), 34], [-jawX - 10 + shiftX * 0.25, jawY - 17], [-jawX + shiftX * 0.42, jawY], [-28 * chinW + chinX * 0.65, 94], [-10 * chinW + chinX, chinTipY - 1], [chinX, chinTipY]], 12), 2.0 * lwScale, pal.line, 'b');
    tap(ctx, sCub([[chinX, chinTipY], [10 * chinW + chinX, chinTipY - 1], [28 * chinW + chinX * 0.65, 94], [jawX + shiftX * 0.42, jawY], [jawX + 10 + shiftX * 0.25, jawY - 17], [cheekR + (faceDir > 0 ? 3.5 * turn : -2), 34], [cheekR - farIndentR, 6]], 12), 1.55 * lwScale, pal.lineSoft, 'b');

    // Soft feathered peach cheek blush + crisp anime /// strokes
    for (const sf of [-1, 1]) {
      const bx2 = shiftX + sf * 38 * vp.cosY;
      const by = 45.5 + shiftY;
      const bl = ctx.createRadialGradient(bx2, by, 2, bx2, by, 24);
      bl.addColorStop(0, `rgba(246,128,122,${ex.blush * 0.90})`);
      bl.addColorStop(0.55, `rgba(246,138,128,${ex.blush * 0.36})`);
      bl.addColorStop(1, 'rgba(246,138,128,0)');
      ctx.fillStyle = bl;
      ctx.beginPath();
      ctx.ellipse(bx2, by, 24 * Math.max(0.5, vp.absCos), 12.5, sf * -0.08, 0, Math.PI * 2);
      ctx.fill();

      if (ex.blush > 0.22) {
        const ha = Math.min(1, (ex.blush - 0.22) * 2.6) * 0.44;
        ctx.strokeStyle = `rgba(234,98,104,${ha})`;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        for (const dx of [-7.5, -2.2, 3.1, 8.2]) {
          ctx.beginPath();
          ctx.moveTo(bx2 + dx + 1.8, by - 2.4);
          ctx.lineTo(bx2 + dx - 1.8, by + 2.9);
          ctx.stroke();
        }
      }
    }

    // 2.5D Eyes (with foreshortening on the eye turned away from camera!)
    const oL = Math.max(0, 1 - clamp(Math.max(ex.blink || 0, ex.wL || 0, 1 - (ex.eyeOpenL ?? 1)), 0, 1));
    const oR = Math.max(0, 1 - clamp(Math.max(ex.blink || 0, ex.wR || 0, 1 - (ex.eyeOpenR ?? 1)), 0, 1));
    const eyeSep = 32 * vp.cosY;

    for (const sf of [-1, 1]) {
      const foreshorten = clamp(1 - (sf * yawNorm > 0 ? 0 : Math.abs(yawNorm) * 0.36), 0.56, 1);
      ctx.save();
      ctx.translate(shiftX + sf * eyeSep, 21 + shiftY);
      ctx.scale(foreshorten, 1);
      drawAnimeEye(ctx, sf, sf === -1 ? oL : oR, lx, ly, pal, sf === 1 && ex.wR > 0.5, char.arousal, ex, faceMorph);
      ctx.restore();
    }

    // Expressive Eyebrows
    const browMul = faceMorph.browThickness || 1;
    for (const sf of [-1, 1]) {
      const foreshorten = clamp(1 - (sf * yawNorm > 0 ? 0 : Math.abs(yawNorm) * 0.32), 0.58, 1);
      ctx.save();
      ctx.translate(shiftX + sf * eyeSep, -14 + shiftY + (ex.browY || 0));
      ctx.scale(sf * foreshorten, 1);
      tap(ctx, sCub([[-16.5, 1.4 - (ex.browTilt || 0) * 2.8], [-5, -4.2 - (ex.browTilt || 0)], [7.5, -4.5 + (ex.browTilt || 0)], [20, 1.0 + (ex.browTilt || 0) * 2.4]], 10), 2.25 * browMul, pal.hairD, 's');
      ctx.restore();
    }

    // Tiny crisp nose shadow wedge + highlight dot
    const noseX = shiftX * 1.18;
    const noseY = 48.5 + shiftY;
    ctx.fillStyle = 'rgba(208,120,112,0.42)';
    ctx.beginPath();
    ctx.moveTo(noseX - 0.2, noseY);
    ctx.lineTo(noseX - 3.2 - yawNorm * 3.8, noseY + 4.8);
    ctx.lineTo(noseX + 0.3, noseY + 5.5);
    ctx.closePath();
    ctx.fill();
    // Tiny crisp ink nose tip dot/tick
    ctx.strokeStyle = pal.lineSoft;
    ctx.lineWidth = 1.05 * lwScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(noseX - 0.6, noseY + 4.4);
    ctx.lineTo(noseX + 0.5, noseY + 5.2);
    ctx.stroke();
    // Crisp highlight dot
    ctx.fillStyle = 'rgba(255,253,250,0.88)';
    ctx.beginPath();
    ctx.arc(noseX + 0.7, noseY + 3.0, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    drawAnimeMouth(ctx, ex, pal, lwScale, shiftX * 0.92, Math.max(0.72, vp.absCos));

    // Built-in expression sweat drop
    if ((ex.sweat || 0) > 0.3) {
      ctx.save();
      ctx.globalAlpha *= ex.sweat;
      ctx.beginPath();
      ctx.moveTo(54 + shiftX * 0.5, -16);
      ctx.bezierCurveTo(60 + shiftX * 0.5, -6, 59 + shiftX * 0.5, 4, 54 + shiftX * 0.5, 4);
      ctx.bezierCurveTo(49 + shiftX * 0.5, 4, 48 + shiftX * 0.5, -6, 54 + shiftX * 0.5, -16);
      ctx.fillStyle = 'rgba(195,235,255,0.88)';
      ctx.fill();
      ctx.strokeStyle = '#5a94c2';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }

    // Bone-anchored Head Marks (Bruises, Scars, Tears, Band-Aids) in head-local scaled space!
    ctx.save();
    ctx.scale(1 / s, 1 / s);
    ctx.translate(0, 72 * s);
    renderMarksForBone(ctx, char, 'head', lwScale);
    ctx.restore();

    // Face Accessories (Glasses, Band-aid)
    if (char.eq.acc) {
      for (const aId of char.accessories) {
        const aMod = AccessoryRegistry.get(aId);
        if (aMod?.hook === 'headFront') aMod.draw(ctx, char, pal, lwScale);
      }
    }

    // Hair Crown (Bun / Spiky Tufts) & Ahoge
    if (hairMod?.drawHeadCrown) hairMod.drawHeadCrown(ctx, char, pal, lwScale);
    ctx.beginPath();
    ctx.moveTo(-10, -134);
    ctx.quadraticCurveTo(-2 + bangSw, -164, 15 + bangSw * 1.4, -155);
    ctx.quadraticCurveTo(2 + bangSw, -148, -4, -134);
    ctx.fillStyle = pal.hair;
    ctx.fill();

    // Inner Bangs Shadow Layer (behind ears/temples & under front bangs for rich depth)
    ctx.fillStyle = pal.hairD;
    ctx.beginPath();
    ctx.moveTo(-88, -36);
    ctx.bezierCurveTo(-78, -10, -66, 8, -52, 16);
    ctx.bezierCurveTo(-42, 3, -32, -8, -20 + bangSw, 20);
    ctx.bezierCurveTo(-8, 6, 4, -6, 16 + bangSw, 16);
    ctx.bezierCurveTo(28, 3, 40, -8, 54, 18);
    ctx.bezierCurveTo(66, 5, 78, -10, 88, -34);
    ctx.lineTo(80, -88);
    ctx.lineTo(-80, -88);
    ctx.closePath();
    ctx.fill();

    // Multi-layered Sculpted Front Bangs with Jagged Angel-Ring Highlight Ribbon
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-14, -132);
    ctx.bezierCurveTo(10, -140, 52, -136, 82, -102);
    ctx.bezierCurveTo(100, -80, 106, -46, 102, -8);
    ctx.bezierCurveTo(100, 10, 92, 22, 86, 28);
    ctx.bezierCurveTo(86, 10, 82, -4, 74, -12);
    ctx.bezierCurveTo(72, 4, 66, 16, 58, 24);
    ctx.bezierCurveTo(58, 6, 52, -10, 44, -20);
    ctx.bezierCurveTo(38, -2, 30, 14, 20 + bangSw, 25);
    ctx.bezierCurveTo(22, 6, 18, -14, 10, -24);
    ctx.bezierCurveTo(4, -4, -2, 12, -10 + bangSw, 26);
    ctx.bezierCurveTo(-12, 8, -14, -12, -22, -24);
    ctx.bezierCurveTo(-30, -4, -38, 12, -48, 22);
    ctx.bezierCurveTo(-48, 4, -52, -12, -58, -18);
    ctx.bezierCurveTo(-66, -4, -74, 10, -80, 20);
    ctx.bezierCurveTo(-84, 6, -88, -4, -94, 18);
    ctx.bezierCurveTo(-104, -8, -106, -44, -100, -76);
    ctx.bezierCurveTo(-92, -114, -58, -138, -26, -136);
    ctx.bezierCurveTo(-20, -135, -17, -133, -14, -132);
    ctx.closePath();

    const hg = ctx.createLinearGradient(-96, -134, 98, 30);
    hg.addColorStop(0, pal.hairD);
    hg.addColorStop(0.36, pal.hair);
    hg.addColorStop(0.74, pal.hairM);
    hg.addColorStop(1, pal.hairD);
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.clip();

    // Inner lock separation lines on bangs
    ctx.strokeStyle = pal.hairD;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.45;
    for (const [xTop, xTip] of [[-46, -54], [-18, -20], [10, 12], [42, 46], [68, 72]]) {
      ctx.beginPath();
      ctx.moveTo(xTop, -112);
      ctx.quadraticCurveTo((xTop + xTip) * 0.5, -52, xTip, -12);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Jagged anime angel-ring highlight ribbon across bangs & crown
    drawBangHighlight(ctx, rc);
    ctx.restore();

    tap(ctx, sCub([[-14, -132], [-58, -138], [-92, -114], [-100, -76], [-106, -44], [-104, -8], [-94, 18]], 10), 2.2 * lwScale, pal.hairL, 'b');
    tap(ctx, sCub([[-14, -132], [28, -138], [68, -118], [92, -84], [104, -48], [104, -14], [86, 28]], 10), 1.8 * lwScale, pal.hairLSoft, 'b');

    if (hairMod?.drawSideStrands) hairMod.drawSideStrands(ctx, char, pal, swL, swR, lwScale);

    // Hairpin jewelry & HeadTop accessories (Cat Ears, Ribbon Bow)
    if (char.eq.acc) {
      for (const jId of char.jewelry) {
        const jMod = JewelryRegistry.get(jId);
        if (jMod?.hook === 'hair') jMod.draw(ctx, char, pal, lwScale);
      }
      for (const aId of char.accessories) {
        const aMod = AccessoryRegistry.get(aId);
        if (aMod?.hook === 'headTop') aMod.draw(ctx, char, pal, lwScale);
      }
    }
  });
}
