<template>
	<PadView v-if="s" kind="music" @import="$emit('import', $event)">
		<template #bar>
			<label class="snd-muted" for="snd-spawn">{{ $t('builtin.sound.music.spawn') }}</label>
			<McSelect id="snd-spawn" class="snd-spawn" :model-value="String(s.settings.spawn_music ?? '')" :options="musicOptions" :title="$t('builtin.sound.music.spawnHint')" @update:model-value="setSpawn" />
		</template>

		<h5 class="snd-h"><McIcon name="queue_music" :size="16" />{{ $t('builtin.sound.music.lists') }}<McButton variant="ghost" :size="24" icon="add" :disabled="!music.length" :aria-label="$t('builtin.sound.music.newList')" @click="newList" /></h5>
		<div class="snd-lists">
			<div v-for="l in s.lists" :key="l.id" class="snd-card">
				<div class="row gap-2"><McInput v-model="l.name" class="grow" :aria-label="$t('builtin.sound.music.name')" /><span class="mono snd-muted">#{{ l.id }}</span><McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.sound.delete')" @click="removeList(l)" /></div>
				<div class="row gap-2 wrap">
					<McSegmented :model-value="l.order ?? 'sequence'" :options="[{ value: 'sequence', label: $t('builtin.sound.music.sequence') }, { value: 'shuffle', label: $t('builtin.sound.music.shuffle') }]" :aria-label="$t('builtin.sound.music.order')" @update:model-value="l.order = $event === 'sequence' ? undefined : 'shuffle'" />
					<McSwitch :model-value="l.loop ?? true" :label="$t('builtin.sound.insp.loop')" @update:model-value="l.loop = $event ? undefined : false" />
					<McInput class="snd-gap" type="number" :model-value="l.gap ?? 0" :min="0" :step="0.5" :prefix="$t('builtin.sound.music.gap')" suffix="s" @update:model-value="l.gap = Number($event) > 0 ? Number($event) : undefined" />
				</div>
				<ol class="snd-tracks">
					<li v-for="(p, i) in l.tracks" :key="`${p}-${i}`" :class="{ sel: p === selected }" @click="selected = p">
						<span class="mono">{{ p }}</span>
						<McButton variant="ghost" :size="24" icon="arrow_upward" :disabled="i === 0" :aria-label="$t('builtin.sound.music.up')" @click.stop="l.tracks.splice(i - 1, 2, l.tracks[i], l.tracks[i - 1])" />
						<McButton variant="ghost" :size="24" icon="close" :disabled="l.tracks.length < 2" :aria-label="$t('builtin.sound.music.removeTrack')" @click.stop="l.tracks.splice(i, 1)" />
					</li>
				</ol>
				<McSelect :model-value="''" :options="[{ value: '', label: $t('builtin.sound.music.addTrack') }, ...music.map((e) => ({ value: e.path, label: e.path }))]" @update:model-value="$event && l.tracks.push(String($event))" />
			</div>
			<p v-if="!s.lists.length" class="snd-muted">{{ $t('builtin.sound.music.noList') }}</p>
		</div>

		<h5 class="snd-h"><McIcon name="place" :size="16" />{{ $t('builtin.sound.music.areas') }}<McButton variant="ghost" :size="24" icon="add" :disabled="!data?.triggers.length" :aria-label="$t('builtin.sound.music.newArea')" @click="newArea" /></h5>
		<table v-if="s.areas.length" class="mc-table snd-areas">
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
			</tbody>
		</table>
		<p v-else class="snd-muted">{{ data?.triggers.length ? $t('builtin.sound.music.noArea') : $t('builtin.sound.music.noTrigger') }}</p>
		<p class="snd-hint">{{ $t('builtin.sound.music.areasHint') }}</p>
	</PadView>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McIcon, McInput, McSegmented, McSelect, McSwitch } from '@/app/ui';
import { nextId } from '../lib/model';
import { data, selected } from '../lib/state';
import PadView from './PadView.vue';

// The music tab is the music pads, then the lists (Godot AudioStreamPlaylist) and the areas that play them on trigger boxes.
defineEmits<{ import: [folder: string] }>();
const { t } = useI18n();
const s = computed(() => data.value?.sounds);
const music = computed(() => (s.value?.events ?? []).filter((e) => e.kind === 'music' && !e.path.includes(':')));
type List = NonNullable<typeof s.value>['lists'][number];
const playable = computed(() => [...(s.value?.lists ?? []).map((l) => ({ value: String(l.id), label: `${l.name} #${l.id}` })), ...music.value.map((e) => ({ value: String(e.id), label: `${e.path} #${e.id}` }))]);
const musicOptions = computed(() => [{ value: '', label: t('builtin.sound.music.silence') }, ...playable.value]);
const musicOptionsKeep = computed(() => [{ value: '', label: t('builtin.sound.music.keep') }, ...playable.value]);
const ambiences = computed(() => [{ value: '', label: t('builtin.sound.music.noAmbience') }, ...(s.value?.events ?? []).filter((e) => e.kind === 'ambience').map((e) => ({ value: String(e.id), label: e.path }))]);
const triggers = computed(() => (data.value?.triggers ?? []).map((x) => ({ value: String(x.id), label: `${x.name} #${x.id}` })));
const setSpawn = (v: string | string[]) => { if (!s.value) return; if (v) s.value.settings.spawn_music = Number(v); else delete s.value.settings.spawn_music; };
function newList() {
	if (!s.value || !music.value.length) return;
	s.value.lists.push({ id: nextId(s.value), name: t('builtin.sound.music.newListName', { n: s.value.lists.length + 1 }), tracks: [music.value[0].path] });
}
function removeList(l: List) {
	const x = s.value;
	if (!x) return;
	x.lists = x.lists.filter((y) => y !== l);
	for (const a of x.areas) if (a.music === l.id) delete a.music;
	if (x.settings.spawn_music === l.id) delete x.settings.spawn_music;
}
function newArea() {
	const x = s.value, tr = data.value?.triggers[0];
	if (!x || !tr) return;
	x.areas.push({ id: Math.max(0, ...x.areas.map((a) => a.id)) + 1, trigger: tr.id, ...(x.lists[0] ? { music: x.lists[0].id } : {}) });
}
</script>

<style scoped>
.snd-spawn { width: 200px; }
.snd-lists { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px; }
.snd-card { display: flex; flex-direction: column; gap: 8px; background: var(--bg-panel); border: 1px solid var(--border); border-top: 3px solid var(--snd-music); border-radius: 6px; padding: 8px; }
.snd-gap { width: 130px; }
.wrap { flex-wrap: wrap; }
.snd-tracks { margin: 0; padding-left: 22px; font-size: var(--fs-sm); }
.snd-tracks li { cursor: pointer; border-radius: 3px; }
.snd-tracks li > * { vertical-align: middle; }
.snd-tracks li span { display: inline-block; width: calc(100% - 56px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snd-tracks li:hover { background: var(--bg-hover); }
.snd-tracks li.sel { background: var(--bg-selected); }
.snd-areas { width: 100%; background: var(--bg-panel); }
</style>
