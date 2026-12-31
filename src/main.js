// Input and drawing. The rules are in game.js.
import { BALL, BOARD, PADDLE, ROWS, createGame, pause, restart, resume, serve, update } from './game.js';
import { checkNote, noteFromFragment, noteToFragment, trimNote } from './message.js';

const STATE_TEXT = {
  ready: 'Ready: serve to start',
  playing: 'Playing',
  paused: 'Paused: select Resume',
  won: 'Board cleared',
  lost: 'No lives left',
};

const NOTE_ERRORS = {
  empty: 'Write a note first.',
  'too-long': 'Too long. Use 48 characters or fewer.',
  characters: 'Use one line of letters, numbers, punctuation or simple emoji. Some joined emoji do not work.',
};

const game = createGame();
// The note of the opened link. It stays in page memory and reaches the page text only on reveal.
let note = null;
let shownStatus = game.status;
// Changes when a copy result is no longer wanted.
let copyAttempt = 0;
// Settles when the last clipboard write ends.
let lastWrite = null;
const keys = { left: false, right: false };
const touches = { left: false, right: false };

const canvas = document.getElementById('board');
const context = canvas.getContext('2d');
const stateText = document.getElementById('state');
const livesText = document.getElementById('lives');
const pointsText = document.getElementById('points');
const pauseButton = document.getElementById('pause');
const serveButton = document.getElementById('serve');
const restartButton = document.getElementById('restart');
const noteButton = document.getElementById('note-button');
const teaserCard = document.getElementById('teaser');
const lostCard = document.getElementById('lost');
const revealCard = document.getElementById('reveal');
const composeCard = document.getElementById('compose');
const cards = [teaserCard, lostCard, revealCard, composeCard];
const noteText = document.getElementById('note-text');
const draft = document.getElementById('draft');
const countText = document.getElementById('count');
const draftError = document.getElementById('draft-error');
const copyStatus = document.getElementById('copy-status');
const fallback = document.getElementById('fallback');
const linkBox = document.getElementById('link');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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

function openCard(card) {
  releaseInput();
  for (const other of cards) if (other.open) other.close();
  card.showModal();
}

function showNote() {
  // A round that has not started cannot move, so it needs no Resume after reading.
  if (game.status === 'playing') pauseGame();
  noteText.textContent = note;
  openCard(revealCard);
  show();
}

function clearCopyResult() {
  copyAttempt++;
  draftError.textContent = copyStatus.textContent = linkBox.value = '';
  draft.removeAttribute('aria-invalid');
  fallback.hidden = true;
}

function showCount() {
  countText.textContent = String([...trimNote(draft.value)].length);
}

function openCompose() {
  pauseGame();
  clearCopyResult();
  showCount();
  openCard(composeCard);
  show();
}

async function copyLink() {
  clearCopyResult();
  const checked = checkNote(draft.value);
  if (checked.error) {
    draftError.textContent = NOTE_ERRORS[checked.error];
    draft.setAttribute('aria-invalid', 'true');
    draft.focus();
    return;
  }
  // The same page, without the current query or fragment. The address bar does not change.
  const url = new URL(location.href);
  url.search = '';
  url.hash = noteToFragment(checked.note);
  const attempt = copyAttempt;
  try {
    // One write at a time, so an older link cannot land on the clipboard after a newer one.
    const send = () => navigator.clipboard.writeText(url.href);
    const write = lastWrite ? lastWrite.then(send) : send();
    const settled = write.catch(() => {}).then(() => {
      if (lastWrite === settled) lastWrite = null;
    });
    lastWrite = settled;
    await write;
    if (attempt === copyAttempt) copyStatus.textContent = 'Link copied. Send it to a friend.';
  } catch {
    if (attempt !== copyAttempt) return;
    fallback.hidden = false;
    linkBox.value = url.href;
    linkBox.focus();
    linkBox.select();
  }
}

// A first visit and a change of the fragment in the same tab are the same: nothing from before stays.
function enter() {
  note = noteFromFragment(location.hash);
  noteText.textContent = draft.value = '';
  clearCopyResult();
  for (const card of cards) if (card.open) card.close();
  Object.assign(game, createGame(note === null ? ROWS : 1));
  releaseInput();
  shownStatus = game.status;
  noteButton.textContent = note === null ? 'Hide a message' : 'Just read it';
  if (note !== null) openCard(teaserCard);
  show();
}

