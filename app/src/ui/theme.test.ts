import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, readTheme, setTheme } from './theme';

afterEach(() => vi.unstubAllGlobals());

describe('appearance preference', () => {
	it('restores valid settings and defaults to system for invalid or unavailable storage', () => {
		vi.stubGlobal('localStorage', { getItem: () => 'dark' });
		expect(readTheme()).toBe('dark');
		vi.stubGlobal('localStorage', { getItem: () => 'invalid' });
		expect(readTheme()).toBe('system');
		vi.stubGlobal('localStorage', { getItem: () => { throw new Error('unavailable'); } });
		expect(readTheme()).toBe('system');
	});

	it('applies and persists a choice, then restores system control', () => {
		const active = new Set<string>();
		const setItem = vi.fn();
		vi.stubGlobal('localStorage', { setItem });
		vi.stubGlobal('document', { documentElement: { classList: {
			add: (value: string) => active.add(value),
			remove: (...values: string[]) => values.forEach(value => active.delete(value))
		} } });
		setTheme('dark');
		expect(active).toEqual(new Set(['t-dark']));
		expect(setItem).toHaveBeenCalledWith('mapcraft-theme', 'dark');
		setTheme('light');
		expect(active).toEqual(new Set(['t-light']));
		applyTheme('system');
		expect(active.size).toBe(0);
	});
});
