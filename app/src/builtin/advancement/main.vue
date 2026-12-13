<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { McButton, McDialog, McEmpty, McIcon, McInput, McMenu, McSegmented, McSplitter, McSplitterHandle, McSplitterPanel, McSwitch, McTree } from '@/app/ui';
import type { TreeNode } from '@/app/ui/McTree.vue';
import type { Advancement } from '@/app/core/mapFile';
import { useMapEditor } from '@/app/useMapEditor';
import { vanillaAdvancement } from '@/app/gameData';
import { buildTabs, fromVanilla, childrenOf, liftChildren, listenerCounts, flowsListening, newDetector, newProgress, nextId, plainText, removeBranch, reparent, type TabNode } from './ops';
import { useTriggerLabel } from './labels';
import TabCanvas from './components/canvas/TabCanvas.vue';
import VanillaCanvas from './components/canvas/VanillaCanvas.vue';
import CreateDialog from './components/CreateDialog.vue';
import Inspector from './components/Inspector.vue';

const route = useRoute();
const { capLabel, label } = useTriggerLabel();
const { t, toast, data, saveError, save, saveUndoable, ready } = useMapEditor('advancement', () => {
	if (!selected.value) selId.value = undefined;
});
const m = (key: string, params: Record<string, unknown> = {}) => t(`builtin.advancement.main.${key}`, params);

const advancements = computed(() => data.value?.advancements ?? []);
const selId = ref<number>();
const selected = computed(() => advancements.value.find((a) => a.id === selId.value));
const listening = computed(() => (data.value && selected.value ? flowsListening(data.value, selected.value.id) : []));
const search = ref('');

const FRAME_ICON = { task: 'square', goal: 'circle', challenge: 'diamond' } as const;
const text = (a: Advancement) => (a.kind === 'progress' ? plainText(a.display.title) || a.name : a.name);

function hit(a: Advancement): boolean {
	const q = search.value.trim().toLowerCase();
	return !q || `${text(a)} ${a.name} #${a.id}`.toLowerCase().includes(q);
}

function tabItem(n: TabNode): TreeNode | undefined {
	const kids = n.children.map(tabItem).filter((x): x is TreeNode => !!x);
	if (!hit(n.adv) && !kids.length) return undefined;
	return { id: `a:${n.adv.id}`, label: text(n.adv), icon: FRAME_ICON[n.adv.display.frame], kind: 'k-adv', meta: `#${n.adv.id}`, children: kids.length ? kids : undefined };
}

// Overrides and what hangs under them live in the vanilla view, the rest in the map tabs.
const roots = computed(() => buildTabs(advancements.value));
const mapTabs = computed(() => roots.value.filter((n) => !n.adv.override));
const ids = (n: TabNode): number[] => [n.adv.id, ...n.children.flatMap(ids)];
const inVanilla = computed(() => new Set(roots.value.filter((n) => n.adv.override).flatMap(ids)));
const view = ref<'map' | 'vanilla'>('map');
watch(selId, (id) => {
	if (id === undefined || !selected.value) return;
	if (selected.value.kind === 'progress') view.value = inVanilla.value.has(id) ? 'vanilla' : 'map';
});
const views = computed(() => [{ value: 'map', label: m('view.map') }, { value: 'vanilla', label: m('view.vanilla') }]);

const items = computed<TreeNode[]>(() => {
	const counts = data.value ? listenerCounts(data.value) : new Map<number, number>();
	const tabs = mapTabs.value.map(tabItem).filter((x): x is TreeNode => !!x);
	const overrides = roots.value.filter((n) => n.adv.override).map(tabItem).filter((x): x is TreeNode => !!x);
	const detectors = advancements.value.filter((a) => a.kind === 'detector' && hit(a)).map((a): TreeNode => ({
		id: `a:${a.id}`, label: `${capLabel(a.criteria[0]?.trigger ?? '')} · ${a.name}`, icon: 'bolt', kind: 'k-adv', meta: `#${a.id} · ▸${counts.get(a.id) ?? 0}`
	}));
	return [
		...(tabs.length ? [{ id: 'g:tabs', label: m('tabs'), children: tabs }] : []),
		...(overrides.length ? [{ id: 'g:over', label: m('overrides'), children: overrides }] : []),
		...(detectors.length ? [{ id: 'g:det', label: m('detectors'), children: detectors }] : [])
	];
});

