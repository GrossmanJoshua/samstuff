'use strict';

const canvas = document.querySelector('#field');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.querySelector('#score');
const madeDisplay = document.querySelector('#made');
const streakDisplay = document.querySelector('#streak');
const missesDisplay = document.querySelector('#misses');
const windDisplay = document.querySelector('#wind');
const resultDisplay = document.querySelector('#result');
const kickButton = document.querySelector('#kick');
const kickLabel = document.querySelector('#kick-label');
const stepDisplay = document.querySelector('#step');
const hintDisplay = document.querySelector('#hint');
const resetButton = document.querySelector('#reset');

const goal = { left: 166, right: 314, crossbar: 114, targetY: 82 };
const aimBounds = { left: 78, right: 402, top: 30, bottom: 198 };
const ballStart = { x: 240, y: 246 };
const flightDuration = 900;
const doinkDuration = 650;
const resultDuration = 1250;
const maxMisses = 3;
const windDriftPerMph = 2.5;
const state = {
  phase: 'aiming',
  aim: 100,
  direction: 1,
  aimY: goal.targetY,
  verticalDirection: 1,
  made: 0,
  attempts: 0,
  streak: 0,
  elapsed: 0,
  hitPost: null,
  wind: { direction: 1, speed: 5 },
  landingX: ballStart.x,
};

let audioContext;
let cheerLoading;
let cheerSource;
let cheerRequest = 0;

// "Crowd Cheer" by FoolBoyMedia (CC0 1.0), trimmed and faded for the game.
// https://freesound.org/people/FoolBoyMedia/sounds/397434/
const cheerBytes = fetch('./crowd-cheer.mp3')
  .then(response => response.ok ? response.arrayBuffer() : null)
  .catch(() => null);

function unlockAudio() {
  // Browsers require a player interaction before sound can start.
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audioContext ??= new Audio();
    if (audioContext.state !== 'running') audioContext.resume().catch(() => {});
    cheerLoading ??= cheerBytes
      .then(bytes => bytes ? audioContext.decodeAudioData(bytes) : null)
      .catch(() => null);
  } catch {
    // Audio is optional if the browser cannot provide it.
  }
}

async function playCheer() {
  const request = ++cheerRequest;
  const buffer = await cheerLoading;
  if (!buffer || request !== cheerRequest || state.phase !== 'result' || audioContext?.state !== 'running') return;
  if (cheerSource) cheerSource.stop();
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.onended = () => {
    source.disconnect();
    if (cheerSource === source) cheerSource = null;
  };
  cheerSource = source;
  source.start();
}

function playDoink() {
  if (audioContext?.state !== 'running') return;
  const now = audioContext.currentTime;
  // Two short ringing tones give the impact a metallic sound.
  for (const frequency of [540, 1280]) {
    const tone = audioContext.createOscillator();
    const gain = audioContext.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(.12, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + .23);
    tone.connect(gain);
    gain.connect(audioContext.destination);
    tone.start(now);
    tone.stop(now + .23);
  }
}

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

// The scenery is painted once at the game's native pixel resolution.
const scenery = document.createElement('canvas');
scenery.width = canvas.width;
scenery.height = canvas.height;
const bg = scenery.getContext('2d');
rect(bg, 0, 0, 480, 300, '#172943');
rect(bg, 0, 29, 480, 12, '#233d58');
rect(bg, 0, 41, 480, 18, '#2b465f');

// Stadium lights and their towers.
for (const x of [20, 412]) {
  rect(bg, x + 24, 12, 5, 74, '#5a7285');
  rect(bg, x, 9, 48, 24, '#0b1728');
  rect(bg, x + 3, 12, 42, 18, '#8da6b3');
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      rect(bg, x + 5 + col * 8, 14 + row * 8, 6, 6, '#fff2bd');
      rect(bg, x + 5 + col * 8, 14 + row * 8, 2, 2, '#ffffff');
    }
  }
}

