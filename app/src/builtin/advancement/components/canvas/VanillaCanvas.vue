<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { McButton, McCallout, McEmpty } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import { vanillaAdvancement, vanillaAdvancements } from '@/app/gameData';
import { fromVanilla, vanillaTabs, type Progress } from '../../ops';
import TabCanvas from './TabCanvas.vue';

const props = defineProps<{ map: MapData, selected?: number }>();
const emit = defineEmits<{ select: [id: number], override: [id: string], remove: [id: number] }>();
const m = (key: string) => `builtin.advancement.main.vanilla.${key}`;

// Read when the view opens; the jar caches the parsed files.
const vanilla = ref<Progress[]>();
onMounted(async () => {
	const out: Progress[] = [];
	for (const id of await vanillaAdvancements()) {
		const v = await vanillaAdvancement(id);
		if (v) out.push({ ...fromVanilla([], id, v.raw, v.lang), id: -(out.length + 1) });
	}
	vanilla.value = out;
});

const tabs = computed(() => (vanilla.value ? vanillaTabs(vanilla.value, props.map.advancements) : []));
const marked = computed(() => new Set(props.map.advancements.flatMap((a) => (a.kind === 'progress' && a.override ? [a.id] : []))));
const virtual = computed(() => vanilla.value?.find((v) => v.id === props.selected));
const mine = computed(() => (props.selected !== undefined && marked.value.has(props.selected) ? props.selected : undefined));
</script>
<template>
	<div class="vc">
		<McCallout v-if="map.advancement_settings?.hide_vanilla" variant="warn">{{ $t(m('hidden')) }}</McCallout>
		<TabCanvas v-if="tabs.length" :tabs="tabs" :selected="selected" :marked="marked" readonly class="grow" @select="emit('select', $event)">
			<template #tools>
				<McButton v-if="virtual" variant="primary" icon="edit" :label="$t(m('override'))" @click="emit('override', virtual.override!.id)" />
				<McButton v-else-if="mine !== undefined" variant="danger" icon="delete" :label="$t(m('remove'))" @click="emit('remove', mine)" />
			</template>
		</TabCanvas>
		<McEmpty v-else icon="dataset" :title="$t(m(vanilla ? 'noJar' : 'loading'))" />
	</div>
</template>

<style scoped>
.vc { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.grow { flex: 1; min-height: 0; }
</style>
