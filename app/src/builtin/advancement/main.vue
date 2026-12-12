<template>
	<McSplitter direction="horizontal" class="adv-root">
		<McSplitterPanel :default-size="22" :min-size="14" class="adv-side">
			<div class="adv-bar">
				<McInput v-model="search" :placeholder="$t('builtin.advancement.main.search')" :aria-label="$t('builtin.advancement.main.search')" class="grow" />
				<McMenu type="dropdown" :items="menu" @select="startCreate($event as 'tab' | 'detector')">
					<McButton variant="primary" icon="add" :label="$t('builtin.advancement.main.new')" />
				</McMenu>
			</div>
			<McTree v-model="treeSel" v-model:expanded="expanded" :items="items" class="adv-list" />
			<div v-if="!advancements.length" class="adv-muted adv-pad">{{ $t('builtin.advancement.main.emptyHint') }}</div>
			<div v-else-if="!items.length" class="adv-muted adv-pad">{{ $t('builtin.advancement.main.noMatch') }}</div>
			<div class="adv-foot">
				<McSwitch :model-value="!!data?.advancement_settings?.hide_vanilla" :label="$t('builtin.advancement.main.hideVanilla')" @update:model-value="setHideVanilla" />
				<div class="adv-muted">{{ $t('builtin.advancement.main.hideVanillaHint') }}</div>
			</div>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="48" :min-size="30" class="adv-centre">
			<template v-if="selected">
				<div v-if="selected.kind === 'detector'" class="adv-sentence">
					<p>
						{{ $t('builtin.advancement.main.detector.when') }}
						<b class="adv-part">{{ label(selected.criteria[0]?.trigger ?? '') }}</b>
						{{ $t('builtin.advancement.main.detector.arrow') }}
						<b class="adv-part">{{ $t('builtin.advancement.main.detector.flows', { n: listening.length }) }}</b>
					</p>
					<p class="adv-muted">{{ $t('builtin.advancement.main.detector.help') }}</p>
				</div>
				<TabCanvas v-else :list="advancements" :selected="selected.id" @select="selId = $event" @add="addChild" @reparent="dropOn" />
			</template>
			<McEmpty v-else icon="dataset" :title="advancements.length ? $t('builtin.advancement.main.select') : $t('builtin.advancement.main.emptyTitle')" />
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="30" :min-size="20" class="adv-side adv-right">
			<template v-if="selected && data">
				<header class="adv-head">
					<b class="adv-name">{{ selected.name }}</b>
					<span class="grow" />
					<span v-if="saveError" class="adv-err" :title="saveError"><McIcon name="error" :size="16" />{{ $t('builtin.advancement.main.saveFail') }}</span>
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.advancement.main.deleteAction')" @click="askRemove(selected.id)" />
				</header>
				<Inspector :adv="selected" :map="data" @edit="edit" @reparent="reparentSelected" />
			</template>
			<McEmpty v-else icon="dataset" :title="$t('builtin.advancement.main.select')" />
		</McSplitterPanel>
	</McSplitter>
	<CreateDialog v-model:open="createOpen" :kind="createKind" @create="create" />
	<McDialog v-model:open="branchOpen" :title="$t('builtin.advancement.main.branch.title', { name: branchName })" :description="$t('builtin.advancement.main.branch.text', { n: branchCount })" :close-label="$t('builtin.advancement.main.branch.cancel')">
		<template #footer>
			<McButton variant="ghost" :label="$t('builtin.advancement.main.branch.cancel')" @click="branchOpen = false" />
			<McButton :label="$t('builtin.advancement.main.branch.lift')" @click="remove(branchId, 'lift')" />
			<McButton variant="danger" :label="$t('builtin.advancement.main.branch.deleteBranch')" @click="remove(branchId, 'branch')" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, ref, toRaw, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { McButton, McDialog, McEmpty, McIcon, McInput, McMenu, McSplitter, McSplitterHandle, McSplitterPanel, McSwitch, McTree, useToast } from '@/app/ui';
