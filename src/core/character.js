import { EventEmitter } from './events.js';
import { clamp, fromW } from './math.js';
import { PAL, PaletteRegistry } from '../body/palettes.js';
import { resolveGenderMorph } from '../gender/index.js';
import { solveSkeleton } from '../rig/skeleton.js';
import { applyImpactImpulse } from '../rig/physics.js';
import { solveAnatomy } from '../organs/index.js';
import { resolveTargetPoint } from '../organs/hitboxes.js';
import { ActionRunner } from '../actions/runner.js';

let _stageFactory = null;
const _canvasStageMap = typeof WeakMap !== 'undefined' ? new WeakMap() : new Map();

/**
 * Core 2.5D Anime Character Instance.
 * Strictly encapsulates skeleton, anatomy/organs, appearance, marks, and pose state.
 * Dialogue/AI/damage policies belong to the outer shell (`src/shell`).
 */
export class Character extends EventEmitter {
  static registerStageFactory(fn) {
    _stageFactory = fn;
  }

  constructor(o = {}) {
    super();
    this.id = o.id || 'c_' + Math.random().toString(36).slice(2, 7);
    this.name = o.name || 'Aoi';
    this.x = o.x ?? 0;
    this.y = o.y ?? 0;
    this._homeX = this.x;

    // 2.5D Continuous Orientation
    this.yaw = o.yaw ?? (o.view === 'side' ? 90 : o.view === 'back' ? 180 : 0);
    this.pitch = o.pitch ?? 0;
    this.view = o.view || 'front';
    this.viewProj = null;

    // Gender & Morphing
    this.gender = o.gender || 'female';
    this.femininity = o.femininity !== undefined ? o.femininity : null;
    const morph = this.getGenderMorph();

    this.pose = o.pose || 'stand';
    this.expr = o.expr || 'confident';
    this.pal = typeof o.pal === 'object' ? o.pal : (PaletteRegistry.get(o.pal || o.palette) || PAL.evening_chestnut);
    this.palKey = typeof (o.pal || o.palette) === 'string' ? (o.pal || o.palette) : 'evening_chestnut';

    // Outfit & Appearance Slots (plug-and-play IDs)
    const defOut = morph.defaultOutfit;
    this.outfit = {
      underwearTop: o.outfit?.underwearTop !== undefined ? o.outfit.underwearTop : defOut.underwearTop,
      underwearBottom: o.outfit?.underwearBottom || defOut.underwearBottom,
      top: o.outfit?.top || o.topStyle || defOut.top,
      bottom: o.outfit?.bottom || defOut.bottom,
      socks: o.outfit?.socks || defOut.socks,
      shoes: o.outfit?.shoes || defOut.shoes
    };
    this.topStyle = this.outfit.top;
    this.hairStyle = o.hairStyle || o.hair || defOut.hair;

    this.accessories = new Set(o.accessories || []);
    this.jewelry = new Set(o.jewelry !== undefined ? o.jewelry : (this.femininity ?? morph.femininity) > 0.5 ? ['pendant_necklace', 'drop_earrings', 'hairpin'] : []);

    this.armLayer = o.armLayer || 'auto';
    this.handPoseL = o.handPoseL || 'relaxed';
    this.handPoseR = o.handPoseR || 'relaxed';

    this.topOp = o.topOp ?? 1;
    this.skirtOp = o.skirtOp ?? 1;
    this.underOp = o.underOp ?? 1;
    this.sockOp = o.sockOp ?? 0.94;

    this.bodyOverrides = { ...(o.body || {}) };
    this.body = this.getEffectiveBody();

    this.eq = {
      bra: morph.femininity > 0.45 ? 1 : 0,
      pan: 1,
      top: 1,
      sk: 1,
      sck: 1,
      shoe: 1,
      acc: 1,
      ...(o.eq || {})
    };

    this.xr = {
      body: o.xray?.enabled ? 1 : (o.xr?.body ?? 0),
      op: o.xray?.opacity ?? o.xr?.op ?? 0.84,
      layers: o.xray?.layers ? new Set(o.xray.layers) : new Set(['all'])
    };

    this.mot = o.mot ?? 1;
    this.footPin = false;
    this.pinnedFeet = { L: null, R: null };
    this.flipIK = { armL: 1, armR: 1, legL: 1, legR: 1 };
    this.t = Math.random() * 6;
    this.loco = { vx: 0, vy: 0, jumpY: 0, crouch: 0, walkPhase: 0, walkWeight: 0, moveDir: 1 };
    this.blushB = 0;
    this.arousal = 0;
    this.lastZone = null;
    this.blT = 2 + Math.random() * 2;
    this.blP = 0;
    this.blV = 0;
    this.gaze = { x: 0, y: 0, tx: 0, ty: 0 };
    this.react = { timer: 0, expr: null, flinch: 0, pulse: 0, bubbles: [], speech: null };

    // Surface Marks & Internal Organ Damage State
    this.marks = [];
    this.organDamage = {};
    this.organShock = {};

    // Rig state
    this.uo = {};
    this.actionOverrides = null;
    this.actionState = null;
    this._localRunner = null;
    this._stage = null;

    this.rigL = new Map();
    this.rigS = new Map();
    this.lastYaw = null;
    this._skelCache = null;
    this._skelKey = '';
    this.bones = null;
    this.anat = null;
    this.contour = null;
    this.groundY = 0;
  }

