<template>
 <McSplitter direction="vertical" class="adv-layout">
  <McSplitterPanel :default-size="50" :min-size="20"><McSplitter direction="horizontal" class="adv-workspace">
   <McSplitterPanel :default-size="25" :min-size="20"><aside class="adv-list">
    <McButton icon="add" aria-label="Add advancement" @click="addAdvancement()" />
    <button v-for="(adv, index) of advancementsList" :key="adv.data.id" type="button" :class="{ 'select-adv': index === indexAdv }" @click="selectAdvancement(index)">{{ adv.data.name }}</button>
   </aside></McSplitterPanel><McSplitterHandle />
   <McSplitterPanel :default-size="75"><section class="adv-tree" v-if="indexAdv >= 0">
    <div class="top"><McInput v-model="advancementsList[indexAdv].data.name" label="Name" class="input" />
     <div><McButton icon="save" aria-label="Save" @click="saveAll()" /> <McButton icon="construction" aria-label="Generate" @click="generateAdvancement()" /> <McButton variant="danger" icon="delete" aria-label="Delete" @click="deleteFile()" /></div>
    </div>
    <div v-if="advancementsList[indexAdv].data" class="bottom column"><graph-tree :key="calcChildNumber(advancementsList[indexAdv].data)" :advancement="advancementsList[indexAdv].data.data" :last-line="['root']" :root="true" /></div>
   </section></McSplitterPanel>
  </McSplitter></McSplitterPanel><McSplitterHandle />
  <McSplitterPanel :default-size="50"><div v-if="selectedAdvancement && isEdit" class="edit">
   <nav class="left-menu" aria-label="Advancement sections">
    <button v-if="selectedAdvancement.isRoot" type="button" :aria-pressed="tab === 'root'" @click="tab = 'root'">Root</button>
    <button v-for="section in ['title', 'criteria', 'requirements', 'rewards'] as const" :key="section" type="button" :aria-pressed="tab === section" @click="tab = section">{{ section === 'title' ? 'Display' : section }}</button>
   </nav>
   <div :key="selectedAdvancement.child.id" class="def">
    <tab-root v-if="tab === 'root' && selectedAdvancement.isRoot" v-model="advancementsList[indexAdv].data" />
    <tab-display v-else-if="tab === 'title'" @update="saveAdvancement()" />
    <tab-criteria v-else-if="tab === 'criteria'" />
    <tab-requirements v-else-if="tab === 'requirements'" />
    <tab-rewards v-else-if="tab === 'rewards'" />
   </div>
  </div></McSplitterPanel>
 </McSplitter>
</template>

<script lang="ts">
import { computed, defineComponent, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { capitalize } from '@/app/plugins/app';
import { useToast, McButton, McInput, McSplitter, McSplitterPanel, McSplitterHandle } from '@/app/ui';
import { mapStore } from '@/store/map';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore } from '@/app/history';
import type { MapData } from '@/app/core/mapFile';
import {
	adv,
	getChild,
	saveChild,
	selectedAdvancement,
	calcNumberOfChild,
	initChild
} from './lib/handleAdv';
import reduceJson from './lib/reduceJson';
import { main } from './model';
import { advancementsList, indexAdv, selectedNode, resetStore } from './store';

import GraphTree from './components/graph/tree.vue';
import TabRoot from './components/tab/root.vue';
import TabDisplay from './components/tab/display/display.vue';
import TabCriteria from './components/tab/criteria/main.vue';
import TabRequirements from './components/tab/requirements.vue';
import TabRewards from './components/tab/rewards.vue';

