<template>
	<nav class="rail" :aria-label="$t('components.menu.rail.label')">
		<mc-row icon="home" :selected="route.path === '/'" @click="go()">
			{{ $capitalize($t('components.list.home.title')) }}
		</mc-row>
		<mc-row
			v-for="builtin in builtins" :key="builtin.path"
			:icon="builtin.icon"
			:selected="route.path === `/${builtin.path}`"
			@click="go({ name: builtin.name, path: builtin.path })"
		>
			{{ $capitalize($t(`builtin.${builtin.path}.menu.name`)) }}
		</mc-row>
		<span class="sp" />
		<mc-row icon="menu_book" @click="docs">
			{{ $capitalize($t('components.menu.profile.documentation')) }}
		</mc-row>
		<mc-row icon="settings" :selected="route.path === '/options'" @click="settings">
			{{ $capitalize($t('components.menu.rail.settings')) }}
		</mc-row>
	</nav>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { openUrl } from '@tauri-apps/plugin-opener';
import { McRow } from '@/app/ui';
import { globalStore } from '@/store/global';
import { builtinList as builtins } from '@/builtin/front';
import router from '@/router/index';

const route = useRoute();
const store = globalStore();

const go = (data: { name: string, path: string } | null = null) => {
	store.plugin = data;
	console.info(`[PLUGIN] ${data ? data.name : '/'} is selected`);
	void router.push({ path: data ? `/${data.path}` : '/' });
};
const docs = () => {
	void openUrl(`https://mapcraft.app/${store.lang}/docs`).catch(console.error);
};
const settings = () => {
	store.plugin = null;
	void router.push({ path: '/options' });
};
</script>

<style scoped>
.rail {
	width: 196px;
	flex: none;
	padding: 8px;
	display: flex;
	flex-direction: column;
	gap: 1px;
	border-right: 1px solid var(--border);
	background: var(--bg-app);
}
.rail .mc-row {
	font-weight: 500;
}
.rail .mc-row :deep(.ms), .rail .mc-row .ms {
	color: var(--text-muted);
}
.rail .mc-row.sel .ms {
	color: var(--accent);
}
.sp {
	flex: 1;
}
</style>
