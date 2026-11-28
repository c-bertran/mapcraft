export type Axis = 'x' | 'y' | 'z';
export interface Coords { x: number, y: number, z: number }

/** "-142", " 62.5 " -> number; anything else (empty, "~", "1e3", "1,5") -> undefined. Relative "~" is not supported. */
export function parseCoord(text: string): number | undefined {
  const t = text.trim();
  return /^-?(\d+(\.\d*)?|\.\d+)$/.test(t) ? Number(t) : undefined;
}

export function formatCoord(n: number): string {
  return Object.is(n, -0) ? '0' : String(n);
}
