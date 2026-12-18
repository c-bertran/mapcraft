<template>
	<aside class="ed-side ed-right full-height">
		<div class="ed-head justify-between">
			<span><McIcon :name="ICONS[selection.kind]" /> {{ title }}<span v-if="selection.kind === 'fixed'" class="mc-chip ml-2">{{ s('fixedTag') }}</span></span>
			<IconBtn v-if="DELETABLE.includes(selection.kind)" icon="delete" :label="s('delete')" @click="$emit('delete')" />
		</div>
		<div class="ed-insp">
			<CutsceneForm v-if="selection.kind === 'options'" :cutscene="cutscene" @copy="$emit('copy', $event)" />
			<CameraForm v-else-if="selection.kind === 'camera'" :cutscene="cutscene" @add-key="$emit('addKey')" />
			<KeyForm v-else-if="selection.kind === 'key'" :key-value="selection.key" :camera="!selection.actor" :armed="armed" @arm="$emit('arm')" />
			<ActorForm v-else-if="selection.kind === 'actor'" :actor="selection.actor" :rigs="rigs" :npcs="npcs" @add-key="$emit('addKey')" />
			<FaceForm v-else-if="selection.kind === 'face'" :actor="selection.actor" :rig="rigOf(selection.actor)" />
			<BoneForm v-else-if="selection.kind === 'bone'" :bone="selection.bone" :rig="rigOf(selection.actor)" />
			<FaceKeyForm v-else-if="selection.kind === 'faceKey'" :face-key="selection.key" :rig="rigOf(selection.actor)" />
			<StateForm v-else-if="selection.kind === 'state'" :state="selection.state" />
			<DialogueForm v-else-if="selection.kind === 'dialogue'" :cutscene="cutscene" :line="selection.dialogue" />
			<SoundForm v-else-if="selection.kind === 'sound'" :cutscene="cutscene" :sound="selection.sound" />
			<EventForm v-else-if="selection.kind === 'event'" :cutscene="cutscene" :event="selection.event" @open="$emit('open', $event)" />
			<EventForm v-else :cutscene="cutscene" :fixed="selection.fixed" @open="$emit('open', $event)" />
		</div>
	</aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McIcon } from '@/app/ui';
import { useSeq, type Actor, type Cutscene, type Npc, type Rig, type Selection } from '../interface';
import ActorForm from './ActorForm.vue';
import BoneForm from './BoneForm.vue';
import CameraForm from './CameraForm.vue';
import CutsceneForm from './CutsceneForm.vue';
import DialogueForm from './DialogueForm.vue';
import EventForm from './EventForm.vue';
import FaceForm from './FaceForm.vue';
import FaceKeyForm from './FaceKeyForm.vue';
import IconBtn from './IconBtn.vue';
import KeyForm from './KeyForm.vue';
import SoundForm from './SoundForm.vue';
import StateForm from './StateForm.vue';
import './cutscene.css';

const props = defineProps<{ cutscene: Cutscene, selection: Selection, armed: boolean, rigs: Rig[], npcs: Npc[] }>();
defineEmits<{ addKey: [], delete: [], open: [path: string], arm: [], copy: [command: string] }>();
const s = useSeq();

const ICONS = { options: 'tune', camera: 'videocam', key: 'diamond', actor: 'person', state: 'tune', face: 'face', faceKey: 'face', bone: 'accessibility_new', event: 'flag', dialogue: 'chat', sound: 'volume_up', fixed: 'flag' };
const DELETABLE = ['key', 'actor', 'state', 'faceKey', 'bone', 'event', 'dialogue', 'sound'];
const rigOf = (actor: Actor) => props.rigs.find((r) => r.id === actor.rig);

const title = computed(() => {
	const sel = props.selection;
	switch (sel.kind) {
	case 'options': return s('cutscene');
	case 'camera': return s('camera');
	case 'actor': return sel.actor.name;
	case 'state':
	case 'face':
	case 'faceKey': return `${sel.actor.name} · ${s(sel.kind)}`;
	case 'bone': return s('boneOf', { actor: sel.actor.name, part: sel.bone.part });
	case 'event': return sel.event.name;
	case 'sound':
	case 'dialogue': return s(sel.kind);
	case 'fixed': return sel.fixed === 'end_hook' ? 'end' : sel.fixed;
	default: {
		const keys = sel.actor?.keys ?? props.cutscene.camera.keys;
		return s('keyOf', { track: sel.actor?.name ?? s('camera'), n: keys.indexOf(sel.key as never) + 1 });
	}
	}
});
</script>
