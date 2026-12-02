import { Registry } from '../../core/registry.js';
import long_wave from './long_wave.js';
import sleek_bob from './sleek_bob.js';
import side_ponytail from './side_ponytail.js';
import bun from './bun.js';
import short_spiky from './short_spiky.js';
import wolf_cut from './wolf_cut.js';

export const HairRegistry = new Registry('HairRegistry').registerMany([
  long_wave,
  sleek_bob,
  side_ponytail,
  bun,
  short_spiky,
  wolf_cut
]);

export { drawBangHighlight } from './helpers.js';
