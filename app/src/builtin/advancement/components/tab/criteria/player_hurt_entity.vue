<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<entity v-model="data.entity" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.damage.damage'))"
			class="m-1"
		>
			<damage v-model="data.damage" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import Entity from '../../interface/entityPlayer.vue';
import Damage from '../../interface/damage.vue';
import { player_hurt_entity } from '../../../interfaces/1.17_1.19';
import { damage, entity } from '../../../model';

export default defineComponent({
	name: 'TabPlayerHurtEntity',
	components: {
		McSection,
		Entity,
		Damage
	},
	props: {
		modelValue: {
			type: Object as PropType<player_hurt_entity>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<player_hurt_entity>({
			entity: props.modelValue.entity ?? {} as entity,
			damage: props.modelValue.damage ?? {} as damage
		} as player_hurt_entity);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
