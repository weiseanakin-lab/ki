export const GAME_TITLE = 'Pip & Pop';
export const SUBTITLE = 'Die verrückte Kirmes';
export const WIDTH = 1280;
export const HEIGHT = 720;
export const FLOOR_Y = 620;
export const GRAVITY = 2200;
export const SAVE_KEY = 'pip-und-pop-save-v1';

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Einfach',
    health: 4,
    bulletSpeed: 0.72,
    fireRate: 1.3,
    damage: 1,
    description: 'Mehr Herz und langsamere Angriffe'
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    health: 3,
    bulletSpeed: 1,
    fireRate: 1,
    damage: 1,
    description: 'Die vorgesehene Challenge'
  },
  hard: {
    id: 'hard',
    label: 'Schwer',
    health: 3,
    bulletSpeed: 1.28,
    fireRate: 0.72,
    damage: 1,
    description: 'Schnellere Muster und mehr Feuer'
  }
};

export const WEAPONS = {
  pea: {
    id: 'pea',
    name: 'Kernschuss',
    description: 'Zuverlässiger Standardschuss',
    damage: 10,
    cooldown: 0.16,
    speed: 1080,
    life: 1.25,
    radius: 7,
    count: 1,
    spread: 0,
    color: '#ffd166',
    unlock: 0
  },
  spread: {
    id: 'spread',
    name: 'Streufeuer',
    description: 'Drei Projektile für nahen Area-Schaden',
    damage: 6,
    cooldown: 0.28,
    speed: 950,
    life: 0.9,
    radius: 6,
    count: 3,
    spread: 0.22,
    color: '#ff8c42',
    unlock: 1
  },
  homing: {
    id: 'homing',
    name: 'Sucherrakete',
    description: 'Verfolgt den nächsten Gegner',
    damage: 14,
    cooldown: 0.34,
    speed: 680,
    life: 1.8,
    radius: 8,
    count: 1,
    spread: 0,
    color: '#70d6ff',
    homing: 5,
    unlock: 2
  },
  bomb: {
    id: 'bomb',
    name: 'Knallkern',
    description: 'Explosiver Area-Schaden',
    damage: 28,
    cooldown: 0.58,
    speed: 720,
    life: 1.4,
    radius: 12,
    count: 1,
    spread: 0,
    color: '#ef476f',
    explosive: true,
    unlock: 3
  },
  close: {
    id: 'close',
    name: 'Nahschuss',
    description: 'Kurze Reichweite, hoher Schaden',
    damage: 24,
    cooldown: 0.42,
    speed: 850,
    life: 0.24,
    radius: 10,
    count: 1,
    spread: 0,
    color: '#c77dff',
    unlock: 4
  }
};

export const ENEMY_TYPES = {
  walker: { name: 'Wippel', health: 34, speed: 105, width: 58, height: 62, coins: 4 },
  hopper: { name: 'Hopper', health: 42, speed: 150, width: 64, height: 58, coins: 5 },
  flyer: { name: 'Flacker', health: 28, speed: 120, width: 62, height: 48, coins: 5 },
  turret: { name: 'Blumenkanone', health: 58, speed: 0, width: 62, height: 76, coins: 7 },
  spinner: { name: 'Wirbelwind', health: 48, speed: 90, width: 64, height: 64, coins: 6 }
};

export const LEVELS = [
  {
    id: 'wildnis',
    type: 'run',
    name: 'Wurzelwerk Wildnis',
    world: 'Glimmer Grove',
    subtitle: 'Sammle Münzen und finde das Tor',
    theme: 'forest',
    length: 4200,
    reward: { weapon: 'spread', coins: 25 },
    next: 'kirmes',
    enemyTypes: ['walker', 'hopper', 'flyer', 'turret']
  },
  {
    id: 'kirmes',
    type: 'boss',
    name: 'Kirmes im Getriebe',
    world: 'Glimmer Grove',
    subtitle: 'Baron von Blech stellt die Maschinerie ein',
    theme: 'carnival',
    length: WIDTH,
    boss: 'kirmes',
    reward: { weapon: 'homing', upgrade: 'doubleJump', coins: 50 },
    next: 'nebel',
    enemyTypes: []
  },
  {
    id: 'nebel',
    type: 'run',
    name: 'Nebelinsel Nussknacker',
    world: 'Nebelinsel',
    subtitle: 'Die sumpfigen Wirbel sind schneller geworden',
    theme: 'swamp',
    length: 4800,
    reward: { weapon: 'bomb', coins: 40 },
    next: 'luftschiff',
    enemyTypes: ['walker', 'hopper', 'flyer', 'turret', 'spinner']
  },
  {
    id: 'luftschiff',
    type: 'plane',
    name: 'Der stählerne Drache',
    world: 'Nebelinsel',
    subtitle: 'Steuere dein Mini-Flugzeug durch den Sturm',
    theme: 'sky',
    length: WIDTH,
    boss: 'drache',
    reward: { weapon: 'close', coins: 60 },
    next: 'theater',
    enemyTypes: []
  },
  {
    id: 'theater',
    type: 'boss',
    name: 'Das Uhrwerk-Theater',
    world: 'Traumtheater',
    subtitle: 'Direktor Nachtschicht hat den letzten Vorhang gerissen',
    theme: 'theater',
    length: WIDTH,
    boss: 'direktor',
    reward: { coins: 100, final: true },
    next: null,
    enemyTypes: []
  }
];

export function getLevel(id) {
  return LEVELS.find((level) => level.id === id) || null;
}

export function getWeapon(id) {
  return WEAPONS[id] || WEAPONS.pea;
}
