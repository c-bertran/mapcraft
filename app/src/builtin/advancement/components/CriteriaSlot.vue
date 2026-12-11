<template>
	<!-- Placeholder: the schema-driven criteria form replaces this component later. -->
	<div>
		<div v-for="c in criteria" :key="c.name" class="adv-crit">
			<code>{{ c.name }}</code>
			<span class="adv-muted">{{ label(c.trigger) }}</span>
		</div>
		<div class="adv-muted">{{ $t('builtin.advancement.main.criteria.hint') }}</div>
	</div>
</template>

<script setup lang="ts">
import type { Advancement } from '@/app/core/mapFile';
import { useTriggerLabel } from '../labels';

defineProps<{ criteria: Advancement['criteria'] }>();
const { label } = useTriggerLabel();
</script>

<style scoped>
.adv-crit { display: flex; gap: 8px; align-items: baseline; padding: 2px 0; font-size: var(--fs-sm); }
.adv-muted { color: var(--text-muted); font-size: 11.5px; }
</style>