// Repeating bands of seats with an original, deterministic pixel crowd.
const crowdColors = ['#e5c28e', '#ce665d', '#a1b9cd', '#497f9d', '#e6e7d2', '#586e82', '#c58b45'];
let seed = 17;
function random() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}
for (let row = 0; row < 5; row++) {
  const y = 43 + row * 15;
  rect(bg, 0, y, 480, 15, row % 2 ? '#24384c' : '#1b2b40');
  for (let x = -4; x < 480; x += 9) {
    const offset = Math.floor(random() * 4);
    const shirt = crowdColors[Math.floor(random() * crowdColors.length)];
    rect(bg, x + offset + 2, y + 2, 3, 3, random() > .4 ? '#efc58f' : '#9b6444');
    rect(bg, x + offset, y + 6, 7, 5, shirt);
    rect(bg, x + offset + 1, y + 10, 5, 2, '#17263a');
  }
  rect(bg, 0, y + 13, 480, 2, '#7291a0');
}
for (const x of [96, 236, 376]) {
  rect(bg, x, 43, 8, 75, '#334a60');
  for (let y = 47; y < 118; y += 9) rect(bg, x, y, 8, 2, '#7893a4');
}
rect(bg, 0, 118, 480, 17, '#202e45');
rect(bg, 0, 119, 480, 2, '#ebd493');
rect(bg, 0, 131, 480, 4, '#101d30');

// End zone, perspective turf stripes, sidelines and yard markings.
rect(bg, 0, 135, 480, 165, '#236444');
polygon(bg, [[85, 135], [395, 135], [435, 151], [45, 151]], '#315583');
rect(bg, 49, 150, 382, 2, '#f0efd9');
const yardBands = [152, 166, 185, 211, 247, 300];
for (let i = 0; i < yardBands.length - 1; i++) {
  const y = yardBands[i];
  rect(bg, 0, y, 480, yardBands[i + 1] - y, i % 2 ? '#317a4b' : '#286c43');
  rect(bg, 0, y, 480, i > 2 ? 2 : 1, '#afc9a4');
}
polygon(bg, [[83, 135], [87, 135], [0, 209], [0, 204]], '#e9ebd4');
polygon(bg, [[393, 135], [397, 135], [480, 204], [480, 209]], '#e9ebd4');
for (let y = 156; y < 300; y += Math.max(6, Math.floor((y - 130) / 5))) {
  const spread = 26 + (y - 135) * .36;
  const width = y > 221 ? 14 : 8;
  rect(bg, 240 - spread - width, y, width, y > 221 ? 2 : 1, '#ccdbc0');
  rect(bg, 240 + spread, y, width, y > 221 ? 2 : 1, '#ccdbc0');
}

function drawGoal() {
  // A dark edge keeps the yellow metal visible against the crowd.
  rect(ctx, 235, 110, 10, 43, '#142137');
  rect(ctx, 238, 113, 5, 38, '#e7ab38');
  rect(ctx, 233, 138, 14, 15, '#253d67');
  rect(ctx, 235, 139, 4, 13, '#5377a5');
  rect(ctx, goal.left - 3, 32, 8, 86, '#172235');
  rect(ctx, goal.right - 4, 32, 8, 86, '#172235');
  rect(ctx, goal.left - 2, goal.crossbar - 2, goal.right - goal.left + 5, 8, '#172235');
  rect(ctx, goal.left, 33, 4, 82, '#ffd25c');
  rect(ctx, goal.right - 2, 33, 4, 82, '#ffd25c');
  rect(ctx, goal.left, goal.crossbar, goal.right - goal.left + 2, 4, '#ffd25c');
  rect(ctx, goal.left, 33, 1, 81, '#fff1aa');
  rect(ctx, goal.right - 2, 33, 1, 81, '#fff1aa');
}

function drawWindFlags(time) {
  const { direction, speed } = state.wind;
  const length = 12 + speed * .6;
  const droop = 9 - speed * .3;
  for (const x of [goal.left + 2, goal.right]) {
    const wave = Math.sin(time * (.006 + speed * .0004) + x) * 2;
    const tipX = x + direction * length;
    const tipY = 19 + droop + wave;
    rect(ctx, x - 1, 16, 3, 18, '#fff1aa');
    polygon(ctx, [[x, 16], [tipX, tipY - 3], [tipX, tipY + 7], [x, 27]], '#a84220');
    polygon(ctx, [[x, 17], [tipX, tipY - 2], [tipX, tipY + 4], [x, 24]], '#ff8a30');
  }
}

