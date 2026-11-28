<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.type.directEntity'))"
		>
			<div class="p-2">
				<interface-entity-player v-model="data.direct_entity" />
			</div>
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.type.sourceEntity'))"
		>
			<div class="p-2">
				<interface-entity-player v-model="data.source_entity" />
			</div>
		</McSection>
	</div>
	<div class="panel p-2 column items-center mt-2 mb-2">
		<div class="text-center">{{ $capitalize($t('builtin.advancement.interface.fluid.flags')) }}</div>
		<div class="row justify-evenly">
			<McCheckbox
				v-for="f of flags"
				:key="f.tag"
				:model-value="checked[f.tag]"
				@update:model-value="v => checked[f.tag] = v === true"
				left-label
				:label="$capitalize($t('builtin.advancement.interface.type.' + f.label))"
			/>
		</div>
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, reactive, ref, watch } from 'vue';
import { McCheckbox, McSection } from '@/app/ui';
import InterfaceEntityPlayer from './entityPlayer.vue';
import { type } from '../../model';

// Damage type flags are the vanilla minecraft:damage_type tags (the boolean fields of 1.21.1 are gone).
// is_magic has no tag any more; bypasses_magic became bypasses_effects.
const flags = [{"tag":"bypasses_armor","label":"bypassArmor"},{"tag":"bypasses_invulnerability","label":"bypassInvulnerability"},{"tag":"bypasses_effects","label":"bypassMagic"},{"tag":"is_explosion","label":"isExplosion"},{"tag":"is_fire","label":"isFire"},{"tag":"is_projectile","label":"isProjectile"},{"tag":"is_lightning","label":"isLightning"}];

export default defineComponent({
	name: 'InterfaceType',
	components: {
		McCheckbox, McSection,
		InterfaceEntityPlayer
	},
	props: {
		modelValue: {
			type: Object as PropType<type | null>,
			required: false,
			default: () => ({})
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<type>({
			direct_entity: props.modelValue?.direct_entity ?? null,
			source_entity: props.modelValue?.source_entity ?? null
		} as type);
		const checked = reactive<Record<string, boolean>>(
			Object.fromEntries((props.modelValue?.tags ?? []).map((t) => [t.id.replace('#minecraft:', ''), t.expected]))
		);

		watch([data, checked], () => emit('update:modelValue', {
			...data.value,
			tags: flags.filter((f) => checked[f.tag]).map((f) => ({ id: `#minecraft:${f.tag}`, expected: true }))
		}), { deep: true });

		return {
			data,
			checked,
			flags
		};
	}
});
</script>
