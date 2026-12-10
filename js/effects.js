// Visual-only effects (particles, screen shake) driven by world events.

export class Effects {
  constructor(cfg) {
    this.cfg = cfg;
    this.particles = [];
    this.shakeMs = 0;
    this.reset();
  }

  reset() {
    this.particles.length = 0;
    this.shakeMs = 0;
  }

  color(type) { return this.cfg.render.colors.pieces[type] || '#fff'; }

  /** Subscribe with world.on((type, data) => fx.handle(type, data)). */
  handle(type, data) {
    const per = this.cfg.render.effects.particlesPerCell;
    switch (type) {
      case 'pieceDestroyed':
        for (const [x, y] of data.cells) this.burst(x + 0.5, y + 0.5, this.color(data.type), per, 5);
        break;
      case 'linesCleared':
        data.rows.forEach((row, i) => {
          data.rowColors[i].forEach((t, x) => this.burst(x + 0.5, row + 0.5, this.color(t), per, 4));
        });
        break;
      case 'blockBroken':
        this.burst(data.x + 0.5, data.y + 0.5, this.color(data.type), per, 4);
        break;
      case 'squish':
        this.burst(data.x + 0.5, data.y + 0.7, this.cfg.render.colors.sprite, per * 3, 6);
        this.shakeMs = this.cfg.render.effects.squishShakeMs;
        break;
      case 'shot':
        this.burst(data.col + 0.5, data.y - 0.4, this.cfg.render.colors.projectile, 3, 2);
        break;
      case 'shotBlocked':
      case 'shotFizzle':
        this.burst(data.col + 0.5, data.y, this.cfg.render.colors.projectile, 4, 2.5);
        break;
      default:
    }
  }

  burst(x, y, color, count, speed) {
    const life = this.cfg.render.effects.particleLifeMs;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5,
        life, maxLife: life, color, size: 0.08 + Math.random() * 0.1,
      });
    }
  }

  update(dt) {
    const s = dt / 1000;
    this.shakeMs = Math.max(0, this.shakeMs - dt);
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += 12 * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }
}