noteButton.addEventListener('click', () => (note === null ? openCompose() : showNote()));
document.getElementById('play').addEventListener('click', () => {
  // A tab switch behind the first card must not ask for Resume before the round starts.
  if (game.resumeTo === 'ready') resume(game);
  teaserCard.close();
  show();
});
document.getElementById('teaser-read').addEventListener('click', showNote);
document.getElementById('lost-read').addEventListener('click', showNote);
document.getElementById('again').addEventListener('click', () => {
  act('restart');
  lostCard.close();
});
document.getElementById('reply').addEventListener('click', () => {
  draft.value = '';
  openCompose();
});
for (const button of document.querySelectorAll('.close')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

draft.addEventListener('input', () => {
  clearCopyResult();
  showCount();
});
draft.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  if (!event.repeat) copyLink();
});
document.getElementById('compose-form').addEventListener('submit', (event) => {
  event.preventDefault();
  copyLink();
});
linkBox.addEventListener('focus', () => linkBox.select());

for (const card of cards) {
  card.addEventListener('close', () => {
    // The close event comes late, so another card, or this one again, can be open.
    if (!revealCard.open) noteText.textContent = '';
    if (!composeCard.open) copyAttempt++;
    if (cards.some((other) => other.open)) return;
    if (card === teaserCard) serveButton.focus();
    else if (card === lostCard) (game.status === 'lost' ? restartButton : serveButton).focus();
    else noteButton.focus();
  });
}

for (const button of document.querySelectorAll('nav button, #note-button')) {
  // A clicked button must not keep focus, or Space would press it again.
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('contextmenu', (event) => event.preventDefault());
}

const KEY_SIDES = { ArrowLeft: 'left', ArrowRight: 'right' };
const KEY_ACTIONS = { Space: 'serve', KeyP: 'pause', KeyR: 'restart' };

// A held key must not press the button that gets focus when a card closes, for example Serve.
window.addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.code === 'Space') && event.target.closest?.('button')) {
    event.preventDefault();
  }
}, true);

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  // In a card, keys type text or press its buttons.
  if (cards.some((card) => card.open)) return;
  const side = KEY_SIDES[event.code];
  const action = KEY_ACTIONS[event.code];
  if (!side && !action) return;
  event.preventDefault();
  if (side) keys[side] = true;
  else if (!event.repeat) act(action);
});

window.addEventListener('keyup', (event) => {
  // Space only serves. Some browsers press a focused button on keyup; Enter still presses it.
  if (event.code === 'Space' && !cards.some((card) => card.open)) event.preventDefault();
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

function stateLine() {
  const keeper = game.bricks.length === 1;
  if (keeper && game.status === 'playing') return game.lastBrickMarked ? 'One more hit!' : 'The last brick woke up!';
  if (keeper && game.status === 'ready') {
    return game.lastBrickMarked ? 'Ready: serve. One more hit!' : 'Ready: serve. The last brick is awake';
  }
  return STATE_TEXT[game.status];
}

function show() {
  setText(stateText, stateLine());
  serveButton.classList.toggle('next', game.status === 'ready');
  setText(livesText, String(game.lives));
  setText(pointsText, String(game.points));
  setText(pauseButton, game.status === 'paused' ? 'Resume' : 'Pause');
  draw();
  if (game.status === shownStatus) return;
  shownStatus = game.status;
  if (note === null) return;
  if (game.status === 'won') showNote();
  else if (game.status === 'lost') openCard(lostCard);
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
  if (game.bricks.length === 1) (game.lastBrickMarked ? drawMark : drawFace)(game.bricks[0]);
  else if (game.lastBrickMarked) game.bricks.forEach(drawMark);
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

// The face stays inside the brick: the keeper never moves and keeps its hitbox.
function drawFace({ x, y, width, height }) {
  const still = reducedMotion.matches;
  const blink = !still && performance.now() % 2600 < 150;
  const centerX = x + width / 2;
  const eyeY = y + height / 2 - 2;
  context.fillStyle = context.strokeStyle = '#000';
  context.lineWidth = 1.2;
  for (const eyeX of [centerX - 7, centerX + 7]) {
    if (blink) {
      context.fillRect(eyeX - 4, eyeY, 8, 1.5);
      continue;
    }
    // The eyes follow the ball.
    const angle = Math.atan2(game.ball.y - eyeY, game.ball.x - eyeX);
    const reach = still ? 0 : 1.8;
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(eyeX, eyeY, 4.2, 0, 2 * Math.PI);
    context.fill();
    context.stroke();
    context.fillStyle = '#000';
    context.beginPath();
    context.arc(eyeX + reach * Math.cos(angle), eyeY + reach * Math.sin(angle), 2.1, 0, 2 * Math.PI);
    context.fill();
  }
  context.beginPath();
  context.arc(centerX, y + height - 7, 4, 0.2 * Math.PI, 0.8 * Math.PI);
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
window.addEventListener('hashchange', enter);
enter();
requestAnimationFrame(frame);
