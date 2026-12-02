import { toW } from './math.js';

const CONTACT_ZONES = [
  { id: 'pubis', zone: 'pubis', get: c => c.anat?.lm?.pubis || c.anat?.lm?.penis, r: 0.28 },
  { id: 'butt', zone: 'butt', get: c => c.anat?.lm?.['butt.L'], r: 0.26 },
  { id: 'mouth', zone: 'mouth', get: c => c.anat?.lm?.['face.mouth'], r: 0.14 },
  { id: 'cheek', zone: 'cheek', get: c => c.anat?.lm?.['face.cheek.L'], r: 0.17 },
  { id: 'head', zone: 'head', get: c => c.anat?.lm?.['head.crown'], r: 0.26 },
  { id: 'bust', zone: 'bust', get: c => c.anat?.lm?.sternum, r: 0.24 },
  { id: 'waist', zone: 'waist', get: c => c.anat?.lm?.navel, r: 0.22 },
  { id: 'palm.L', zone: 'hand', get: c => c.bones?.['palm.L'] ? { x: c.bones['palm.L'].ex, y: c.bones['palm.L'].ey } : null, r: 0.15 },
  { id: 'palm.R', zone: 'hand', get: c => c.bones?.['palm.R'] ? { x: c.bones['palm.R'].ex, y: c.bones['palm.R'].ey } : null, r: 0.15 }
];

/**
 * Detects real-time anatomical contacts between every pair of characters on a Stage.
 * Emits 'contact' (on initial touch) and 'contactStay' (periodic while touching) without altering core behavior directly.
 */
export function detectCharacterContacts(stage, dt = 0.016) {
  const chars = stage.characters;
  if (!chars || chars.length < 2) {
    stage.contacts?.clear();
    return [];
  }
  if (!stage.contacts) stage.contacts = new Map();

  const seenKeys = new Set();
  const events = [];

  for (let i = 0; i < chars.length; i++) {
    for (let j = i + 1; j < chars.length; j++) {
      const a = chars[i];
      const b = chars[j];
      const Ha = a.getEffectiveBody().H;
      const Hb = b.getEffectiveBody().H;

      // Broad-phase X distance cull
      if (Math.abs(a.x - b.x) > (Ha + Hb) * 2.2) continue;

      for (const za of CONTACT_ZONES) {
        const pa = za.get(a);
        if (!pa) continue;
        for (const zb of CONTACT_ZONES) {
          const pb = zb.get(b);
          if (!pb) continue;
          const rSum = za.r * Ha + zb.r * Hb;
          const dx = pb.x - pa.x;
          const dy = pb.y - pa.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= rSum) {
            const key = `${a.id}:${za.id}<->${b.id}:${zb.id}`;
            seenKeys.add(key);
            const prev = stage.contacts.get(key);
            const overlap = rSum - dist;
            const worldPos = [(pa.x + pb.x) * 0.5, (pa.y + pb.y) * 0.5];
            const payload = {
              charA: a,
              charB: b,
              partA: za.id,
              partB: zb.id,
              zoneA: za.zone,
              zoneB: zb.zone,
              distance: dist,
              overlap,
              worldPos,
              isNew: !prev
            };
            if (!prev) {
              stage.contacts.set(key, { timer: 0 });
              events.push(payload);
              stage.emit('contact', payload);
              a.emit('contact', { self: a, other: b, selfZone: za.zone, otherZone: zb.zone, worldPos, isNew: true });
              b.emit('contact', { self: b, other: a, selfZone: zb.zone, otherZone: za.zone, worldPos, isNew: true });
            } else {
              prev.timer += dt;
              if (prev.timer >= 0.45) {
                prev.timer = 0;
                stage.emit('contactStay', payload);
              }
            }
          }
        }
      }
    }
  }

  for (const key of [...stage.contacts.keys()]) {
    if (!seenKeys.has(key)) stage.contacts.delete(key);
  }
  return events;
}
