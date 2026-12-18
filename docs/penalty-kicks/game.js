'use strict';

const canvas = document.querySelector('#field');
const ctx = canvas.getContext('2d');
const levelDisplay = document.querySelector('#level');
const livesDisplay = document.querySelector('#lives');
const goalsDisplay = document.querySelector('#goals');
const shotsDisplay = document.querySelector('#shots');
const resultDisplay = document.querySelector('#result');
const levelTiles = [...document.querySelectorAll('#levels li')];
const leftButton = document.querySelector('#left');
const rightButton = document.querySelector('#right');
const resetButton = document.querySelector('#reset');

const goal = { left: 100, right: 380, top: 59, bottom: 151, center: 240 };
const keeperBounds = { left: 126, right: 354 };
const ballStart = { x: 240, y: 246 };
const maxLives = 3;
const speeds = [
  76, 108, 144, 185, 231, 285, 350, 425, 520, 650,
  720, 790, 865, 945, 1030, 1120, 1215, 1315, 1420, 1530,
];
const maxLevel = speeds.length;
const flightDuration = 540;
const resultDuration = 1100;
const gameOverDuration = 2300;

const state = {
  phase: 'aiming',
  level: 1,
  lives: maxLives,
  keeperX: 140,
  direction: 1,
  distanceBeforeTurn: 0,
  goals: 0,
  shots: 0,
  elapsed: 0,
  walk: 0,
  shot: null,
};

function rect(context, x, y, width, height, color) {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

function polygon(context, points, color) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.fill();
}

// Original pixel-art stadium painted once at the canvas's native resolution.
const scenery = document.createElement('canvas');
scenery.width = canvas.width;
scenery.height = canvas.height;
const bg = scenery.getContext('2d');
rect(bg, 0, 0, 480, 300, '#192d45');
rect(bg, 0, 23, 480, 21, '#254a5c');
rect(bg, 0, 37, 480, 15, '#365969');

for (const x of [14, 396]) {
  rect(bg, x + 31, 12, 5, 91, '#516b80');
  rect(bg, x, 6, 70, 25, '#101d2d');
  rect(bg, x + 3, 9, 64, 19, '#78969e');
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 7; col++) {
      rect(bg, x + 5 + col * 9, 11 + row * 8, 7, 6, '#fff0b9');
      rect(bg, x + 5 + col * 9, 11 + row * 8, 3, 2, '#fffdf1');
    }
  }
}

const crowdColors = ['#ca755d', '#e8be80', '#83abb0', '#577d9b', '#e4e1c8', '#c7d9a3'];
let seed = 43;
function random() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}

for (let row = 0; row < 5; row++) {
  const y = 41 + row * 15;
  rect(bg, 0, y, 480, 15, row % 2 ? '#2c485a' : '#20374d');
  for (let x = -5; x < 480; x += 9) {
    const offset = Math.floor(random() * 4);
    const shirt = crowdColors[Math.floor(random() * crowdColors.length)];
    rect(bg, x + offset + 2, y + 2, 3, 4, random() > .4 ? '#eabf90' : '#9d684b');
    rect(bg, x + offset, y + 6, 7, 5, shirt);
    rect(bg, x + offset + 1, y + 11, 5, 2, '#192b40');
  }
  rect(bg, 0, y + 13, 480, 2, '#587989');
}
for (const x of [79, 397]) {
  rect(bg, x, 41, 8, 75, '#415b6b');
  for (let y = 44; y < 116; y += 9) rect(bg, x, y, 8, 2, '#8199a7');
}

