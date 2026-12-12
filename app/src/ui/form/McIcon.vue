<script setup lang="ts">
import './form.css';

defineProps<{ name: string, size?: 16 | 18 }>();
</script>

<template>
  <span class="ms" :class="size && `s${size}`" aria-hidden="true">{{ name }}</span>
</template>
