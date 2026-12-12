<template>
	<div class="snd-view">
		<div class="snd-bar">
			<McSegmented v-model="by" :options="[{ value: 'speaker', label: $t('builtin.sound.voice.bySpeaker') }, { value: 'cutscene', label: $t('builtin.sound.voice.byCutscene') }]" :aria-label="$t('builtin.sound.voice.group')" />
			<span class="grow" />
			<McButton :size="24" icon="add" :label="$t('builtin.sound.voice.newLine')" @click="newLine" />
			<McButton :size="24" icon="upload_file" :label="$t('builtin.sound.import.button')" @click="$emit('import', 'voice')" />
		</div>
		<div class="snd-script">
			<template v-for="g in groups" :key="g.title">
				<div class="snd-who">
					<span class="snd-av">{{ g.title.slice(0, 1).toUpperCase() }}</span>{{ g.title }}
					<span class="ed-muted">{{ $t('builtin.sound.voice.lines', { n: g.lines.length }) }}</span>
				</div>
				<div v-for="e in g.lines" :key="`${g.title}-${e.id}`" class="snd-line" :class="{ sel: e.path === selected, todo: !e.variants.length }" @click="selected = e.path">
					<PlayButton :sound="e" />
					<div>
						<input class="snd-txt" :value="e.text ?? ''" :placeholder="$t('builtin.sound.voice.textHint')" @input="e.text = ($event.target as HTMLInputElement).value || undefined" @click.stop="selected = e.path" />
						<div class="mono ed-muted snd-id">{{ e.path }}</div>
					</div>
					<div class="snd-line-wave" :style="{ '--c': 'var(--snd-voice)' }">
						<Wave v-if="e.variants[0]?.file" :file="e.variants[0].file" :path="e.path" :n="40" />
						<span v-else class="ed-muted">{{ $t('builtin.sound.voice.notRecorded') }}</span>
					</div>
					<span class="mono ed-muted">{{ e.length === undefined ? '' : `${e.length.toFixed(1)} s` }}</span>
				</div>
			</template>
			<McEmpty v-if="!groups.length" icon="record_voice_over" :title="$t('builtin.sound.voice.empty')" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McEmpty, McSegmented } from '@/app/ui';
import { nextId, usedBy, type SoundEvent } from '../lib/model';
import { data, selected } from '../lib/state';
import PlayButton from './PlayButton.vue';
import Wave from './Wave.vue';

defineEmits<{ import: [folder: string] }>();
const { t } = useI18n();
const by = ref<'speaker' | 'cutscene'>('speaker');
const voices = computed(() => (data.value?.sounds.events ?? []).filter((e) => e.kind === 'voice'));

function group<K>(key: (e: SoundEvent) => { key: K, title: string }[]) {
	const out = new Map<K, { title: string, lines: SoundEvent[] }>();
	for (const e of voices.value) {
		for (const k of key(e)) {
			const g = out.get(k.key) ?? { title: k.title, lines: [] };
			if (!g.lines.includes(e)) g.lines.push(e);
			out.set(k.key, g);
		}
	}
	return [...out.values()];
}

const groups = computed(() => {
	const map = data.value;
	if (by.value === 'speaker') {
		const nobody = t('builtin.sound.voice.nobody');
		return group((e) => [{ key: e.speaker || nobody, title: e.speaker || nobody }]);
	}
	const cutscenes = (e: SoundEvent) => (map ? usedBy(map, e) : []).flatMap((u) => u.type === 'cutscene' ? [{ key: u.id, title: u.name }] : []);
	const rest = voices.value.filter((e) => !cutscenes(e).length);
	const out = group(cutscenes);
	return rest.length ? [...out, { title: t('builtin.sound.voice.noCutscene'), lines: rest }] : out;
});

function newLine() {
	const s = data.value?.sounds;
	if (!s) return;
	let n = s.events.length + 1;
	let path = `voice/line_${n}`;
	while (s.events.some((e) => e.path === path)) path = `voice/line_${++n}`;
	s.events.push({ id: nextId(s), path, kind: 'voice', text: '', variants: [] });
	selected.value = path;
}
</script>

<style scoped>
.snd-script { flex: 1; overflow: auto; background: var(--bg-panel); }
.snd-who { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 8px; padding: 6px 12px; background: var(--bg-sunken); border-bottom: 1px solid var(--border); font-weight: 600; font-size: var(--fs-sm); }
.snd-av { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--snd-voice); background: color-mix(in srgb, var(--snd-voice) 22%, transparent); }
.snd-line { display: grid; grid-template-columns: 24px minmax(0, 1fr) 140px 56px; gap: 10px; align-items: center; padding: 6px 12px; border-bottom: 1px solid var(--border); cursor: pointer; }
.snd-line:hover { background: var(--bg-hover); }
.snd-line.sel { background: var(--bg-selected); }
.snd-txt { width: 100%; border: 0; background: transparent; color: var(--text); font: inherit; font-size: 14px; padding: 2px 0; }
.snd-txt:focus { outline: 1px solid var(--focus); border-radius: 3px; }
.snd-id { font-size: 10.5px; }
.snd-line-wave { height: 22px; display: flex; align-items: center; font-size: 11px; }
.snd-line.todo .snd-line-wave { border: 1px dashed var(--border-strong); border-radius: 4px; justify-content: center; }
</style>
