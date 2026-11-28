<template>
	<template v-if="data.id">
		<div class="case">
			<button type="button" class="choose" :aria-label="$t('builtin.recipe.chooseItem')" @click="select"><tex :id="data.id" /></button>
			<McButton
				icon="close" :size="24" :aria-label="$t('builtin.recipe.removeItem')"
				class="close_button"
				@click="remove"
			/>
		</div>
	</template>
	<template v-else>
		<button type="button" class="case" :aria-label="$t('builtin.recipe.chooseItem')" @click="select"></button>
	</template>
</template>

<script lang="ts">
import { McButton } from '@/app/ui';
import { defineComponent, type PropType } from 'vue';
import tex from './tex.vue';
import type { caseData } from '../interface';

export default defineComponent({
	name: 'Case',
	components: { tex, McButton },
	props: {
		data: {
			type: Object as PropType<caseData>,
			default: {} as caseData,
			required: false
		}
	},
	emits: ['remove', 'select'],
	setup (_props, { emit }) {
		const remove = () => {
			emit('remove');
		};

		const select = () => {
			emit('select');
		};

		return {
			remove,
			select
		};
	}
});
</script>

<style scoped>
.choose { width: 100%; height: 100%; padding: 0; border: 0; background: transparent; cursor: pointer; }
.close_button {
	position: absolute;
	z-index: 999;
	right: 0;
	width: fit-content;
	padding: 0;
	font-size: 10px;
}
.case-disabled {
	background-color: #4e4e4e;
	width: 4em;
	height: 4em;
	margin: 0.15em;
	text-align: center;
}
.case {
	position: relative;
	background-color: #8c8a8c;
	width: 4em;
	height: 4em;
	margin: 0.15em;
	text-align: center;
	cursor: pointer;
}
.case img {
	position: relative;
	max-width: 4em;
	max-height: 4em;
	transform: translateY(-50%);
	top: 50%;
}
.case:hover {
	background-color: rgba(24, 26, 27, 0.5);
}
</style>
