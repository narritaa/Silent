import { EventEmitter } from './events.js';
import { clamp, dAng, lerp, lerpA, toW } from './math.js';
import { BGS, RIM_COLORS } from '../body/palettes.js';
import { IK, ik2 } from '../rig/ik.js';
import { renderCharacter } from '../body/renderer.js';
import { hitTestPart } from '../organs/hitboxes.js';
import { ActionRunner } from '../actions/runner.js';
import { detectCharacterContacts } from './contacts.js';
import { Character } from './character.js';
import { VFXSystem } from './vfx.js';

/**
 * Multi-character 2.5D Canvas Stage: manages rendering loop, camera, pointer interaction,
 * hit-stop VFX, undo/redo, and world-space action execution.
 */
export class Stage extends EventEmitter {
  constructor(canvas, o = {}) {
    super();
    this.cv = typeof canvas === 'string' ? document.querySelector(canvas) : canvas;
    if (!this.cv) throw new Error('Stage requires a valid <canvas> element');
    this.ctx = this.cv.getContext('2d');

    this.characters = [];
    this.bg = o.bg || 'lounge';
    this.rimMode = o.rimMode || 'warm';
    this.zoom = o.zoom || 'full';
    this.camZ = o.camZ ?? 1;
    this.panX = o.panX ?? 0;
    this.panY = o.panY ?? 0;
    this.cam = { sc: 1, fX: 0, fY: 120 };

    this.mode = o.mode || 'pose'; // 'pose' | 'interact' | 'orbit'
    this.ikEnabled = o.ikEnabled !== false;
    this.tracking = o.tracking !== false;
    this.showSpeech = o.showSpeech !== false;
    this.lang = o.lang || 'vi';
    this.paused = false;
    this.dbg = { bone: 0, lm: 0 };

    this.activeChar = null;
    this.hoveredJoint = null;
    this.selectedJoint = null;
    this.drag = null;
    this.pointers = new Map();
    this.keys = new Set();
    this.pinchDist0 = 0;
    this.undoStack = [];
    this.redoStack = [];

    this.actions = new ActionRunner(this);
    this.vfxSystem = new VFXSystem();
    this.vfx = this.vfxSystem.particles;
    this.ambientVFX = !!o.ambientVFX;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.shakeMaxDur = 0;
    this.shakeIntensity = 0;
    this.ts0 = 0;
    this.vw = 800;
    this.vh = 600;
    this.dpr = 1;
    this._raf = 0;
    this._destroyed = false;

    this._onImpactVFX();
    this._setupResize();
    if (o.interactive !== false) this._bindEvents();

    const rand = (s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(7331);
    this.bokehs = Array.from({ length: 18 }, () => ({ x: rand(), y: rand(), r: 22 + rand() * 64, al: 0.035 + rand() * 0.07, ti: Math.floor(rand() * 3), dp: 0.3 + rand() * 0.7, ph: rand() * 6.28, sp: 0.2 + rand() * 0.35 }));
    this.motes = Array.from({ length: 24 }, () => ({ x: rand(), y: rand(), r: 1 + rand() * 2, al: 0.2 + rand() * 0.4, vy: -0.008 - rand() * 0.012, vx: (rand() - 0.5) * 0.004, ph: rand() * 6.28, fg: rand() > 0.65 }));

    if (Array.isArray(o.characters)) o.characters.forEach(c => this.add(c));
    if (o.autoStart !== false) this.start();
  }

  spawnVFX(vfxObj) {
    return this.vfxSystem.spawn(vfxObj);
  }

  shakeCamera(power = 6, dur = 0.18) {
    if (power <= 0 || dur <= 0) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, power);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
    this.shakeMaxDur = Math.max(this.shakeMaxDur, this.shakeTimer);
  }

