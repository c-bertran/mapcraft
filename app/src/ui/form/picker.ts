export interface PickerEntry { id: string, name: string }

const path = (id: string) => id.slice(id.indexOf(':') + 1).toLowerCase();

/** Lower is better, -1 = no match. The query is matched against the display name and the id (namespace ignored). */
export function rank(e: PickerEntry, q: string): number {
  const p = path(e.id);
  const n = e.name.toLowerCase();
  if (p === q || n === q) return 0;
  if (p.startsWith(q)) return 1;
  if (n.startsWith(q)) return 2;
  if (p.includes(`_${q}`) || n.includes(` ${q}`)) return 3;
  if (p.includes(q)) return 4;
  if (n.includes(q)) return 5;
  return -1;
}

/** Entries matching `query`, best first (stable: registry order within a rank). Empty query keeps the list as is. */
export function filterItems<T extends PickerEntry>(list: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return list as T[];
  const hit: [number, number, T][] = [];
  list.forEach((e, i) => { const r = rank(e, q); if (r >= 0) hit.push([r, i, e]); });
  return hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((h) => h[2]);
}
