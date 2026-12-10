import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { capitalize } from '@/app/plugins/app';
import { useToast } from '@/app/ui';
import type { ComposerTranslation } from 'vue-i18n';

export type tabsType = 'blocks' | 'items' | 'entity' | 'entities' | 'tags';
export interface list {
	id: string,
	name: string,
	path: string | undefined
};

export interface tagEl {
	href: string | undefined,
	tag: string | undefined,
	type: tabsType,
	name: string
}

export interface tags {
	id: string,
	tag: string,
	els: tagEl[]
};

export const copyToClipboard = (
	t: ComposerTranslation,
	e: string
): void => {
	void writeText(e).then(() => useToast().info(capitalize(t('builtin.utility.copy'))))
		.catch((error) => useToast().error(String(error)));
};

export const repUnderscore = (e: string): string => e.replaceAll('_', ' ');

/** Case-insensitive search on any of the given texts (shown name, id, tag); an empty search keeps everything. */
export const matches = (search: string | null, ...texts: string[]): boolean => {
	const s = search?.trim().toLowerCase();
	return !s || texts.some((x) => x.toLowerCase().includes(s));
};

const visibleCallbacks = new WeakMap<Element, () => void>();
const visibility = new IntersectionObserver((entries) => {
	for (const entry of entries) {
		if (!entry.isIntersecting) continue;
		visibility.unobserve(entry.target);
		visibleCallbacks.get(entry.target)?.();
		visibleCallbacks.delete(entry.target);
	}
});
export function observeVisible(el: Element, callback: () => void): () => void {
	visibleCallbacks.set(el, callback);
	visibility.observe(el);
	return () => { visibility.unobserve(el); visibleCallbacks.delete(el); };
}
