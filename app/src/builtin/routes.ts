import { RouteRecordRaw } from 'vue-router';
import { builtinList } from '@/builtin/front';

const getNormName = (name: string): string | null => {
	const __name = name.toLowerCase();
	for (const built of builtinList) {
		if (built.name.toLowerCase() === __name)
			return built.path;
	}
	return null;
};

export default [
	{
		path: getNormName('advancement'),
		component: () => import('@/builtin/advancement/main.vue')
	},
	{
		path: getNormName('cutscene'),
		component: () => import('@/builtin/cutscene/main.vue')
	},
	{
		path: getNormName('npc'),
		component: () => import('@/builtin/npc/main.vue')
	},
	{
		path: getNormName('sound'),
		component: () => import('@/builtin/sound/main.vue')
	},
	{
		path: getNormName('recipe'),
		component: () => import('@/builtin/recipe/main.vue')
	},
	{
		path: getNormName('zone'),
		component: () => import('@/builtin/zone/main.vue')
	},
	{
		path: getNormName('flow'),
		component: () => import('@/builtin/flow/main.vue')
	},
	{
		path: getNormName('utility'),
		component: () => import('@/builtin/utility/main.vue')
	}
] as RouteRecordRaw[];
