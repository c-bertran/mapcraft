<template>
	<div v-if="s" class="snd-music">
		<aside class="snd-music-side">
			<div class="snd-ph">{{ $t('builtin.sound.music.lists') }}<McButton variant="ghost" :size="24" icon="add" :aria-label="$t('builtin.sound.music.newList')" @click="newList" /></div>
			<button v-for="l in s.lists" :key="l.id" type="button" class="snd-item" :class="{ sel: l.id === listId }" @click="listId = l.id"><McIcon name="queue_music" :size="16" />{{ l.name }}<small class="mono">#{{ l.id }}</small></button>
			<div class="snd-ph">{{ $t('builtin.sound.music.tracks') }}</div>
			<div v-for="e in music" :key="e.id" class="snd-item" :class="{ sel: e.path === selected }" @click="selected = e.path"><PlayButton :sound="e" /><span class="mono">{{ e.path }}</span><small class="mono">#{{ e.id }}</small></div>
			<div class="snd-ph">{{ $t('builtin.sound.music.spawn') }}</div>
			<div class="p-2"><McSelect :model-value="String(s.settings.spawn_music ?? '')" :options="musicOptions" @update:model-value="setSpawn" /><div class="snd-hint">{{ $t('builtin.sound.music.spawnHint') }}</div></div>
		</aside>
		<section class="snd-music-main">
			<div v-if="list" class="snd-list">
				<div class="insp">
					<label>{{ $t('builtin.sound.music.name') }}</label>
					<div class="row gap-2"><McInput v-model="list.name" class="grow" /><span class="mono snd-muted">#{{ list.id }}</span><McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.sound.delete')" @click="removeList" /></div>
					<label>{{ $t('builtin.sound.music.order') }}</label>
					<McSegmented :model-value="list.order ?? 'sequence'" :options="[{ value: 'sequence', label: $t('builtin.sound.music.sequence') }, { value: 'shuffle', label: $t('builtin.sound.music.shuffle') }]" :aria-label="$t('builtin.sound.music.order')" @update:model-value="list.order = $event === 'sequence' ? undefined : 'shuffle'" />
					<label>{{ $t('builtin.sound.insp.loop') }}</label>
					<McSwitch :model-value="list.loop ?? true" @update:model-value="list.loop = $event ? undefined : false" />
					<label>{{ $t('builtin.sound.music.gap') }}</label>
					<McInput type="number" :model-value="list.gap ?? 0" :min="0" :step="0.5" suffix="s" @update:model-value="list.gap = Number($event) > 0 ? Number($event) : undefined" />
				</div>
				<ol class="snd-tracks">
					<li v-for="(p, i) in list.tracks" :key="`${p}-${i}`">
						<span class="mono">{{ p }}</span><span class="grow" />
						<McButton variant="ghost" :size="24" icon="arrow_upward" :disabled="i === 0" :aria-label="$t('builtin.sound.music.up')" @click="list.tracks.splice(i - 1, 2, list.tracks[i], list.tracks[i - 1])" />
						<McButton variant="ghost" :size="24" icon="close" :disabled="list.tracks.length < 2" :aria-label="$t('builtin.sound.music.removeTrack')" @click="list.tracks.splice(i, 1)" />
					</li>
				</ol>
				<McSelect :model-value="''" :options="[{ value: '', label: $t('builtin.sound.music.addTrack') }, ...music.map((e) => ({ value: e.path, label: e.path }))]" @update:model-value="$event && list.tracks.push(String($event))" />
				<div class="snd-hint">{{ $t('builtin.sound.music.listHint', { id: list.id }) }}</div>
			</div>
			<McEmpty v-else icon="queue_music" :title="$t('builtin.sound.music.noList')" />

			<div class="snd-ph">{{ $t('builtin.sound.music.areas') }}<McButton variant="ghost" :size="24" icon="add" :disabled="!data?.triggers.length" :aria-label="$t('builtin.sound.music.newArea')" @click="newArea" /></div>
			<div class="tbl-scroll">
				<table class="mc-table">
					<thead><tr><th>{{ $t('builtin.sound.music.trigger') }}</th><th>{{ $t('builtin.sound.kind.music') }}</th><th>{{ $t('builtin.sound.kind.ambience') }}</th><th class="num">{{ $t('builtin.sound.music.priority') }}</th><th>{{ $t('builtin.sound.music.now') }}</th><th /></tr></thead>
					<tbody>
						<tr v-for="a in s.areas" :key="a.id">
							<td><McSelect :model-value="String(a.trigger)" :options="triggers" @update:model-value="a.trigger = Number($event)" /></td>
							<td><McSelect :model-value="String(a.music ?? '')" :options="musicOptionsKeep" @update:model-value="a.music = $event ? Number($event) : undefined" /></td>
							<td><McSelect :model-value="String(a.ambience ?? '')" :options="ambiences" @update:model-value="a.ambience = $event ? Number($event) : undefined" /></td>
							<td class="num"><McInput type="number" :model-value="a.priority ?? 0" :step="1" @update:model-value="a.priority = Math.round(Number($event)) || undefined" /></td>
							<td><McSwitch :model-value="a.now ?? false" :aria-label="$t('builtin.sound.music.now')" @update:model-value="a.now = $event || undefined" /></td>
							<td><McButton variant="ghost" :size="24" icon="close" :aria-label="$t('builtin.sound.delete')" @click="s.areas.splice(s.areas.indexOf(a), 1)" /></td>
						</tr>
						<tr v-if="!s.areas.length"><td colspan="6" class="snd-muted snd-empty">{{ data?.triggers.length ? $t('builtin.sound.music.noArea') : $t('builtin.sound.music.noTrigger') }}</td></tr>
					</tbody>
				</table>
			</div>
			<div class="snd-hint p-2">{{ $t('builtin.sound.music.areasHint') }}</div>
		</section>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McEmpty, McIcon, McInput, McSegmented, McSelect, McSwitch } from '@/app/ui';