export default defineComponent({
	name: 'Advancement',
	components: {
        McButton, McInput, McSplitter, McSplitterPanel, McSplitterHandle,
		GraphTree,
		TabRoot,
		TabDisplay,
		TabCriteria,
		TabRequirements,
		TabRewards
	},
	setup () {
		const toast = useToast();
		const { t } = useI18n();
		const store = mapStore();
		const route = useRoute();
		const idOfRoot = 0;
		const tab = ref<'root' | 'title' | 'criteria' | 'requirements' | 'rewards'>('root');
		let autosaveInterval: NodeJS.Timer; // eslint-disable-line no-undef
		let mapDir = '';
		let map: MapData | undefined;
		// the yaml keeps {background, data: <tree>} per advancement; id/name are runtime-only
		const persist = async () => {
			if (!map) return;
			map.advancements = advancementsList.value.map(({ data }) => {
				const { id: _id, name, telemetry: _t, ...rest } = reduceJson(data) as main;
				return { name: name || 'advancement', data: rest };
			});
			await saveMapData(mapDir, map);
		};

		const selectAdvancement = (index: number) => {
			if (indexAdv.value !== -1)
				saveFile();
			indexAdv.value = index;
			selectedNode.value = null;
			selectedAdvancement.value = {} as adv;
			if (!Object.prototype.hasOwnProperty.call(advancementsList.value[indexAdv.value].data, 'data'))
				initChild(advancementsList.value[indexAdv.value].data);
			else
				calcNumberOfChild(advancementsList.value[indexAdv.value].data);
		};
		const calcChildNumber = (main: main) => (main.data && main.data.children)
			? main.data.children.length
			: 0;
		const addAdvancement = () => {
			let n = advancementsList.value.length + 1;
			while (advancementsList.value.some((e) => e.path === `advancement_${n}`)) n++;
			const name = `advancement_${n}`;
			advancementsList.value.push({ path: name, data: { id: name, name, background: 'minecraft:textures/gui/advancements/backgrounds/stone.png' } as main });
		};

		const saveFile = async (autosave = false) => {
			if (indexAdv.value === -1)
				return;
			persist()
				.catch((e) => {
					console.error(e);
					if (e.code)
						toast.error(capitalize(t('builtin.advancement.main.fsError')));
					else
						toast.error(autosave
							? capitalize(t('builtin.advancement.main.autosave.fail'))
							: capitalize(t('builtin.advancement.main.save.fail')));
				});
		};
		const deleteFile = () => {
			if (indexAdv.value === -1)
				return;
			advancementsList.value.splice(indexAdv.value, 1);
			indexAdv.value = -1;
			persist()
				.catch((e) => {
					console.error(e);
					if (e.code)
						toast.error(capitalize(t('builtin.advancement.main.rmError')));
					else
						toast.error(capitalize(t('builtin.advancement.main.delete.fail')));
				});
		};

		const saveAdvancement = () => {
			if (indexAdv.value >= 0
				&& Object.keys(selectedAdvancement.value).length > 0
				&& 'child' in selectedAdvancement.value
				&& 'id' in selectedAdvancement.value.child
				&& selectedAdvancement.value.child.id !== '__DEFINE__'
			)
				saveChild(advancementsList.value[indexAdv.value].data);
		};
		const saveAll = (autosave = false) => {
			saveAdvancement();
			saveFile(autosave);
		};

		const generateAdvancement = () => {
			if (indexAdv.value < 0)
				return;
			persist()
				.catch(() => toast.error(capitalize(t('builtin.advancement.main.generate.fail'))));
		};

		const isEdit = computed(() => advancementsList.value.length > 0 && indexAdv.value >= 0 && Object.keys(selectedAdvancement.value).length > 0);

		// ?name=<advancement> (palette): select it once the list is loaded
		let ready: Promise<void> = Promise.resolve();
		const selectFromQuery = async () => {
			await ready;
			const i = advancementsList.value.findIndex((a) => a.data.name === route.query.name);
			if (i !== -1 && i !== indexAdv.value) selectAdvancement(i);
		};
		watch(() => route.query.name, selectFromQuery);

		let offRestore = () => {};
		onBeforeMount(() => {
			resetStore(true);
			// <save>/<map>/datapacks/mapcraft-data/data/mapcraft-data -> <save>/<map>
			mapDir = store.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
			const load = () => loadMapData(mapDir)
				.then((m) => {
					map = m;
					advancementsList.value = m.advancements.map((a) => ({ path: a.name, data: { id: a.name, name: a.name, ...a.data } as main }));
				})
				.catch((e) => console.error(e));
			ready = load();
			offRestore = onRestore(() => { resetStore(true); ready = load(); }); // undo/redo rewrote the file: drop the selection
			void selectFromQuery();
			autosaveInterval = setInterval(() => saveAll(true), 300000); // 5min
			watch(selectedNode, (node) => {
				if (!node)
					return;
				if (Object.keys(selectedAdvancement.value).length)
					saveAdvancement();
				getChild(advancementsList.value[indexAdv.value].data, node);
				if (!selectedAdvancement.value.isRoot && tab.value === 'root')
					tab.value = 'title';
			});
		});

		onBeforeUnmount(() => {
			offRestore();
			clearInterval(autosaveInterval as any);
			saveAll();
			resetStore(true);
		});

		return {
			splitter: ref(50),
			splitterTree: ref(25),
			idOfRoot,
			advancementsList,
			indexAdv,
			selectedAdvancement,
			tab,

			selectAdvancement,
			addAdvancement,
			calcChildNumber,

			saveFile,
			deleteFile,
			saveAdvancement,
			saveAll,
			generateAdvancement,
			isEdit
		};
	}
});
</script>

<style scoped>
.main {
	display: flex;
  height: 100%;
}
.edit {
	display: flex;
	flex-wrap: nowrap;
	flex-direction: row;
}
.edit div.left-menu {
	width: fit-content;
	position: sticky;
	top: 0;
	height: fit-content;
}
.def {
	width: -webkit-fill-available;
}
.list {
	width: 20vw;
	overflow: auto;
	border-right: 1px solid rgba(150, 150, 150, .5);
	border-bottom: 1px solid rgba(150, 150, 150, .5);
}
.tree {
	width: 80vw;
	border-bottom: 1px solid rgba(150, 150, 150, .5);
}
.top {
	display: inline-flex;
	flex-wrap: nowrap;
	align-items: center;
	width: 100%;
	justify-content: space-around;
	height: 4.5em;
	border-bottom: 1px solid rgba(150, 150, 150, .5);
}
.top > .input {
	width: 40%;
}
.bottom {
	height: calc(100% - 4.5em);
	max-height: calc(100% - 4.5em);
	overflow: auto;
	flex-wrap: nowrap;
}
.button-add-adv {
	margin: 0.2em;
	width: calc(100% - 0.4em);
}
.select-adv {
	background-color: rgba(0,0,0,0.2);
}
.invisible-back {
	background-color: rgba(0,0,0,0);
}
.adv-layout { display:flex; flex-direction:column; height:100%; }
.adv-workspace { display:flex; min-height:40%; flex:1; }
.adv-list { width:100%; overflow:auto; display:flex; flex-direction:column; }
.adv-list button, .left-menu button { padding:8px; color:inherit; background:transparent; border:0; text-align:left; cursor:pointer; }
.adv-tree { flex:1; min-width:0; }
.left-menu { display:flex; flex-direction:column; }
.left-menu [aria-pressed="true"] { background:var(--bg-panel); }
.edit { flex:1; min-height:0; overflow:auto; }
</style>
@/app/store/map
