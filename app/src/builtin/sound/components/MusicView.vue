<template>
	<PadView v-if="s" kind="music" @import="$emit('import', $event)">
		<template #bar>
			<label class="ed-muted" for="snd-spawn">{{ $t('builtin.sound.music.spawn') }}</label>
			<McSelect id="snd-spawn" class="snd-spawn" :model-value="String(s.settings.spawn_music ?? '')" :options="withNone('silence', playable)" :title="$t('builtin.sound.music.spawnHint')" @update:model-value="setSpawn" />
		</template>

		<h5 class="snd-h">
			<McIcon name="queue_music" :size="16" />{{ $t('builtin.sound.music.lists') }}
			<McButton variant="ghost" :size="24" icon="add" :disabled="!music.length" :aria-label="$t('builtin.sound.music.newList')" @click="newList" />
		</h5>
		<div class="snd-lists">
			<div v-for="l in s.lists" :key="l.id" class="snd-card">
				<div class="row gap-2">
					<McInput v-model="l.name" class="grow" :aria-label="$t('builtin.sound.music.name')" />
					<span class="mono ed-muted">#{{ l.id }}</span>
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.sound.delete')" @click="removeList(l.id)" />
				</div>
				<div class="row gap-2 wrap">
					<McSegmented :model-value="l.order ?? 'sequence'" :options="orders" :aria-label="$t('builtin.sound.music.order')" @update:model-value="l.order = $event === 'sequence' ? undefined : 'shuffle'" />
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
				<McSelect :model-value="''" :options="withNone('addTrack', music.map((e) => ({ value: e.path, label: e.path })))" @update:model-value="$event && l.tracks.push(String($event))" />
			</div>
			<p v-if="!s.lists.length" class="ed-muted">{{ $t('builtin.sound.music.noList') }}</p>
		</div>

		<h5 class="snd-h">
			<McIcon name="place" :size="16" />{{ $t('builtin.sound.music.areas') }}
			<McButton variant="ghost" :size="24" icon="add" :disabled="!data?.zones.length" :aria-label="$t('builtin.sound.music.newArea')" @click="newArea" />
		</h5>
		<div class="snd-map">
			<AreaMap ref="map" v-model:area="areaSel" v-model:zone="zoneSel" :music="s.lists[0]?.id" />
			<div class="snd-card snd-edit">
				<template v-if="current">
					<div class="row gap-2">
						<b class="grow">{{ $t('builtin.sound.music.area', { n: current.id }) }}</b>
						<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.sound.delete')" @click="removeArea(current)" />
					</div>
					<label class="ed-muted">{{ $t('builtin.sound.music.zone') }}</label>
					<McSelect :model-value="String(current.zone)" :options="zones" @update:model-value="current.zone = Number($event); zoneSel = current.zone" />
					<label class="ed-muted">{{ $t('builtin.sound.kind.music') }}</label>
					<McSelect :model-value="String(current.music ?? '')" :options="withNone('keep', playable)" @update:model-value="current.music = $event ? Number($event) : undefined" />
					<label class="ed-muted">{{ $t('builtin.sound.kind.ambience') }}</label>
					<McSelect :model-value="String(current.ambience ?? '')" :options="withNone('noAmbience', ambiences)" @update:model-value="current.ambience = $event ? Number($event) : undefined" />
					<McInput type="number" :model-value="current.priority ?? 0" :step="1" :prefix="$t('builtin.sound.music.priority')" @update:model-value="current.priority = Math.round(Number($event)) || undefined" />
					<McSwitch :model-value="current.now ?? false" :label="$t('builtin.sound.music.now')" @update:model-value="current.now = $event || undefined" />
				</template>
				<template v-else-if="zoneSel !== undefined">
					<b>{{ data?.zones.find((z) => z.id === zoneSel)?.name }}</b>
					<span class="ed-muted">{{ $t('builtin.sound.music.map.noAreaOnZone') }}</span>
					<McButton variant="primary" icon="add" :label="$t('builtin.sound.music.map.createArea')" @click="map?.createArea()" />
				</template>
				<span v-else class="ed-muted">{{ $t('builtin.sound.music.map.select') }}</span>
			</div>
		</div>
		<table v-if="s.areas.length" class="mc-table snd-areas">
			<thead>
				<tr>
					<th>{{ $t('builtin.sound.music.zone') }}</th>
					<th>{{ $t('builtin.sound.kind.music') }}</th>
					<th>{{ $t('builtin.sound.kind.ambience') }}</th>
					<th class="num">{{ $t('builtin.sound.music.priority') }}</th>
					<th>{{ $t('builtin.sound.music.now') }}</th>
					<th />
				</tr>
			</thead>
			<tbody>
				<tr v-for="a in s.areas" :key="a.id" :class="{ sel: a.id === areaSel }" @click="areaSel = a.id; zoneSel = a.zone">
					<td><McSelect :model-value="String(a.zone)" :options="zones" @update:model-value="a.zone = Number($event)" /></td>
					<td><McSelect :model-value="String(a.music ?? '')" :options="withNone('keep', playable)" @update:model-value="a.music = $event ? Number($event) : undefined" /></td>
					<td><McSelect :model-value="String(a.ambience ?? '')" :options="withNone('noAmbience', ambiences)" @update:model-value="a.ambience = $event ? Number($event) : undefined" /></td>
					<td class="num"><McInput type="number" :model-value="a.priority ?? 0" :step="1" @update:model-value="a.priority = Math.round(Number($event)) || undefined" /></td>
					<td><McSwitch :model-value="a.now ?? false" :aria-label="$t('builtin.sound.music.now')" @update:model-value="a.now = $event || undefined" /></td>
					<td><McButton variant="ghost" :size="24" icon="close" :aria-label="$t('builtin.sound.delete')" @click.stop="removeArea(a)" /></td>
				</tr>
			</tbody>
		</table>
		<p v-else class="ed-muted">{{ data?.zones.length ? $t('builtin.sound.music.noArea') : $t('builtin.sound.music.noZone') }}</p>
		<p class="ed-hint">{{ $t('builtin.sound.music.areasHint') }}</p>
	</PadView>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McIcon, McInput, McSegmented, McSelect, McSwitch } from '@/app/ui';
