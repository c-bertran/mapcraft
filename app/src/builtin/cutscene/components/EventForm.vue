<template>
	<div class="cs-pad">
		<template v-if="event">
			<McInput v-model="event.name" :label="s('name')" />
			<div>
				<div class="mc-label mb-1">{{ s('when') }}</div>
				<McSegmented :model-value="event.to === undefined ? 'once' : 'span'" :options="s.options(['once', 'span'])" :aria-label="s('when')" @update:model-value="setKind" />
				<div class="cs-cols mt-2" style="--n:2">
					<McInput v-model.number="event.t" type="number" :min="0" :step="0.05" :prefix="event.to === undefined ? undefined : s('from')" suffix="s" />
					<EndInput v-if="event.to !== undefined" :item="event" />
				</div>
				<div v-if="event.to !== undefined" class="ed-hint">{{ s('toHint') }}</div>
			</div>
		</template>
		<div v-else>
			<div class="mc-label mb-1">{{ s('when') }}</div>
			<div>{{ s(`fixed_${fixed}`) }}</div>
		</div>
		<div>
			<div class="mc-label mb-1">{{ s('content') }}</div>
			<McSegmented :model-value="hook.command === undefined ? 'file' : 'command'" :options="s.options(['command', 'file'])" :aria-label="s('content')" @update:model-value="setContent" />
		</div>
		<McInput v-if="hook.command !== undefined" v-model="hook.command" :rows="3" mono :help="s('commandHint')" />
		<div v-else class="cs-line">
			<McInput class="grow" :model-value="`mapcraft-data:cutscene/${cutscene.id}/${path}`" mono readonly />
			<McButton icon="edit_document" :label="s('openFile')" @click="$emit('open', path)" />
		</div>
		<div class="ed-hint">{{ s('executor') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McButton, McInput, McSegmented } from '@/app/ui';
import { useSeq, type Cutscene, type Event, type Fixed } from '../interface';
import EndInput from './EndInput.vue';

const props = defineProps<{ cutscene: Cutscene, event?: Event, fixed?: Fixed }>();
defineEmits<{ open: [path: string] }>();
const s = useSeq();
const hook = computed(() => props.event ?? props.cutscene[props.fixed ?? 'start']);
const path = computed(() => props.event ? `event/${props.event.id}` : props.fixed === 'end_hook' ? 'end' : props.fixed ?? 'start');

function setKind(kind: string) {
	if (!props.event) return;
	if (kind === 'once') delete props.event.to;
	else if (props.event.to === undefined) props.event.to = 'end';
}

function setContent(kind: string) {
	if (kind === 'file') delete hook.value.command;
	else if (hook.value.command === undefined) hook.value.command = 'say …';
}
</script>
