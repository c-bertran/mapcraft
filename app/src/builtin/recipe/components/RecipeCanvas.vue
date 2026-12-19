<template>
	<div class="rc-canvas">
		<div class="station" :class="layout">
			<div class="body">
				<template v-for="i in inputs" :key="i">
					<img v-if="layout === 'smithing' && i === 3" class="px cross" :src="$toPublic('imgs/minecraft/cross.png')" alt="" />
					<RecipeSlot v-bind="slot(i - 1)" />
				</template>
				<template v-if="layout === 'furnace'">
					<img class="px fire" :src="$toPublic('imgs/minecraft/fire.png')" alt="" />
					<span class="fuel" aria-hidden="true" />
				</template>
			</div>
			<img class="px arrow" :src="$toPublic('imgs/minecraft/arrow.png')" alt="" />
			<div class="result">
				<RecipeSlot big v-bind="slot(inputs)" />
				<span v-if="showCount && slots[inputs] && count > 1" class="count">{{ count }}</span>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Ing } from '@/app/core/gen/recipe';
import { SLOTS, type Layout } from '../interface';
import RecipeSlot from './RecipeSlot.vue';

const props = defineProps<{ layout: Layout, slots: Ing[], count: number }>();
const emit = defineEmits<{ pick: [index: number], clear: [index: number] }>();
const { t } = useI18n();

const inputs = computed(() => SLOTS[props.layout] - 1);
const showCount = computed(() => props.layout !== 'furnace' && props.layout !== 'smithing');
const SMITHING = ['template', 'base', 'addition'];
const label = (i: number) => (i === inputs.value ? 'result' : props.layout === 'smithing' ? SMITHING[i] : 'input');
const slot = (i: number) => ({
	id: props.slots[i],
	label: t(`builtin.recipe.slot.${label(i)}`),
	onPick: () => emit('pick', i),
	onClear: () => emit('clear', i)
});
</script>

<style scoped>
.rc-canvas { height: 100%; overflow: auto; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--bg-sunken); --slot-base: 52px; --slot: var(--slot-base); }
.station { display: flex; align-items: center; gap: 20px; padding: 24px 28px; background: #c6c6c6; border: 3px solid; border-color: #fff #555 #555 #fff; border-radius: 4px; box-shadow: 0 0 0 2px #000; }
.body { display: flex; align-items: center; gap: 6px; }
.furnace .body { flex-direction: column; }
.grid2 .body, .grid3 .body { display: grid; gap: 2px; }
.grid2 .body { grid-template-columns: repeat(2, var(--slot)); }
.grid3 .body { grid-template-columns: repeat(3, var(--slot)); }
.fuel { width: var(--slot); height: var(--slot); background: #8b8b8b; border: 2px solid; border-color: #373737 #fff #fff #373737; opacity: .45; }
.px { image-rendering: pixelated; flex: none; }
.arrow { width: 56px; height: 56px; }
.fire { width: 32px; height: 32px; }
.cross { width: 28px; height: 28px; }
.result { position: relative; }
.count { position: absolute; right: 6px; bottom: 2px; font: 700 16px/1 var(--font-mono); color: #fff; text-shadow: 2px 2px 0 #3f3f3f; pointer-events: none; }
</style>
