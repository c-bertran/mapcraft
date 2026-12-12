<template>
	<div>
		<CriterionItem
			v-for="(c, i) in adv.criteria" :key="i" :crit="c" :fields="table[c.trigger] ?? []" :names="names" :triggers="triggers" :detector="adv.kind === 'detector'" :can-remove="adv.criteria.length > 1"
			@rename="rename(c.name, $event)" @trigger="changeTrigger(c.name, $event)" @conditions="setConditions(c.name, $event)" @remove="remove(c.name)"
		/>
		<div class="cr-add">
			<McCombobox v-model="added" :options="triggers" :label="$t('builtin.advancement.main.crit.add')" />
			<McButton :size="24" icon="add" :label="$t('builtin.advancement.main.crit.addButton')" @click="add" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { McButton, McCombobox } from '@/app/ui';
import { activeVersion } from '@/app/core/versions';
import type { Advancement } from '@/app/core/mapFile';
import { triggersOf } from '../../triggers/triggers';
import { useTriggerLabel } from '../../labels';
import { keepConditions, removeFrom, renameIn, uniqueName } from './criteria';
import CriterionItem from './CriterionItem.vue';

// Edits go up as functions applied to the advancement (the inspector's owner saves).
const props = defineProps<{ adv: Advancement }>();
const emit = defineEmits<{ edit: [fn: (a: Advancement) => void] }>();
const { capLabel } = useTriggerLabel();
const table = computed(() => triggersOf(activeVersion()));
const triggers = computed(() => Object.keys(table.value).map((value) => ({ value, label: capLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)));
const names = computed(() => props.adv.criteria.map((c) => c.name));
const added = ref('consume_item');
const find = (a: Advancement, name: string) => a.criteria.find((c) => c.name === name);

const add = () => emit('edit', (a) => { a.criteria.push({ name: uniqueName(added.value, a.criteria.map((c) => c.name)), trigger: added.value }); });
const rename = (from: string, to: string) => emit('edit', (a) => { const c = find(a, from); if (c) { c.name = to; a.requirements = renameIn(a.requirements, from, to); } });
const remove = (name: string) => emit('edit', (a) => {
	if (a.criteria.length < 2) return;
	a.criteria = a.criteria.filter((c) => c.name !== name);
	a.requirements = removeFrom(a.requirements, name);
});
const setConditions = (name: string, v: Record<string, unknown> | undefined) => emit('edit', (a) => {
	const c = find(a, name);
	if (!c) return;
	if (v) c.conditions = v; else delete c.conditions;
});
const changeTrigger = (name: string, trigger: string) => emit('edit', (a) => {
	const c = find(a, name);
	if (!c || c.trigger === trigger) return;
	c.trigger = trigger;
	const keep = keepConditions(c.conditions);
	if (keep) c.conditions = keep; else delete c.conditions;
});
</script>

<style scoped>
.cr-add { display: flex; align-items: flex-end; gap: 6px; margin-top: 8px; }
.cr-add > :first-child { flex: 1; }
</style>
