<template>
	<div v-if="e" class="ed-insp">
		<header class="ed-head">
			<span class="ed-dot" :style="{ '--c': `var(--snd-${e.kind})` }" />
			<b class="mono ed-name">{{ e.path }}</b>
			<span class="grow" />
			<PlayButton :sound="e" />
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.sound.delete')" @click="remove" />
		</header>
		<div v-if="mainFile !== undefined" class="snd-insp-wave" :style="{ '--c': `var(--snd-${e.kind})` }"><Wave :file="mainFile" :path="e.path" :variant="playingVariant" :n="90" @seek="seek" /></div>

		<McSection v-model:open="open.sound" :title="$t('builtin.sound.insp.sound')">
			<div class="insp">
				<label>{{ $t('builtin.sound.insp.path') }}</label>
				<McInput :model-value="draft" mono :error="pathError" @update:model-value="draft = String($event)" @keydown.enter="rename" @blur="rename" />
				<label>{{ $t('builtin.sound.insp.kind') }}</label>
				<McSelect :model-value="e.kind" :options="kinds" :aria-label="$t('builtin.sound.insp.kind')" @update:model-value="e.kind = $event as typeof e.kind" />
				<label>{{ $t('builtin.sound.insp.source') }}</label>
				<McSelect :model-value="e.source ?? ''" :options="sources" @update:model-value="opt('source', String($event) as SoundEvent['source'])" />
				<label>{{ $t('builtin.sound.insp.subtitle') }}</label>
				<McInput :model-value="e.subtitle ?? ''" :placeholder="$t('builtin.sound.insp.subtitleHint')" @update:model-value="opt('subtitle', String($event))" />
				<template v-if="vanilla">
					<label>{{ $t('builtin.sound.insp.replace') }}</label>
					<McSwitch :model-value="e.replace ?? false" :label="$t('builtin.sound.insp.replaceHint')" @update:model-value="opt('replace', $event || undefined)" />
				</template>
			</div>
		</McSection>

		<McSection v-if="e.kind === 'voice'" v-model:open="open.dialogue" :title="$t('builtin.sound.insp.dialogue')">
			<div class="insp">
				<label>{{ $t('builtin.sound.insp.speaker') }}</label>
				<McInput :model-value="e.speaker ?? ''" @update:model-value="opt('speaker', String($event))" />
				<label>{{ $t('builtin.sound.insp.text') }}</label>
				<McInput :model-value="e.text ?? ''" :rows="3" @update:model-value="opt('text', String($event))" />
			</div>
			<div class="ed-hint">{{ $t('builtin.sound.insp.dialogueHint') }}</div>
		</McSection>

		<McSection v-if="!vanilla" v-model:open="open.playback" :title="$t('builtin.sound.insp.playback')">
			<div class="insp">
				<template v-if="e.kind === 'music' || e.kind === 'ambience'">
					<label>{{ $t('builtin.sound.insp.loop') }}</label>
					<McSwitch :model-value="e.loop ?? true" @update:model-value="e.loop = $event" />
				</template>
				<template v-if="e.kind === 'music'">
					<label>{{ $t('builtin.sound.insp.intro') }}</label>
					<McSelect :model-value="e.intro ?? ''" :options="intros" @update:model-value="opt('intro', String($event))" />
				</template>
				<label>{{ $t('builtin.sound.insp.range') }}</label>
				<McInput type="number" :model-value="e.range ?? 16" :min="1" :step="1" :suffix="$t('builtin.sound.insp.blocks')" @update:model-value="opt('range', Number($event) === 16 || !$event ? undefined : Math.max(1, Math.round(Number($event))))" />
				<label>{{ $t('builtin.sound.insp.everywhere') }}</label>
				<McSwitch :model-value="e.everywhere ?? false" :label="$t('builtin.sound.insp.everywhereHint')" @update:model-value="opt('everywhere', $event || undefined)" />
				<label>{{ $t('builtin.sound.insp.length') }}</label>
				<span class="mono ed-muted">{{ e.length === undefined ? '—' : `${e.length.toFixed(2)} s` }}</span>
				<label>{{ $t('builtin.sound.insp.disc') }}</label>
				<McSwitch :model-value="!!e.disc" :disabled="e.length === undefined" :label="$t('builtin.sound.insp.discHint')" @update:model-value="e.disc = $event ? { comparator: 15 } : undefined" />
				<label v-if="e.disc">{{ $t('builtin.sound.insp.discDescription') }}</label>
				<McInput v-if="e.disc" :model-value="e.disc.description ?? ''" :placeholder="e.subtitle ?? e.path" @update:model-value="e.disc.description = String($event) || undefined" />
				<label v-if="e.disc">{{ $t('builtin.sound.insp.discComparator') }}</label>
				<McInput v-if="e.disc" type="number" :model-value="e.disc.comparator ?? 15" :min="0" :max="15" :step="1" @update:model-value="e.disc.comparator = Math.min(15, Math.max(0, Math.round(Number($event) || 0)))" />
			</div>
		</McSection>

		<McSection v-model:open="open.variants" :title="$t('builtin.sound.insp.variants')" :summary="String(e.variants.length)">
			<div v-for="(v, i) in e.variants" :key="i" class="snd-var">
				<PlayButton :sound="e" :variant="i" />
				<span class="mono snd-var-name" :title="v.file ?? v.event">{{ v.file ?? v.event }}</span>
				<McInput v-for="f in FIELDS" :key="f.key" type="number" :model-value="v[f.key] ?? 1" :min="f.min" :max="f.max" :step="f.step" :aria-label="$t(`builtin.sound.insp.${f.key}`)" @update:model-value="vopt(v, f.key, clamp(f, Number($event) || 1), 1)" />
				<McButton variant="ghost" :size="24" icon="close" :aria-label="$t('builtin.sound.insp.removeVariant')" @click="e.variants.splice(i, 1)" />
				<div class="snd-var-flags">
					<McCheckbox v-for="k in FLAGS" :key="k" :model-value="v[k] ?? false" :label="$t(`builtin.sound.insp.${k}`)" @update:model-value="vopt(v, k, $event === true, false)" />
				</div>
			</div>
			<div class="snd-var-head mono ed-muted">{{ $t('builtin.sound.insp.variantCols') }}</div>
			<div class="row gap-2 wrap mt-2">
				<McButton :size="24" icon="upload_file" :label="$t('builtin.sound.insp.addFiles')" @click="$emit('import', e.path)" />
				<McButton :size="24" icon="add" :label="$t('builtin.sound.insp.addEvent')" @click="e.variants.push({ event: 'minecraft:block.note_block.bell' })" />
				<McButton :size="24" icon="tune" :label="$t('builtin.sound.insp.jitter')" :disabled="!e.variants.some((v) => v.file !== undefined && v.pitch === undefined)" @click="jitter" />
			</div>
			<div class="ed-hint">{{ $t('builtin.sound.insp.variantsHint') }}</div>
		</McSection>

		<McSection v-model:open="open.used" :title="$t('builtin.sound.insp.usedBy')" :summary="String(uses.length)">
			<div v-if="!uses.length" class="ed-hint">{{ $t('builtin.sound.insp.unused') }}</div>
			<div v-for="(u, i) in uses" :key="i" class="snd-use">
				<McIcon :name="USE_ICONS[u.type]" />
				<RouterLink v-if="u.type === 'cutscene'" :to="{ path: '/cutscene', query: { id: String(u.id) } }">{{ u.name }}{{ u.voice ? ` · ${$t('builtin.sound.insp.voiceLine')}` : '' }}</RouterLink>
				<span v-else-if="u.type === 'area'">{{ $t('builtin.sound.insp.area', { name: u.zone }) }}</span>
				<span v-else-if="u.type === 'spawn'">{{ $t('builtin.sound.music.spawn') }}</span>
				<span v-else>{{ u.type === 'intro' ? $t('builtin.sound.insp.introOf', { name: u.name }) : u.name }}</span>
			</div>
		</McSection>

		<McSection v-if="!vanilla" v-model:open="open.cmd" :title="$t('builtin.sound.insp.commands')">
			<div v-for="c in commands" :key="c" class="snd-cmd"><code>{{ c }}</code><McButton variant="ghost" :size="24" icon="content_copy" :aria-label="$t('builtin.sound.copy')" @click="copy(c)" /></div>
			<div class="ed-hint">{{ $t('builtin.sound.insp.commandsHint') }}</div>
		</McSection>
	</div>
	<McEmpty v-else icon="graphic_eq" :title="$t('builtin.sound.insp.none')" />
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { McButton, McCheckbox, McEmpty, McIcon, McInput, McSection, McSelect, McSwitch, useToast } from '@/app/ui';
import { SOUND_SOURCES } from '@/app/core/mapFile';
import { DEFAULT_SOURCE, sourceOf } from '@/app/core/gen/sound';
import { KINDS, deleteSound, renameSound, usedBy, type SoundEvent, type Variant } from '../lib/model';
import { play, playing } from '../lib/player';
import { current, data, mapDir, selected } from '../lib/state';
import PlayButton from './PlayButton.vue';
import Wave from './Wave.vue';

