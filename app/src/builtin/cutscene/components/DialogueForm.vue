<template>
	<div class="cs-pad">
		<McInput v-model="line.speaker" :label="$t('builtin.cutscene.seq.speaker')" :placeholder="$t('builtin.cutscene.seq.speakerHint')" />
		<McInput v-model="line.text" :label="$t('builtin.cutscene.seq.text')" :rows="3" :help="$t('builtin.cutscene.seq.textHint')" />
		<div class="cs-cols" style="--n:2">
			<McInput v-model.number="line.t" :label="$t('builtin.cutscene.seq.when')" type="number" :min="0" :step="0.05" suffix="s" />
			<McInput v-model.number="line.duration" :label="$t('builtin.cutscene.seq.duration')" type="number" :min="0" :step="0.05" suffix="s" />
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.display') }}</div>
			<McSegmented v-model="line.display" :options="displays" :aria-label="$t('builtin.cutscene.seq.display')" />
			<div class="cs-hint">{{ $t(`builtin.cutscene.seq.display_${line.display}`) }}</div>
		</div>
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.executor') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McSegmented } from '@/app/ui';
import type { Dialogue } from '../interface';

defineProps<{ line: Dialogue }>();
const { t } = useI18n();
const displays = computed(() => (['subtitle', 'title', 'chat'] as const).map((value) => ({ value, label: t(`builtin.cutscene.seq.show_${value}`) })));
</script>
