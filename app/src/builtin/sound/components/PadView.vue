<template>
	<div class="snd-view">
		<div class="snd-bar">
			<span class="ed-muted">{{ $t('builtin.sound.pads.hint') }}</span>
			<span class="grow" />
			<slot name="bar" />
			<McButton :size="24" icon="upload_file" :label="$t('builtin.sound.import.button')" @click="$emit('import', ROOTS[kind])" />
		</div>
		<div class="snd-pads">
			<template v-for="g in groups" :key="g.folder">
				<h5 class="snd-h">
					<McIcon name="folder" :size="16" />{{ g.folder || '/' }}
					<McButton variant="ghost" :size="24" icon="add" :aria-label="$t('builtin.sound.pads.importHere')" @click="$emit('import', g.folder)" />
				</h5>
				<div class="snd-grid">
					<div v-for="e in g.events" :key="e.id" class="snd-pad" :class="{ sel: e.path === selected }" :style="{ '--c': `var(--snd-${kind})` }" role="button" tabindex="0" @click="hit(e)" @keydown.enter="hit(e)">
						<div class="snd-pad-name mono">{{ nameOf(e.path) }}</div>
						<div class="snd-pad-wave"><Wave :file="e.variants[last[e.id] ?? 0]?.file" :path="e.path" :variant="last[e.id] ?? 0" :n="36" /></div>
						<div class="snd-pad-meta">
							<span v-if="e.variants.length > 1" class="snd-dots"><i v-for="(_, i) in e.variants" :key="i" :class="{ hit: last[e.id] === i }" /></span>
							<span>{{ e.length === undefined ? '' : `${e.length.toFixed(1)} s` }}</span>
							<span v-if="kind === 'ambience'">· {{ e.loop === false ? $t('builtin.sound.pads.once') : $t('builtin.sound.pads.loop') }}</span>
							<span class="grow" />
							<span>{{ sourceOf(e) }}</span>
						</div>
					</div>
				</div>
			</template>
			<McEmpty v-if="!groups.length" icon="graphic_eq" :title="$t('builtin.sound.pads.empty')" />
			<slot />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { McButton, McEmpty, McIcon } from '@/app/ui';
import { sourceOf } from '@/app/core/gen/sound';
import { drawVariant, groupByFolder, nameOf, type Kind, type SoundEvent } from '../lib/model';
import { play } from '../lib/player';
import { data, mapDir, selected } from '../lib/state';
import Wave from './Wave.vue';

const props = defineProps<{ kind: Kind }>();
defineEmits<{ import: [folder: string] }>();
const ROOTS: Record<Kind, string> = { sfx: 'sfx', ambience: 'amb', ui: 'ui', music: 'music', voice: 'voice' };
const last = reactive<Record<number, number>>({});
const groups = computed(() => groupByFolder((data.value?.sounds.events ?? []).filter((x) => x.kind === props.kind)));

function hit(e: SoundEvent) {
	selected.value = e.path;
	last[e.id] = drawVariant(e.variants);
	void play(mapDir.value, e, last[e.id]).catch(() => {});
}
</script>

<style scoped>
.snd-pads { flex: 1; overflow: auto; padding: 4px 12px 12px; }
.snd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px; }
.snd-pad { background: var(--bg-panel); border: 1px solid var(--border); border-top: 3px solid var(--c); border-radius: 6px; padding: 6px 8px; cursor: pointer; }
.snd-pad:hover { border-color: var(--border-strong); border-top-color: var(--c); }
.snd-pad.sel { outline: 2px solid var(--focus); outline-offset: -1px; }
.snd-pad-name { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snd-pad-wave { height: 24px; margin: 4px 0; }
.snd-pad-meta { display: flex; gap: 4px; align-items: center; font-size: 10.5px; color: var(--text-faint); }
.snd-dots { display: flex; gap: 2px; }
.snd-dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--c); opacity: .45; }
.snd-dots i.hit { opacity: 1; }
</style>
