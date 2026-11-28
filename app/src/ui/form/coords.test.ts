import { describe, expect, it } from 'vitest';
import { formatCoord, parseCoord } from './coords';

describe('coords', () => {
  it('parses integers and decimals', () => {
    expect(parseCoord('-142')).toBe(-142);
    expect(parseCoord(' 62.5 ')).toBe(62.5);
    expect(parseCoord('.5')).toBe(0.5);
    expect(parseCoord('0')).toBe(0);
  });
  it('rejects invalid text', () => {
    for (const bad of ['', '-', '~', '~5', '1e3', '1,5', 'a', '--1']) expect(parseCoord(bad)).toBeUndefined();
  });
  it('formats without -0', () => {
    expect(formatCoord(-0)).toBe('0');
    expect(formatCoord(318)).toBe('318');
    expect(formatCoord(-1.5)).toBe('-1.5');
  });
});
