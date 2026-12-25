// A story is a list of append-only turns. Only ancestors of the chosen head count.
function text(value) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError('需要非空文本');
  return value.trim();
}

function names(values) {
  if (!Array.isArray(values) || !values.length) throw new TypeError('需要非空人物列表');
  return [...new Set(Array.from(values, text))];
}

function event(item) {
  const audience = item.audience === 'public' ? 'public' : names(item.audience);
  const message = text(item.text);
  if (item.type === 'fact') return { type: 'fact', text: message, audience };
  if (item.type !== 'open' && item.type !== 'close') throw new TypeError('未知事件类型');
  return { type: item.type, key: text(item.key), text: message, audience };
}

export class Story {
  #turns = new Map();
  #head = null;

  get head() { return this.#head; }

  #turn(id) {
    if (!this.#turns.has(id)) throw new Error('回合不存在');
    return this.#turns.get(id);
  }

  // New branches stay off the main line until explicitly selected.
  add({ id, parent = this.#head, volume = 1, events }) {
    id = text(id);
    if (this.#turns.has(id)) throw new Error('回合 ID 重复');
    const previous = parent === null ? null : this.#turn(parent);
    if (!Number.isSafeInteger(volume) || volume < (previous?.volume ?? 1)) {
      throw new Error('卷号必须为正整数，且不能倒退');
    }
    if (!Array.isArray(events) || !events.length) throw new TypeError('需要事件列表');
    this.#turns.set(id, { id, parent, volume, events: Array.from(events, event) });
    if (parent === this.#head) this.#head = id;
    return id;
  }

  select(id) { this.#head = this.#turn(id).id; }

  // For a shared scene, all participants must know a non-public event.
  // Filter BEFORE reducing threads: a private resolution must not tip off others.
  recall(viewers, head = this.#head) {
    const people = names(viewers);
    const path = [];
    while (head !== null) {
      const turn = this.#turn(head);
      path.push(turn);
      head = turn.parent;
    }
    const history = [];
    const pending = new Map();
    for (const turn of path.reverse()) {
      for (const item of turn.events) {
        if (item.audience !== 'public' && !people.every(p => item.audience.includes(p))) continue;
        history.push(item.text);
        if (item.type === 'open') pending.set(item.key, item.text);
        if (item.type === 'close') pending.delete(item.key);
      }
    }
    return { history, pending: [...pending.values()] };
  }

  // Full author state, including private notes and discarded branches. Never prompt with it.
  save() {
    return JSON.stringify({ version: 1, head: this.#head, turns: [...this.#turns.values()] });
  }

  static load(json) {
    const data = JSON.parse(json);
    if (data?.version !== 1 || !Array.isArray(data.turns)) throw new Error('不支持的存档格式');
    const story = new Story();
    for (const turn of data.turns) {
      if (!Object.hasOwn(turn, 'parent') || !Object.hasOwn(turn, 'volume')) throw new Error('回合不完整');
      story.add(turn);
    }
    if (data.turns.length) story.select(data.head);
    else if (data.head !== null) throw new Error('空存档不能指定主线');
    return story;
  }
}
