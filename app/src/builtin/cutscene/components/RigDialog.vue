<template>
	<McDialog v-model:open="open" :title="s('rigs')" :close-label="s('rigClose')">
		<div class="rg-root">
			<div class="rg-list">
				<div class="ed-head justify-between">
					<span>{{ s('rigs') }}</span>
					<span class="rg-actions">
						<IconBtn icon="upload_file" :label="s('rigImport')" @click="picker?.click()" />
						<IconBtn icon="add" :label="s('rigAdd')" @click="add" />
					</span>
					<input ref="picker" type="file" accept=".bbmodel,.json" hidden @change="importFile" />
				</div>
				<div v-if="notes.length" class="rg-notes">
					<div v-for="(n, i) in notes" :key="i" class="ed-hint">{{ n }}</div>
				</div>
				<McList v-if="rigs.length" class="ed-list">
					<McRow v-for="r in rigs" :key="r.id" icon="accessibility_new" :selected="r.id === rig?.id" @click="selected = r.id">
						<span class="ed-name grow">{{ r.name }}</span>
						<IconBtn icon="delete" :label="s('rigDelete')" @click.stop="remove(r)" />
					</McRow>
				</McList>
				<McEmpty v-else icon="accessibility_new" :title="s('rigNoRigs')" />
			</div>
			<div v-if="rig" class="rg-main">
				<McInput v-model="rig.name" :label="s('rigName')" :error="rig.name ? undefined : ' '" />
				<div class="ed-hint">{{ s('partSpace') }}</div>
				<McTable :columns="columns" :rows="rows" row-key="i">
					<template #cell-id="{ row }">
						<McInput :model-value="row.part.id" mono :error="error(row.part, 'id')" @update:model-value="rename(row.part, String($event))" />
					</template>
					<template #cell-parent="{ row }">
						<McSelect
							:model-value="row.part.parent ?? NONE"
							:options="parentOptions(row.part)"
							:error="error(row.part, 'parent')"
							@update:model-value="setOpt(row.part, 'parent', String($event), NONE)"
						/>
					</template>
					<template #cell-kind="{ row }">
						<McSegmented
							:model-value="row.part.item === undefined ? 'block' : 'item'"
							:options="s.options(['block', 'item'])"
							:aria-label="s('partKind')"
							@update:model-value="setKind(row.part, $event)"
						/>
					</template>
					<template #cell-ref="{ row }">
						<McInput :model-value="row.part.block ?? row.part.item" mono :error="error(row.part, 'ref')" @update:model-value="setRef(row.part, String($event))" />
					</template>
					<template #cell-model="{ row }">
						<McInput
							v-if="row.part.item !== undefined"
							:model-value="row.part.model ?? ''"
							mono
							:error="error(row.part, 'model')"
							@update:model-value="setOpt(row.part, 'model', String($event), '')"
						/>
					</template>
					<template v-for="key in VECTORS" :key="key" #[`cell-${key}`]="{ row }">
						<div class="rg-vec">
							<McInput
								v-for="axis in [0, 1, 2]"
								:key="axis"
								:model-value="vec(row.part, key)[axis]"
								type="number"
								:step="0.05"
								@update:model-value="setVec(row.part, key, axis, $event)"
							/>
						</div>
					</template>
					<template #cell-del="{ row }">
						<McButton
							variant="ghost"
							:size="24"
							icon="delete"
							:aria-label="s('partDelete')"
							:title="locked(row.part) ?? s('partDelete')"
							:disabled="!!locked(row.part)"
							@click="rig.parts.splice(row.i, 1)"
						/>
					</template>
				</McTable>
				<div><McButton icon="add" :label="s('partAdd')" @click="addPart" /></div>
			</div>
			<McEmpty v-else icon="accessibility_new" :title="s('rigNoRigs')" />
		</div>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { McButton, McDialog, McEmpty, McInput, McList, McRow, McSegmented, McSelect, McTable, useToast } from '@/app/ui';
import { mkdir, remove as removeFile, writeFile } from '@tauri-apps/plugin-fs';
import { env } from '@/app/env';
import { mapPackDir } from '@/app/core/packs';
import { currentMapDir } from '@/app/useMapEditor';
import type { MapData } from '@/app/core/mapFile';
import { convertBbmodel, slug, type BbModel } from '../bbmodel';
import { useSeq, type Rig, type RigPart } from '../interface';
import { PART_ID, partErrors, partUsed, renamePart, rigUsers } from '../rig';
import IconBtn from './IconBtn.vue';

const props = defineProps<{ data: MapData }>();
const open = defineModel<boolean>('open', { default: false });
const s = useSeq();
const toast = useToast();
const NONE = '-';
const VECTORS = ['pivot', 'offset', 'scale'] as const;
const DEFAULT = { pivot: 0, offset: 0, scale: 1 };
type Vector = typeof VECTORS[number];

const selected = ref<number>();
const rigs = computed(() => props.data.rigs ?? []);
const rig = computed(() => rigs.value.find((r) => r.id === selected.value) ?? rigs.value[0]);
const rows = computed(() => (rig.value?.parts ?? []).map((part, i) => ({ i, part })));
const columns = computed(() => ['id', 'parent', 'kind', 'ref', 'model', ...VECTORS, 'del'].map((key) => ({
	key,
	label: key === 'del' ? '' : s(`part${key[0].toUpperCase()}${key.slice(1)}`),
})));

const error = (part: RigPart, field: 'id' | 'parent' | 'ref' | 'model') => {
	const code = partErrors(rig.value?.parts ?? [], part)[field];
	return code && s(`rigErr.${code}`);
};
const parentOptions = (part: RigPart) => [
	{ value: NONE, label: s('rigNone') },
	...(rig.value?.parts ?? []).filter((p) => p !== part && p.id).map((p) => ({ value: p.id, label: p.id })),
];
const locked = (part: RigPart) => {
	if ((rig.value?.parts.length ?? 0) < 2) return s('partLast');
	return partUsed(props.data.cutscenes, rig.value?.id ?? 0, part.id) ? s('partInUse') : undefined;
};

