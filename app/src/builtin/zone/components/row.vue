<template>
	<div class="col-1 row items-center justify-center">
		<span>{{ zone.id }}</span>
	</div>
	<McInput
		v-model="zone.name"
		type="text" :error="zone.name.length ? undefined : 'Required'"
		class="col-2 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="zone.x1"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="zone.y1"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="zone.z1"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="zone.x2"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="zone.y2"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<McInput
		v-model.number="zone.z2"
		type="number"
		class="col-1 px-1"
		:debounce="250"
	/>
	<div class="col-1 row justify-center items-center">
		<McSwitch
			v-model="zone.enabled"
		/>
	</div>
	<div class="end row justify-center items-center">
		<McButton variant="danger" icon="delete" :aria-label="$t('builtin.zone.main.deleteAction')" @click="deleteZone(zone.id)" />
	</div>
</template>

<script lang="ts">
import { McInput, McSwitch, McButton } from '@/app/ui';
import { defineComponent, PropType, onMounted, ref, watch } from 'vue';
import { zoneInterface } from '../interface';

export default defineComponent({
	name: 'Row',
	components: { McInput, McSwitch, McButton },
	props: {
		data: {
			type: Object as PropType<zoneInterface>,
			default: {} as zoneInterface,
			required: true
		}
	},
	emits: ['update', 'delete'],
	setup (props, { emit }) {
		const zone = ref<zoneInterface>({ ...props.data });
		const deleteZone = (id: number) => emit('delete', id);
		
		onMounted(() => {
			watch(zone, (after) => {
				if (after)
					emit('update', after);
			}, { deep: true });
		});

		return {
			zone,
			deleteZone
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
