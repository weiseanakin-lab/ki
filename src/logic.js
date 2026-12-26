import { DIFFICULTIES, LEVELS, SAVE_KEY, WEAPONS, getLevel } from './data.js';

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function distance(a, b) {
  return Math.hypot((a.x + (a.w || 0) / 2) - (b.x + (b.w || 0) / 2), (a.y + (a.h || 0) / 2) - (b.y + (b.h || 0) / 2));
}

export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDefaultProgress() {
  return {
    version: 1,
    coins: 0,
    unlockedLevels: ['wildnis'],
    completed: [],
    weapons: ['pea'],
    upgrades: { doubleJump: false },
    difficulty: 'normal',
    coop: false,
    loadout: { 0: 'pea', 1: 'pea' }
  };
}

export function normalizeProgress(raw) {
  const base = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  const progress = {
    ...base,
    ...raw,
    upgrades: { ...base.upgrades, ...(raw.upgrades || {}) },
    loadout: { ...base.loadout, ...(raw.loadout || {}) }
  };
  progress.coins = Number.isFinite(progress.coins) ? Math.max(0, Math.floor(progress.coins)) : 0;
  progress.unlockedLevels = Array.isArray(progress.unlockedLevels) ? progress.unlockedLevels.filter((id) => getLevel(id)) : base.unlockedLevels;
  if (!progress.unlockedLevels.includes('wildnis')) progress.unlockedLevels.push('wildnis');
  progress.completed = Array.isArray(progress.completed) ? progress.completed.filter((id) => getLevel(id)) : [];
  progress.weapons = Array.isArray(progress.weapons) ? progress.weapons.filter((id) => WEAPONS[id]) : ['pea'];
  if (!progress.weapons.includes('pea')) progress.weapons.push('pea');
  if (!DIFFICULTIES[progress.difficulty]) progress.difficulty = 'normal';
  progress.coop = Boolean(progress.coop);
  for (const player of [0, 1]) {
    if (!progress.weapons.includes(progress.loadout[player])) progress.loadout[player] = 'pea';
  }
  return progress;
}

export function isLevelUnlocked(progress, id) {
  return progress.unlockedLevels.includes(id);
}

export function getUnlockedWeapons(progress) {
  return Object.values(WEAPONS)
    .filter((weapon) => progress.weapons.includes(weapon.id))
    .sort((a, b) => a.unlock - b.unlock);
}

export function completeLevel(progress, level, collectedCoins = 0) {
  const next = normalizeProgress(progress);
  const firstClear = !next.completed.includes(level.id);
  next.coins += Math.max(0, Math.floor(collectedCoins || 0));
  if (firstClear) {
    next.completed.push(level.id);
    next.coins += level.reward.coins || 0;
    if (level.reward.weapon && !next.weapons.includes(level.reward.weapon)) next.weapons.push(level.reward.weapon);
    if (level.reward.upgrade === 'doubleJump') next.upgrades.doubleJump = true;
    if (level.next && !next.unlockedLevels.includes(level.next)) next.unlockedLevels.push(level.next);
  }
  return { progress: next, firstClear, reward: firstClear ? level.reward : null };
}

export function getNextLevel(level) {
  return level.next ? getLevel(level.next) : null;
}

export function serializeProgress(progress) {
  return JSON.stringify(normalizeProgress(progress));
}

export function deserializeProgress(value) {
  if (!value) return createDefaultProgress();
  try {
    return normalizeProgress(JSON.parse(value));
  } catch {
    return createDefaultProgress();
  }
}

export function storageKey() {
  return SAVE_KEY;
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = String(total % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export function validateLevels() {
  const ids = new Set();
  for (const level of LEVELS) {
    if (ids.has(level.id)) throw new Error(`Doppelte Level-ID: ${level.id}`);
    ids.add(level.id);
    if (level.next && !getLevel(level.next)) throw new Error(`Unbekanntes Nachfolge-Level: ${level.next}`);
    if (level.reward.weapon && !WEAPONS[level.reward.weapon]) throw new Error(`Unbekannte Waffe: ${level.reward.weapon}`);
  }
  return true;
}
