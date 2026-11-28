<template>
	<McSplitter direction="horizontal" class="full-height">
		<McSplitterPanel :default-size="20" :min-size="15">
			<sidenav-component
				:list="cutsceneList"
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
					@generate="generateCutscene()"
				/>
				<template v-if="cutsceneSelected">
					<point-component
						v-for="point of cutsceneSelected.points"
						:key="point.point"
						:model-value="point"
						:disable="cutsceneSelected.points[cutsceneSelected.points.length - 1].point === point.point"
						@delete="removePoint"
					/>
					<button type="button" class="add-point" aria-label="Add point" @click="addPoint()"><McIcon name="add" :size="18" /></button>
				</template>
			</div>
		</McSplitterPanel>
	</McSplitter>
</template>

<script lang="ts">
import { onShellCommand } from '@/app/shellWatch';
import { openFunction } from '@/app/editor';
import { useToast, McSplitter, McSplitterPanel, McSplitterHandle, McIcon } from '@/app/ui';
import { useI18n } from 'vue-i18n';
import { defineComponent, onBeforeMount, onUnmounted, onMounted, ref, toRaw, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { mapStore } from '@/store/map';
import { capitalize } from '@/app/plugins/app';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore } from '@/app/history';
import type { MapData } from '@/app/core/mapFile';
import { cutscene, cutsceneInterface, transition } from './interface';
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
		const splitter = ref<number>(20);
		const cutsceneList = ref<cutsceneInterface[]>([]);
		const cutsceneSelected = ref<cutscene | null>(null);
		let saveCutscene: ReturnType<typeof setInterval>; // eslint-disable-line no-undef
		let mapDir = '';
		let data: MapData;

		// The yaml stores cutscenes and their ordered points; the UI works on copies and writes them back on save.
		const persist = async () => {
			const sel = cutsceneSelected.value;
			const c = sel && data.cutscenes.find((e) => e.id === sel.cutscene.id);
			if (sel && c) {
				Object.assign(c, {
					name: sel.cutscene.name, description: sel.cutscene.description, duration: sel.cutscene.duration,
					position: sel.option.end === 'last' ? 1 : 0,
					points: toRaw(sel.points).map(({ x, y, z, rx, ry, duration, transition }) =>
						({ x: Number(x), y: Number(y), z: Number(z), rx: Number(rx), ry: Number(ry), duration: Number(duration), transition })),
				});
			}
			await saveMapData(mapDir, data);
		};

		const openFile = async (type: 'start' | 'during' | 'end') => {
			if (!cutsceneSelected.value)
				return;
			try {
			await persist(); // writes the .mcfunction files
			await openFunction(`${mapDir}/datapacks/mapcraft-data/data/mapcraft-data/function/cutscene/${cutsceneSelected.value.cutscene.id}/${type}.mcfunction`);
			} catch (error) { toast.error(String(error)); }
		};

		//#region Cutscene
		const getCutscenes = () => {
			cutsceneList.value = data.cutscenes.map((c) => ({
				id: c.id, name: c.name, tag: c.tag, duration: c.duration, description: c.description, position: c.position,
			}));
		};

		const createCutscene = async (name: string) => {
			const id = Math.max(0, ...data.cutscenes.map((e) => e.id)) + 1;
			data.cutscenes.push({ id, name, tag: `Cutscene_${id}`, description: '', duration: 0, position: 0, points: [] });
			await saveMapData(mapDir, data);
			getCutscenes();
		};

		const deleteCutscene = async (id: number) => {
			data.cutscenes = data.cutscenes.filter((e) => e.id !== id);
			if (cutsceneSelected.value?.cutscene.id === id)
				cutsceneSelected.value = null;
			await saveMapData(mapDir, data);
			getCutscenes();
		};

		const selectCutscene = (index: number) => {
			const c = cutsceneList.value[index];
			cutsceneSelected.value = {
				cutscene: c,
				points: (data.cutscenes.find((e) => e.id === c.id)?.points ?? []).map((p, point) => ({
					...p, cutsceneId: c.id, point, transition: p.transition.replace(/_/g, '-') as transition,
				})),
				option: { end: c.position === 1 ? 'last' : 'origin' }
			};
		};

		const persistOrToast = (fail: string) => persist()
			.catch((e) => {
				console.error('cutscene', e);
				toast.error(capitalize(t(fail)));
			});

		// Saving the map data regenerates the data pack, so generate and save are the same action.
		const generateCutscene = () => {
			if (cutsceneSelected.value)
				persistOrToast('builtin.cutscene.content.menu.generate.fail');
		};
		//#endregion Cutscene

		//#region Point
		const addPoint = (d?: { point: number[], rotation: number[] }) => {
			if (!cutsceneSelected.value)
				return;
			const points = cutsceneSelected.value.points;
			points.push({
				cutsceneId: cutsceneSelected.value.cutscene.id,
				point: points.length,
				x: d?.point[0] ?? 0,
				y: d?.point[1] ?? 0,
				z: d?.point[2] ?? 0,
				rx: d?.rotation[0] ?? 0,
				ry: d?.rotation[1] ?? 0,
				duration: 0,
				transition: 'linear'
			});
		};

		const removePoint = (pointId: number) => {
			if (!cutsceneSelected.value)
				return;
			const points = cutsceneSelected.value.points;
			points.splice(points.findIndex((p) => p.point === pointId), 1);
			points.forEach((p, i) => p.point = i);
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
			const index = cutsceneList.value.findIndex((e) => e.id === Number(id));
			if (id !== undefined && index !== -1 && cutsceneSelected.value?.cutscene.id !== Number(id)) selectCutscene(index);
		};
		watch(() => route.query.id, openId);

		// Points come from the in-game cursor through the log command bridge.
		const shellCommand  = (command: ipcCommand) => {
			if (command.ret.command === shell.name && command.ret.data?.type === 'open') {
				void router.replace({ query: { id: String(command.ret.data.id) } });
				return;
			}
			if (command.ret.command === shell.name
				&& command.ret.data
				&& cutsceneSelected.value
				&& command.ret.data.type === 'add-point')
				addPoint(command.ret.data.coordinates);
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
		});

		onMounted(() => {
			unsubscribe = onShellCommand(shellCommand);
			watch(cutsceneSelected, (val) => {
				if (val)
					val.cutscene.duration = val.points.reduce((sum, e) => sum + Number(e.duration), 0);
			}, { deep: true });
		});

		onUnmounted(() => {
			unsubscribe();
			offRestore();
			clearInterval(saveCutscene as any);
			saveData();
		});

		return {
			splitter,
			cutsceneList,
			cutsceneSelected,

			openFile,
			getCutscenes,
			createCutscene,
			deleteCutscene,
			selectCutscene,
			generateCutscene,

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