// Advertising boards and striped grass recede towards the goal.
rect(bg, 0, 116, 480, 19, '#142538');
for (const x of [0, 96, 192, 288, 384]) {
  rect(bg, x + 2, 118, 92, 13, x % 192 ? '#386c75' : '#b85147');
  rect(bg, x + 7, 122, 13, 5, '#f7e3be');
  rect(bg, x + 24, 122, 62, 2, '#f7e3be');
  rect(bg, x + 24, 126, 47, 2, '#f7e3be');
}
rect(bg, 0, 135, 480, 165, '#2d7746');
const grassBands = [135, 151, 171, 198, 234, 280, 300];
for (let i = 0; i < grassBands.length - 1; i++) {
  rect(bg, 0, grassBands[i], 480, grassBands[i + 1] - grassBands[i], i % 2 ? '#3a8a4d' : '#2d7746');
}
polygon(bg, [[31, 151], [34, 151], [0, 258], [0, 251]], '#dce9bc');
polygon(bg, [[446, 151], [449, 151], [480, 251], [480, 258]], '#dce9bc');
rect(bg, 0, 151, 480, 3, '#dce9bc');
polygon(bg, [[130, 153], [134, 153], [90, 187], [84, 187]], '#dce9bc');
polygon(bg, [[346, 153], [350, 153], [396, 187], [390, 187]], '#dce9bc');
rect(bg, 84, 186, 312, 2, '#dce9bc');
polygon(bg, [[75, 153], [78, 153], [0, 220], [0, 216]], '#dce9bc');
polygon(bg, [[402, 153], [405, 153], [480, 216], [480, 220]], '#dce9bc');
rect(bg, 0, 218, 480, 2, '#dce9bc');
rect(bg, 237, 245, 6, 3, '#e5ebce');

function drawNet() {
  // Rear of the net is inset so the white posts read as a three-dimensional goal.
  rect(bg, 98, 58, 284, 94, '#182f3c');
  rect(bg, 108, 69, 264, 79, '#3b615d');
  for (let x = 108; x <= 372; x += 12) rect(bg, x, 69, 1, 79, '#81a28c');
  for (let y = 69; y <= 148; y += 9) rect(bg, 108, y, 264, 1, '#81a28c');
  polygon(bg, [[100, 59], [380, 59], [372, 69], [108, 69]], '#688980');
  polygon(bg, [[100, 59], [108, 69], [108, 148], [100, 151]], '#5c8274');
  polygon(bg, [[380, 59], [372, 69], [372, 148], [380, 151]], '#5c8274');
  rect(bg, 108, 147, 264, 4, '#294a40');
  for (let x = 112; x <= 368; x += 12) rect(bg, x, 61, 1, 8, '#a4baa5');
  // The middle of the net marks the boundary between the two shooting sides.
  for (let y = 72; y < 146; y += 8) rect(bg, goal.center - 1, y, 2, 4, '#d4dfb3');
}
drawNet();

function drawPosts() {
  rect(ctx, goal.left - 3, goal.top - 3, 9, goal.bottom - goal.top + 7, '#152d3a');
  rect(ctx, goal.right - 6, goal.top - 3, 9, goal.bottom - goal.top + 7, '#152d3a');
  rect(ctx, goal.left - 3, goal.top - 3, goal.right - goal.left + 6, 9, '#152d3a');
  rect(ctx, goal.left, goal.top, 5, goal.bottom - goal.top + 2, '#f5f0d6');
  rect(ctx, goal.right - 5, goal.top, 5, goal.bottom - goal.top + 2, '#f5f0d6');
  rect(ctx, goal.left, goal.top, goal.right - goal.left, 5, '#f5f0d6');
  rect(ctx, goal.left, goal.top, goal.right - goal.left, 1, '#ffffff');
  rect(ctx, goal.left + 4, goal.top + 5, 1, goal.bottom - goal.top - 3, '#a2b9b3');
  rect(ctx, goal.right - 1, goal.top + 5, 1, goal.bottom - goal.top - 3, '#a2b9b3');
}