import type { TreeNode } from '@/app/ui/McTree.vue';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore, undo } from '@/app/history';
import { mapStore } from '@/store/map';
import type { Advancement, MapData } from '@/app/core/mapFile';
import { buildTabs, childrenOf, liftChildren, listenerCounts, flowsListening, newDetector, newProgress, nextId, plainText, removeBranch, reparent, type TabNode } from './ops';
import { useTriggerLabel } from './labels';
import TabCanvas from './components/canvas/TabCanvas.vue';
import CreateDialog from './components/CreateDialog.vue';
import Inspector from './components/Inspector.vue';

// List | centre | inspector. Every edit mutates the reactive MapData and saves it; undo/redo reload through onRestore.
const { t } = useI18n();
const toast = useToast();
const route = useRoute();
const { capLabel, label } = useTriggerLabel();
const mapDir = mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');

const data = ref<MapData>();
const advancements = computed(() => data.value?.advancements ?? []);
const selId = ref<number>();
const selected = computed(() => advancements.value.find((a) => a.id === selId.value));
const listening = computed(() => (data.value && selected.value ? flowsListening(data.value, selected.value.id) : []));
const search = ref('');

// Tree of the list: group nodes "g:*", advancements "a:<id>".
const FRAME_ICON = { task: 'square', goal: 'circle', challenge: 'diamond' } as const;
const text = (a: Advancement) => (a.kind === 'progress' ? plainText(a.display.title) || a.name : a.name);
const hit = (a: Advancement) => { const q = search.value.trim().toLowerCase(); return !q || `${text(a)} ${a.name} #${a.id}`.toLowerCase().includes(q); };
const tabItem = (n: TabNode): TreeNode | undefined => {
	const kids = n.children.map(tabItem).filter((x): x is TreeNode => !!x);
	if (!hit(n.adv) && !kids.length) return;
	return { id: `a:${n.adv.id}`, label: text(n.adv), icon: FRAME_ICON[n.adv.display.frame], kind: 'k-adv', meta: `#${n.adv.id}`, children: kids.length ? kids : undefined };
};
const items = computed<TreeNode[]>(() => {
	const counts = data.value ? listenerCounts(data.value) : new Map<number, number>();
	const tabs = buildTabs(advancements.value).map(tabItem).filter((x): x is TreeNode => !!x);
	const dets = advancements.value.filter((a) => a.kind === 'detector' && hit(a)).map((a): TreeNode => ({
		id: `a:${a.id}`, label: `${capLabel(a.criteria[0]?.trigger ?? '')} · ${a.name}`, icon: 'bolt', kind: 'k-adv', meta: `#${a.id} · ▸${counts.get(a.id) ?? 0}`
	}));
	return [
		...(tabs.length ? [{ id: 'g:tabs', label: t('builtin.advancement.main.tabs'), children: tabs }] : []),
		...(dets.length ? [{ id: 'g:det', label: t('builtin.advancement.main.detectors'), children: dets }] : [])
	];
});
const flat = (ns: TreeNode[]): TreeNode[] => ns.flatMap((n) => [n, ...flat(n.children ?? [])]);
const treeSel = computed<TreeNode | undefined>({
	get: () => flat(items.value).find((n) => n.id === `a:${selId.value}`),
	set: (n) => { if (n?.id.startsWith('a:')) selId.value = Number(n.id.slice(2)); }
});
const expanded = ref<string[]>([]);
const seen = new Set<string>();
// Every group and tab opens the first time it appears; the user's collapsing is kept afterwards.
watch(items, (list) => {
	for (const n of flat(list)) if (n.children && !seen.has(n.id)) { seen.add(n.id); expanded.value = [...expanded.value, n.id]; }
}, { immediate: true });

const menu = computed(() => [
	{ id: 'tab', label: t('builtin.advancement.main.newTab'), icon: 'dataset' },
	{ id: 'detector', label: t('builtin.advancement.main.newDetector'), icon: 'bolt' }
]);

