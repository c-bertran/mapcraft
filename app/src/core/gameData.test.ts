import { expect, it, vi } from 'vitest';
import { strToU8, zipSync } from 'fflate';

const state = vi.hoisted(() => ({ game: '/first', reads: [] as string[] }));
vi.mock('../env', () => ({ env: state }));
vi.mock('@tauri-apps/plugin-fs', () => ({ readFile: async (path: string) => {
	state.reads.push(path);
	return zipSync({ 'assets/minecraft/lang/en_us.json': strToU8(JSON.stringify({ 'block.minecraft.stone': path })) });
} }));
import { gameJar } from '../gameData';

it('reopens the client jar when the game directory changes', async () => {
	const first = await gameJar();
	expect(await gameJar()).toBe(first);
	state.game = '/second';
	const second = await gameJar();
	expect(second).not.toBe(first);
	expect(state.reads).toEqual(['/first/versions/26.3/26.3.jar', '/second/versions/26.3/26.3.jar']);
	expect(second?.readJson<Record<string, string>>('assets/minecraft/lang/en_us.json')?.['block.minecraft.stone']).toContain('/second');
});
