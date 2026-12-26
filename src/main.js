import { AudioEngine } from './audio.js';
import { DIFFICULTIES, LEVELS, SAVE_KEY, WEAPONS, getLevel, getWeapon } from './data.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { completeLevel, createDefaultProgress, deserializeProgress, formatTime, getNextLevel, isLevelUnlocked, normalizeProgress, serializeProgress } from './logic.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#game');
const audio = new AudioEngine();
const input = new Input();
let progress = loadProgress();
let currentScreen = 'menu';
let lastLevelId = null;
let loadoutPlayer = 0;
let loadoutReturn = 'menu';
let muted = localStorage.getItem('pip-und-pop-muted') === '1';
let toastTimer = null;
let resultContext = null;

const screens = {
  menu: $('#screen-menu'),
  map: $('#screen-map'),
  loadout: $('#screen-loadout'),
  settings: $('#screen-settings'),
  help: $('#screen-help'),
  pause: $('#screen-pause'),
  result: $('#screen-result')
};

const game = new Game(canvas, audio, {
  onComplete: handleLevelComplete,
  onGameOver: handleGameOver
});
game.setProgress(progress);
audio.setMuted(muted);

function loadProgress() {
  try {
    return deserializeProgress(localStorage.getItem(SAVE_KEY));
  } catch {
    return createDefaultProgress();
  }
}

function saveProgress() {
  progress = normalizeProgress(progress);
  localStorage.setItem(SAVE_KEY, serializeProgress(progress));
  game.setProgress(progress);
}

function hideScreens() {
  for (const screen of Object.values(screens)) screen.classList.add('hidden');
}

function showScreen(name) {
  hideScreens();
  currentScreen = name;
  if (screens[name]) screens[name].classList.remove('hidden');
}

function toast(text) {
  const element = $('#toast');
  element.textContent = text;
  element.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('visible'), 2200);
}

function goMenu() {
  game.state = 'menu';
  game.level = null;
  showScreen('menu');
  $('#button-continue').disabled = !localStorage.getItem(SAVE_KEY);
  audio.startMusic('menu');
}

function goMap() {
  game.state = 'menu';
  game.level = null;
  saveProgress();
  renderMap();
  showScreen('map');
  audio.startMusic('map');
}

function goSettings() {
  renderSettings();
  showScreen('settings');
  audio.startMusic('menu');
}

function goHelp() {
  showScreen('help');
  audio.startMusic('menu');
}

function goLoadout(returnTo = 'map') {
  loadoutReturn = returnTo;
  renderLoadout();
  showScreen('loadout');
  audio.startMusic('menu');
}

function startLevel(id) {
  const level = getLevel(id);
  if (!level || !isLevelUnlocked(progress, id)) {
    toast('Dieses Level ist noch verschlossen.');
    return;
  }
  audio.ensure();
  audio.sfx('click');
  lastLevelId = id;
  game.setProgress(progress);
  if (!game.startLevel(id)) {
    toast('Das Level konnte nicht gestartet werden.');
    return;
  }
  hideScreens();
  currentScreen = 'game';
}

function musicForLevel(level) {
  if (!level) return 'map';
  if (level.type === 'run') return 'map';
  if (level.type === 'plane') return 'plane';
  return level.boss === 'direktor' ? 'final' : 'boss';
}

function pauseGame() {
  if (currentScreen !== 'game' || game.state !== 'playing') return;
  showScreen('pause');
  audio.stopMusic();
}

function resumeGame() {
  if (!lastLevelId) return goMap();
  hideScreens();
  currentScreen = 'game';
  audio.startMusic(musicForLevel(game.level));
}

function renderMap() {
  $('#map-coins').textContent = `● ${progress.coins}`;
  $('#map-coop').checked = progress.coop;
  $('#map-difficulty').value = progress.difficulty;
  const positions = [
    { left: '12%', top: '72%', tilt: '-4deg' },
    { left: '31%', top: '34%', tilt: '3deg' },
    { left: '51%', top: '70%', tilt: '-2deg' },
    { left: '71%', top: '32%', tilt: '4deg' },
    { left: '88%', top: '64%', tilt: '-3deg' }
  ];
  const container = $('#map-path');
  container.replaceChildren();
  LEVELS.forEach((level, index) => {
    const unlocked = isLevelUnlocked(progress, level.id);
    const completed = progress.completed.includes(level.id);
    const button = document.createElement('button');
    button.className = `map-node ${completed ? 'completed' : unlocked ? 'current' : 'locked'}`;
    button.style.left = positions[index].left;
    button.style.top = positions[index].top;
    button.style.setProperty('--tilt', positions[index].tilt);
    button.disabled = !unlocked;
    button.innerHTML = `<strong>${completed ? '✓ ' : unlocked ? '' : '🔒 '}${level.name}</strong><small>${level.world} · ${level.type === 'run' ? 'Run-and-Gun' : level.type === 'plane' ? 'Flug-Level' : 'Boss'}</small>`;
    button.addEventListener('click', () => startLevel(level.id));
    container.append(button);
  });
}

