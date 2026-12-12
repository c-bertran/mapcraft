<template>
	<div class="cs-pad">
		<div>
			<McSwitch v-model="cutscene.camera.smooth" :label="s('smooth')" />
			<div class="ed-hint">{{ s('smoothHint') }}</div>
		</div>
		<div>{{ s('keysCount', { keys: cutscene.camera.keys.length, cuts: cutscene.camera.keys.filter((k) => k.cut).length }) }}</div>
		<McButton icon="add" :label="s('addKeyAt')" @click="$emit('addKey')" />
	</div>
</template>

<script setup lang="ts">
import { McButton, McSwitch } from '@/app/ui';
import { useSeq, type Cutscene } from '../interface';

defineProps<{ cutscene: Cutscene }>();
defineEmits<{ addKey: [] }>();
const s = useSeq();
</script>
