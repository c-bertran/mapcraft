<template>
	<div class="ed-insp">
		<McSection v-model:open="open.zone" :title="$t(`${P}.zone`)" :summary="`#${zone.id}`">
			<div class="insp">
				<label>{{ $t(`${P}.name`) }}</label>
				<McInput :model-value="zone.name" :debounce="300" :error="zone.name ? undefined : '!'" @update:model-value="name($event)" />
				<label>{{ $t(`${P}.id`) }}</label>
				<McInput :model-value="zone.id" mono readonly />
				<label>{{ $t(`${P}.detect`) }}</label>
				<McSegmented :model-value="zone.detect" :options="detects" :aria-label="$t(`${P}.detect`)" @update:model-value="edit((z) => { z.detect = $event; })" />
			</div>
			<div class="ed-hint">{{ $t(`${P}.${zone.detect}Hint`) }}</div>
			<div class="insp mt-2">
				<label>{{ $t(`${P}.start`) }}</label>
				<McSwitch :model-value="zone.enabled" :aria-label="$t(`${P}.start`)" @update:model-value="edit((z) => { z.enabled = $event; })" />
			</div>
			<div class="ed-hint">{{ $t(`${P}.startHint`) }}</div>
		</McSection>

		<McSection v-model:open="open.boxes" :title="$t(`${P}.boxes`)" :summary="String(zone.boxes.length)">
			<div v-for="(b, i) in zone.boxes" :key="i" class="zn-box">
				<div class="zn-box-head">
					<b>{{ $t(`${P}.box`, { n: i + 1 }) }}</b>
					<span class="ed-muted mono">{{ $t(`${P}.size`, { x: size(b)[0], y: size(b)[1], z: size(b)[2] }) }}</span>
					<span class="grow" />
					<McButton v-if="zone.boxes.length > 1" variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.removeBox`)" @click="edit((z) => { z.boxes.splice(i, 1); })" />
				</div>
				<div v-for="c in [1, 2] as const" :key="c" class="zn-corner">
					<span class="ed-muted">{{ $t(`${P}.corner${c}`) }}</span>
					<McInput
						v-for="a in AXES" :key="a" type="number" mono :step="1" :prefix="a.toUpperCase()" :debounce="300"
						:model-value="b[k(a, c)]" :aria-label="`${$t(`${P}.corner${c}`)} ${a.toUpperCase()}`"
						@update:model-value="coord(i, k(a, c), $event)"
					/>
				</div>
			</div>
			<McButton class="mt-2" :size="24" icon="add" :label="$t(`${P}.addBox`)" @click="$emit('addBox')" />
		</McSection>

		<McSection v-model:open="open.entities" :title="$t(`${P}.entities`)" :summary="zone.entities ? String(zone.entities.types.length || '∞') : $t(`${P}.players`)">
			<McSwitch :model-value="!!zone.entities" :label="$t(`${P}.track`)" @update:model-value="edit((z) => { if ($event) z.entities = { types: [] }; else delete z.entities; })" />
			<div class="ed-hint">{{ $t(`${P}.trackHint`) }}</div>
			<template v-if="zone.entities">
				<div class="insp mt-2">
					<label>{{ $t(`${P}.types`) }}</label>
					<McItemPicker :model-value="null" kind="entity_type" :placeholder="$t(`${P}.addType`)" @update:model-value="addType" />
				</div>
				<div class="zn-types">
					<span v-for="t in zone.entities.types" :key="t" class="mc-chip mono">{{ t }}
						<McButton variant="ghost" :size="24" icon="close" :aria-label="$t(`${P}.removeType`, { name: t })" @click="edit((z) => { z.entities!.types = z.entities!.types.filter((x) => x !== t); })" />
					</span>
				</div>
				<McCallout v-if="!zone.entities.types.length" variant="warn" icon="warning" :title="$t(`${P}.everyTitle`)">{{ $t(`${P}.every`) }}</McCallout>
				<div class="insp mt-2">
					<label>{{ $t(`${P}.tag`) }}</label>
					<McInput :model-value="zone.entities.tag ?? ''" mono :debounce="300" :error="tagOk ? undefined : $t(`${P}.tagError`)" @update:model-value="tag(String($event))" />
				</div>
				<div class="ed-hint">{{ $t(`${P}.tagHint`) }}</div>
			</template>
		</McSection>

		<McSection v-model:open="open.events" :title="$t(`${P}.events`)" :summary="String(events.reduce((n, e) => n + e.uses.length, 0))">
			<div v-for="e in events" :key="e.type" class="zn-event">
				<div class="zn-event-head">
					<b>{{ $t(`${P}.event.${e.type}`) }}</b>
					<span class="grow" />
					<McButton :size="24" icon="add" :label="$t(`${P}.newFlow`)" @click="router.push({ path: '/flow', query: { new: e.type, zone: String(zone.id) } })" />
				</div>
				<RouterLink v-for="u in e.uses" :key="u.flow.id" class="zn-use ed-link" :to="{ path: '/flow', query: { f: String(u.flow.id), n: String(u.node.id) } }">
					<span class="ed-dot" style="--c: var(--kind-adv)" />{{ u.flow.name }}
					<small class="ed-muted">{{ $t(`builtin.flow.main.opt.limit.${u.node.with.limit}`) }}</small>
				</RouterLink>
				<div v-if="!e.uses.length" class="ed-muted">{{ $t(`${P}.noFlow`) }}</div>
			</div>
		</McSection>

		<McSection v-model:open="open.used" :title="$t(`${P}.usedBy`)" :summary="String(areas.length + users.length)">
			<div v-for="a in areas" :key="a" class="zn-use"><span class="ed-dot" style="--c: var(--kind-mus)" />{{ $t(`${P}.soundArea`, { id: a }) }}</div>
			<RouterLink v-for="u in users" :key="`${u.flow.id}-${u.node.id}`" class="zn-use ed-link" :to="{ path: '/flow', query: { f: String(u.flow.id), n: String(u.node.id) } }">
				<span class="ed-dot" style="--c: var(--kind-adv)" />{{ $t(`${P}.flowUse`, { flow: u.flow.name, node: $t(`builtin.flow.main.node.${u.node.type}`) }) }}
			</RouterLink>
			<div v-if="!areas.length && !users.length" class="ed-muted">{{ $t(`${P}.nothing`) }}</div>
		</McSection>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { McButton, McCallout, McInput, McItemPicker, McSection, McSegmented, McSwitch } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import { ZONE_EVENTS, zoneEvents, zoneUsers } from '../../flow/uses';
import { size, type Box, type Zone } from '../geometry';

const props = defineProps<{ zone: Zone, areas: number[], map: MapData }>();
const emit = defineEmits<{ edit: [fn: (zone: Zone) => void]; addBox: [] }>();
const { t } = useI18n();
const P = 'builtin.zone.main.insp';
const router = useRouter();
const open = reactive({ zone: true, boxes: true, entities: true, events: true, used: true });
const events = computed(() => ZONE_EVENTS
	.filter((e) => props.zone.entities || !e.startsWith('zone.entity_'))
	.map((type) => ({ type, uses: zoneEvents(props.map, props.zone.id, type) })));
const users = computed(() => zoneUsers(props.map, props.zone.id));
const AXES = ['x', 'y', 'z'] as const;
const k = (a: (typeof AXES)[number], c: 1 | 2): keyof Box => `${a}${c}`;
const detects = computed(() => (['body', 'feet'] as const).map((value) => ({ value, label: t(`${P}.${value}`) })));
const edit = (fn: (zone: Zone) => void) => emit('edit', fn);

const name = (v: string | number) => {
	const s = String(v);
	if (s.trim()) edit((z) => { z.name = s; });
};

function coord(i: number, key: keyof Box, v: string | number) {
	const n = Number(v);
	if (v === '' || !Number.isInteger(n)) return;
	edit((z) => { z.boxes[i][key] = n; });
}

const addType = (id: string) => {
	if (!props.zone.entities?.types.includes(id)) edit((z) => { z.entities?.types.push(id); });
};

const TAG = /^[A-Za-z0-9_.+-]+$/;
const draft = ref('');
const tagOk = computed(() => !draft.value || TAG.test(draft.value));
watch(() => props.zone.id, () => { draft.value = ''; });

function tag(v: string) {
	draft.value = v;
	if (v && !TAG.test(v)) return;
	edit((z) => {
		if (!z.entities) return;
		if (v) z.entities.tag = v;
		else delete z.entities.tag;
	});
}
</script>

<style scoped>
.zn-box { border: 1px solid var(--border); border-radius: var(--r-control); padding: 6px; margin-bottom: 8px; background: var(--bg-input); }
.zn-box-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-size: var(--fs-sm); }
.zn-corner { display: grid; grid-template-columns: 56px repeat(3, minmax(0, 1fr)); gap: 4px; align-items: center; margin-bottom: 4px; }
.zn-types { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.zn-types .mc-chip { height: 24px; padding-right: 0; }
.zn-use { display: flex; align-items: center; gap: 6px; padding: 2px 0; font-size: var(--fs-sm); }
.zn-event { margin-bottom: 8px; }
.zn-event-head { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; font-size: var(--fs-sm); }
</style>
