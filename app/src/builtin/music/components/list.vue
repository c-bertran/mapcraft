<template><div><template v-for="categorie in sort" :key="categorie.type"><McSection v-if="categorie.els.length" :title="categorie.type"><button v-for="el in categorie.els" :key="el.id" type="button" class="music-row" :class="{background: el.id === selectEl}" @click="select(el.id, el.key)">{{ el.name }}</button></McSection></template></div></template>
<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import { category, sound } from '../interface';

interface extendSound extends sound {
	key: string
}

interface sort {
	type: category,
	els: extendSound[]
}

export default defineComponent({
	name: 'List',
	components: { McSection },
	props: {
		list: {
			type: Object as PropType<Record<string, sound>>,
			required: true
		}
	},
	emits: ['select'],
	setup (props, { emit }) {
		const sort = ref<sort[]>([
			{ type: 'none', els: [] },
			{ type: 'ambient', els: [] },
			{ type: 'block', els: [] },
			{ type: 'hostile', els: [] },
			{ type: 'master', els: [] },
			{ type: 'music', els: [] },
			{ type: 'neutral', els: [] },
			{ type: 'player', els: [] },
			{ type: 'record', els: [] },
			{ type: 'voice', els: [] },
			{ type: 'weather', els: [] }
		]);
		const selectEl = ref<number>(0);

		const select = (id: number, key: string) => {
			selectEl.value = id;
			emit('select', key);
		};

		const getSort = (type: category) => {
			for (let i = 0; i < sort.value.length; i++) {
				if (sort.value[i].type === type)
					return i;
			}
			return -1;
		};

		const sortData = (data: Record<string, sound>) => {
			for (const el in sort.value)
				sort.value[el].els.length = 0;
			for (const id in data) {
				const i = getSort(data[id].category);
				sort.value[i].els.push({key: id, ...data[id] });
			}
		};

		onBeforeMount(() => {
			sortData(props.list);
			watch(() => props.list, (after) => {
				sortData(after);
			}, { deep: true });
		});

		return {
			sort,
			selectEl,
			select
		};
	}
});
</script>

<style scoped>
.music-row { display:block; width:100%; text-align:left; padding:8px; background:transparent; border:0; color:var(--text); cursor:pointer; }
.background {
	background-color: rgba(200, 200, 200, .2);
}
</style>
