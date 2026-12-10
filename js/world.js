// The game simulation. No DOM, no canvas: pure logic driven by update(dt, input).
// Emits events (shot, pieceDestroyed, linesCleared, squish, ...) for the view layer.

import { Grid } from './grid.js';
import { Sprite } from './sprite.js';
import { Spawner } from './spawner.js';
import { createRng } from './util.js';

export class World {
  constructor(cfg, rng = createRng()) {
    this.cfg = cfg;
    this.rng = rng;
    this.grid = new Grid(cfg.grid.cols, cfg.grid.rows);
    this.sprite = new Sprite(cfg.sprite);
    this.spawner = new Spawner(this);
    this.listeners = [];
    this.reset();
  }

  // ---- events -------------------------------------------------------------
  on(fn) { this.listeners.push(fn); }
  emit(type, data = {}) { for (const fn of this.listeners) fn(type, data); }

  // ---- lifecycle ----------------------------------------------------------
  reset() {
    const { cols, rows } = this.cfg.grid;
    this.grid.clear();
    this.pieces = [];
    this.projectiles = [];
    this.score = 0;
    this.lines = 0;
    this.level = this.cfg.scoring.startLevel;
    this.status = 'playing'; // 'playing' | 'over'
    this.reason = null;      // 'squished' | 'overflow'
    this.deathAge = 0;
    this.fireCooldown = 0;
    this.sprite.reset(Math.floor(cols / 2), rows - 1);
    this.spawner.reset();
  }

  gameOver(reason) {
    if (this.status === 'over') return;
    this.status = 'over';
    this.reason = reason;
    this.emit('gameOver', { reason, score: this.score });
  }

  /**
   * @param {number} dt ms
   * @param {{dir?:number, jumpPressed?:boolean, firePressed?:boolean, fireHeld?:boolean}} input
   */
  update(dt, input = {}) {
    this.sprite.updateVisual(dt);
    if (this.status !== 'playing') {
      this.deathAge += dt;
      return;
    }

    if (input.jumpPressed) this.sprite.jumpBuffer = this.cfg.sprite.jumpBufferMs;
    this.sprite.update(dt, input.dir || 0, (x, y) => this.blockedForSprite(x, y));

    this.updateShooting(dt, input);
    this.spawner.update(dt);
    this.updatePieces(dt);
    if (this.status === 'playing') this.resolveLines();
  }

  // ---- sprite -------------------------------------------------------------
  blockedForSprite(x, y) {
    if (y < 0) return true;
    return this.grid.isSolid(x, y) || this.pieces.some((p) => p.occupies(x, y));
  }

  // ---- shooting -----------------------------------------------------------
  updateShooting(dt, input) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if ((input.firePressed || input.fireHeld) && this.fireCooldown === 0) this.fire();
    for (const p of this.projectiles) this.advanceProjectile(p, dt);
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  fire() {
    const s = this.sprite;
    this.projectiles.push({ col: s.x, y: s.y + 0.5, travelled: 0, alive: true });
    this.fireCooldown = this.cfg.attack.cooldownMs;
    this.emit('shot', { col: s.x, y: s.y + 0.5 });
  }

  advanceProjectile(p, dt) {
    const { rangeCells, projectileSpeedCellsPerSec } = this.cfg.attack;
    let dist = (projectileSpeedCellsPerSec * dt) / 1000;
    while (dist > 1e-9 && p.alive) {
      const step = Math.min(0.25, dist, rangeCells - p.travelled);
      dist -= step;
      p.y -= step;
      p.travelled += step;
      this.hitTest(p);
      if (p.alive && p.travelled >= rangeCells - 1e-9) {
        p.alive = false;
        this.emit('shotFizzle', { col: p.col, y: p.y });
      }
    }
  }

  hitTest(p) {
    const piece = this.pieces.find((pc) => pc.alive && pc.coversPoint(p.col + 0.5, p.y));
    if (piece) {
      this.destroyPiece(piece);
      p.alive = false;
      return;
    }
    const row = Math.floor(p.y);
    if (row >= 0 && this.grid.isSolid(p.col, row)) {
      p.alive = false;
      if (this.cfg.attack.canDestroySettledBlocks) {
        const type = this.grid.cells[row][p.col];
        this.grid.cells[row][p.col] = null;
        this.emit('blockBroken', { x: p.col, y: row, type });
      } else {
        this.emit('shotBlocked', { col: p.col, y: p.y });
      }
    }
  }

