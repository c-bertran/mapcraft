import { describe, expect, it } from 'vitest';
import { parseMap } from '@/app/core/mapFile';
import shell, { applyPointEdit, receivePoint } from './shell';

const scene = () => parseMap(`version: 2
cutscenes:
  - id: 1
    name: test
    camera:
      keys:
        - {t: 2, x: 1, y: 2, z: 3, rx: 4, ry: 5, transition: ease, cut: true}
    actors:
      - id: 1
        name: actor
        entity: minecraft:villager
        keys: []
`).cutscenes[0];
const position = { point: [10, 70, 30], rotation: [90, 15] };

describe('in-game cutscene point', () => {
	it('replaces an armed camera key without changing its time or transition', () => {
		const c = scene();
		const key = c.camera.keys[0];
		const selected = { kind: 'key' as const, key };
		expect(receivePoint(c, selected, 1, position, true)).toBe(selected);
		expect(key).toMatchObject({ t: 2, x: 10, y: 70, z: 30, rx: 90, ry: 15, transition: 'ease', cut: true });
		expect(c.camera.keys).toHaveLength(1);
	});

	it('adds a snapped camera key on the default track and selects it', () => {
		const c = scene();
		const selected = receivePoint(c, { kind: 'options' }, 1.08, position, false);
		expect(c.camera.keys.map(k => k.t)).toEqual([1.1, 2]);
		expect(selected).toEqual({ kind: 'key', key: c.camera.keys[0] });
		expect(c.camera.keys[0]).toMatchObject({ y: 70, cut: false });
	});

	it('uses feet height for actor keys when adding or replacing', () => {
		const c = scene();
		const actor = c.actors[0];
		const selected = receivePoint(c, { kind: 'actor', actor }, 0.5, position, false);
		expect(actor.keys[0].y).toBeCloseTo(68.38);
		receivePoint(c, selected, 3, { point: [0, 80, 0], rotation: [0, 0] }, true);
		expect(actor.keys).toHaveLength(1);
		expect(actor.keys[0].t).toBe(0.5);
		expect(actor.keys[0].y).toBeCloseTo(78.38);
	});
});

describe('in-game point dialog verbs', () => {
	const run = (line: string) => (shell.fn(line.split(' ')) as any).data;
	it('parses delete-point and move-point', () => {
		expect(run('cutscene p delete-point 1 2 40')).toEqual({ type: 'delete-point', id: 1, index: 2, tick: 40 });
		expect(run('cutscene p move-point 1 2 40 10.5d 70.0d 30.5d 90.0f 15.0f'))
			.toMatchObject({ type: 'move-point', id: 1, index: 2, tick: 40, coordinates: { point: [10.5, 70, 30.5], rotation: [90, 15] } });
		expect(() => run('cutscene p delete-point 1 0 40')).toThrow();
		expect(() => run('cutscene p move-point 1 1 40 1d 2d')).toThrow();
	});

	it('parses delete-actor-point and move-actor-point from the in-game chat line', () => {
		const chat = (cmd: string) => run(`cutscene p ${cmd}`);
		expect(chat('delete-actor-point 1 3 2 40')).toEqual({ type: 'delete-point', id: 1, actor: 3, index: 2, tick: 40 });
		expect(chat('move-actor-point 1 3 2 40 10.5d 70.0d 30.5d 90.0f 15.0f'))
			.toMatchObject({ type: 'move-point', id: 1, actor: 3, index: 2, tick: 40, coordinates: { point: [10.5, 70, 30.5], rotation: [90, 15] } });
		expect(() => chat('delete-actor-point 1 3 0 40')).toThrow();
		expect(() => chat('delete-actor-point 1 2 40')).toThrow();
		expect(() => chat('move-actor-point 1 3 1 40 1d 2d')).toThrow();
	});

	it('edits an actor key at the feet and refuses a stale one or a missing actor', () => {
		const c = scene();
		const actor = c.actors[0];
		actor.keys.push({ t: 1, x: 0, y: 64, z: 0, rx: 0, ry: 0, transition: 'linear' });
		expect(applyPointEdit(c, { type: 'move-point', id: 1, actor: 1, index: 1, tick: 20 }, position)).toBe(true);
		expect(actor.keys[0]).toMatchObject({ t: 1, x: 10, y: 70, z: 30, rx: 90, ry: 15, transition: 'linear' });
		expect(c.camera.keys[0]).toMatchObject({ x: 1, y: 2, z: 3 });
		expect(applyPointEdit(c, { type: 'delete-point', id: 1, actor: 1, index: 1, tick: 21 })).toBe(false);
		expect(applyPointEdit(c, { type: 'delete-point', id: 1, actor: 9, index: 1, tick: 20 })).toBe(false);
		expect(applyPointEdit(c, { type: 'delete-point', id: 1, actor: 1, index: 1, tick: 20 })).toBe(true);
		expect(actor.keys).toHaveLength(0);
		expect(c.camera.keys).toHaveLength(1);
	});

	it('deletes and moves the key at that index and tick, and refuses a stale one', () => {
		const c = scene();
		expect(applyPointEdit(c, { type: 'move-point', id: 1, index: 1, tick: 40 }, position)).toBe(true);
		expect(c.camera.keys[0]).toMatchObject({ t: 2, x: 10, y: 70, z: 30, rx: 90, transition: 'ease' });
		expect(applyPointEdit(c, { type: 'delete-point', id: 1, index: 1, tick: 20 })).toBe(false);
		expect(applyPointEdit(c, { type: 'delete-point', id: 1, index: 2, tick: 40 })).toBe(false);
		expect(c.camera.keys).toHaveLength(1);
		expect(applyPointEdit(c, { type: 'delete-point', id: 1, index: 1, tick: 40 })).toBe(true);
		expect(c.camera.keys).toHaveLength(0);
	});
});
