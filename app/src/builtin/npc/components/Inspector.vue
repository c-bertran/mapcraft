<template>
	<div class="ed-insp">
		<McSection v-model:open="open.npc" :title="$t(`${P}.npc`)" :summary="`#${npc.id}`">
			<div class="insp">
				<label>{{ $t(`${P}.name`) }}</label>
				<McInput :model-value="npc.name" :debounce="300" :error="npc.name ? undefined : '!'" @update:model-value="name($event)" />
				<label>{{ $t(`${P}.skin`) }}</label>
				<McSegmented :model-value="npc.skin.type" :options="skins" :aria-label="$t(`${P}.skin`)" @update:model-value="skinType($event)" />
				<label>{{ npc.skin.type === 'player' ? $t(`${P}.playerName`) : $t(`${P}.textureId`) }}</label>
				<McInput :model-value="npc.skin.type === 'player' ? npc.skin.name : npc.skin.texture" mono :debounce="300" :error="skinOk ? undefined : $t(`${P}.skinError`)" @update:model-value="skin($event)" />
			</div>
			<div class="ed-hint">{{ npc.skin.type === 'player' ? $t(`${P}.playerHint`) : $t(`${P}.textureHint`) }}</div>
			<div class="insp mt-2">
				<label>{{ $t(`${P}.zone`) }}</label>
				<McSelect :model-value="npc.zone ?? ''" :options="zones" @update:model-value="edit((n) => opt(n, 'zone', $event === '' ? undefined : Number($event)))" />
				<label>{{ $t(`${P}.timbre`) }}</label>
				<McInput :model-value="npc.timbre ?? ''" mono placeholder="minecraft:entity.villager.ambient" :debounce="300" :error="timbreOk ? undefined : $t(`${P}.timbreError`)" @update:model-value="timbre($event)" />
				<label>{{ $t(`${P}.look`) }}</label>
				<McSwitch :model-value="npc.look" :aria-label="$t(`${P}.look`)" @update:model-value="edit((n) => { n.look = $event; })" />
				<label>{{ $t(`${P}.glow`) }}</label>
				<McSwitch :model-value="npc.glow" :aria-label="$t(`${P}.glow`)" @update:model-value="edit((n) => { n.glow = $event; })" />
				<label :title="$t(`${P}.cinematicHint`)">{{ $t(`${P}.cinematic`) }}</label>
				<McSwitch :model-value="npc.cinematic" :aria-label="$t(`${P}.cinematic`)" :title="$t(`${P}.cinematicHint`)" @update:model-value="edit((n) => { n.cinematic = $event; })" />
			</div>
			<div class="ed-hint">{{ $t(`${P}.zoneHint`) }}</div>
		</McSection>
		<McSection v-model:open="open.pos" :title="$t(`${P}.position`)" :summary="`${npc.x} ${npc.y} ${npc.z}`">
			<div class="np-pos">
				<McInput
					v-for="k in KEYS" :key="k" type="number" mono :step="k === 'rx' ? 5 : 0.5" :prefix="k === 'rx' ? $t(`${P}.yaw`) : k.toUpperCase()" :debounce="300"
					:model-value="npc[k]" :aria-label="k === 'rx' ? $t(`${P}.yaw`) : k.toUpperCase()" @update:model-value="coord(k, $event)"
				/>
			</div>
			<div class="ed-hint">{{ $t(`${P}.placeHint`) }}</div>
		</McSection>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McSection, McSegmented, McSelect, McSwitch } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import type { Npc } from '../logic';

const props = defineProps<{ npc: Npc, map: MapData }>();
const emit = defineEmits<{ edit: [fn: (npc: Npc) => void] }>();
const { t } = useI18n();
const P = 'builtin.npc.main.insp';
const KEYS = ['x', 'y', 'z', 'rx'] as const;
const PLAYER = /^[A-Za-z0-9_]{1,16}$/;
const NS_ID = /^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
const SOUND = /^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/;
const open = reactive({ npc: true, pos: true });
const edit = (fn: (npc: Npc) => void) => emit('edit', fn);
const skins = (['player', 'texture'] as const).map((value) => ({ value, label: t(`${P}.${value}`) }));
const zones = computed<{ value: string | number, label: string }[]>(() => [{ value: '', label: t(`${P}.noZone`) }, ...props.map.zones.map((z) => ({ value: z.id, label: `${z.name} #${z.id}` }))]);
const skinOk = computed(() => (props.npc.skin.type === 'player' ? PLAYER.test(props.npc.skin.name) : NS_ID.test(props.npc.skin.texture)));
const timbreOk = computed(() => !props.npc.timbre || SOUND.test(props.npc.timbre));

function opt<T extends object, K extends keyof T>(o: T, key: K, value: T[K] | undefined) {
	if (value === undefined) delete o[key];
	else o[key] = value;
}
const name = (v: string | number) => {
	if (String(v).trim()) edit((n) => { n.name = String(v); });
};
const skinType = (type: 'player' | 'texture') => edit((n) => {
	if (n.skin.type !== type) n.skin = type === 'player' ? { type, name: 'Steve' } : { type, texture: 'minecraft:entity/player/wide/steve' };
});
// An invalid value stays in the box with its error but is not stored, so the map always saves.
const skin = (v: string | number) => {
	const s = String(v).trim();
	edit((n) => {
		if (n.skin.type === 'player' && PLAYER.test(s)) n.skin.name = s;
		else if (n.skin.type === 'texture' && NS_ID.test(s)) n.skin.texture = s;
	});
};
const timbre = (v: string | number) => {
	const s = String(v).trim();
	if (!s || SOUND.test(s)) edit((n) => opt(n, 'timbre', s || undefined));
};
const coord = (k: (typeof KEYS)[number], v: string | number) => {
	const n = Number(v);
	if (v !== '' && Number.isFinite(n)) edit((e) => { e[k] = n; });
};
</script>

<style scoped>
.np-pos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
</style>
