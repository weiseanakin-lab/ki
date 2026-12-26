import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES, LEVELS, WEAPONS, getLevel } from '../src/data.js';
import { aabb, completeLevel, createDefaultProgress, deserializeProgress, getUnlockedWeapons, isLevelUnlocked, normalizeProgress, seededRandom, serializeProgress, validateLevels } from '../src/logic.js';

test('Level- und Waffendaten sind konsistent', () => {
  assert.equal(validateLevels(), true);
  assert.equal(LEVELS.length, 5);
  assert.equal(getLevel('wildnis').next, 'kirmes');
  assert.ok(WEAPONS.pea);
});

test('Neue Spielstände starten mit nur einem Level und einer Waffe', () => {
  const progress = createDefaultProgress();
  assert.deepEqual(progress.unlockedLevels, ['wildnis']);
  assert.deepEqual(progress.weapons, ['pea']);
  assert.equal(isLevelUnlocked(progress, 'kirmes'), false);
  assert.equal(getUnlockedWeapons(progress).length, 1);
});

test('Erster Level-Erfolg schaltet Waffe, Upgrade und Nachfolgelevel frei', () => {
  const progress = createDefaultProgress();
  const result = completeLevel(progress, getLevel('wildnis'), 12);
  assert.equal(result.firstClear, true);
  assert.equal(result.progress.coins, 37);
  assert.ok(result.progress.weapons.includes('spread'));
  assert.ok(result.progress.unlockedLevels.includes('kirmes'));
  const bossResult = completeLevel(result.progress, getLevel('kirmes'), 0);
  assert.ok(bossResult.progress.weapons.includes('homing'));
  assert.equal(bossResult.progress.upgrades.doubleJump, true);
  assert.ok(bossResult.progress.unlockedLevels.includes('nebel'));
});

test('Wiederholte Level-Erfolge vergeben keine Belohnungen doppelt', () => {
  const progress = createDefaultProgress();
  const first = completeLevel(progress, getLevel('wildnis'), 5);
  const replay = completeLevel(first.progress, getLevel('wildnis'), 5);
  assert.equal(replay.firstClear, false);
  assert.equal(replay.progress.coins, 35);
  assert.equal(replay.progress.completed.filter((id) => id === 'wildnis').length, 1);
});

test('Speicherstände werden validiert und wiederhergestellt', () => {
  const progress = normalizeProgress({ coins: -10, difficulty: 'unbekannt', weapons: ['pea', 'unbekannt'] });
  assert.equal(progress.coins, 0);
  assert.equal(progress.difficulty, 'normal');
  assert.deepEqual(progress.weapons, ['pea']);
  const restored = deserializeProgress(serializeProgress(progress));
  assert.deepEqual(restored, progress);
  assert.deepEqual(deserializeProgress('{kaputt'), createDefaultProgress());
});

test('Schwierigkeitsgrade verändern Herz, Projektiltempo und Angriffsintervall in die richtige Richtung', () => {
  assert.ok(DIFFICULTIES.easy.health > DIFFICULTIES.normal.health);
  assert.ok(DIFFICULTIES.easy.bulletSpeed < DIFFICULTIES.hard.bulletSpeed);
  assert.ok(DIFFICULTIES.easy.fireRate > DIFFICULTIES.hard.fireRate);
});

test('Kollisions- und Zufallshelfer sind deterministisch', () => {
  assert.equal(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 10, h: 10 }), false);
  const first = seededRandom(42);
  const second = seededRandom(42);
  assert.equal(first(), second());
});
