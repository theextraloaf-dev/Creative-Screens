import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COUNT, FIRST, FRAMES, lastOf } from '../data/hero-frames.ts';
import { RIP, feeler, pattern, teeth } from './hero-feel.ts';
import { FLIGHTS, heroAt } from './hero-scroll.ts';

const RIPPED = ['fall', 'go', 'peel', 'drop'] as const;

test('the sheet rips where it comes off: the printer, the flagpole, the booth and the LED board', () => {
  for (const part of RIPPED) {
    assert.ok(RIP.length <= COUNT[part], `${part} is long enough for a whole rip`);
    assert.deepEqual(teeth(FIRST[part] - 1, FIRST[part] - 1 + RIP.length), [...RIP], part);
  }
});

test('a slow finger feels the rip one thread at a time', () => {
  const felt = RIP.map((_, i) => teeth(FIRST.fall - 1 + i, FIRST.fall + i));
  assert.deepEqual(felt, RIP.map((ms) => [ms]));
});

test('a rip starts with a snag and ends with the last thread letting go, uneven in between', () => {
  const [snag, ...rest] = RIP;
  const last = rest[rest.length - 1];
  const threads = rest.slice(0, -1);
  assert.ok(threads.every((ms) => ms < snag && ms < last));
  assert.ok(threads.every((ms, i) => i === 0 || ms !== threads[i - 1]), 'no two alike side by side');
});

test('every pulse lasts long enough for the motor to get going, or it is hardly felt', () => {
  const taps = [...FLIGHTS.map(lastOf), FIRST.open].flatMap((at) => teeth(at - 1, at));
  assert.ok([...RIP, ...taps].every((ms) => ms >= 25), String([...RIP, ...taps]));
});

test('where the sheet lands, and when the lid comes off, there is one tap, softer than a rip', () => {
  for (const at of [...FLIGHTS.map(lastOf), FIRST.open]) {
    const felt = teeth(at - 1, at);
    assert.equal(felt.length, 1, `frame ${at}`);
    assert.ok(felt[0] < RIP[0], `frame ${at}`);
  }
});

test('nothing is felt while the sheet hangs still, on the way back, or when the page jumps', () => {
  assert.deepEqual(teeth(FIRST.wrap, lastOf('wrap')), []);
  assert.deepEqual(teeth(FIRST.fall, FIRST.fall), []);
  assert.deepEqual(teeth(lastOf('fall'), 0), []);
  assert.deepEqual(teeth(0, FRAMES - 1), []);
});

test('scrolled from end to end, every rip and tap is felt once', () => {
  const steps = Array.from({ length: 4001 }, (_, i) => heroAt(i / 4000).frame);
  const felt = steps.flatMap((frame, i) => (i ? teeth(steps[i - 1], frame) : []));
  assert.equal(felt.length, RIPPED.length * RIP.length + FLIGHTS.length + 1);
});

test('a pattern starts and ends on a pulse, with a pause between two that can be felt', () => {
  assert.deepEqual(pattern([20]), [20]);
  const three = pattern([20, 10, 30]);
  assert.deepEqual([three[0], three[2], three[4], three.length], [20, 10, 30, 5]);
  assert.ok(three[1] >= 20 && three[1] === three[3], 'long enough for the motor to come to rest');
});

test('a flick through a whole rip keeps its snag and its end, and is over soon after the finger', () => {
  const felt = pattern([...RIP, ...RIP]);
  assert.equal(felt[0], RIP[0]);
  assert.equal(felt[felt.length - 1], RIP[RIP.length - 1]);
  assert.ok(felt.reduce((a, b) => a + b, 0) <= 400, String(felt));
  assert.ok(felt.length <= 10, 'the standard lets a browser drop the rest: https://www.w3.org/TR/vibration/');
});

test('at any speed the phone keeps up: the rip is over soon after the finger passes it', () => {
  const late = (each: number, screen: number): number => { // each: how long the finger takes over a frame; both in milliseconds
    let now = 0;
    let end = 0;
    let at = FIRST.fall - 1;
    const hand = feeler((p) => { end = now + p.reduce((a, b) => a + b, 0); });
    for (; now < 4000; now += screen) {
      const to = FIRST.fall - 1 + Math.min(Math.floor(now / each), RIP.length);
      hand.passed(at, to);
      at = to;
      hand.beat(now);
    }
    return end - RIP.length * each;
  };
  for (const screen of [1000 / 60, 1000 / 120]) {
    for (const each of [2, 3, 4, 8, 16, 25, 33, 50, 80, 120, 200]) {
      const ms = late(each, screen);
      assert.ok(ms > 0 && ms <= (each < 50 ? 600 : 300), `${each} ms a frame on a ${Math.round(1000 / screen)} Hz screen: ${ms} ms late`);
    }
  }
});

/** A phone that writes down what it was told to do. */
function phone() {
  const played: number[][] = [];
  return { played, hand: feeler((p) => { played.push([...p]); }) };
}

test('pulses wait their turn: a new one never cuts off the one that is playing', () => {
  const { played, hand } = phone();
  const at = FIRST.fall - 1;
  hand.passed(at, at + 1);
  hand.beat(1000);
  hand.passed(at + 1, at + 2);
  hand.beat(1000 + RIP[0] - 5);
  assert.deepEqual(played, [[RIP[0]]], 'still busy with the snag');
  hand.passed(at + 2, at + 3);
  hand.beat(1000 + RIP[0] + 40);
  assert.deepEqual(played[1], pattern([RIP[1], RIP[2]]), 'then the two that waited');
  hand.beat(3000);
  assert.equal(played.length, 2, 'and nothing twice');
});

test('told to be still, it forgets what was waiting', () => {
  const { played, hand } = phone();
  hand.passed(FIRST.go - 1, FIRST.go + 2);
  hand.still();
  hand.beat(1000);
  assert.deepEqual(played, [], 'and leaves alone a phone that was not vibrating: Chrome complains before the first tap');
});

test('told to be still in the middle of a rip, it stops at once, and is ready for the next', () => {
  const { played, hand } = phone();
  hand.passed(FIRST.go - 1, FIRST.go + 4);
  hand.beat(1000);
  hand.beat(1016);
  hand.still();
  assert.deepEqual(played.splice(0).at(-1), [0]);
  hand.still();
  assert.deepEqual(played, [], 'once is enough');
  hand.passed(FIRST.peel - 1, FIRST.peel);
  hand.beat(1032);
  assert.deepEqual(played.splice(0), [[RIP[0]]]);
  hand.beat(1032 + RIP[0] + 100);
  hand.still();
  assert.deepEqual(played, [], 'it had already ended by itself');
});
