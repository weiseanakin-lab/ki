import { DIFFICULTIES, ENEMY_TYPES, FLOOR_Y, GRAVITY, HEIGHT, LEVELS, WIDTH, getLevel, getWeapon } from './data.js';
import { aabb, clamp, createDefaultProgress, distance, normalizeProgress, seededRandom } from './logic.js';
import { drawMenuScene, drawScene } from './renderer.js';

function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  return Math.max(value - amount, target);
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function moveBody(body, dt, solids, gravity = GRAVITY) {
  const previousY = body.y;
  body.x += body.vx * dt;
  for (const solid of solids) {
    if (!aabb(body, solid)) continue;
    if (body.vx > 0) body.x = solid.x - body.w;
    else if (body.vx < 0) body.x = solid.x + solid.w;
    body.vx = 0;
  }
  body.vy += gravity * dt;
  body.y += body.vy * dt;
  body.onGround = false;
  for (const solid of solids) {
    if (!aabb(body, solid)) continue;
    if (body.vy >= 0 && previousY + body.h <= solid.y + 12) {
      body.y = solid.y - body.h;
      body.vy = 0;
      body.onGround = true;
    } else if (body.vy < 0) {
      body.y = solid.y + solid.h;
      body.vy = 0;
    } else {
      body.y = solid.y - body.h;
      body.vy = 0;
      body.onGround = true;
    }
  }
  body.x = clamp(body.x, 0, Math.max(0, (body.worldWidth || WIDTH) - body.w));
}

function center(body) {
  return { x: body.x + body.w / 2, y: body.y + body.h / 2 };
}

