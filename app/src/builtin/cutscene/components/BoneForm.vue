<template>
	<div class="cs-pad">
		<TimeInput :item="bone" :label="s('time')" />
		<McSelect v-model="bone.part" :options="rig?.parts.map((p) => p.id) ?? [bone.part]" :label="s('part')" />
		<div>
			<div class="mc-label mb-1">{{ s('rotation') }}</div>
			<div class="cs-cols">
				<McInput v-for="axis in ['rx', 'ry', 'rz'] as const" :key="axis" v-model.number="bone[axis]" type="number" :step="5" :prefix="axis" suffix="°" />
			</div>
			<div class="ed-hint">{{ s('boneHint') }}</div>
		</div>
		<TransitionSelect :item="bone" />
	</div>
</template>

<script setup lang="ts">
import { McInput, McSelect } from '@/app/ui';
import { useSeq, type Bone, type Rig } from '../interface';
import TimeInput from './TimeInput.vue';
import TransitionSelect from './TransitionSelect.vue';

defineProps<{ bone: Bone, rig?: Rig }>();
const s = useSeq();
</script>
