<template>
  <div class="map-info">
    <img :src="store.info.icon" alt="" />
    <span>{{ store.info.name }}</span>
    <McButton variant="secondary" :label="$t('components.menu.mapInfo.label')" @click="$router.push('/map')" />
  </div>
</template>

<script setup lang="ts">
import { McButton } from '@/app/ui';
import { mapStore } from '@/store/map';

const store = mapStore();
</script>

<style scoped>
.map-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

img {
  width: 48px;
  height: 48px;
  object-fit: contain;
}
</style>
