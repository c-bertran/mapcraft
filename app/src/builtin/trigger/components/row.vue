<template>
	<div class="col-1 row items-center justify-center">
		<span>{{ trigger.id }}</span>
	</div>
	<McInput
		v-model="trigger.name"
		type="text" :error="trigger.name.length ? undefined : 'Required'"
		class="col-2 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="trigger.x1"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="trigger.y1"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="trigger.z1"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="trigger.x2"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="trigger.y2"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="trigger.z2"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<div class="col-1 row justify-center items-center">
		<McSwitch
			v-model="trigger.onlyOnce"
		/>
	</div>
	<div class="end row justify-center items-center">
		<McButton variant="primary" icon="play_arrow" aria-label="Open function" @click="editFile(trigger.id)" />
		<McButton variant="danger" icon="delete" :aria-label="$t('builtin.trigger.main.deleteAction')" @click="deleteTrigger(trigger.id)" />
	</div>
</template>

<script lang="ts">
import { McInput, McSwitch, McButton } from '@/app/ui';
import { defineComponent, PropType, onMounted, ref, watch } from 'vue';
import { triggerInterface } from '../interface';

export default defineComponent({
	name: 'Row',
	components: { McInput, McSwitch, McButton },
	props: {
		data: {
			type: Object as PropType<triggerInterface>,
			default: {} as triggerInterface,
			required: true
		}
	},
	emits: ['update', 'editFile', 'delete'],
	setup (props, { emit }) {
		const trigger = ref<triggerInterface>({ ...props.data });
		const editFile = (id: number) => emit('editFile', id);
		const deleteTrigger = (id: number) => emit('delete', id);
		
		onMounted(() => {
			watch(trigger, (after) => {
				if (after)
					emit('update', after);
			}, { deep: true });
		});

		return {
			trigger,
			editFile,
			deleteTrigger
		};
	}
});
</script>

<style scoped>
.end {
	width: -webkit-fill-available;
}
.col-1 { flex: 0 0 8.333%; min-width: 0; }
.col-2 { flex: 0 0 16.666%; min-width: 0; }
</style>
