// Armour pieces in eighths of a block, grouped by the joint that moves them.
export function withKnight(terrain: ArrayBuffer) {
  const steel = 0x94b3cf, silver = 0xe7f5ff, gold = 0xffc448, navy = 0x20304a, red = 0xdf3545;
  const body = 11;
  const parts = [
    [body, -4, 8, -2, 8, 8, 5, steel],
    [body, -4, 9, -2, 8, 2, 6, navy],
    [body, -1, 9, 4, 2, 2, 1, gold],
    [body, -4, 13, 3, 8, 2, 1, silver],
    [body, -4, 16, -3, 8, 1, 7, red],
    [body, -5, 17, -4, 10, 8, 8, steel],
    [body, -5, 20, 4, 10, 3, 1, navy],
    [body, -5, 23, 4, 10, 1, 1, gold],
    [body, -1, 19, 5, 2, 5, 1, silver],
    [body, -1, 25, -3, 2, 3, 5, red],
    [body, -1, 26, -6, 2, 2, 3, red],
  ];
  for (const side of [-1, 1]) {
    const leg = side < 0 ? 12 : 13, arm = leg + 2;
    const hip = side * 2 - 1.75, shoulder = side * 6 - 1.75;
    parts.push(
      [body, side * 2.5 - 1, 21, 5, 2, 1, .5, 0x68ffff],
      [leg, hip, 0, -2, 3.5, 9, 4, navy],
      [leg, hip, 1, -2, 3.5, 4, 5, steel],
      [leg, hip, 0, -2, 3.5, 2, 6, silver],
      [arm, shoulder, 8, -1.5, 3.5, 8, 4, navy],
      [arm, shoulder, 9, -2, 3.5, 3, 5, steel],
      [arm, shoulder, 11, -2, 3.5, 1, 5, gold],
      [arm, shoulder - .25, 14, -2.5, 4, 3, 6, silver],
    );
  }
  const data = new Uint8Array(terrain.byteLength + parts.length * 16);
  data.set(new Uint8Array(terrain));
  parts.forEach(([joint, x, y, z, w, h, d, rgb], index) => {
    const offset = terrain.byteLength + index * 16;
    new Int16Array(data.buffer, offset, 6).set([x, y, z, w, h, d].map(n => n * 32));
    data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, joint], offset + 12);
  });
  return data;
}
