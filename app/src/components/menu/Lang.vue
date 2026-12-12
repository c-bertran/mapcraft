<template>
  <McSelect
    v-model="locale"
    :options="localeOptions"
    :label="$t('pages.options.lang')"
    :class="{ 'lang-input': !isLarge }"
  />
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McSelect } from '@/app/ui';
import { globalStore } from '@/store/global';
import localeOptions from '@/i18n/options';

defineProps<{ isLarge?: boolean }>();

const { locale } = useI18n({ useScope: 'global' });
const store = globalStore();
const stored = localStorage.getItem('lang');
const saved = stored?.startsWith('__q_strn|') ? stored.slice(9) : stored;
if (saved && localeOptions.some((o) => o.value === saved)) locale.value = saved;

watch(
  locale,
  (value) => {
    localStorage.setItem('lang', value);
    store.setLang(value);
  },
  { immediate: true },
);
</script>

<style scoped>
.lang-input {
  width: 180px;
}
</style>