function drawKeeper(x, catching) {
  const y = 105;
  const step = state.phase === 'aiming' ? Math.floor(state.walk / 13) % 2 : 0;
  const skin = '#d9a36f';
  const outline = '#172638';
  const gloveY = catching ? y - 1 : y + 12 + step * 2;

  rect(ctx, x - 17, 148, 34, 3, '#27483c');
  // Head, hair, face and eyes.
  rect(ctx, x - 8, y - 18, 16, 19, outline);
  rect(ctx, x - 6, y - 17, 12, 14, skin);
  rect(ctx, x - 7, y - 18, 14, 5, '#58372e');
  rect(ctx, x - 5, y - 13, 3, 4, '#794532');
  rect(ctx, x - 4, y - 10, 2, 2, outline);
  rect(ctx, x + 2, y - 10, 2, 2, outline);
  rect(ctx, x - 2, y - 5, 4, 1, '#a86a49');
  rect(ctx, x - 4, y - 2, 8, 4, skin);
  // Gold keeper jersey and outstretched arms.
  rect(ctx, x - 12, y, 24, 24, outline);
  rect(ctx, x - 10, y + 1, 20, 21, '#e9ac38');
  rect(ctx, x - 10, y + 1, 20, 5, '#ffdb73');
  rect(ctx, x - 3, y + 5, 6, 3, '#a66b28');
  rect(ctx, x + 5, y + 8, 3, 3, '#f8e8bc');
  for (const side of [-1, 1]) {
    polygon(ctx, [[x + side * 8, y + 1], [x + side * 13, y + 1], [x + side * 24, gloveY], [x + side * 19, gloveY + 6], [x + side * 10, y + 13]], outline);
    polygon(ctx, [[x + side * 10, y + 3], [x + side * 13, y + 3], [x + side * 21, gloveY + 1], [x + side * 18, gloveY + 4], [x + side * 10, y + 10]], '#e9ac38');
    rect(ctx, x + side * 23 - 4, gloveY - 2, 8, 8, outline);
    rect(ctx, x + side * 23 - 3, gloveY - 1, 6, 6, '#f5f0d9');
  }
  // Shorts, striped socks and shuffling boots.
  rect(ctx, x - 10, y + 22, 20, 10, outline);
  rect(ctx, x - 8, y + 23, 16, 7, '#415b79');
  for (const side of [-1, 1]) {
    const legX = x + side * (step ? 8 : 11);
    polygon(ctx, [[x + side * 3, y + 30], [x + side * 8, y + 30], [legX + side * 3, y + 40], [legX - side * 3, y + 40]], outline);
    rect(ctx, legX - 2, y + 34, 4, 6, '#eacb62');
    rect(ctx, legX - 4, y + 40, 9, 4, outline);
  }
}

