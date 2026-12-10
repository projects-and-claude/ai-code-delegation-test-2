// A falling piece. (x, y) is the top-left of its bounding box in grid cells.
// It falls in discrete steps; `progress` lets the renderer interpolate between them.

import { SHAPES, rotate, shapeSize } from './shapes.js';

let nextId = 1;

export class Piece {
  constructor(type, rotation, x, y, stepMs) {
    this.id = nextId++;
    this.type = type;
    this.rotation = ((rotation % 4) + 4) % 4;
    this.shape = rotate(SHAPES[type], this.rotation);
    this.x = x;
    this.y = y;
    this.stepMs = stepMs;
    this.timer = 0;
    this.hold = false; // true while blocked (resting / waiting) -> no interpolation
    this.alive = true;
  }

  get size() { return shapeSize(this.shape); }

  /** Absolute grid cells, optionally offset or using another shape. */
  cells(dx = 0, dy = 0, shape = this.shape) {
    return shape.map(([cx, cy]) => [this.x + cx + dx, this.y + cy + dy]);
  }

  occupies(x, y) {
    return this.shape.some(([cx, cy]) => this.x + cx === x && this.y + cy === y);
  }

  /** The shape this piece would have after turning 90°. */
  nextShape() { return rotate(SHAPES[this.type], this.rotation + 1); }

  applyRotation() {
    this.rotation = (this.rotation + 1) % 4;
    this.shape = rotate(SHAPES[this.type], this.rotation);
  }

  /** 0..1 fraction of the way to the next cell, for smooth drawing. */
  get progress() {
    return this.hold ? 0 : Math.min(1, this.timer / this.stepMs);
  }

  /** Does the (visually interpolated) piece cover this point, in cell units? */
  coversPoint(px, py) {
    const oy = this.y + this.progress;
    return this.shape.some(([cx, cy]) => {
      const x = this.x + cx;
      const y = oy + cy;
      return px >= x && px < x + 1 && py >= y && py < y + 1;
    });
  }
}