function drawKicker(kicking) {
  const x = kicking ? 215 : 207;
  const y = 220;
  // Rear-facing helmet, shoulder pads, jersey and cleats.
  rect(ctx, x - 15, y + 39, 38, 5, '#205139');
  rect(ctx, x - 9, y - 21, 21, 19, '#101c2d');
  rect(ctx, x - 6, y - 24, 15, 4, '#101c2d');
  rect(ctx, x - 7, y - 20, 17, 14, '#dae5e7');
  rect(ctx, x - 4, y - 23, 11, 4, '#f2f4e6');
  rect(ctx, x - 1, y - 23, 5, 16, '#d45245');
  rect(ctx, x + 2, y - 23, 1, 16, '#ff9f71');
  rect(ctx, x - 6, y - 7, 16, 5, '#637c8e');
  rect(ctx, x - 13, y - 3, 29, 23, '#101c2d');
  rect(ctx, x - 15, y, 5, 12, '#101c2d');
  rect(ctx, x + 14, y, 5, 12, '#101c2d');
  rect(ctx, x - 12, y, 27, 8, '#d95842');
  rect(ctx, x - 8, y + 7, 19, 12, '#b73736');
  rect(ctx, x - 10, y, 4, 7, '#f68858');
  rect(ctx, x + 11, y, 4, 7, '#f68858');
  rect(ctx, x - 15, y + 11, 6, 9, '#d6a079');
  rect(ctx, x + 13, y + 11, 6, 9, '#d6a079');
  rect(ctx, x - 14, y + 19, 5, 3, '#e4e9e3');
  rect(ctx, x + 14, y + 19, 5, 3, '#e4e9e3');
  // Number 7 on the back of the jersey.
  rect(ctx, x - 2, y + 6, 8, 2, '#fff2d6');
  rect(ctx, x + 3, y + 8, 2, 3, '#fff2d6');
  rect(ctx, x + 1, y + 11, 2, 5, '#fff2d6');
  rect(ctx, x - 9, y + 19, 20, 11, '#152238');
  rect(ctx, x - 7, y + 20, 16, 9, '#e4e3cb');
  rect(ctx, x - 9, y + 28, 8, 13, '#182538');
  rect(ctx, x - 7, y + 29, 5, 8, '#b9c7cb');
  rect(ctx, x - 10, y + 38, 10, 4, '#101c2d');
  if (kicking) {
    polygon(ctx, [[x + 2, y + 24], [x + 9, y + 25], [x + 25, y + 12], [x + 29, y + 15], [x + 13, y + 33], [x + 6, y + 34]], '#182538');
    polygon(ctx, [[x + 5, y + 25], [x + 9, y + 27], [x + 24, y + 15], [x + 26, y + 17], [x + 12, y + 30]], '#e4e3cb');
    rect(ctx, x + 23, y + 11, 8, 5, '#101c2d');
  } else {
    rect(ctx, x + 3, y + 28, 8, 13, '#182538');
    rect(ctx, x + 5, y + 29, 5, 8, '#b9c7cb');
    rect(ctx, x + 3, y + 38, 11, 4, '#101c2d');
  }
}

function drawBall(x, y, size, rotation) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rotation);
  const w = size;
  const h = size * 1.5;
  polygon(ctx, [[0, -h / 2], [w / 2, -h / 4], [w / 2, h / 4], [0, h / 2], [-w / 2, h / 4], [-w / 2, -h / 4]], '#3c2421');
  rect(ctx, -w / 2 + 1, -h / 4, w - 2, h / 2, '#af5933');
  rect(ctx, -1, -h / 4, 2, h / 2, '#fff1cd');
  ctx.restore();
}

function drawDot() {
  const x = Math.round(state.aim);
  const y = Math.round(state.aimY);
  // High-contrast pixel cursor with a white center.
  rect(ctx, x - 5, y - 8, 10, 16, '#101c2d');
  rect(ctx, x - 8, y - 5, 16, 10, '#101c2d');
  rect(ctx, x - 4, y - 6, 8, 12, '#ff713d');
  rect(ctx, x - 6, y - 4, 12, 8, '#ff713d');
  rect(ctx, x - 3, y - 3, 6, 6, '#fff8df');
}

