<template>
  <McInput
    v-model="store.minecraftUsername"
    :label="$t('components.options.minecraftUser.title')"
    :help="$t('components.options.minecraftUser.tooltip')"
    :debounce="100"
  />
</template>

<script setup lang="ts">
import { McInput } from '@/app/ui';
import { userStore } from '@/store/user';

const store = userStore();
</script>
