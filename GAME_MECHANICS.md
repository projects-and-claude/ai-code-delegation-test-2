# Game Mechanics — "Tetris with a Sprite" (my understanding of the prompt)

## 1. One-line summary

A Tetris-like falling-block puzzle where the pieces are chaotic (random angle, several at once), and the player doesn't just place pieces: they control a small **sprite** living inside the grid who must avoid being crushed, while shooting/striking upward to destroy incoming blocks. Goal: same as Tetris — **complete full horizontal lines to clear them and score**.

---

## 2. The playfield

- A grid of cells (default **10 wide × 20 tall**, like Tetris).
- Two kinds of content: **settled blocks** (locked into grid cells) and **falling pieces** (in flight, not yet locked).
- Settled blocks are static, solid, and form the "terrain" the sprite walks on.
- The sprite occupies exactly **one cell** and shares the grid with the blocks.

## 3. Falling pieces

### 3.1 Shapes
Standard tetrominoes (I, O, T, S, Z, J, L). Optional later: pentominoes / single cells for variety.

### 3.2 What is "random" about them
| Property | Behavior |
|---|---|
| **Spawn column / x-position** | Random across the top |
| **Number at once** | Several pieces in flight simultaneously (e.g. 1–4, ramping up with level) |
| **Spawn timing** | Random intervals, so pieces are staggered, not in a wave |
| **Rotation / "angle"** | Random orientation at spawn |
| **Fall speed** | Base speed set by level, optionally with slight per-piece variation |

### 3.3 The "random angle" question (my interpretation)
This is the most ambiguous part. Two readings:

1. **Discrete (my default):** angle = one of the 4 tetromino orientations (0°, 90°, 180°, 270°). Pieces spawn in a random orientation and may tumble (rotate in 90° steps) as they fall. This keeps everything grid-aligned so lines can actually be completed.
2. **Continuous / physics:** pieces fall at arbitrary angles (e.g. 37°) and tilt.

I chose **(1) discrete** as the base design because Tetris line-clearing requires grid-aligned landing. Option (2) could be a "chaos mode" where the piece **snaps to the nearest grid orientation on landing**, but looks free-rotating in flight.

An alternative reading of "angle" is the **direction of travel** (pieces drifting diagonally while falling). I'd treat this as an optional variant: pieces get a slight horizontal drift and then snap to the grid when they touch down.

### 3.4 Falling & landing
- Pieces fall **cell by cell** (discrete steps) at a rate set by level.
- A piece **locks** when any of its cells would move into a settled block or the floor, after a very short lock delay (~0.3–0.5 s) — or immediately, since the player doesn't control the pieces (see 3.5).
- Falling pieces **don't collide with each other mid-air in a destructive way**; if two pieces would overlap, the lower one is resolved first and the upper one stacks/lands on it (they behave like normal Tetris blocks once one has locked).
- On locking, the piece's cells become settled blocks.

### 3.5 Who controls the pieces?
**Nobody.** This is the key twist: the player does **not** steer falling pieces. Blocks arrive chaotically and the player's agency comes through the **sprite** (movement, jumping, destroying incoming blocks). The grid fills up on its own, and the player must clear lines indirectly (see §7).

---

## 4. The sprite

A small character, 1 cell in size.

### 4.1 Gravity
- Falls downward at a constant rate (faster than blocks) when there is no solid cell beneath it.
- Stands on the floor or on any settled block.
- Can **stand on locked blocks**, which means a growing stack becomes the walking surface.

