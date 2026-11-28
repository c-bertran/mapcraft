<template>
	<div class="row no-wrap">
		<div class="body p-2">
			<button type="button" class="part" :aria-label="$capitalize($t('builtin.advancement.interface.equipement.head'))" @click="setPanel('head')"><img class="bodyPart head" :src="$toPublic('imgs/minecraft/body/head.webp')" alt="" /></button>
			<div class="middle">
				<button type="button" class="part" :aria-label="$capitalize($t('builtin.advancement.interface.equipement.mainhand'))" @click="setPanel('mainhand')"><img class="bodyPart hand" :src="$toPublic('imgs/minecraft/body/hand.webp')" alt="" /></button>
				<button type="button" class="part" :aria-label="$capitalize($t('builtin.advancement.interface.equipement.chest'))" @click="setPanel('chest')"><img class="bodyPart chestLegs" :src="$toPublic('imgs/minecraft/body/chest.webp')" alt="" /></button>
				<button type="button" class="part" :aria-label="$capitalize($t('builtin.advancement.interface.equipement.offhand'))" @click="setPanel('offhand')"><img class="bodyPart swipe hand" :src="$toPublic('imgs/minecraft/body/hand.webp')" alt="" /></button>
			</div>
			<button type="button" class="part" :aria-label="$capitalize($t('builtin.advancement.interface.equipement.legs'))" @click="setPanel('legs')"><img class="bodyPart chestLegs" :src="$toPublic('imgs/minecraft/body/legs.webp')" alt="" /></button>
			<button type="button" class="part" :aria-label="$capitalize($t('builtin.advancement.interface.equipement.feet'))" @click="setPanel('feet')"><img class="bodyPart feets" :src="$toPublic('imgs/minecraft/body/feets.webp')" alt="" /></button>
		</div>
		<div class="tabs" style="width: 75%">
			<template v-if="panel">
				<div class="row justify-center"><span class="part-title text-center">{{ $capitalize($t('builtin.advancement.interface.equipement.' + panel)) }}</span></div>
				<item :key="panel" v-model="data[panel]" />
			</template>
		</div>
	</div>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import item from './item.vue';
import { equipement } from '../../model';

type panelType = 'head' | 'chest' | 'legs' | 'feet' | 'mainhand' | 'offhand' | null;

export default defineComponent({
	name: 'InterfaceEquipement',
	components: {
		item
	},
	props: {
		modelValue: {
			type: Object as PropType<equipement | null>,
			required: false,
			default: {} as equipement
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<equipement>({
			head: props.modelValue?.head ?? null,
			chest: props.modelValue?.chest ?? null,
			legs: props.modelValue?.legs ?? null,
			feet: props.modelValue?.feet ?? null,
			mainhand: props.modelValue?.mainhand ?? null,
			offhand: props.modelValue?.offhand ?? null,
		} as equipement);
		const panel = ref<panelType>(null);

		const setPanel = (e: panelType) => panel.value = e;

		onBeforeMount(() => {
			watch(data, (after) => {
				if (after)
					emit('update:modelValue', after);
			}, { deep: true });
		});

		return {
			data,
			panel,
			setPanel
		};
	}
});
</script>

<style scoped>
.body {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 25%;
	height: 30em;
}
.tabs {
	height: 30em;
	max-height: 30em;
	overflow: auto;
}
.bodyPart {
	image-rendering: pixelated;
	image-rendering: -moz-crisp-edges;
	image-rendering: crisp-edges;
}
.part { padding: 0; border: 0; background: transparent; line-height: 0; cursor: pointer; }
.part:focus-visible { outline: 2px solid var(--accent); }
.part-title { font-size: 1.25em; }
.bodyPart:hover {
	outline: 1px solid rgba(0, 0, 0, 1);
	outline-offset: -1px;
	cursor: pointer;
}
.bodyPart.swipe {
	transform: scaleX(-1);
}
.head {
	width: 5em;
	height: 5em;
}
.middle {
	height: 8em;
}
.chestLegs {
	width: 5em;
	height: 8em;
}
.hand {
	width: 2.5em;
	height: 8em;
}
.feets {
	width: 5em;
	height: 1.5em;
}
</style>
