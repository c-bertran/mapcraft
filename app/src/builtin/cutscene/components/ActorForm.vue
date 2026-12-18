<template>
	<div class="cs-pad">
		<McInput v-model="actor.name" :label="s('name')" />
		<McSelect :model-value="actor.npc ?? 0" :options="npcOptions" :label="s('npcLabel')" :disabled="actor.rig !== undefined" :help="actor.npc !== undefined ? s('npcHint') : undefined" @update:model-value="setNpc($event as number)" />
		<McSelect v-if="actor.npc === undefined" :model-value="actor.rig ?? 0" :options="rigOptions" :label="s('rigLabel')" @update:model-value="setRig($event as number)" />
		<McCombobox v-if="actor.npc === undefined" v-model="actor.entity" :options="entities" :label="s('entity')" :disabled="actor.rig !== undefined" :help="actor.rig !== undefined ? s('rigEntityHint') : undefined" />
		<McInput v-model="actor.data" :label="s('data')" :help="s('dataHint')" :rows="3" mono />
		<div>
			<div class="mc-label mb-1">{{ s('presence') }}</div>
			<McSegmented :model-value="custom ? 'custom' : 'all'" :options="s.options(['all', 'custom'])" :aria-label="s('presence')" @update:model-value="setCustom($event === 'custom')" />
			<template v-if="custom">
				<div class="cs-cols mt-2" style="--n:2">
					<McInput :model-value="actor.from ?? 0" type="number" :min="0" :step="0.05" :prefix="s('from')" suffix="s" @update:model-value="actor.from = Number($event) || 0" />
					<EndInput :item="actor" />
				</div>
				<div class="ed-hint">{{ s('toHint') }}</div>
			</template>
		</div>
		<div>
			<div class="mc-label mb-1">{{ s('behaviour') }}</div>
			<div class="column gap-2">
				<McSwitch v-for="flag in ['ai', 'silent', 'invulnerable', 'gravity'] as const" :key="flag" v-model="actor[flag]" :label="s(flag)" />
			</div>
		</div>
		<div>
			<McButton icon="add" :label="s('addKeyAt')" @click="$emit('addKey')" />
			<div v-if="!actor.keys.length" class="ed-hint">{{ s('actorNoKeys') }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { McButton, McCombobox, McInput, McSegmented, McSelect, McSwitch } from '@/app/ui';
import { gameList } from '@/app/gameData';
import { useSeq, type Actor, type Npc, type Rig } from '../interface';
import EndInput from './EndInput.vue';

const props = defineProps<{ actor: Actor, rigs: Rig[], npcs: Npc[] }>();
defineEmits<{ addKey: [] }>();
const s = useSeq();
const entities = ref<{ label: string, value: string }[]>([]);
const rigOptions = computed(() => [{ value: 0, label: s('rigNone') }, ...props.rigs.map((r) => ({ value: r.id, label: r.name }))]);
const npcOptions = computed(() => [{ value: 0, label: s('rigNone') }, ...props.npcs.map((n) => ({ value: n.id, label: n.name }))]);
const custom = computed(() => props.actor.from !== undefined || props.actor.to !== undefined);

onMounted(async () => {
	const list = await gameList('entity_type');
	entities.value = list.filter((e) => e.id !== 'minecraft:player').map((e) => ({ label: e.name, value: e.id }));
});

function setRig(id: number) {
	const a = props.actor;
	const rig = props.rigs.find((r) => r.id === id);
	if (a.rig === rig?.id) return;
	delete a.bones;
	if (rig) a.rig = rig.id;
	else delete a.rig;
	const part = rig?.parts.find((p) => p.item !== undefined)?.id;
	if (a.face && rig && !part) delete a.face;
	for (const f of [...a.face?.keys ?? [], a.face?.eyes, a.face?.lips]) {
		if (!f) continue;
		if (part) f.part = part;
		else delete f.part;
	}
}

function setNpc(id: number) {
	const a = props.actor;
	if (id) {
		a.npc = id;
		a.entity = 'minecraft:mannequin';
	} else delete a.npc;
}

function setCustom(on: boolean) {
	if (on === custom.value) return;
	if (on) {
		props.actor.from = props.actor.keys[0]?.t ?? 0;
		props.actor.to = 'end';
	} else {
		delete props.actor.from;
		delete props.actor.to;
	}
}
</script>
