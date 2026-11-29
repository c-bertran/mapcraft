<template>
	<div class="cs-pad">
		<div>
			<McSwitch v-model="cutscene.camera.smooth" :label="$t('builtin.cutscene.seq.smooth')" />
			<div class="cs-hint">{{ $t('builtin.cutscene.seq.smoothHint') }}</div>
		</div>
		<div class="cs-value">{{ $t('builtin.cutscene.seq.keysCount', { keys: cutscene.camera.keys.length, cuts: cutscene.camera.keys.filter((k) => k.cut).length }) }}</div>
		<McButton icon="add" :label="$t('builtin.cutscene.seq.addKeyAt')" @click="$emit('addKey')" />
	</div>
</template>

<script setup lang="ts">
import { McButton, McSwitch } from '@/app/ui';
import type { Cutscene } from '../interface';

defineProps<{ cutscene: Cutscene }>();
defineEmits<{ addKey: [] }>();
</script>
