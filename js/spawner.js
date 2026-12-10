// Decides when, where and what falls. Several pieces can be in flight at once.

import { Piece } from './piece.js';
import { clamp } from './util.js';

export class Spawner {
  constructor(world) {
    this.world = world;
    this.timer = 0;
  }

  reset() {
    this.timer = this.world.cfg.spawn.firstDelayMs;
  }

  maxConcurrent() {
    const { spawn } = this.world.cfg;
    const extra = Math.floor((this.world.level - 1) / spawn.extraConcurrentEveryLevels);
    return Math.min(spawn.maxConcurrentCap, spawn.baseMaxConcurrent + extra);
  }

  nextInterval() {
    const { spawn } = this.world.cfg;
    const mult = Math.max(
      spawn.minIntervalMultiplier,
      spawn.intervalMultiplierPerLevel ** (this.world.level - 1),
    );
    return this.world.rng.range(spawn.minIntervalMs, spawn.maxIntervalMs) * mult;
  }

  stepMs() {
    const { pieces } = this.world.cfg;
    const base = Math.max(
      pieces.minStepMs,
      pieces.baseStepMs * pieces.stepMultiplierPerLevel ** (this.world.level - 1),
    );
    const jitter = this.world.rng.range(-pieces.stepJitter, pieces.stepJitter);
    return Math.max(pieces.minStepMs * 0.8, base * (1 + jitter));
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = this.nextInterval();
    if (this.world.pieces.length >= this.maxConcurrent()) return;
    const piece = this.createPiece();
    if (piece) this.world.pieces.push(piece);
    else this.timer = Math.min(this.timer, 250); // area was busy, retry soon
  }

  createPiece() {
    const { rng, cfg } = this.world;
    const tries = rng.chance(cfg.spawn.helpfulChance) ? cfg.spawn.helpfulCandidates : 1;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < tries; i++) {
      const cand = this.randomCandidate();
      if (!this.spawnAreaFree(cand)) continue;
      const score = tries > 1 ? this.evaluate(cand) : 0;
      if (score < bestScore) { best = cand; bestScore = score; }
    }
    return best;
  }

  randomCandidate() {
    const { rng, cfg, sprite, grid } = this.world;
    const type = rng.pick(cfg.pieces.enabled);
    const rotation = cfg.pieces.randomOrientation ? rng.int(0, 3) : 0;
    const piece = new Piece(type, rotation, 0, 0, this.stepMs());
    const { w, h } = piece.size;
    let x = rng.int(0, grid.cols - w);
    if (sprite.alive && rng.chance(cfg.spawn.biasTowardSpriteChance)) {
      x = clamp(sprite.x - rng.int(0, w - 1), 0, grid.cols - w);
    }
    piece.x = x;
    piece.y = -h; // starts fully above the visible grid
    return piece;
  }

  spawnAreaFree(piece) {
    const cells = [...piece.cells(), ...piece.cells(0, 1)];
    return !this.world.pieces.some((o) => cells.some(([x, y]) => o.occupies(x, y)));
  }

  /** Lower is better: penalise holes it would leave, prefer landing low. */
  evaluate(piece) {
    const { grid } = this.world;
    const cells = piece.cells();
    const d = grid.dropDistance(cells);
    const lowest = new Map(); // column -> lowest landing row
    for (const [x, y] of cells) lowest.set(x, Math.max(lowest.get(x) ?? -Infinity, y + d));
    let holes = 0;
    let maxY = -Infinity;
    for (const [x, y] of lowest) {
      maxY = Math.max(maxY, y);
      for (let yy = y + 1; yy < grid.rows && !grid.isSolid(x, yy); yy++) holes++;
    }
    return holes * 3 - maxY * 0.15;
  }
}
