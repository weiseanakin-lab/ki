import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { createDefaultProgress } from '../src/logic.js';

function makeGame(coop = false) {
  const context = {};
  const canvas = { getContext: () => context };
  const audio = { startMusic() {}, stopMusic() {}, sfx() {} };
  const game = new Game(canvas, audio, {});
  const progress = createDefaultProgress();
  progress.coop = coop;
  game.setProgress(progress);
  return game;
}

test('Run-and-Gun-Level erzeugt Spieler, Gegner, Münzen und Ausgang', () => {
  const game = makeGame();
  assert.equal(game.startLevel('wildnis'), true);
  assert.equal(game.players.length, 1);
  assert.ok(game.enemies.length > 0);
  assert.ok(game.coinItems.length > 0);
  assert.ok(game.portal);
  assert.equal(game.state, 'playing');
});

test('Koop erzeugt zwei eigenständige Spieler', () => {
  const game = makeGame(true);
  game.startLevel('wildnis');
  assert.equal(game.players.length, 2);
  assert.notEqual(game.players[0].id, game.players[1].id);
  assert.notEqual(game.players[0].x, game.players[1].x);
});

test('Waffen und Superangriff erzeugen freundliche Projektile', () => {
  const game = makeGame();
  game.startLevel('wildnis');
  const player = game.players[0];
  game.fireWeapon(player);
  assert.ok(game.bullets.some((bullet) => bullet.friendly));
  player.super = 100;
  const before = game.bullets.length;
  game.activateSuper(player);
  assert.equal(player.super, 0);
  assert.ok(game.bullets.length >= before + 10);
});

test('Bosswechsel in Phase zwei und Niederlage werden ausgelöst', () => {
  const game = makeGame();
  game.startLevel('kirmes');
  const boss = game.boss;
  boss.state = 'active';
  game.hitBoss(boss, boss.maxHealth * 0.51);
  assert.equal(boss.phase, 2);
  assert.equal(boss.state, 'phaseTransition');
  boss.state = 'active';
  game.hitBoss(boss, boss.health);
  assert.equal(boss.state, 'dying');
});

test('Flug-Level verwendet flugfähige Spieler statt Plattformphysik', () => {
  const game = makeGame();
  game.startLevel('luftschiff');
  assert.equal(game.players[0].plane, true);
  assert.equal(game.boss.type, 'drache');
  assert.equal(game.platforms.length, 1);
});
