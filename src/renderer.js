import { HEIGHT, WIDTH } from './data.js';
import { clamp } from './logic.js';

const INK = '#171321';
const CREAM = '#fff1cf';

function fillStroke(ctx, fill, stroke = INK, width = 5) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (width > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = INK, width = 5, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  fillStroke(ctx, fill, stroke, width);
}

function line(ctx, points, color = INK, width = 5) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function hose(ctx, x1, y1, x2, y2, bend, color, width = 11) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2 + bend, (y1 + y2) / 2, x2, y2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function glove(ctx, x, y, color = CREAM, scale = 1) {
  ellipse(ctx, x, y, 11 * scale, 9 * scale, color, INK, 4);
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 6 * scale, y - 5 * scale);
    ctx.lineTo(x + i * 7 * scale, y - 13 * scale);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function eye(ctx, x, y, look = 0, angry = false, scale = 1) {
  ellipse(ctx, x, y, 13 * scale, 17 * scale, '#fff', INK, 4);
  ellipse(ctx, x + look * 4 * scale, y + 2 * scale, 5 * scale, 8 * scale, INK, INK, 0);
  if (angry) line(ctx, [[x - 12 * scale, y - 18 * scale], [x + 10 * scale, y - 11 * scale]], INK, 4);
}

function drawSky(ctx, theme, cameraX, time) {
  const palettes = {
    forest: ['#8ed0d0', '#f7d794', '#416b5a'],
    carnival: ['#5b477a', '#e98973', '#302b4f'],
    swamp: ['#7fa8a0', '#d7d29a', '#34554f'],
    sky: ['#79c7e8', '#f7e5b5', '#547ea0'],
    theater: ['#3c2848', '#a84f68', '#211c35']
  };
  const palette = palettes[theme] || palettes.forest;
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(0.65, palette[1]);
  gradient.addColorStop(1, palette[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#fff4c7';
  ctx.beginPath();
  ctx.arc(1040 - cameraX * 0.03, 130, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const hillOffset = -(cameraX * 0.12) % 420;
  for (let layer = 0; layer < 3; layer += 1) {
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = -420; x < WIDTH + 420; x += 420) {
      const offset = hillOffset * (layer + 1) * 0.35;
      ctx.quadraticCurveTo(x + offset + 110, 280 + layer * 85, x + offset + 420, 390 + layer * 70);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fillStyle = palette[2];
    ctx.globalAlpha = 0.18 + layer * 0.12;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (theme === 'carnival' || theme === 'theater') drawFairground(ctx, cameraX, time, theme);
  if (theme === 'forest' || theme === 'swamp') drawTrees(ctx, cameraX, theme);
  if (theme === 'sky') drawClouds(ctx, cameraX, time);
}

function drawTrees(ctx, cameraX, theme) {
  const offset = -(cameraX * 0.35) % 300;
  for (let x = offset - 300; x < WIDTH + 300; x += 300) {
    const trunk = theme === 'swamp' ? '#3c4b3f' : '#65503c';
    const leaves = theme === 'swamp' ? '#355e50' : '#4f8061';
    ctx.fillStyle = trunk;
    ctx.fillRect(x + 110, 300, 28, 300);
    ellipse(ctx, x + 124, 280, 95, 75, leaves, INK, 4);
    ellipse(ctx, x + 65, 320, 65, 52, leaves, INK, 4);
    ellipse(ctx, x + 185, 320, 70, 58, leaves, INK, 4);
  }
}

function drawClouds(ctx, cameraX, time) {
  const offset = -(cameraX * 0.25 + time * 18) % 360;
  for (let x = offset - 360; x < WIDTH + 360; x += 360) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ellipse(ctx, x + 100, 150, 70, 28, '#fff8df', 'transparent', 0);
    ellipse(ctx, x + 155, 135, 58, 38, '#fff8df', 'transparent', 0);
    ellipse(ctx, x + 210, 155, 75, 27, '#fff8df', 'transparent', 0);
    ctx.restore();
  }
}

function drawFairground(ctx, cameraX, time, theme) {
  const offset = -(cameraX * 0.2) % 520;
  for (let x = offset - 520; x < WIDTH + 520; x += 520) {
    ctx.save();
    ctx.translate(x + 120, 350);
    ctx.strokeStyle = theme === 'theater' ? '#d59a62' : '#d7b36a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4 + time * 0.08;
      line(ctx, [[0, 0], [Math.cos(angle) * 90, Math.sin(angle) * 90]], ctx.strokeStyle, 4);
      ellipse(ctx, Math.cos(angle) * 90, Math.sin(angle) * 90, 10, 10, '#ffd166', INK, 3);
    }
    ctx.fillRect(-8, 0, 16, 220);
    ctx.restore();
  }
}

export function drawBackground(ctx, theme, cameraX, time) {
  drawSky(ctx, theme, cameraX, time);
}

function drawPlatform(ctx, platform) {
  const { x, y, w, h } = platform;
  if (platform.kind === 'ground') {
    ctx.fillStyle = platform.theme === 'sky' ? '#7b6652' : '#5c4938';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = platform.theme === 'swamp' ? '#6e8b57' : '#7fa65b';
    ctx.fillRect(x, y, w, 18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = '#3c3029';
    ctx.lineWidth = 3;
    for (let gx = x + 30; gx < x + w; gx += 70) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 20);
      ctx.lineTo(gx - 12, y + h);
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = platform.kind === 'stone' ? '#8c8790' : '#a87545';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#d6a85f';
  ctx.fillRect(x + 5, y + 5, w - 10, 7);
}

function drawCoin(ctx, coin, time) {
  const spin = Math.abs(Math.cos(time * 5 + coin.x * 0.01));
  ctx.save();
  ctx.translate(coin.x, coin.y + Math.sin(time * 4 + coin.x) * 5);
  ctx.scale(0.25 + spin * 0.75, 1);
  ellipse(ctx, 0, 0, 15, 15, '#ffd166', INK, 4);
  ellipse(ctx, 0, 0, 8, 8, '#f4a261', INK, 2);
  ctx.restore();
}

function drawPortal(ctx, portal, time) {
  ctx.save();
  ctx.translate(portal.x + portal.w / 2, portal.y + portal.h / 2);
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 38 + i * 10 + Math.sin(time * 4 + i) * 4, 70 + i * 8, time * 0.3 + i, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 ? '#70d6ff' : '#c77dff';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ellipse(ctx, 0, 0, 28, 58, '#fff1cf', INK, 5);
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  if (player.plane) {
    drawPlane(ctx, player, time);
    return;
  }
  const color = player.id === 0 ? '#e76f51' : '#4895ef';
  const dark = player.id === 0 ? '#9c3848' : '#277da1';
  const cx = player.x + player.w / 2;
  const bottom = player.y + player.h;
  const running = player.state === 'run';
  const airborne = player.state === 'jump' || player.state === 'fall';
  const shooting = player.state === 'shoot';
  const hurt = player.state === 'hurt' || player.state === 'dead';
  const victory = player.state === 'victory';
  const cycle = Math.sin(time * (running ? 15 : 4) + player.id);
  const crouch = player.crouching || player.state === 'crouch' || player.state === 'land' ? 0.78 : 1;
  ctx.save();
  if (player.invuln > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(cx, bottom);
  ctx.scale(player.facing * (player.dashTime > 0 ? 1.18 : 1), crouch * (player.dashTime > 0 ? 0.82 : 1));
  if (player.state === 'dead') ctx.rotate(-0.7);
  const hipY = -42;
  const shoulderY = - shoulderHeight(player);
  const headY = -102;
  const legSwing = running ? cycle * 18 : airborne ? 12 : 0;
  hose(ctx, -12, hipY, -18 - legSwing, -5, -10, dark, 10);
  hose(ctx, 12, hipY, 18 + legSwing, -5, 10, dark, 10);
  ellipse(ctx, -20 - legSwing, -3, 20, 10, color, INK, 4, -0.15);
  ellipse(ctx, 20 + legSwing, -3, 20, 10, color, INK, 4, 0.15);
  ellipse(ctx, 0, -48, 29, 38, INK, INK, 4);
  ellipse(ctx, 0, -48, 20, 29, color, 'transparent', 0);
  ctx.fillStyle = CREAM;
  ctx.fillRect(-22, - shoulderHeight(player), 44, 9);
  const armSwing = running ? -cycle * 18 : airborne ? -25 : shooting ? 28 : victory ? -45 : 0;
  hose(ctx, -23, shoulderY, -42, shoulderY + 28 + armSwing, -18, color, 10);
  hose(ctx, 23, shoulderY, shooting || parryPose(player) ? 58 : 42, shooting ? shoulderY - 4 : shoulderY + 25 - armSwing, 18, color, 10);
  glove(ctx, -42, shoulderY + 28 + armSwing, CREAM, 0.9);
  glove(ctx, shooting || parryPose(player) ? 58 : 42, shooting ? shoulderY - 4 : shoulderY + 25 - armSwing, CREAM, 0.9);
  ellipse(ctx, 0, headY, 37, 35, CREAM, INK, 5);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, headY - 4, 37, Math.PI, Math.PI * 2);
  ctx.lineTo(37, headY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(-38, headY - 10, 76, 10);
  ctx.strokeRect(-38, headY - 10, 76, 10);
  const look = player.aiming === 'up' ? -2 : player.aiming === 'down' ? 2 : 0;
  if (hurt) {
    line(ctx, [[-20, headY - 8], [-6, headY + 6]], INK, 5);
    line(ctx, [[-6, headY - 8], [-20, headY + 6]], INK, 5);
    line(ctx, [[6, headY - 8], [20, headY + 6]], INK, 5);
    line(ctx, [[20, headY - 8], [6, headY + 6]], INK, 5);
  } else {
    eye(ctx, -14, headY - 4, look, player.state === 'shoot', 0.9);
    eye(ctx, 14, headY - 4, look, player.state === 'shoot', 0.9);
  }
  ellipse(ctx, 0, headY + 13, 8, 6, color, INK, 3);
  ctx.beginPath();
  if (victory || shooting) ctx.arc(0, headY + 20, 13, 0, Math.PI);
  else ctx.arc(0, headY + 24, 10, Math.PI, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  if (player.parryTime > 0) {
    ctx.beginPath();
    ctx.arc(0, - shoulderHeight(player),  parryRadius(player), 0, Math.PI * 2);
    ctx.strokeStyle = '#ff70a6';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.restore();
}

function shoulderHeight(player) {
  return player.crouching ? 62 :  70;
}

function parryPose(player) {
  return player.parryTime > 0;
}

function parryRadius(player) {
  return player.parryTime > 0 ? 72 : 0;
}

function drawPlane(ctx, player, time) {
  const color = player.id === 0 ? '#e76f51' : '#4895ef';
  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
  ctx.scale(player.facing, 1);
  if (player.invuln > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-58, 0);
  ctx.lineTo(-20, -22);
  ctx.lineTo(45, -16);
  ctx.lineTo(62, 0);
  ctx.lineTo(45, 16);
  ctx.lineTo(-20, 22);
  ctx.closePath();
  fillStroke(ctx, color, INK, 5);
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-5, -12);
  ctx.lineTo(-38, -48);
  ctx.lineTo(12, -48);
  ctx.lineTo(28, -12);
  ctx.closePath();
  fillStroke(ctx, CREAM, INK, 4);
  ellipse(ctx, 20, -4, 18, 15, '#bde0fe', INK, 4);
  ellipse(ctx, 25, -7, 5, 7, INK, INK, 0);
  ctx.fillStyle = INK;
  ctx.fillRect(-62, -26, 8, 52);
  ctx.save();
  ctx.translate(-62, 0);
  ctx.rotate(time * 28);
  ctx.fillRect(-4, -34, 8, 68);
  ctx.restore();
  ctx.restore();
}

function drawEnemy(ctx, enemy, time) {
  const cx = enemy.x + enemy.w / 2;
  const bottom = enemy.y + enemy.h;
  ctx.save();
  ctx.translate(cx, bottom);
  if (enemy.flash > 0) ctx.globalAlpha = 0.55;
  const bob = Math.sin(time * 5 + enemy.x) * 4;
  if (enemy.type === 'walker') {
    hose(ctx, -14, -12, -20, 0, -5, '#6a4c3b', 8);
    hose(ctx, 14, -12, 20, 0, 5, '#6a4c3b', 8);
    ellipse(ctx, 0, -34 + bob, 31, 30, '#b7791f', INK, 5);
    eye(ctx, -11, -42 + bob, enemy.direction || 1, true, 0.65);
    eye(ctx, 11, -42 + bob, enemy.direction || 1, true, 0.65);
    line(ctx, [[-12, -23 + bob], [0, -17 + bob], [12, -23 + bob]], INK, 4);
  } else if (enemy.type === 'hopper') {
    hose(ctx, -18, -10, -28, 0, -12, '#52796f', 8);
    hose(ctx, 18, -10, 28, 0, 12, '#52796f', 8);
    ellipse(ctx, 0, -30 + bob, 34, 27, '#84a98c', INK, 5);
    ellipse(ctx, -15, -52 + bob, 12, 14, '#fff', INK, 4);
    ellipse(ctx, 15, -52 + bob, 12, 14, '#fff', INK, 4);
    ellipse(ctx, -12, -50 + bob, 5, 7, INK, INK, 0);
    ellipse(ctx, 18, -50 + bob, 5, 7, INK, INK, 0);
    line(ctx, [[-15, -20], [0, -12], [15, -20]], INK, 4);
  } else if (enemy.type === 'flyer') {
    const flap = Math.sin(time * 16 + enemy.x) * 18;
    ctx.beginPath();
    ctx.moveTo(-12, -30);
    ctx.quadraticCurveTo(-58, -60 - flap, -52, -12);
    ctx.quadraticCurveTo(-30, -22, -12, -18);
    fillStroke(ctx, '#9b5de5', INK, 4);
    ctx.beginPath();
    ctx.moveTo(12, -30);
    ctx.quadraticCurveTo(58, -60 + flap, 52, -12);
    ctx.quadraticCurveTo(30, -22, 12, -18);
    fillStroke(ctx, '#9b5de5', INK, 4);
    ellipse(ctx, 0, -30 + bob, 25, 24, '#f15bb5', INK, 5);
    eye(ctx, -8, -36 + bob, 1, true, 0.55);
    eye(ctx, 8, -36 + bob, 1, true, 0.55);
  } else if (enemy.type === 'turret') {
    ctx.fillStyle = '#6a4c3b';
    ctx.fillRect(-8, -35, 16, 35);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(-8, -35, 16, 35);
    for (let i = 0; i < 6; i += 1) {
      const angle = i * Math.PI / 3;
      ellipse(ctx, Math.cos(angle) * 25, - 55 + Math.sin(angle) * 20, 17, 12, '#ff70a6', INK, 3, angle);
    }
    ellipse(ctx, 0, -55 + bob, 22, 22, '#ffd166', INK, 5);
    ellipse(ctx, 0, -55 + bob, 10, 10, INK, INK, 0);
    line(ctx, [[0, -55], [34 * (enemy.direction || 1), - 62]], INK, 10);
  } else {
    ctx.rotate(time * 3 + enemy.x);
    ellipse(ctx, 0, -32, 31, 31, '#4cc9f0', INK, 5);
    for (let i = 0; i < 4; i += 1) {
      const angle = i * Math.PI / 2;
      line(ctx, [[0, -32], [Math.cos(angle) * 42, -32 + Math.sin(angle) * 42]], INK, 7);
    }
    ellipse(ctx, 0, -32, 12, 12, '#fff1cf', INK, 4);
  }
  ctx.restore();
  if (enemy.health < enemy.maxHealth) drawHealthPip(ctx, enemy);
}

function drawHealthPip(ctx, enemy) {
  const width = enemy.w;
  ctx.fillStyle = INK;
  ctx.fillRect(enemy.x, enemy.y - 14, width, 7);
  ctx.fillStyle = '#ef476f';
  ctx.fillRect(enemy.x + 2, enemy.y - 12, (width - 4) * clamp(enemy.health / enemy.maxHealth, 0, 1), 3);
}

function drawBoss(ctx, boss, time) {
  const cx = boss.x + boss.w / 2;
  const bottom = boss.y + boss.h;
  const phaseScale = boss.phase === 2 ? 1.12 : 1;
  ctx.save();
  ctx.translate(cx, bottom);
  ctx.scale(phaseScale, phaseScale);
  if (boss.flash > 0 && Math.floor(time * 20) % 2 === 0) ctx.globalAlpha = 0.45;
  if (boss.state === 'dying') {
    ctx.globalAlpha = clamp(boss.timer / 2.1, 0.2, 1);
    ctx.rotate(Math.sin(time * 18) * 0.08);
  }
  if (boss.type === 'kirmes') drawKirmesBoss(ctx, boss, time);
  else if (boss.type === 'drache') drawDragonBoss(ctx, boss, time);
  else drawDirectorBoss(ctx, boss, time);
  ctx.restore();
}

function drawKirmesBoss(ctx, boss, time) {
  const bob = Math.sin(time * 3) * 6;
  hose(ctx, -65, -110, -125, - 50 + bob, -35, '#4895ef', 22);
  hose(ctx, 65, -110, 125, - 50 - bob, 35, '#e76f51', 22);
  glove(ctx, -125, - 50 + bob, CREAM, 1.5);
  glove(ctx, 125, - 50 - bob, CREAM, 1.5);
  ellipse(ctx, 0, -92,  75, 92, '#4895ef', INK, 7);
  ctx.fillStyle = '#e76f51';
  ctx.fillRect(-70, -110, 140, 30);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.strokeRect(-70, -110, 140, 30);
  ellipse(ctx, 0, -220 + bob, 108, 100, CREAM, INK, 8);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, -220 + bob, 104, Math.PI, Math.PI * 2);
  ctx.lineTo(104, -220 + bob);
  ctx.closePath();
  ctx.fillStyle = '#e76f51';
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#4895ef';
  ctx.beginPath();
  ctx.arc(0, -220 + bob, 104, 0, Math.PI);
  ctx.lineTo(-104, -220 + bob);
  ctx.closePath();
  ctx.fill();
  eye(ctx, -38, -238 + bob, 1, boss.phase === 2, 1.35);
  eye(ctx, 38, -238 + bob, -1, boss.phase === 2, 1.35);
  ellipse(ctx, 0, -198 + bob, 18, 13, '#e76f51', INK, 5);
  ctx.beginPath();
  ctx.arc(0, -176 + bob,  60, 0, Math.PI);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  for (let i = -2; i <= 2; i += 1) line(ctx, [[i * 20, -176 + bob], [i * 20, -158 + bob]], CREAM, 8);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(- 70, -305 + bob);
  ctx.lineTo(-42, -350 + bob);
  ctx.lineTo(0, -315 + bob);
  ctx.lineTo(42, -350 + bob);
  ctx.lineTo( 70, -305 + bob);
  ctx.closePath();
  fillStroke(ctx, '#ffd166', INK, 6);
}

function drawDragonBoss(ctx, boss, time) {
  const bob = Math.sin(time * 4) * 12;
  ctx.save();
  ctx.translate(0, -160 + bob);
  const flap = Math.sin(time * 10) * 25;
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.quadraticCurveTo(-170, -100 - flap, -190, 30);
  ctx.quadraticCurveTo(-100, 10, - 30, 40);
  fillStroke(ctx, '#6d597a', INK, 7);
  ctx.beginPath();
  ctx.moveTo(40, 0);
  ctx.quadraticCurveTo(170, -100 + flap, 190, 30);
  ctx.quadraticCurveTo(100, 10,  30, 40);
  fillStroke(ctx, '#6d597a', INK, 7);
  ellipse(ctx, 0, 0, 150,  60, '#8d99ae', INK, 8);
  ellipse(ctx, 125, -35,  70, 58, '#b5838d', INK, 7);
  eye(ctx, 145, - 50, -1, true, 1);
  ellipse(ctx, 185, -20, 12, 9, '#ff70a6', INK, 4);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(-130, -10);
  ctx.lineTo(-210, - 60);
  ctx.lineTo(-180, 25);
  ctx.closePath();
  fillStroke(ctx, '#ef476f', INK, 6);
  for (let i = -2; i <= 2; i += 1) ellipse(ctx, i * 45, 15, 18, 18, '#ffd166', INK, 4);
  ctx.restore();
}

function drawDirectorBoss(ctx, boss, time) {
  const bob = Math.sin(time * 3) * 5;
  hose(ctx, - 50, -110, -110, -20 + bob, -25, '#3a0ca3', 16);
  hose(ctx,  50, -110, 110, -20 - bob, 25, '#3a0ca3', 16);
  glove(ctx, -110, -20 + bob, CREAM, 1.2);
  glove(ctx, 110, -20 - bob, CREAM, 1.2);
  ctx.fillStyle = '#3a0ca3';
  ctx.beginPath();
  ctx.moveTo(- 60, -190);
  ctx.lineTo(- 90, 0);
  ctx.lineTo( 90, 0);
  ctx.lineTo( 60, -190);
  ctx.closePath();
  fillStroke(ctx, '#3a0ca3', INK, 7);
  ctx.fillStyle = '#f72585';
  ctx.fillRect(-12, -180, 24, 180);
  ellipse(ctx, 0, -240 + bob,  80,  80, '#2b2d42', INK, 8);
  for (let i = 0; i < 6; i += 1) {
    const angle = i * Math.PI / 3 + time * 0.4;
    ellipse(ctx, Math.cos(angle) *  50, -240 + bob + Math.sin(angle) *  50, 17, 17, '#8d99ae', INK, 4);
  }
  ellipse(ctx, 0, -240 + bob,  30,  30, '#ef476f', INK, 5);
  eye(ctx, -24, -245 + bob, 1, true, 0.8);
  eye(ctx, 24, -245 + bob, -1, true, 0.8);
  ctx.fillStyle = CREAM;
  ctx.fillRect(- 80, -310 + bob, 160, 18);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(- 80, -310 + bob, 160, 18);
}

function drawBullet(ctx, bullet) {
  ctx.save();
  ctx.translate(bullet.x, bullet.y);
  if (bullet.parryable) {
    ctx.rotate(bullet.life * 8);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4;
      const radius = i % 2 ? bullet.r * 0.55 : bullet.r * 1.35;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    fillStroke(ctx, '#ff70a6', INK, 3);
  } else {
    ctx.shadowColor = bullet.color || '#ffd166';
    ctx.shadowBlur = 16;
    ellipse(ctx, 0, 0, bullet.r, bullet.r * (bullet.explosive ? 1 : 0.72), bullet.color || '#ffd166', INK, 3);
  }
  ctx.restore();
}

function drawParticle(ctx, particle) {
  ctx.save();
  ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
  ctx.translate(particle.x, particle.y);
  ctx.rotate(particle.rotation || 0);
  ctx.fillStyle = particle.color;
  if (particle.shape === 'square') ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
  else {
    ctx.beginPath();
    ctx.arc(0, 0, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-22, -8, -20, -26, -7, -26);
  ctx.bezierCurveTo(0, -26, 0, -18, 0, -18);
  ctx.bezierCurveTo(0, -18, 0, -26, 7, -26);
  ctx.bezierCurveTo(20, -26, 22, -8, 0, 8);
  fillStroke(ctx, filled ? '#ef476f' : '#5c4938', INK, 3);
  ctx.restore();
}

export function drawHUD(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(23, 19, 33, 0.78)';
  ctx.fillRect(18, 18, 370, 104);
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 370, 104);
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = CREAM;
  ctx.fillText(`PIP ${game.players[0].id === 0 ? '' : ''}`, 34, 48);
  for (let i = 0; i < game.players[0].maxHealth; i += 1) drawHeart(ctx, 52 + i * 34,  76, i < game.players[0].health);
  ctx.font = '16px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`● ${game.coinCount}`, 210, 48);
  ctx.fillStyle = CREAM;
  ctx.fillText(game.players[0].weaponName || 'Kernschuss', 34, 108);
  ctx.fillStyle = '#3c3454';
  ctx.fillRect(34, 116, 250, 10);
  ctx.fillStyle = '#ff70a6';
  ctx.fillRect(34, 116, 250 * clamp(game.players[0].super / 100, 0, 1), 10);
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 116, 250, 10);
  if (game.players[1]) {
    ctx.fillStyle = 'rgba(23, 19, 33, 0.78)';
    ctx.fillRect(WIDTH - 300, 18, 282,  76);
    ctx.strokeStyle = CREAM;
    ctx.strokeRect(WIDTH - 300, 18, 282,  76);
    ctx.fillStyle = '#70d6ff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('POP', WIDTH - 282, 48);
    for (let i = 0; i < game.players[1].maxHealth; i += 1) drawHeart(ctx, WIDTH - 262 + i * 34,  76, i < game.players[1].health);
    ctx.fillStyle = CREAM;
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillText(game.players[1].weaponName || 'Kernschuss', WIDTH - 282, 106);
  }
  if (game.boss && game.boss.state !== 'dead') {
    const boss = game.boss;
    ctx.fillStyle = 'rgba(23, 19, 33, 0.82)';
    ctx.fillRect(WIDTH / 2 - 310, HEIGHT - 62, 620, 54);
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 3;
    ctx.strokeRect(WIDTH / 2 - 310, HEIGHT -  62, 620, 54);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(boss.name, WIDTH / 2, HEIGHT - 38);
    ctx.fillStyle = '#3c3454';
    ctx.fillRect(WIDTH / 2 - 280, HEIGHT -  30, 560, 14);
    ctx.fillStyle = boss.phase === 2 ? '#ff70a6' : '#ef476f';
    ctx.fillRect(WIDTH / 2 - 280, HEIGHT -  30, 560 * clamp(boss.health / boss.maxHealth, 0, 1), 14);
    ctx.textAlign = 'left';
  }
  if (game.message && game.message.time > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.strokeText(game.message.text, WIDTH / 2, 170);
    ctx.fillText(game.message.text, WIDTH / 2, 170);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

export function drawFilmEffects(ctx, time) {
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 150; i += 1) {
    const x = (Math.sin(i * 91.17 + time * 17) * 0.5 + 0.5) * WIDTH;
    const y = (Math.sin(i * 37.73 + time * 23) * 0.5 + 0.5) * HEIGHT;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 220, WIDTH / 2, HEIGHT / 2, 760);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(23,19,33,0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

export function drawScene(ctx, game) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  if (game.shake > 0) ctx.translate(Math.sin(game.time * 91) * game.shake, Math.cos(game.time * 73) * game.shake);
  drawBackground(ctx, game.level.theme, game.cameraX, game.time);
  ctx.save();
  ctx.translate(-game.cameraX, 0);
  for (const platform of game.platforms) drawPlatform(ctx, { ...platform, theme: game.level.theme });
  for (const coin of game.coinItems) if (!coin.collected) drawCoin(ctx, coin, game.time);
  if (game.portal) drawPortal(ctx, game.portal, game.time);
  for (const enemy of game.enemies) if (!enemy.dead) drawEnemy(ctx, enemy, game.time);
  if (game.boss && game.boss.state !== 'dead') drawBoss(ctx, game.boss, game.time);
  for (const player of game.players) if (!player.removed) drawPlayer(ctx, player, game.time);
  for (const bullet of game.bullets) drawBullet(ctx, bullet);
  for (const particle of game.particles) drawParticle(ctx, particle);
  ctx.restore();
  ctx.restore();
  drawHUD(ctx, game);
  drawFilmEffects(ctx, game.time);
}

export function drawMenuScene(ctx, time) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawBackground(ctx, 'carnival', time * 12, time);
  ctx.save();
  ctx.fillStyle = '#5c4938';
  ctx.fillRect(0, 620, WIDTH, 100);
  ctx.fillStyle = '#7fa65b';
  ctx.fillRect(0, 620, WIDTH, 18);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 620, WIDTH, 100);
  const playerA = { id: 0, x: 180, y: 500, w:  60, h: 120, facing: 1, state: 'idle', stateTime: time, invuln: 0, dashTime: 0, parryTime: 0, crouching: false, aiming: 'side' };
  const playerB = { id: 1, x: 1030, y: 500, w:  60, h: 120, facing: -1, state: 'victory', stateTime: time, invuln: 0, dashTime: 0, parryTime: 0, crouching: false, aiming: 'side' };
  drawPlayer(ctx, playerA, time);
  drawPlayer(ctx, playerB, time);
  ctx.restore();
  drawFilmEffects(ctx, time);
}
