// DOM side of the game: HUD numbers, the overlay card, best score storage.

export class UI {
  constructor(cfg) {
    this.cfg = cfg;
    this.el = {
      score: document.getElementById('score'),
      lines: document.getElementById('lines'),
      level: document.getElementById('level'),
      best: document.getElementById('best'),
      overlay: document.getElementById('overlay'),
      title: document.getElementById('overlay-title'),
      body: document.getElementById('overlay-body'),
      primary: document.getElementById('overlay-button'),
      pause: document.getElementById('pause-button'),
    };
    this.last = {};
    this.best = this.loadBest();
    this.el.best.textContent = this.best;
  }

  onPrimary(fn) { this.el.primary.addEventListener('click', fn); }
  onPause(fn) { this.el.pause.addEventListener('click', fn); }

  updateHud(world) {
    this.set('score', world.score);
    this.set('lines', world.lines);
    this.set('level', world.level);
  }

  set(key, value) {
    if (this.last[key] === value) return;
    this.last[key] = value;
    this.el[key].textContent = value;
  }

  showOverlay({ title, body, button }) {
    this.el.title.textContent = title;
    this.el.body.innerHTML = body; // only ever fed strings from main.js
    this.el.primary.textContent = button;
    this.el.overlay.hidden = false;
    this.el.primary.focus({ preventScroll: true });
  }

  hideOverlay() {
    this.el.overlay.hidden = true;
    this.el.primary.blur();
  }

  /** Stores and returns true if this is a new best. */
  recordScore(score) {
    if (score <= this.best) return false;
    this.best = score;
    this.el.best.textContent = score;
    try { localStorage.setItem(this.cfg.ui.storageKey, String(score)); } catch { /* private mode */ }
    return true;
  }

  loadBest() {
    try { return Number(localStorage.getItem(this.cfg.ui.storageKey)) || 0; } catch { return 0; }
  }
}