function normalizeVector(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

export class Game {
  constructor(canvas, audio, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.callbacks = callbacks;
    this.state = 'menu';
    this.time = 0;
    this.progress = createDefaultProgress();
    this.players = [];
    this.enemies = [];
    this.bullets = [];
    this.coinItems = [];
    this.particles = [];
    this.platforms = [];
    this.boss = null;
    this.portal = null;
    this.level = null;
    this.cameraX = 0;
    this.coinCount = 0;
    this.runTime = 0;
    this.shake = 0;
    this.message = { text: '', time: 0 };
    this.resultSent = false;
  }

  setProgress(progress) {
    this.progress = normalizeProgress(progress);
  }

  startLevel(id) {
    const level = getLevel(id);
    if (!level) return false;
    this.level = level;
    this.state = 'playing';
    this.time = 0;
    this.runTime = 0;
    this.cameraX = 0;
    this.coinCount = 0;
    this.bullets = [];
    this.coinItems = [];
    this.particles = [];
    this.enemies = [];
    this.boss = null;
    this.portal = null;
    this.shake = 0;
    this.resultSent = false;
    this.message = { text: level.name, time: 2.4 };
    this.difficulty = DIFFICULTIES[this.progress.difficulty] || DIFFICULTIES.normal;
    this.platforms = level.type === 'run' ? this.buildRunLevel(level) : this.buildArena(level);
    this.players = [this.createPlayer(0, level)];
    if (this.progress.coop) this.players.push(this.createPlayer(1, level));
    if (level.type === 'run') {
      this.enemies = this.buildEnemies(level);
      this.coinItems = this.buildCoins(level);
      this.portal = { x: level.length - 170, y: FLOOR_Y - 150, w: 84, h: 150 };
      this.respawnX = 100;
      this.checkpoints = [level.length * 0.34, level.length * 0.68];
    } else {
      this.boss = this.createBoss(level.boss);
    }
    this.audio.startMusic(level.type === 'run' ? 'map' : level.type === 'plane' ? 'plane' : level.boss === 'direktor' ? 'final' : 'boss');
    return true;
  }

  createPlayer(id, level) {
    const weapon = getWeapon(this.progress.loadout[id] || 'pea');
    const plane = level.type === 'plane';
    return {
      id,
      x: plane ? 150 + id * 130 : 100 + id * 90,
      y: plane ? 280 + id * 110 : FLOOR_Y - 100,
      w: plane ? 116 : 60,
      h: plane ? 72 : 100,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: !plane,
      worldWidth: level.length,
      health: this.difficulty.health,
      maxHealth: this.difficulty.health,
      weapon: weapon.id,
      weaponName: weapon.name,
      super: 0,
      state: 'idle',
      stateTime: 0,
      invuln: 0,
      dashTime: 0,
      dashCooldown: 0,
      parryTime: 0,
      parryCooldown: 0,
      shootCooldown: 0,
      jumps: 0,
      crouching: false,
      aiming: 'side',
      plane,
      dead: false,
      removed: false
    };
  }

  buildRunLevel(level) {
    const random = seededRandom(hashString(level.id));
    const platforms = [{ x: 0, y: FLOOR_Y, w: level.length, h: 100, kind: 'ground' }];
    for (let x = 520; x < level.length - 450; x += 420 + random() * 220) {
      const width = 150 + random() * 130;
      const y = 390 + random() * 145;
      platforms.push({ x, y, w: width, h: 24, kind: random() > 0.5 ? 'wood' : 'stone' });
    }
    return platforms;
  }

  buildArena(level) {
    const platforms = [{ x: 0, y: FLOOR_Y, w: WIDTH, h: 100, kind: 'ground' }];
    if (level.type === 'boss') {
      platforms.push({ x: 120, y: 480, w: 220, h: 24, kind: 'wood' });
      platforms.push({ x: 940, y: 480, w: 220, h: 24, kind: 'wood' });
    }
    return platforms;
  }

  buildEnemies(level) {
    const random = seededRandom(hashString(`${level.id}-enemies`));
    const enemies = [];
    let index = 0;
    for (let x = 650; x < level.length - 400; x += 360 + random() * 170) {
      const type = level.enemyTypes[Math.floor(random() * level.enemyTypes.length)];
      const config = ENEMY_TYPES[type];
      const flyer = type === 'flyer';
      const enemy = {
        id: index,
        type,
        x,
        y: flyer ? 220 + random() * 170 : FLOOR_Y - config.height,
        baseY: flyer ? 220 + random() * 170 : FLOOR_Y - config.height,
        w: config.width,
        h: config.height,
        vx: 0,
        vy: 0,
        direction: random() > 0.5 ? 1 : -1,
        health: config.health * (level.id === 'nebel' ? 1.25 : 1),
        maxHealth: config.health * (level.id === 'nebel' ? 1.25 : 1),
        speed: config.speed,
        coins: config.coins,
        cooldown: 0.7 + random() * 1.4,
        flash: 0,
        phase: random() * Math.PI * 2,
        shots: 0,
        dead: false,
        onGround: !flyer,
        worldWidth: level.length
      };
      enemies.push(enemy);
      index += 1;
    }
    return enemies;
  }

  buildCoins(level) {
    const random = seededRandom(hashString(`${level.id}-coins`));
    const coins = [];
    for (const platform of this.platforms) {
      if (platform.kind === 'ground') continue;
      for (let i = 0; i < 3; i += 1) coins.push({ x: platform.x + 35 + i * (platform.w - 70) / 2, y: platform.y - 38, collected: false });
    }
    for (let x = 300; x < level.length - 250; x += 280 + random() * 130) coins.push({ x, y: FLOOR_Y - 42, collected: false });
    return coins;
  }

  createBoss(type) {
    const configs = {
      kirmes: { name: 'Baron von Blech', health: 620, w: 230, h: 350, x: 900, y: FLOOR_Y - 350 },
      drache: { name: 'Der stählerne Drache', health: 760, w: 330, h: 240, x: 880, y: 170 },
      direktor: { name: 'Direktor Nachtschicht', health: 880, w: 230, h: 330, x: 900, y: FLOOR_Y - 330 }
    };
    const config = configs[type];
    const health = config.health * (this.progress.coop ? 1.45 : 1);
    return {
      type,
      name: config.name,
      x: config.x,
      y: config.y,
      baseX: config.x,
      baseY: config.y,
      w: config.w,
      h: config.h,
      vx: 0,
      vy: 0,
      health,
      maxHealth: health,
      phase: 1,
      state: 'intro',
      timer: 1.6,
      attackCooldown: 1.1,
      attackIndex: 0,
      flash: 0,
      direction: -1
    };
  }

  update(dt, input) {
    this.time += dt;
    if (this.state === 'clearing' || this.state === 'gameover') {
      this.updateParticles(dt);
      this.resultTimer -= dt;
      if (this.resultTimer <= 0 && !this.resultSent) {
        this.resultSent = true;
        this.state = 'done';
        if (this.state === 'done' && this.pendingResult === 'complete') this.callbacks.onComplete?.(this.resultData);
        else if (this.pendingResult === 'gameover') this.callbacks.onGameOver?.();
      }
      return;
    }
    if (this.state !== 'playing') return;
    this.runTime += dt;
    this.message.time = Math.max(0, this.message.time - dt);
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const player of this.players) this.updatePlayer(player, dt, input);
    if (this.level.type === 'run') this.updateRunLevel(dt);
    else this.updateBossLevel(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateCoins();
    this.updateParticles(dt);
    this.updateCamera();
    this.checkContacts();
    if (this.players.every((player) => player.dead) && this.state === 'playing') this.gameOver();
  }

  updatePlayer(player, dt, input) {
    if (player.dead) {
      player.state = 'dead';
      return;
    }
    player.invuln = Math.max(0, player.invuln - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.parryCooldown = Math.max(0, player.parryCooldown - dt);
    player.shootCooldown = Math.max(0, player.shootCooldown - dt);
    player.dashTime = Math.max(0, player.dashTime - dt);
    player.parryTime = Math.max(0, player.parryTime - dt);
    player.stateTime = Math.max(0, player.stateTime - dt);
    const p1 = player.id === 0;
    const left = p1 ? input.isDown('KeyA') : input.isDown('ArrowLeft');
    const right = p1 ? input.isDown('KeyD') : input.isDown('ArrowRight');
    const up = p1 ? input.isDown('KeyW') : input.isDown('ArrowUp');
    const down = p1 ? input.isDown('KeyS') : input.isDown('ArrowDown');
    const jump = p1 ? input.wasPressed('Space') : input.wasPressed('ShiftRight');
    const shoot = p1 ? input.isDown('KeyF') : input.isDown('Slash');
    const dash = p1 ? input.wasPressed('KeyG') : input.wasPressed('Period');
    const parry = p1 ? input.wasPressed('KeyH') : input.wasPressed('Comma');
    const superAttack = p1 ? input.wasPressed('KeyR') : input.wasPressed('KeyM');
    const swap = p1 ? input.wasPressed('KeyQ') : input.wasPressed('KeyN');
    if (player.plane) {
      this.updatePlanePlayer(player, dt, { left, right, up, down, jump, shoot, dash, superAttack, swap });
      return;
    }
    player.state = 'idle';
    player.crouching = down && player.onGround && player.dashTime <= 0;
    player.aiming = up ? 'up' : down && !player.onGround ? 'down' : 'side';
    if (swap) this.swapWeapon(player);
    if (dash && player.dashCooldown <= 0) {
      player.dashTime = 0.18;
      player.dashCooldown = 0.82;
      player.invuln = Math.max(player.invuln, 0.28);
      player.facing = left && !right ? -1 : right && !left ? 1 : player.facing;
      this.audio.sfx('dash');
      this.spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#fff1cf', 6, 130);
    }
    if (parry && !player.onGround && player.parryCooldown <= 0) {
      player.parryTime = 0.3;
      player.parryCooldown = 0.58;
      this.audio.sfx('parry');
    }
    if (superAttack && player.super >= 100) this.activateSuper(player);
    if (player.dashTime > 0) {
      player.vx = player.facing * 900;
      player.vy = 0;
    } else {
      const direction = (right ? 1 : 0) - (left ? 1 : 0);
      const targetSpeed = player.crouching ? 0 : direction * 360;
      player.vx = approach(player.vx, targetSpeed, (player.onGround ? 2600 : 1500) * dt);
      if (direction) player.facing = direction;
    }
    if (jump) {
      if (player.onGround) {
        player.vy = -790;
        player.onGround = false;
        player.jumps = 1;
        this.audio.sfx('jump');
      } else if (this.progress.upgrades.doubleJump && player.jumps < 2) {
        player.vy = -710;
        player.jumps = 2;
        this.audio.sfx('jump');
        this.spawnParticles(player.x + player.w / 2, player.y + player.h, '#70d6ff', 8, 150);
      }
    }
    const wasOnGround = player.onGround;
    const impactSpeed = player.vy;
    moveBody(player, dt, this.platforms);
    if (player.onGround) player.jumps = 0;
    if (!wasOnGround && player.onGround && impactSpeed > 420) {
      player.state = 'land';
      player.stateTime = 0.12;
    }
    if (shoot && player.shootCooldown <= 0) this.fireWeapon(player);
    if (player.stateTime <= 0) {
      if (!player.onGround) player.state = player.vy < 0 ? 'jump' : 'fall';
      else if (player.crouching) player.state = 'crouch';
      else if (Math.abs(player.vx) > 25) player.state = 'run';
    }
    if (player.parryTime > 0) this.tryParry(player);
    if (player.y > HEIGHT + 140) {
      this.damagePlayer(player, 1, true);
      if (!player.dead) {
        player.x = this.respawnX || 100;
        player.y = FLOOR_Y - player.h - 20;
        player.vx = 0;
        player.vy = 0;
        player.invuln = 1.4;
      }
    }
  }

  updatePlanePlayer(player, dt, controls) {
    player.state = 'idle';
    const direction = normalizeVector((controls.right ? 1 : 0) - (controls.left ? 1 : 0), (controls.down ? 1 : 0) - (controls.up ? 1 : 0));
    const speed = controls.dash && player.dashCooldown <= 0 ? 760 : 430;
    if (controls.dash && player.dashCooldown <= 0) {
      player.dashCooldown = 0.75;
      player.invuln = 0.45;
      this.audio.sfx('dash');
    }
    player.vx = approach(player.vx, direction.x * speed, 1800 * dt);
    player.vy = approach(player.vy, direction.y * speed, 1800 * dt);
    if (direction.x) player.facing = direction.x > 0 ? 1 : -1;
    player.x = clamp(player.x + player.vx * dt, 30, WIDTH - player.w - 30);
    player.y = clamp(player.y + player.vy * dt, 80, HEIGHT - player.h - 80);
    if (controls.swap) this.swapWeapon(player);
    if (controls.superAttack && player.super >= 100) this.activateSuper(player);
    if (controls.shoot && player.shootCooldown <= 0) this.fireWeapon(player);
    if (player.stateTime <= 0 && (Math.abs(player.vx) > 30 || Math.abs(player.vy) > 30)) player.state = 'run';
  }

  swapWeapon(player) {
    const available = this.progress.weapons.length ? this.progress.weapons : ['pea'];
    const current = available.indexOf(player.weapon);
    const next = available[(current + 1) % available.length] || 'pea';
    player.weapon = next;
    player.weaponName = getWeapon(next).name;
    this.message = { text: player.weaponName, time: 0.8 };
    this.audio.sfx('click');
  }

  fireWeapon(player) {
    const weapon = getWeapon(player.weapon);
    player.shootCooldown = weapon.cooldown;
    player.state = 'shoot';
    player.stateTime = 0.14;
    const origin = center(player);
    let direction = { x: player.facing, y: 0 };
    if (player.aiming === 'up') direction = { x: 0, y: -1 };
    if (player.aiming === 'down') direction = { x: 0, y: 1 };
    if (player.plane) direction = { x: player.facing, y: 0 };
    const baseAngle = Math.atan2(direction.y, direction.x);
    for (let i = 0; i < weapon.count; i += 1) {
      const offset = weapon.count === 1 ? 0 : (i - (weapon.count - 1) / 2) * weapon.spread;
      const angle = baseAngle + offset;
      this.bullets.push({
        x: origin.x + Math.cos(angle) * 45,
        y: origin.y + Math.sin(angle) * 45,
        vx: Math.cos(angle) * weapon.speed,
        vy: Math.sin(angle) * weapon.speed,
        r: weapon.radius,
        damage: weapon.damage,
        life: weapon.life,
        maxLife: weapon.life,
        color: weapon.color,
        friendly: true,
        owner: player.id,
        homing: weapon.homing || 0,
        explosive: Boolean(weapon.explosive),
        parryable: false,
        dead: false
      });
    }
    this.audio.sfx('shoot');
  }

  activateSuper(player) {
    player.super = 0;
    player.invuln = Math.max(player.invuln, 0.65);
    this.shake = 14;
    this.audio.sfx('super');
    this.message = { text: 'SUPER!', time: 1 };
    const origin = center(player);
    const count = player.weapon === 'homing' ? 10 : 14;
    for (let i = 0; i < count; i += 1) {
      const angle = i * Math.PI * 2 / count;
      this.bullets.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * (player.weapon === 'homing' ? 600 : 760),
        vy: Math.sin(angle) * (player.weapon === 'homing' ? 600 : 760),
        r: player.weapon === 'bomb' ? 15 : 10,
        damage: player.weapon === 'bomb' ? 38 : 20,
        life: 1.5,
        maxLife: 1.5,
        color: player.weapon === 'homing' ? '#70d6ff' : '#ff70a6',
        friendly: true,
        owner: player.id,
        homing: player.weapon === 'homing' ? 4 : 0,
        explosive: player.weapon === 'bomb',
        parryable: false,
        dead: false
      });
    }
    this.spawnParticles(origin.x, origin.y, '#ffd166', 28, 320);
  }

  tryParry(player) {
    const origin = center(player);
    for (const bullet of this.bullets) {
      if (bullet.dead || bullet.friendly || !bullet.parryable) continue;
      if (Math.hypot(bullet.x - origin.x, bullet.y - origin.y) > 115) continue;
      bullet.friendly = true;
      bullet.parryable = false;
      bullet.color = '#70d6ff';
      bullet.damage *= 2;
      bullet.life = 2;
      const target = this.nearestTarget(origin, true);
      const direction = target ? normalizeVector(target.x - origin.x, target.y - origin.y) : normalizeVector(-bullet.vx, -bullet.vy);
      const speed = Math.max(650, Math.hypot(bullet.vx, bullet.vy) * 1.25);
      bullet.vx = direction.x * speed;
      bullet.vy = direction.y * speed;
      player.super = clamp(player.super + 25, 0, 100);
      this.audio.sfx('parry');
      this.spawnParticles(bullet.x, bullet.y, '#ff70a6', 12, 220);
      this.message = { text: 'PARRIERT! +25 SUPER', time: 0.8 };
    }
  }

  updateRunLevel() {
    for (const player of this.players) {
      if (player.dead) continue;
      for (const checkpoint of this.checkpoints || []) {
        if (player.x > checkpoint && checkpoint > (this.respawnX || 0)) this.respawnX = checkpoint;
      }
      if (this.portal && aabb(player, this.portal)) this.finishLevel();
    }
  }

  updateBossLevel(dt) {
    if (!this.boss) return;
    this.updateBoss(this.boss, dt);
  }

  updateEnemies(dt) {
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      enemy.flash = Math.max(0, enemy.flash - dt);
      enemy.cooldown -= dt;
      const target = this.nearestPlayer(enemy);
      if (!target) continue;
      const targetCenter = center(target);
      const enemyCenter = center(enemy);
      const direction = Math.sign(targetCenter.x - enemyCenter.x) || 1;
      if (enemy.type === 'walker') {
        enemy.direction = Math.abs(targetCenter.x - enemyCenter.x) < 650 ? direction : enemy.direction;
        enemy.vx = enemy.direction * enemy.speed;
        moveBody(enemy, dt, this.platforms);
      } else if (enemy.type === 'hopper') {
        if (enemy.onGround && enemy.cooldown <= 0) {
          enemy.vy = -650;
          enemy.vx = direction * 190;
          enemy.cooldown = 1.35 * this.difficulty.fireRate;
        }
        moveBody(enemy, dt, this.platforms);
        enemy.vx = approach(enemy.vx, 0, 250 * dt);
      } else if (enemy.type === 'flyer') {
        enemy.x += enemy.direction * enemy.speed * dt;
        enemy.y = enemy.baseY + Math.sin(this.time * 3 + enemy.phase) * 65;
        if (enemy.x < 100 || enemy.x > this.level.length - 150) enemy.direction *= -1;
        if (enemy.cooldown <= 0) {
          this.enemyShoot(enemy, targetCenter, { speed: 330, parryable: enemy.shots % 3 === 2 });
          enemy.shots += 1;
          enemy.cooldown = 1.8 * this.difficulty.fireRate;
        }
      } else if (enemy.type === 'turret') {
        enemy.direction = direction;
        if (enemy.cooldown <= 0) {
          if (enemy.shots % 3 === 2) this.enemyRadial(enemy, 6, 250, true);
          else this.enemyShoot(enemy, targetCenter, { speed: 360, parryable: false });
          enemy.shots += 1;
          enemy.cooldown = 1.65 * this.difficulty.fireRate;
        }
      } else if (enemy.type === 'spinner') {
        enemy.x += Math.sin(this.time * 2 + enemy.phase) * enemy.speed * dt;
        enemy.y = enemy.baseY + Math.cos(this.time * 2.5 + enemy.phase) * 35;
        if (enemy.cooldown <= 0) {
          this.enemyRadial(enemy, 8, 270, enemy.shots % 2 === 1);
          enemy.shots += 1;
          enemy.cooldown = 2.1 * this.difficulty.fireRate;
        }
      }
    }
  }

  enemyShoot(enemy, target, options = {}) {
    const origin = center(enemy);
    const direction = normalizeVector(target.x - origin.x, target.y - origin.y);
    const speed = (options.speed || 320) * this.difficulty.bulletSpeed;
    this.bullets.push({
      x: origin.x,
      y: origin.y,
      vx: direction.x * speed,
      vy: direction.y * speed,
      r: options.parryable ? 13 : 9,
      damage: 1,
      life: 4,
      maxLife: 4,
      color: options.parryable ? '#ff70a6' : '#ff8c42',
      friendly: false,
      parryable: Boolean(options.parryable),
      dead: false
    });
  }

  enemyRadial(enemy, count, speed, parryable = false) {
    const origin = center(enemy);
    for (let i = 0; i < count; i += 1) {
      const angle = i * Math.PI * 2 / count + this.time * 0.4;
      const velocity = speed * this.difficulty.bulletSpeed;
      this.bullets.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        r: parryable ? 13 : 9,
        damage: 1,
        life: 4,
        maxLife: 4,
        color: parryable ? '#ff70a6' : '#ff8c42',
        friendly: false,
        parryable,
        dead: false
      });
    }
  }

  updateBullets(dt) {
    for (const player of this.players) if (player.parryTime > 0 && !player.dead) this.tryParry(player);
    for (const bullet of this.bullets) {
      if (bullet.dead) continue;
      bullet.life -= dt;
      if (bullet.life <= 0) {
        if (bullet.explosive && bullet.friendly) this.explode(bullet);
        bullet.dead = true;
        continue;
      }
      if (bullet.friendly && bullet.homing) {
        const target = this.nearestTarget(bullet, true);
        if (target) {
          const desired = normalizeVector(target.x - bullet.x, target.y - bullet.y);
          const speed = Math.hypot(bullet.vx, bullet.vy);
          const current = normalizeVector(bullet.vx, bullet.vy);
          const turn = clamp(bullet.homing * dt, 0, 1);
          bullet.vx = (current.x + (desired.x - current.x) * turn) * speed;
          bullet.vy = (current.y + (desired.y - current.y) * turn) * speed;
        }
      }
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.x < -100 || bullet.x > this.level.length + 100 || bullet.y < -100 || bullet.y > HEIGHT + 100) {
        bullet.dead = true;
        continue;
      }
      if (bullet.friendly) {
        for (const enemy of this.enemies) {
          if (enemy.dead || !this.bulletHits(bullet, enemy)) continue;
          this.hitEnemy(enemy, bullet.damage);
          bullet.dead = true;
          if (bullet.explosive) this.explode(bullet);
          break;
        }
        if (!bullet.dead && this.boss && this.boss.state !== 'dying' && this.boss.state !== 'dead' && this.bulletHits(bullet, this.boss)) {
          this.hitBoss(this.boss, bullet.damage);
          bullet.dead = true;
          if (bullet.explosive) this.explode(bullet);
        }
      } else {
        for (const player of this.players) {
          if (player.dead || !this.bulletHits(bullet, player)) continue;
          if (player.parryTime > 0 && bullet.parryable) {
            this.tryParry(player);
          } else {
            this.damagePlayer(player, bullet.damage);
            bullet.dead = true;
          }
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((bullet) => !bullet.dead);
  }

  bulletHits(bullet, target) {
    return bullet.x + bullet.r > target.x && bullet.x - bullet.r < target.x + target.w && bullet.y + bullet.r > target.y && bullet.y - bullet.r < target.y + target.h;
  }

  nearestPlayer(source) {
    let closest = null;
    let best = Infinity;
    for (const player of this.players) {
      if (player.dead) continue;
      const value = distance(source, player);
      if (value < best) {
        best = value;
        closest = player;
      }
    }
    return closest;
  }

  nearestTarget(source, enemiesOnly = false) {
    let closest = null;
    let best = Infinity;
    const consider = (target) => {
      if (!target || target.dead || target.state === 'dying' || target.state === 'dead') return;
      const value = distance(source, target);
      if (value < best) {
        best = value;
        closest = target;
      }
    };
    for (const enemy of this.enemies) consider(enemy);
    if (!enemiesOnly || this.boss) consider(this.boss);
    return closest ? center(closest) : null;
  }

  hitEnemy(enemy, damage) {
    enemy.health -= damage;
    enemy.flash = 0.12;
    this.audio.sfx('hit');
    this.spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ffd166', 5, 150);
    if (enemy.health <= 0) {
      enemy.dead = true;
      this.coinCount += enemy.coins;
      this.spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ff70a6', 16, 240);
      this.audio.sfx('coin');
    }
  }

  hitBoss(boss, damage) {
    if (boss.state === 'intro' || boss.state === 'phaseTransition') return;
    boss.health -= damage;
    boss.flash = 0.12;
    this.audio.sfx('hit');
    this.spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ffd166', 6, 180);
    if (boss.health <= boss.maxHealth * 0.5 && boss.phase === 1) {
      boss.phase = 2;
      boss.state = 'phaseTransition';
      boss.timer = 1.25;
      boss.attackCooldown = 0.8;
      this.message = { text: 'PHASE 2 — NOCH VÜLLER DRUCK!', time: 1.6 };
      this.shake = 18;
      this.audio.sfx('boss');
      this.enemyRadial(boss, 14, 300, true);
      if (boss.type !== 'drache') this.summonMinions(boss);
    }
    if (boss.health <= 0) {
      boss.health = 0;
      boss.state = 'dying';
      boss.timer = 2.1;
      this.bullets = this.bullets.filter((bullet) => bullet.friendly);
      this.shake = 24;
      this.audio.sfx('explosion');
      this.spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ff70a6', 45, 380);
    }
  }

  summonMinions(boss) {
    for (let i = 0; i < 2; i += 1) {
      const type = i === 0 ? 'walker' : 'flyer';
      const config = ENEMY_TYPES[type];
      this.enemies.push({
        id: 1000 + this.enemies.length,
        type,
        x: boss.x < WIDTH / 2 ? WIDTH - 150 : 100,
        y: type === 'flyer' ? 220 : FLOOR_Y - config.height,
        baseY: type === 'flyer' ? 220 : FLOOR_Y - config.height,
        w: config.width,
        h: config.height,
        vx: 0,
        vy: 0,
        direction: -1,
        health: config.health,
        maxHealth: config.health,
        speed: config.speed,
        coins: config.coins,
        cooldown: 1,
        flash: 0,
        phase: i,
        shots: 0,
        dead: false,
        onGround: type !== 'flyer',
        worldWidth: WIDTH
      });
    }
  }

  updateBoss(boss, dt) {
    boss.flash = Math.max(0, boss.flash - dt);
    if (boss.state === 'intro') {
      boss.timer -= dt;
      if (boss.timer <= 0) {
        boss.state = 'active';
        this.message = { text: 'KAMPF!', time: 1 };
        this.audio.sfx('boss');
      }
      return;
    }
    if (boss.state === 'phaseTransition') {
      boss.timer -= dt;
      if (boss.timer <= 0) boss.state = 'active';
      return;
    }
    if (boss.state === 'dying') {
      boss.timer -= dt;
      if (Math.random() < dt * 18) this.spawnParticles(boss.x + Math.random() * boss.w, boss.y + Math.random() * boss.h, '#ffd166', 5, 220);
      if (boss.timer <= 0) {
        boss.state = 'dead';
        this.finishLevel();
      }
      return;
    }
    if (boss.state !== 'active') return;
    if (boss.type === 'drache') {
      boss.x = boss.baseX + Math.sin(this.time * 0.8) * 90;
      boss.y = boss.baseY + Math.sin(this.time * 1.7) * 70;
    } else {
      boss.x = boss.baseX + Math.sin(this.time * 1.2) * 35;
    }
    boss.attackCooldown -= dt;
    if (boss.attackCooldown > 0) return;
    const target = this.nearestPlayer(boss);
    if (!target) return;
    const targetCenter = center(target);
    const phaseTwo = boss.phase === 2;
    boss.attackCooldown = (phaseTwo ? 0.72 : 1.12) * this.difficulty.fireRate;
    const attack = boss.attackIndex % (boss.type === 'drache' ? 4 : 5);
    boss.attackIndex += 1;
    if (boss.type === 'kirmes') {
      if (attack === 0) this.enemyRadial(boss, phaseTwo ? 14 : 9, phaseTwo ? 330 : 270, false);
      else if (attack === 1) this.enemyAimedVolley(boss, targetCenter, phaseTwo ? 5 : 3, false);
      else if (attack === 2) this.enemyAimedVolley(boss, targetCenter, 3, true);
      else if (attack === 3) this.bossSlam(boss);
      else this.enemyRadial(boss, phaseTwo ? 10 : 6, 230, true);
    } else if (boss.type === 'drache') {
      if (attack === 0) this.enemyRadial(boss, phaseTwo ? 16 : 10, 300, false);
      else if (attack === 1) this.enemyAimedVolley(boss, targetCenter, phaseTwo ? 5 : 3, false);
      else if (attack === 2) this.enemyAimedVolley(boss, targetCenter, 4, true);
      else this.enemySpiral(boss, phaseTwo ? 18 : 12);
    } else {
      if (attack === 0) this.enemySpiral(boss, phaseTwo ? 20 : 14);
      else if (attack === 1) this.enemyAimedVolley(boss, targetCenter, phaseTwo ? 5 : 3, true);
      else if (attack === 2) this.enemyRadial(boss, phaseTwo ? 16 : 10, 320, false);
      else if (attack === 3) this.bossSlam(boss);
      else this.enemyAimedVolley(boss, targetCenter, 4, false);
    }
  }

  enemyAimedVolley(boss, target, count, parryable) {
    const origin = center(boss);
    const base = Math.atan2(target.y - origin.y, target.x - origin.x);
    for (let i = 0; i < count; i += 1) {
      const angle = base + (i - (count - 1) / 2) * 0.16;
      const speed = 360 * this.difficulty.bulletSpeed;
      this.bullets.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: parryable ? 14 : 10,
        damage: 1,
        life: 4,
        maxLife: 4,
        color: parryable ? '#ff70a6' : '#ff8c42',
        friendly: false,
        parryable,
        dead: false
      });
    }
  }

  enemySpiral(boss, count) {
    const origin = center(boss);
    for (let i = 0; i < count; i += 1) {
      const angle = i * Math.PI * 2 / count + this.time * 1.8;
      const speed = 260 * this.difficulty.bulletSpeed;
      this.bullets.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: i % 4 === 0 ? 13 : 9,
        damage: 1,
        life: 4.5,
        maxLife: 4.5,
        color: i % 4 === 0 ? '#ff70a6' : '#ff8c42',
        friendly: false,
        parryable: i % 4 === 0,
        dead: false
      });
    }
  }

  bossSlam(boss) {
    const y = FLOOR_Y - 24;
    for (const direction of [-1, 1]) {
      this.bullets.push({
        x: boss.x + boss.w / 2,
        y,
        vx: direction * 430 * this.difficulty.bulletSpeed,
        vy: 0,
        r: 18,
        damage: 1,
        life: 3,
        maxLife: 3,
        color: '#ff8c42',
        friendly: false,
        parryable: false,
        dead: false
      });
    }
    this.shake = 12;
    this.audio.sfx('explosion');
  }

  updateCoins() {
    for (const coin of this.coinItems) {
      if (coin.collected) continue;
      for (const player of this.players) {
        if (player.dead) continue;
        if (Math.hypot(coin.x - (player.x + player.w / 2), coin.y - (player.y + player.h / 2)) < 48) {
          coin.collected = true;
          this.coinCount += 1;
          player.super = clamp(player.super + 2, 0, 100);
          this.audio.sfx('coin');
          this.spawnParticles(coin.x, coin.y, '#ffd166', 5, 100);
          break;
        }
      }
    }
  }

  checkContacts() {
    for (const player of this.players) {
      if (player.dead || player.invuln > 0) continue;
      for (const enemy of this.enemies) {
        if (!enemy.dead && aabb(player, enemy)) {
          this.damagePlayer(player, 1);
          break;
        }
      }
      if (this.boss && this.boss.state === 'active' && aabb(player, this.boss)) this.damagePlayer(player, 1);
    }
  }

  damagePlayer(player, amount, fell = false) {
    if (player.dead || player.invuln > 0 && !fell) return;
    player.health -= amount;
    player.invuln = 1.25;
    player.state = 'hurt';
    player.stateTime = 0.35;
    player.vx = -player.facing * 260;
    player.vy = -330;
    this.shake = 10;
    this.audio.sfx('hit');
    this.spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#ef476f', 10, 200);
    if (player.health <= 0) {
      player.health = 0;
      player.dead = true;
      player.state = 'dead';
    }
  }

  spawnParticles(x, y, color, count = 8, speed = 180) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      const life = 0.35 + Math.random() * 0.55;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 60,
        color,
        size: 3 + Math.random() * 7,
        life,
        maxLife: life,
        rotation: Math.random() * Math.PI,
        shape: Math.random() > 0.5 ? 'square' : 'circle'
      });
    }
  }

  updateParticles(dt) {
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.rotation += dt * 5;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  explode(bullet) {
    const radius = 125;
    this.audio.sfx('explosion');
    this.shake = 12;
    this.spawnParticles(bullet.x, bullet.y, '#ff8c42', 24, 300);
    for (const enemy of this.enemies) {
      if (!enemy.dead && Math.hypot(enemy.x + enemy.w / 2 - bullet.x, enemy.y + enemy.h / 2 - bullet.y) < radius) this.hitEnemy(enemy, bullet.damage * 0.65);
    }
    if (this.boss && this.boss.state === 'active' && Math.hypot(this.boss.x + this.boss.w / 2 - bullet.x, this.boss.y + this.boss.h / 2 - bullet.y) < radius + this.boss.w / 2) this.hitBoss(this.boss, bullet.damage * 0.65);
  }

  updateCamera() {
    if (this.level.type !== 'run') {
      this.cameraX = 0;
      return;
    }
    const alive = this.players.filter((player) => !player.dead);
    const focus = alive.length ? alive.reduce((sum, player) => sum + player.x, 0) / alive.length : this.players[0].x;
    this.cameraX = clamp(focus - WIDTH * 0.42, 0, Math.max(0, this.level.length - WIDTH));
  }

  finishLevel() {
    if (this.state !== 'playing') return;
    this.state = 'clearing';
    this.pendingResult = 'complete';
    this.resultTimer = 1.8;
    this.resultData = { levelId: this.level.id, coins: this.coinCount, time: this.runTime };
    for (const player of this.players) if (!player.dead) player.state = 'victory';
    this.audio.stopMusic();
    this.audio.sfx('win');
  }

  gameOver() {
    if (this.state !== 'playing') return;
    this.state = 'gameover';
    this.pendingResult = 'gameover';
    this.resultTimer = 1.5;
    this.audio.stopMusic();
    this.audio.sfx('lose');
  }

  render() {
    if (this.state === 'menu' || !this.level) drawMenuScene(this.ctx, this.time);
    else drawScene(this.ctx, this);
  }
}
