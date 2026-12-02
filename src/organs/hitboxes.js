import { toW } from '../core/math.js';

/**
 * Mapping from targetable body part or organ ID -> landmark, bone, hitbox radius ratio,
 * sensitivity, and associated underlying internal organ.
 */
export const PART_TO_ORGAN_MAP = {
  'head.crown': { lm: 'head.crown', bone: 'head', r: 0.30, label: 'Đỉnh đầu', organ: 'internal.brain', zone: 'head' },
  'face.cheek.L': { lm: 'face.cheek.L', bone: 'head', r: 0.16, label: 'Má trái', organ: 'internal.brain', zone: 'cheek' },
  'face.cheek.R': { lm: 'face.cheek.R', bone: 'head', r: 0.16, label: 'Má phải', organ: 'internal.brain', zone: 'cheek' },
  'face.jaw': { lm: 'head.chin', bone: 'head', r: 0.18, label: 'Cằm / Hàm', organ: 'internal.brain', zone: 'cheek' },
  'face.nose': { lm: 'face.nose', bone: 'head', r: 0.12, label: 'Mũi', organ: 'internal.brain', zone: 'cheek' },
  'internal.brain': { lm: 'internal.brain', bone: 'head', r: 0.24, label: 'Não bộ', organ: 'internal.brain', zone: 'head' },

  'neck': { lm: 'neck.sternalNotch', bone: 'neckBase', r: 0.16, label: 'Cổ', organ: 'internal.trachea', zone: 'neck' },
  'sternum': { lm: 'sternum', bone: 'chest', r: 0.20, label: 'Ức / Ngực giữa', organ: 'internal.heart', zone: 'bust' },
  'internal.heart': { lm: 'internal.heart', bone: 'chest', r: 0.16, label: 'Tim', organ: 'internal.heart', zone: 'bust' },
  'internal.lung.L': { lm: 'internal.lung.L', bone: 'chest', r: 0.18, label: 'Phổi trái', organ: 'internal.lung.L', zone: 'bust' },
  'internal.lung.R': { lm: 'internal.lung.R', bone: 'chest', r: 0.18, label: 'Phổi phải', organ: 'internal.lung.R', zone: 'bust' },
  'ribs.L': { lm: 'internal.ribs.L', bone: 'chest', r: 0.19, label: 'Xương sườn trái', organ: 'internal.lung.L', zone: 'bust' },
  'ribs.R': { lm: 'internal.ribs.R', bone: 'chest', r: 0.19, label: 'Xương sườn phải', organ: 'internal.lung.R', zone: 'bust' },
  'bust.L': { lm: 'bust.L', bone: 'chest', r: 0.21, label: 'Ngực trái', organ: 'internal.lung.L', zone: 'bust' },
  'bust.R': { lm: 'bust.R', bone: 'chest', r: 0.21, label: 'Ngực phải', organ: 'internal.lung.R', zone: 'bust' },
  'nipple.L': { lm: 'nipple.L', bone: 'chest', r: 0.09, label: 'Đầu ngực trái', organ: 'internal.lung.L', zone: 'nipple' },
  'nipple.R': { lm: 'nipple.R', bone: 'chest', r: 0.09, label: 'Đầu ngực phải', organ: 'internal.lung.R', zone: 'nipple' },

  'abdomen': { lm: 'navel', bone: 'abdomen', r: 0.22, label: 'Bụng', organ: 'internal.intestines', zone: 'waist' },
  'internal.liver': { lm: 'internal.liver', bone: 'chest', r: 0.16, label: 'Gan', organ: 'internal.liver', zone: 'waist' },
  'internal.stomach': { lm: 'internal.stomach', bone: 'abdomen', r: 0.16, label: 'Dạ dày', organ: 'internal.stomach', zone: 'waist' },
  'internal.spleen': { lm: 'internal.spleen', bone: 'abdomen', r: 0.12, label: 'Lách', organ: 'internal.spleen', zone: 'waist' },
  'internal.intestines': { lm: 'internal.intestines', bone: 'abdomen', r: 0.20, label: 'Ruột', organ: 'internal.intestines', zone: 'waist' },
  'internal.kidney.L': { lm: 'internal.kidney.L', bone: 'abdomen', r: 0.13, label: 'Thận trái', organ: 'internal.kidney.L', zone: 'waist' },
  'internal.kidney.R': { lm: 'internal.kidney.R', bone: 'abdomen', r: 0.13, label: 'Thận phải', organ: 'internal.kidney.R', zone: 'waist' },

  'pelvis': { lm: 'pubis', bone: 'pelvis', r: 0.22, label: 'Hạ bộ', organ: 'internal.bladder', zone: 'pubis' },
  'penis': { lm: 'penis', bone: 'pelvis', r: 0.16, label: 'Hạ bộ (Nam)', organ: 'internal.prostate', zone: 'pubis' },
  'internal.uterus': { lm: 'internal.uterus', bone: 'pelvis', r: 0.15, label: 'Tử cung', organ: 'internal.uterus', zone: 'pubis' },
  'internal.prostate': { lm: 'internal.prostate', bone: 'pelvis', r: 0.15, label: 'Tuyến tiền liệt', organ: 'internal.prostate', zone: 'pubis' },
  'internal.testes': { lm: 'internal.testes', bone: 'pelvis', r: 0.14, label: 'Tinh hoàn', organ: 'internal.testes', zone: 'pubis' },
  'internal.bladder': { lm: 'internal.bladder', bone: 'pelvis', r: 0.14, label: 'Bàng quang', organ: 'internal.bladder', zone: 'pubis' },
  'butt.L': { lm: 'butt.L', bone: 'pelvis', r: 0.25, label: 'Mông trái', organ: 'internal.pelvisBone', zone: 'butt' },
  'butt.R': { lm: 'butt.R', bone: 'pelvis', r: 0.25, label: 'Mông phải', organ: 'internal.pelvisBone', zone: 'butt' },

  'shoulder.L': { bone: 'upperArm.L', offset: [0, 0.05], r: 0.18, label: 'Vai trái', organ: 'internal.ribs.L', zone: 'neck' },
  'shoulder.R': { bone: 'upperArm.R', offset: [0, 0.05], r: 0.18, label: 'Vai phải', organ: 'internal.ribs.R', zone: 'neck' },
  'upperArm.L': { bone: 'upperArm.L', offset: [0, 0.5], r: 0.18, label: 'Cánh tay trái', organ: null, zone: 'neck' },
  'upperArm.R': { bone: 'upperArm.R', offset: [0, 0.5], r: 0.18, label: 'Cánh tay phải', organ: null, zone: 'neck' },
  'thigh.L': { lm: 'groin.L', bone: 'thigh.L', offset: [0, 0.45], r: 0.22, label: 'Đùi trái', organ: null, zone: 'thigh' },
  'thigh.R': { lm: 'groin.R', bone: 'thigh.R', offset: [0, 0.45], r: 0.22, label: 'Đùi phải', organ: null, zone: 'thigh' },
  'knee.L': { bone: 'knee.L', offset: [0, 0], r: 0.18, label: 'Đầu gối trái', organ: null, zone: 'thigh' },
  'knee.R': { bone: 'knee.R', offset: [0, 0], r: 0.18, label: 'Đầu gối phải', organ: null, zone: 'thigh' }
};

