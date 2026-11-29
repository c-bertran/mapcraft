<template>
	<div class="cs-pad">
		<template v-if="event">
			<McInput v-model="event.name" :label="$t('builtin.cutscene.seq.name')" />
			<div>
				<div class="cs-label">{{ $t('builtin.cutscene.seq.when') }}</div>
				<McSegmented :model-value="event.to === undefined ? 'once' : 'span'" :options="kinds" :aria-label="$t('builtin.cutscene.seq.when')" @update:model-value="setKind" />
				<div class="cs-cols mt-2" style="--n:2">
					<McInput v-model.number="event.t" type="number" :min="0" :step="0.05" :prefix="event.to === undefined ? undefined : $t('builtin.cutscene.seq.from')" suffix="s" />
					<McInput
						v-if="event.to !== undefined" :model-value="typeof event.to === 'number' ? event.to : ''" type="number" :min="0" :step="0.05"
						:prefix="$t('builtin.cutscene.seq.to')" suffix="s" :placeholder="$t('builtin.cutscene.seq.endLabel')" @update:model-value="setTo"
					/>
				</div>
				<div v-if="event.to !== undefined" class="cs-hint">{{ $t('builtin.cutscene.seq.toHint') }}</div>
			</div>
		</template>
		<div v-else>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.when') }}</div>
			<div class="cs-value">{{ $t(`builtin.cutscene.seq.fixed_${fixed}`) }}</div>
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.content') }}</div>
			<McSegmented :model-value="hook.command === undefined ? 'file' : 'command'" :options="contents" :aria-label="$t('builtin.cutscene.seq.content')" @update:model-value="setContent" />
		</div>
		<McInput v-if="hook.command !== undefined" v-model="hook.command" :rows="3" mono :help="$t('builtin.cutscene.seq.commandHint')" />
		<div v-else class="cs-line">
			<McInput class="grow" :model-value="`mapcraft-data:cutscene/${cutscene.id}/${path}`" mono readonly />
			<McButton icon="edit_document" :label="$t('builtin.cutscene.seq.openFile')" @click="$emit('open', path)" />
		</div>
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.executor') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSegmented } from '@/app/ui';
import type { Cutscene, Event } from '../interface';

const props = defineProps<{ cutscene: Cutscene, event?: Event, fixed?: 'start' | 'during' | 'end_hook' }>();
defineEmits<{ open: [path: string] }>();
const { t } = useI18n();
const kinds = computed(() => [{ value: 'once', label: t('builtin.cutscene.seq.once') }, { value: 'span', label: t('builtin.cutscene.seq.span') }]);
const contents = computed(() => [{ value: 'command', label: t('builtin.cutscene.seq.command') }, { value: 'file', label: t('builtin.cutscene.seq.file') }]);
const hook = computed(() => props.event ?? props.cutscene[props.fixed ?? 'start']);
const path = computed(() => props.event ? `event/${props.event.id}` : props.fixed === 'end_hook' ? 'end' : props.fixed ?? 'start');

function setKind(kind: string) {
	if (!props.event) return;
	if (kind === 'once') delete props.event.to;
	else if (props.event.to === undefined) props.event.to = 'end';
}
function setTo(value: string | number) { if (props.event) props.event.to = value === '' || !Number.isFinite(Number(value)) ? 'end' : Number(value); }
function setContent(kind: string) {
	if (kind === 'file') delete hook.value.command;
	else if (hook.value.command === undefined) hook.value.command = 'say …';
}
</script>
