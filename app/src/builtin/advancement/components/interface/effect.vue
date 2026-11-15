<template>
	<div class="q-pa-md row items-start q-gutter-md">
		<q-card
			v-for="(el, i) in effectArray"
			:key="String(i)"
			style="width: 100%; max-width: 250px"
		>
			<q-card-section class="row reverse no-padding">
				<q-btn
					flat round color="red"
					icon="clear" size="1em"
					class="q-ma-sm"
					@click="() => removeEffect(i)"
				/>
			</q-card-section>
			<q-card-section class="column justify-center align-center no-padding">
				<q-select
					v-model="el.id"
					:options="effectsList"
					:label="$capitalize($t('builtin.advancement.interface.common.enchantement'))"
					class="q-pa-sm"
				/>
				<type-number-range v-model="el.amplifier" :label="$capitalize($t('builtin.advancement.interface.effect.amplifier'))" class="q-pa-sm" />
				<type-number-range v-model="el.duration" :label="$capitalize($t('builtin.advancement.interface.effect.duration'))" class="q-pa-sm" />
			</q-card-section>
		</q-card>
		<q-card style="width: 100%; max-width: 250px">
			<q-card-section class="row q-pa-sm">
				<q-btn
					color="primary" icon="add"
					style="width: 100%"
					@click="addEffect"
				/>
			</q-card-section>
		</q-card>
	</div>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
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
		TypeNumberRange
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
