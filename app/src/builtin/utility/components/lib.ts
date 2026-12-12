import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { capitalize, toPublic } from '@/app/plugins/app';
import { useToast } from '@/app/ui';
import type { ComposerTranslation } from 'vue-i18n';

export type tabsType = 'blocks' | 'items' | 'entity' | 'tags';

export interface list {
	id: string,
	name: string
}

export interface tagEl {
	type: tabsType,
	name: string,
	tag?: string
}

export interface tags {
	id: string,
	tag: string,
	els: tagEl[]
}

export const copyToClipboard = (t: ComposerTranslation, e: string) => {
	void writeText(e)
		.then(() => useToast().info(capitalize(t('builtin.utility.copy'))))
		.catch((error) => useToast().error(String(error)));
};

export const repUnderscore = (e: string) => e.replaceAll('_', ' ');

export const entityImage = (id: string) => toPublic(`/imgs/minecraft/entity/${id.replace('minecraft:', '')}.webp`);

export const matches = (search: string | null, ...texts: string[]) => {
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
	return () => {
		visibility.unobserve(el);
		visibleCallbacks.delete(el);
	};
}