function renderLoadout() {
  $('#loadout-coins').textContent = progress.coins;
  const list = $('#loadout-list');
  list.replaceChildren();
  for (const weapon of Object.values(WEAPONS)) {
    const unlocked = progress.weapons.includes(weapon.id);
    const selected = progress.loadout[loadoutPlayer] === weapon.id;
    const button = document.createElement('button');
    button.className = `weapon-card ${selected ? 'selected' : ''}`;
    button.disabled = !unlocked;
    button.innerHTML = `<span class="weapon-icon">${weapon.id === 'bomb' ? '✹' : weapon.id === 'homing' ? '➤' : weapon.id === 'spread' ? '≋' : '●'}</span><span><strong>${weapon.name}</strong><small>${unlocked ? weapon.description : 'Durch einen Level-Erfolg freischalten'}</small></span><span class="weapon-stats">${unlocked ? `${weapon.damage} Schaden<br>${weapon.cooldown}s` : 'Gesperrt'}</span>`;
    button.addEventListener('click', () => {
      progress.loadout[loadoutPlayer] = weapon.id;
      saveProgress();
      audio.sfx('click');
      renderLoadout();
    });
    list.append(button);
  }
  const activeWeapon = getWeapon(progress.loadout[loadoutPlayer]);
  const detail = $('#loadout-detail');
  detail.innerHTML = `<p class="kicker">${loadoutPlayer === 0 ? 'Pip' : 'Pop'} ausgerüstet</p><h3>${activeWeapon.name}</h3><p>${activeWeapon.description}</p><p><strong>Schaden:</strong> ${activeWeapon.damage}<br><strong>Tempo:</strong> ${activeWeapon.cooldown}s<br><strong>Projektile:</strong> ${activeWeapon.count}</p><div class="segmented"><button id="loadout-p1" class="${loadoutPlayer === 0 ? 'active' : ''}">Pip</button><button id="loadout-p2" class="${loadoutPlayer === 1 ? 'active' : ''}">Pop</button></div><p>Superangriff: Bei 100 % entfesselst du einen radialen Energieangriff. Parieren und Münzen laden die Energie.</p>`;
  $('#loadout-p1').addEventListener('click', () => {
    loadoutPlayer = 0;
    renderLoadout();
  });
  $('#loadout-p2').addEventListener('click', () => {
    loadoutPlayer = 1;
    renderLoadout();
  });
}

function renderSettings() {
  for (const button of document.querySelectorAll('[data-difficulty]')) button.classList.toggle('active', button.dataset.difficulty === progress.difficulty);
  $('#difficulty-description').textContent = DIFFICULTIES[progress.difficulty].description;
  $('#settings-coop').checked = progress.coop;
  $('#settings-muted').checked = muted;
}

function setDifficulty(difficulty) {
  if (!DIFFICULTIES[difficulty]) return;
  progress.difficulty = difficulty;
  saveProgress();
  renderSettings();
  renderMap();
  audio.sfx('click');
}

function setCoop(value) {
  progress.coop = Boolean(value);
  saveProgress();
  renderSettings();
  renderMap();
}

function handleLevelComplete(result) {
  const level = getLevel(result.levelId);
  if (!level) return goMap();
  const completion = completeLevel(progress, level, result.coins);
  progress = completion.progress;
  saveProgress();
  resultContext = { success: true, level, result, completion };
  showResult();
}

function handleGameOver() {
  const level = getLevel(lastLevelId);
  resultContext = { success: false, level, result: null, completion: null };
  showResult();
}

