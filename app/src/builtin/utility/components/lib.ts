import { textureUrl } from '@/app/gameData';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { capitalize } from '@/app/plugins/app';
import type { QVueGlobals } from 'quasar';
import type { ComposerTranslation } from 'vue-i18n';

export type tabsType = 'blocks' | 'items' | 'entity' | 'tags';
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
	$q: QVueGlobals,
	t: ComposerTranslation,
	e: string
): void => {
	void writeText(e).catch(console.error);
	$q.notify({
		message: capitalize(t('builtin.utility.copy')),
		icon: 'content_paste',
		color: 'teal-7',
		timeout: 1000
	});
};

export const repUnderscore = (e: string): string => e.replaceAll('_', ' ');

// v-lazy-texture="id": inflate the texture from the jar only once the <img> scrolls into view.
const io = new IntersectionObserver((entries) => {
	for (const e of entries) {
		if (!e.isIntersecting)
			continue;
		io.unobserve(e.target);
		const img = e.target as HTMLImageElement;
		textureUrl(img.dataset.tex ?? '').then((u) => { if (u) img.src = u; });
	}
});
export const lazyTexture = {
	mounted: (el: HTMLImageElement, { value }: { value: string }) => { if (value) { el.dataset.tex = value; io.observe(el); } },
	beforeUnmount: (el: HTMLImageElement) => io.unobserve(el)
};
