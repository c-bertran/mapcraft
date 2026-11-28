<template>
 <McInput v-model="username" :label="$t('components.options.minecraftUser.title')" :help="$t('components.options.minecraftUser.tooltip')" :debounce="100" />
</template>
<script lang="ts">
import { defineComponent, computed } from 'vue';
import { McInput } from '@/app/ui';
import { userStore } from '@/store/user';
export default defineComponent({
 name: 'OptionsMinecraftUser',
 components: { McInput },
 setup () {
  const store = userStore();
  const username = computed({ get: () => store.minecraftUsername, set: (value: string | null) => { store.minecraftUsername = value; } });
  return { username };
 }
});
</script>
