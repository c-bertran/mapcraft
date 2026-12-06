<template>
	<div class="snd-view">
		<div class="snd-bar">
			<McInput v-model="q" :placeholder="$t('builtin.sound.all.search')" class="snd-search" />
			<McSelect v-model="kind" :options="kinds" />
			<McSelect v-model="folder" :options="folders" />
			<button v-for="(f, k) in smart" :key="k" type="button" class="mc-chip snd-chip" :class="{ on: filter === k }" @click="filter = filter === k ? '' : k">{{ $t(`builtin.sound.all.${k}`) }}</button>
			<span class="grow" />
			<span class="snd-muted">{{ $t('builtin.sound.all.count', { n: rows.length }) }}</span>
		</div>
		<div v-if="checked.size" class="snd-bulk">
			<b>{{ $t('builtin.sound.all.checked', { n: checked.size }) }}</b>
			<McSelect :model-value="''" :options="[{ value: '', label: $t('builtin.sound.all.setKind') }, ...kinds.slice(1)]" @update:model-value="setKind" />
			<McInput v-model="moveTo" mono :placeholder="$t('builtin.sound.all.moveTo')" class="snd-move" @keydown.enter="move" />
			<McButton :size="24" icon="drive_file_move" :label="$t('builtin.sound.all.move')" :disabled="!moveOk" @click="move" />
			<span class="grow" />
			<McButton :size="24" variant="danger" icon="delete" :label="$t('builtin.sound.delete')" @click="removeChecked" />
			<McButton :size="24" variant="ghost" :label="$t('builtin.sound.all.uncheck')" @click="checked.clear()" />
		</div>
		<div class="tbl-scroll snd-table">
			<table class="mc-table">
				<thead><tr><th /><th /><th>{{ $t('builtin.sound.all.name') }}</th><th>{{ $t('builtin.sound.insp.kind') }}</th><th>{{ $t('builtin.sound.all.caption') }}</th><th class="num">{{ $t('builtin.sound.all.length') }}</th><th class="num">{{ $t('builtin.sound.all.variants') }}</th><th class="num">{{ $t('builtin.sound.all.uses') }}</th><th /></tr></thead>
				<tbody>
					<template v-for="g in grouped" :key="g.folder">
						<tr class="snd-grp"><td /><td colspan="8"><McIcon name="folder" :size="16" /> {{ g.folder || '/' }}</td></tr>
						<tr v-for="e in g.rows" :key="e.id" :class="{ sel: e.path === selected }" @click="selected = e.path">
							<td @click.stop><McCheckbox :model-value="checked.has(e.id)" :aria-label="e.path" @update:model-value="$event ? checked.add(e.id) : checked.delete(e.id)" /></td>
							<td><PlayButton :sound="e" /></td>
							<td class="mono">{{ nameOf(e.path) }}</td>
							<td><span class="snd-kind" :style="{ '--c': `var(--snd-${e.kind})` }">{{ $t(`builtin.sound.kind.${e.kind}`) }}</span></td>
							<td class="snd-muted snd-cap">{{ e.kind === 'voice' ? `${e.speaker ? e.speaker + ': ' : ''}${e.text ?? ''}` : e.subtitle }}</td>
							<td class="num">{{ e.length === undefined ? '' : fmt(e.length) }}</td>
							<td class="num">{{ e.variants.length > 1 ? `×${e.variants.length}` : '' }}</td>
							<td class="num">{{ uses(e) || '—' }}</td>
							<td><span v-if="probs.has(e.path)" class="mc-chip snd-warn" :title="probs.get(e.path)">!</span></td>
						</tr>
					</template>
					<tr v-if="!rows.length"><td colspan="9" class="snd-muted snd-empty">{{ $t('builtin.sound.all.empty') }}</td></tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCheckbox, McIcon, McInput, McSelect } from '@/app/ui';
import { KINDS, deleteSound, folderOf, nameOf, problems, renameSound, usedBy, type Kind, type SoundEvent } from '../lib/model';
import { data, files, selected } from '../lib/state';
import PlayButton from './PlayButton.vue';

const { t } = useI18n();
const q = ref(''), kind = ref<'' | Kind>(''), folder = ref(''), filter = ref(''), moveTo = ref('');
const checked = reactive(new Set<number>());
const events = computed(() => data.value?.sounds.events ?? []);
const kinds = computed(() => [{ value: '' as const, label: t('builtin.sound.all.allKinds') }, ...KINDS.map((value) => ({ value, label: t(`builtin.sound.kind.${value}`) }))]);
const folders = computed(() => [{ value: '', label: t('builtin.sound.all.allFolders') }, ...[...new Set(events.value.map((e) => folderOf(e.path)).filter(Boolean))].sort().map((value) => ({ value, label: value }))]);
const probList = computed(() => data.value ? problems(data.value, files.value) : []);
const probs = computed(() => new Map(probList.value.filter((p) => p.path).map((p) => [p.path!, t(`builtin.sound.problem.${p.key}`, { file: p.file ?? '' })])));
const uses = (e: SoundEvent) => data.value ? usedBy(data.value, e).length : 0;
const smart: Record<string, (e: SoundEvent) => boolean> = {
	unused: (e) => uses(e) === 0,
	problem: (e) => probs.value.has(e.path),
	todo: (e) => !e.variants.length,
};
const rows = computed(() => {
	const text = q.value.toLowerCase();
	return events.value.filter((e) => (!kind.value || e.kind === kind.value) && (!folder.value || folderOf(e.path) === folder.value || folderOf(e.path).startsWith(folder.value + '/'))
		&& (!filter.value || smart[filter.value](e)) && (!text || `${e.path} ${e.subtitle ?? ''} ${e.speaker ?? ''} ${e.text ?? ''}`.toLowerCase().includes(text)));
});
const grouped = computed(() => {
	const g = new Map<string, SoundEvent[]>();
	for (const e of [...rows.value].sort((a, b) => a.path.localeCompare(b.path))) g.set(folderOf(e.path), [...(g.get(folderOf(e.path)) ?? []), e]);
	return [...g].map(([f, r]) => ({ folder: f, rows: r }));
});
const fmt = (s: number) => s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${s.toFixed(1)} s`;

const checkedEvents = () => events.value.filter((e) => checked.has(e.id));
const setKind = (k: string | string[]) => { if (k) for (const e of checkedEvents()) e.kind = String(k) as Kind; };
const moveOk = computed(() => /^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/.test(moveTo.value) && checkedEvents().every((e) => !e.path.includes(':') && !events.value.some((x) => x.path === `${moveTo.value}/${nameOf(e.path)}`)));
// Moving changes the sound ids: every reference in the map follows (renameSound); the files stay where they are.
function move() {
	if (!moveOk.value || !data.value) return;
	for (const e of checkedEvents()) renameSound(data.value, e.path, `${moveTo.value}/${nameOf(e.path)}`);
	moveTo.value = '';
}
function removeChecked() {
	if (!data.value) return;
	for (const e of checkedEvents()) deleteSound(data.value, e);
	checked.clear();
}
</script>
