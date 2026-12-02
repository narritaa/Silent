import { clamp } from '../core/math.js';
import { DIALOGUES } from './dialogue.js';

/**
 * Outer Shell Policy Layer: attaches to a Stage to decide whether hits/touches
 * leave bruises, scars, trigger crying, organ X-ray flashes, or dialogue.
 * Core Character & Rig know nothing about these rules!
 */
export class ReactiveShell {
  constructor(options = {}) {
    this.config = {
      leaveBruises: true,
      leaveScars: true,
      scarThreshold: 0.72,
      triggerFlinch: true,
      triggerCry: true,
      cryThreshold: 0.58,
      damageOrgans: true,
      showXRayFlashOnOrganHit: true,
      speakOnHit: true,
      speakOnTouch: true,
      reactToContacts: true,
      ...options
    };
    this.stage = null;
    this._xrayFlashTimers = new Map();
    this._handlers = {};
  }

  attach(stage) {
    if (this.stage) this.detach();
    this.stage = stage;

    this._handlers.impact = ev => this.handleImpact(ev);
    this._handlers.touch = ev => this.handleTouch(ev);
    this._handlers.pat = ev => this.handlePat(ev);
    this._handlers.affection = ev => this.handleAffection(ev);
    this._handlers.contact = ev => this.handleContact(ev, true);
    this._handlers.contactStay = ev => this.handleContact(ev, false);
    this._handlers.tick = dt => this.step(dt);

    stage.on('impact', this._handlers.impact);
    stage.on('touch', this._handlers.touch);
    stage.on('pat', this._handlers.pat);
    stage.on('affection', this._handlers.affection);
    stage.on('contact', this._handlers.contact);
    stage.on('contactStay', this._handlers.contactStay);
    stage.on('tick', this._handlers.tick);
    return this;
  }

  detach() {
    if (!this.stage) return this;
    for (const [ev, fn] of Object.entries(this._handlers)) {
      this.stage.off(ev, fn);
    }
    this._handlers = {};
    this.stage = null;
    return this;
  }

  step(dt) {
    for (const [char, t] of [...this._xrayFlashTimers.entries()]) {
      const next = t - dt;
      if (next <= 0) {
        this._xrayFlashTimers.delete(char);
        if (char._xrayWasAutoEnabled) {
          char.xr.body = 0;
          char._xrayWasAutoEnabled = false;
        }
        if (char._xrayPrevLayers) {
          char.xr.layers = char._xrayPrevLayers;
          char._xrayPrevLayers = null;
        }
      } else {
        this._xrayFlashTimers.set(char, next);
      }
    }
  }