const saveError = ref('');
const errorNotif = (e: unknown) => { toast.error(String(e)); console.error('advancement', e); };
let ready = Promise.resolve();
const save = () => saveMapData(mapDir, toRaw(data.value!)).then(() => { saveError.value = ''; }).catch((e) => { saveError.value = String(e); errorNotif(e); });
const edit = (fn: (a: Advancement) => void) => { if (selected.value) { fn(selected.value); void save(); } };
const reparentSelected = (parent: number | undefined) => { if (selected.value && reparent(advancements.value, selected.value.id, parent)) void save(); };
// Canvas edits: a new child of the given tab node, and a drag-and-drop reparent (a cycle is refused, the canvas snaps back).
const addChild = (parent: number) => {
	const list = advancements.value;
	const a = { ...newProgress(list, `advancement_${nextId(list)}`), parent };
	list.push(a);
	selId.value = a.id;
	void save();
};
const dropOn = (id: number, parent: number) => {
	if (reparent(advancements.value, id, parent)) void save();
	else toast.error(t('builtin.advancement.canvas.refused'));
};
const setHideVanilla = (on: boolean) => { if (data.value) { data.value.advancement_settings = { hide_vanilla: on }; void save(); } };

const createOpen = ref(false);
const createKind = ref<'tab' | 'detector'>('tab');
const startCreate = (kind: 'tab' | 'detector') => { createKind.value = kind; createOpen.value = true; };
function create(name: string, trigger: string) {
	const list = data.value!.advancements;
	const a = createKind.value === 'tab' ? newProgress(list, name) : newDetector(list, name, trigger);
	list.push(a);
	selId.value = a.id;
	void save();
}

const branchOpen = ref(false);
const branchId = ref(0), branchName = ref(''), branchCount = ref(0);
function askRemove(id: number) {
	const n = childrenOf(advancements.value, id);
	if (!n) return remove(id, 'branch');
	branchId.value = id;
	branchName.value = advancements.value.find((a) => a.id === id)?.name ?? String(id);
	branchCount.value = n;
	branchOpen.value = true;
}
function remove(id: number, mode: 'branch' | 'lift') {
	branchOpen.value = false;
	const name = advancements.value.find((a) => a.id === id)?.name ?? String(id);
	data.value!.advancements = mode === 'lift' ? liftChildren(advancements.value, id) : removeBranch(advancements.value, id);
	if (!selected.value) selId.value = undefined;
	void saveMapData(mapDir, toRaw(data.value!)).then(() => toast.info(t('builtin.advancement.main.deleted', { name }), { action: { label: t('builtin.advancement.main.undo'), run: () => { void undo().catch(errorNotif); } } })).catch(errorNotif);
}

// ?id=<n> selects that advancement (links from flows).
const openId = async (id: unknown) => {
	await ready;
	if (id !== undefined && advancements.value.some((a) => a.id === Number(id))) selId.value = Number(id);
};
watch(() => route.query.id, openId, { immediate: true });
// ?new=detector opens the create dialog on a detector (link from the flow inspector).
watch(() => route.query.new, (k) => { if (k === 'detector') startCreate('detector'); }, { immediate: true });

const load = () => loadMapData(mapDir).then((m) => { data.value = m; if (!selected.value) selId.value = undefined; }).catch(errorNotif);
let offRestore = () => {};
onBeforeMount(() => {
	ready = load();
	offRestore = onRestore(() => { ready = load(); }); // undo/redo rewrote the file; the selection stays when its id still exists
});
onBeforeUnmount(() => offRestore());
</script>

<style scoped>
.adv-root { height: 100%; min-height: 0; }
.adv-side { display: flex; flex-direction: column; min-height: 0; background: var(--bg-panel); border-right: 1px solid var(--border); }
.adv-right { border-right: 0; border-left: 1px solid var(--border); overflow: auto; }
.adv-bar { display: flex; gap: 6px; padding: 8px; }
.adv-list { min-height: 0; overflow: auto; padding: 0 4px; outline: none; display: flex; flex-direction: column; justify-content: flex-start; height: 100%; overflow-x: auto; }
.adv-pad { padding: 10px; }
.adv-muted { color: var(--text-muted); font-size: 11.5px; }
.adv-foot { padding: 8px 10px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; }
.adv-centre { position: relative; min-height: 0; overflow: auto; }
.adv-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid var(--border); font-size: 13px; }
.adv-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adv-err { display: flex; align-items: center; gap: 4px; color: var(--danger); font-size: var(--fs-sm); }
.adv-sentence { padding: 32px; font-size: 18px; line-height: 1.6; }
.adv-part { color: var(--kind-adv); }
</style>
