<script setup lang="ts">
import { computed, ref } from 'vue';
import { McButton, McCombobox } from '@/app/ui';
import { activeVersion } from '@/app/core/versions';
import type { Advancement } from '@/app/core/mapFile';
import { prune } from '../../fields/shape';
import { triggersOf } from '../../triggers/triggers';
import { useTriggerLabel } from '../../labels';
import { removeFrom, renameIn, uniqueName } from './criteria';
import CriterionItem from './CriterionItem.vue';

const props = defineProps<{ adv: Advancement }>();
const emit = defineEmits<{ edit: [fn: (a: Advancement) => void] }>();
const { capLabel } = useTriggerLabel();
const table = computed(() => triggersOf(activeVersion()));
const triggers = computed(() => Object.keys(table.value).map((value) => ({ value, label: capLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)));
const names = computed(() => props.adv.criteria.map((c) => c.name));
const added = ref('consume_item');

const editCrit = (name: string, fn: (c: Advancement['criteria'][number], a: Advancement) => void) =>
	emit('edit', (a) => {
		const c = a.criteria.find((x) => x.name === name);
		if (c) fn(c, a);
	});

const setConditions = (c: Advancement['criteria'][number], v: Record<string, unknown> | undefined) => {
	if (v) c.conditions = v;
	else delete c.conditions;
};

const add = () => emit('edit', (a) => {
	a.criteria.push({ name: uniqueName(added.value, a.criteria.map((c) => c.name)), trigger: added.value });
});

const rename = (from: string, to: string) => editCrit(from, (c, a) => {
	c.name = to;
	a.requirements = renameIn(a.requirements, from, to);
});

const remove = (name: string) => emit('edit', (a) => {
	if (a.criteria.length < 2) return;
	a.criteria = a.criteria.filter((c) => c.name !== name);
	a.requirements = removeFrom(a.requirements, name);
});

// Conditions the new trigger lacks stay (raw) unless empty.
const changeTrigger = (name: string, trigger: string) => editCrit(name, (c) => {
	if (c.trigger === trigger) return;
	c.trigger = trigger;
	setConditions(c, prune(c.conditions ?? {}));
});
</script>
<template>
	<div>
		<CriterionItem
			v-for="(c, i) in adv.criteria" :key="i" :crit="c" :fields="table[c.trigger] ?? []" :names="names" :triggers="triggers" :detector="adv.kind === 'detector'" :can-remove="adv.criteria.length > 1"
			@rename="rename(c.name, $event)" @trigger="changeTrigger(c.name, $event)" @conditions="editCrit(c.name, (x) => setConditions(x, $event))" @remove="remove(c.name)"
		/>
		<div class="row items-end gap-2 mt-2">
			<McCombobox v-model="added" class="grow" :options="triggers" :label="$t('builtin.advancement.main.crit.add')" />
			<McButton :size="24" icon="add" :label="$t('builtin.advancement.main.crit.addButton')" @click="add" />
		</div>
	</div>
</template>
