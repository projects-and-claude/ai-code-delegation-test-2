// Unified input: keyboard + on-screen touch buttons -> one small state object.
// Actions: left, right, jump, fire.

const KEY_MAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  KeyZ: 'fire', KeyX: 'fire', KeyJ: 'fire', KeyK: 'fire',
};

export class Input {
  constructor() {
    this.held = new Set();
    this.dirStack = [];   // most recently pressed direction wins
    this.jumpEdge = false;
    this.fireEdge = false;
    this.onButtons = new Set(); // elements to un-highlight on reset
  }

  press(action) {
    if (this.held.has(action)) return;
    this.held.add(action);
    if (action === 'left' || action === 'right') this.dirStack.push(action);
    if (action === 'jump') this.jumpEdge = true;
    if (action === 'fire') this.fireEdge = true;
  }

  release(action) {
    this.held.delete(action);
    this.dirStack = this.dirStack.filter((a) => a !== action);
  }

  reset() {
    this.held.clear();
    this.dirStack = [];
    this.jumpEdge = false;
    this.fireEdge = false;
    for (const el of this.onButtons) el.classList.remove('active');
    this.onButtons.clear();
  }

  /** Snapshot for one frame; clears the one-shot "pressed" flags. */
  poll() {
    const last = this.dirStack[this.dirStack.length - 1];
    const snap = {
      dir: last === 'left' ? -1 : last === 'right' ? 1 : 0,
      jumpPressed: this.jumpEdge,
      firePressed: this.fireEdge,
      fireHeld: this.held.has('fire'),
    };
    this.jumpEdge = false;
    this.fireEdge = false;
    return snap;
  }

  bindKeyboard(target = window) {
    target.addEventListener('keydown', (e) => {
      const action = KEY_MAP[e.code];
      if (!action) return;
      e.preventDefault();
      if (!e.repeat) this.press(action);
    });
    target.addEventListener('keyup', (e) => {
      const action = KEY_MAP[e.code];
      if (action) { e.preventDefault(); this.release(action); }
    });
    target.addEventListener('blur', () => this.reset());
  }

  /** Buttons carry data-action="left|right|jump|fire". Multi-touch safe. */
  bindTouchButtons(root = document) {
    root.querySelectorAll('[data-action]').forEach((el) => {
      const action = el.dataset.action;
      const down = (e) => {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch { /* synthetic or ended pointer */ }
        el.classList.add('active');
        this.onButtons.add(el);
        this.press(action);
      };
      const up = (e) => {
        e.preventDefault();
        el.classList.remove('active');
        this.onButtons.delete(el);
        this.release(action);
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }
}
