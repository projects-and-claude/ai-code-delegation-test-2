// The settled-block grid. Rows above the top (y < 0) are open space where
// pieces spawn; locking a cell there means the stack overflowed.

export class Grid {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.clear();
  }

  clear() {
    this.cells = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
  }

  /** Walls and floor are solid; the area above the grid is not. */
  isSolid(x, y) {
    if (x < 0 || x >= this.cols || y >= this.rows) return true;
    if (y < 0) return false;
    return this.cells[y][x] !== null;
  }

  /** Lock cells into the grid. Returns false if any cell was above the top. */
  lock(cells, type) {
    let ok = true;
    for (const [x, y] of cells) {
      if (y < 0) { ok = false; continue; }
      this.cells[y][x] = type;
    }
    return ok;
  }

  fullRows() {
    const rows = [];
    for (let y = 0; y < this.rows; y++) {
      if (this.cells[y].every((c) => c !== null)) rows.push(y);
    }
    return rows;
  }

  /** Remove the given rows; everything above shifts down. */
  removeRows(rows) {
    const gone = new Set(rows);
    const kept = this.cells.filter((_, y) => !gone.has(y));
    const fresh = rows.map(() => Array(this.cols).fill(null));
    this.cells = [...fresh, ...kept];
  }

  /** How many rows a set of cells can drop before touching something. */
  dropDistance(cells) {
    let d = 0;
    while (!cells.some(([x, y]) => this.isSolid(x, y + d + 1))) d++;
    return d;
  }
}
