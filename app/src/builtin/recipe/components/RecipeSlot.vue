<template>
	<div class="rc-slot" :class="{ big }">
		<button type="button" class="pick" :title="items.length ? `${label} · ${items.join(', ')}` : label" :aria-label="`${label}: ${items.join(', ') || $t('builtin.recipe.chooseItem')}`" @click="$emit('pick')">
			<McIcon v-if="isTag" name="sell" :size="18" />
			<ItemTexture v-else-if="items.length" :id="items[0]" />
			<span v-if="items.length > 1" class="alt">{{ items.length }}</span>
		</button>
		<button v-if="items.length" type="button" class="clear" :aria-label="$t('builtin.recipe.removeItem')" :title="$t('builtin.recipe.removeItem')" @click="$emit('clear')">
			<McIcon name="close" :size="16" />
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McIcon } from '@/app/ui';
import ItemTexture from '@/app/ui/form/ItemTexture.vue';
import { ingItems, type Ing } from '@/app/core/gen/recipe';

const props = defineProps<{ id: Ing, label: string, big?: boolean }>();
const items = computed(() => ingItems(props.id));
const isTag = computed(() => items.value[0]?.startsWith('#') ?? false);
defineEmits<{ pick: [], clear: [] }>();
</script>

<style scoped>
.rc-slot { position: relative; width: var(--slot); height: var(--slot); }
.rc-slot.big { --slot: calc(var(--slot-base) * 1.3); }
.alt { position: absolute; right: 4px; bottom: 2px; font: 700 14px/1 var(--font-mono); color: #fff; text-shadow: 2px 2px 0 #3f3f3f; pointer-events: none; }
.pick { width: 100%; height: 100%; padding: 6px; display: flex; align-items: center; justify-content: center; border: 2px solid; border-color: #373737 #fff #fff #373737; background: #8b8b8b; cursor: pointer; }
.pick:hover { background: #a0a0a0; }
.pick:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.pick :deep(.it) { width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }
.clear { position: absolute; top: -7px; right: -7px; width: 18px; height: 18px; padding: 0; display: none; align-items: center; justify-content: center; border: 0; border-radius: 50%; background: var(--bg-elevated); color: var(--text-muted); box-shadow: var(--shadow-pop); cursor: pointer; }
.clear:hover { color: var(--danger); }
.rc-slot:hover .clear, .rc-slot:focus-within .clear { display: flex; }
</style>
