// STAR HARVEST — tuning constants. One place for every number the game
// balances on, so a tweak never means hunting through the update code.

export const VIEW = { w: 960, h: 640 };
export const HUD = { h: 56 };

export const SHIP = {
  y: 560,
  w: 64,
  h: 26,
  speed: 460,
  accel: 2600,
  friction: 6.5,
};

export const PLAY = {
  startLives: 3,
  maxLives: 5,
  shardScore: 10,
  cometScore: 50,
  comboWindow: 2.2,
  comboStep: 5,
  maxCombo: 8,
  invulnTime: 2.0,
  waveLength: 26,
  waveBreak: 3.0,
};

export const SPAWN = {
  shardBase: 1.2,
  shardPerWave: 0.16,
  meteorBase: 0.45,
  meteorPerWave: 0.13,
  cometEvery: 14,
  powerupEvery: 11,
};

export const FALL = {
  shardMin: 130,
  shardMax: 210,
  meteorMin: 170,
  meteorMax: 300,
  perWave: 16,
};

export const COLORS = {
  bg0: '#070a1a',
  bg1: '#101736',
  cyan: '#37e6ff',
  gold: '#ffd166',
  magenta: '#ff5da2',
  green: '#7dff8a',
  red: '#ff5d5d',
  rock: '#8a7f74',
  rockDark: '#5d5348',
  white: '#f4f7ff',
};
