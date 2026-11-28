<template>
	<McButton aria-label="Add" variant="primary"
		icon="add" class="full-width"
		@click="() => addVictim()"
	/>
	<template v-if="data.victims.length">
		<div class="mt-2">
			<McSection
				v-for="(_v, index) of data.victims"
				:key="index"
				:title="$capitalize($t('builtin.advancement.tab.channeledLightning.victim', { x: index }))"
				class="m-1"
			>
				<McButton aria-label="Remove" variant="danger"
					icon="remove" class="full-width m-4"
					@click="() => removeVictim(index)"
				/>
				<interface-entity v-model="data.victims[index]" />
			</McSection>
		</div>
	</template>
</template>

<script lang="ts">
import { McSection, McButton } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceEntity from '../../interface/entityPlayer.vue';
import { channeled_lightning } from '../../../interfaces/1.17_1.19';
import { entity } from '../../../model';

export default defineComponent({
	name: 'TabChanneledLightning',
	components: {
		McSection, McButton,
		InterfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<channeled_lightning>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<channeled_lightning>({
			victims: [ ...props.modelValue.victims ?? [] ]
		} as channeled_lightning);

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
