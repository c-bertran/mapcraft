<template>
 <div class="column gap-4">
  <h2 class="text-h5">Mapcraft {{ version }}</h2>
  <updater />
  <McSection v-for="entry in licenses" :key="entry.name" :title="entry.name + ' license'">
   <pre style="white-space: pre-wrap">{{ entry.text }}</pre>
  </McSection>
 </div>
</template>

<script setup lang="ts">
import { McSection } from '@/app/ui';
import { version } from '../../../src-tauri/tauri.conf.json';
import vueLicense from '../../../node_modules/vue/LICENSE?raw';
import quasarLicense from '../../../node_modules/quasar/LICENSE?raw';
import Updater from '../Updater.vue';
const licenses = [{ name: 'Vue', text: vueLicense }, { name: 'Quasar', text: quasarLicense }];
</script>
