import { computed, ref, shallowRef, watch } from 'vue';
import type { MapData } from '@/app/core/mapFile';
import { loadMapData, saveMapData } from '@/app/mapData';
import { fileInfo, listFiles, readSound } from './audio';
import type { FileInfo, Kind, SoundEvent } from './model';

// State of the open sound editor (one at a time): the map, the files on disk, the selection. Edits save after 600 ms.
export const data = ref<MapData>();
export const mapDir = ref('');
export const files = shallowRef(new Map<string, FileInfo>());
export const selected = ref<string>(); // sound path
export const tab = ref<'all' | Kind | 'problems'>('all');
export const saveError = ref<string>();

export const sounds = computed(() => data.value?.sounds);
export const current = computed<SoundEvent | undefined>(() => sounds.value?.events.find((e) => e.path === selected.value));

let loading = false, timer: ReturnType<typeof setTimeout> | undefined, saves = Promise.resolve();
export function persist(): Promise<void> {
	clearTimeout(timer);
	if (!data.value || !mapDir.value) return saves;
	const snapshot = JSON.parse(JSON.stringify(data.value)) as MapData;
	saves = saves.catch(() => {}).then(() => saveMapData(mapDir.value, snapshot)).then(() => { saveError.value = undefined; }, (e) => { console.error(e); saveError.value = String(e); });
	return saves;
}
watch(data, () => { if (!loading) { clearTimeout(timer); timer = setTimeout(persist, 600); } }, { deep: true, flush: 'sync' });

export async function load(dir: string): Promise<void> {
	mapDir.value = dir;
	loading = true;
	try { data.value = await loadMapData(dir); } finally { loading = false; }
	await refreshFiles();
}

// Channels matter only where a stereo file breaks positional sound: read them for sfx files.
export async function refreshFiles(): Promise<void> {
	const found = await listFiles(mapDir.value).catch(() => new Map<string, FileInfo>());
	const sfx = new Set((sounds.value?.events ?? []).filter((e) => e.kind === 'sfx').flatMap((e) => e.variants.flatMap((v) => v.file ?? [])));
	await Promise.all([...found.keys()].filter((f) => sfx.has(f)).map(async (f) => {
		const i = await readSound(mapDir.value, f).then(fileInfo).catch(() => ({}));
		found.set(f, { channels: (i as FileInfo).channels, duration: (i as FileInfo).duration });
	}));
	files.value = found;
}
export const noteFile = (file: string, info: FileInfo): void => { files.value = new Map(files.value).set(file, info); };
