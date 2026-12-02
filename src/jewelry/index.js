import { Registry } from '../core/registry.js';
import pendant_necklace from './pendant_necklace.js';
import drop_earrings from './drop_earrings.js';
import choker from './choker.js';
import bracelet from './bracelet.js';
import hairpin from './hairpin.js';

export const JewelryRegistry = new Registry('JewelryRegistry').registerMany([
  pendant_necklace,
  drop_earrings,
  choker,
  bracelet,
  hairpin
]);
