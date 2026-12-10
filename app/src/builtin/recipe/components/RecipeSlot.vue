<template>
	<div class="rc-slot" :class="{ big }">
		<button type="button" class="pick" :title="id ? `${label} · ${id}` : label" :aria-label="`${label}: ${id || $t('builtin.recipe.chooseItem')}`" @click="$emit('pick')">
			<ItemTexture v-if="id" :id="id" />
		</button>
		<button v-if="id" type="button" class="clear" :aria-label="$t('builtin.recipe.removeItem')" :title="$t('builtin.recipe.removeItem')" @click="$emit('clear')">
			<McIcon name="close" :size="16" />
		</button>
	</div>
</template>

<script setup lang="ts">
import { McIcon } from '@/app/ui';
import ItemTexture from '@/app/ui/form/ItemTexture.vue';

// One slot of the station: a click picks an item, the corner button empties it.
defineProps<{ id: string, label: string, big?: boolean }>();
defineEmits<{ pick: [], clear: [] }>();
</script>

<style scoped>
.rc-slot { position: relative; width: var(--slot); height: var(--slot); }
.rc-slot.big { --slot: calc(var(--slot-base) * 1.3); }
.pick { width: 100%; height: 100%; padding: 6px; display: flex; align-items: center; justify-content: center; border: 2px solid; border-color: #373737 #fff #fff #373737; background: #8b8b8b; cursor: pointer; }
.pick:hover { background: #a0a0a0; }
.pick:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.pick :deep(.it) { width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }
.clear { position: absolute; top: -7px; right: -7px; width: 18px; height: 18px; padding: 0; display: none; align-items: center; justify-content: center; border: 0; border-radius: 50%; background: var(--bg-elevated); color: var(--text-muted); box-shadow: var(--shadow-pop); cursor: pointer; }
.clear .ms { font-size: 14px; }
.clear:hover { color: var(--danger); }
.rc-slot:hover .clear, .rc-slot:focus-within .clear { display: flex; }
</style>
