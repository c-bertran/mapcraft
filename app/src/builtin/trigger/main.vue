<template>
	<div class="column">
		<div class="sticky">
			<div class="row justify-between py-2">
				<McInput v-model="search" :debounce="500" :placeholder="$t('app.search')" class="pl-4" />
				<McButton variant="primary" class="m-4" :label="$capitalize($t('builtin.trigger.main.create'))" @click="createTrigger()" />
			</div>
			<div class="row no-wrap text-center">
				<div class="col-1">{{ $t('builtin.trigger.main.id') }}</div>
				<div class="col-2">{{ $capitalize($t('builtin.trigger.main.name')) }}</div>
				<div class="col-1">{{ $t('builtin.trigger.main.x1') }}</div>
				<div class="col-1">{{ $t('builtin.trigger.main.y1') }}</div>
				<div class="col-1">{{ $t('builtin.trigger.main.z1') }}</div>
				<div class="col-1">{{ $t('builtin.trigger.main.x2') }}</div>
				<div class="col-1">{{ $t('builtin.trigger.main.y2') }}</div>
				<div class="col-1">{{ $t('builtin.trigger.main.z2') }}</div>
				<div class="col-1">{{ $capitalize($t('builtin.trigger.main.unique')) }}</div>
			</div>
		</div>
		<div class="container">
			<template v-for="trigger of filter()" :key="trigger.id">
				<div class="row no-wrap line">
					<row-vue
						:data="trigger"
						@delete="deleteTrigger"
						@update="editTrigger"
					/>
				</div>
			</template>
		</div>
	</div>
</template>

<script lang="ts">
import { onShellCommand } from '@/app/shellWatch';
import { defineComponent, onBeforeMount, onUnmounted, ref, toRaw, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { mapStore } from '@/store/map';
import { useToast, McInput, McButton } from '@/app/ui';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore, undo } from '@/app/history';
import { useI18n } from 'vue-i18n';
import type { MapData } from '@/app/core/mapFile';
import { createTrigger, triggerInterface } from './interface';
import shell from './shell';
import type { ipcCommand } from '@/types';

import rowVue from './components/row.vue';