  getGenderMorph() {
    return resolveGenderMorph(this.gender, this.femininity);
  }

  getEffectiveBody() {
    const base = this.getGenderMorph().body;
    return { ...base, ...this.bodyOverrides };
  }

  /**
   * Mount this character directly onto an HTML <canvas> element.
   * Multiple characters calling mount(sameCanvas) share the same Stage automatically!
   */
  mount(canvas, stageOptions = {}) {
    if (!canvas) throw new Error('mount(canvas) requires a Canvas element');
    let stage = _canvasStageMap.get(canvas);
    if (!stage) {
      if (!_stageFactory) throw new Error('Stage factory not registered. Import Stage or hone-engine entry.');
      stage = _stageFactory(canvas, stageOptions);
      _canvasStageMap.set(canvas, stage);
    }
    stage.add(this);
    return stage;
  }

  renderTo(canvas, stageOptions = {}) {
    return this.mount(canvas, stageOptions);
  }

  unmount() {
    if (this._stage) {
      this._stage.remove(this);
      this._stage = null;
    }
    return this;
  }

  setGender(genderId, resetOutfit = true) {
    this.gender = genderId;
    this.femininity = null;
    const morph = this.getGenderMorph();
    this.bodyOverrides = {};
    this.body = this.getEffectiveBody();
    if (resetOutfit) {
      const def = morph.defaultOutfit;
      this.outfit = { ...def };
      this.topStyle = def.top;
      this.hairStyle = def.hair;
      this.eq.bra = morph.femininity > 0.45 ? 1 : 0;
      if (morph.femininity <= 0.45) {
        this.jewelry.delete('drop_earrings');
        this.jewelry.delete('pendant_necklace');
        this.jewelry.delete('hairpin');
      } else {
        this.jewelry.add('pendant_necklace');
        this.jewelry.add('drop_earrings');
        this.jewelry.add('hairpin');
      }
    }
    this._skelCache = null;
    this.emit('genderChange', genderId);
    return this;
  }

  setFemininity(val) {
    this.femininity = clamp(val, 0, 1);
    this.body = this.getEffectiveBody();
    this._skelCache = null;
    return this;
  }

  setYaw(deg) {
    this.yaw = ((((deg % 360) + 540) % 360) - 180);
    this.pinnedFeet = { L: null, R: null };
    return this;
  }

  setPitch(deg) {
    this.pitch = clamp(deg, -35, 35);
    return this;
  }

  setView(v) {
    if (v === 'front') this.setYaw(0);
    else if (v === 'threeQuarter' || v === '3/4') this.setYaw(32);
    else if (v === 'side') this.setYaw(90);
    else if (v === 'back') this.setYaw(180);
    return this;
  }

  setPose(p) {
    this.pose = p;
    this.uo = {};
    this.pinnedFeet = { L: null, R: null };
    this.emit('poseChange', p);
    return this;
  }

  setExpression(e) {
    this.expr = e;
    this.react.expr = null;
    return this;
  }

  setPalette(p) {
    if (typeof p === 'object') {
      this.pal = p;
      this.palKey = 'custom';
    } else if (PaletteRegistry.has(p)) {
      this.pal = PaletteRegistry.get(p);
      this.palKey = p;
    }
    return this;
  }

  setHair(hairId) {
    this.hairStyle = hairId;
    return this;
  }

