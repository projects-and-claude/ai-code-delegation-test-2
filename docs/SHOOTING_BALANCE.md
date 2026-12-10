# Thoughts: the player can shoot every block

I haven't playtested this by hand. This is my analysis of the current numbers, and nothing in the code has changed.

## Why it happens

1. **Shooting is free.** The only limit is a 450 ms cooldown. There is no ammo, heat or other cost.
2. **Shooting pays more than the real goal.** Each destroyed piece gives 50 points, so a player who only shoots earns points forever. Clearing one row gives 100 points and takes much more effort.
3. **Pieces are slow and few.** A piece takes about 13 seconds to cross the board (650 ms × 20 rows). Level 1 allows only 2 at once, arriving every 1.4–3.2 s. A sprite that walks under each piece and fires has plenty of time.
4. **The sprite is safe while shooting.** Standing under a piece is only dangerous when it is about to land on you, and the shot reaches 3.5 cells up. The sprite can shoot as soon as the piece enters range and step aside if it's late.
5. **Whole-piece destruction is all-or-nothing.** One hit removes a piece completely, so there is never a leftover fragment to deal with.

## Why it's a design problem, not only a balance one

The goal is to clear rows, and that needs pieces to land. Destroying everything is therefore a stalemate: the board stays empty, nothing is lost, and nothing is gained except farmed points. The shooting should be a tool for shaping the stack and saving yourself, but right now it makes the other half of the game unnecessary.

## Options, from lightest to heaviest

| Idea | Effect | Cost to implement |
|---|---|---|
| **Stop paying for kills** (`scorePerPiece: 0`) | Removes the farming incentive immediately. | One config value. |
| **Ammo.** For example 3 shots, regaining 1 every ~4 s, plus a refill when a row clears. | Every shot is a decision. It also ties shooting to the real goal: clear rows, get ammo back. | Small: a counter in `World`, a small HUD element. |
| **Faster, denser rain.** More pieces at once, shorter gaps, speed that ramps up with level. | The sprite can't be under every piece, so it has to choose which to shoot and which to dodge. | Config only, but needs playtesting. |
| **Shots break pieces instead of deleting them.** A hit removes one cell and the rest keep falling. | Shooting becomes partly harmful, because it leaves awkward fragments. This was my original idea. | Medium. It contradicts your "takes down the entire piece" instruction, so I'd need your approval. |
| **Shooting disturbs the sprite.** A longer cooldown, or a brief recoil or stun after each shot. | Makes the sprite vulnerable right after it fires. | Small. |
| **Shorter range or a narrower window**, such as a shot that only reaches pieces close above the sprite. | Forces the sprite into the danger zone to shoot. | Config only. |

## What I'd do

Combine three of these, keeping whole-piece destruction as you asked:

1. Set `scorePerPiece` to 0, so shooting no longer earns points.
2. Add limited ammo that refills when a row is cleared.
3. Make the rain meaningfully harder as the level rises, with pieces falling faster and more of them at once.

Ammo and the line-clear refill are the key part. They make every shot cost something, and they reward the thing the game is actually about.

## Open questions for you

- Should destroying a piece ever give points, or should shooting be purely defensive?
- Do you want ammo to be visible (shown as pips in the HUD) or hidden behind a cooldown?
- Is it acceptable for the player to be able to clear the screen occasionally, such as after a 4-row clear refilling all ammo, or should it never be possible?
