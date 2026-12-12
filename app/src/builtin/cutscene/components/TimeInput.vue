<template>
	<McInput v-model.number="item.t" :label="label" type="number" :min="0" :step="0.05" suffix="s" />
</template>

<script setup lang="ts">
import { McInput } from '@/app/ui';

defineProps<{ item: { t: number }, label: string }>();
</script>
