<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { detectSystem, installers } from './installers';

const props = defineProps<{ fr?: boolean; fallback: string; none: string }>();
const RELEASES = 'https://github.com/mapcraft-app/mapcraft/releases';
const release = ref<ReturnType<typeof installers> & { tag: string; os?: string }>();
const status = ref('');

onMounted(async () => {
  status.value = props.fr ? 'Recherche de la dernière version…' : 'Checking for the latest release…';
  try {
    const r = await fetch('https://api.github.com/repos/mapcraft-app/mapcraft/releases/latest', {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(String(r.status));
    const { tag_name: tag, assets } = await r.json();
    if (!tag || typeof tag !== 'string' || !Array.isArray(assets)) throw new Error('Invalid release');
    const { userAgentData } = navigator as Navigator & {
      userAgentData?: { getHighEntropyValues(keys: string[]): Promise<{ architecture?: string; bitness?: string }> };
    };
    const hints = await userAgentData?.getHighEntropyValues?.(['architecture', 'bitness']).catch(() => undefined);
    const system = detectSystem(navigator.userAgent, navigator.maxTouchPoints, hints);
    release.value = { tag, os: system.os, ...installers(assets, system) };
    status.value = '';
  } catch {
    status.value = props.fallback;
  }
});
</script>

<template>
  <div class="downloads not-content">
    <div role="status">
      <p v-if="status">{{ status }}</p>
      <div v-else-if="release" class="summary">
        <div>
          <strong>Mapcraft {{ release.tag }}</strong>
          <p v-if="release.recommended">{{ release.recommended.name }}</p>
          <p v-else-if="release.os === 'macOS'">
            {{ fr
              ? 'Sur Mac, cherchez arm64 ou aarch64 pour une puce Apple, x64 pour une puce Intel.'
              : 'On Mac, look for arm64 or aarch64 for Apple silicon, x64 for Intel.' }}
          </p>
          <p v-else-if="release.os">{{ fr ? 'Système détecté' : 'Detected system' }} ({{ release.os }})</p>
          <p v-else>{{ fr ? 'Choisissez votre système ci-dessous.' : 'Choose your system below.' }}</p>
        </div>
        <a v-if="release.recommended" class="mc-primary" :href="release.recommended.browser_download_url">
          {{ fr ? 'Télécharger pour' : 'Download for' }} {{ release.os }}
        </a>
      </div>
    </div>
    <dl v-if="release">
      <div v-for="{ system, files } in release.groups" :key="system">
        <dt>{{ system }}</dt>
        <dd>
          <a v-for="file in files" :key="file.name" :href="file.browser_download_url">{{ file.name }}</a>
          <span v-if="!files.length">{{ none }}</span>
        </dd>
      </div>
    </dl>
    <a :href="RELEASES" :class="{ 'mc-primary': !release }">{{ fr ? 'Toutes les versions sur GitHub' : 'All releases on GitHub' }}</a>
  </div>
</template>

<style scoped>
.downloads {
  margin-block: 1.5rem;
  overflow-wrap: anywhere;
}
.downloads a:not(.mc-primary) {
  color: var(--sl-color-text-accent);
}
.downloads > .mc-primary {
  margin-top: 0.75rem;
}
.downloads p, .downloads dd {
  margin: 0;
  color: var(--text-muted);
}
.summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem;
  background: var(--bg-sunken);
  border: 1px solid var(--border);
  border-radius: 8px;
}
.summary strong {
  font-size: 1.25rem;
}
.summary p, dd a {
  font-family: var(--font-mono);
  font-size: 0.875rem;
}
dl {
  margin: 1rem 0;
}
dl > div {
  display: grid;
  grid-template-columns: 6rem minmax(0, 1fr);
  gap: 0.5rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border);
}
dt {
  font-weight: 600;
}
dd a {
  display: block;
  width: fit-content;
  padding-block: 0.2rem;
}
@media (max-width: 32rem) {
  dl > div {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
