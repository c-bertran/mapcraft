<template>
	<McDialog v-model:open="open" :title="$t('builtin.recipe.newRecipe')" :close-label="$t('builtin.recipe.cancel')">
		<form id="rc-create" class="rc-create" @submit.prevent="create">
			<McInput v-model="name" mono :label="$capitalize($t('builtin.recipe.options.name'))" />
			<span class="mc-label">{{ $t('builtin.recipe.chooseStation') }}</span>
			<div class="choices" role="radiogroup" :aria-label="$t('builtin.recipe.chooseStation')">
				<button
					v-for="s in STATIONS" :key="s.type" type="button" role="radio" class="choice" :class="{ on: station === s.type }"
					:aria-checked="station === s.type" @click="station = s.type" @dblclick="station = s.type; create()"
				>
					<img :src="$toPublic('imgs/minecraft/' + s.image)" alt="" />
					<b>{{ $capitalize($t(`builtin.recipe.tabs.${s.label}`)) }}</b>
					<small>{{ s.type.replace('minecraft:', '') }}</small>
				</button>
			</div>
		</form>
		<template #footer>
			<McButton :label="$t('builtin.recipe.cancel')" @click="open = false" />
			<McButton variant="primary" type="submit" form="rc-create" :label="$t('builtin.recipe.create')" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton, McDialog, McInput } from '@/app/ui';
import { STATIONS, randomName, type Station } from '../interface';

const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{ create: [station: Station, name: string] }>();
const name = ref('');
const station = ref<Station>('crafting');
watch(open, (o) => { if (o) name.value = randomName(); });

const create = () => {
	emit('create', station.value, name.value.trim());
	open.value = false;
};
</script>

<style scoped>
.rc-create { display: grid; gap: 12px; }
.choice { text-align: left; background: none; font: inherit; cursor: pointer; }
.choice img { grid-row: span 2; width: 22px; height: 22px; object-fit: contain; image-rendering: pixelated; align-self: center; }
.choice small { font-family: var(--font-mono); }
.choice:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--accent); }
</style>