export default defineComponent({
	name: 'Trigger',
	components: { rowVue, McInput, McButton },
	setup () {
		let unsubscribe = () => {};
		let offRestore = () => {};
		const toast = useToast();
		const { t } = useI18n();
		const route = useRoute();
		const router = useRouter();
		const storeMap = mapStore();
		const search = ref<string | null>(null);
		const triggers = ref<triggerInterface[]>([]);

		const random = (length = 16) => {
			const chars = '0123456789abcdef';
			let str = '';
			for (let i = 0; i < length; i++)
				str += chars.charAt(Math.floor(Math.random() * chars.length));
			return str;
		};

		const errorNotif = (e: any) => {
			toast.error(String(e));
			console.error('trigger', e);
		};

		let mapDir = '';
		let data: MapData;
		let ready = Promise.resolve();
		const save = () => saveMapData(mapDir, data).catch(errorNotif);

		// The list shows each zone as one row: its first box and its enabled flag.
		const view = (z: MapData['zones'][number]): triggerInterface => ({ id: z.id, name: z.name, enabled: z.enabled, ...z.boxes[0] });

		const createTrigger = (d: Partial<createTrigger> = {}) => {
			const t: triggerInterface = {
				id: Math.max(0, ...data.zones.map((e) => e.id)) + 1,
				name: d.name ?? random(),
				enabled: d.enabled ?? true,
				x1: d.x1 ?? 0, y1: d.y1 ?? 0, z1: d.z1 ?? 0,
				x2: d.x2 ?? 0, y2: d.y2 ?? 0, z2: d.z2 ?? 0
			};
			const { id, name, enabled, ...box } = t;
			data.zones.push({ id, name, boxes: [box], detect: 'body', enabled });
			triggers.value.push({ ...t });
			save();
		};

		const editTrigger = (t: triggerInterface) => {
			const z = data.zones.find((e) => e.id === t.id);
			if (z) {
				const { id, name, enabled, ...box } = toRaw(t);
				Object.assign(z, { name, enabled });
				z.boxes[0] = box;
			}
			save();
		};

		const deleteTrigger = (id: number) => {
			const name = data.zones.find((e) => e.id === id)?.name ?? String(id);
			data.zones = data.zones.filter((e) => e.id !== id);
			triggers.value = triggers.value.filter((e) => e.id !== id);
			void saveMapData(mapDir, data).then(() => toast.info(t('builtin.trigger.main.deleted', { name }), { action: { label: t('builtin.trigger.main.undo'), run: () => { void undo().catch(errorNotif); } } })).catch(errorNotif);
		};

		// ?id=<n> (from a clicked overlay label): narrow the list to that trigger
		const openId = async (id: unknown) => {
			await ready;
			if (id !== undefined && data?.zones.some((e) => e.id === Number(id))) search.value = String(id);
		};
		watch(() => route.query.id, openId, { immediate: true });

		const newCommand = async (d: ipcCommand) => {
			if (d.ret.command === shell.name && d.ret.data?.type === 'open') {
				void router.replace({ query: { id: String(d.ret.data.id) } });
				return;
			}
			await ready;
			if (!data) return;
			if (d.ret.command === shell.name && d.ret.data?.type === 'set-once') {
				const { id, onlyOnce } = d.ret.data;
				const t = triggers.value.find((e) => e.id === id);
				if (t) editTrigger({ ...t, enabled: onlyOnce });
				if (t) t.enabled = onlyOnce;
				return;
			}
			if (d.ret.command === shell.name && d.ret.data?.type === 'delete') {
				const { id } = d.ret.data;
				if (data.zones.some((e) => e.id === id)) deleteTrigger(id);
				return;
			}
			if (d.ret.command === shell.name && d.ret.data?.type === 'set-zone') {
				const { id, coordinates: { p1, p2 } } = d.ret.data;
				const t = triggers.value.find((e) => e.id === id);
				if (!t) return;
				Object.assign(t, { x1: p1[0], y1: p1[1], z1: p1[2], x2: p2[0], y2: p2[1], z2: p2[2] });
				editTrigger({ ...t });
				return;
			}
			if (d.ret.command === shell.name && d.ret.data) {
				createTrigger({
					x1: d.ret.data.coordinates.p1[0],
					y1: d.ret.data.coordinates.p1[1],
					z1: d.ret.data.coordinates.p1[2],
					x2: d.ret.data.coordinates.p2[0],
					y2: d.ret.data.coordinates.p2[1],
					z2: d.ret.data.coordinates.p2[2]
				});
			}
		};

		const filter = (): triggerInterface[] => {
			if (!search.value)
				return triggers.value;
			const __search = search.value.toLowerCase();
			return triggers.value.filter((e) => e.id === Number(search.value) || e.name.includes(__search));
		};

		onBeforeMount(() => {
			// <save>/<map>/datapacks/mapcraft-data/data/mapcraft-data -> <save>/<map>
			mapDir = storeMap.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
			ready = loadMapData(mapDir)
				.then((m) => {
					data = m;
					triggers.value = m.zones.map(view);
				})
				.catch(errorNotif);
			unsubscribe = onShellCommand(newCommand);
			offRestore = onRestore(() => { // undo/redo rewrote the file
				ready = loadMapData(mapDir).then((m) => { data = m; triggers.value = m.zones.map(view); }).catch(errorNotif);
			});
		});

		onUnmounted(() => { unsubscribe(); offRestore(); });

		return {
			search,
			triggers,

			createTrigger,
			editTrigger,
			deleteTrigger,
			filter
		};
	}
});
</script>

<style scoped>
.page > div {
	height: inherit;
}
.container > .line:nth-child(2n + 1) {
	background-color: rgba(0, 0, 0, .1);
}
.line {
	padding-top: .2rem;
	padding-bottom: .2rem
}

.sticky {
	z-index: 10;
	position: sticky;
	top: 0;
	background-color: var(--bg-panel);
}

.check {
	min-width: 5%;
}
.end {
	width: -webkit-fill-available;
}
.col-1 { flex: 0 0 8.333%; }
.col-2 { flex: 0 0 16.666%; }
</style>
@/app/store/map