export const TARGETABLE_PARTS = Object.entries(PART_TO_ORGAN_MAP).map(([id, def]) => ({
  id,
  label: def.label,
  organ: def.organ
}));

/**
 * Resolve any surface body part OR internal organ id to a world point, boneId, and organId.
 */
export function resolveTargetPoint(char, partOrOrganId = 'face.cheek.L') {
  if (!char?.bones || !char?.anat?.lm) return null;
  const lm = char.anat.lm;
  const H = char.getEffectiveBody().H;

  const entry = PART_TO_ORGAN_MAP[partOrOrganId];
  if (entry) {
    if (entry.lm && lm[entry.lm]) {
      const m = lm[entry.lm];
      return {
        partId: partOrOrganId,
        organId: entry.organ,
        boneId: entry.bone || m.b?.id || 'chest',
        worldPos: [m.x, m.y],
        zone: entry.zone,
        label: entry.label
      };
    }
    const b = char.bones[entry.bone];
    if (b) {
      const ly = (entry.offset?.[1] ?? 0.5) * b.len;
      const lx = (entry.offset?.[0] ?? 0) * H;
      return {
        partId: partOrOrganId,
        organId: entry.organ,
        boneId: entry.bone,
        worldPos: toW(b, lx, ly),
        zone: entry.zone,
        label: entry.label
      };
    }
  }

  if (lm[partOrOrganId]) {
    const m = lm[partOrOrganId];
    return {
      partId: partOrOrganId,
      organId: partOrOrganId.startsWith('internal.') ? partOrOrganId : null,
      boneId: m.b?.id || 'chest',
      worldPos: [m.x, m.y],
      zone: 'waist',
      label: partOrOrganId
    };
  }

  const fb = lm['face.cheek.L'] || lm.sternum || { x: char.x, y: char.y - H };
  return {
    partId: 'face.cheek.L',
    organId: 'internal.brain',
    boneId: 'head',
    worldPos: [fb.x, fb.y],
    zone: 'cheek',
    label: 'Má trái'
  };
}

/**
 * Hit-test world coordinates against character parts & underlying organs (view-aware).
 */
export function hitTestPart(char, wp) {
  if (!char?.anat?.lm) return null;
  const lm = char.anat.lm;
  const H = char.getEffectiveBody().H;
  const vp = char.viewProj || { isBack: false, frontVisibility: 1, backVisibility: 0 };

  let best = null;
  let bestDist = Infinity;

  for (const [id, entry] of Object.entries(PART_TO_ORGAN_MAP)) {
    if (id.startsWith('internal.')) continue;
    if (vp.backVisibility > 0.65 && (id.startsWith('bust.') || id.startsWith('nipple.') || id === 'pelvis')) continue;
    if (vp.frontVisibility > 0.65 && id.startsWith('butt.')) continue;

    let pt = null;
    if (entry.lm && lm[entry.lm]) pt = [lm[entry.lm].x, lm[entry.lm].y];
    else if (entry.bone && char.bones[entry.bone]) {
      const b = char.bones[entry.bone];
      pt = toW(b, (entry.offset?.[0] ?? 0) * H, (entry.offset?.[1] ?? 0.5) * b.len);
    }
    if (!pt) continue;
    const rad = (entry.r || 0.18) * H;
    const d = Math.hypot(wp[0] - pt[0], wp[1] - pt[1]);
    if (d <= rad && d < bestDist) {
      bestDist = d;
      best = {
        partId: id,
        organId: entry.organ,
        boneId: entry.bone,
        zone: entry.zone,
        worldPos: pt,
        label: entry.label
      };
    }
  }
  return best;
}
