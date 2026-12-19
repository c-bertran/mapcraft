<template>
	<McDialog v-model:open="open" :title="target ? $t('builtin.sound.import.titleTo', { path: target }) : $t('builtin.sound.import.title')" :description="$t('builtin.sound.import.description')">
		<div class="snd-drop" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="drop">
			<McIcon name="upload_file" />
			<span>{{ $t('builtin.sound.import.drop') }}</span>
			<label class="snd-pick">{{ $t('builtin.sound.import.pick') }}<input type="file" multiple accept=".ogg,.wav,.mp3,.flac,.oga,audio/*" @change="pick" /></label>
		</div>
		<template v-if="picked.length">
			<div v-if="!target" class="insp mt-2">
				<label>{{ $t('builtin.sound.import.folder') }}</label>
				<McInput v-model="folder" mono :error="folderOk ? undefined : $t('builtin.sound.insp.pathInvalid')" :placeholder="'sfx/door'" />
				<label>{{ $t('builtin.sound.insp.kind') }}</label>
				<McSegmented v-model="kind" :options="kinds" :aria-label="$t('builtin.sound.insp.kind')" />
				<label />
				<McCheckbox v-model="grouped" :label="$t('builtin.sound.import.group')" />
			</div>
			<ul class="snd-groups">
				<li v-for="g in groups" :key="g.name">
					<McIcon :name="g.files.length > 1 ? 'library_music' : 'music_note'" />
					<span class="mono">{{ target ?? `${folder ? folder + '/' : ''}${g.name}` }}</span>
					<span v-if="g.files.length > 1" class="ed-muted">{{ $t('builtin.sound.import.variants', { n: g.files.length }) }}</span>
					<span v-if="state[g.name]" class="ed-muted">· {{ state[g.name] }}</span>
				</li>
			</ul>
			<div class="insp mt-2">
				<label>{{ $t('builtin.sound.import.options') }}</label>
				<div class="column gap-1">
					<McCheckbox v-model="opts.mono" :label="$t('builtin.sound.import.mono')" />
					<McCheckbox v-model="opts.trim" :label="$t('builtin.sound.import.trim')" />
					<McCheckbox v-model="opts.normalize" :label="$t('builtin.sound.import.normalize')" />
				</div>
				<label>{{ $t('builtin.sound.import.gain') }}</label>
				<McInput type="number" :model-value="opts.gain" :min="-24" :max="12" :step="0.5" suffix="dB" :disabled="opts.normalize" @update:model-value="opts.gain = Math.min(12, Math.max(-24, Number($event) || 0))" />
				<template v-if="level">
					<label />
					<div class="column gap-1 ed-muted">
						<span>{{ $t('builtin.sound.import.level', fmt(level)) }}</span>
						<span v-if="after">{{ $t('builtin.sound.import.levelAfter', fmt(after)) }}</span>
						<span v-if="picked.length > 1">{{ $t('builtin.sound.import.levelFile', { name: picked[0].name }) }}</span>
					</div>
				</template>
				<label>{{ $t('builtin.sound.import.quality') }}</label>
				<McSlider v-model="opts.quality" :min="0" :max="10" :step="1" />
			</div>
			<div class="ed-hint">{{ $t('builtin.sound.import.hint') }}</div>
		</template>
		<template #footer>
			<span v-if="busy" class="ed-muted">{{ $t('builtin.sound.import.progress', { n: done, total: picked.length }) }}</span>
			<McButton variant="primary" icon="download" :label="$t('builtin.sound.import.go')" :loading="busy" :disabled="!picked.length || !folderOk || busy" @click="run" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCheckbox, McDialog, McIcon, McInput, McSegmented, McSlider, useToast } from '@/app/ui';
import { importSound, measureFile, type Level } from '../lib/audio';
import { gainToTarget } from '../lib/loudness';
import { KINDS, PATH_RE, PRESETS, folderOf, groupFiles, kindOfPath, nextId, normalizeName, type Kind, type SoundEvent } from '../lib/model';
import { data, files, mapDir, noteFile, selected } from '../lib/state';

