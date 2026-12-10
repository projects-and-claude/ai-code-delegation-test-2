// Draws the world onto a canvas. Reads state only; never changes the simulation.

export class Renderer {
  constructor(canvas, world, fx, cfg) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.fx = fx;
    this.cfg = cfg;
    this.colors = cfg.render.colors;
    this.cell = 24;
    this.dpr = 1;
  }

  /** Fit the grid into the available CSS-pixel box using whole-pixel cells. */
  resize(availW, availH) {
    const { cols, rows } = this.cfg.grid;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.cfg.render.maxDevicePixelRatio);
    this.cell = Math.max(8, Math.floor(Math.min(availW / cols, availH / rows)));
    const w = this.cell * cols;
    const h = this.cell * rows;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  draw() {
    const { ctx, cell: c, world, cfg } = this;
    const { cols, rows } = cfg.grid;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.colors.background;
    ctx.fillRect(0, 0, cols * c, rows * c);

    ctx.save();
    if (this.fx.shakeMs > 0) {
      const m = cfg.render.effects.squishShakePx * (this.fx.shakeMs / cfg.render.effects.squishShakeMs);
      ctx.translate((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m);
    }
    ctx.beginPath();
    ctx.rect(0, 0, cols * c, rows * c);
    ctx.clip();

    this.drawGridLines();
    this.drawSettled();
    if (cfg.render.showLandingGhost) this.drawGhosts();
    this.drawPieces();
    if (cfg.render.showRangeIndicator && world.sprite.alive && world.status === 'playing') this.drawRange();
    this.drawProjectiles();
    this.drawSprite();
    this.drawParticles();
    ctx.restore();
  }

  drawGridLines() {
    const { ctx, cell: c } = this;
    const { cols, rows } = this.cfg.grid;
    ctx.strokeStyle = this.colors.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < cols; x++) { ctx.moveTo(x * c + 0.5, 0); ctx.lineTo(x * c + 0.5, rows * c); }
    for (let y = 1; y < rows; y++) { ctx.moveTo(0, y * c + 0.5); ctx.lineTo(cols * c, y * c + 0.5); }
    ctx.stroke();
  }

  drawBlock(x, y, color, alpha = 1) {
    const { ctx, cell: c } = this;
    const px = x * c;
    const py = y * c;
    const edge = Math.max(2, c * 0.12);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, c - 2, c - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(px + 1, py + 1, c - 2, edge);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(px + 1, py + c - 1 - edge, c - 2, edge);
    ctx.globalAlpha = 1;
  }

  drawSettled() {
    const { grid } = this.world;
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const t = grid.cells[y][x];
        if (t) this.drawBlock(x, y, this.colors.pieces[t]);
      }
    }
  }

  drawGhosts() {
    const { ctx, cell: c, world } = this;
    ctx.lineWidth = 2;
    for (const p of world.pieces) {
      const d = world.grid.dropDistance(p.cells());
      if (d < 2) continue;
      ctx.strokeStyle = this.colors.pieces[p.type];
      ctx.globalAlpha = 0.3;
      for (const [x, y] of p.cells(0, d)) ctx.strokeRect(x * c + 2, y * c + 2, c - 4, c - 4);
      ctx.globalAlpha = 1;
    }
  }

  drawPieces() {
    for (const p of this.world.pieces) {
      const oy = p.y + p.progress;
      for (const [cx, cy] of p.shape) this.drawBlock(p.x + cx, oy + cy, this.colors.pieces[p.type]);
    }
  }

  drawRange() {
    const { ctx, cell: c, world } = this;
    const s = world.sprite;
    const x = (s.drawX + 0.5) * c;
    const y0 = (s.drawY + 0.5) * c;
    const y1 = y0 - world.cfg.attack.rangeCells * c;
    ctx.strokeStyle = world.fireCooldown === 0 ? this.colors.rangeReady : this.colors.range;
    ctx.lineWidth = 2;
    ctx.setLineDash([c * 0.18, c * 0.22]);
    ctx.beginPath();
    ctx.moveTo(x, y0 - c * 0.4);
    ctx.lineTo(x, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x - c * 0.2, y1);
    ctx.lineTo(x + c * 0.2, y1);
    ctx.stroke();
  }

  drawProjectiles() {
    const { ctx, cell: c, world } = this;
    ctx.fillStyle = this.colors.projectile;
    for (const p of world.projectiles) {
      const w = c * 0.2;
      ctx.fillRect((p.col + 0.5) * c - w / 2, p.y * c - c * 0.15, w, c * 0.55);
    }
  }

  drawSprite() {
    const { ctx, cell: c, world } = this;
    const s = world.sprite;
    let sx = 1;
    let sy = 1;
    if (!s.alive) {
      const t = Math.min(1, world.deathAge / 200);
      sy = 1 - 0.82 * t;
      sx = 1 + 0.55 * t;
    } else if (s.airborne) {
      sx = 0.92;
      sy = 1.12;
    }
    const w = c * 0.74 * sx;
    const h = c * 0.74 * sy;
    const cx = (s.drawX + 0.5) * c;
    const bottom = (s.drawY + 1) * c - c * 0.1;
    const x = cx - w / 2;
    const y = bottom - h;

    ctx.fillStyle = this.colors.sprite;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.3);
    else ctx.rect(x, y, w, h);
    ctx.fill();

    // eyes
    const ey = y + h * 0.38;
    const er = Math.max(1.5, Math.min(w, h) * 0.13);
    ctx.fillStyle = this.colors.spriteEyes;
    for (const side of [-1, 1]) {
      const ex = cx + side * w * 0.2 + s.facing * w * 0.06;
      if (s.alive) {
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(ex - er, ey - er * 0.3, er * 2, er * 0.6);
      }
    }
  }

  drawParticles() {
    const { ctx, cell: c } = this;
    for (const p of this.fx.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      const s = p.size * c;
      ctx.fillRect(p.x * c - s / 2, p.y * c - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }
}
