<template>
 <main class="column items-center justify-center gap-4">
  <div style="font-size: 30vh">{{ $t('pages.error.404') }}</div>
  <div style="font-size: 2rem; opacity: .4">{{ $t('pages.error.label') }}</div>
  <router-link to="/"><McButton :label="$t('pages.error.button')" /></router-link>
 </main>
</template>
<script setup lang="ts">
import { McButton } from '@/app/ui';
</script>
