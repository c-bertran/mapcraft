<template>
	<McSelect v-model="item.transition" :options="s.options(['linear', 'ease', 'ease_in', 'ease_out', 'ease_in_out'])" :label="s('transition')" />
</template>

<script setup lang="ts">
import { McSelect } from '@/app/ui';
import { useSeq } from '../interface';

defineProps<{ item: { transition: 'linear' | 'ease' | 'ease_in' | 'ease_out' | 'ease_in_out' } }>();
const s = useSeq();
</script>
