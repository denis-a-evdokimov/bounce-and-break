// The public entry: the published files in a real browser. Touch is emulated; no physical phone.
import { expect, test } from '@playwright/test';

const DESKTOP = { viewport: { width: 1366, height: 650 }, permissions: ['clipboard-read', 'clipboard-write'] };
const PHONE = { ...DESKTOP, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

// Where the canvas shows the paddle and the ball, in board units (the canvas has two pixels per unit).
function look(page) {
  return page.evaluate(() => {
    const canvas = document.getElementById('board');
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    const find = (top, bottom, [red, green, blue]) => {
      const xs = [];
      for (let y = top * 2; y < bottom * 2; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4;
          if (data[i] === red && data[i + 1] === green && data[i + 2] === blue) xs.push(x);
        }
      }
      return xs.length ? (Math.min(...xs) + Math.max(...xs) + 1) / 4 : null;
    };
    // The ball search starts below the bricks, so the white eyes do not count.
    return {
      paddle: find(454, 455, [127, 212, 255]),
      ball: find(70, 480, [255, 255, 255]),
      ready: document.getElementById('state').textContent.startsWith('Ready'),
      revealed: document.getElementById('reveal').open,
    };
  });
}

// A finger on the painted board. The canvas can have bars beside the board.
async function finger(page) {
  const session = await page.context().newCDPSession(page);
  const box = await page.locator('#board').boundingBox();
  const scale = Math.min(box.width / 360, box.height / 480);
  const y = box.y + box.height / 2;
  let x = box.x + box.width / 2;
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  return {
    down: () => send('touchStart', [{ x, y }]),
    move: (units) => send('touchMove', [{ x: (x += units * scale), y }]),
    up: () => send('touchEnd', []),
    cancel: () => send('touchCancel', []),
  };
}

async function copyLink(page, note, status = 'Link copied. Send it to a friend.') {
  await page.getByRole('textbox', { name: 'Your note' }).fill(note);
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.locator('#copy-status')).toHaveText(status);
  return page.evaluate(() => navigator.clipboard.readText());
}

// The page text and the note field, that is, everything a note could be in.
const pageText = (page) => page.evaluate(() => document.documentElement.textContent + document.getElementById('draft').value);

function watch(page) {
  const sent = [];
  // A browser does not send the fragment.
  page.on('request', (request) => sent.push(request.url().split('#')[0] + (request.postData() ?? '')));
  return async (...notes) => {
    for (const note of notes) {
      for (const request of sent) {
        expect(request).not.toContain(note);
        expect(request).not.toContain(encodeURIComponent(note));
      }
    }
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0);
    expect(await page.context().cookies()).toEqual([]);
  };
}

test('compose, drag and clear, send the brick on, and read it with A and D', async ({ browser }) => {
  // The test plays a whole gift board.
  test.slow();
  const first = 'Meet me at the fountain';
  const second = 'Bring the red umbrella';

  const sender = await (await browser.newContext(DESKTOP)).newPage();
  await sender.goto('/');
  await sender.getByRole('button', { name: 'Hide a message' }).click();
  await expect(sender.locator('#traveller')).toBeHidden();
  const link = await copyLink(sender, first);
  expect(link).toContain('#m2=0:');

  const phone = await (await browser.newContext(PHONE)).newPage();
  const checkPrivacy = watch(phone);
  await phone.clock.install({ time: 0 });
  await phone.goto(link);
  // Only runFor moves the game from here, so a slow machine plays the same round.
  await phone.clock.pauseAt(60_000);
  await expect(phone.locator('#seal')).not.toHaveClass(/patched/);
  expect(await pageText(phone)).not.toContain(first);
  await phone.getByRole('button', { name: 'Play' }).tap();

  const touch = await finger(phone);
  await touch.down();
  // The finger starts away from the paddle's side: the paddle moves as far as the finger, without a jump.
  expect((await look(phone)).paddle).toBeCloseTo(180, 0);
  await touch.move(40);
  expect((await look(phone)).paddle).toBeCloseTo(220, 0);
  await touch.cancel();
  await expect(phone.locator('#state')).toHaveText('Ready: serve to start');

  await phone.getByRole('button', { name: 'Serve' }).tap();
  await touch.down();
  const reveal = phone.getByRole('dialog', { name: 'A note from the wall' });
  for (let step = 0; step < 5000; step++) {
    const { paddle, ball, ready, revealed } = await look(phone);
    if (revealed) break;
    // A miss returns the ball to the paddle.
    if (ready) await phone.locator('#serve').dispatchEvent('click');
    if (ball !== null && paddle !== null) {
      // The aim changes often and does not repeat soon, so the ball cannot circle past the last brick.
      const offset = ((Math.floor(step / 37) * 17) % 45) - 22;
      const target = Math.min(324, Math.max(36, ball + offset));
      await touch.move(target - paddle);
    }
    await phone.clock.runFor(32);
  }
  await expect(reveal).toBeVisible();
  await expect(phone.locator('#note-text')).toHaveText(first);
  await expect(reveal).toContainText('It’s me, the brick from the wall.');
  await expect(reveal).toContainText('This is my first trip. No bandages yet.');
  await expect(phone.locator('#points')).toHaveText('8');

  await phone.getByRole('button', { name: 'Send the brick on' }).click();
  await expect(phone.getByRole('dialog', { name: 'Send the brick on' })).toContainText('this will be trip 2.');
  await expect(phone.getByRole('textbox', { name: 'Your note' })).toHaveValue('');
  // The reveal card clears its note on its close event, which comes one task later.
  await expect.poll(() => pageText(phone)).not.toContain(first);
  const onward = await copyLink(phone, second, 'Off I go! Paste the link to your friend.');
  await expect(phone.locator('#compose-brick')).toHaveClass(/go/);
  // A second copy is not a second trip.
  expect(await copyLink(phone, second, 'Off I go! Paste the link to your friend.')).toBe(onward);
  expect(onward).toContain('#m2=1:');
  await checkPrivacy(first, second);

  const friend = await (await browser.newContext(DESKTOP)).newPage();
  const checkFriend = watch(friend);
  await friend.goto(onward);
  await expect(friend.locator('#seal')).toHaveClass(/patched/);
  expect(await pageText(friend)).not.toContain(second);
  await friend.getByRole('dialog').getByRole('button', { name: 'Just read it' }).click();
  await expect(friend.locator('#note-text')).toHaveText(second);
  await expect(friend.getByRole('dialog')).toContainText('I’ve been passed on once.');
  await expect(friend.locator('#reveal-brick .strip').filter({ visible: true })).toHaveCount(1);
  expect(await pageText(friend)).not.toContain(first);
  await friend.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

  const paddle = async () => (await look(friend)).paddle;
  const start = await paddle();
  await friend.keyboard.down('d');
  await expect.poll(paddle).toBeGreaterThan(start + 20);
  await friend.keyboard.down('ArrowRight');
  await friend.keyboard.up('d');
  const held = await paddle();
  // The arrow still holds after D is up.
  await expect.poll(paddle).toBeGreaterThan(Math.min(held + 20, 323));
  await friend.keyboard.up('ArrowRight');
  const right = await paddle();
  await friend.keyboard.down('a');
  await expect.poll(paddle).toBeLessThan(right - 20);
  await friend.keyboard.up('a');
  await checkFriend(second);
});