defineEmits<{ import: [path: string] }>();
const FIELDS = [
	{ key: 'weight', min: 1, max: Infinity, step: 1, round: true },
	{ key: 'volume', min: 0.05, max: 1, step: 0.05, round: false },
	{ key: 'pitch', min: 0.5, max: 2, step: 0.05, round: false },
] as const;
const FLAGS = ['stream', 'preload'] as const;
const clamp = (f: (typeof FIELDS)[number], n: number) => Math.min(f.max, Math.max(f.min, f.round ? Math.round(n) : n));
const USE_ICONS = { cutscene: 'movie', area: 'select_all', spawn: 'home', list: 'queue_music', intro: 'queue_music' };
const { t } = useI18n();
const toast = useToast();
const e = current;
const open = reactive({ sound: true, dialogue: true, playback: true, variants: true, used: true, cmd: false });
const draft = ref('');
const vanilla = computed(() => e.value?.path.startsWith('minecraft:') ?? false);
const kinds = computed(() => KINDS.map((value) => ({ value, label: t(`builtin.sound.kind.${value}`) })));
const sources = computed(() => [
	{ value: '', label: t('builtin.sound.insp.sourceDefault', { source: e.value ? DEFAULT_SOURCE[e.value.kind] : '' }) },
	...SOUND_SOURCES.map((value) => ({ value, label: value })),
]);
const intros = computed(() => [
	{ value: '', label: t('builtin.sound.insp.noIntro') },
	...(data.value?.sounds.events ?? []).filter((x) => x.kind === 'music' && x !== e.value && !x.path.includes(':')).map((x) => ({ value: x.path, label: x.path })),
]);
const playingVariant = computed(() => playing.path === e.value?.path ? playing.variant : undefined);
const mainFile = computed(() => e.value?.variants[playingVariant.value ?? 0]?.file ?? e.value?.variants.find((v) => v.file !== undefined)?.file);
const uses = computed(() => data.value && e.value ? usedBy(data.value, e.value) : []);
const commands = computed(() => {
	const x = e.value;
	if (!x) return [];
	return [
		`function mapcraft:sound/play {sound:"${x.path}"}`,
		`execute at @s run function mapcraft:sound/emit {sound:"${x.path}"}`,
		...(x.kind === 'voice' ? [`function mapcraft:sound/say {sound:"${x.path}"}`] : []),
		...(x.kind === 'music' ? [`function mapcraft:sound/music/play {id:${x.id}}`, `function mapcraft:sound/music/queue {id:${x.id}}`] : []),
		...(x.kind === 'ambience' ? [`function mapcraft:sound/ambience/play {id:${x.id}}`] : []),
		`playsound mapcraft:${x.path} ${sourceOf(x)} @s`,
	];
});
const pathError = computed(() => {
	const p = draft.value;
	if (!e.value || p === e.value.path) return undefined;
	if (!/^(minecraft:)?[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/.test(p)) return t('builtin.sound.insp.pathInvalid');
	if (data.value?.sounds.events.some((x) => x.path === p)) return t('builtin.sound.insp.pathTaken');
	return undefined;
});

watch(() => e.value?.path, (p) => {
	draft.value = p ?? '';
}, { immediate: true });

function seek(at: number) {
	const x = e.value!;
	void play(mapDir.value, x, x.variants.findIndex((v) => v.file === mainFile.value), false, at).catch(() => {});
}

// Optional fields: an empty value removes the key, so the map file keeps only what was set.
function opt<K extends keyof SoundEvent>(key: K, value: SoundEvent[K] | '' | undefined) {
	if (value === '' || value === undefined) delete e.value![key];
	else e.value![key] = value as SoundEvent[K];
}

function vopt<K extends keyof Variant>(v: Variant, key: K, value: Variant[K], fallback: Variant[K]) {
	if (value === fallback) delete v[key];
	else v[key] = value;
}

// Godot's random pitch, the Minecraft way: two more variants of each file, a little lower and higher.
function jitter() {
	const x = e.value!;
	for (const v of x.variants.filter((y) => y.file !== undefined && y.pitch === undefined)) {
		x.variants.push({ ...v, pitch: 0.9 }, { ...v, pitch: 1.1 });
	}
}

function rename() {
	const x = e.value;
	if (!x || draft.value === x.path) return;
	if (pathError.value) {
		draft.value = x.path;
		return;
	}
	renameSound(data.value!, x.path, draft.value);
	selected.value = draft.value;
}

function remove() {
	const x = e.value!;
	deleteSound(data.value!, x);
	selected.value = undefined;
	toast.info(t('builtin.sound.deleted', { name: x.path }));
}

const copy = (c: string) => writeText(c).then(() => toast.info(t('builtin.sound.copied'))).catch((err) => toast.error(String(err)));
</script>

<style scoped>
.snd-insp-wave { cursor: pointer; height: 48px; padding: 6px 10px; border-bottom: 1px solid var(--border); }
.snd-var { display: grid; grid-template-columns: 24px minmax(0, 1fr) 52px 60px 60px 24px; gap: 4px; align-items: center; padding: 2px 0; }
.snd-var-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.snd-var-flags { grid-column: 2 / -1; display: flex; gap: 12px; padding-bottom: 4px; border-bottom: 1px solid var(--border); }
.snd-var-head { font-size: 10.5px; margin-top: 4px; }
.snd-use { display: flex; align-items: center; gap: 6px; padding: 2px 0; font-size: var(--fs-sm); }
.snd-cmd { display: flex; align-items: center; gap: 4px; }
.snd-cmd code { flex: 1; font-family: var(--font-mono); font-size: 11px; overflow-x: auto; white-space: nowrap; padding: 3px 6px; background: var(--bg-sunken); border-radius: 4px; }
</style>