import { nextId } from '../lib/model';
import { data, selected } from '../lib/state';
import PlayButton from './PlayButton.vue';

// Music lists (Godot AudioStreamPlaylist) and the areas that play them on trigger boxes.
const { t } = useI18n();
const s = computed(() => data.value?.sounds);
const music = computed(() => (s.value?.events ?? []).filter((e) => e.kind === 'music' && !e.path.includes(':')));
const listId = ref<number>();
const list = computed(() => s.value?.lists.find((l) => l.id === listId.value) ?? s.value?.lists[0]);
const playable = computed(() => [...(s.value?.lists ?? []).map((l) => ({ value: String(l.id), label: `${l.name} #${l.id}` })), ...music.value.map((e) => ({ value: String(e.id), label: `${e.path} #${e.id}` }))]);
const musicOptions = computed(() => [{ value: '', label: t('builtin.sound.music.silence') }, ...playable.value]);
const musicOptionsKeep = computed(() => [{ value: '', label: t('builtin.sound.music.keep') }, ...playable.value]);
const ambiences = computed(() => [{ value: '', label: t('builtin.sound.music.noAmbience') }, ...(s.value?.events ?? []).filter((e) => e.kind === 'ambience').map((e) => ({ value: String(e.id), label: e.path }))]);
const triggers = computed(() => (data.value?.triggers ?? []).map((x) => ({ value: String(x.id), label: `${x.name} #${x.id}` })));
const setSpawn = (v: string | string[]) => { if (!s.value) return; if (v) s.value.settings.spawn_music = Number(v); else delete s.value.settings.spawn_music; };
function newList() {
	if (!s.value || !music.value.length) return;
	const id = nextId(s.value);
	s.value.lists.push({ id, name: t('builtin.sound.music.newListName', { n: s.value.lists.length + 1 }), tracks: [music.value[0].path] });
	listId.value = id;
}
function removeList() {
	const x = s.value, l = list.value;
	if (!x || !l) return;
	x.lists = x.lists.filter((y) => y !== l);
	for (const a of x.areas) if (a.music === l.id) delete a.music;
	if (x.settings.spawn_music === l.id) delete x.settings.spawn_music;
}
function newArea() {
	const x = s.value, tr = data.value?.triggers[0];
	if (!x || !tr) return;
	x.areas.push({ id: Math.max(0, ...x.areas.map((a) => a.id)) + 1, trigger: tr.id, ...(list.value ? { music: list.value.id } : {}) });
}
</script>

<style scoped>
.snd-music { flex: 1; display: flex; min-height: 0; }
.snd-music-side { width: 260px; flex: none; overflow: auto; border-right: 1px solid var(--border); background: var(--bg-panel); }
.snd-music-main { flex: 1; min-width: 0; overflow: auto; display: flex; flex-direction: column; }
.snd-list { padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; max-width: 640px; }
.snd-tracks { margin: 0; padding-left: 20px; }
.snd-tracks li { display: flex; align-items: center; gap: 4px; font-size: var(--fs-sm); }
.snd-item { display: flex; align-items: center; gap: 6px; width: 100%; padding: 3px 8px; border: 0; background: transparent; color: var(--text); font: inherit; font-size: var(--fs-sm); text-align: left; cursor: pointer; }
.snd-item:hover { background: var(--bg-hover); }
.snd-item.sel { background: var(--bg-selected); }
.snd-item span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snd-item small { color: var(--text-faint); }
</style>
