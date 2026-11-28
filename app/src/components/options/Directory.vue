<template>
 <span>{{ $t('components.options.directory.title') }}</span>
 <div v-for="(key, index) in keys" :key="key" class="row items-center gap-2">
  <McInput :model-value="store.directory[key]" readonly :label="$t('components.options.directory.' + key)" class="grow" />
  <McButton icon="folder" :aria-label="$t('components.options.directory.' + key)" @click="changeDir(index)" />
 </div>
</template>
<script lang="ts">
import { open } from '@tauri-apps/plugin-dialog';
import { defineComponent } from 'vue';
import { McInput, McButton, useToast } from '@/app/ui';
import { globalStore } from '@/store/global';

export default defineComponent({
	name: 'OptionsDirectory',
 components: { McInput, McButton },
	setup() {
		const store = globalStore(), toast = useToast();
		const keys = ['game', 'resource', 'save', 'temp'] as const;
		const changeDir = async (type: number) => {
			try {
				const key = (['game', 'resource', 'save', 'temp'] as const)[type];
				if (!key) return;
				const path = await open({ directory: true, recursive: true, defaultPath: store.directory[key] });
				if (typeof path === 'string') store.directory[key] = path;
			} catch (cause) { toast.error(String(cause)); }
		};
		return { store, changeDir, keys };
	}
});
</script>
