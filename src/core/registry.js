/** Generic plug-and-play Registry for clothes, hair, accessories, jewelry, organs, marks, expressions, and actions. */
export class Registry {
  constructor(name) {
    this.name = name;
    this._items = new Map();
  }

  register(id, item) {
    const key = id || item?.id;
    if (!key) throw new Error(`[${this.name}] Cannot register item without id`);
    this._items.set(key, { id: key, ...item });
    return this;
  }

  registerMany(items) {
    if (Array.isArray(items)) {
      for (const item of items) this.register(item.id, item);
    } else if (items && typeof items === 'object') {
      for (const [k, v] of Object.entries(items)) this.register(k, v);
    }
    return this;
  }

  get(id) {
    return this._items.get(id) || null;
  }

  has(id) {
    return this._items.has(id);
  }

  list() {
    return [...this._items.keys()];
  }

  values() {
    return [...this._items.values()];
  }

  entries() {
    return [...this._items.entries()];
  }

  filter(predicate) {
    return this.values().filter(predicate);
  }
}
