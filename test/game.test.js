import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALL, BOARD, PADDLE, createBricks, createGame, dragPaddle, pause, restart, resume, serve, update } from '../src/game.js';

const none = {};
const left = { left: true };
const right = { right: true };
const brick = { x: 100, y: 100, width: 40, height: 16 };
const farBrick = { x: 300, y: 200, width: 20, height: 10 };

function playing(ball, bricks = [farBrick]) {
  const game = createGame();
  serve(game);
  game.bricks = bricks;
  Object.assign(game.ball, ball);
  return game;
}

function run(game, seconds, input = none) {
  for (let t = 0; t < seconds; t += 0.016) update(game, 0.016, input);
}

function lost() {
  const game = playing({ x: 20, y: BOARD.height + BALL.radius, vx: 0, vy: 100 });
  game.lives = 1;
  update(game, 0.016, none);
  return game;
}

// The last brick already has its first hit, so the next contact removes it.
function finalHit(ball, bricks = [brick]) {
  const game = playing(ball, bricks);
  game.lastBrickMarked = true;
  return game;
}

function won() {
  const game = finalHit({ x: 120, y: 123, vx: 0, vy: -200 });
  update(game, 0.016, none);
  return game;
}

test('a new game is ready with the full board and the ball waits for Serve', () => {
  const game = createGame();
  assert.deepEqual([game.status, game.lives, game.points, game.paddleX], ['ready', 3, 0, BOARD.width / 2]);
  assert.deepEqual(game.bricks, createBricks());
  const ball = { ...game.ball };
  run(game, 2);
  assert.deepEqual(game.ball, ball);
  assert.equal(game.status, 'ready');
});

test('a one-row game has 8 bricks, and Restart keeps that size', () => {
  const game = createGame(1);
  assert.equal(game.bricks.length, 8);
  serve(game);
  game.bricks = [];
  restart(game);
  assert.deepEqual(game, createGame(1));
  assert.equal(createGame().bricks.length, 40);
});

test('in Ready the paddle stops at both sides and carries the ball', () => {
  const game = createGame();
  run(game, 2, left);
  assert.equal(game.paddleX, PADDLE.width / 2);
  assert.equal(game.ball.x, game.paddleX);
  run(game, 3, right);
  assert.equal(game.paddleX, BOARD.width - PADDLE.width / 2);
  assert.equal(game.ball.x, game.paddleX);
  assert.equal(game.ball.vy, 0);
});

test('each brick knows its row, from the top', () => {
  assert.deepEqual([...new Set(createBricks().map((item) => item.row))], [0, 1, 2, 3, 4]);
});

test('a drag moves the paddle, stops at the sides and carries a resting ball without a serve', () => {
  const game = createGame();
  dragPaddle(game, 30);
  assert.deepEqual([game.paddleX, game.ball.x, game.status], [BOARD.width / 2 + 30, BOARD.width / 2 + 30, 'ready']);
  dragPaddle(game, -1000);
  assert.equal(game.paddleX, PADDLE.width / 2);
  dragPaddle(game, 10);
  assert.equal(game.paddleX, PADDLE.width / 2 + 10);
  serve(game);
  const ball = { ...game.ball };
  dragPaddle(game, 20);
  assert.deepEqual([game.paddleX, game.ball], [PADDLE.width / 2 + 30, ball]);
});

test('a drag does nothing in a paused or ended round', () => {
  const paused = createGame();
  pause(paused);
  for (const game of [paused, won(), lost()]) {
    const before = structuredClone(game);
    dragPaddle(game, 40);
    assert.deepEqual(game, before);
  }
});

test('Serve starts the ball upward', () => {
  const game = createGame();
  serve(game);
  const { y } = game.ball;
  update(game, 0.016, none);
  assert.equal(game.status, 'playing');
  assert.ok(game.ball.y < y);
});

test('Pause freezes a round and Resume continues from the same state', () => {
  for (const start of [() => {}, serve]) {
    const game = createGame();
    start(game);
    run(game, 0.1);
    const before = structuredClone(game);
    pause(game);
    run(game, 1, left);
    serve(game);
    pause(game);
    assert.equal(game.status, 'paused');
    assert.deepEqual(game.ball, before.ball);
    assert.equal(game.paddleX, before.paddleX);
    resume(game);
    assert.deepEqual(game, before);
  }
});

test('the ball bounces off each side and the top, and reverses both ways in a top corner', () => {
  const cases = [
    [{ x: 7, y: 300, vx: -200, vy: -200 }, 200, -200],
    [{ x: BOARD.width - 7, y: 300, vx: 200, vy: -200 }, -200, -200],
    [{ x: 100, y: 7, vx: 200, vy: -200 }, 200, 200],
    [{ x: 7, y: 7, vx: -200, vy: -200 }, 200, 200],
  ];
  for (const [ball, vx, vy] of cases) {
    const game = playing(ball);
    update(game, 0.016, none);
    assert.deepEqual([game.ball.vx, game.ball.vy], [vx, vy]);
  }
});

test('the ball bounces off the paddle at the same speed, aimed by the hit position', () => {
  for (const offset of [-30, 30]) {
    const game = playing({ x: BOARD.width / 2 + offset, y: PADDLE.y - BALL.radius - 1, vx: 0, vy: 200 });
    update(game, 0.016, none);
    assert.ok(game.ball.vy < 0);
    assert.equal(Math.sign(game.ball.vx), Math.sign(offset));
    assert.ok(Math.abs(Math.hypot(game.ball.vx, game.ball.vy) - BALL.speed) < 1e-9);
  }
});

