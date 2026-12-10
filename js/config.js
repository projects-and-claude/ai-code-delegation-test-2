// ---------------------------------------------------------------------------
// config.js — every tunable constant of the game lives here.
// Times are in milliseconds unless the name says otherwise.
// "cells" = grid cells. Edit freely; nothing else needs to change.
// ---------------------------------------------------------------------------

const DEFAULTS = {
  grid: {
    cols: 10,
    rows: 20,
  },

  // ---- The player's sprite ------------------------------------------------
  sprite: {
    moveIntervalMs: 110,   // time per horizontal step while a direction is held
    fallIntervalMs: 70,    // time per cell while falling (gravity)
    jumpHeightCells: 1,    // how many cells a jump lifts the sprite
    jumpHangMs: 240,       // time spent at the top of a jump before gravity resumes
    jumpBufferMs: 120,     // a jump pressed slightly early still fires on landing
  },

  // ---- Upward shooting ----------------------------------------------------
  attack: {
    rangeCells: 3.5,               // max projectile travel, measured from the sprite's centre
    projectileSpeedCellsPerSec: 24,
    cooldownMs: 450,
    destroyWholePiece: true,       // a hit removes the entire falling piece
    canDestroySettledBlocks: false,// true = shots can also dig out locked blocks
    scorePerPiece: 50,
  },

  // ---- Falling pieces -----------------------------------------------------
  pieces: {
    enabled: ['I', 'O', 'T', 'S', 'Z', 'J', 'L'],
    randomOrientation: true,   // spawn at a random 90° rotation
    tumbleChancePerStep: 0.06, // chance a piece turns 90° (if it fits) on each fall step
    baseStepMs: 650,           // time per cell fallen at level 1
    minStepMs: 140,            // fastest possible fall step
    stepMultiplierPerLevel: 0.9,
    stepJitter: 0.15,          // each piece's speed varies by ±this fraction
  },

  // ---- When and where pieces appear ---------------------------------------
  spawn: {
    firstDelayMs: 1200,
    minIntervalMs: 1400,
    maxIntervalMs: 3200,
    intervalMultiplierPerLevel: 0.94,
    minIntervalMultiplier: 0.35,
    baseMaxConcurrent: 2,           // pieces in flight at once on level 1
    extraConcurrentEveryLevels: 3,  // +1 concurrent piece every N levels
    maxConcurrentCap: 6,
    biasTowardSpriteChance: 0.2,    // chance a piece is aimed over the sprite
    // Without any help random pieces almost never complete rows, so some
    // spawns are chosen from several candidates for a tidy landing.
    helpfulChance: 0.4,             // 0 = fully random, 1 = always pick the tidiest
    helpfulCandidates: 6,
  },

  scoring: {
    lineScores: [0, 100, 300, 500, 800], // by lines cleared at once, times level
    linesPerLevel: 10,
    startLevel: 1,
  },

  // ---- Presentation -------------------------------------------------------
  render: {
    showLandingGhost: true,
    showRangeIndicator: true,
    maxDevicePixelRatio: 3,
    colors: {
      background: '#10131c',
      gridLine: 'rgba(255,255,255,0.05)',
      sprite: '#f4f4f4',
      spriteEyes: '#10131c',
      projectile: '#fff59d',
      range: 'rgba(255,245,157,0.35)',
      rangeReady: 'rgba(255,245,157,0.75)',
      pieces: {
        I: '#4dd0e1', O: '#ffd54f', T: '#ba68c8', S: '#81c784',
        Z: '#e57373', J: '#64b5f6', L: '#ffb74d',
      },
    },
    effects: {
      particlesPerCell: 5,
      particleLifeMs: 600,
      squishShakeMs: 350,
      squishShakePx: 6,
    },
  },

  ui: {
    storageKey: 'tetris-sprite-best',
    gameOverOverlayDelayMs: 800, // lets the squish animation play first
  },

  loop: {
    fixedStepMs: 1000 / 60,
    maxFrameMs: 100, // clamp long frames (tab switch) so the sim doesn't jump
  },
};

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function merge(base, over) {
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const key of Object.keys(over || {})) {
    out[key] = isPlainObject(base[key]) && isPlainObject(over[key])
      ? merge(base[key], over[key])
      : over[key];
  }
  return out;
}

/** Returns a fresh config; pass partial overrides (used by tests). */
export function createConfig(overrides = {}) {
  return merge(DEFAULTS, overrides);
}

export const CONFIG = createConfig();
