<template>
	<div class="cs-pad">
		<McInput v-model.number="state.t" :label="$t('builtin.cutscene.seq.when')" type="number" :min="0" :step="0.05" suffix="s" />
		<McInput v-model="state.data" :label="$t('builtin.cutscene.seq.stateData')" :rows="4" mono :error="error" :help="$t('builtin.cutscene.seq.stateHint')" />
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.stateExamples') }}</div>
			<div v-for="example in examples" :key="example" class="cs-hint cs-ex">{{ example }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput } from '@/app/ui';
import type { State } from '../interface';

const props = defineProps<{ state: State }>();
const { t } = useI18n();
const examples = [
	'{Pose:{RightArm:[-90f,0f,0f]}}',
	'{equipment:{mainhand:{id:"minecraft:bell",count:1}}}',
	'{item:{id:"minecraft:paper",count:1,components:{"minecraft:item_model":"mymap:face/open"}}}',
];
// Same rule as the map schema
const error = computed(() => {
	const value = props.state.data;
	if (!value.startsWith('{') || !value.endsWith('}')) return t('builtin.cutscene.seq.stateNotCompound');
	return /[{,]\s*["']?(Tags|Pos|Rotation|UUID)["']?\s*:/.test(value) ? t('builtin.cutscene.seq.stateForbidden') : undefined;
});
</script>

<style scoped>
.cs-ex{font-family:var(--font-mono);word-break:break-all;margin-top:2px}
</style>
