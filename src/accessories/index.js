import { Registry } from '../core/registry.js';
import glasses from './glasses.js';
import cat_ears from './cat_ears.js';
import ribbon_bow from './ribbon_bow.js';
import bandage_face from './bandage_face.js';
import scarf from './scarf.js';

export const AccessoryRegistry = new Registry('AccessoryRegistry').registerMany([
  glasses,
  cat_ears,
  ribbon_bow,
  bandage_face,
  scarf
]);