function hitGoalpost(x, y) {
  // Check the ball at the goal line against the visible metal.
  const radius = 3;
  for (const postX of [goal.left + 2, goal.right]) {
    const dx = Math.max(Math.abs(x - postX) - 2, 0);
    const dy = Math.max(33 - y, y - (goal.crossbar + 1), 0);
    if (Math.hypot(dx, dy) <= radius) {
      const sideways = Math.sign(x - postX) || (postX < ballStart.x ? -1 : 1);
      return { x: postX, y, sideways };
    }
  }
  const barY = goal.crossbar + 2;
  const dx = Math.max(goal.left - x, x - (goal.right + 2), 0);
  const dy = Math.max(Math.abs(y - barY) - 2, 0);
  if (Math.hypot(dx, dy) <= radius) {
    return { x, y: barY, sideways: 0 };
  }
  return null;
}

function render(time = performance.now()) {
  ctx.drawImage(scenery, 0, 0);
  drawGoal();
  drawWindFlags(time);
  const preparing = state.phase === 'aiming' || state.phase === 'height';
  drawKicker(!preparing);
  if (preparing) {
    drawDot();
    rect(ctx, ballStart.x - 6, ballStart.y + 7, 12, 3, '#205139');
    drawBall(ballStart.x, ballStart.y, 10, -.22);
  } else if (state.phase === 'flight') {
    const t = Math.min(state.elapsed / flightDuration, 1);
    const windDrift = state.landingX - state.aim;
    const x = ballStart.x + (state.aim - ballStart.x) * t + windDrift * t * t;
    const y = ballStart.y + (state.aimY - ballStart.y) * t - Math.sin(Math.PI * t) * 53;
    drawBall(x, y, 10 - t * 6, t * Math.PI * 5);
  } else if (state.phase === 'doink') {
    const t = Math.min(state.elapsed / doinkDuration, 1);
    const { x: impactX, y: impactY, sideways } = state.hitPost;
    const verticalBounce = sideways === 0 ? 24 : -24;
    const x = state.landingX + sideways * 52 * t;
    const y = state.aimY + verticalBounce * t + 85 * t * t;
    drawBall(x, y, 4 + 3 * t, Math.PI * (5 + (sideways || -1) * 4 * t));
    if (state.elapsed < 140) {
      rect(ctx, impactX - 1, impactY - 9, 2, 4, '#fff4b1');
      rect(ctx, impactX - 9, impactY - 1, 4, 2, '#fff4b1');
      rect(ctx, impactX + 6, impactY - 1, 4, 2, '#fff4b1');
    }
  }
}

function updateScoreboard() {
  scoreDisplay.textContent = String(state.made * 3).padStart(2, '0');
  madeDisplay.textContent = `${state.made} / ${state.attempts}`;
  streakDisplay.textContent = state.streak;
  missesDisplay.textContent = `${state.attempts - state.made} / ${maxMisses}`;
}

function kick() {
  if (state.phase === 'aiming') {
    unlockAudio();
    state.phase = 'height';
    state.aimY = aimBounds.top + Math.random() * (aimBounds.bottom - aimBounds.top);
    state.verticalDirection = Math.random() < .5 ? -1 : 1;
    stepDisplay.textContent = '2. Set your height';
    hintDisplay.textContent = 'Kick when the dot is above the yellow crossbar.';
    kickLabel.textContent = 'KICK';
    return;
  }
  if (state.phase !== 'height') return;
  unlockAudio();
  state.phase = 'flight';
  state.elapsed = 0;
  state.landingX = state.aim + state.wind.direction * state.wind.speed * windDriftPerMph;
  state.hitPost = hitGoalpost(state.landingX, state.aimY);
  kickButton.setAttribute('aria-disabled', 'true');
  resultDisplay.textContent = '';
}

