<template>
 <div class="row no-wrap items-center justify-center q-pa-md">
  <img src="imgs/minecraft/player.png" alt="" width="64" height="64" />
  <q-btn flat :label="user.minecraftUsername ?? ''" @click="$router.push({ path: '/options', hash: '#user' })" />
 </div>
 <div class="row justify-center q-pb-sm">
  <q-btn flat :label="$t('components.menu.profile.documentation')" @click="external" />
 </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { openUrl } from '@tauri-apps/plugin-opener';
import { globalStore } from '@/store/global';
import { userStore } from '@/store/user';
export default defineComponent({
 setup () {
  const global = globalStore();
  const user = userStore();
  const external = () => { void openUrl('https://mapcraft.app/' + global.lang + '/docs').catch(console.error); };
  return { user, external };
 }
});
</script>
