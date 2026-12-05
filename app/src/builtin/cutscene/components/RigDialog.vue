<template>
	<McDialog v-model:open="open" :title="$t('builtin.cutscene.seq.rigsTitle')" :close-label="$t('builtin.cutscene.seq.rigClose')">
		<div class="rg-root">
			<div class="rg-list">
				<div class="cs-head">
					<span>{{ $t('builtin.cutscene.seq.rigs') }}</span>
					<McButton variant="ghost" :size="24" icon="add" :aria-label="$t('builtin.cutscene.seq.rigAdd')" :title="$t('builtin.cutscene.seq.rigAdd')" @click="add" />
				</div>
				<McList v-if="rigs.length" class="rg-items">
					<McRow v-for="r in rigs" :key="r.id" icon="accessibility_new" :selected="r.id === rig?.id" @click="selected = r.id">
						<span class="rg-name">{{ r.name }}</span>
						<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.cutscene.seq.rigDelete')" :title="$t('builtin.cutscene.seq.rigDelete')" @click.stop="remove(r)" />
					</McRow>
				</McList>
				<McEmpty v-else icon="accessibility_new" :title="$t('builtin.cutscene.seq.rigNoRigs')" />
			</div>
			<div v-if="rig" class="rg-main">
				<McInput v-model="rig.name" :label="$t('builtin.cutscene.seq.rigName')" :error="rig.name ? undefined : ' '" />
				<div class="cs-hint">{{ $t('builtin.cutscene.seq.partSpace') }}</div>
				<McTable :columns="columns" :rows="rows" row-key="i">
					<template #cell-id="{ row }">
						<McInput :model-value="row.part.id" mono :error="err(row.part).id && $t(`builtin.cutscene.seq.rigErr.${err(row.part).id}`)" @update:model-value="rename(row.part, String($event))" />
					</template>
					<template #cell-parent="{ row }">
						<McSelect :model-value="row.part.parent ?? NONE" :options="parentOptions(row.part)" :error="err(row.part).parent && $t(`builtin.cutscene.seq.rigErr.${err(row.part).parent}`)" @update:model-value="setParent(row.part, String($event))" />
					</template>
					<template #cell-kind="{ row }">
						<McSegmented :model-value="row.part.item === undefined ? 'block' : 'item'" :options="kinds" :aria-label="$t('builtin.cutscene.seq.partKind')" @update:model-value="setKind(row.part, $event)" />
					</template>
					<template #cell-ref="{ row }">
						<McInput :model-value="row.part.block ?? row.part.item" mono :error="err(row.part).ref && $t(`builtin.cutscene.seq.rigErr.${err(row.part).ref}`)" @update:model-value="setRef(row.part, String($event))" />
					</template>
					<template #cell-model="{ row }">
						<McInput v-if="row.part.item !== undefined" :model-value="row.part.model ?? ''" mono :error="err(row.part).model && $t(`builtin.cutscene.seq.rigErr.${err(row.part).model}`)" @update:model-value="setModel(row.part, String($event))" />
					</template>
					<template v-for="key in vecKeys" :key="key" #[`cell-${key}`]="{ row }">
						<div class="rg-vec"><McInput v-for="axis in [0, 1, 2]" :key="axis" :model-value="vec(row.part, key)[axis]" type="number" :step="0.05" @update:model-value="setVec(row.part, key, axis, $event)" /></div>
					</template>
					<template #cell-del="{ row }">
						<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.cutscene.seq.partDelete')" :title="locked(row.part) ?? $t('builtin.cutscene.seq.partDelete')" :disabled="!!locked(row.part)" @click="rig.parts.splice(row.i, 1)" />
					</template>
				</McTable>
				<div><McButton icon="add" :label="$t('builtin.cutscene.seq.partAdd')" @click="addPart" /></div>
			</div>
			<McEmpty v-else icon="accessibility_new" :title="$t('builtin.cutscene.seq.rigNoRigs')" />
		</div>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McDialog, McEmpty, McInput, McList, McRow, McSegmented, McSelect, McTable, useToast } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import type { Rig, RigPart } from '../interface';
import { PART_ID, partErrors, partUsed, renamePart, rigUsers } from '../rig';

const props = defineProps<{ data: MapData }>();
const open = defineModel<boolean>('open', { default: false });
const { t } = useI18n();
const toast = useToast();
const NONE = '-'; // not a valid part id, McSelect refuses ''
const vecKeys = ['pivot', 'offset', 'scale'] as const;
type VecKey = typeof vecKeys[number];

