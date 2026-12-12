<template>
	<div v-if="!actor.face" class="cs-pad">
		<div class="ed-hint">{{ s('faceNone') }}</div>
		<div><McButton icon="add" :label="s('faceAdd')" @click="actor.face = { keys: [], blink: 0 }" /></div>
	</div>
	<div v-else class="cs-pad">
		<McInput v-model.number="actor.face.blink" :label="s('faceBlink')" type="number" :min="0" :step="0.5" suffix="s" :help="s('faceBlinkHint')" />
		<div v-for="g in groups" :key="g.name">
			<div class="mc-label mb-1">{{ s(`face${g.title}`) }}</div>
			<McSwitch :model-value="!!entry(g.name)" :label="s(`face${g.title}On`)" @update:model-value="toggle(g.name, $event)" />
			<div v-if="g.name === 'lips'" class="ed-hint">{{ s('faceLipsHint') }}</div>
			<div v-if="entry(g.name)" class="cs-pad">
				<McSelect v-if="rig" v-model="entry(g.name)!.part" :options="itemParts" :label="s('part')" />
				<McInput
					v-for="field in g.fields" :key="field" v-model="entry(g.name)![field]"
					:label="s(`face${field[0].toUpperCase()}${field.slice(1)}`)" mono :error="bad(entry(g.name)![field])"
				/>
			</div>
		</div>
		<div class="ed-hint">{{ s('faceHelp') }}</div>
		<div><McButton icon="delete" :label="s('faceRemove')" @click="delete actor.face" /></div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McButton, McInput, McSelect, McSwitch } from '@/app/ui';
import { useSeq, type Actor, type Rig } from '../interface';
import { isModelId } from '../timeline';

const props = defineProps<{ actor: Actor, rig?: Rig }>();
const s = useSeq();
const groups = [
	{ name: 'eyes', title: 'Eyes', fields: ['open', 'closed'], defaults: { open: 'mymap:face/eyes', closed: 'mymap:face/eyes_closed' } },
	{ name: 'lips', title: 'Lips', fields: ['closed', 'open', 'wide'], defaults: { closed: 'mymap:face/closed', open: 'mymap:face/open', wide: 'mymap:face/wide' } },
] as const;
type Group = typeof groups[number]['name'];

const itemParts = computed(() => props.rig?.parts.filter((p) => p.item !== undefined).map((p) => p.id) ?? []);
const entry = (name: Group) => props.actor.face?.[name] as Record<string, string> | undefined;
const bad = (id: string) => isModelId(id) ? undefined : s('faceModelInvalid');

function toggle(name: Group, on: boolean) {
	const face = props.actor.face!;
	if (on) {
		const part = props.rig ? { part: itemParts.value[0] } : {};
		Object.assign(face, { [name]: { ...part, ...groups.find((g) => g.name === name)!.defaults } });
		return;
	}
	delete face[name];
	if (name === 'eyes') face.blink = 0;
}
</script>
