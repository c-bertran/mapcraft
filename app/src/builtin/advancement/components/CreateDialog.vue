<template>
	<McDialog v-model:open="open" :title="kind === 'tab' ? $t('builtin.advancement.main.create.tab') : $t('builtin.advancement.main.create.detector')" :close-label="$t('builtin.advancement.main.create.cancel')">
		<form class="adv-form" @submit.prevent="submit">
			<McInput v-model="name" :label="$t('builtin.advancement.main.create.name')" />
			<McCombobox v-if="kind === 'detector'" v-model="trigger" :label="$t('builtin.advancement.main.create.trigger')" :options="options" />
		</form>
		<template #footer>
			<McButton variant="ghost" :label="$t('builtin.advancement.main.create.cancel')" @click="open = false" />
			<McButton variant="primary" :label="$t('builtin.advancement.main.create.submit')" :disabled="!name.trim()" @click="submit" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { McButton, McCombobox, McDialog, McInput } from '@/app/ui';
import { activeVersion } from '@/app/core/versions';
import { triggersOf } from './../triggers/triggers';
import { useTriggerLabel } from '../labels';

const props = defineProps<{ kind: 'tab' | 'detector' }>();
const emit = defineEmits<{ create: [name: string, trigger: string] }>();
const open = defineModel<boolean>('open', { default: false });
const { capLabel } = useTriggerLabel();
const name = ref(''), trigger = ref('consume_item');
const options = computed(() => Object.keys(triggersOf(activeVersion())).map((value) => ({ value, label: capLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)));
watch(open, (o) => { if (o) { name.value = ''; trigger.value = 'consume_item'; } });
function submit() {
	if (!name.value.trim()) return;
	emit('create', name.value.trim(), props.kind === 'detector' ? trigger.value : 'impossible');
	open.value = false;
}
</script>

<style scoped>
.adv-form { display: flex; flex-direction: column; gap: 10px; min-width: 320px; }
</style>
