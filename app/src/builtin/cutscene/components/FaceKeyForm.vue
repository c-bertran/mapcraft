<template>
	<div class="cs-pad">
		<TimeInput :item="faceKey" :label="s('when')" />
		<McSelect v-if="rig" v-model="faceKey.part" :options="rig.parts.filter((p) => p.item !== undefined).map((p) => p.id)" :label="s('part')" />
		<McInput v-model="faceKey.model" :label="s('faceModel')" mono :error="isModelId(faceKey.model) ? undefined : s('faceModelInvalid')" :help="s('faceModelHint')" />
	</div>
</template>

<script setup lang="ts">
import { McInput, McSelect } from '@/app/ui';
import { useSeq, type FaceKey, type Rig } from '../interface';
import { isModelId } from '../timeline';
import TimeInput from './TimeInput.vue';

defineProps<{ faceKey: FaceKey, rig?: Rig }>();
const s = useSeq();
</script>
