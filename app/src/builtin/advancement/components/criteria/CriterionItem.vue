<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCallout, McCombobox, McInput, McSection } from '@/app/ui';
import type { Advancement } from '@/app/core/mapFile';
import ConditionField from '../../fields/ConditionField.vue';
import JsonField from '../../fields/JsonField.vue';
import type { CondField } from '../../triggers/triggers';
import { useTriggerLabel } from '../../labels';
import { humanize } from '../../ops';
import { setKey } from '../../fields/shape';
import { firstSet, nameError, split, STATE_TRIGGERS } from './criteria';

const props = defineProps<{
	crit: Advancement['criteria'][number], fields: CondField[], names: string[], triggers: { value: string, label: string }[], detector: boolean, canRemove: boolean
}>();
const emit = defineEmits<{ rename: [name: string]; trigger: [trigger: string]; conditions: [value: Record<string, unknown> | undefined]; remove: [] }>();
const { capLabel } = useTriggerLabel();
const { t } = useI18n();
const p = (key: string) => t(`builtin.advancement.main.crit.${key}`);
const draft = ref(props.crit.name);
const raw = ref(false);
const more = ref(false);
const player = ref(false);
watch(() => props.crit.name, (n) => {
	draft.value = n;
});
const err = computed(() => {
	const e = nameError(draft.value, props.names, props.crit.name);
	return e ? p(`err.${e}`) : undefined;
});
const parts = computed(() => split(props.fields, props.crit.conditions));
const summary = computed(() => [capLabel(props.crit.trigger), firstSet(props.crit.conditions, props.fields)].filter(Boolean).join(' · '));
const set = (key: string, v: unknown) => emit('conditions', setKey(props.crit.conditions, key, v));

function rename(v: string | number | null) {
	const s = String(v ?? '');
	if (!nameError(s, props.names, props.crit.name)) emit('rename', s);
}
</script>
<template>
	<McSection :title="crit.name" :summary="summary">
		<div class="row no-wrap items-start gap-1 mb-2">
			<McInput v-model="draft" mono class="grow" :label="p('name')" :error="err" @update:model-value="rename" />
			<McButton variant="ghost" :size="24" :icon="raw ? 'tune' : 'data_object'" :aria-label="p('raw')" :aria-pressed="raw" @click="raw = !raw" />
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="p('remove')" :disabled="!canRemove" @click="$emit('remove')" />
		</div>
		<McCombobox :model-value="crit.trigger" :options="triggers" :label="p('trigger')" @update:model-value="$emit('trigger', String($event))" />
		<McCallout v-if="detector && STATE_TRIGGERS.includes(crit.trigger)" class="mt-2">{{ p('stateHint') }}</McCallout>

		<JsonField v-if="raw" class="mt-2" :model-value="crit.conditions" :label="p('conditions')" @update:model-value="$emit('conditions', $event)" />
		<template v-else>
			<div v-if="!fields.length" class="ed-muted mt-2">{{ p('noConditions') }}</div>
			<ConditionField v-for="f in parts.open" :key="f.key" class="mt-2" :kind="f.kind" :list="f.list" :label="humanize(f.key)" :model-value="crit.conditions?.[f.key]" @update:model-value="set(f.key, $event)" />
			<div v-if="parts.raw.length" class="row gap-1 mt-2">
				<button v-for="k in parts.raw" :key="k" type="button" class="cr-chip" :title="p('rawChip')" @click="raw = true">{{ k }} · raw</button>
			</div>
			<McSection v-if="parts.more.length" v-model:open="more" :title="p('more')" :summary="String(parts.more.length)">
				<ConditionField v-for="f in parts.more" :key="f.key" class="mb-2" :kind="f.kind" :list="f.list" :label="humanize(f.key)" :model-value="crit.conditions?.[f.key]" @update:model-value="set(f.key, $event)" />
			</McSection>
			<McSection v-if="parts.player" v-model:open="player" :title="p('player')" :summary="crit.conditions?.player ? '•' : ''">
				<ConditionField kind="entity" :model-value="crit.conditions?.player" @update:model-value="set('player', $event)" />
			</McSection>
		</template>
	</McSection>
</template>

<style scoped>
.cr-chip { font: inherit; font-size: 11.5px; padding: 0 6px; border-radius: var(--r-control); border: 1px dashed var(--border); background: var(--bg-input); color: var(--text); cursor: pointer; }
</style>
