<template>
	<McInput
		:model-value="typeof item.to === 'number' ? item.to : ''" type="number" :min="0" :step="0.05"
		:prefix="s('to')" suffix="s" :placeholder="s('endLabel')" @update:model-value="item.to = endOr($event)"
	/>
</template>

<script setup lang="ts">
import { McInput } from '@/app/ui';
import { useSeq } from '../interface';
import { endOr } from '../timeline';

defineProps<{ item: { to?: number | 'end' } }>();
const s = useSeq();
</script>
