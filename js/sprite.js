// The player's sprite: one cell, walks, jumps, obeys gravity.
// Logic is grid-based; drawX/drawY are smoothed positions for rendering only.

export class Sprite {
  constructor(cfg) {
    this.cfg = cfg;
    this.reset(0, 0);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.drawX = x;
    this.drawY = y;
    this.facing = 1;
    this.alive = true;
    this.moveTimer = 0;
    this.fallTimer = 0;
    this.hang = 0;        // ms of float remaining at the top of a jump
    this.jumpBuffer = 0;  // ms a queued jump request remains valid
  }

  get airborne() { return this.hang > 0; }

  /**
   * @param {number} dt ms
   * @param {number} dir -1, 0 or 1
   * @param {(x:number,y:number)=>boolean} solid is this cell blocked for the sprite?
   */
  update(dt, dir, solid) {
    if (!this.alive) return;
    const cfg = this.cfg;

    this.moveTimer = Math.max(0, this.moveTimer - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (dir !== 0) {
      this.facing = dir;
      if (this.moveTimer === 0 && !solid(this.x + dir, this.y)) {
        this.x += dir;
        this.moveTimer = cfg.moveIntervalMs;
      }
    }

    const grounded = solid(this.x, this.y + 1);

    if (this.jumpBuffer > 0 && grounded && this.hang <= 0) {
      let lifted = 0;
      while (lifted < cfg.jumpHeightCells && !solid(this.x, this.y - 1)) {
        this.y -= 1;
        lifted += 1;
      }
      if (lifted > 0) {
        this.hang = cfg.jumpHangMs;
        this.jumpBuffer = 0;
        this.fallTimer = 0;
      }
    }

    if (this.hang > 0) {
      this.hang -= dt;
    } else if (!solid(this.x, this.y + 1)) {
      this.fallTimer += dt;
      while (this.fallTimer >= cfg.fallIntervalMs && !solid(this.x, this.y + 1)) {
        this.y += 1;
        this.fallTimer -= cfg.fallIntervalMs;
      }
      if (solid(this.x, this.y + 1)) this.fallTimer = 0;
    } else {
      this.fallTimer = 0;
    }
  }

  /** Ease the drawn position toward the logical one. */
  updateVisual(dt) {
    const k = 1 - Math.exp(-dt / 35);
    this.drawX += (this.x - this.drawX) * k;
    this.drawY += (this.y - this.drawY) * k;
    if (Math.abs(this.x - this.drawX) > 3) this.drawX = this.x;
    if (Math.abs(this.y - this.drawY) > 4) this.drawY = this.y;
  }
}
