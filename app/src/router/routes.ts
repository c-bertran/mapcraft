import { RouteRecordRaw } from 'vue-router';
import builtinRoutes from '@/builtin/routes';

const routes: RouteRecordRaw[] = [
	{
		path: '/',
		component: () => import('@/layouts/Main.vue'),
		children: [
			{
				path: '',
				component: () => import('@/pages/Main.vue')
			},
			...builtinRoutes
		]
	},
	{
		path: '/map',
		component: () => import('@/layouts/Map.vue'),
		children: [
			{
				path: '',
				component: () => import('@/pages/Map.vue')
			}
		]
	},
	{
		path: '/options',
		component: () => import('@/layouts/Main.vue'),
		children: [
			{
				path: '',
				component: () => import('@/pages/Options.vue')
			}
		]
	},
	{
		path: '/companion',
		component: () => import('@/layouts/Companion.vue'),
		children: [
			{
				path: '',
				component: () => import('@/pages/Companion.vue')
			}
		]
	},
	// Dev gallery of the UI kit: never registered in a production build.
	...(import.meta.env.DEV
		? [{ path: '/dev/ui', component: () => import('@/pages/DevUi.vue') }]
		: []),
	{
		path: '/:catchAll(.*)*',
		component: () => import('@/layouts/Main.vue'),
		children: [
			{
				path: '',
				component: () => import('@/pages/Error.vue')
			}
		]
	}
];

export default routes;
