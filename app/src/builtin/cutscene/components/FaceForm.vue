<template>
	<div v-if="!actor.face" class="cs-pad">
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.faceNone') }}</div>
		<div><McButton icon="add" :label="$t('builtin.cutscene.seq.faceAdd')" @click="actor.face = { keys: [], blink: 0 }" /></div>
	</div>
	<div v-else class="cs-pad">
		<McInput v-model.number="actor.face.blink" :label="$t('builtin.cutscene.seq.faceBlink')" type="number" :min="0" :step="0.5" suffix="s" :help="$t('builtin.cutscene.seq.faceBlinkHint')" />
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.faceEyes') }}</div>
			<McSwitch :model-value="!!actor.face.eyes" :label="$t('builtin.cutscene.seq.faceEyesOn')" @update:model-value="setEyes" />
			<div v-if="actor.face.eyes" class="cs-pad">
				<McSelect v-if="rig" v-model="actor.face.eyes.part" :options="itemParts" :label="$t('builtin.cutscene.seq.facePart')" />
				<McInput v-model="actor.face.eyes.open" :label="$t('builtin.cutscene.seq.faceOpen')" mono :error="bad(actor.face.eyes.open)" />
				<McInput v-model="actor.face.eyes.closed" :label="$t('builtin.cutscene.seq.faceClosed')" mono :error="bad(actor.face.eyes.closed)" />
			</div>
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.faceLips') }}</div>
			<McSwitch :model-value="!!actor.face.lips" :label="$t('builtin.cutscene.seq.faceLipsOn')" @update:model-value="setLips" />
			<div class="cs-hint">{{ $t('builtin.cutscene.seq.faceLipsHint') }}</div>
			<div v-if="actor.face.lips" class="cs-pad">
				<McSelect v-if="rig" v-model="actor.face.lips.part" :options="itemParts" :label="$t('builtin.cutscene.seq.facePart')" />
				<McInput v-model="actor.face.lips.closed" :label="$t('builtin.cutscene.seq.faceClosed')" mono :error="bad(actor.face.lips.closed)" />
				<McInput v-model="actor.face.lips.open" :label="$t('builtin.cutscene.seq.faceOpen')" mono :error="bad(actor.face.lips.open)" />
				<McInput v-model="actor.face.lips.wide" :label="$t('builtin.cutscene.seq.faceWide')" mono :error="bad(actor.face.lips.wide)" />
			</div>
		</div>
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.faceHelp') }}</div>
		<div><McButton icon="delete" :label="$t('builtin.cutscene.seq.faceRemove')" @click="delete actor.face" /></div>
	</div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSelect, McSwitch } from '@/app/ui';
import { computed } from 'vue';
import type { Actor, Rig } from '../interface';
import { isModelId } from '../timeline';

const props = defineProps<{ actor: Actor, rig?: Rig }>();
const { t } = useI18n();
const itemParts = computed(() => props.rig?.parts.filter((p) => p.item !== undefined).map((p) => p.id) ?? []);
const part = () => props.rig ? { part: itemParts.value[0] } : {};
const bad = (id: string) => isModelId(id) ? undefined : t('builtin.cutscene.seq.faceModelInvalid');
// Blinking needs the eyes models, so removing them turns it off
function setEyes(on: boolean) {
	const face = props.actor.face; if (!face) return;
	if (on) face.eyes = { ...part(), open: 'mymap:face/eyes', closed: 'mymap:face/eyes_closed' };
	else { delete face.eyes; face.blink = 0; }
}
function setLips(on: boolean) {
	const face = props.actor.face; if (!face) return;
	if (on) face.lips = { ...part(), closed: 'mymap:face/closed', open: 'mymap:face/open', wide: 'mymap:face/wide' };
	else delete face.lips;
}
</script>
