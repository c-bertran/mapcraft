<template>
	<span class="text-h6">{{ $t('components.options.directory.title') }}</span>
	<q-input
		v-model="store.directory.game"
		readonly
		standard
		:label="$t('components.options.directory.game')"
	>
		<template v-slot:append>
			<q-btn flat round color="secondary" icon="folder" @click="changeDir(0)" />
		</template>
	</q-input>
		
	<q-input
		v-model="store.directory.resource"
		readonly
		standard
		:label="$t('components.options.directory.resource')"
	>
		<template v-slot:append>
			<q-btn flat round color="secondary" icon="folder" @click="changeDir(1)" />
		</template>
	</q-input>
	<q-input
		v-model="store.directory.save"
		readonly
		standard
		:label="$t('components.options.directory.save')"
	>
		<template v-slot:append>
			<q-btn flat round color="secondary" icon="folder" @click="changeDir(2)" />
		</template>
	</q-input>
	<q-input
		v-model="store.directory.temp"
		readonly
		standard
		:label="$t('components.options.directory.temp')"
	>
		<template v-slot:append>
			<q-btn flat round color="secondary" icon="folder" @click="changeDir(3)" />
		</template>
	</q-input>
</template>

<script lang="ts">
import { open } from '@tauri-apps/plugin-dialog';
import { defineComponent } from 'vue';
import { useQuasar } from 'quasar';
import { globalStore } from '@/store/global';

export default defineComponent({
	name: 'OptionsDirectory',
	setup() {
		const store = globalStore(), quasar = useQuasar();
		const changeDir = async (type: number) => {
			try {
				const key = (['game', 'resource', 'save', 'temp'] as const)[type];
				if (!key) return;
				const path = await open({ directory: true, recursive: true, defaultPath: store.directory[key] });
				if (typeof path === 'string') store.directory[key] = path;
			} catch (cause) { quasar.notify({ color: 'negative', message: String(cause) }); }
		};
		return { store, changeDir };
	}
});
</script>