function finishKick() {
  const betweenUprights = state.landingX > goal.left + 4 && state.landingX < goal.right - 4;
  const aboveCrossbar = state.aimY < goal.crossbar;
  const good = state.hitPost === null && betweenUprights && aboveCrossbar;
  state.attempts++;
  if (good) {
    state.made++;
    state.streak++;
    playCheer();
  } else {
    state.streak = 0;
  }
  updateScoreboard();
  resultDisplay.className = `result ${good ? 'good' : 'missed'}`;
  let missReason = 'TOO LOW';
  if (state.hitPost !== null) missReason = 'DOINK';
  else if (!betweenUprights) missReason = state.landingX < ballStart.x ? 'WIDE LEFT' : 'WIDE RIGHT';
  resultDisplay.textContent = good ? 'IT’S GOOD! +3' : `NO GOOD! ${missReason}`;
  if (state.attempts - state.made >= maxMisses) {
    state.phase = 'gameover';
    resultDisplay.textContent = 'GAME OVER!';
    stepDisplay.textContent = `Three misses — ${missReason.toLowerCase()}.`;
    hintDisplay.textContent = 'Restart to play again.';
    kickButton.hidden = true;
    resetButton.classList.add('play-again');
    if (document.activeElement === kickButton) resetButton.focus({ preventScroll: true });
    return;
  }
  state.phase = 'result';
  state.elapsed = 0;
}

function nextKick() {
  state.phase = 'aiming';
  state.elapsed = 0;
  state.hitPost = null;
  state.aimY = goal.targetY;
  state.wind.direction = Math.random() < .5 ? -1 : 1;
  state.wind.speed = 5 + Math.floor(Math.random() * 21);
  const blowingLeft = state.wind.direction < 0;
  windDisplay.textContent = `${state.wind.speed} MPH ${blowingLeft ? '← LEFT' : 'RIGHT →'}`;
  resultDisplay.textContent = '';
  stepDisplay.textContent = '1. Set your aim';
  hintDisplay.textContent = `Aim a little ${blowingLeft ? 'right' : 'left'} to allow for wind drift.`;
  kickLabel.textContent = 'SET AIM';
  kickButton.hidden = false;
  resetButton.classList.remove('play-again');
  kickButton.removeAttribute('aria-disabled');
}

function restart() {
  cheerRequest++;
  if (cheerSource) {
    cheerSource.stop();
    cheerSource = null;
  }
  Object.assign(state, { aim: 100, direction: 1, made: 0, attempts: 0, streak: 0 });
  nextKick();
  updateScoreboard();
  render();
  kickButton.focus({ preventScroll: true });
}

let previousTime;
function frame(time) {
  const dt = previousTime === undefined ? 0 : Math.min(time - previousTime, 50);
  previousTime = time;
  if (state.phase === 'aiming') {
    const speed = Math.min(220 + state.made * 18, 580);
    state.aim += state.direction * speed * dt / 1000;
    if (state.aim >= aimBounds.right || state.aim <= aimBounds.left) {
      state.aim = Math.max(aimBounds.left, Math.min(aimBounds.right, state.aim));
      state.direction *= -1;
    }
  } else if (state.phase === 'height') {
    const speed = Math.min(156 + state.made * 12, 420);
    state.aimY += state.verticalDirection * speed * dt / 1000;
    if (state.aimY <= aimBounds.top || state.aimY >= aimBounds.bottom) {
      state.aimY = Math.max(aimBounds.top, Math.min(aimBounds.bottom, state.aimY));
      state.verticalDirection *= -1;
    }
  } else if (state.phase !== 'gameover') {
    state.elapsed += dt;
    if (state.phase === 'flight' && state.elapsed >= flightDuration) {
      if (state.hitPost === null) {
        finishKick();
      } else {
        state.phase = 'doink';
        state.elapsed -= flightDuration;
        playDoink();
      }
    } else if (state.phase === 'doink' && state.elapsed >= doinkDuration) finishKick();
    else if (state.phase === 'result' && state.elapsed >= resultDuration) nextKick();
  }
  render(time);
  requestAnimationFrame(frame);
}

kickButton.addEventListener('click', kick);
resetButton.addEventListener('click', restart);
document.addEventListener('keydown', (event) => {
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.target === resetButton || event.target.closest('a')) return;
  event.preventDefault();
  if (!event.repeat) kick();
});

nextKick();
render();
requestAnimationFrame(frame);