const rigs = computed(() => props.data.rigs ?? []);
const selected = ref<number>();
const rig = computed(() => rigs.value.find((r) => r.id === selected.value) ?? rigs.value[0]);
const rows = computed(() => (rig.value?.parts ?? []).map((part, i) => ({ i, part })));
const columns = computed(() => [['id', 'partId'], ['parent', 'partParent'], ['kind', 'partKind'], ['ref', 'partRef'], ['model', 'partModel'], ['pivot', 'partPivot'], ['offset', 'partOffset'], ['scale', 'partScale'], ['del', 'rigDelete']].map(([key, label]) => ({ key, label: key === 'del' ? '' : t(`builtin.cutscene.seq.${label}`) })));
const kinds = computed(() => [{ value: 'block', label: t('builtin.cutscene.seq.partBlock') }, { value: 'item', label: t('builtin.cutscene.seq.partItem') }]);
const err = (part: RigPart) => partErrors(rig.value?.parts ?? [], part);
const parentOptions = (part: RigPart) => [{ value: NONE, label: t('builtin.cutscene.seq.rigNone') }, ...(rig.value?.parts ?? []).filter((p) => p !== part).map((p) => ({ value: p.id, label: p.id || '…' })).filter((o) => o.value)];
const locked = (part: RigPart) => (rig.value?.parts.length ?? 0) < 2 ? t('builtin.cutscene.seq.partLast') : partUsed(props.data.cutscenes, rig.value?.id ?? 0, part.id) ? t('builtin.cutscene.seq.partInUse') : undefined;

function add() {
	const list = props.data.rigs ??= [];
	const r: Rig = { id: Math.max(0, ...list.map((x) => x.id)) + 1, name: `${t('builtin.cutscene.seq.rigDefault')} ${list.length + 1}`, parts: [{ id: 'body', block: 'minecraft:stone', pivot: [0, 0, 0], offset: [-0.3, 0, -0.2], scale: [0.6, 1.2, 0.4] }] };
	list.push(r);
	selected.value = r.id;
}
// Refuses while actors use the rig (clearing their rig and bones silently would lose work)
function remove(r: Rig) {
	const n = rigUsers(props.data.cutscenes, r.id);
	if (n) { toast.error(t('builtin.cutscene.seq.rigInUse', { n })); return; }
	props.data.rigs = rigs.value.filter((x) => x !== r);
	if (!props.data.rigs.length) delete props.data.rigs;
}
function addPart() {
	const parts = rig.value?.parts; if (!parts) return;
	let n = parts.length + 1;
	while (parts.some((p) => p.id === `part${n}`)) n++;
	parts.push({ id: `part${n}`, block: 'minecraft:stone', pivot: [0, 0, 0], offset: [0, 0, 0], scale: [0.5, 0.5, 0.5] });
}

// Bones and faces follow a rename only while the new id is valid, from the last id that was
const committed = new WeakMap<RigPart, string>();
function rename(part: RigPart, id: string) {
	const r = rig.value; if (!r) return;
	const from = committed.get(part) ?? part.id;
	part.id = id;
	if (PART_ID.test(id) && !r.parts.some((p) => p !== part && p.id === id)) { renamePart(props.data.cutscenes, r, from, id); committed.set(part, id); }
	else committed.set(part, from);
}
function setParent(part: RigPart, id: string) { if (id === NONE) delete part.parent; else part.parent = id; }
function setKind(part: RigPart, kind: string) {
	const ref = part.block ?? part.item ?? 'minecraft:stone';
	delete part.block; delete part.item; delete part.model;
	if (kind === 'item') part.item = ref; else part.block = ref;
}
function setRef(part: RigPart, id: string) { if (part.item !== undefined) part.item = id; else part.block = id; }
function setModel(part: RigPart, id: string) { if (id) part.model = id; else delete part.model; }
const defaults: Record<VecKey, number> = { pivot: 0, offset: 0, scale: 1 };
const vec = (part: RigPart, key: VecKey) => part[key] ?? [defaults[key], defaults[key], defaults[key]];
function setVec(part: RigPart, key: VecKey, axis: number, value: string | number) {
	if (value === '' || !Number.isFinite(Number(value))) return;
	const v = [...vec(part, key)] as [number, number, number];
	v[axis] = Number(value);
	part[key] = v;
}
</script>

<style>
.mc-dialog:has(.rg-root){width:min(1480px,calc(100vw - 32px))}
</style>
<style scoped>
.rg-root{display:grid;grid-template-columns:200px minmax(0,1fr);gap:12px;height:min(560px,70vh)}
.rg-list{display:flex;flex-direction:column;min-height:0;border:1px solid var(--border);border-radius:var(--r-chip)}
.rg-items{padding:4px;overflow:auto;flex:1;align-content:start}
.rg-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.rg-main{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;overflow:auto}
.rg-vec{display:grid;grid-template-columns:repeat(3,64px);gap:3px}
.rg-main :deep(td:nth-child(1)),.rg-main :deep(td:nth-child(2)){min-width:96px}
.rg-main :deep(td:nth-child(4)){min-width:180px}
.rg-main :deep(td:nth-child(5)){min-width:150px}
</style>
