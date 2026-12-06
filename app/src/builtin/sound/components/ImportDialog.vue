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
				<li v-for="g in groups" :key="g.name"><McIcon :name="g.files.length > 1 ? 'library_music' : 'music_note'" /><span class="mono">{{ target ?? `${folder ? folder + '/' : ''}${g.name}` }}</span><span v-if="g.files.length > 1" class="snd-muted">{{ $t('builtin.sound.import.variants', { n: g.files.length }) }}</span><span v-if="state[g.name]" class="snd-muted">· {{ state[g.name] }}</span></li>
			</ul>
			<div class="insp mt-2">
				<label>{{ $t('builtin.sound.import.options') }}</label>
				<div class="column gap-1">
					<McCheckbox v-model="opts.mono" :label="$t('builtin.sound.import.mono')" />
					<McCheckbox v-model="opts.trim" :label="$t('builtin.sound.import.trim')" />
					<McCheckbox v-model="opts.normalize" :label="$t('builtin.sound.import.normalize')" />
				</div>
				<label>{{ $t('builtin.sound.import.quality') }}</label>
				<McSlider v-model="opts.quality" :min="0" :max="10" :step="1" />
			</div>
			<div class="snd-hint">{{ $t('builtin.sound.import.hint') }}</div>
		</template>
		<template #footer>
			<span v-if="busy" class="snd-muted">{{ $t('builtin.sound.import.progress', { n: done, total: picked.length }) }}</span>
			<McButton variant="primary" icon="download" :label="$t('builtin.sound.import.go')" :loading="busy" :disabled="!picked.length || !folderOk || busy" @click="run" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCheckbox, McDialog, McIcon, McInput, McSegmented, McSlider, useToast } from '@/app/ui';
import { importSound } from '../lib/audio';
import { KINDS, PRESETS, folderOf, groupFiles, kindOfPath, nextId, normalizeName, type Kind, type SoundEvent } from '../lib/model';
import { data, files, mapDir, noteFile, selected } from '../lib/state';

// Batch import: numbered files become one sound with variants; `target` adds the files as variants of that sound.
const props = defineProps<{ target?: string, folder?: string }>();
const open = defineModel<boolean>('open', { default: false });
const { t } = useI18n();
const toast = useToast();
const picked = ref<{ name: string, file: File }[]>([]);
const folder = ref(''), kind = ref<Kind>('sfx'), grouped = ref(true), over = ref(false), busy = ref(false), done = ref(0);
const state = reactive<Record<string, string>>({});
const opts = reactive({ mono: true, trim: false, normalize: false, quality: 5 });
const kinds = computed(() => KINDS.map((value) => ({ value, label: t(`builtin.sound.kind.${value}`) })));
const folderOk = computed(() => !folder.value || /^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/.test(folder.value));
watch(open, (o) => { if (o) { picked.value = []; folder.value = props.folder ?? ''; kind.value = kindOfPath(folder.value); Object.keys(state).forEach((k) => delete state[k]); } });
watch(kind, (k) => { opts.mono = PRESETS[k].mono; });
watch(folder, (f) => { if (f) kind.value = kindOfPath(f); });

const add = (list: FileList | File[]) => {
	for (const file of list) picked.value.push({ name: normalizeName(file.name), file });
};
const pick = (ev: Event) => { const input = ev.target as HTMLInputElement; if (input.files) add(input.files); input.value = ''; };
const drop = (ev: DragEvent) => { over.value = false; if (ev.dataTransfer?.files) add(ev.dataTransfer.files); };
const groups = computed(() => props.target ? [{ name: picked.value[0]?.name ?? '', files: picked.value.map((p) => p.name) }]
	: grouped.value ? groupFiles(picked.value.map((p) => p.name)) : picked.value.map((p) => ({ name: p.name, files: [p.name] })));

// A free file name in the folder: name, name_2, name_3…
const freeFile = (base: string, taken: Set<string>) => { let f = base, n = 2; while (files.value.has(f) || taken.has(f)) f = `${base}_${n++}`; taken.add(f); return f; };
const freePath = (base: string) => { let p = base, n = 2; while (data.value?.sounds.events.some((e) => e.path === p)) p = `${base}_${n++}`; return p; };

async function run() {
	const s = data.value?.sounds;
	if (!s) return;
	busy.value = true; done.value = 0;
	// Files of a vanilla override go to vanilla/, else next to the sound.
	const dir = props.target ? (props.target.startsWith('minecraft:') ? 'vanilla' : folderOf(props.target)) : folder.value;
	const taken = new Set<string>();
	let first: string | undefined;
	for (const g of groups.value) {
		const target = props.target ? s.events.find((e) => e.path === props.target) : undefined;
		const k = target?.kind ?? kind.value;
		const variants: SoundEvent['variants'] = [];
		let length = 0;
		for (const name of g.files) {
			const p = picked.value.find((x) => x.name === name)!;
			const dest = freeFile(dir ? `${dir}/${name}` : name, taken);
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
		const path = freePath(dir ? `${dir}/${g.name}` : g.name);
		s.events.push({ id: nextId(s), path, kind: k, ...(PRESETS[k].loop !== undefined ? { loop: PRESETS[k].loop } : {}), ...(length ? { length: Number(length.toFixed(3)) } : {}), variants });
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