const props = defineProps<{ target?: string, folder?: string }>();
const open = defineModel<boolean>('open', { default: false });
const { t } = useI18n();
const toast = useToast();
const picked = ref<{ name: string, file: File }[]>([]);
const folder = ref('');
const kind = ref<Kind>('sfx');
const grouped = ref(true);
const over = ref(false);
const busy = ref(false);
const done = ref(0);
const state = reactive<Record<string, string>>({});
const opts = reactive({ mono: true, trim: false, normalize: false, gain: 0, quality: 5 });
const level = ref<Level>();
const after = computed(() => {
	const l = level.value;
	if (!l) return undefined;
	const db = opts.normalize ? gainToTarget(l.lufs, l.peak) : opts.gain;
	return db === 0 ? undefined : { lufs: l.lufs + db, peak: l.peak + db };
});
const fmt = (l: Level) => ({ lufs: l.lufs.toFixed(1), peak: l.peak.toFixed(1) });
const kinds = computed(() => KINDS.map((value) => ({ value, label: t(`builtin.sound.kind.${value}`) })));
const folderOk = computed(() => !folder.value || PATH_RE.test(folder.value));
const groups = computed(() => {
	const names = picked.value.map((p) => p.name);
	if (props.target) return [{ name: names[0] ?? '', files: names }];
	return grouped.value ? groupFiles(names) : names.map((name) => ({ name, files: [name] }));
});

watch(open, (o) => {
	if (!o) return;
	picked.value = [];
	folder.value = props.folder ?? '';
	kind.value = kindOfPath(folder.value);
	for (const k of Object.keys(state)) delete state[k];
});
// The first file's level, measured once decoded.
watch(() => picked.value[0]?.file, (f) => {
	level.value = undefined;
	if (f) void measureFile(f).then((l) => { if (picked.value[0]?.file === f) level.value = l; }).catch(() => {});
});
watch(kind, (k) => {
	opts.mono = PRESETS[k].mono;
});
watch(folder, (f) => {
	if (f) kind.value = kindOfPath(f);
});

function add(list: FileList | File[]) {
	for (const file of list) picked.value.push({ name: normalizeName(file.name), file });
}

function pick(ev: Event) {
	const input = ev.target as HTMLInputElement;
	if (input.files) add(input.files);
	input.value = '';
}

function drop(ev: DragEvent) {
	over.value = false;
	if (ev.dataTransfer?.files) add(ev.dataTransfer.files);
}

function free(base: string, taken: (name: string) => boolean) {
	let name = base;
	let n = 2;
	while (taken(name)) name = `${base}_${n++}`;
	return name;
}

async function run() {
	const s = data.value?.sounds;
	if (!s) return;
	busy.value = true;
	done.value = 0;
	// Files of a vanilla override go to vanilla/, else next to the sound.
	const dir = props.target ? (props.target.startsWith('minecraft:') ? 'vanilla' : folderOf(props.target)) : folder.value;
	const prefix = (name: string) => dir ? `${dir}/${name}` : name;
	const taken = new Set<string>();
	const target = props.target ? s.events.find((e) => e.path === props.target) : undefined;
	let first: string | undefined;
	for (const g of groups.value) {
		const k = target?.kind ?? kind.value;
		const variants: SoundEvent['variants'] = [];
		let length = 0;
		for (const name of g.files) {
			const p = picked.value.find((x) => x.name === name)!;
			const dest = free(prefix(name), (f) => files.value.has(f) || taken.has(f));
			taken.add(dest);
			state[g.name] = name;
			try {
				const info = await importSound(mapDir.value, p.file, dest, opts);
				noteFile(dest, info);
				length = Math.max(length, info.duration ?? 0);
				variants.push({ file: dest, ...(PRESETS[k].stream || (info.duration ?? 0) > 4 ? { stream: true } : {}), ...(PRESETS[k].preload ? { preload: true } : {}) });
			} catch (err) {
				toast.error(t('builtin.sound.import.failed', { name: p.file.name, error: String(err) }));
			}
			done.value++;
		}
		state[g.name] = t('builtin.sound.import.done');
		if (!variants.length) continue;
		if (target) {
			target.variants.push(...variants);
			target.length = Math.max(target.length ?? 0, length) || undefined;
			first ??= target.path;
			continue;
		}
		const path = free(prefix(g.name), (p) => s.events.some((e) => e.path === p));
		const loop = PRESETS[k].loop;
		s.events.push({ id: nextId(s), path, kind: k, ...(loop === undefined ? {} : { loop }), ...(length ? { length: Number(length.toFixed(3)) } : {}), variants });
		first ??= path;
	}
	busy.value = false;
	if (first) selected.value = first;
	open.value = false;
}
</script>

<style scoped>
.snd-drop { display: flex; align-items: center; gap: 8px; padding: 14px; border: 1.5px dashed var(--border-strong); border-radius: var(--r-control); color: var(--text-muted); }
.snd-drop.over { border-color: var(--accent); background: var(--info-soft); }
.snd-pick { margin-left: auto; color: var(--accent); cursor: pointer; }
.snd-pick input { display: none; }
.snd-groups { list-style: none; padding: 0; margin: 8px 0 0; max-height: 200px; overflow: auto; }
.snd-groups li { display: flex; align-items: center; gap: 6px; padding: 2px 0; font-size: var(--fs-sm); }
</style>
