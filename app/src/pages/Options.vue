<template>
 <div class="options-page">
  <nav class="options-nav" :aria-label="$t('pages.options.general')">
   <McButton v-for="item in tabs" :key="item.value" :variant="tab === item.value ? 'primary' : 'ghost'" :icon="item.icon" :label="$t(item.label)" @click="tab = item.value" />
  </nav>
  <main class="options-content">
   <template v-if="tab === 'general'">
    <h1>{{ $t('pages.options.general') }}</h1>
    <MapInfo />
    <Lang :is-large="true" />
    <OptionsMinecraftVersion />
    <OptionsDirectory />
   </template>
   <template v-else-if="tab === 'account'"><h1>{{ $t('pages.options.user') }}</h1><OptionsMinecraftUser /></template>
   <template v-else-if="tab === 'build'"><h1>{{ $t('pages.options.build') }}</h1><OptionsBuild /></template>
   <template v-else><h1>{{ $t('pages.options.info') }}</h1><OptionsInfo /></template>
  </main>
 </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { onBeforeRouteUpdate, useRoute } from 'vue-router';
import { McButton } from '@/app/ui';
import OptionsBuild from '@/components/options/Build.vue';
import OptionsDirectory from '@/components/options/Directory.vue';
import OptionsInfo from '@/components/options/Info.vue';
import OptionsMinecraftUser from '@/components/options/MinecraftUser.vue';
import OptionsMinecraftVersion from '@/components/options/MinecraftVersion.vue';
import Lang from '@/components/menu/Lang.vue';
import MapInfo from '@/components/menu/MapInfo.vue';
const tab = ref('general');
const tabs = [
 { value: 'general', icon: 'settings', label: 'pages.options.general' },
 { value: 'account', icon: 'account_circle', label: 'pages.options.user' },
 { value: 'build', icon: 'build', label: 'pages.options.build' },
 { value: 'info', icon: 'info', label: 'pages.options.info' }
];
const route = useRoute();
const toUser = (hash?: string) => { if (hash === '#user') tab.value = 'account'; };
onMounted(() => toUser(route.hash));
onBeforeRouteUpdate((r) => toUser(r.hash));
</script>
<style scoped>
.options-page { display:flex; height:100%; min-height:0; }
.options-nav { display:flex; flex-direction:column; gap:4px; padding:12px; border-right:1px solid var(--border); }
.options-content { flex:1; overflow:auto; padding:20px; display:flex; flex-direction:column; gap:16px; }
h1 { font-size:1.5rem; margin:0; }
</style>
