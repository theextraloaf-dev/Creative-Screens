import assert from 'node:assert/strict';
import { test } from 'node:test';
import { storyAt } from './story.ts';

test('the story opens on its first piece and ends on its last, with every piece in place', () => {
  assert.deepEqual(storyAt(0, 4), { active: 0, arrived: [1, 0, 0, 0] });
  assert.deepEqual(storyAt(1, 4), { active: 3, arrived: [1, 1, 1, 1] });
});

test('pieces arrive one at a time and in order, and never leave as the scroll goes on', () => {
  let before = storyAt(0, 6);
  for (let p = 0; p <= 1; p += 0.01) {
    const now = storyAt(p, 6);
    assert.ok(now.arrived.every((a, i) => a >= before.arrived[i] && a <= 1), `at ${p}`);
    assert.ok(now.arrived.filter((a) => a > 0 && a < 1).length <= 1, `one moving at ${p}`);
    assert.ok(now.active >= before.active && now.active - before.active <= 1);
    before = now;
  }
});

test('each piece rests in full view before the next one starts', () => {
  for (let i = 0; i < 6; i++) assert.deepEqual(storyAt((i + 0.25) / 6, 6).arrived.map((a) => a === 1), Array.from({ length: 6 }, (_, k) => k <= i));
});

test('odd input is safe', () => {
  assert.deepEqual(storyAt(-1, 2), storyAt(0, 2));
  assert.deepEqual(storyAt(3, 2), storyAt(1, 2));
  assert.deepEqual(storyAt(0.5, 0), { active: 0, arrived: [] });
});
