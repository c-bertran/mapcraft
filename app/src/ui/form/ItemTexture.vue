<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import { textureUrl } from '@/app/gameData';
import './form.css';

// Internal to McItemPicker. Blob URLs are cached (and revoked) by gameData, so nothing to clean up here.
const props = defineProps<{ id: string }>();
const src = ref<string>();
watchEffect((onCleanup) => {
  let live = true;
  onCleanup(() => { live = false; });
  src.value = undefined;
  void textureUrl(props.id).then((u) => { if (live) src.value = u; });
});
</script>

<template>
  <img v-if="src" class="it" :src="src" alt="">
  <span v-else class="it" />
</template>
