// Game rules only: no DOM and no drawing.
export const BOARD = { width: 360, height: 480 };
export const PADDLE = { width: 72, height: 10, y: 450, speed: 320 };
export const BALL = { radius: 6, speed: 280 };
export const LIVES = 3;

const SERVE_ANGLE = Math.PI / 6;
const MAX_BOUNCE_ANGLE = Math.PI / 3;
const MIN_BOUNCE_ANGLE = Math.PI / 18;

export const ROWS = 5;

export function createBricks(rows = ROWS) {
  const columns = 8;
  const margin = 20;
  const gap = 4;
  const width = (BOARD.width - 2 * margin - (columns - 1) * gap) / columns;
  const height = 16;
  const bricks = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      bricks.push({ x: margin + column * (width + gap), y: 48 + row * (height + gap), width, height, row });
    }
  }
  return bricks;
}

export function createGame(rows = ROWS) {
  const game = {
    rows,
    status: 'ready',
    resumeTo: null,
    paddleX: BOARD.width / 2,
    ball: { x: 0, y: 0, vx: 0, vy: 0 },
    bricks: createBricks(rows),
    lastBrickMarked: false,
    lastBrickContact: false,
    lives: LIVES,
    points: 0,
  };
  restBall(game);
  return game;
}

export function restart(game) {
  Object.assign(game, createGame(game.rows));
}

export function serve(game) {
  if (game.status !== 'ready') return;
  game.status = 'playing';
  setDirection(game.ball, SERVE_ANGLE);
}

export function pause(game) {
  if (game.status !== 'ready' && game.status !== 'playing') return;
  game.resumeTo = game.status;
  game.status = 'paused';
}

export function resume(game) {
  if (game.status !== 'paused') return;
  game.status = game.resumeTo;
  game.resumeTo = null;
}

// Moves the paddle by a distance in board units. A dragging finger uses this.
export function dragPaddle(game, distance) {
  if (game.status !== 'ready' && game.status !== 'playing') return;
  movePaddle(game, distance);
  if (game.status === 'ready') restBall(game);
}

export function update(game, seconds, input) {
  if (game.status !== 'ready' && game.status !== 'playing') return;
  const direction = Number(Boolean(input.right)) - Number(Boolean(input.left));
  // Short steps stop the ball from passing through a brick or the paddle.
  const steps = Math.max(1, Math.ceil((BALL.speed * seconds) / (BALL.radius / 2)));
  const step = seconds / steps;
  for (let i = 0; i < steps; i++) {
    movePaddle(game, direction * PADDLE.speed * step);
    if (game.status === 'ready') restBall(game);
    else moveBall(game, step);
    if (game.status === 'won' || game.status === 'lost') return;
  }
}

function movePaddle(game, distance) {
  const half = PADDLE.width / 2;
  game.paddleX = clamp(game.paddleX + distance, half, BOARD.width - half);
}

function restBall(game) {
  Object.assign(game.ball, { x: game.paddleX, y: PADDLE.y - BALL.radius, vx: 0, vy: 0 });
}

function setDirection(ball, angle) {
  ball.vx = BALL.speed * Math.sin(angle);
  ball.vy = -BALL.speed * Math.cos(angle);
}

function moveBall(game, seconds) {
  const { ball } = game;
  const r = BALL.radius;
  ball.x += ball.vx * seconds;
  ball.y += ball.vy * seconds;

  if (ball.x <= r) {
    ball.x = r;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x >= BOARD.width - r) {
    ball.x = BOARD.width - r;
    ball.vx = -Math.abs(ball.vx);
  }
  if (ball.y <= r) {
    ball.y = r;
    ball.vy = Math.abs(ball.vy);
  }

  bouncePaddle(game);
  breakBricks(game, seconds);

  // The win check comes first, so a win has priority over a miss.
  if (game.bricks.length === 0) {
    game.status = 'won';
  } else if (ball.y - r >= BOARD.height) {
    game.lives -= 1;
    game.status = game.lives > 0 ? 'ready' : 'lost';
    if (game.status === 'ready') restBall(game);
  }
}

function bouncePaddle(game) {
  const { ball } = game;
  if (ball.vy <= 0 || ball.y > PADDLE.y + PADDLE.height / 2) return;
  const paddle = { x: game.paddleX - PADDLE.width / 2, y: PADDLE.y, width: PADDLE.width, height: PADDLE.height };
  if (!touch(ball, paddle)) return;
  // The hit position sets the angle, so the player can aim. The speed stays the same.
  const offset = clamp((ball.x - game.paddleX) / (PADDLE.width / 2), -1, 1);
  let angle = offset * MAX_BOUNCE_ANGLE;
  if (Math.abs(angle) < MIN_BOUNCE_ANGLE) angle = MIN_BOUNCE_ANGLE * (Math.sign(offset) || Math.sign(ball.vx) || 1);
  setDirection(ball, angle);
}

function breakBricks(game, seconds) {
  const { ball } = game;
  const wasInContact = game.lastBrickContact;
  game.lastBrickContact = false;
  game.bricks = game.bricks.filter((brick) => {
    const contact = touch(ball, brick);
    if (!contact) return true;
    const { dx, dy } = contact;
    const { vx, vy } = ball;
    if (dx !== 0 && Math.abs(dx) >= Math.abs(dy)) ball.vx = Math.sign(dx) * Math.abs(ball.vx);
    if (Math.abs(dy) >= Math.abs(dx)) ball.vy = dy === 0 ? -ball.vy : Math.sign(dy) * Math.abs(ball.vy);
    // game.bricks is still the list from before this step.
    if (game.bricks.length === 1) {
      game.lastBrickContact = true;
      // A grazing hit can leave the direction as it was. The brick stays, so the ball must still bounce.
      // The position before this step was out of contact, so it shows which movement made the contact.
      if (!wasInContact && ball.vx === vx && ball.vy === vy) {
        const fromX = ball.x - vx * seconds;
        const fromY = ball.y - vy * seconds;
        if ((fromX - clamp(fromX, brick.x, brick.x + brick.width)) * vx < 0) ball.vx = -vx;
        if ((fromY - clamp(fromY, brick.y, brick.y + brick.height)) * vy < 0) ball.vy = -vy;
      }
      // The ball can touch the brick for more than one step. Only a new contact is a hit.
      if (wasInContact || !game.lastBrickMarked) {
        game.lastBrickMarked = true;
        return true;
      }
    }
    game.points += 1;
    return false;
  });
}

// Returns the vector from the nearest point of the rectangle to the ball, or null without contact.
function touch(ball, rect) {
  const dx = ball.x - clamp(ball.x, rect.x, rect.x + rect.width);
  const dy = ball.y - clamp(ball.y, rect.y, rect.y + rect.height);
  return dx * dx + dy * dy <= BALL.radius * BALL.radius ? { dx, dy } : null;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
