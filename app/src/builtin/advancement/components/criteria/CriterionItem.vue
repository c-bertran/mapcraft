<template>
	<McSection :title="crit.name" :summary="summary">
		<div class="cr-head">
			<McInput v-model="draft" mono :label="$t(`${P}.name`)" :error="err" class="cr-name" @update:model-value="rename" />
			<McButton variant="ghost" :size="24" :icon="raw ? 'tune' : 'data_object'" :aria-label="$t(`${P}.raw`)" :aria-pressed="raw" @click="raw = !raw" />
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.remove`)" :disabled="!canRemove" @click="$emit('remove')" />
		</div>
		<McCombobox :model-value="crit.trigger" :options="triggers" :label="$t(`${P}.trigger`)" @update:model-value="$emit('trigger', String($event))" />
		<McCallout v-if="hint" class="mt-2">{{ $t(`${P}.stateHint`) }}</McCallout>

		<JsonField v-if="raw" class="mt-2" :model-value="crit.conditions" :label="$t(`${P}.conditions`)" @update:model-value="$emit('conditions', $event)" />
		<template v-else>
			<div v-if="!fields.length" class="cr-muted mt-2">{{ $t(`${P}.noConditions`) }}</div>
			<ConditionField v-for="f in parts.open" :key="f.key" class="mt-2" :kind="f.kind" :list="f.list" :label="humanize(f.key)" :model-value="crit.conditions?.[f.key]" @update:model-value="set(f.key, $event)" />
			<div v-if="parts.raw.length" class="cr-chips mt-2">
				<button v-for="k in parts.raw" :key="k" type="button" class="cr-chip" :title="$t(`${P}.rawChip`)" @click="raw = true">{{ k }} · raw</button>
			</div>
			<McSection v-if="parts.more.length" v-model:open="more" :title="$t(`${P}.more`)" :summary="String(parts.more.length)">
				<ConditionField v-for="f in parts.more" :key="f.key" class="mb-2" :kind="f.kind" :list="f.list" :label="humanize(f.key)" :model-value="crit.conditions?.[f.key]" @update:model-value="set(f.key, $event)" />
			</McSection>
			<McSection v-if="parts.player" v-model:open="player" :title="$t(`${P}.player`)" :summary="crit.conditions?.player ? '•' : ''">
				<ConditionField kind="entity" :model-value="crit.conditions?.player" @update:model-value="set('player', $event)" />
			</McSection>
		</template>
	</McSection>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCallout, McCombobox, McInput, McSection } from '@/app/ui';
import type { Advancement } from '@/app/core/mapFile';
import { ConditionField } from '../../fields';
import JsonField from '../../fields/JsonField.vue';
import type { CondField } from '../../triggers/triggers';
import { useTriggerLabel } from '../../labels';
import { humanize } from '../../ops';
import { firstSet, nameError, setCondition, split, STATE_TRIGGERS } from './criteria';

// One criterion. It only reports edits; the section applies them to the advancement.
type Crit = Advancement['criteria'][number];
const P = 'builtin.advancement.main.crit';
const props = defineProps<{ crit: Crit, fields: CondField[], names: string[], triggers: { value: string, label: string }[], detector: boolean, canRemove: boolean }>();
const emit = defineEmits<{ rename: [name: string]; trigger: [trigger: string]; conditions: [value: Record<string, unknown> | undefined]; remove: [] }>();
const { capLabel } = useTriggerLabel();
const { t } = useI18n();
const draft = ref(props.crit.name), raw = ref(false), more = ref(false), player = ref(false);
watch(() => props.crit.name, (n) => { draft.value = n; });
const err = computed(() => { const e = nameError(draft.value, props.names, props.crit.name); return e ? t(`${P}.err.${e}`) : undefined; });
const parts = computed(() => split(props.fields, props.crit.conditions));
const hint = computed(() => props.detector && STATE_TRIGGERS.includes(props.crit.trigger));
const summary = computed(() => [capLabel(props.crit.trigger), firstSet(props.crit.conditions, props.fields)].filter(Boolean).join(' · '));
const set = (key: string, v: unknown) => emit('conditions', setCondition(props.crit.conditions, key, v));
function rename(v: string | number | null) {
	const s = String(v ?? '');
	if (!nameError(s, props.names, props.crit.name)) emit('rename', s);
}
</script>

<style scoped>
.cr-head { display: flex; align-items: flex-start; gap: 4px; margin-bottom: 6px; }
.cr-name { flex: 1; }
.cr-muted { color: var(--text-muted); font-size: 11.5px; }
.cr-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.cr-chip { font: inherit; font-size: 11.5px; padding: 0 6px; border-radius: var(--r-control); border: 1px dashed var(--border); background: var(--bg-input); color: var(--text); cursor: pointer; }
</style>
