<template>
	<McSplitter direction="horizontal" class="full-height">
		<McSplitterPanel :default-size="20" :min-size="15">
			<sidenav-component
				:list="cutsceneList"
				:selected="cutsceneSelected?.id ?? -1"
				@created="createCutscene"
				@deleted="deleteCutscene"
				@selected="selectCutscene"
			/>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="80" :min-size="60">
			<div v-if="cutsceneSelected">
				<options
					:model-value="cutsceneSelected"
					@open="openFile"
					@save="saveData"
				/>
				<point-component
					v-for="(key, index) of cutsceneSelected.keys"
					:key="key.uid"
					:model-value="key"
					:index="index"
					@delete="removePoint"
				/>
				<button type="button" class="add-point" aria-label="Add point" @click="addPoint()"><McIcon name="add" :size="18" /></button>
			</div>
		</McSplitterPanel>
	</McSplitter>
</template>

<script lang="ts">
import { onShellCommand } from '@/app/shellWatch';
import { openFunction } from '@/app/editor';
import { useToast, McSplitter, McSplitterPanel, McSplitterHandle, McIcon } from '@/app/ui';
import { useI18n } from 'vue-i18n';
import { defineComponent, onBeforeMount, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { mapStore } from '@/store/map';
import { capitalize } from '@/app/plugins/app';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore } from '@/app/history';
import type { MapData } from '@/app/core/mapFile';
import type { cutscene, cutsceneInterface, transition } from './interface';
import shell from './shell';
import type { ipcCommand } from '@/types';

import Options from './components/option.vue';
import PointComponent from './components/point.vue';
import SidenavComponent from './components/sidenav.vue';

