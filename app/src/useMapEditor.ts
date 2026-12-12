import { onBeforeMount, onBeforeUnmount, ref, toRaw } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from '@/app/ui';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore, undo } from '@/app/history';
import { mapStore } from '@/store/map';
import type { MapData } from '@/app/core/mapFile';

export const currentMapDir = () =>
	mapStore()
		.getMapPath()
		.datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');

export function useMapEditor(name: string, onLoad?: (data: MapData) => void) {
	const { t } = useI18n();
	const toast = useToast();
	const mapDir = currentMapDir();
	const data = ref<MapData>();
	const saveError = ref('');
	let ready = Promise.resolve();

	const fail = (e: unknown) => {
		console.error(name, e);
		toast.error(String(e));
	};

	const load = () => loadMapData(mapDir)
		.then((m) => {
			data.value = m;
			onLoad?.(m);
		})
		.catch(fail);

	const save = () => saveMapData(mapDir, toRaw(data.value!))
		.then(() => {
			saveError.value = '';
		})
		.catch((e) => {
			saveError.value = String(e);
			fail(e);
		});

	const saveUndoable = (message: string) => saveMapData(mapDir, toRaw(data.value!))
		.then(() =>
			toast.info(message, {
				action: {
					label: t('app.undo'),
					run: () => {
						void undo().catch(fail);
					},
				},
			}),
		)
		.catch(fail);

	let offRestore = () => {};
	onBeforeMount(() => {
		ready = load();
		offRestore = onRestore(() => {
			ready = load();
		});
	});
	onBeforeUnmount(() => offRestore());

	return { t, toast, mapDir, data, saveError, fail, load, save, saveUndoable, ready: () => ready };
}
