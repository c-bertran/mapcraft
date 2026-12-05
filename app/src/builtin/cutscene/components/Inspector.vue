<template>
	<aside class="cs-insp">
		<div class="cs-head">
			<span><McIcon :name="icon" />{{ title }}<span v-if="selection.kind === 'fixed'" class="cs-tag">{{ $t('builtin.cutscene.seq.fixedTag') }}</span></span>
			<McButton v-if="deletable" variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.cutscene.seq.delete')" :title="$t('builtin.cutscene.seq.delete')" @click="$emit('delete')" />
		</div>
		<div class="cs-scroll">
			<CutsceneForm v-if="selection.kind === 'options'" :cutscene="cutscene" @copy="$emit('copy', $event)" />
			<CameraForm v-else-if="selection.kind === 'camera'" :cutscene="cutscene" @add-key="$emit('addKey')" />
			<KeyForm v-else-if="selection.kind === 'key'" :key-value="selection.key" :camera="!selection.actor" :armed="armed" @arm="$emit('arm')" />
			<ActorForm v-else-if="selection.kind === 'actor'" :actor="selection.actor" :rigs="rigs" @add-key="$emit('addKey')" />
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
import { useI18n } from 'vue-i18n';
import { McButton, McIcon } from '@/app/ui';
import type { Actor, Cutscene, Rig, Selection } from '../interface';
import CutsceneForm from './CutsceneForm.vue';
import CameraForm from './CameraForm.vue';
import KeyForm from './KeyForm.vue';
import ActorForm from './ActorForm.vue';
import BoneForm from './BoneForm.vue';
import FaceForm from './FaceForm.vue';
import FaceKeyForm from './FaceKeyForm.vue';
import StateForm from './StateForm.vue';
import DialogueForm from './DialogueForm.vue';
import SoundForm from './SoundForm.vue';
import EventForm from './EventForm.vue';
import './cutscene.css';

const props = defineProps<{ cutscene: Cutscene, selection: Selection, armed: boolean, rigs: Rig[] }>();
defineEmits<{ addKey: [], delete: [], open: [path: string], arm: [], copy: [command: string] }>();
const { t } = useI18n();

const rigOf = (actor: Actor) => props.rigs.find((r) => r.id === actor.rig);
const deletable = computed(() => ['key', 'actor', 'state', 'faceKey', 'bone', 'event', 'dialogue', 'sound'].includes(props.selection.kind));
const icon = computed(() => ({ options: 'tune', camera: 'videocam', key: 'diamond', actor: 'person', state: 'tune', face: 'face', faceKey: 'face', bone: 'accessibility_new', event: 'flag', dialogue: 'chat', sound: 'volume_up', fixed: 'flag' })[props.selection.kind]);
const title = computed(() => {
	const s = props.selection;
	if (s.kind === 'options') return t('builtin.cutscene.seq.cutscene');
	if (s.kind === 'camera') return t('builtin.cutscene.seq.camera');
	if (s.kind === 'actor') return s.actor.name;
	if (s.kind === 'state') return `${s.actor.name} · ${t('builtin.cutscene.seq.state')}`;
	if (s.kind === 'face') return `${s.actor.name} · ${t('builtin.cutscene.seq.face')}`;
	if (s.kind === 'faceKey') return `${s.actor.name} · ${t('builtin.cutscene.seq.faceKey')}`;
	if (s.kind === 'bone') return t('builtin.cutscene.seq.boneOf', { actor: s.actor.name, part: s.bone.part });
	if (s.kind === 'event') return s.event.name;
	if (s.kind === 'sound') return t('builtin.cutscene.seq.sound');
	if (s.kind === 'dialogue') return t('builtin.cutscene.seq.dialogue');
	if (s.kind === 'fixed') return s.fixed === 'end_hook' ? 'end' : s.fixed;
	const keys = s.actor?.keys ?? props.cutscene.camera.keys;
	return t('builtin.cutscene.seq.keyOf', { track: s.actor?.name ?? t('builtin.cutscene.seq.camera'), n: keys.indexOf(s.key as never) + 1 });
});
</script>

<style scoped>
.cs-insp{height:100%;display:flex;flex-direction:column;background:var(--bg-panel);min-width:0}
.cs-scroll{flex:1;overflow:auto}
</style>