  setOutfit(o = {}) {
    for (const k of ['bra', 'pan', 'top', 'sk', 'sck', 'shoe', 'acc']) {
      if (o[k] !== undefined && typeof o[k] !== 'string') this.eq[k] = o[k] ? 1 : 0;
    }
    if (typeof o.top === 'string') {
      this.outfit.top = o.top;
      this.topStyle = o.top;
      this.eq.top = 1;
    }
    if (o.topStyle) {
      this.outfit.top = o.topStyle;
      this.topStyle = o.topStyle;
    }
    if (typeof o.bottom === 'string') {
      this.outfit.bottom = o.bottom;
      this.eq.sk = 1;
    }
    if (typeof o.underwearTop === 'string' || o.underwearTop === null) this.outfit.underwearTop = o.underwearTop;
    if (typeof o.underwearBottom === 'string') this.outfit.underwearBottom = o.underwearBottom;
    if (typeof o.socks === 'string') {
      this.outfit.socks = o.socks;
      this.eq.sck = 1;
    }
    if (typeof o.shoes === 'string') {
      this.outfit.shoes = o.shoes;
      this.eq.shoe = 1;
    }
    if (o.hairStyle || o.hair) this.hairStyle = o.hairStyle || o.hair;
    if (o.topOp !== undefined) this.topOp = o.topOp;
    if (o.skirtOp !== undefined) this.skirtOp = o.skirtOp;
    if (o.underOp !== undefined) this.underOp = o.underOp;
    if (o.sockOp !== undefined) this.sockOp = o.sockOp;
    return this;
  }

  equipAccessory(id, enabled = true) {
    if (enabled) this.accessories.add(id);
    else this.accessories.delete(id);
    return this;
  }

  equipJewelry(id, enabled = true) {
    if (enabled) this.jewelry.add(id);
    else this.jewelry.delete(id);
    return this;
  }

  setXRay({ enabled, opacity, layers } = {}) {
    if (enabled !== undefined) this.xr.body = enabled ? 1 : 0;
    if (opacity !== undefined) this.xr.op = clamp(opacity, 0.1, 1);
    if (layers !== undefined) {
      this.xr.layers = layers === 'all' ? new Set(['all']) : new Set(layers);
    }
    return this;
  }

  toggleXRayLayer(layerId, enabled) {
    if (this.xr.layers.has('all')) {
      this.xr.layers = new Set(['skeleton', 'nervous', 'respiratory', 'circulatory', 'digestive', 'urinary', 'reproductive']);
    }
    if (enabled) this.xr.layers.add(layerId);
    else this.xr.layers.delete(layerId);
    return this;
  }

  /**
   * Add a surface mark (bruise, scratch, scar, swelling, bandaid, tears, sweat) anchored in bone-local coordinates.
   */
  addMark(opts = {}) {
    const H = this.getEffectiveBody().H;
    let boneId = opts.boneId || 'head';
    let lx = opts.lx;
    let ly = opts.ly;

    if (opts.worldPos && this.bones?.[boneId]) {
      [lx, ly] = fromW(this.bones[boneId], opts.worldPos[0], opts.worldPos[1]);
    } else if (opts.partId && (lx === undefined || ly === undefined)) {
      const resolved = resolveTargetPoint(this, opts.partId);
      if (resolved && this.bones?.[resolved.boneId]) {
        boneId = resolved.boneId;
        [lx, ly] = fromW(this.bones[boneId], resolved.worldPos[0], resolved.worldPos[1]);
      }
    }

    const mark = {
      id: opts.id || 'm_' + Math.random().toString(36).slice(2, 8),
      type: opts.type || 'bruise',
      boneId,
      partId: opts.partId || null,
      lx: lx ?? 0,
      ly: ly ?? (boneId === 'head' ? -0.14 * H : 0.3 * (this.bones?.[boneId]?.len || 20)),
      radius: opts.radius ?? 0.14 * H,
      angle: opts.angle ?? (Math.random() - 0.5) * 0.7,
      severity: opts.severity ?? 0.85,
      facing: opts.facing || (this.viewProj?.backVisibility > 0.55 ? 'back' : 'front'),
      age: 0,
      maxAge: opts.maxAge ?? null,
      persistent: opts.persistent !== undefined ? opts.persistent : opts.type === 'scar' || opts.type === 'bandaid',
      seed: Math.random() * 10
    };
    this.marks.push(mark);
    this.emit('markAdded', mark);
    return mark;
  }

  removeMark(id) {
    this.marks = this.marks.filter(m => m.id !== id);
    return this;
  }

  clearMarks(type = null) {
    if (!type) this.marks = [];
    else this.marks = this.marks.filter(m => m.type !== type);
    return this;
  }

