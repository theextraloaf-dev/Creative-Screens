import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acrossRows, evenGrid, spareCells } from './even-grid.ts';

test('every row is full, whatever the number of cells', () => {
  for (const max of [3, 4]) {
    for (let n = 1; n <= 20; n++) {
      const { cols, lead } = evenGrid(n, max);
      assert.ok(cols >= 1 && cols <= max, `${n} cells: ${cols} columns`);
      assert.ok(lead >= 1 && lead <= cols, `${n} cells: the first is ${lead} wide`);
      assert.equal((n - 1 + lead) % cols, 0, `${n} cells in ${cols} columns leave a gap`);
    }
  }
});

test('it picks the shape with the narrowest first cell', () => {
  assert.deepEqual(evenGrid(4, 4), { cols: 4, lead: 1 });
  assert.deepEqual(evenGrid(6, 4), { cols: 3, lead: 1 });
  assert.deepEqual(evenGrid(7, 4), { cols: 4, lead: 2 });
  assert.deepEqual(evenGrid(10, 3), { cols: 2, lead: 1 });
});

test('spare cells are what the last row leaves empty', () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => spareCells(n, 3)), [2, 1, 0, 2]);
});

test('a short field with no neighbour runs across', () => {
  assert.deepEqual(acrossRows([true, false, false, false]), [true, false, false, true]);
  assert.deepEqual(acrossRows([false, true, false, false]), [true, true, false, false]);
  assert.deepEqual(acrossRows([false, false]), [false, false]);
});