  handleImpact(ev) {
    const { target, actor, type, partId, organId, boneId, zone, worldPos, dirX, power = 0.8 } = ev;
    if (!target) return;
    const cfg = this.config;
    const H = target.getEffectiveBody().H;

    if (cfg.triggerFlinch) {
      target.perform('flinch', { dirX, power });
    }

    // Leave surface marks anchored to the exact hit bone
    if (cfg.leaveBruises) {
      const markType = type === 'slap' ? 'swelling' : (power > 0.9 ? 'scratch' : 'bruise');
      target.addMark({
        type: markType,
        boneId,
        partId,
        worldPos,
        radius: (type === 'kick' ? 0.17 : 0.13) * H * clamp(power, 0.5, 1.3),
        severity: clamp(power, 0.4, 1),
        maxAge: markType === 'swelling' ? 14 : 26,
        persistent: false
      });
    }

    if (cfg.leaveScars && power >= cfg.scarThreshold && (type === 'punch' || type === 'kick')) {
      target.addMark({
        type: 'scar',
        boneId,
        partId,
        worldPos,
        radius: 0.11 * H,
        severity: 0.9,
        persistent: true
      });
    }

    // Organ trauma & targeted single-layer X-ray flash (e.g. head hit shows skull/brain ONLY!)
    if (cfg.damageOrgans && organId) {
      target.damageOrgan(organId, power * 0.45);
      if (cfg.showXRayFlashOnOrganHit) {
        const layerMap = {
          'internal.brain': ['nervous', 'skeleton'],
          'internal.trachea': ['respiratory'],
          'internal.heart': ['circulatory'],
          'internal.lung.L': ['respiratory'],
          'internal.lung.R': ['respiratory'],
          'internal.ribs.L': ['skeleton', 'respiratory'],
          'internal.ribs.R': ['skeleton', 'respiratory'],
          'internal.liver': ['digestive'],
          'internal.stomach': ['digestive'],
          'internal.spleen': ['digestive'],
          'internal.intestines': ['digestive'],
          'internal.kidney.L': ['urinary'],
          'internal.kidney.R': ['urinary'],
          'internal.bladder': ['urinary'],
          'internal.uterus': ['reproductive'],
          'internal.prostate': ['reproductive'],
          'internal.testes': ['reproductive'],
          'internal.pelvisBone': ['skeleton']
        };
        const hitLayers = layerMap[organId] || ['skeleton'];
        if (!target._xrayPrevLayers) target._xrayPrevLayers = new Set(target.xr.layers);
        target.xr.layers = new Set(hitLayers);
        if (!target.xr.body) {
          target.xr.body = 1;
          target._xrayWasAutoEnabled = true;
        }
        this._xrayFlashTimers.set(target, 1.8);
      }
    }

    // Cry when impact power exceeds threshold
    if (cfg.triggerCry && power >= cfg.cryThreshold) {
      setTimeout(() => {
        if (!this.stage || !this.stage.characters.includes(target)) return;
        target.perform('cry', { addTears: true });
        if (cfg.speakOnHit) {
          const lang = this.stage.lang || 'vi';
          const pool = DIALOGUES[lang]?.cry || DIALOGUES.vi.cry;
          target.say(pool[Math.floor(Math.random() * pool.length)], 'cry', 3.0);
        }
      }, 420);
    } else if (cfg.speakOnHit) {
      const lang = this.stage?.lang || 'vi';
      const hitMap = DIALOGUES[lang]?.hit || DIALOGUES.vi.hit;
      const pool = hitMap[zone] || hitMap.default;
      target.say(pool[Math.floor(Math.random() * pool.length)], 'pain', 2.4);
    }
  }

  handleTouch(ev) {
    if (!this.config.speakOnTouch || !ev.character || !ev.hit) return;
    const c = ev.character;
    if (ev.rub && c.react.speech && c.react.speech.timer >= 0.6) return;
    const lang = this.stage?.lang || 'vi';
    const pack = DIALOGUES[lang]?.touch || DIALOGUES.vi.touch;
    const pool = c.arousal > 68 && Math.random() < 0.45 ? pack.high : (pack[ev.hit.zone] || pack.head);
    c.say(pool[Math.floor(Math.random() * pool.length)], c.react.expr, 3.0);
  }

  handlePat(ev) {
    if (!this.config.speakOnTouch || !ev.target) return;
    const lang = this.stage?.lang || 'vi';
    const pool = DIALOGUES[lang]?.pat || DIALOGUES.vi.pat;
    ev.target.say(pool[Math.floor(Math.random() * pool.length)], 'soft', 2.6);
  }