  damageOrgan(organId, amount = 0.4) {
    if (!organId) return this;
    this.organDamage[organId] = clamp((this.organDamage[organId] || 0) + amount, 0, 1);
    this.organShock[organId] = 1.0;
    this.emit('organDamage', { organId, damage: this.organDamage[organId], amount });
    return this;
  }

  getOrganState(organId) {
    return {
      damage: this.organDamage[organId] || 0,
      shock: this.organShock[organId] || 0
    };
  }

  getPartPosition(partOrOrganId) {
    return resolveTargetPoint(this, partOrOrganId);
  }

  perform(actionId, opts = {}) {
    if (this._stage?.actions) {
      return this._stage.actions.play(this, actionId, opts);
    }
    if (!this._localRunner) this._localRunner = new ActionRunner(null);
    return this._localRunner.play(this, actionId, opts);
  }

  resetPose() {
    this.uo = {};
    this.x = this._homeX;
    this.y = 0;
    this.react.flinch = 0;
    this.react.timer = 0;
    this.react.expr = null;
    this.actionState = null;
    this.actionOverrides = null;
    this.rigS.clear();
    this.pinnedFeet = { L: null, R: null };
    return this;
  }

  mirrorPose() {
    const next = {};
    for (const [k, v] of Object.entries(this.uo)) {
      const c = { ...v };
      if (k.endsWith('.L')) {
        const rk = k.slice(0, -2) + '.R';
        if (c.rot !== undefined) c.rot = -c.rot;
        if (c.x !== undefined) c.x = -c.x;
        next[rk] = c;
      } else if (k.endsWith('.R')) {
        const lk = k.slice(0, -2) + '.L';
        if (c.rot !== undefined) c.rot = -c.rot;
        if (c.x !== undefined) c.x = -c.x;
        next[lk] = c;
      } else {
        if (c.rot !== undefined) c.rot = -c.rot;
        if (c.x !== undefined) c.x = -c.x;
        next[k] = c;
      }
    }
    this.uo = next;
    [this.flipIK.armL, this.flipIK.armR] = [this.flipIK.armR, this.flipIK.armL];
    [this.flipIK.legL, this.flipIK.legR] = [this.flipIK.legR, this.flipIK.legL];
    return this;
  }

  excite(imp, fn = null) {
    applyImpactImpulse(this, 1, 0.5, imp, fn);
    return this;
  }

  say(text, expr = null, dur = 3.2) {
    this.react.speech = { text, timer: dur, max: dur };
    if (expr) {
      this.react.expr = expr;
      this.react.timer = Math.max(this.react.timer, dur * 0.75);
    }
    this.emit('dialogue', { text, expr });
    return this;
  }

  solve(dt, tracking = true) {
    if (this._localRunner) this._localRunner.step(dt);

    // Decay mark ages & organ shock pulses
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i];
      m.age = (m.age || 0) + dt;
      if (m.maxAge && !m.persistent && m.age >= m.maxAge) {
        this.marks.splice(i, 1);
      }
    }
    for (const k of Object.keys(this.organShock)) {
      this.organShock[k] = Math.max(0, this.organShock[k] - dt * 1.4);
      if (this.organShock[k] <= 0.001) delete this.organShock[k];
    }

    const dyn = solveSkeleton(this, dt, tracking);
    solveAnatomy(this);
    return dyn;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      x: this.x,
      y: this.y,
      yaw: this.yaw,
      pitch: this.pitch,
      gender: this.gender,
      femininity: this.femininity,
      pose: this.pose,
      expr: this.expr,
      armLayer: this.armLayer,
      palKey: this.palKey,
      pal: this.pal,
      hairStyle: this.hairStyle,
      outfit: { ...this.outfit },
      accessories: [...this.accessories],
      jewelry: [...this.jewelry],
      topOp: this.topOp,
      skirtOp: this.skirtOp,
      underOp: this.underOp,
      sockOp: this.sockOp,
      body: { ...this.bodyOverrides },
      eq: { ...this.eq },
      xr: { body: this.xr.body, op: this.xr.op, layers: [...this.xr.layers] },
      marks: this.marks.map(m => ({ ...m })),
      uo: JSON.parse(JSON.stringify(this.uo)),
      flipIK: { ...this.flipIK }
    };
  }

  static fromJSON(data) {
    const c = new Character(data);
    if (data.uo) c.uo = data.uo;
    if (data.flipIK) c.flipIK = data.flipIK;
    if (Array.isArray(data.marks)) c.marks = data.marks.map(m => ({ ...m }));
    return c;
  }
}

export const AnimeCharacter = Character;
