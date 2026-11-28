import { describe, expect, it } from 'vitest';
import { addTag, tagList } from './tags';

describe('tag entry', () => {
 it('retains legacy single values and converts null to an empty list', () => {
  expect(tagList('minecraft:test')).toEqual(['minecraft:test']);
  expect(tagList(null)).toEqual([]);
 });
 it('trims additions and ignores empty or duplicate entries', () => {
  const tags = addTag([], ' minecraft:test ');
  expect(addTag(tags, 'minecraft:test')).toEqual(tags);
  expect(addTag(tags, '  ')).toEqual(tags);
 });
});