  handleContact(ev, isNew = true) {
    if (!this.config.reactToContacts || !ev.charA || !ev.charB) return;
    const { charA, charB, zoneA, zoneB, worldPos } = ev;
    // Do NOT trigger passive contact blush/dialogue while either character is executing an active action!
    if (this.stage?.actions?.active?.has(charA.id) || this.stage?.actions?.active?.has(charB.id)) return;
    const isIntimate = (zoneA === 'pubis' || zoneA === 'butt') && (zoneB === 'pubis' || zoneB === 'butt');
    const isMouth = zoneA === 'mouth' && zoneB === 'mouth';
    const isBust = zoneA === 'bust' || zoneB === 'bust';

    const key = isIntimate ? 'pubis' : isMouth ? 'mouth' : isBust ? 'bust' : 'default';
    const lang = this.stage?.lang || 'vi';
    const pack = DIALOGUES[lang]?.contact || DIALOGUES.vi.contact;
    const pool = pack[key] || pack.default;

    for (const c of [charA, charB]) {
      const arousalGain = isIntimate ? (isNew ? 22 : 9) : isMouth ? (isNew ? 18 : 7) : (isNew ? 6 : 2);
      const blushGain = isIntimate ? (isNew ? 0.55 : 0.18) : isMouth ? 0.45 : 0.22;
      c.arousal = clamp(c.arousal + arousalGain, 0, 100);
      c.blushB = clamp(c.blushB + blushGain, 0, 0.98);
      c.react.timer = 2.6;
      c.react.pulse = clamp(c.react.pulse + (isIntimate ? 0.45 : 0.18), 0, 1.6);
      c.react.expr = (isIntimate || isMouth || c.arousal > 60) ? 'flustered' : 'shy';

      if (isIntimate || isBust) {
        c.excite(isNew ? 56 : 24, k => k.startsWith('bust') || k.startsWith('butt'));
      }
      if (isNew || Math.random() < 0.35) {
        c.react.bubbles.push({
          x: worldPos[0] + (Math.random() - 0.5) * 18,
          y: worldPos[1] - 12,
          vy: -24,
          txt: isIntimate || isMouth ? '♥!' : '///',
          col: isIntimate ? '#ff4d7d' : '#ff9ebb',
          life: 1.2,
          max: 1.2
        });
      }
    }

    if (this.config.speakOnTouch && (isNew || !charB.react.speech || charB.react.speech.timer < 0.5)) {
      charB.say(pool[Math.floor(Math.random() * pool.length)], charB.react.expr, 2.8);
      if (isIntimate && isNew && (!charA.react.speech || charA.react.speech.timer < 0.5)) {
        charA.say(pool[(Math.floor(Math.random() * pool.length) + 1) % pool.length], charA.react.expr, 2.8);
      }
    }
  }

  handleAffection(ev) {
    if (!ev || (!ev.actor && !ev.target)) return;
    const { type = 'hug', actor, target, worldPos } = ev;
    const recipient = target || actor;
    const participants = actor && target && actor !== target ? [actor, target] : [recipient];

    const exprByType = {
      hug: { actor: 'soft', target: 'shy', blush: 0.65, bubble: '♥' },
      hold_hands: { actor: 'smile', target: 'shy', blush: 0.52, bubble: '♪' },
      confess: { actor: 'shy', target: 'shy', blush: 0.78, bubble: '♥!' },
      comfort: { actor: 'soft', target: 'smile', blush: 0.36, bubble: '✿' },
      lean_shoulder: { actor: 'soft', target: 'soft', blush: 0.48, bubble: '♥' }
    };
    const meta = exprByType[type] || exprByType.hug;

    if (type === 'comfort' && recipient) {
      recipient.clearMarks?.('tears');
      recipient.react.flinch = 0;
    }

    for (const c of participants) {
      const isAct = c === actor;
      const expr = isAct ? meta.actor : meta.target;
      c.blushB = clamp(Math.max(c.blushB, meta.blush), 0, 0.95);
      c.react.timer = Math.max(c.react.timer, 2.8);
      c.react.pulse = clamp(c.react.pulse + 0.22, 0, 1.2);
      c.react.expr = expr;
      const pos = worldPos || [c.x, c.y - c.getEffectiveBody().H * 1.4];
      c.react.bubbles.push({
        x: pos[0] + (Math.random() - 0.5) * 20,
        y: pos[1] - 12,
        vy: -22,
        txt: meta.bubble,
        col: type === 'comfort' ? '#ffd97d' : '#ff7597',
        life: 1.35,
        max: 1.35
      });
    }

    if (this.config.speakOnTouch) {
      const lang = this.stage?.lang || 'vi';
      const pack = DIALOGUES[lang]?.affection || DIALOGUES.vi.affection;
      const pool = pack[type] || pack.hug;
      const line = pool[Math.floor(Math.random() * pool.length)];
      recipient.say(line, meta.target, 3.0);
    }
  }
}
