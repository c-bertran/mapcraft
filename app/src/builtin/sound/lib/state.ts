import { computed, ref, shallowRef, watch } from 'vue';
import type { MapData } from '@/app/core/mapFile';
import { loadMapData, saveMapData } from '@/app/mapData';
import { fileInfo, listFiles, readSound } from './audio';
import type { FileInfo, Kind, SoundEvent } from './model';

export const data = ref<MapData>();
export const mapDir = ref('');
export const files = shallowRef(new Map<string, FileInfo>());
export const selected = ref<string>();
export const tab = ref<'all' | Kind | 'problems'>('all');
export const saveError = ref<string>();

export const current = computed<SoundEvent | undefined>(() => data.value?.sounds.events.find((e) => e.path === selected.value));

let loading = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let saves = Promise.resolve();

export function persist(): Promise<void> {
	clearTimeout(timer);
	if (!data.value || !mapDir.value) {
		return saves;
	}
	const snapshot = JSON.parse(JSON.stringify(data.value)) as MapData;
	saves = saves
		.catch(() => {})
		.then(() => saveMapData(mapDir.value, snapshot))
		.then(() => {
			saveError.value = undefined;
		}, (e) => {
			console.error(e);
			saveError.value = String(e);
		});
	return saves;
}

watch(data, () => {
	if (loading) {
		return;
	}
	clearTimeout(timer);
	timer = setTimeout(persist, 600);
}, { deep: true, flush: 'sync' });

export async function load(dir: string): Promise<void> {
	mapDir.value = dir;
	loading = true;
	try {
		data.value = await loadMapData(dir);
	} finally {
		loading = false;
	}
	await refreshFiles();
}

// Channels matter only where a stereo file breaks positional sound: read them for sfx files.
export async function refreshFiles(): Promise<void> {
	const found = await listFiles(mapDir.value).catch(() => new Map<string, FileInfo>());
	const sfx = new Set((data.value?.sounds.events ?? []).filter((e) => e.kind === 'sfx').flatMap((e) => e.variants.flatMap((v) => v.file ?? [])));
	await Promise.all([...found.keys()].filter((f) => sfx.has(f)).map(async (f) => {
		const info = await readSound(mapDir.value, f).then(fileInfo).catch((): FileInfo => ({}));
		found.set(f, { channels: info.channels, duration: info.duration });
	}));
	files.value = found;
}

export function noteFile(file: string, info: FileInfo): void {
	files.value = new Map(files.value).set(file, info);
}
