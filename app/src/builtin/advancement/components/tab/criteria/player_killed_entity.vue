<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<entity v-model="data.entity" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.select.killingBlow'))"
			class="m-1"
		>
			<type v-model="data.killing_blow" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import Entity from '../../interface/entityPlayer.vue';
import Type from '../../interface/type.vue';
import { player_killed_entity } from '../../../interfaces/1.17_1.19';
import { entity, type } from '../../../model';

export default defineComponent({
	name: 'TabPlayerKilledEntity',
	components: {
		McSection,
		Entity,
		Type
	},
	props: {
		modelValue: {
			type: Object as PropType<player_killed_entity>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<player_killed_entity>({
			entity: props.modelValue.entity ?? {} as entity,
			killing_blow: props.modelValue.killing_blow ?? {} as type
		} as player_killed_entity);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