export default defineComponent({
	name: 'CutsceneBuiltin',
	components: {
		McSplitter, McSplitterPanel, McSplitterHandle, McIcon, Options,
		PointComponent,
		SidenavComponent
	},
	setup () {
		let unsubscribe = () => {};
		let offRestore = () => {};
		const toast = useToast();
		const route = useRoute();
		const router = useRouter();
		const { t } = useI18n();
		const storeMap = mapStore();
		const cutsceneList = ref<cutsceneInterface[]>([]);
		const cutsceneSelected = ref<cutscene | null>(null);
		let saveCutscene: ReturnType<typeof setInterval>; // eslint-disable-line no-undef
		let mapDir = '';
		let data: MapData;
		let uid = 0;

		// The yaml stores cutscenes and their keys; the UI works on a copy of the selected one and writes it back on save.
		const persist = async () => {
			const sel = cutsceneSelected.value;
			const i = sel ? data.cutscenes.findIndex((e) => e.id === sel.id) : -1;
			if (sel && i !== -1) {
				const { keys, ...rest }: cutscene = JSON.parse(JSON.stringify(sel));
				data.cutscenes[i] = {
					...rest,
					keys: keys.map(({ t, x, y, z, rx, ry, transition }) => ({ t: Number(t), x: Number(x), y: Number(y), z: Number(z), rx: Number(rx), ry: Number(ry), transition }))
						.sort((a, b) => a.t - b.t),
				};
			}
			await saveMapData(mapDir, data);
		};

		const persistOrToast = (fail: string) => persist()
			.catch((e) => {
				console.error('cutscene', e);
				toast.error(capitalize(t(fail)));
			});

		const openFile = async (type: 'start' | 'during' | 'end') => {
			if (!cutsceneSelected.value)
				return;
			try {
				await persist(); // writes the .mcfunction files
				await openFunction(`${mapDir}/datapacks/mapcraft-data/data/mapcraft-data/function/cutscene/${cutsceneSelected.value.id}/${type}.mcfunction`);
			} catch (error) { toast.error(String(error)); }
		};

		//#region Cutscene
		const getCutscenes = () => {
			cutsceneList.value = data.cutscenes.map((c) => ({ id: c.id, name: c.name }));
		};

		const createCutscene = async (name: string) => {
			const id = Math.max(0, ...data.cutscenes.map((e) => e.id)) + 1;
			data.cutscenes.push({ id, name, description: '', smooth: false, end: { mode: 'origin' }, keys: [] });
			await saveMapData(mapDir, data);
			getCutscenes();
		};

		const deleteCutscene = async (id: number) => {
			data.cutscenes = data.cutscenes.filter((e) => e.id !== id);
			if (cutsceneSelected.value?.id === id)
				cutsceneSelected.value = null;
			await saveMapData(mapDir, data);
			getCutscenes();
		};

		const selectCutscene = async (id: number) => {
			if (cutsceneSelected.value?.id === id) return;
			if (cutsceneSelected.value) await persistOrToast('builtin.cutscene.content.menu.save.fail'); // keep the edits of the one we leave
			const c = data.cutscenes.find((e) => e.id === id);
			if (!c) return;
			cutsceneSelected.value = {
				...structuredClone(c),
				keys: c.keys.map((k) => ({ ...k, uid: uid++, transition: k.transition.replace(/_/g, '-') as transition })),
			};
		};
		//#endregion Cutscene

		//#region Point
		const addPoint = (d?: { point: number[], rotation: number[] }) => {
			const keys = cutsceneSelected.value?.keys;
			if (!keys)
				return;
			const last = keys.length ? Math.max(...keys.map((k) => Number(k.t))) : -1;
			keys.push({
				uid: uid++,
				t: last + 1, // first key at 0, then one second after the last one
				x: d?.point[0] ?? 0,
				y: d?.point[1] ?? 0,
				z: d?.point[2] ?? 0,
				rx: d?.rotation[0] ?? 0,
				ry: d?.rotation[1] ?? 0,
				transition: 'linear'
			});
		};

		const removePoint = (key: number) => {
			const keys = cutsceneSelected.value?.keys;
			if (keys) keys.splice(keys.findIndex((k) => k.uid === key), 1);
		};
		//#endregion Point

		const saveData = (auto = true) => {
			if (!cutsceneSelected.value)
				return;
			persistOrToast(`builtin.cutscene.content.menu.${auto ? 'autosave' : 'save'}.fail`);
		};

		// ?id=<n> (from a clicked overlay label): select that cutscene once the data is loaded
		let loaded: Promise<unknown> = Promise.resolve();
		const openId = async (id: unknown) => {
			await loaded;
			if (id !== undefined && data?.cutscenes.some((e) => e.id === Number(id))) await selectCutscene(Number(id));
		};
		watch(() => route.query.id, openId);

		// Keys come from the in-game cursor through the log command bridge, saved at once so the game can reload them.
		const shellCommand = (command: ipcCommand) => {
			if (command.ret.command !== shell.name || !command.ret.data) return;
			if (command.ret.data.type === 'open') {
				void router.replace({ query: { id: String(command.ret.data.id) } });
				return;
			}
			if (command.ret.data.type === 'add-point' && cutsceneSelected.value) {
				addPoint(command.ret.data.coordinates);
				saveData(false);
			}
		};

		onBeforeMount(() => {
			// <save>/<map>/datapacks/mapcraft-data/data/mapcraft-data -> <save>/<map>
			mapDir = storeMap.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
			loaded = loadMapData(mapDir)
				.then((m) => { data = m; getCutscenes(); })
				.catch((e) => console.error('cutscene', e));
			offRestore = onRestore(() => { // undo/redo rewrote the file: reload and drop the selection
				cutsceneSelected.value = null;
				loaded = loadMapData(mapDir).then((m) => { data = m; getCutscenes(); }).catch((e) => console.error('cutscene', e));
			});
			void loaded.then(() => openId(route.query.id));
			loaded
				.finally(() => saveCutscene = setInterval(saveData, 300000 /* 5min */));
			unsubscribe = onShellCommand(shellCommand);
		});

		onUnmounted(() => {
			unsubscribe();
			offRestore();
			clearInterval(saveCutscene as any);
			saveData();
		});

		return {
			cutsceneList,
			cutsceneSelected,

			openFile,
			createCutscene,
			deleteCutscene,
			selectCutscene,

			addPoint,
			removePoint,

			saveData
		};
	}
});
</script>

<style scoped>
.add-point {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 4em;
	border: dashed 2px;
	margin: 0.5em;
	cursor: pointer;
}
.add-point:hover {
	color: rgb(19, 157, 95);
}
</style>