function showResult() {
  if (!resultContext) return goMap();
  const { success, level, result, completion } = resultContext;
  $('#result-kicker').textContent = success ? 'Applaus! Der Vorhang fällt.' : 'Der Vorhang zuckt zu.';
  $('#result-title').textContent = success ? `${level.name} geschafft!` : 'Gespielt, aber besiegt';
  $('#result-text').textContent = success ? `Zeit: ${formatTime(result.time)} · Gesammelte Münzen: ${result.coins}` : 'Kein Problem. Ein neuer Versuch startet sofort.';
  const reward = completion?.reward;
  const rewards = [];
  if (reward?.weapon) rewards.push(`Neue Waffe: ${getWeapon(reward.weapon).name}`);
  if (reward?.upgrade === 'doubleJump') rewards.push('Neu: Doppelsprung');
  if (reward?.coins) rewards.push(`Levelbonus: ${reward.coins} Münzen`);
  if (reward?.final) rewards.push('Du hast das Uhrwerk-Theater gerettet!');
  if (!rewards.length && success) rewards.push('Level erneut spielbar · Münzen gesammelt');
  $('#result-reward').innerHTML = rewards.join('<br>');
  const next = getNextLevel(level);
  $('#button-next').textContent = success && next ? `Weiter: ${next.name}` : success ? 'Zur Weltkarte' : 'Weltkarte';
  $('#button-next').disabled = !success && !level;
  showScreen('result');
  audio.startMusic(success ? 'victory' : 'menu');
}

function resetProgress() {
  if (!window.confirm('Wirklich den gesamten Spielfortschritt löschen?')) return;
  progress = createDefaultProgress();
  saveProgress();
  renderSettings();
  renderMap();
  toast('Fortschritt zurückgesetzt.');
}

$('#button-new').addEventListener('click', () => {
  progress = createDefaultProgress();
  saveProgress();
  goMap();
  toast('Neue Spielwelt freigeschaltet.');
});
$('#button-continue').addEventListener('click', goMap);
$('#button-map').addEventListener('click', goMap);
$('#button-loadout').addEventListener('click', () => goLoadout('menu'));
$('#button-map-loadout').addEventListener('click', () => goLoadout('map'));
$('#button-loadout-back').addEventListener('click', () => loadoutReturn === 'menu' ? goMenu() : goMap());
$('#button-settings').addEventListener('click', goSettings);
$('#button-help').addEventListener('click', goHelp);
$('#button-resume').addEventListener('click', resumeGame);
$('#button-restart').addEventListener('click', () => lastLevelId && startLevel(lastLevelId));
$('#button-pause-map').addEventListener('click', goMap);
$('#button-result-retry').addEventListener('click', () => lastLevelId && startLevel(lastLevelId));
$('#button-result-map').addEventListener('click', goMap);
$('#button-next').addEventListener('click', () => {
  if (!resultContext?.success) return goMap();
  const next = getNextLevel(resultContext.level);
  if (next) startLevel(next.id);
  else goMap();
});
$('#button-reset').addEventListener('click', resetProgress);
$('#map-coop').addEventListener('change', (event) => setCoop(event.target.checked));
$('#settings-coop').addEventListener('change', (event) => setCoop(event.target.checked));
$('#map-difficulty').addEventListener('change', (event) => setDifficulty(event.target.value));
$('#settings-muted').addEventListener('change', (event) => {
  muted = event.target.checked;
  audio.setMuted(muted);
  localStorage.setItem('pip-und-pop-muted', muted ? '1' : '0');
});
for (const button of document.querySelectorAll('[data-difficulty]')) button.addEventListener('click', () => setDifficulty(button.dataset.difficulty));
for (const button of document.querySelectorAll('[data-go]')) {
  button.addEventListener('click', () => {
    if (button.dataset.go === 'map') goMap();
    else goMenu();
  });
}

window.addEventListener('keydown', (event) => {
  if (event.code !== 'Escape') return;
  if (currentScreen === 'game') pauseGame();
  else if (currentScreen === 'pause') resumeGame();
});

document.addEventListener('pointerdown', () => {
  audio.ensure();
  if (currentScreen === 'menu' && !audio.timer) audio.startMusic('menu');
});

let previousTime = performance.now();
let accumulator = 0;
const step = 1 / 60;
function frame(now) {
  const delta = Math.min(0.05, (now - previousTime) / 1000);
  previousTime = now;
  if (currentScreen === 'game') {
    accumulator += delta;
    while (accumulator >= step) {
      game.update(step, input);
      input.endFrame();
      accumulator -= step;
    }
  } else {
    game.time += delta;
    input.endFrame();
    accumulator = 0;
  }
  game.render();
  requestAnimationFrame(frame);
}

$('#button-continue').disabled = !localStorage.getItem(SAVE_KEY);
game.render();
requestAnimationFrame(frame);
