import assert from 'node:assert/strict';
import test from 'node:test';
import { withKnight } from './knight.ts';

test('armour pieces on the same joint have no overlapping volume', () => {
  const data = withKnight(new ArrayBuffer(0));
  for (let i = 0; i < data.length; i += 16) {
    const a = new Int16Array(data.buffer, i, 6);
    for (let j = 0; j < i; j += 16) {
      if (data[i + 15] !== data[j + 15]) continue;
      const b = new Int16Array(data.buffer, j, 6);
      assert.ok([0, 1, 2].some(k => a[k] + a[k+3] <= b[k] || b[k] + b[k+3] <= a[k]),
        `Overlapping pieces ${i / 16} and ${j / 16}`);
    }
  }
});
