import { clamp } from '../core/math.js';
import { HairRegistry } from './hair/index.js';
import { ClothesRegistry } from '../clothes/index.js';
import { AccessoryRegistry } from '../accessories/index.js';
import { JewelryRegistry } from '../jewelry/index.js';
import { renderXRay } from '../organs/index.js';
import { renderTorsoAndNeck } from './torso.js';
import { renderLeg, renderArm } from './limbs.js';
import { renderHead25D } from './head.js';

/**
 * Depth-sorted 2.5D Anime Character Master Renderer.
 */
export function renderCharacter(ctx, char, dyn, rc, lwScale) {
  const B = char.bones;
  const { lm, H } = char.anat;
  const { torsoL, torsoR } = char.contour;
  const pal = char.pal;
  const eq = char.eq;
  const vp = char.viewProj;

  const isSide = vp.profileBlend > 0.55;
  const isBack = vp.backVisibility > 0.55;

  // Determine 2.5D arm Z-order per side
  const resolveArmLayer = (sTag) => {
    if (char.armLayer === 'front') return 'front';
    if (char.armLayer === 'back') return 'back';
    // Action state can explicitly raise arm over head (e.g. punch/wave/pat)
    if (char.actionState?.overHeadArm === sTag) return 'overHead';
    const pB = B[`palm.${sTag}`], hd = B.head;
    if (pB && hd && Math.hypot(pB.ex - hd.wx, pB.ey - (hd.wy - 0.25 * H)) < 0.62 * H) return 'overHead';
    // In 2.5D side rotation, far arm naturally goes behind torso!
    if (vp.absSin > 0.35) {
      const isFarArm = (vp.sinY > 0 && sTag === 'L') || (vp.sinY < 0 && sTag === 'R');
      if (isFarArm) return 'back';
    }
    return 'front';
  };

  const armStateL = resolveArmLayer('L');
  const armStateR = resolveArmLayer('R');
  const hairMod = HairRegistry.get(char.hairStyle) || HairRegistry.get('long_wave');

  // 1. Back Hair Layer
  if (!isBack && hairMod?.drawBackWorld) {
    hairMod.drawBackWorld(ctx, char, pal, rc, lwScale, false);
  }

  // 2. Arms behind torso
  if (armStateL === 'back') renderArm(ctx, char, 'L', pal, lwScale, vp.absSin > 0.35 && vp.sinY > 0);
  if (armStateR === 'back') renderArm(ctx, char, 'R', pal, lwScale, vp.absSin > 0.35 && vp.sinY < 0);

  // 3. Legs (depth-ordered by yaw sinY!)
  if (vp.absSin > 0.35) {
    const farLeg = vp.sinY >= 0 ? 'L' : 'R';
    const nearLeg = farLeg === 'L' ? 'R' : 'L';
    renderLeg(ctx, char, farLeg, pal, rc, lwScale, true);
    renderLeg(ctx, char, nearLeg, pal, rc, lwScale, false);
  } else {
    renderLeg(ctx, char, 'L', pal, rc, lwScale, false);
    renderLeg(ctx, char, 'R', pal, rc, lwScale, false);
  }

  // 4. Torso & Neck
  const tPoly = isSide
    ? [...torsoL, [lm.crotch.x, lm.crotch.y], ...torsoR.slice().reverse()]
    : [...torsoL, [lm['groin.L'].x, lm['groin.L'].y], [lm.crotch.x, lm.crotch.y], [lm['groin.R'].x, lm['groin.R'].y], ...torsoR.slice().reverse()];

  renderTorsoAndNeck(ctx, char, pal, rc, lwScale);

  // 5. Clothing & Jewelry Layers (Underwear -> Bottom -> Top -> Neck Jewelry/Scarf)
  if (eq.acc) {
    for (const jId of char.jewelry) {
      const jMod = JewelryRegistry.get(jId);
      if (jMod?.hook === 'neck') jMod.draw(ctx, char, pal, lwScale);
    }
  }
  if (eq.pan) {
    const panMod = ClothesRegistry.get(char.outfit.underwearBottom || 'panties');
    if (panMod?.draw) panMod.draw(ctx, char, pal, lwScale, dyn);
  }
  if (eq.bra && char.outfit.underwearTop) {
    const braMod = ClothesRegistry.get(char.outfit.underwearTop);
    if (braMod?.draw) braMod.draw(ctx, char, pal, lwScale, dyn);
  }
  if (eq.sk) {
    const botMod = ClothesRegistry.get(char.outfit.bottom || 'pleated_skirt');
    if (botMod?.draw) botMod.draw(ctx, char, pal, lwScale, dyn);
  }
  if (eq.top) {
    const topMod = ClothesRegistry.get(char.outfit.top || char.topStyle);
    if (topMod?.draw) topMod.draw(ctx, char, pal, lwScale, dyn);
  }
  if (eq.acc) {
    for (const aId of char.accessories) {
      const aMod = AccessoryRegistry.get(aId);
      if (aMod?.hook === 'neck') aMod.draw(ctx, char, pal, lwScale);
    }
  }

  // 6. Standard Foreground Arms
  if (armStateL === 'front') renderArm(ctx, char, 'L', pal, lwScale, false);
  if (armStateR === 'front') renderArm(ctx, char, 'R', pal, lwScale, false);

  // 7. 2.5D Anime Head + Front Hair + Head Accessories
  renderHead25D(ctx, char, dyn, pal, rc, lwScale);

  // 8. Foreground World Hair (back hair in back view + side ponytail)
  if (hairMod?.drawBackWorld) {
    hairMod.drawBackWorld(ctx, char, pal, rc, lwScale, true);
  }

  // 9. Arms Over Head/Face (when punching/waving/patting across face!)
  if (armStateL === 'overHead') renderArm(ctx, char, 'L', pal, lwScale, false);
  if (armStateR === 'overHead') renderArm(ctx, char, 'R', pal, lwScale, false);

  // 10. Layered Inside-Out Anatomical X-Ray Cutaway
  renderXRay(ctx, char, dyn, tPoly);

  // 11. Touch Reaction Bubbles
  for (const b of char.react.bubbles) {
    const a = clamp(b.life / b.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.sin(a * Math.PI);
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = b.col;
    ctx.fillText(b.txt, b.x, b.y);
    ctx.restore();
  }
}
