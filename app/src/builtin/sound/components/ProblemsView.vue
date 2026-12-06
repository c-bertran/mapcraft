<template>
	<div class="snd-view">
		<div class="snd-bar"><span class="snd-muted">{{ $t('builtin.sound.problem.hint') }}</span><span class="grow" /><McButton :size="24" icon="refresh" :label="$t('builtin.sound.problem.rescan')" @click="refreshFiles" /></div>
		<div class="snd-probs">
			<div v-for="(p, i) in list" :key="i" class="snd-prob">
				<McIcon :name="p.level === 'err' ? 'error' : 'warning'" :class="p.level" />
				<div class="grow">
					<div>{{ $t(`builtin.sound.problem.${p.key}`, { file: p.file ?? '' }) }}</div>
					<div class="mono snd-muted">{{ p.path ?? p.file }}</div>
				</div>
				<McButton v-if="p.path && events.has(p.path)" :size="24" :label="$t('builtin.sound.problem.open')" @click="selected = p.path" />
				<McButton v-if="p.key === 'orphan'" :size="24" icon="add" :label="$t('builtin.sound.problem.adopt')" @click="adopt(p.file!)" />
				<McButton v-if="p.key === 'orphan'" :size="24" variant="danger" icon="delete" :aria-label="$t('builtin.sound.problem.deleteFile')" @click="drop(p.file!)" />
			</div>
			<McEmpty v-if="!list.length" icon="check_circle" :title="$t('builtin.sound.problem.none')" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McEmpty, McIcon, useToast } from '@/app/ui';
import { ask } from '@tauri-apps/plugin-dialog';
import { removeSound } from '../lib/audio';
import { kindOfPath, nextId, problems } from '../lib/model';
import { data, files, mapDir, refreshFiles, selected } from '../lib/state';

const { t } = useI18n();
const toast = useToast();
const list = computed(() => data.value ? problems(data.value, files.value) : []);
const events = computed(() => new Set((data.value?.sounds.events ?? []).map((e) => e.path)));
// An orphan file (an old map's music, a file left by a delete) becomes a sound of its own.
function adopt(file: string) {
	const s = data.value?.sounds;
	if (!s) return;
	let path = file, n = 2;
	while (s.events.some((e) => e.path === path)) path = `${file}_${n++}`;
	s.events.push({ id: nextId(s), path, kind: kindOfPath(file), variants: [{ file }] });
	selected.value = path;
}
// Files are not in the undo history: deleting one is final, so it asks first.
async function drop(file: string) {
	if (!(await ask(t('builtin.sound.problem.confirmDelete', { file }), { kind: 'warning' }))) return;
	await removeSound(mapDir.value, file).catch((e) => toast.error(String(e)));
	await refreshFiles();
}
</script>

<style scoped>
.snd-probs { flex: 1; overflow: auto; background: var(--bg-panel); }
.snd-prob { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 1px solid var(--border); font-size: var(--fs-sm); }
.err { color: var(--danger); }
.warning, .warn { color: var(--warning); }
</style>
