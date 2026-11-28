<template>
	<div class="p-4 row items-start gap-4">
		<div
			class="panel"
			v-for="(el, i) in effectArray"
			:key="String(i)"
			style="width: 100%; max-width: 250px"
		>
			<div class="row justify-end p-0">
				<McButton
					variant="ghost" icon="clear" aria-label="Remove"
					class="m-2"
					@click="() => removeEffect(i)"
				/>
			</div>
			<div class="column justify-center items-center p-0">
				<McSelect
					:model-value="el.id || null" @update:model-value="v => el.id = String(v)"
					:options="effectsList"
					:label="$capitalize($t('builtin.advancement.interface.common.enchantement'))"
					class="p-2"
				/>
				<type-number-range v-model="el.amplifier" :label="$capitalize($t('builtin.advancement.interface.effect.amplifier'))" class="p-2" />
				<type-number-range v-model="el.duration" :label="$capitalize($t('builtin.advancement.interface.effect.duration'))" class="p-2" />
			</div>
		</div>
		<div class="panel" style="width: 100%; max-width: 250px">
			<div class="row p-2">
				<McButton
					variant="primary" icon="add" aria-label="Add"
					style="width: 100%"
					@click="addEffect"
				/>
			</div>
		</div>
	</div>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import { McButton, McSelect } from '@/app/ui';
import { registry } from '../../lib/registry';
import TypeNumberRange from '../type/numberRange.vue';
import { effect, numberRange } from '../../model';

interface effectElement {
	id: string, 
	amplifier: number | numberRange | null,
	duration: number | numberRange | null
}

export default defineComponent({
	name: 'InterfaceEffect',
	components: {
		McButton, McSelect, TypeNumberRange
	},
	props: {
		modelValue: {
			type: Object as PropType<effect | null>,
			required: false,
			default: {} as effect
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {

		const effects = registry('mob_effect');
		const effectsList = ref<string[]>(effects);
		
		const effectArray = ref<effectElement[]>([]);
		if (props.modelValue) {
			for (const el in props.modelValue) {
				effectArray.value.push({
					id: el,
					amplifier: props.modelValue[el].amplifier,
					duration: props.modelValue[el].duration
				});
			}
		}

		const addEffect = () => {
			effectArray.value.push({
				id: '',
				amplifier: null,
				duration: null
			});
		};

		const removeEffect = (i: number) => effectArray.value.splice(i, 1);

		const filter = (val: string, update: any) => {
			if (val === '') {
				update(() => {
					effectsList.value = effects;
				});
			} else {
				update(() => {
					const needle = val.toLowerCase();
					effectsList.value = effects.filter((v) => v.includes(needle));
				});
			}
		};

		onBeforeMount(() => {
			watch(effectArray, (after) => {
				if (after) {
					const ret: effect = {};
					for (const e of after) // keyed by effect id (it was keyed by array index)
						if (e.id) ret[e.id] = { amplifier: e.amplifier, duration: e.duration };
					emit('update:modelValue', ret);
				}
			}, { deep: true });
		});

		return {
			effectsList,
			effectArray,

			addEffect,
			removeEffect,
			filter
		};
	}
});
</script>
