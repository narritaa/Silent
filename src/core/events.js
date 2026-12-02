/** Lightweight synchronous EventEmitter for Character, Stage, and Shell hooks. */
export class EventEmitter {
  constructor() {
    this._ev = new Map();
  }

  on(event, fn) {
    if (!this._ev.has(event)) this._ev.set(event, new Set());
    this._ev.get(event).add(fn);
    return this;
  }

  off(event, fn) {
    const set = this._ev.get(event);
    if (set) set.delete(fn);
    return this;
  }

  once(event, fn) {
    const wrap = (payload, sender) => {
      this.off(event, wrap);
      fn(payload, sender);
    };
    return this.on(event, wrap);
  }

  emit(event, payload) {
    const set = this._ev.get(event);
    if (!set || set.size === 0) return;
    for (const fn of [...set]) {
      fn(payload, this);
    }
  }
}