const flat = (nodes: TreeNode[]): TreeNode[] => nodes.flatMap((n) => [n, ...flat(n.children ?? [])]);
const treeSel = computed<TreeNode | undefined>({
	get: () => flat(items.value).find((n) => n.id === `a:${selId.value}`),
	set(n) {
		if (n?.id.startsWith('a:')) selId.value = Number(n.id.slice(2));
	}
});

// Every group and tab opens the first time it appears; the user's collapsing is kept afterwards.
const expanded = ref<string[]>([]);
const seen = new Set<string>();
watch(items, (list) => {
	for (const n of flat(list).filter((x) => x.children && !seen.has(x.id))) {
		seen.add(n.id);
		expanded.value = [...expanded.value, n.id];
	}
}, { immediate: true });

const menu = computed(() => [
	{ id: 'tab', label: m('newTab'), icon: 'dataset' },
	{ id: 'detector', label: m('newDetector'), icon: 'bolt' }
]);

function edit(fn: (a: Advancement) => void) {
	if (!selected.value) return;
	fn(selected.value);
	void save();
}

function reparentSelected(parent: number | undefined) {
	if (selected.value && reparent(advancements.value, selected.value.id, parent)) void save();
}

function addChild(parent: number) {
	const list = advancements.value;
	const a = { ...newProgress(list, `advancement_${nextId(list)}`), parent };
	list.push(a);
	selId.value = a.id;
	void save();
}

function dropOn(id: number, parent: number) {
	if (reparent(advancements.value, id, parent)) void save();
	else toast.error(t('builtin.advancement.canvas.refused'));
}

function setHideVanilla(on: boolean) {
	if (!data.value) return;
	data.value.advancement_settings = { hide_vanilla: on };
	void save();
}

const createOpen = ref(false);
const createKind = ref<'tab' | 'detector'>('tab');

function startCreate(kind: 'tab' | 'detector') {
	createKind.value = kind;
	createOpen.value = true;
}

async function override(id: string) {
	const v = await vanillaAdvancement(id);
	if (!v) return toast.error(t('builtin.advancement.main.vanilla.noJar'));
	const a = fromVanilla(advancements.value, id, structuredClone(v.raw), v.lang);
	advancements.value.push(a);
	selId.value = a.id;
	void save();
}

function create(name: string, trigger: string) {
	const list = advancements.value;
	const a = createKind.value === 'tab' ? newProgress(list, name) : newDetector(list, name, trigger);
	list.push(a);
	selId.value = a.id;
	void save();
}

const branchOpen = ref(false);
const branchId = ref(0);
const nameOf = (id: number) => advancements.value.find((a) => a.id === id)?.name ?? String(id);

function askRemove(id: number) {
	if (!childrenOf(advancements.value, id)) return remove(id, 'branch');
	branchId.value = id;
	branchOpen.value = true;
}

function remove(id: number, mode: 'branch' | 'lift') {
	branchOpen.value = false;
	const name = nameOf(id);
	data.value!.advancements = mode === 'lift' ? liftChildren(advancements.value, id) : removeBranch(advancements.value, id);
	if (!selected.value) selId.value = undefined;
	void saveUndoable(m('deleted', { name }));
}

