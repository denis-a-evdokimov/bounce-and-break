import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALL, BOARD, PADDLE, createBricks, createGame, pause, restart, resume, serve, update } from '../src/game.js';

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

function won() {
  const game = playing({ x: 120, y: 123, vx: 0, vy: -200 }, [brick]);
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
  const game = playing({ x: 100, y, vx: 0, vy: 100 }, [{ x: 90, y: y - 2, width: 20, height: 10 }]);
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
  const game = playing({ x: 120, y: 123, vx: 0, vy: -200 }, [brick]);
  update(game, 0.05, right);
  assert.equal(game.status, 'won');
  // One sub-step of movement is 3.2 units.
  assert.ok(game.paddleX - BOARD.width / 2 < 4);
});

test('Restart restores the first state from each state', () => {
  const paused = playing({ x: 50, y: 50 });
  paused.points = 3;
  pause(paused);
  for (const game of [createGame(), playing({ x: 50, y: 50 }), paused, won(), lost()]) {
    restart(game);
    assert.deepEqual(game, createGame());
  }
});
