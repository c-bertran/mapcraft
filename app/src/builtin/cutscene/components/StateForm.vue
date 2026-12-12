<template>
	<div class="cs-pad">
		<TimeInput :item="state" :label="s('when')" />
		<McInput v-model="state.data" :label="s('stateData')" :rows="4" mono :error="error" :help="s('stateHint')" />
		<div>
			<div class="mc-label mb-1">{{ s('stateExamples') }}</div>
			<div v-for="example in examples" :key="example" class="ed-hint mono">{{ example }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McInput } from '@/app/ui';
import { useSeq, type State } from '../interface';
import TimeInput from './TimeInput.vue';

const props = defineProps<{ state: State }>();
const s = useSeq();
const examples = [
	'{Pose:{RightArm:[-90f,0f,0f]}}',
	'{equipment:{mainhand:{id:"minecraft:bell",count:1}}}',
	'{item:{id:"minecraft:paper",count:1,components:{"minecraft:item_model":"mymap:face/open"}}}',
];
const error = computed(() => {
	const value = props.state.data;
	if (!value.startsWith('{') || !value.endsWith('}')) return s('stateNotCompound');
	return /[{,]\s*["']?(Tags|Pos|Rotation|UUID)["']?\s*:/.test(value) ? s('stateForbidden') : undefined;
});
</script>
