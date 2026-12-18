<template>
	<div class="cs-pad">
		<div class="cs-line">
			<TimeInput :item="keyValue" class="grow" :label="s('time')" />
			<span class="ed-hint tick">{{ s('tick', { n: Math.round(keyValue.t * 20) }) }}</span>
		</div>
		<div>
			<div class="mc-label mb-1">{{ s('position') }}</div>
			<div class="cs-cols">
				<McInput v-for="axis in ['x', 'y', 'z'] as const" :key="axis" v-model.number="keyValue[axis]" type="number" :step="0.1" :prefix="axis" />
			</div>
		</div>
		<div>
			<div class="mc-label mb-1">{{ s('rotation') }}</div>
			<div class="cs-cols" style="--n:2">
				<McInput v-model.number="keyValue.rx" type="number" :step="0.1" prefix="yaw" />
				<McInput v-model.number="keyValue.ry" type="number" :step="0.1" prefix="pitch" />
			</div>
		</div>
		<TransitionSelect :item="keyValue" />
		<McSelect
			:model-value="keyValue.turn ?? 'short'"
			:options="s.options(['short', 'right', 'left'], 'turn_')"
			:label="s('turn')"
			@update:model-value="keyValue.turn = $event === 'short' ? undefined : $event as Key['turn']"
		/>
		<div v-if="camera && 'cut' in keyValue">
			<McSwitch v-model="keyValue.cut" :label="s('cut')" />
			<div class="ed-hint">{{ s('cutHint') }}</div>
		</div>
		<div class="cs-sep" />
		<div>
			<McButton :variant="armed ? 'primary' : 'secondary'" icon="my_location" :label="s(armed ? 'armed' : 'takePosition')" @click="$emit('arm')" />
			<div class="ed-hint">{{ s('armedHint') }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { McButton, McInput, McSelect, McSwitch } from '@/app/ui';
import { useSeq, type CameraKey, type Key } from '../interface';
import TimeInput from './TimeInput.vue';
import TransitionSelect from './TransitionSelect.vue';

defineProps<{ keyValue: Key | CameraKey, camera: boolean, armed: boolean }>();
defineEmits<{ arm: [] }>();
const s = useSeq();
</script>

<style scoped>
.tick {
	margin: 0 0 7px;
	white-space: nowrap;
}
</style>