function drawKicker(kicking) {
  const x = kicking ? 215 : 210;
  const y = 215;
  const outline = '#14283b';
  rect(ctx, x - 15, y + 49, 37, 4, '#23623c');
  rect(ctx, x - 8, y - 16, 18, 18, outline);
  rect(ctx, x - 6, y - 14, 14, 14, '#b87950');
  rect(ctx, x - 7, y - 17, 16, 7, '#4f342b');
  rect(ctx, x - 5, y - 11, 12, 6, '#683f31');
  rect(ctx, x - 3, y - 1, 8, 4, '#b87950');
  rect(ctx, x - 14, y + 2, 30, 24, outline);
  rect(ctx, x - 12, y + 4, 26, 20, '#d75048');
  rect(ctx, x - 12, y + 4, 26, 5, '#f17a5d');
  for (const side of [-1, 1]) {
    rect(ctx, x + side * 13 - 3, y + 7, 7, 16, outline);
    rect(ctx, x + side * 13 - 2, y + 9, 5, 6, '#f17a5d');
    rect(ctx, x + side * 13 - 2, y + 15, 5, 7, '#d19965');
  }
  // Number 9 on the player's back.
  rect(ctx, x - 3, y + 11, 9, 2, '#fff4df');
  rect(ctx, x - 3, y + 13, 2, 4, '#fff4df');
  rect(ctx, x - 3, y + 17, 9, 2, '#fff4df');
  rect(ctx, x + 4, y + 13, 2, 9, '#fff4df');
  rect(ctx, x - 9, y + 25, 20, 11, outline);
  rect(ctx, x - 7, y + 26, 16, 8, '#f0ead7');
  rect(ctx, x - 9, y + 35, 8, 13, outline);
  rect(ctx, x - 7, y + 36, 5, 9, '#d75048');
  rect(ctx, x - 10, y + 46, 10, 4, outline);
  if (kicking) {
    polygon(ctx, [[x + 2, y + 31], [x + 8, y + 32], [x + 25, y + 19], [x + 29, y + 23], [x + 12, y + 40], [x + 5, y + 40]], outline);
    polygon(ctx, [[x + 5, y + 33], [x + 9, y + 34], [x + 24, y + 22], [x + 26, y + 24], [x + 11, y + 37]], '#d75048');
    rect(ctx, x + 23, y + 18, 9, 5, outline);
  } else {
    rect(ctx, x + 3, y + 35, 8, 13, outline);
    rect(ctx, x + 5, y + 36, 5, 9, '#d75048');
    rect(ctx, x + 3, y + 46, 11, 4, outline);
  }
}

function drawBall(x, y, size) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(size / 12, size / 12);
  polygon(ctx, [[-3, -6], [3, -6], [6, -3], [6, 3], [3, 6], [-3, 6], [-6, 3], [-6, -3]], '#142638');
  polygon(ctx, [[-2, -5], [2, -5], [5, -2], [5, 2], [2, 5], [-2, 5], [-5, 2], [-5, -2]], '#fff5df');
  rect(ctx, -2, -2, 4, 4, '#243a4a');
  rect(ctx, -5, -3, 2, 2, '#243a4a');
  rect(ctx, 3, 2, 2, 2, '#243a4a');
  ctx.restore();
}

function render() {
  ctx.drawImage(scenery, 0, 0);
  drawKeeper(state.keeperX, state.shot?.saved && state.phase !== 'aiming');
  drawPosts();
  drawKicker(state.phase === 'flight');

  if (state.phase === 'aiming') {
    rect(ctx, ballStart.x - 6, ballStart.y + 6, 12, 3, '#22573b');
    drawBall(ballStart.x, ballStart.y, 12);
  } else if (state.phase === 'flight') {
    const t = Math.min(1, state.elapsed / flightDuration);
    const x = ballStart.x + (state.shot.targetX - ballStart.x) * t;
    const y = ballStart.y + (108 - ballStart.y) * t - Math.sin(Math.PI * t) * 25;
    drawBall(x, y, 12 - t * 4);
  } else if (state.shot) {
    drawBall(state.shot.targetX, state.shot.saved ? 108 : 139, 8);
  }
}

function updateScoreboard() {
  levelDisplay.textContent = `${state.level} / ${maxLevel}`;
  livesDisplay.textContent = state.lives;
  goalsDisplay.textContent = state.goals;
  shotsDisplay.textContent = state.shots;
  for (const [index, tile] of levelTiles.entries()) {
    const completed = index < state.goals;
    tile.classList.toggle('complete', completed);
    tile.setAttribute('aria-label', `Level ${index + 1}${completed ? ', completed' : ''}`);
    if (index === state.level - 1 && !completed) tile.setAttribute('aria-current', 'step');
    else tile.removeAttribute('aria-current');
  }
}

function setShootingAvailable(available) {
  for (const button of [leftButton, rightButton]) {
    if (available) button.removeAttribute('aria-disabled');
    else button.setAttribute('aria-disabled', 'true');
  }
}

