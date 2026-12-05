<template>
	<div class="cs-pad">
		<McInput v-model.number="faceKey.t" :label="$t('builtin.cutscene.seq.when')" type="number" :min="0" :step="0.05" suffix="s" />
		<McInput v-model="faceKey.model" :label="$t('builtin.cutscene.seq.faceModel')" mono :error="isModelId(faceKey.model) ? undefined : $t('builtin.cutscene.seq.faceModelInvalid')" :help="$t('builtin.cutscene.seq.faceModelHint')" />
	</div>
</template>

<script setup lang="ts">
import { McInput } from '@/app/ui';
import type { FaceKey } from '../interface';
import { isModelId } from '../timeline';

// shortcut: plain input, McCombobox only picks from its list so it cannot take a free model id
defineProps<{ faceKey: FaceKey }>();
</script>
