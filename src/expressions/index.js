import { Registry } from '../core/registry.js';
import { lerp } from '../core/math.js';

import neutral from './neutral.js';
import smile from './smile.js';
import confident from './confident.js';
import soft from './soft.js';
import shy from './shy.js';
import surprised from './surprised.js';
import wink from './wink.js';
import flustered from './flustered.js';
import angry from './angry.js';
import cry from './cry.js';
import pain from './pain.js';

export const ExpressionRegistry = new Registry('ExpressionRegistry').registerMany([
  neutral,
  smile,
  confident,
  soft,
  shy,
  surprised,
  wink,
  flustered,
  angry,
  cry,
  pain
]);

export function blendExpressions(a, b, t = 1) {
  if (!b || t <= 0) return { ...a };
  if (t >= 1) return { ...b };
  return {
    id: t > 0.5 ? b.id : a.id,
    label: t > 0.5 ? b.label : a.label,
    blush: lerp(a.blush ?? 0.2, b.blush ?? 0.2, t),
    browY: lerp(a.browY ?? 0, b.browY ?? 0, t),
    browTilt: lerp(a.browTilt ?? 0, b.browTilt ?? 0, t),
    browArch: lerp(a.browArch ?? 0, b.browArch ?? 0, t),
    gx: lerp(a.gx ?? 0, b.gx ?? 0, t),
    gy: lerp(a.gy ?? 0, b.gy ?? 0, t),
    wL: lerp(a.wL ?? 0, b.wL ?? 0, t),
    wR: lerp(a.wR ?? 0, b.wR ?? 0, t),
    eyeOpenL: lerp(a.eyeOpenL ?? 1, b.eyeOpenL ?? 1, t),
    eyeOpenR: lerp(a.eyeOpenR ?? 1, b.eyeOpenR ?? 1, t),
    pupilScale: lerp(a.pupilScale ?? 1, b.pupilScale ?? 1, t),
    mouthStyle: t > 0.5 ? b.mouthStyle : a.mouthStyle,
    mouthOpen: lerp(a.mouthOpen ?? 0, b.mouthOpen ?? 0, t),
    tearLevel: lerp(a.tearLevel ?? 0, b.tearLevel ?? 0, t),
    sweat: lerp(a.sweat ?? 0, b.sweat ?? 0, t)
  };
}
