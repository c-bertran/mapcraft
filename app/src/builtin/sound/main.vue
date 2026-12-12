<template>
	<div class="snd-root">
		<div class="snd-top">
			<div class="snd-tabs" role="tablist">
				<button v-for="x in tabs" :key="x.value" type="button" role="tab" :aria-selected="tab === x.value" :class="{ on: tab === x.value }" :style="{ '--c': x.color }" @click="tab = x.value">
					<McIcon v-if="x.icon" :name="x.icon" :size="16" /><span v-else class="ed-dot" />{{ x.label }}<small>{{ x.count }}</small>
				</button>
			</div>
			<span class="grow" />
			<span v-if="saveError" class="ed-err" :title="saveError"><McIcon name="error" :size="16" />{{ $t('builtin.sound.saveFail') }}</span>
			<McSwitch :model-value="data?.sounds.settings.mute_vanilla_music ?? false" :label="$t('builtin.sound.muteVanilla')" @update:model-value="data && (data.sounds.settings.mute_vanilla_music = $event)" />
			<McButton variant="primary" icon="upload_file" :label="$t('builtin.sound.import.button')" @click="openImport()" />
		</div>
		<McSplitter direction="horizontal" class="snd-body">
			<McSplitterPanel :default-size="72" :min-size="45">
				<AllView v-if="tab === 'all'" />
				<VoiceView v-else-if="tab === 'voice'" @import="openImport(undefined, $event)" />
				<MusicView v-else-if="tab === 'music'" @import="openImport(undefined, $event)" />
				<ProblemsView v-else-if="tab === 'problems'" />
				<PadView v-else :kind="tab" @import="openImport(undefined, $event)" />
			</McSplitterPanel>
			<McSplitterHandle />
			<McSplitterPanel :default-size="28" :min-size="20" class="ed-side ed-right">
				<Inspector @import="openImport($event)" />
			</McSplitterPanel>
		</McSplitter>
		<ImportDialog v-model:open="importOpen" :target="importTarget" :folder="importFolder" />
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { McButton, McIcon, McSplitter, McSplitterHandle, McSplitterPanel, McSwitch, useToast } from '@/app/ui';
import { onRestore } from '@/app/history';
import { currentMapDir } from '@/app/useMapEditor';
import { KINDS, problems } from './lib/model';
import { stop } from './lib/player';
import { data, files, load, persist, saveError, selected, tab } from './lib/state';
import AllView from './components/AllView.vue';
import ImportDialog from './components/ImportDialog.vue';
import Inspector from './components/Inspector.vue';
import MusicView from './components/MusicView.vue';
import PadView from './components/PadView.vue';
import ProblemsView from './components/ProblemsView.vue';
import VoiceView from './components/VoiceView.vue';

const { t } = useI18n();
const toast = useToast();
const route = useRoute();
const importOpen = ref(false);
const importTarget = ref<string>();
const importFolder = ref<string>();

const tabs = computed(() => {
	const events = data.value?.sounds.events ?? [];
	return [
		{ value: 'all' as const, label: t('builtin.sound.tab.all'), icon: 'list', color: 'var(--accent)', count: events.length },
		...KINDS.map((k) => ({ value: k, label: t(`builtin.sound.kind.${k}`), icon: undefined, color: `var(--snd-${k})`, count: events.filter((e) => e.kind === k).length })),
		{ value: 'problems' as const, label: t('builtin.sound.tab.problems'), icon: 'warning', color: 'var(--danger)', count: data.value ? problems(data.value, files.value).length : 0 },
	];
});

function openImport(target?: string, folder?: string) {
	importTarget.value = target;
	importFolder.value = folder;
	importOpen.value = true;
}

// ?id=<n> (palette, a cutscene's "Edit in Sounds") selects that sound; ?create=1 opens the import.
function fromQuery() {
	const e = data.value?.sounds.events.find((x) => String(x.id) === route.query.id);
	if (e) {
		selected.value = e.path;
		tab.value = e.kind;
	}
	if (route.query.create) openImport();
}

watch(() => [route.query.id, route.query.create], fromQuery);

let offRestore = () => {};
onBeforeMount(() => {
	const reload = () => load(currentMapDir()).then(fromQuery).catch((e) => {
		console.error(e);
		toast.error(String(e));
	});
	void reload();
	offRestore = onRestore(() => void reload());
});

onUnmounted(() => {
	offRestore();
	stop();
	void persist();
});
</script>

<style>
.snd-root { --snd-music: var(--kind-mus); --snd-ambience: var(--kind-rec); --snd-voice: var(--kind-adv); --snd-sfx: var(--kind-cut); --snd-ui: var(--kind-trg); }
.snd-view { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.snd-bar { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.snd-h { display: flex; align-items: center; gap: 6px; margin: 14px 0 6px; font-size: var(--fs-cap); text-transform: uppercase; letter-spacing: .06em; color: var(--text-muted); font-weight: 500; }
</style>

<style scoped>
.snd-root { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.snd-top { display: flex; align-items: center; gap: 12px; padding: 0 12px; border-bottom: 1px solid var(--border); background: var(--bg-panel); min-height: 40px; }
.snd-tabs { display: flex; align-self: stretch; gap: 2px; }
.snd-tabs button { display: flex; align-items: center; gap: 6px; padding: 0 10px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--text-muted); font: inherit; font-size: var(--fs-sm); cursor: pointer; }
.snd-tabs button.on { color: var(--text); border-bottom-color: var(--c); font-weight: 500; }
.snd-tabs small { font-family: var(--font-mono); font-size: 10.5px; color: var(--text-faint); }
.snd-body { flex: 1; min-height: 0; }
</style>
