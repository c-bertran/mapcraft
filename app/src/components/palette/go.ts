import { globalStore } from '@/store/global';
import { builtinList } from '@/builtin/front';
import router from '@/router/index';
import type { Target } from '@/app/palette';

export function goTo(path: string, query?: Record<string, string>): void {
	const b = builtinList.find((e) => `/${e.path}` === path);
	globalStore().plugin = b ? { name: b.name, path: b.path } : null;
	void router.push({ path, query });
}

export const goTarget = (t: Extract<Target, { path: string }>): void => goTo(t.path, t.query);
