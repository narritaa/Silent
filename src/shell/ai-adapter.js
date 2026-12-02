/**
 * Optional Autonomous AI / Behavior Outer Shell.
 * Listens to stage events and drives character actions using either built-in modes
 * ('passive', 'friendly', 'counterattack') or a custom async/sync decisionFn.
 */
export class AutonomousShell {
  constructor(options = {}) {
    this.mode = options.mode || 'passive'; // 'passive' | 'friendly' | 'counterattack'
    this.decisionFn = options.decisionFn || null;
    this.stage = null;
    this._onImpact = null;
    this._onPat = null;
  }

  attach(stage) {
    if (this.stage) this.detach();
    this.stage = stage;

    this._onImpact = ev => {
      if (this.decisionFn) {
        this.decisionFn({ type: 'impact', event: ev, stage });
        return;
      }
      if (this.mode === 'counterattack' && ev.actor && ev.target && ev.actor !== ev.target) {
        const attacker = ev.actor;
        const defender = ev.target;
        setTimeout(() => {
          if (!this.stage || !this.stage.characters.includes(defender) || !this.stage.characters.includes(attacker)) return;
          const parts = ['face.cheek.L', 'internal.stomach', 'internal.liver', 'sternum'];
          const part = parts[Math.floor(Math.random() * parts.length)];
          defender.perform(Math.random() < 0.72 ? 'punch' : 'kick', { target: attacker, part, power: 0.85 });
        }, 950);
      }
    };

    this._onPat = ev => {
      if (this.decisionFn) {
        this.decisionFn({ type: 'pat', event: ev, stage });
        return;
      }
      if (this.mode === 'friendly' && ev.actor && ev.target) {
        setTimeout(() => {
          if (this.stage?.characters.includes(ev.target)) ev.target.perform('smile');
        }, 300);
      }
    };

    stage.on('impact', this._onImpact);
    stage.on('pat', this._onPat);
    return this;
  }

  detach() {
    if (!this.stage) return this;
    if (this._onImpact) this.stage.off('impact', this._onImpact);
    if (this._onPat) this.stage.off('pat', this._onPat);
    this.stage = null;
    return this;
  }
}
