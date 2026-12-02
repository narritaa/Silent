import { Registry } from '../core/registry.js';
import { clamp, lerp } from '../core/math.js';
import female from './female.js';
import male from './male.js';
import androgynous from './androgynous.js';

export const GenderRegistry = new Registry('GenderRegistry').registerMany([female, male, androgynous]);

/**
 * Compute continuously morphed body, face, and reproductive traits for a gender preset
 * or continuous femininity factor [0 = male .. 1 = female].
 */
export function resolveGenderMorph(genderId = 'female', femininityOverride = null) {
  const preset = GenderRegistry.get(genderId) || female;
  const f = clamp(femininityOverride !== null && femininityOverride !== undefined ? femininityOverride : preset.femininity, 0, 1);

  const lerpObj = (a, b) => {
    const out = {};
    for (const k of Object.keys(a)) out[k] = lerp(a[k], b[k], f);
    return out;
  };

  return {
    id: preset.id,
    femininity: f,
    body: lerpObj(male.body, female.body),
    face: lerpObj(male.face, female.face),
    anatomy: {
      reproductiveType: f > 0.65 ? 'female' : f < 0.35 ? 'male' : 'androgynous',
      femininity: f
    },
    defaultOutfit: preset.defaultOutfit
  };
}

export { female, male, androgynous };
