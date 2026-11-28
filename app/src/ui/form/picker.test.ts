import { describe, expect, it } from 'vitest';
import { filterItems } from './picker';

const list = [
  { id: 'minecraft:diamond', name: 'Diamond' },
  { id: 'minecraft:iron_ingot', name: 'Iron Ingot' },
  { id: 'minecraft:ingot_mold', name: 'Mold' },
  { id: 'minecraft:gold_ingot', name: 'Gold Ingot' },
  { id: 'minecraft:blaze_rod', name: 'Blaze Rod' }
];

describe('filterItems', () => {
  it('keeps everything for an empty query', () => expect(filterItems(list, '  ')).toHaveLength(5));
  it('ranks prefix before word start before substring', () => {
    expect(filterItems(list, 'ingot').map((e) => e.id)).toEqual(['minecraft:ingot_mold', 'minecraft:iron_ingot', 'minecraft:gold_ingot']);
  });
  it('exact id first, case and namespace insensitive', () => {
    expect(filterItems(list, 'DIAMOND')[0].id).toBe('minecraft:diamond');
    expect(filterItems(list, 'minecraft')).toHaveLength(0);
  });
  it('matches the name too', () => expect(filterItems(list, 'blaze')[0].id).toBe('minecraft:blaze_rod'));
});