test('contact removes a brick, adds one point and bounces the ball', () => {
  const game = playing({ x: 120, y: 123, vx: 0, vy: -200 }, [brick, farBrick]);
  update(game, 0.016, none);
  assert.deepEqual(game.bricks, [farBrick]);
  assert.equal(game.points, 1);
  assert.equal(game.ball.vy, 200);
});

test('the last brick bounces and marks on the first hit, and breaks for one point on the second', () => {
  const hit = { x: 120, y: 123, vx: 0, vy: -200 };
  const game = playing({ ...hit }, [brick]);
  update(game, 0.016, none);
  assert.deepEqual([game.status, game.bricks, game.points, game.lastBrickMarked], ['playing', [brick], 0, true]);
  assert.equal(game.ball.vy, 200);
  run(game, 0.1);
  Object.assign(game.ball, hit);
  update(game, 0.016, none);
  assert.deepEqual([game.status, game.bricks, game.points], ['won', [], 1]);
});

test('one contact that lasts several steps is one hit', () => {
  const angle = Math.PI / 3;
  // A corner hit: the ball still touches the brick for some steps after the bounce.
  const game = playing(
    { x: 89, y: 124, vx: BALL.speed * Math.sin(angle), vy: -BALL.speed * Math.cos(angle) },
    [brick],
  );
  let stepsInContact = 0;
  for (let i = 0; i < 10; i++) {
    update(game, 0.008, none);
    update(game, 0, none);
    if (game.lastBrickContact) stepsInContact++;
  }
  assert.ok(stepsInContact > 1);
  assert.deepEqual([game.status, game.bricks, game.points], ['playing', [brick], 0]);
});

test('a grazing first hit on the last brick still bounces the ball', () => {
  const cases = [
    // Below the left corner: the ball already moves down, and only its x movement approaches the brick.
    [brick, { x: 97, y: 120, vx: 250, vy: 100 }, 0, -250, 100],
    // The step ends level with the side of the brick, after upward movement made the contact.
    [createBricks()[0], { x: 14.65, y: 66.9, vx: -48.62, vy: -275.75 }, 0.0107, -48.62, 275.75],
  ];
  for (const [last, ball, seconds, vx, vy] of cases) {
    const game = playing(ball, [last]);
    update(game, seconds, none);
    assert.deepEqual([game.ball.vx, game.ball.vy, game.lastBrickMarked], [vx, vy, true]);
  }
});

test('the last two bricks both break when the ball touches them together', () => {
  const second = { ...brick, x: brick.x + brick.width + 4 };
  const game = playing({ x: 142, y: 120, vx: 0, vy: -200 }, [brick, second]);
  update(game, 0, none);
  assert.deepEqual([game.status, game.bricks, game.points], ['won', [], 2]);
});

test('a miss and Pause keep the mark on the last brick', () => {
  const game = finalHit({ x: 20, y: BOARD.height - 1, vx: 0, vy: 100 });
  run(game, 0.2);
  pause(game);
  resume(game);
  assert.deepEqual([game.status, game.lives, game.lastBrickMarked], ['ready', 2, true]);
});

test('a miss takes one life only after the ball fully leaves, and keeps progress', () => {
  const game = playing({ x: 20, y: BOARD.height - 1, vx: 0, vy: 100 });
  game.points = 4;
  update(game, 0.016, none);
  assert.equal(game.lives, 3);
  run(game, 0.2);
  assert.deepEqual([game.status, game.lives, game.points], ['ready', 2, 4]);
  assert.deepEqual(game.bricks, [farBrick]);
  run(game, 1);
  assert.deepEqual(game.ball, { x: game.paddleX, y: PADDLE.y - BALL.radius, vx: 0, vy: 0 });
});

test('the last miss loses and the last brick wins with its point', () => {
  assert.deepEqual([lost().status, lost().lives], ['lost', 0]);
  assert.deepEqual([won().status, won().points], ['won', 1]);
});

test('a win has priority over a miss in the same update', () => {
  const y = BOARD.height + BALL.radius;
  const game = finalHit({ x: 100, y, vx: 0, vy: 100 }, [{ x: 90, y: y - 2, width: 20, height: 10 }]);
  game.lives = 1;
  update(game, 0.016, none);
  assert.deepEqual([game.status, game.lives, game.points], ['won', 1, 1]);
});

test('after Won or Lost, Serve, movement and Pause do nothing', () => {
  for (const game of [won(), lost()]) {
    const before = structuredClone(game);
    serve(game);
    pause(game);
    resume(game);
    run(game, 1, left);
    assert.deepEqual(game, before);
  }
});

test('the paddle stops in the same update as the round ends', () => {
  const game = finalHit({ x: 120, y: 123, vx: 0, vy: -200 });
  update(game, 0.05, right);
  assert.equal(game.status, 'won');
  // One sub-step of movement is 3.2 units.
  assert.ok(game.paddleX - BOARD.width / 2 < 4);
});

test('Restart restores the first state from each state', () => {
  const paused = playing({ x: 50, y: 50 });
  paused.points = 3;
  pause(paused);
  const marked = finalHit({ x: 50, y: 50 });
  for (const game of [createGame(), playing({ x: 50, y: 50 }), paused, marked, won(), lost()]) {
    restart(game);
    assert.deepEqual(game, createGame());
  }
});
