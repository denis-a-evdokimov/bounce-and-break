import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkNote, forwardTrips, giftFromFragment, giftToFragment } from '../src/message.js';

const noteFromFragment = (fragment) => giftFromFragment(fragment)?.note ?? null;
const noteToFragment = (note) => giftToFragment(note, 0);

test('an old link has no earlier trips, and a new link keeps 0 to 3 of them', () => {
  assert.deepEqual(giftFromFragment('#m1=hi'), { note: 'hi', trips: 0 });
  for (let trips = 0; trips <= 3; trips++) {
    assert.deepEqual(giftFromFragment(giftToFragment('Hi: 1:2!', trips)), { note: 'Hi: 1:2!', trips });
  }
});

test('forwarding adds one trip and stops at 3', () => {
  assert.deepEqual([0, 1, 2, 3].map(forwardTrips), [1, 2, 3, 3]);
});

test('a link with a bad trip count or a bad note is rejected whole', () => {
  const bad = [
    '#m2=', '#m2=hi', '#m2=1', '#m2=1:', '#m2=:hi', '#m2=4:hi', '#m2=01:hi', '#m2=-1:hi', '#m2=1.0:hi', '#m2= 1:hi',
    '#m2=١:hi', '#m2=1%3Ahi', '#m2=1:a:b', '#m2=1:hi&x=1', '#m2=1:%zz', '#m2=1:%20', '#m3=1:hi',
    `#m2=1:${'x'.repeat(49)}`, `#m2=1:${'%20'.repeat(192)}a`,
  ];
  for (const fragment of bad) assert.equal(giftFromFragment(fragment), null, fragment);
});

test('a note of 1 to 48 code points survives the link round trip', () => {
  const notes = ['a', '!', 'x'.repeat(48), '🎉'.repeat(48), 'Привет, мир: 100% 🙂 & #1 = <b>?', 'e\u0301 ❤️ 👍🏽 1️⃣ 🇳🇱'];
  for (const note of notes) assert.equal(noteFromFragment(noteToFragment(note)), note);
});

test('a link holds only letters, digits and escapes, so no last character can be cut off', () => {
  for (const mark of "!'()*.~-_") {
    const note = `Hi${mark}`;
    const fragment = noteToFragment(note);
    assert.match(fragment, /^#m2=0:(?:[A-Za-z0-9]|%[0-9A-F]{2})+$/, note);
    assert.equal(noteFromFragment(fragment), note);
  }
});

test('ASCII spaces are trimmed and do not count', () => {
  assert.deepEqual(checkNote(`  ${'x'.repeat(48)}  `), { note: 'x'.repeat(48) });
  assert.equal(noteFromFragment('#m1=%20hi%20'), 'hi');
});

test('empty, long and unwanted text is rejected, not repaired', () => {
  assert.equal(checkNote('   ').error, 'empty');
  assert.equal(checkNote('x'.repeat(49)).error, 'too-long');
  assert.equal(checkNote('🎉'.repeat(49)).error, 'too-long');
  const bad = ['a\nb', 'a\tb', 'a\u00a0b', 'a\u2028b', 'a\u0000', 'a\u200db', '\u202eabc', 'a\ufeff', 'a\ud800', '\u0301'];
  for (const text of bad) assert.equal(checkNote(text).error, 'characters', JSON.stringify(text));
});

test('a bad link gives no note', () => {
  const bad = [
    '', '#', '#m1=', '#m1=%20', '#M1=hi', '#m1=hi&x=1', '#m1=a=b', '#m1=a#b', '#m1=a b', '#m1=é', '#m1=a+/b',
    '#m1=%', '#m1=%2', '#m1=%zz', '#m1=%C3', '#m1=%C0%AF', '#m1=%ED%A0%80', '#m1=a%0Ab', '#m1=%E2%80%AE',
    `#m1=${'x'.repeat(49)}`,
  ];
  for (const fragment of bad) assert.equal(noteFromFragment(fragment), null, fragment);
});

test('escapes may use either case, and the encoded part is limited to 576 characters', () => {
  assert.equal(noteFromFragment('#m1=%c3%A9'), 'é');
  assert.equal(noteFromFragment(`#m1=${'%F0%9F%8E%89'.repeat(48)}`), '🎉'.repeat(48));
  // One more character is over the limit even if the decoded text would be short after trimming.
  assert.equal(noteFromFragment(`#m1=${'%20'.repeat(192)}a`), null);
});