function shoot(side) {
  if (state.phase !== 'aiming') return;
  const keeperSide = state.keeperX < goal.center ? 'left' : 'right';
  state.shot = {
    saved: keeperSide === side,
    targetX: side === 'left' ? 145 : 335,
    keeperStart: state.keeperX,
  };
  state.phase = 'flight';
  state.elapsed = 0;
  state.shots++;
  setShootingAvailable(false);
  updateScoreboard();
}

function showResult(title, note, good) {
  resultDisplay.className = `result ${good ? 'good' : 'saved'}`;
  const detail = document.createElement('small');
  detail.textContent = note;
  resultDisplay.replaceChildren(title, detail);
}

function finishShot() {
  if (state.shot.saved) {
    state.lives--;
    if (state.lives === 0) {
      showResult('GAME OVER!', 'Restarting at level 1…', false);
    } else {
      showResult('SAVED!', `${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left`, false);
    }
  } else {
    state.goals++;
    if (state.goals === maxLevel) {
      state.phase = 'won';
      showResult('YOU WIN!', `All ${maxLevel} levels cleared in ${state.shots} shots`, true);
      updateScoreboard();
      return;
    }
    showResult('GOAL!', `Level ${state.level + 1} up next`, true);
  }
  state.phase = 'result';
  state.elapsed = 0;
  updateScoreboard();
}

function nextShot() {
  state.level = state.goals + 1;
  state.phase = 'aiming';
  state.elapsed = 0;
  state.shot = null;
  state.keeperX = keeperBounds.left + Math.random() * (keeperBounds.right - keeperBounds.left);
  state.direction = Math.random() < .5 ? -1 : 1;
  state.distanceBeforeTurn = randomRunDistance();
  state.walk = 0;
  resultDisplay.textContent = '';
  setShootingAvailable(true);
  updateScoreboard();
}

function restart() {
  Object.assign(state, { lives: maxLives, goals: 0, shots: 0 });
  nextShot();
  render();
}

// A new random run after every turn lets the keeper reverse before reaching a post.
function randomRunDistance() {
  return 72 + Math.random() * 240;
}

function moveKeeper(dt) {
  let remaining = speeds[state.level - 1] * dt / 1000;
  state.walk += remaining;

  while (remaining > 0) {
    const distanceToPost = state.direction === 1
      ? keeperBounds.right - state.keeperX
      : state.keeperX - keeperBounds.left;
    const distanceToTurn = Math.min(distanceToPost, state.distanceBeforeTurn);
    const step = Math.min(remaining, distanceToTurn);

    state.keeperX += state.direction * step;
    state.distanceBeforeTurn -= step;
    remaining -= step;

    if (step === distanceToTurn) {
      state.direction *= -1;
      state.distanceBeforeTurn = randomRunDistance();
    }
  }
}

let previousTime;
function frame(time) {
  const dt = previousTime === undefined ? 0 : Math.min(time - previousTime, 50);
  previousTime = time;
  if (state.phase === 'aiming') {
    moveKeeper(dt);
  } else if (state.phase === 'flight') {
    state.elapsed += dt;
    if (state.shot.saved) {
      const t = Math.min(1, state.elapsed / flightDuration);
      state.keeperX = state.shot.keeperStart + (state.shot.targetX - state.shot.keeperStart) * t;
    }
    if (state.elapsed >= flightDuration) finishShot();
  } else if (state.phase === 'result') {
    state.elapsed += dt;
    if (state.lives === 0) {
      if (state.elapsed >= gameOverDuration) restart();
    } else if (state.elapsed >= resultDuration) {
      nextShot();
    }
  }
  render();
  requestAnimationFrame(frame);
}

leftButton.addEventListener('click', () => shoot('left'));
rightButton.addEventListener('click', () => shoot('right'));
resetButton.addEventListener('click', restart);
document.addEventListener('keydown', (event) => {
  if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (!event.repeat) shoot(event.key === 'ArrowLeft' ? 'left' : 'right');
});

nextShot();
render();
requestAnimationFrame(frame);