// ?id=<n> selects that advancement (links from flows); ?new=detector opens the create dialog on a detector.
watch(() => route.query.id, async (id) => {
	await ready();
	if (id !== undefined && advancements.value.some((a) => a.id === Number(id))) selId.value = Number(id);
}, { immediate: true });
watch(() => route.query.new, (k) => {
	if (k === 'detector') startCreate('detector');
}, { immediate: true });
</script>
<template>
	<McSplitter direction="horizontal" class="ed-root">
		<McSplitterPanel :default-size="22" :min-size="14" class="ed-side">
			<div class="ed-bar">
				<McInput v-model="search" :placeholder="m('search')" :aria-label="m('search')" class="grow" />
				<McMenu type="dropdown" :items="menu" @select="startCreate($event as 'tab' | 'detector')">
					<McButton variant="primary" icon="add" :label="m('new')" />
				</McMenu>
			</div>
			<McTree v-model="treeSel" v-model:expanded="expanded" :items="items" class="ed-list" />
			<div v-if="!advancements.length" class="ed-muted ed-pad">{{ m('emptyHint') }}</div>
			<div v-else-if="!items.length" class="ed-muted ed-pad">{{ m('noMatch') }}</div>
			<div class="column gap-1 p-2 foot">
				<McSwitch :model-value="!!data?.advancement_settings?.hide_vanilla" :label="m('hideVanilla')" @update:model-value="setHideVanilla" />
				<div class="ed-muted">{{ m('hideVanillaHint') }}</div>
			</div>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="48" :min-size="30" class="centre">
			<div class="cbar"><McSegmented v-model="view" :options="views" :aria-label="m('view.label')" /></div>
			<VanillaCanvas v-if="view === 'vanilla' && data" class="cbody" :map="data" :selected="selId" @select="selId = $event" @override="override" @remove="askRemove" />
			<template v-else-if="selected && !inVanilla.has(selected.id)">
				<div v-if="selected.kind === 'detector'" class="sentence">
					<p>
						{{ m('detector.when') }}
						<b class="part">{{ label(selected.criteria[0]?.trigger ?? '') }}</b>
						{{ m('detector.arrow') }}
						<b class="part">{{ m('detector.flows', { n: listening.length }) }}</b>
					</p>
					<p class="ed-muted">{{ m('detector.help') }}</p>
				</div>
				<TabCanvas v-else class="cbody" :tabs="mapTabs" :selected="selected.id" @select="selId = $event" @add="addChild" @reparent="dropOn" />
			</template>
			<McEmpty v-else icon="dataset" :title="advancements.length ? m('select') : m('emptyTitle')" />
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="30" :min-size="20" class="ed-side ed-right">
			<template v-if="selected && data">
				<header class="ed-head">
					<b class="ed-name">{{ selected.name }}</b>
					<span class="grow" />
					<span v-if="saveError" class="ed-err" :title="saveError"><McIcon name="error" :size="16" />{{ m('saveFail') }}</span>
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="m('deleteAction')" @click="askRemove(selected.id)" />
				</header>
				<Inspector :adv="selected" :map="data" @edit="edit" @reparent="reparentSelected" />
			</template>
			<McEmpty v-else icon="dataset" :title="m(selId !== undefined && selId < 0 ? 'vanilla.pick' : 'select')" />
		</McSplitterPanel>
	</McSplitter>
	<CreateDialog v-model:open="createOpen" :kind="createKind" @create="create" />
	<McDialog
		v-model:open="branchOpen" :title="m('branch.title', { name: nameOf(branchId) })" :description="m('branch.text', { n: childrenOf(advancements, branchId) })"
		:close-label="m('branch.cancel')"
	>
		<template #footer>
			<McButton variant="ghost" :label="m('branch.cancel')" @click="branchOpen = false" />
			<McButton :label="m('branch.lift')" @click="remove(branchId, 'lift')" />
			<McButton variant="danger" :label="m('branch.deleteBranch')" @click="remove(branchId, 'branch')" />
		</template>
	</McDialog>
</template>

<style scoped>
.foot { border-top: 1px solid var(--border); }
.centre { position: relative; min-height: 0; overflow: auto; display: flex; flex-direction: column; }
.cbar { flex: none; padding: 6px 8px; border-bottom: 1px solid var(--border); }
.cbody { flex: 1; min-height: 0; }
.sentence { padding: 32px; font-size: 18px; line-height: 1.6; }
.part { color: var(--kind-adv); }
</style>
