import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onChange } from './on-change.ts';

test('a value is written once, and again only when it changes', () => {
  const written: string[] = [];
  const write = onChange((v: string) => written.push(v));
  ['a', 'a', 'b', 'b', 'a'].forEach(write);
  assert.deepEqual(written, ['a', 'b', 'a']);
});

test('the first value is always written, even an empty one', () => {
  const written: (string | undefined)[] = [];
  onChange((v: string | undefined) => written.push(v))(undefined);
  assert.deepEqual(written, [undefined]);
});

test('each writer remembers its own value', () => {
  const written: string[] = [];
  const [one, two] = ['one', 'two'].map((name) => onChange((v: number) => written.push(`${name} ${v}`)));
  one(1); two(1); one(1); two(2);
  assert.deepEqual(written, ['one 1', 'two 1', 'two 2']);
});