  destroyPiece(piece) {
    piece.alive = false;
    this.pieces = this.pieces.filter((p) => p !== piece);
    this.score += this.cfg.attack.scorePerPiece;
    const oy = piece.y + piece.progress;
    this.emit('pieceDestroyed', {
      type: piece.type,
      cells: piece.shape.map(([cx, cy]) => [piece.x + cx, oy + cy]),
    });
  }

  // ---- falling pieces -----------------------------------------------------
  updatePieces(dt) {
    // Lowest first, so upper pieces see the space freed by lower ones.
    const order = [...this.pieces].sort((a, b) => b.y - a.y);
    for (const p of order) {
      if (!p.alive) continue;
      this.stepPiece(p, dt);
      if (this.status !== 'playing') break;
    }
    this.pieces = this.pieces.filter((p) => p.alive);
  }

  gridBlocked(cells) { return cells.some(([x, y]) => this.grid.isSolid(x, y)); }

  blockedByOtherPiece(piece, cells) {
    return this.pieces.some(
      (o) => o !== piece && o.alive && cells.some(([x, y]) => o.occupies(x, y)),
    );
  }

  hitsSprite(cells) {
    const s = this.sprite;
    return s.alive && cells.some(([x, y]) => x === s.x && y === s.y);
  }

  stepPiece(p, dt) {
    p.hold = this.gridBlocked(p.cells(0, 1));
    p.timer += dt;

    while (p.timer >= p.stepMs) {
      if (this.rng.chance(this.cfg.pieces.tumbleChancePerStep)) this.tryTumble(p);

      const next = p.cells(0, 1);
      if (this.gridBlocked(next)) { this.lockPiece(p); return; }

      if (this.hitsSprite(next)) {
        p.y += 1;
        p.timer = 0;
        this.squish(p);
        return;
      }

      if (this.blockedByOtherPiece(p, next)) {
        p.timer = p.stepMs; // wait, ready to go the moment the way clears
        p.hold = true;
        return;
      }

      p.y += 1;
      p.timer -= p.stepMs;
    }
    p.hold = this.gridBlocked(p.cells(0, 1));
  }

  tryTumble(p) {
    const cells = p.cells(0, 0, p.nextShape());
    const fits = cells.every(([x, y]) => x >= 0 && x < this.grid.cols && !this.grid.isSolid(x, y));
    if (fits && !this.blockedByOtherPiece(p, cells) && !this.hitsSprite(cells)) {
      p.applyRotation();
    }
  }

  lockPiece(p) {
    p.alive = false;
    const ok = this.grid.lock(p.cells(), p.type);
    this.emit('lock', { cells: p.cells(), type: p.type });
    if (!ok) this.gameOver('overflow');
  }

  squish(piece) {
    this.sprite.alive = false;
    this.emit('squish', { x: this.sprite.x, y: this.sprite.y, type: piece.type });
    this.gameOver('squished');
  }

  // ---- line clearing & levels --------------------------------------------
  resolveLines() {
    const rows = this.grid.fullRows();
    if (rows.length === 0) return;

    const { lineScores, linesPerLevel, startLevel } = this.cfg.scoring;
    const count = rows.length;
    this.score += lineScores[Math.min(count, lineScores.length - 1)] * this.level;
    this.lines += count;

    const rowColors = rows.map((r) => this.grid.cells[r].slice());
    this.emit('linesCleared', { rows, count, rowColors });
    this.grid.removeRows(rows);

    // The sprite sits above some cleared rows -> it drops with the stack.
    const shift = rows.filter((r) => r > this.sprite.y).length;
    this.sprite.y += shift;
    this.sprite.drawY += shift;

    const level = startLevel + Math.floor(this.lines / linesPerLevel);
    if (level !== this.level) {
      this.level = level;
      this.emit('levelUp', { level });
    }
  }
}
