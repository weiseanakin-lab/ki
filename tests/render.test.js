import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { LEVELS } from '../src/data.js';
import { createDefaultProgress } from '../src/logic.js';

function mockContext() {
  const gradient = { addColorStop() {} };
  const target = {
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient
  };
  return new Proxy(target, {
    get(object, property) {
      if (property in object) return object[property];
      return () => {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

function makeGame() {
  const context = mockContext();
  const canvas = { getContext: () => context };
  const audio = { startMusic() {}, stopMusic() {}, sfx() {} };
  const game = new Game(canvas, audio, {});
  game.setProgress(createDefaultProgress());
  return game;
}

test('Menü und alle fünf Level lassen sich ohne Renderer-Fehler zeichnen', () => {
  const game = makeGame();
  game.render();
  for (const level of LEVELS) {
    game.startLevel(level.id);
    game.render();
    assert.equal(game.state, 'playing');
  }
});

test('Koop-HUD und Boss-Phase zwei sind renderbar', () => {
  const game = makeGame();
  const progress = createDefaultProgress();
  progress.coop = true;
  game.setProgress(progress);
  game.startLevel('theater');
  game.boss.state = 'active';
  game.boss.phase = 2;
  game.render();
  assert.equal(game.players.length, 2);
});
