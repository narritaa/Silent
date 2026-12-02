import { solveArmReach } from '../rig/ik.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export default {
  id: 'testtest',
  name: 'Testtest',
  duration: 2.8,

  onStart(actor, opts = {}, ctx) {
    const target = opts.target;
    const dx = target ? target.x - actor.x : 1;
    ctx.dir = dx >= 0 ? 1 : -1;
    ctx.armSide = dx >= 0 ? 'R' : 'L';
    ctx.startDist = target ? Math.abs(dx) : 125;
    ctx.vfxSpawned = false;

    if (target) {
      ctx.emitStage?.('action:testtest:start', { actor, target });
    }
  },

  update(actor, t, dur, opts = {}, ctx) {
    const p = clamp01(t / dur);
    const target = opts.target;
    const side = ctx.armSide || 'R';
    const dir = ctx.dir || 1;

    const reachIn = smoothstep(0.0, 0.22, p);
    const reachOut = 1 - smoothstep(0.82, 1.0, p);
    const weight = reachIn * reachOut;

    const patWave = p > 0.22 && p < 0.82 ? Math.sin((p - 0.22) * Math.PI * 7) : 0;

    // 1. Giữ khoảng cách vừa tầm tay (~125px) thay vì bước sát 68px
    const idealDist = 125;
    const stepDelta = Math.max(0, (ctx.startDist ?? 125) - idealDist);
    const moveX = dir * stepDelta * weight;

    actor.actionState = {
      expr: 'soft',
      handPoseL: side === 'L' ? 'open' : 'relaxed',
      handPoseR: side === 'R' ? 'open' : 'relaxed',
      yawOffset: dir * 6 * weight,
      pitchOffset: 4 * weight,
      xOffset: moveX,
      yOffset: 0,
      overHeadArm: weight > 0.3 ? side : null
    };

    // 2. Lấy tọa độ world-space thực của đầu target (KHÔNG trừ moveX)
    const headBone = target?.bones?.head;
    const headWorldX = headBone?.wx ?? headBone?.x ?? (target ? target.x : actor.x + dir * idealDist);
    const headWorldY = headBone?.wy ?? headBone?.y ?? (target ? target.y - 130 : actor.y - 130);

    const reachX = headWorldX + patWave * 8 * weight;
    const reachY = (headWorldY - 8) + Math.abs(patWave) * 2.5 * weight;

    const armIK = typeof solveArmReach === 'function'
      ? solveArmReach(actor.bones, side, [reachX, reachY], dir, weight)
      : {};

    actor.actionOverrides = {
      chest: { rot: dir * 6 * weight },
      head: { rot: dir * 8 * weight },
      ...armIK
    };

    if (target) {
      target.actionState = {
        expr: p > 0.22 ? 'shy' : 'soft',
        handPoseL: 'relaxed',
        handPoseR: 'relaxed',
        yawOffset: -dir * 5 * weight,
        pitchOffset: -5 * weight,
        xOffset: 0,
        yOffset: 2 * weight,
        overHeadArm: null
      };

      target.actionOverrides = {
        neckMid: { rot: -dir * 4 * weight },
        head: { rot: (-dir * 7 + patWave * 3) * weight }
      };

      if (p >= 0.35 && !ctx.vfxSpawned) {
        ctx.vfxSpawned = true;
        ctx.spawnVFX?.({
          kind: 'heart',
          x: headWorldX,
          y: headWorldY - 28
        });
      }
    }
  },

  onEnd(actor, opts = {}, ctx) {
    const target = opts.target;
    if (target) {
      target.actionState = null;
      target.actionOverrides = null;
      ctx.emitStage?.('action:testtest:end', { actor, target });
    }
  }
};