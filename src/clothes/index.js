import { Registry } from '../core/registry.js';

import bra from './underwear/bra.js';
import panties from './underwear/panties.js';
import boxers from './underwear/boxers.js';

import evening_slip from './tops/evening_slip.js';
import satin_cami from './tops/satin_cami.js';
import halter_knit from './tops/halter_knit.js';
import tshirt from './tops/tshirt.js';
import blazer from './tops/blazer.js';

import pleated_skirt from './bottoms/pleated_skirt.js';
import shorts from './bottoms/shorts.js';
import trousers from './bottoms/trousers.js';

import thigh_highs from './footwear/thigh_highs.js';
import crew_socks from './footwear/crew_socks.js';
import mary_janes from './footwear/mary_janes.js';
import sneakers from './footwear/sneakers.js';

export const ClothesRegistry = new Registry('ClothesRegistry').registerMany([
  bra,
  panties,
  boxers,
  evening_slip,
  satin_cami,
  halter_knit,
  tshirt,
  blazer,
  pleated_skirt,
  shorts,
  trousers,
  thigh_highs,
  crew_socks,
  mary_janes,
  sneakers
]);

export function getClothesBySlot(slot) {
  return ClothesRegistry.filter(c => c.slot === slot);
}
