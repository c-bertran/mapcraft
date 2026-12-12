<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import ItemTexture from '@/app/ui/form/ItemTexture.vue';
import { observeVisible } from './lib';

defineProps<{ id: string }>();
const element = ref<HTMLElement | null>(null);
const visible = ref(false);
let stop = () => {};
onMounted(() => {
	if (element.value) stop = observeVisible(element.value, () => { visible.value = true; });
});
onBeforeUnmount(() => stop());
</script>

<template>
	<span ref="element" class="texture"><ItemTexture v-if="visible" :id="id" /></span>
</template>

<style scoped>
.texture { display: inline-flex; width: 100%; height: 100%; align-items: center; justify-content: center; }
.texture :deep(.it) { width: 100%; height: 100%; object-fit: contain; }
</style>