test('an abandoned draft is not copied, and auto-repeat does not restore a released hold', async ({ browser }) => {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(() => {
    window.writes = [];
    navigator.clipboard.writeText = (text) => new Promise((resolve, reject) => window.writes.push({ text, resolve, reject }));
  });
  const page = await context.newPage();
  await page.goto('/');
  const queueTwo = async () => {
    await page.getByRole('button', { name: 'Hide a message' }).click();
    for (const note of ['one', 'two']) {
      await page.getByRole('textbox', { name: 'Your note' }).fill(note);
      await page.getByRole('button', { name: 'Copy link' }).click();
    }
  };
  // The first write settles after the card or the fragment changed, but before that event ran.
  const abandon = async (change) => {
    await queueTwo();
    await page.evaluate(`(() => {
      window.feedback = [];
      const status = document.getElementById('copy-status');
      new MutationObserver(() => status.textContent && window.feedback.push(status.textContent)).observe(status, { childList: true });
      ${change};
      window.writes.at(-1).resolve();
    })()`);
    await page.waitForTimeout(100);
    const count = await page.evaluate(() => window.writes.splice(0).length);
    expect(count).toBe(1);
    expect(await page.evaluate(() => window.feedback)).toEqual([]);
  };
  await abandon("document.querySelector('dialog[open]').close()");
  await abandon("location.hash = '#m2=0:new'");
  await expect(page.getByRole('dialog', { name: 'Someone hid a note in this wall' })).toBeVisible();

  await page.getByRole('button', { name: 'Play' }).click();
  const paddle = async () => (await look(page)).paddle;
  await page.keyboard.down('d');
  await expect.poll(paddle).toBeGreaterThan(200);
  await page.keyboard.press('r');
  // A key that is already down sends a repeat.
  await page.keyboard.down('d');
  await page.waitForTimeout(200);
  expect(await paddle()).toBeCloseTo(180, 0);
  await page.keyboard.up('d');
  await page.keyboard.down('d');
  await expect.poll(paddle).toBeGreaterThan(200);
});

test('old, capped and bad links, a refused clipboard, and a drag in a paused round', async ({ browser }) => {
  const context = await browser.newContext(PHONE);
  await context.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('refused'));
  });
  const page = await context.newPage();
  const forward = async (note) => {
    await page.getByRole('button', { name: 'Send the brick on' }).click();
    await page.getByRole('textbox', { name: 'Your note' }).fill(note);
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByLabel('Link with your note')).toBeVisible();
    await expect(page.locator('#copy-status')).toBeEmpty();
    await expect(page.locator('#compose-brick')).not.toHaveClass(/go/);
    return page.getByLabel('Link with your note').inputValue();
  };

  await page.goto('/#m1=old%20note');
  await page.getByRole('dialog').getByRole('button', { name: 'Just read it' }).click();
  await expect(page.getByRole('dialog')).toContainText('This is my first trip.');
  expect(await forward('onward')).toContain('#m2=1:onward');

  // A new fragment in the same tab: the old note, draft and trips are gone.
  await page.evaluate(() => (location.hash = '#m2=3:capped'));
  await expect(page.getByRole('dialog', { name: 'Someone hid a note in this wall' })).toBeVisible();
  expect(await pageText(page)).not.toMatch(/old note|onward/);
  await page.getByRole('dialog').getByRole('button', { name: 'Just read it' }).click();
  await expect(page.getByRole('dialog')).toContainText('I’ve been passed on 3 times or more.');
  expect(await forward('again')).toContain('#m2=3:again');
  await expect(page.getByRole('dialog')).toContainText('I have no room for more bandages.');

  await page.evaluate(() => (location.hash = '#m2=4:nope'));
  await expect(page.getByRole('button', { name: 'Hide a message' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const touch = await finger(page);
  await page.getByRole('button', { name: 'Pause' }).tap();
  await touch.down();
  await touch.move(60);
  await touch.up();
  expect((await look(page)).paddle).toBeCloseTo(180, 0);
});