function add() {
	const list = props.data.rigs ??= [];
	const created: Rig = {
		id: Math.max(0, ...list.map((x) => x.id)) + 1,
		name: `${s('rigLabel')} ${list.length + 1}`,
		parts: [{ id: 'body', block: 'minecraft:stone', pivot: [0, 0, 0], offset: [-0.3, 0, -0.2], scale: [0.6, 1.2, 0.4] }],
	};
	list.push(created);
	selected.value = created.id;
}

const picker = ref<HTMLInputElement>();
const notes = ref<string[]>([]);
const PACK = 'assets/mapcraft_rig';

async function importFile(event: Event) {
	const input = event.target as HTMLInputElement;
	const file = input.files?.[0];
	input.value = '';
	if (!file) return;
	try {
		const model = JSON.parse(await file.text()) as BbModel;
		const name = file.name.replace(/\.(bbmodel|json)$/i, '');
		const result = convertBbmodel(model, name);
		if (!result.parts.length) throw new Error(result.warnings.join(' '));
		const root = `${env.resource}/${mapPackDir(currentMapDir().split(/[\\/]/).pop()!)}`;
		const rigDir = slug(name) || 'rig';
		for (const dir of [`models/item`, `items`, `textures/item`]) {
			await removeFile(`${root}/${PACK}/${dir}/${rigDir}`, { recursive: true }).catch(() => {});
		}
		for (const [path, content] of Object.entries(result.files)) {
			const full = `${root}/${path}`;
			await mkdir(full.slice(0, full.lastIndexOf('/')), { recursive: true });
			await writeFile(full, typeof content === 'string' ? new TextEncoder().encode(content) : content);
		}
		const list = props.data.rigs ??= [];
		const created: Rig = { id: Math.max(0, ...list.map((x) => x.id)) + 1, name, parts: result.parts };
		list.push(created);
		selected.value = created.id;
		notes.value = [...(model.animations?.length ? [s('rigImportAnimations')] : []), ...result.warnings];
		toast.info(s('rigImported', { n: result.parts.length }));
	} catch (e) {
		toast.error(s('rigImportFail', { error: e instanceof Error ? e.message : String(e) }));
	}
}

function remove(r: Rig) {
	const n = rigUsers(props.data.cutscenes, r.id);
	if (n) {
		toast.error(s('rigInUse', { n }));
		return;
	}
	props.data.rigs = rigs.value.filter((x) => x !== r);
	if (!props.data.rigs.length) delete props.data.rigs;
}

function addPart() {
	const parts = rig.value?.parts;
	if (!parts) return;
	let n = parts.length + 1;
	while (parts.some((p) => p.id === `part${n}`)) n++;
	parts.push({ id: `part${n}`, block: 'minecraft:stone', pivot: [0, 0, 0], offset: [0, 0, 0], scale: [0.5, 0.5, 0.5] });
}

const committed = new WeakMap<RigPart, string>();
function rename(part: RigPart, id: string) {
	const r = rig.value;
	if (!r) return;
	const from = committed.get(part) ?? part.id;
	part.id = id;
	const valid = PART_ID.test(id) && !r.parts.some((p) => p !== part && p.id === id);
	if (valid) renamePart(props.data.cutscenes, r, from, id);
	committed.set(part, valid ? id : from);
}

function setOpt(part: RigPart, key: 'parent' | 'model', value: string, none: string) {
	if (value === none) delete part[key];
	else part[key] = value;
}

function setKind(part: RigPart, kind: string) {
	const ref = part.block ?? part.item ?? 'minecraft:stone';
	delete part.block;
	delete part.item;
	delete part.model;
	if (kind === 'item') part.item = ref;
	else part.block = ref;
}

function setRef(part: RigPart, id: string) {
	if (part.item !== undefined) part.item = id;
	else part.block = id;
}

const vec = (part: RigPart, key: Vector) => part[key] ?? [DEFAULT[key], DEFAULT[key], DEFAULT[key]];

function setVec(part: RigPart, key: Vector, axis: number, value: string | number) {
	if (value === '' || !Number.isFinite(Number(value))) return;
	const v = [...vec(part, key)] as [number, number, number];
	v[axis] = Number(value);
	part[key] = v;
}
</script>

<style>
.mc-dialog:has(.rg-root) {
	width: min(1480px, calc(100vw - 32px));
}
</style>
<style scoped>
.rg-root {
	display: grid;
	grid-template-columns: 200px minmax(0, 1fr);
	gap: 12px;
	height: min(560px, 70vh);
}
.rg-list {
	display: flex;
	flex-direction: column;
	min-height: 0;
	border: 1px solid var(--border);
	border-radius: var(--r-chip);
}
.rg-main {
	display: flex;
	flex-direction: column;
	gap: 8px;
	min-width: 0;
	min-height: 0;
	overflow: auto;
}
.rg-actions {
	display: flex;
}
.rg-notes {
	display: flex;
	flex-direction: column;
	gap: 4px;
	padding: 6px 8px;
	max-height: 140px;
	overflow: auto;
}
.rg-vec {
	display: grid;
	grid-template-columns: repeat(3, 64px);
	gap: 3px;
}
.rg-main :deep(td:nth-child(1)),
.rg-main :deep(td:nth-child(2)) {
	min-width: 96px;
}
.rg-main :deep(td:nth-child(4)) {
	min-width: 180px;
}
.rg-main :deep(td:nth-child(5)) {
	min-width: 150px;
}
</style>
