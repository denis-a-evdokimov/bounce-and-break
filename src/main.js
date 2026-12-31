// Input and drawing. The rules are in game.js.
import { BALL, BOARD, PADDLE, createGame, pause, restart, resume, serve, update } from './game.js';

const STATE_TEXT = {
  ready: 'Ready: serve to start',
  playing: 'Playing',
  paused: 'Paused: select Resume',
  won: 'Board cleared',
  lost: 'No lives left',
};

const game = createGame();
const keys = { left: false, right: false };
const touches = { left: false, right: false };

const canvas = document.getElementById('board');
const context = canvas.getContext('2d');
const stateText = document.getElementById('state');
const livesText = document.getElementById('lives');
const pointsText = document.getElementById('points');
const pauseButton = document.getElementById('pause');

const SCALE = 2;
canvas.width = BOARD.width * SCALE;
canvas.height = BOARD.height * SCALE;
context.scale(SCALE, SCALE);

function releaseInput() {
  keys.left = keys.right = touches.left = touches.right = false;
}

function pauseGame() {
  pause(game);
  releaseInput();
}

const actions = {
  serve: () => serve(game),
  pause: () => (game.status === 'paused' ? resume(game) : pauseGame()),
  restart: () => {
    restart(game);
    releaseInput();
  },
};

function act(name) {
  actions[name]();
  show();
}

for (const name of Object.keys(actions)) {
  document.getElementById(name).addEventListener('click', () => act(name));
}

for (const side of ['left', 'right']) {
  const button = document.getElementById(side);
  button.addEventListener('pointerdown', (event) => {
    button.setPointerCapture(event.pointerId);
    touches[side] = true;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => {
      touches[side] = false;
    });
  }
}

for (const button of document.querySelectorAll('button')) {
  // A clicked button must not keep focus, or Space would press it again.
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('contextmenu', (event) => event.preventDefault());
}

const KEY_SIDES = { ArrowLeft: 'left', ArrowRight: 'right' };
const KEY_ACTIONS = { Space: 'serve', KeyP: 'pause', KeyR: 'restart' };

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const side = KEY_SIDES[event.code];
  const action = KEY_ACTIONS[event.code];
  if (!side && !action) return;
  event.preventDefault();
  if (side) keys[side] = true;
  else if (!event.repeat) act(action);
});

window.addEventListener('keyup', (event) => {
  // Space only serves. Some browsers press a focused button on keyup; Enter still presses it.
  if (event.code === 'Space') event.preventDefault();
  const side = KEY_SIDES[event.code];
  if (side) keys[side] = false;
});

window.addEventListener('blur', releaseInput);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  pauseGame();
  show();
});

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function show() {
  setText(stateText, STATE_TEXT[game.status]);
  setText(livesText, String(game.lives));
  setText(pointsText, String(game.points));
  setText(pauseButton, game.status === 'paused' ? 'Resume' : 'Pause');
  draw();
}

function draw() {
  context.fillStyle = '#000';
  context.fillRect(0, 0, BOARD.width, BOARD.height);
  // The open bottom shows where the ball can leave the board.
  context.strokeStyle = '#aaa';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(1, BOARD.height);
  context.lineTo(1, 1);
  context.lineTo(BOARD.width - 1, 1);
  context.lineTo(BOARD.width - 1, BOARD.height);
  context.stroke();

  context.fillStyle = '#ffb347';
  for (const brick of game.bricks) context.fillRect(brick.x, brick.y, brick.width, brick.height);
  if (game.lastBrickMarked) game.bricks.forEach(drawMark);
  context.fillStyle = '#7fd4ff';
  context.fillRect(game.paddleX - PADDLE.width / 2, PADDLE.y, PADDLE.width, PADDLE.height);
  context.fillStyle = '#fff';
  context.beginPath();
  context.arc(game.ball.x, game.ball.y, BALL.radius, 0, 2 * Math.PI);
  context.fill();
}

// A black X: the shape and the dark-on-light contrast show the first hit without color.
function drawMark({ x, y, width, height }) {
  const inset = 2;
  context.strokeStyle = '#000';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x + inset, y + inset);
  context.lineTo(x + width - inset, y + height - inset);
  context.moveTo(x + width - inset, y + inset);
  context.lineTo(x + inset, y + height - inset);
  context.stroke();
}

let previous = null;
function frame(now) {
  // A long gap between frames must not make the ball jump.
  const seconds = previous === null ? 0 : Math.min((now - previous) / 1000, 0.05);
  previous = now;
  update(game, seconds, { left: keys.left || touches.left, right: keys.right || touches.right });
  show();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
