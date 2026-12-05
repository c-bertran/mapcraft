<template>
	<div class="cs-pad">
		<McInput v-model="actor.name" :label="$t('builtin.cutscene.seq.name')" />
		<McCombobox v-model="actor.entity" :options="entities" :label="$t('builtin.cutscene.seq.entity')" />
		<McInput v-model="actor.data" :label="$t('builtin.cutscene.seq.data')" :help="$t('builtin.cutscene.seq.dataHint')" :rows="3" mono />
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.presence') }}</div>
			<McSegmented :model-value="custom ? 'custom' : 'all'" :options="presence" :aria-label="$t('builtin.cutscene.seq.presence')" @update:model-value="setCustom($event === 'custom')" />
			<template v-if="custom">
				<div class="cs-cols mt-2" style="--n:2">
					<McInput :model-value="actor.from ?? 0" type="number" :min="0" :step="0.05" :prefix="$t('builtin.cutscene.seq.from')" suffix="s" @update:model-value="actor.from = Number($event) || 0" />
					<McInput :model-value="typeof actor.to === 'number' ? actor.to : ''" type="number" :min="0" :step="0.05" :prefix="$t('builtin.cutscene.seq.to')" suffix="s" :placeholder="$t('builtin.cutscene.seq.endLabel')" @update:model-value="setTo" />
				</div>
				<div class="cs-hint">{{ $t('builtin.cutscene.seq.toHint') }}</div>
			</template>
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.behaviour') }}</div>
			<div class="cs-switches"><McSwitch v-for="flag in flags" :key="flag" v-model="actor[flag]" :label="$t(`builtin.cutscene.seq.${flag}`)" /></div>
		</div>
		<div>
			<McButton icon="add" :label="$t('builtin.cutscene.seq.addKeyAt')" @click="$emit('addKey')" />
			<div v-if="!actor.keys.length" class="cs-hint">{{ $t('builtin.cutscene.seq.actorNoKeys') }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCallout, McCombobox, McInput, McSegmented, McSwitch } from '@/app/ui';
import { gameList } from '@/app/gameData';
import type { Actor } from '../interface';

const props = defineProps<{ actor: Actor }>();
defineEmits<{ addKey: [] }>();
const { t } = useI18n();
const entities = ref<{ label: string, value: string }[]>([]);
onMounted(() => { void gameList('entity_type').then((list) => { entities.value = list.filter((e) => e.id !== 'minecraft:player').map((e) => ({ label: e.name, value: e.id })); }); });
const flags = ['ai', 'silent', 'invulnerable', 'gravity'] as const;
const presence = computed(() => [{ value: 'all', label: t('builtin.cutscene.seq.presenceAll') }, { value: 'custom', label: t('builtin.cutscene.seq.presenceCustom') }]);
const custom = computed(() => props.actor.from !== undefined || props.actor.to !== undefined);

// Custom presence starts on the actor's first key, until the end
function setCustom(on: boolean) {
	if (on === custom.value) return;
	if (on) { props.actor.from = props.actor.keys[0]?.t ?? 0; props.actor.to = 'end'; }
	else { delete props.actor.from; delete props.actor.to; }
}
function setTo(value: string | number) { props.actor.to = value === '' || !Number.isFinite(Number(value)) ? 'end' : Number(value); }
</script>
