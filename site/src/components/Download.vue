<script setup lang="ts">
import { onMounted, ref } from 'vue';

const props = defineProps<{ fallback: string; none: string }>();
const RELEASES = 'https://github.com/mapcraft-app/mapcraft/releases';
const groups = [
  { os: 'Windows', re: /\.(msi|exe)$/i },
  { os: 'macOS', re: /\.dmg$/i },
  { os: 'Linux', re: /\.(AppImage|deb)$/i },
];
type Asset = { name: string; browser_download_url: string };
const tag = ref('');
const assets = ref<Asset[]>([]);
const failed = ref(false);

onMounted(async () => {
  try {
    const r = await fetch('https://api.github.com/repos/mapcraft-app/mapcraft/releases/latest');
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    tag.value = j.tag_name;
    assets.value = j.assets;
  } catch {
    failed.value = true;
  }
});
</script>

<template>
  <div>
    <p v-if="failed">
      {{ props.fallback }} <a :href="RELEASES">{{ RELEASES }}</a>
    </p>
    <template v-else>
      <p v-if="tag"><strong>{{ tag }}</strong></p>
      <div v-for="g in groups" :key="g.os">
        <h3>{{ g.os }}</h3>
        <ul>
          <li v-for="a in assets.filter((x) => g.re.test(x.name))" :key="a.name">
            <a :href="a.browser_download_url">{{ a.name }}</a>
          </li>
        </ul>
        <p v-if="tag && !assets.some((x) => g.re.test(x.name))">{{ props.none }}</p>
      </div>
    </template>
  </div>
</template>