### 4.2 Movement
- **Left / right:** moves one cell at a time (or smoothly, with continuous held-key movement), blocked by settled blocks.
- Cannot walk through settled blocks, walls, or the floor.
- Can walk **under** a falling piece (that's the danger).

### 4.3 Jump
- Jumps **exactly 1 cell** up, then gravity pulls it back down.
- Consequently, the sprite can **climb a 1-cell step** (jump onto an adjacent block that's 1 cell higher) but **not a 2-cell wall**.
- Jump is only available when standing on something (no double-jump / air-jump).
- The jump has a brief air time; the sprite is vulnerable while airborne too.

### 4.4 Consequences of the 1-cell jump
- The terrain matters: a tall, jagged stack can **trap** the sprite in a pit, or cut the playfield into isolated regions.
- Being trapped in a well isn't fatal by itself, but it removes mobility, so the next falling piece likely kills the sprite. The sprite can also shoot blocks around it to **dig out**.

---

## 5. Squish rule (the loss condition)

- **If a falling piece locks into / moves into the sprite's cell, the sprite is squished → game over (failure).**
- Precisely: a falling piece cannot enter a cell occupied by the sprite without crushing it. If the piece's next step would overlap the sprite's cell, the sprite dies.
- The sprite can be crushed even while **jumping** (airborne in a cell the piece moves into).
- Special case — **pinned against ground / a ceiling:** if a block settles directly on top of the sprite while it's standing, it dies. There's no "squeeze through" mechanic.
- Optional: a **brief warning** — a shadow/column highlight beneath each falling piece, showing where it will land, to make dodging fair given that pieces are chaotic.

### Secondary loss condition (classic Tetris)
- If the **stack reaches the top** of the field (blocks spawn into already-occupied cells), the game is also lost. This is the "overflow" fail state.

---

## 6. The sprite's attack

The prompt leaves "direct or shooting" open. I understand these as two candidate designs, and I'd pick one (or offer both as variants):

### Option A — Shooting (my default)
- Press a key to fire a **projectile straight upward** from the sprite's cell.
- Projectile travels up the column at a fixed speed until it hits a block.
- **Hits:** it damages the first block cell it hits (falling or settled).
- Limited by **cooldown** (e.g. 0.5–1 s) and/or **ammo** that regenerates over time, so it can't be spammed.
- Pros: gives a skill-shot feel, and has a clear risk/reward (you have to be below the thing you want to destroy, which is also where it will crush you).

### Option B — Direct / melee
- Press a key to **punch/strike the cell directly above** the sprite (and maybe one more).
- Short range, no travel time; destroys a block cell immediately.
- Pros: simple, tactile. Cons: you need to be **very** close to the block, i.e. in danger.

### What "destroy some incoming blocks" means
Attacks should remove **parts of pieces**, not whole pieces — "destroy **some** incoming blocks" suggests partial destruction:

- A piece is made of 4 cells. A hit **removes one cell** (the one hit). The remaining cells continue to fall as a smaller, irregular fragment (possibly splitting into disconnected parts).
- Optionally, pieces could have 2 hit points (cracked, then destroyed).
- Attacks can hit **falling** pieces, and (design choice) possibly **settled** blocks, which lets the sprite dig tunnels/escape routes — but this also opens a way to *remove* blocks you need for a line. I'd allow it with a stronger cooldown.

### Attack direction
**Upwards only**, as stated. No horizontal/downward attacks. This means:
- The sprite must be **directly beneath** the thing it wants to hit.
- Settled blocks stacked directly above the sprite (a ceiling) block the shot.

---

## 7. Goal & line clearing ("same as Tetris")

- **A row is complete when all cells in it are filled with settled blocks.** Complete rows are removed; everything above shifts down by one row per cleared line (standard Tetris gravity — or "sticky"/cascade as an advanced variant).
- **Sprite and line clears:** if the sprite is standing in a row that clears, it **drops** with the stack rather than dying (it sits in a cell, and a row can't be "complete" if the sprite's cell is empty of block anyway — a row with the sprite in it is *not* full unless we count the sprite's cell as filled; see below).
- **Wrinkle:** the sprite occupies a cell in the row it stands in, and that cell isn't a block. So **a row can't be completed while the sprite is in it.** Interpretation: the sprite must **step out of the row's gap** for the line to complete. That creates a neat tension: the sprite often stands in the last gap that needs filling.
- If the player destroys block cells to survive, they may punch holes in rows they were building, so attacks have a **cost to scoring**.

### Scoring (Tetris-style)
| Lines cleared at once | Points (× level) |
|---|---|
| 1 | 100 |
| 2 | 300 |
| 3 | 500 |
| 4 | 800 |
Plus small bonuses for: destroying incoming block cells, surviving time, and near-miss dodges (optional).

### Level progression
- Level goes up every N lines (e.g. 10).
- Higher level → faster fall speed, more simultaneous pieces, shorter gaps between spawns.

### Win condition
Classic Tetris is endless, so: **no hard win** — the goal is a **high score** / survive as long as possible. Optional modes: "clear 40 lines" (sprint), "survive 3 min" (endurance).

---

## 8. Controls (proposed)

| Action | Keys |
|---|---|
| Move left / right | ← → (or A / D) |
| Jump (1 cell) | ↑ or Space (or W) |
| Attack upward | Z / X / J (separate from jump) |
| Pause | P / Esc |
| Restart | R (after game over) |

---

## 9. Game loop / tick order

Each tick:
1. Spawn new pieces (random column, orientation, timing) if under the current cap.
2. Update projectiles / melee hits → remove struck cells from pieces/blocks.
3. Advance falling pieces one step if their timer elapsed.
4. Check **squish**: does any piece's new position overlap the sprite? → game over.
5. Lock pieces that landed → become settled blocks.
6. Check for complete rows → clear, score, shift down.
7. Apply sprite gravity / handle input (move, jump).
8. Check **overflow** (stack at top) → game over.
9. Render.

(The relative order of steps 3, 4 and 7 matters for fairness: moving the sprite out of the way *before* the piece's step should save it. I'd resolve the sprite's input first.)

---

## 10. States & screens

- **Start screen** → controls summary.
- **Playing.**
- **Paused.**
- **Game over** (squished — with a little squish animation; or overflow) → shows score, lines, level, best score, restart prompt.

---

## 11. Feedback / "juice" (suggested)

- Landing shadows under falling pieces (so dodging is skill, not luck).
- Squish animation (flattened sprite) + screen shake.
- Projectile and block-break particles.
- Line-clear flash.
- Distinct sprite colour that contrasts with the blocks.

---

## 12. Open questions / assumptions I made

These are the things I'd confirm before building:

1. **"Random angle"** — discrete 90° orientations (my default), or continuous free rotation / diagonal drift?
2. **Attack type** — projectile shot (my default) or direct melee? Or both with different cooldowns?
3. **Can attacks hit settled blocks**, or only incoming (falling) ones?
4. **Does an attack remove one cell or a whole piece?** (I assumed one cell.)
5. **Is the sprite allowed to be in a row while it clears?** (I assumed a row with the sprite in it can't be full.)
6. **Platform / tech:** I'd default to a single-file HTML5 canvas game in plain JavaScript, playable in a browser, keyboard controlled.
7. **Difficulty ramp** — how many simultaneous pieces at the max?
8. **Score target / game modes** — endless high-score only, or also sprint/endurance modes?

Once you pick on these, I can build it.
