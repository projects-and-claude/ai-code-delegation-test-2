import test from 'node:test';
import assert from 'node:assert/strict';

import { createConfig } from '../js/config.js';
import { World } from '../js/world.js';
import { Piece } from '../js/piece.js';
import { SHAPES, rotate } from '../js/shapes.js';
import { Grid } from '../js/grid.js';
import { createRng } from '../js/util.js';

const TICK = 1000 / 60;

/** A world with spawning disabled so tests control every piece. */
function makeWorld(overrides = {}) {
  const cfg = createConfig({ spawn: { firstDelayMs: 1e9 }, ...overrides });
  return new World(cfg, createRng(1));
}

function run(world, ms, input = {}) {
  const n = Math.ceil(ms / TICK);
  for (let i = 0; i < n; i++) {
    world.update(TICK, input);
    input = { ...input, jumpPressed: false, firePressed: false };
  }
}

/** A stationary O piece (2x2) whose top-left is (x, y). */
function frozenPiece(x, y, type = 'O') {
  return new Piece(type, 0, x, y, 1e9);
}

test('every rotation of every shape is normalized and has 4 cells', () => {
  for (const type of Object.keys(SHAPES)) {
    for (let r = 0; r < 4; r++) {
      const cells = rotate(SHAPES[type], r);
      assert.equal(cells.length, 4);
      assert.equal(Math.min(...cells.map((c) => c[0])), 0);
      assert.equal(Math.min(...cells.map((c) => c[1])), 0);
    }
  }
});

test('grid removes full rows and shifts the rest down', () => {
  const g = new Grid(4, 4);
  g.cells[3] = ['I', 'I', 'I', 'I'];
  g.cells[2] = ['O', null, null, null];
  assert.deepEqual(g.fullRows(), [3]);
  g.removeRows([3]);
  assert.equal(g.cells[3][0], 'O');
  assert.equal(g.fullRows().length, 0);
});

test('sprite falls to the floor and stands there', () => {
  const w = makeWorld();
  w.sprite.y = 5;
  run(w, 2000);
  assert.equal(w.sprite.y, w.cfg.grid.rows - 1);
});

test('sprite jumps exactly one cell, then lands again', () => {
  const w = makeWorld();
  const floor = w.cfg.grid.rows - 1;
  run(w, 50, { jumpPressed: true });
  assert.equal(w.sprite.y, floor - 1);
  run(w, 1000);
  assert.equal(w.sprite.y, floor);
});

test('sprite can climb a 1-cell step but not a 2-cell wall', () => {
  const w = makeWorld();
  const floor = w.cfg.grid.rows - 1;
  const x = w.sprite.x;

  w.grid.cells[floor][x + 1] = 'I';
  run(w, 30, { jumpPressed: true });
  run(w, 60, { dir: 1 }); // a single step right while still in the air
  run(w, 500);
  assert.equal(w.sprite.x, x + 1);
  assert.equal(w.sprite.y, floor - 1, 'stands on top of the step');

  // Two-high wall right next to the sprite.
  const w2 = makeWorld();
  w2.grid.cells[floor][x + 1] = 'I';
  w2.grid.cells[floor - 1][x + 1] = 'I';
  run(w2, 30, { jumpPressed: true });
  run(w2, 400, { dir: 1 });
  assert.equal(w2.sprite.x, x, 'blocked by the wall');
});

test('a piece landing on the sprite squishes it and ends the game', () => {
  const w = makeWorld();
  const { x, y } = w.sprite;
  const p = new Piece('O', 0, x, y - 3, 100);
  w.pieces.push(p);
  run(w, 1000);
  assert.equal(w.status, 'over');
  assert.equal(w.reason, 'squished');
  assert.equal(w.sprite.alive, false);
});

test('shot destroys the whole piece within 3.5 cells', () => {
  const w = makeWorld();
  const { x, y } = w.sprite; // y = 19, shot spans 19.5 -> 16.0
  const p = frozenPiece(x, y - 4); // rows 15-16, bottom row reaches the shot
  w.pieces.push(p);
  run(w, 400, { firePressed: true });
  assert.equal(w.pieces.length, 0, 'entire piece removed, not one cell');
  assert.equal(w.score, w.cfg.attack.scorePerPiece);
});

