<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { McButton, McCombobox, McDialog, McInput } from '@/app/ui';
import { activeVersion } from '@/app/core/versions';
import { vanillaAdvancements } from '@/app/gameData';
import { triggersOf } from '../triggers/triggers';
import { useTriggerLabel } from '../labels';

const props = defineProps<{ kind: 'tab' | 'detector' | 'override' }>();
const emit = defineEmits<{ create: [name: string, trigger: string] }>();
const open = defineModel<boolean>('open', { default: false });
const { capLabel } = useTriggerLabel();
const name = ref('');
const trigger = ref('consume_item');
const vanilla = ref<string[]>([]);
const options = computed(() => Object.keys(triggersOf(activeVersion())).map((value) => ({ value, label: capLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)));

watch(open, (o) => {
	if (!o) return;
	name.value = '';
	trigger.value = 'consume_item';
	if (props.kind === 'override') void vanillaAdvancements().then((ids) => { vanilla.value = ids; name.value = ids[0] ?? ''; });
});

function submit() {
	if (!name.value.trim()) return;
	emit('create', name.value.trim(), props.kind === 'detector' ? trigger.value : 'impossible');
	open.value = false;
}
</script>
<template>
	<McDialog v-model:open="open" :title="$t(`builtin.advancement.main.create.${kind}`)" :close-label="$t('builtin.advancement.main.create.cancel')">
		<form class="column gap-2" style="min-width: 320px" @submit.prevent="submit">
			<McCombobox v-if="kind === 'override'" v-model="name" :label="$t('builtin.advancement.main.create.vanilla')" :options="vanilla" />
			<McInput v-else v-model="name" :label="$t('builtin.advancement.main.create.name')" />
			<div v-if="kind === 'override' && !vanilla.length" class="ed-hint">{{ $t('builtin.advancement.main.create.noJar') }}</div>
			<McCombobox v-if="kind === 'detector'" v-model="trigger" :label="$t('builtin.advancement.main.create.trigger')" :options="options" />
		</form>
		<template #footer>
			<McButton variant="ghost" :label="$t('builtin.advancement.main.create.cancel')" @click="open = false" />
			<McButton variant="primary" :label="$t('builtin.advancement.main.create.submit')" :disabled="!name.trim()" @click="submit" />
		</template>
	</McDialog>
</template>
