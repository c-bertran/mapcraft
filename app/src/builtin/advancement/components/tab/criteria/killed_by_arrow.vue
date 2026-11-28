<template>
	<interface-item v-model="data.fired_from_weapon" />
	<number-range
		v-model="data.unique_entity_types"
		:label="$capitalize($t('builtin.advancement.tab.killedBy.unique'))"
	/>
	<div class="full-width text-center q-pt-sm">
		<span class="text-h6 text-weight-light">{{ $capitalize($t('builtin.advancement.tab.killedBy.victims')) }}</span>
	</div>
	<div class="mt-2">
		<McButton aria-label="Add" variant="primary"
			icon="add" class="full-width"
			@click="() => addVictim()"
		/>
		<McSection
			v-for="(_i, index) of data.victims"
			:key="index"
			:title="$capitalize($t('builtin.advancement.tab.channeledLightning.victim', { x: index }))"
			class="m-1"
		>
			<McButton aria-label="Remove" variant="danger"
				icon="remove" class="full-width m-4"
				@click="() => removeVictim(index)"
			/>
			<entity-player v-model="data.victims[index]" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection, McButton } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import NumberRange from '../../type/numberRange.vue';
import EntityPlayer from '../../interface/entityPlayer.vue';
import InterfaceItem from '../../interface/item.vue';
import { entity, item, numberRange } from '../../../model';

interface killed_by_arrow { fired_from_weapon: item | null; unique_entity_types: number | numberRange | null; victims: entity[] }

export default defineComponent({
	name: 'TabKilledByArrow',
	components: {
		McSection, McButton,
		NumberRange,
		InterfaceItem,
		EntityPlayer
	},
	props: {
		modelValue: {
			type: Object as PropType<killed_by_arrow>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<killed_by_arrow>({
			fired_from_weapon: props.modelValue.fired_from_weapon ?? null,
			unique_entity_types: props.modelValue.unique_entity_types ?? null,
			victims: [ ...props.modelValue.victims ?? [] ]
		} as killed_by_arrow);

		const addVictim = () => data.value.victims.push({} as entity);
		const removeVictim = (id: number) => data.value.victims.splice(id, 1);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data,
			addVictim,
			removeVictim
		};
	}
});
</script>
