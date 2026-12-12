<template>
	<span>{{ $t('components.options.directory.title') }}</span>
	<div v-for="key in keys" :key="key" class="row items-end gap-2">
		<McInput
			:model-value="store.directory[key]"
			readonly
			:label="$t('components.options.directory.' + key)"
			class="grow"
		/>
		<McButton icon="folder" :aria-label="$t('components.options.directory.' + key)" @click="changeDir(key)" />
	</div>
</template>

<script setup lang="ts">
import { open } from '@tauri-apps/plugin-dialog';
import { McInput, McButton, useToast } from '@/app/ui';
import { globalStore } from '@/store/global';

const store = globalStore();
const toast = useToast();
const keys = ['game', 'resource', 'save', 'temp'] as const;

async function changeDir(key: (typeof keys)[number]) {
	try {
		const path = await open({ directory: true, recursive: true, defaultPath: store.directory[key] });
		if (typeof path === 'string') store.directory[key] = path;
	} catch (cause) {
		toast.error(String(cause));
	}
}
</script>