test('shot does not reach a piece beyond 3.5 cells', () => {
  const w = makeWorld();
  const { x, y } = w.sprite;
  const p = frozenPiece(x, y - 6); // rows 13-14, out of range
  w.pieces.push(p);
  run(w, 400, { firePressed: true });
  assert.equal(w.pieces.length, 1);
  assert.equal(w.projectiles.length, 0, 'projectile expired at max range');
});

test('shot is blocked by settled blocks and does not break them', () => {
  const w = makeWorld();
  const { x, y } = w.sprite;
  w.grid.cells[y - 1][x] = 'T'; // ceiling directly above
  w.pieces.push(frozenPiece(x, y - 4));
  run(w, 400, { firePressed: true });
  assert.equal(w.pieces.length, 1, 'piece behind the block is untouched');
  assert.equal(w.grid.cells[y - 1][x], 'T');
});

test('fire cooldown limits the rate of shots', () => {
  const w = makeWorld();
  let shots = 0;
  w.on((t) => { if (t === 'shot') shots++; });
  run(w, 1000, { fireHeld: true });
  const expected = Math.ceil(1000 / w.cfg.attack.cooldownMs);
  assert.ok(shots >= expected - 1 && shots <= expected, `shots=${shots}`);
});

test('completing a row clears it and scores', () => {
  const w = makeWorld();
  const floor = w.cfg.grid.rows - 1;
  const cols = w.cfg.grid.cols;
  // Fill the floor row except the 4 cells an I piece will fill.
  for (let x = 0; x < cols; x++) if (x < 3 || x > 6) w.grid.cells[floor][x] = 'O';
  w.sprite.x = 0; // keep the sprite out of the way (cell is occupied -> move up)
  w.sprite.y = floor - 1;
  w.pieces.push(new Piece('I', 0, 3, floor - 2, 50));
  run(w, 400);
  assert.equal(w.lines, 1);
  assert.equal(w.score, w.cfg.scoring.lineScores[1] * 1);
});

test('locking above the top is an overflow game over', () => {
  const w = makeWorld();
  for (let y = 0; y < w.cfg.grid.rows; y++) w.grid.cells[y][0] = 'I';
  w.sprite.x = 5;
  w.pieces.push(new Piece('O', 0, 0, -3, 20));
  run(w, 500);
  assert.equal(w.status, 'over');
  assert.equal(w.reason, 'overflow');
});

test('two falling pieces never overlap each other or settled blocks', () => {
  const w = makeWorld();
  w.sprite.x = 0;
  w.pieces.push(new Piece('I', 1, 5, 0, 60));
  w.pieces.push(new Piece('I', 1, 5, -5, 40));
  for (let i = 0; i < 400; i++) {
    w.update(TICK, {});
    const seen = new Set();
    for (const p of w.pieces) {
      for (const [x, y] of p.cells()) {
        const key = `${x},${y}`;
        assert.ok(!seen.has(key), 'pieces overlap');
        seen.add(key);
        assert.ok(!w.grid.isSolid(x, y), 'piece inside settled block');
      }
    }
  }
});

test('fuzz: random bot plays 90 seconds at several seeds without breaking invariants', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const rng = createRng(seed);
    const w = new World(createConfig(), createRng(seed * 7));
    let dir = 0;
    for (let i = 0; i < 90 * 60; i++) {
      if (i % 30 === 0) dir = rng.int(-1, 1);
      w.update(TICK, {
        dir,
        jumpPressed: rng.chance(0.03),
        fireHeld: rng.chance(0.5),
      });
      if (w.status === 'over') break;
      const s = w.sprite;
      assert.ok(s.x >= 0 && s.x < w.cfg.grid.cols && s.y >= 0 && s.y < w.cfg.grid.rows);
      assert.ok(!w.grid.isSolid(s.x, s.y), 'sprite embedded in a block');
      for (const p of w.pieces) {
        for (const [x, y] of p.cells()) assert.ok(!w.grid.isSolid(x, y), 'piece in block');
      }
    }
  }
});
