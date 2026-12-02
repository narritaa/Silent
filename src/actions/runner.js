import { Registry } from '../core/registry.js';
import { clamp } from '../core/math.js';
import smile from './smile.js';
import cry from './cry.js';
import wave from './wave.js';
import pat_head from './pat_head.js';
import flinch from './flinch.js';
import punch from './punch.js';
import kick from './kick.js';
import slap from './slap.js';
import dodge from './dodge.js';
import block from './block.js';
import hug from './hug.js';
import hold_hands from './hold_hands.js';
import confess from './confess.js';
import comfort from './comfort.js';
import lean_shoulder from './lean_shoulder.js';
import testtest from "./testtest.js";
export function easeOutBack(x) {
  const t = clamp(x, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function easeOutExpo(x) {
  const t = clamp(x, 0, 1);
  return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function easeInOutCubic(x) {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const ActionRegistry = new Registry('ActionRegistry').registerMany([
  smile,
  cry,
  wave,
  pat_head,
  flinch,
  punch,
  kick,
  slap,
  dodge,
  block,
  hug,
  hold_hands,
  confess,
  comfort,
  lean_shoulder,
  testtest
]);

/**
 * Coordinates active timelines per character, firing stage/actor events cleanly.
 */
export class ActionRunner {
  constructor(stage = null) {
    this.stage = stage;
    this.active = new Map(); // char.id -> task
  }

  play(actor, actionId, opts = {}) {
    const def = typeof actionId === 'string' ? ActionRegistry.get(actionId) : actionId;
    if (!def) throw new Error(`Unknown action: ${actionId}`);
    const dur = opts.duration ?? def.duration ?? 1.0;
    const task = {
      actor,
      def,
      opts,
      t: 0,
      dur,
      ctx: {
        emitStage: (ev, payload) => {
          actor.emit(ev, payload);
          if (this.stage) this.stage.emit(ev, payload);
          if (payload?.target && payload.target !== actor) {
            payload.target.emit(ev === 'impact' ? 'hit' : ev, payload);
          }
        },
        spawnVFX: vfxObj => {
          if (this.stage?.spawnVFX) return this.stage.spawnVFX(vfxObj);
          if (this.stage?.vfxSystem) return this.stage.vfxSystem.spawn(vfxObj);
          return null;
        },
        shakeCamera: (power = 6, durSec = 0.18) => {
          if (this.stage?.shakeCamera) this.stage.shakeCamera(power, durSec);
        },
        hasActiveAction: char => (char ? this.active.has(char.id) : false),
        stopAction: char => {
          if (char) this.stop(char);
        }
      }
    };
    this.active.set(actor.id, task);
    if (def.onStart) def.onStart(actor, opts, task.ctx);
    return task;
  }

  stop(actor) {
    const id = typeof actor === 'string' ? actor : actor.id;
    const task = this.active.get(id);
    if (task) {
      task.actor.actionState = null;
      task.actor.actionOverrides = null;
      if (task.def.onEnd) task.def.onEnd(task.actor, task.opts, task.ctx);
      this.active.delete(id);
    }
  }

  step(dt) {
    for (const [id, task] of [...this.active.entries()]) {
      task.t += dt;
      if (task.t >= task.dur) {
        task.actor.actionState = null;
        task.actor.actionOverrides = null;
        if (task.def.onEnd) task.def.onEnd(task.actor, task.opts, task.ctx);
        task.actor.emit('actionEnd', { action: task.def.id, opts: task.opts });
        this.active.delete(id);
      } else {
        task.def.update(task.actor, task.t, task.dur, task.opts, task.ctx);
      }
    }
  }
}