import { addArea } from '../lib/areas';
import { nextId } from '../lib/model';
import { data, selected } from '../lib/state';
import AreaMap from './AreaMap.vue';
import PadView from './PadView.vue';

defineEmits<{ import: [folder: string] }>();
const { t } = useI18n();
const s = computed(() => data.value?.sounds);
const music = computed(() => (s.value?.events ?? []).filter((e) => e.kind === 'music' && !e.path.includes(':')));
const playable = computed(() => [
	...(s.value?.lists ?? []).map((l) => ({ value: String(l.id), label: `${l.name} #${l.id}` })),
	...music.value.map((e) => ({ value: String(e.id), label: `${e.path} #${e.id}` })),
]);
const ambiences = computed(() => (s.value?.events ?? []).filter((e) => e.kind === 'ambience').map((e) => ({ value: String(e.id), label: e.path })));
const zones = computed(() => (data.value?.zones ?? []).map((x) => ({ value: String(x.id), label: `${x.name} #${x.id}` })));
const areaSel = ref<number>();
const zoneSel = ref<number>();
const map = ref<InstanceType<typeof AreaMap>>();
const current = computed(() => s.value?.areas.find((a) => a.id === areaSel.value));
const orders = computed(() => ['sequence', 'shuffle'].map((value) => ({ value, label: t(`builtin.sound.music.${value}`) })));
const withNone = (key: string, options: { value: string, label: string }[]) => [{ value: '', label: t(`builtin.sound.music.${key}`) }, ...options];

function setSpawn(v: string | string[]) {
	if (v) s.value!.settings.spawn_music = Number(v);
	else delete s.value!.settings.spawn_music;
}

function newList() {
	const x = s.value!;
	x.lists.push({ id: nextId(x), name: t('builtin.sound.music.newListName', { n: x.lists.length + 1 }), tracks: [music.value[0].path] });
}

function removeList(id: number) {
	const x = s.value!;
	x.lists = x.lists.filter((l) => l.id !== id);
	for (const a of x.areas) if (a.music === id) delete a.music;
	if (x.settings.spawn_music === id) delete x.settings.spawn_music;
}

function newArea() {
	const zone = data.value!.zones[0].id;
	areaSel.value = addArea(data.value!, zone, s.value!.lists[0]?.id);
	zoneSel.value = zone;
}

function removeArea(a: { id: number }) {
	const x = s.value!;
	x.areas.splice(x.areas.findIndex((e) => e.id === a.id), 1);
	if (areaSel.value === a.id) areaSel.value = undefined;
}
</script>

<style scoped>
.snd-spawn { width: 200px; }
.snd-lists { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px; }
.snd-card { display: flex; flex-direction: column; gap: 8px; background: var(--bg-panel); border: 1px solid var(--border); border-top: 3px solid var(--snd-music); border-radius: 6px; padding: 8px; }
.snd-gap { width: 130px; }
.snd-tracks { margin: 0; padding-left: 22px; font-size: var(--fs-sm); }
.snd-tracks li { cursor: pointer; border-radius: 3px; }
.snd-tracks li > * { vertical-align: middle; }
.snd-tracks li span { display: inline-block; width: calc(100% - 56px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snd-tracks li:hover { background: var(--bg-hover); }
.snd-tracks li.sel { background: var(--bg-selected); }
.snd-map { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 8px; margin-bottom: 8px; }
.snd-edit { align-self: start; }
.snd-areas { width: 100%; background: var(--bg-panel); }
.snd-areas tr.sel { background: var(--bg-selected); }
</style>
