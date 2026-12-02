import { Registry } from '../core/registry.js';
import { toW, clamp } from '../core/math.js';

import bruise from './bruise.js';
import scratch from './scratch.js';
import scar from './scar.js';
import swelling from './swelling.js';
import bandaid from './bandaid.js';
import tears from './tears.js';
import sweat from './sweat.js';

export const MarkRegistry = new Registry('MarkRegistry').registerMany([
  bruise,
  scratch,
  scar,
  swelling,
  bandaid,
  tears,
  sweat
]);

/**
 * Render all surface marks anchored to a specific bone (or list of bones).
 */
export function renderMarksForBone(ctx, char, boneId, lwScale = 1, sideFilter = null) {
  if (!char.marks || char.marks.length === 0) return;
  const bone = char.bones?.[boneId];
  if (!bone) return;
  const vp = char.viewProj || { frontVisibility: 1, backVisibility: 0 };

  for (const m of char.marks) {
    if (m.boneId !== boneId) continue;
    if (sideFilter && m.side && m.side !== sideFilter) continue;

    // Visibility culling for front/back side marks when character spins 180 deg
    if (m.facing === 'front' && vp.backVisibility > 0.75) continue;
    if (m.facing === 'back' && vp.frontVisibility > 0.75) continue;

    const mod = MarkRegistry.get(m.type);
    if (!mod) continue;

    const [wx, wy] = toW(bone, m.lx || 0, m.ly || 0);
    const fade = m.maxAge && !m.persistent ? clamp(1 - (m.age || 0) / m.maxAge, 0, 1) : 1;
    if (fade <= 0.01) continue;

    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.translate(wx, wy);
    ctx.rotate(bone.wrot);
    mod.draw(ctx, m, char, lwScale);
    ctx.restore();
  }
}