  _onImpactVFX() {
    this.on('impact', ev => {
      const [wx, wy] = ev.worldPos || [ev.target.x, ev.target.y - 60];
      const pow = ev.power ?? 0.8;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.045 * pow);
      this.shakeCamera(5.5 * pow, 0.16 * clamp(pow, 0.65, 1.4));
      this.vfxSystem.burstImpact(wx, wy, pow, ev.dirX ?? 1, '#ff6b8b');
    });
  }

  _setupResize() {
    const rsz = () => {
      this.dpr = Math.min(typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1, 2);
      const r = this.cv.getBoundingClientRect();
      this.vw = Math.max(1, r.width || this.cv.width || 800);
      this.vh = Math.max(1, r.height || this.cv.height || 600);
      this.cv.width = Math.round(this.vw * this.dpr);
      this.cv.height = Math.round(this.vh * this.dpr);
    };
    this._rsz = rsz;
    if (typeof addEventListener === 'function') addEventListener('resize', rsz);
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(rsz);
      this._ro.observe(this.cv.parentElement || this.cv);
    }
    rsz();
  }

  _findFreeX(spacing = 220) {
    if (!this.characters.length) return 0;
    const candidates = [0];
    for (let k = 1; k <= 14; k++) candidates.push(-k * spacing, k * spacing);
    for (const cx of candidates) {
      if (!this.characters.some(c => Math.abs(c.x - cx) < spacing * 0.78)) return cx;
    }
    return this.characters.length * spacing;
  }

  add(...chars) {
    for (const input of chars) {
      const x = input?.x !== undefined ? input.x : this._findFreeX(220);
      const c = input instanceof Character ? input : new Character({ x, ...input });
      if (this.characters.includes(c)) continue;
      c._homeX = c.x;
      c._stage = this;
      c.solve(0, false);
      this.characters.push(c);
      this.activeChar = c;
      this.emit('characterAdded', c);
    }
    return this;
  }

  spawn(o = {}) {
    const x = o.x !== undefined ? o.x : this._findFreeX(220);
    const c = o instanceof Character ? o : new Character({ x, ...o });
    this.add(c);
    return c;
  }

  remove(idOrChar) {
    const k = typeof idOrChar === 'string' ? idOrChar : idOrChar?.id;
    const rem = this.characters.find(c => c.id === k);
    if (rem) rem._stage = null;
    this.characters = this.characters.filter(c => c.id !== k);
    if (this.activeChar?.id === k) this.activeChar = this.characters[0] || null;
    this.emit('characterRemoved', rem);
    return this;
  }

  get(id) {
    return this.characters.find(c => c.id === id) || null;
  }

  start() {
    if (this._raf) return this;
    const tick = ts => {
      if (this._destroyed) return;
      if (!this.ts0) this.ts0 = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this.ts0) / 1000));
      this.ts0 = ts;
      this.renderFrame(dt, false);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
    return this;
  }

  stop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    return this;
  }

  destroy() {
    this._destroyed = true;
    this.stop();
    if (this._ro) this._ro.disconnect();
    if (typeof removeEventListener === 'function' && this._rsz) removeEventListener('resize', this._rsz);
  }

  resetCamera() {
    this.camZ = 1;
    this.panX = 0;
    this.panY = 0;
    return this;
  }

  pushUndo() {
    const c = this.activeChar;
    if (!c) return;
    this.undoStack.push({
      id: c.id,
      pose: c.pose,
      yaw: c.yaw,
      pitch: c.pitch,
      x: c.x,
      y: c.y,
      armLayer: c.armLayer,
      uo: JSON.parse(JSON.stringify(c.uo)),
      flipIK: { ...c.flipIK }
    });
    if (this.undoStack.length > 40) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  undo() {
    const st = this.undoStack.pop();
    if (!st) return;
    const c = this.get(st.id);
    if (!c) return;
    this.redoStack.push({ id: c.id, pose: c.pose, yaw: c.yaw, pitch: c.pitch, x: c.x, y: c.y, armLayer: c.armLayer, uo: JSON.parse(JSON.stringify(c.uo)), flipIK: { ...c.flipIK } });
    Object.assign(c, { pose: st.pose, yaw: st.yaw, pitch: st.pitch, x: st.x, y: st.y, armLayer: st.armLayer || 'auto', uo: st.uo, flipIK: st.flipIK });
    this.emit('stateChange');
  }

  redo() {
    const st = this.redoStack.pop();
    if (!st) return;
    const c = this.get(st.id);
    if (!c) return;
    this.undoStack.push({ id: c.id, pose: c.pose, yaw: c.yaw, pitch: c.pitch, x: c.x, y: c.y, armLayer: c.armLayer, uo: JSON.parse(JSON.stringify(c.uo)), flipIK: { ...c.flipIK } });
    Object.assign(c, { pose: st.pose, yaw: st.yaw, pitch: st.pitch, x: st.x, y: st.y, armLayer: st.armLayer || 'auto', uo: st.uo, flipIK: st.flipIK });
    this.emit('stateChange');
  }

  exportPNG(withBg = true) {
    const prevBg = this.bg;
    if (!withBg) this.bg = 'transparent';
    this.renderFrame(0, true);
    const link = document.createElement('a');
    link.download = `HoneEngine_${this.activeChar?.name || 'AnimeRig'}_${Date.now()}.png`;
    link.href = this.cv.toDataURL('image/png');
    link.click();
    if (!withBg) {
      this.bg = prevBg;
      this.renderFrame(0, true);
    }
  }

  exportJSON() {
    const data = {
      version: '4.0',
      bg: this.bg,
      rimMode: this.rimMode,
      characters: this.characters.map(c => c.toJSON())
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `HoneEngine_Preset_${Date.now()}.json`;
    a.click();
  }

  importJSON(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (d.bg) this.bg = d.bg;
        if (d.rimMode) this.rimMode = d.rimMode;
        if (Array.isArray(d.characters) && d.characters.length) {
          this.characters = [];
          d.characters.forEach(cd => this.add(Character.fromJSON(cd)));
        }
        this.emit('stateChange');
      } catch (e) {
        console.warn('Invalid JSON preset', e);
      }
    };
    r.readAsText(file);
  }

  screenToWorld(clientX, clientY) {
    const r = this.cv.getBoundingClientRect();
    const sx = clientX - r.left;
    const sy = clientY - r.top;
    return [(sx - this.vw * 0.5) / this.cam.sc + this.cam.fX, (sy - this.vh * 0.5) / this.cam.sc + this.cam.fY];
  }

  _hitTestCharacter(wp) {
    for (let i = this.characters.length - 1; i >= 0; i--) {
      const c = this.characters[i];
      const hitPart = hitTestPart(c, wp);
      let bst = null;
      let bd = 1e9;
      if (c.bones) {
        for (const b of Object.values(c.bones)) {
          if (!b.drag && !(b.sp && b.hit)) continue;
          const [mx, my] = toW(b, 0, b.len * 0.5);
          const d = Math.hypot(wp[0] - mx, wp[1] - my);
          const hitR = Math.max(b.hit || 18, 16 / this.cam.sc);
          if (d <= hitR && d < bd) {
            bd = d;
            bst = b;
          }
        }
      }
      if (bst || hitPart) return { c, bst, hitPart };
    }
    return null;
  }

  _touch(c, wp, rub = 0) {
    if (this.mode === 'pose') return 0;
    const hit = hitTestPart(c, wp);
    if (!hit) return 0;
    c.lastZone = hit.zone;
    c.react.timer = 2.8;
    c.react.pulse = clamp(c.react.pulse + (rub ? 0.12 : 0.42), 0, 1.6);
    c.arousal = clamp(c.arousal + (rub ? 1.4 : 9.5), 0, 100);
    const mp = {
      nipple: ['surprised', 0.55, 1.0, 'bust', '♥!', '#ff5c8a'],
      bust: ['shy', 0.45, 0.85, 'bust', '///', '#ff7597'],
      pubis: ['shy', 0.60, 1.05, 'butt', '♥', '#ff4d7d'],
      butt: ['surprised', 0.52, 0.95, 'butt', '!', '#ff6b95'],
      waist: ['wink', 0.30, 0.75, null, '♪', '#ffd97d'],
      neck: ['shy', 0.38, 0.80, null, '~', '#ff9ebb'],
      cheek: ['shy', 0.35, 0.35, null, '///', '#ff9ebb'],
      head: ['soft', 0.28, 0, 'hair', '♥', '#ff9ebb'],
      thigh: ['shy', 0.42, 0.65, null, '♥', '#ff7597']
    };
    const [ex, bl, fl, sk, bb, cl] = mp[hit.zone] || mp.head;
    c.blushB = clamp(c.blushB + (rub ? 0.06 : bl), 0, 0.95);
    c.react.expr = c.arousal > 72 ? 'flustered' : ex;
    c.react.flinch = rub ? fl * 0.40 : fl;
    if (!rub) c.blP = 1;
    if (sk) c.excite(rub ? 24 : 76, k => k.startsWith(sk));
    if (!rub || Math.random() < 0.16) {
      c.react.bubbles.push({ x: wp[0] + 8, y: wp[1] - 10, vy: -22, txt: bb, col: cl, life: 1.1, max: 1.1 });
    }
    this.emit('touch', { character: c, hit, rub: !!rub, worldPos: wp });
    this.emit('statusChange');
    return 1;
  }

  _bindEvents() {
    const cv = this.cv;
    cv.onpointerdown = e => {
      cv.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        this.pinchDist0 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        this.drag = { m: 'pinch', lx: (pts[0].x + pts[1].x) / 2, ly: (pts[0].y + pts[1].y) / 2 };
        return;
      }

      const wp = this.screenToWorld(e.clientX, e.clientY);
      const hit = this._hitTestCharacter(wp);

      if (e.button === 2 && this.mode === 'pose' && hit?.bst?.drag) {
        this.pushUndo();
        delete hit.c.uo[hit.bst.id];
        this.emit('statusChange');
        return;
      }

      if (e.button === 0 && hit) {
        const { c, bst } = hit;
        const changedChar = this.activeChar !== c;
        this.activeChar = c;
        if (bst) this.selectedJoint = bst.id;
        if (changedChar || bst) this.emit('stateChange');

        if (this.mode === 'orbit') {
          this.drag = { m: 'orbit', c, lx: e.clientX, ly: e.clientY };
        } else if (this.mode === 'pose' && bst && bst.drag) {
          this.pushUndo();
          this.drag = { m: 'b', c, id: bst.id, sx: e.clientX, sy: e.clientY, sw: wp, mv: 0 };
        } else if (this.mode === 'interact') {
          this.drag = { m: 'rub', c, sx: e.clientX, sy: e.clientY, sw: wp, mv: 0 };
        } else {
          this.drag = { m: 'pan', lx: e.clientX, ly: e.clientY };
        }
        return;
      }

      if (e.button === 0 && this.mode === 'orbit' && this.activeChar) {
        this.drag = { m: 'orbit', c: this.activeChar, lx: e.clientX, ly: e.clientY };
        return;
      }

      if (this.selectedJoint || this.hoveredJoint) {
        this.selectedJoint = null;
        this.hoveredJoint = null;
        this.emit('statusChange');
      }
      this.drag = { m: 'pan', lx: e.clientX, ly: e.clientY };
    };

    addEventListener('pointermove', e => {
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const r = this.cv.getBoundingClientRect();
      const gx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      const gy = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      this.characters.forEach(c => {
        c.gaze.tx = gx;
        c.gaze.ty = gy;
      });

      const wp = this.screenToWorld(e.clientX, e.clientY);

      if (this.mode === 'pose' && !this.drag && this.activeChar?.bones) {
        let nr = null, bd = 1e9;
        for (const b of Object.values(this.activeChar.bones)) {
          if (!b.drag) continue;
          const [mx, my] = toW(b, 0, b.len * 0.5);
          const d = Math.hypot(wp[0] - mx, wp[1] - my);
          const hitR = Math.max(b.hit || 16, 15 / this.cam.sc);
          if (d <= hitR && d < bd) {
            bd = d;
            nr = b.id;
          }
        }
        if (this.hoveredJoint !== nr) {
          this.hoveredJoint = nr;
          this.emit('statusChange');
        }
      }

      if (this.dbg.lm && !this.drag) {
        let nr = null, bd = 14 / this.cam.sc;
        this.characters.forEach(c => {
          if (c.anat) {
            for (const m of Object.values(c.anat.lm)) {
              const d = Math.hypot(wp[0] - m.x, wp[1] - m.y);
              if (d < bd) {
                bd = d;
                nr = m;
              }
            }
          }
        });
        this.emit('hoverLandmark', { lm: nr, x: e.clientX - r.left, y: e.clientY - r.top });
      } else {
        this.emit('hoverLandmark', { lm: null });
      }

      const dr = this.drag;
      if (!dr) return;

      if (dr.m === 'pinch' && this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
        this.camZ = clamp(this.camZ * (dist / this.pinchDist0), 0.35, 5.5);
        this.pinchDist0 = dist;
        this.panX -= (cx - dr.lx) / this.cam.sc;
        this.panY -= (cy - dr.ly) / this.cam.sc;
        dr.lx = cx;
        dr.ly = cy;
        return;
      }

      if (dr.m === 'orbit') {
        dr.c.setYaw(dr.c.yaw + (e.clientX - dr.lx) * 0.75);
        dr.c.setPitch(dr.c.pitch + (e.clientY - dr.ly) * 0.35);
        dr.lx = e.clientX;
        dr.ly = e.clientY;
        this.emit('stateChange');
        return;
      }

      if (dr.m === 'pan') {
        this.panX = clamp(this.panX - (e.clientX - dr.lx) / this.cam.sc, -650, 650);
        this.panY = clamp(this.panY - (e.clientY - dr.ly) / this.cam.sc, -550, 550);
        dr.lx = e.clientX;
        dr.ly = e.clientY;
        return;
      }

      if (Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) > 4) dr.mv = 1;
      const c = dr.c;
      if (dr.m === 'rub') {
        if (dr.mv) this._touch(c, wp, 1);
        return;
      }
      if (dr.m !== 'b' || !dr.mv) return;

      const b = c.bones[dr.id];
      if (!b.p) {
        c.x += wp[0] - dr.sw[0];
        c.y += wp[1] - dr.sw[1];
        dr.sw = wp;
      } else if (this.ikEnabled && IK[b.id]) {
        const k = IK[b.id], up = c.bones[k.u], el = c.bones[k.l];
        let flip = 1;
        if (k.u === 'upperArm.L') flip = c.flipIK.armL;
        else if (k.u === 'upperArm.R') flip = c.flipIK.armR;
        else if (k.u === 'thigh.L') flip = c.flipIK.legL;
        else if (k.u === 'thigh.R') flip = c.flipIK.legR;
        const baseBd = c.viewProj?.profileBlend > 0.55 ? (b.id.startsWith('palm') || b.id.startsWith('wrist') ? -1 : 1) * c.viewProj.sideSign : k.b;
        const ik = ik2(up, el, up.len, el.len, wp[0], wp[1], baseBd * flip, el.min, el.max);
        c.uo[k.u] = { ...c.uo[k.u], rot: ik.u };
        c.uo[k.l] = { ...c.uo[k.l], rot: ik.l };
      } else {
        const dx = wp[0] - b.wx, dy = wp[1] - b.wy;
        const dw = (b.len < 0 ? Math.atan2(dx, -dy) : Math.atan2(-dx, dy)) * 57.2958;
        const localAngle = dAng(b.pRot * 57.2958, dw);
        const nr = dAng(b.bRot, clamp(localAngle, b.min, b.max));
        c.uo[b.id] = { ...c.uo[b.id], rot: nr };
      }
      this.emit('statusChange');
    });

    const endPtr = e => {
      this.pointers.delete(e.pointerId);
      const dr = this.drag;
      if (dr && !dr.mv && dr.m === 'rub') {
        const wp = this.screenToWorld(e.clientX, e.clientY);
        if (!this._touch(dr.c, wp, 0)) dr.c.excite(20);
      }
      this.drag = null;
    };
    addEventListener('pointerup', endPtr);
    addEventListener('pointercancel', endPtr);

    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const wpBefore = this.screenToWorld(e.clientX, e.clientY);
      const factor = Math.exp(-e.deltaY * 0.0014);
      const nextZ = clamp(this.camZ * factor, 0.35, 5.5);
      const ratio = nextZ / this.camZ;
      this.camZ = nextZ;
      const newSc = this.cam.sc * ratio;
      const r = this.cv.getBoundingClientRect();
      const sx = e.clientX - r.left, sy = e.clientY - r.top;
      const targetFx = wpBefore[0] - (sx - this.vw * 0.5) / newSc;
      const targetFy = wpBefore[1] - (sy - this.vh * 0.5) / newSc;
      this.panX += targetFx - this.cam.fX;
      this.panY += targetFy - this.cam.fY;
      this.cam.fX = targetFx;
      this.cam.fY = targetFy;
      this.cam.sc = newSc;
    }, { passive: false });

    cv.ondblclick = e => {
      const wp = this.screenToWorld(e.clientX, e.clientY);
      const hit = this._hitTestCharacter(wp);
      if (hit) {
        if (this.mode === 'pose' && hit.bst?.drag) {
          this.pushUndo();
          delete hit.c.uo[hit.bst.id];
          this.emit('statusChange');
        }
        return;
      }
      this.resetCamera();
    };
    cv.oncontextmenu = e => e.preventDefault();

    addEventListener('keydown', e => {
      if (e.target?.matches?.('input,select,textarea')) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        this.redo();
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'Tab') {
        e.preventDefault();
        if (this.characters.length > 1 && !e.repeat) {
          const idx = this.characters.indexOf(this.activeChar);
          this.activeChar = this.characters[(idx + 1) % this.characters.length];
          this.selectedJoint = null;
          this.hoveredJoint = null;
          this.emit('stateChange');
        }
        return;
      }

      if (k === 'r') {
        this.resetCamera();
        return;
      }
      if (e.code === 'Space' && !e.target?.matches?.('button')) {
        e.preventDefault();
        this.paused = !this.paused;
        return;
      }

      if (e.repeat) return;
      const ac = this.activeChar || this.characters[0];
      if (!ac) return;
      const tgt = this._nearestTarget(ac);

      if (e.code === 'KeyJ' || e.code === 'Digit1') {
        if (tgt) ac.perform('punch', { target: tgt, part: 'chest', power: 0.85 });
      } else if (e.code === 'KeyK' || e.code === 'Digit2') {
        if (tgt) ac.perform('kick', { target: tgt, part: 'abdomen', power: 0.90 });
      } else if (e.code === 'KeyL' || e.code === 'Digit3') {
        ac.perform('block', { target: tgt || ac });
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        ac.perform('dodge', { target: tgt || ac });
      } else if (e.code === 'KeyF' || e.code === 'Digit4') {
        ac.perform('wave', { target: tgt || ac });
      } else if (e.code === 'KeyH' || e.code === 'Digit5') {
        if (tgt) ac.perform('hug', { target: tgt });
      } else if (e.code === 'KeyG' || e.code === 'Digit6') {
        if (tgt) ac.perform('comfort', { target: tgt });
      }
    });

    addEventListener('keyup', e => {
      this.keys.delete(e.code);
    });

    addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  _nearestTarget(actor) {
    if (!actor || this.characters.length < 2) return null;
    let best = null;
    let bd = Infinity;
    for (const c of this.characters) {
      if (c === actor) continue;
      const d = Math.abs(c.x - actor.x);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  _stepKeyboardControls(dt) {
    const ac = this.activeChar || this.characters[0];
    if (!ac || !ac.loco) return;
    const loco = ac.loco;

    if (ac.actionState) {
      loco.walkWeight = lerp(loco.walkWeight, 0, clamp(dt * 12, 0, 1));
      loco.crouch = lerp(loco.crouch, 0, clamp(dt * 12, 0, 1));
      if (loco.jumpY > 0 || loco.vy !== 0) {
        loco.jumpY += loco.vy * dt;
        loco.vy -= 1180 * dt;
        if (loco.jumpY <= 0) {
          loco.jumpY = 0;
          loco.vy = 0;
        }
      }
      return;
    }

    const moveL = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const moveR = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const jumpK = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const crouchK = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const rotL = this.keys.has('KeyQ');
    const rotR = this.keys.has('KeyE');

    const dir = (moveR ? 1 : 0) - (moveL ? 1 : 0);
    if (dir !== 0) {
      ac.x = clamp(ac.x + dir * 185 * dt, -480, 480);
      ac._homeX = ac.x;
      ac.pinnedFeet = { L: null, R: null };
      loco.moveDir = dir;
      loco.walkPhase += dt * 11.5;
      loco.walkWeight = lerp(loco.walkWeight, 1, clamp(dt * 10, 0, 1));
      if (!rotL && !rotR) {
        ac.setYaw(lerpA(ac.yaw, dir * 34, clamp(dt * 6.5, 0, 1)));
      }
    } else {
      loco.walkWeight = lerp(loco.walkWeight, 0, clamp(dt * 11, 0, 1));
    }

    loco.crouch = lerp(loco.crouch, crouchK && loco.jumpY <= 1 ? 1 : 0, clamp(dt * 11, 0, 1));

    if (jumpK && loco.jumpY === 0 && loco.vy === 0) {
      loco.vy = 370;
      ac.pinnedFeet = { L: null, R: null };
    }
    if (loco.jumpY > 0 || loco.vy !== 0) {
      loco.jumpY += loco.vy * dt;
      loco.vy -= 1180 * dt;
      if (loco.jumpY <= 0) {
        loco.jumpY = 0;
        loco.vy = 0;
      }
    }

    if (rotL || rotR) {
      ac.setYaw(ac.yaw + ((rotR ? 1 : 0) - (rotL ? 1 : 0)) * 110 * dt);
      this.emit('statusChange');
    }
  }

  _bg(ctx, fg) {
    const W = this.vw, H = this.vh, bg = BGS[this.bg] || BGS.lounge;
    if (!bg.s) return;
    const rc = RIM_COLORS[this.rimMode] || RIM_COLORS.warm;
    const px = this.activeChar?.gaze.x || 0, py = this.activeChar?.gaze.y || 0;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;

    if (!fg) {
      const g = ctx.createRadialGradient(W * 0.68 - px * 18, H * 0.24 - py * 12, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
      bg.s.forEach(([o, c]) => g.addColorStop(o, c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const kg = ctx.createRadialGradient(W * 0.76 - px * 20, H * 0.24 - py * 12, 20, W * 0.74, H * 0.28, H * 0.68);
      kg.addColorStop(0, `rgba(${rc.col},${0.24 * rc.alpha})`);
      kg.addColorStop(1, `rgba(${rc.col},0)`);
      ctx.fillStyle = kg;
      ctx.fillRect(0, 0, W, H);
      for (const b of this.bokehs) {
        const bx = b.x * W - px * 24 * b.dp + Math.sin(t * b.sp + b.ph) * 8;
        const by = b.y * H - py * 14 * b.dp + Math.cos(t * b.sp * 0.8 + b.ph) * 6;
        const h = bg.b[b.ti % 3], gr = ctx.createRadialGradient(bx, by, b.r * 0.15, bx, by, b.r);
        gr.addColorStop(0, `rgba(${h},${b.al * 0.45})`);
        gr.addColorStop(0.85, `rgba(${h},${b.al})`);
        gr.addColorStop(1, `rgba(${h},0)`);
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle 2.5D Studio Floor Horizon & Perspective Grid (improves spatial grounding & silhouette contrast)
      const ac = this.activeChar || this.characters[0];
      const worldFloorY = ac ? ac.groundY : 190;
      const screenFloorY = (worldFloorY - this.cam.fY) * this.cam.sc + H * 0.5;
      const horizonY = clamp(screenFloorY - 95 * this.cam.sc, H * 0.42, H * 0.88);
      if (horizonY < H) {
        const flG = ctx.createLinearGradient(0, horizonY, 0, H);
        flG.addColorStop(0, 'rgba(255,216,188,0.03)');
        flG.addColorStop(0.25, 'rgba(255,216,188,0.07)');
        flG.addColorStop(1, 'rgba(12,6,10,0.22)');
        ctx.fillStyle = flG;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        ctx.strokeStyle = 'rgba(255,222,196,0.085)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(W, horizonY);
        ctx.stroke();

        // Subtle receding perspective lines
        const vpX = W * 0.5 - this.cam.fX * this.cam.sc * 0.25;
        ctx.strokeStyle = 'rgba(255,222,196,0.045)';
        for (let i = -5; i <= 5; i++) {
          ctx.beginPath();
          ctx.moveTo(vpX + i * 48, horizonY);
          ctx.lineTo(vpX + i * 240, H);
          ctx.stroke();
        }
      }
    }

    for (const m of this.motes) {
      if (m.fg !== fg) continue;
      const d = fg ? 1.35 : 0.6;
      const mx = (((m.x + m.vx * t) % 1 + 1) % 1) * W - px * 26 * d;
      const my = (((m.y + m.vy * t) % 1 + 1) % 1) * H - py * 15 * d;
      const tw = 0.55 + 0.45 * Math.sin(t * 2.2 + m.ph);
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 2.6);
      mg.addColorStop(0, `rgba(${bg.m},${m.al * tw})`);
      mg.addColorStop(1, `rgba(${bg.m},0)`);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, m.r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (fg) {
      const v = ctx.createRadialGradient(W * 0.5, H * 0.45, H * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(12,6,10,0)');
      v.addColorStop(1, 'rgba(10,5,9,0.46)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    }
  }

  _renderDebugAndGizmos(ctx, c, lwScale) {
    const B = c.bones;
    const lm = c.anat?.lm;
    if (this.mode === 'pose' && c === this.activeChar) {
      const rHov = 9 / this.cam.sc, rSel = 6.5 / this.cam.sc, gLw = 1.5 / this.cam.sc;
      for (const b of Object.values(B)) {
        if (!b.drag) continue;
        const [mx, my] = toW(b, 0, b.len * 0.5);
        const isHov = this.hoveredJoint === b.id, isSel = this.selectedJoint === b.id;
        if (isHov || isSel) {
          ctx.beginPath();
          ctx.arc(mx, my, isHov ? rHov : rSel, 0, Math.PI * 2);
          ctx.fillStyle = isHov ? 'rgba(124,232,216,0.34)' : 'rgba(255,92,138,0.28)';
          ctx.fill();
          ctx.strokeStyle = isHov ? '#7ce8d8' : '#ff7597';
          ctx.lineWidth = gLw;
          ctx.stroke();
        }
      }
    }
    if (this.dbg.bone) {
      const bLw = 1.4 / this.cam.sc;
      for (const b of Object.values(B)) {
        ctx.beginPath();
        ctx.moveTo(b.wx, b.wy);
        ctx.lineTo(b.ex, b.ey);
        ctx.strokeStyle = b.sp ? '#ff9f43' : '#5ce1d2';
        ctx.lineWidth = bLw;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.wx, b.wy, (b.drag ? 3.2 : 1.8) / this.cam.sc, 0, Math.PI * 2);
        ctx.fillStyle = b.drag ? '#ff5c8a' : '#fff';
        ctx.fill();
      }
    }
    if (this.dbg.lm && lm) {
      const lRad = 2.4 / this.cam.sc;
      for (const m of Object.values(lm)) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, lRad, 0, Math.PI * 2);
        ctx.fillStyle = m.n.startsWith('internal.') ? '#ff7597' : '#ffd97d';
        ctx.fill();
      }
    }
  }

  _renderSpeechBubbles(ctx) {
    if (!this.showSpeech) return;
    const placedBoxes = [];
    for (const c of this.characters) {
      const sp = c.react.speech;
      if (!sp || sp.timer <= 0) continue;
      const al = clamp(Math.min(sp.timer * 2.5, (sp.max - sp.timer) * 6), 0, 1);
      const cr = c.anat?.lm['head.crown'];
      if (!cr) continue;

      const sx = (cr.x - this.cam.fX) * this.cam.sc + this.vw * 0.5;
      const sy = (cr.y - this.cam.fY) * this.cam.sc + this.vh * 0.5 - 18;

      ctx.save();
      ctx.globalAlpha = al;
      ctx.font = '600 11px Inter,system-ui,sans-serif';
      const tw = ctx.measureText(sp.text).width;
      const pw = Math.max(96, tw + 22), ph = 32;
      const rx = clamp(sx - pw * 0.5, 12, Math.max(14, this.vw - pw - 12));
      const minTop = 62;
      let ry = clamp(sy - ph, minTop, Math.max(minTop + 4, this.vh - ph - 14));
      for (const box of placedBoxes) {
        if (rx < box.rx + box.pw + 6 && rx + pw + 6 > box.rx && ry < box.ry + box.ph + 6 && ry + ph + 6 > box.ry) {
          ry = (box.ry - ph - 8 >= minTop) ? (box.ry - ph - 8) : (box.ry + box.ph + 10);
        }
      }
      placedBoxes.push({ rx, ry, pw, ph });

      ctx.fillStyle = 'rgba(20,11,17,0.92)';
      ctx.strokeStyle = 'rgba(246,140,166,0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(rx, ry, pw, ph, 9);
      else ctx.rect(rx, ry, pw, ph);
      ctx.fill();
      ctx.stroke();

      const ptrX = clamp(sx, rx + 12, rx + pw - 12);
      ctx.beginPath();
      ctx.moveTo(ptrX - 5, ry + ph);
      ctx.lineTo(ptrX, ry + ph + 6);
      ctx.lineTo(ptrX + 5, ry + ph);
      ctx.fillStyle = 'rgba(20,11,17,0.92)';
      ctx.fill();

      ctx.fillStyle = '#ff8fa6';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(c.name.toUpperCase(), rx + 10, ry + 11);
      ctx.fillStyle = '#fff6f0';
      ctx.font = '500 11px Inter,system-ui,sans-serif';
      ctx.fillText(sp.text, rx + 10, ry + 24.5);
      ctx.restore();
    }
  }

  renderFrame(dt, instantCam = false) {
    let simDt = this.paused ? 0 : dt;
    if (this.hitStopTimer > 0 && simDt > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - simDt);
      simDt *= 0.12; // Punch hit-stop feel!
    }

    if (simDt > 0) {
      this._stepKeyboardControls(simDt);
      this.actions.step(simDt);
      this.emit('tick', simDt);
    }

    const dyns = [];
    let mnX = 1e9, mxX = -1e9, mnY = 1e9, mxY = -1e9;

    for (const c of this.characters) {
      if (c.mot && simDt > 0) c.t += simDt;
      if (c.blushB > 0) c.blushB = Math.max(0, c.blushB - simDt * 0.26);
      if (c.arousal > 0) c.arousal = Math.max(0, c.arousal - simDt * 1.5);
      if (c.react.timer > 0) {
        c.react.timer = Math.max(0, c.react.timer - simDt);
        if (!c.react.timer) c.react.expr = null;
      }
      if (c.react.flinch > 0) c.react.flinch = Math.max(0, c.react.flinch - simDt * 4.5);
      if (c.react.pulse > 0) c.react.pulse = Math.max(0, c.react.pulse - simDt * 0.5);
      if (c.react.speech && c.react.speech.timer > 0) c.react.speech.timer = Math.max(0, c.react.speech.timer - simDt);
      for (let i = c.react.bubbles.length - 1; i >= 0; i--) {
        const b = c.react.bubbles[i];
        b.y += b.vy * simDt;
        b.life -= simDt;
        if (b.life <= 0) c.react.bubbles.splice(i, 1);
      }

      const tx = this.tracking ? c.gaze.tx : 0, ty = this.tracking ? c.gaze.ty : 0;
      c.gaze.x = lerp(c.gaze.x, tx, clamp(dt * 8, 0, 1));
      c.gaze.y = lerp(c.gaze.y, ty, clamp(dt * 8, 0, 1));

      if (c.blP === 0 && c.mot && !this.paused) {
        if ((c.blT -= simDt) <= 0) c.blP = 1;
      } else if (c.blP === 1) {
        if ((c.blV = Math.min(1, c.blV + simDt * 14)) >= 1) c.blP = 2;
      } else if (c.blP === 2) {
        if ((c.blV = Math.max(0, c.blV - simDt * 10)) <= 0) {
          c.blP = 0;
          c.blT = 2.4 + Math.random() * 2.8;
        }
      }

      dyns.push(c.solve(simDt, this.tracking));

      const H = c.getEffectiveBody().H;
      for (const b of Object.values(c.bones)) {
        mnX = Math.min(mnX, b.wx - 0.35 * H, b.ex - 0.35 * H);
        mxX = Math.max(mxX, b.wx + 0.35 * H, b.ex + 0.35 * H);
        mnY = Math.min(mnY, b.wy - 0.35 * H, b.ey - 0.35 * H);
        mxY = Math.max(mxY, b.wy + 0.22 * H, b.ey + 0.22 * H);
      }
    }

    // Real-time anatomical contact detection across all characters
    detectCharacterContacts(this, simDt);

    // Update anime VFX system & ambient sakura/sparkle emitter
    this.vfxSystem.step(dt, this.ambientVFX && !this.paused, {
      cx: this.cam.fX,
      cy: this.cam.fY,
      w: this.vw / Math.max(0.2, this.cam.sc),
      h: this.vh / Math.max(0.2, this.cam.sc)
    });

    // Camera micro-shake decay
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const decay = this.shakeMaxDur > 0 ? clamp(this.shakeTimer / this.shakeMaxDur, 0, 1) : 1;
      const amp = this.shakeIntensity * decay;
      shakeX = (Math.random() - 0.5) * 2 * amp;
      shakeY = (Math.random() - 0.5) * 2 * amp;
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
        this.shakeMaxDur = 0;
      }
    }

    const ac = this.activeChar || this.characters[0];
    const H = ac ? ac.getEffectiveBody().H : 64;
    let bS = 1, tFx = 0, tFy = 120;

    if (ac && this.zoom === 'face') {
      bS = Math.min(this.vh / (2.1 * H), this.vw / (2.3 * H));
      tFx = ac.bones.head.wx;
      tFy = ac.bones.head.wy - 0.34 * H;
    } else if (ac && this.zoom === 'upper') {
      bS = Math.min(this.vh / (3.8 * H), this.vw / (3.6 * H));
      tFx = ac.bones.chest.wx;
      tFy = ac.bones.chest.wy - 0.25 * H;
    } else if (ac && this.zoom === 'pelvis') {
      bS = Math.min(this.vh / (2.8 * H), this.vw / (3.0 * H));
      tFx = ac.bones.pelvis.wx;
      tFy = ac.bones.pelvis.wy + 0.16 * H;
    } else {
      const bW = Math.max(240, (mxX - mnX) * 1.16);
      const bH = Math.max(360, (mxY - mnY) * 1.12);
      bS = Math.min(this.vh / bH, this.vw / bW);
      tFx = isFinite(mnX) ? (mnX + mxX) * 0.5 : 0;
      tFy = isFinite(mnY) ? (mnY + mxY) * 0.5 : 120;
    }

    const targetSc = clamp(bS * this.camZ, 0.20, 8);
    const goalFx = tFx + this.panX;
    const goalFy = tFy + this.panY;
    const ck = instantCam || this.drag?.m === 'pan' || this.drag?.m === 'pinch' ? 1 : clamp(dt * 9, 0, 1);
    this.cam.sc = lerp(this.cam.sc, targetSc, ck);
    this.cam.fX = lerp(this.cam.fX, goalFx, ck);
    this.cam.fY = lerp(this.cam.fY, goalFy, ck);

    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.vw, this.vh);

    this._bg(ctx, 0);
    ctx.save();
    ctx.translate(
      this.vw * 0.5 - this.cam.fX * this.cam.sc + shakeX,
      this.vh * 0.5 - this.cam.fY * this.cam.sc + shakeY
    );
    ctx.scale(this.cam.sc, this.cam.sc);

    const rc = RIM_COLORS[this.rimMode] || RIM_COLORS.warm;
    const lwScale = clamp(1 / Math.pow(this.cam.sc, 0.32), 0.52, 1.15);

    // Soft back-layer VFX (romantic pink/gold auras)
    this.vfxSystem.render(ctx, lwScale, 'back');

    // Draw attackers on top during combat actions
    const renderOrder = this.characters.map((c, i) => ({ c, dyn: dyns[i], prio: this.actions.active.has(c.id) ? 1 : 0 }))
      .sort((a, b) => a.prio - b.prio);

    for (const item of renderOrder) {
      const c = item.c;
      const fL = c.bones['foot.L'], fR = c.bones['foot.R'];
      const shX = fL && fR ? (fL.ex + fR.ex) * 0.5 : c.bones.pelvis.wx;
      const Hc = c.getEffectiveBody().H;
      const soleY = fL && fR ? Math.max(fL.ey, fR.ey) + 0.04 * Hc : c.groundY;
      const lift = Math.max(0, (c.loco?.jumpY || 0) - c.y);
      const shScale = clamp(1 - lift / 180, 0.35, 1);
      ctx.beginPath();
      ctx.ellipse(shX, Math.max(c.groundY, soleY) + 1.5, 0.80 * Hc * shScale, 7.5 * shScale, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(8,3,6,${(0.42 * shScale).toFixed(2)})`;
      ctx.fill();
      renderCharacter(ctx, c, item.dyn, rc, lwScale);
      this._renderDebugAndGizmos(ctx, c, lwScale);
    }

    // Crisp foreground VFX (smears, starbursts, rings, sparks, shields, sakura, sparkles, hearts)
    this.vfxSystem.render(ctx, lwScale, 'front');

    ctx.restore();
    this._bg(ctx, 1);
    this._renderSpeechBubbles(ctx);
    this.emit('afterFrame', dt);
  }
}

Character.registerStageFactory((canvas, opts) => new Stage(canvas, opts));
