import type { minecraftVersion } from '@/types';
import { minecraft } from '@/bridge';
import * as bridge from '@/bridge';
import { defineStore } from 'pinia';
import deepClone from '@/api/deepClone';
import { reactive, ref } from 'vue';
import type { update } from '@/types';

export const mapStore = defineStore('map', () => {
	const info = reactive({
		icon: '',
		name: '',
		path: '',
	});
	const path = reactive({
		datapack: {
			base: '', // mapcraft-data
			default: '' // mapcraft
		},
		resourcepack: ''
	});
	const minecraftVersion = ref<minecraftVersion>(
		minecraft.minecraft()[minecraft.minecraft().length - 1] as minecraftVersion
	);
	const updateData = ref<update | undefined>(undefined);

	function setIcon(str: string) {
		info.icon = str;
	}

	function setName(str: string) {
		info.name = str;
	}

	function setPath(str: string) {
		info.path = str;
	}

	function setMinecraftVersion(val: minecraftVersion) {
		minecraftVersion.value = val;
	}

	function setMapPath(savePath: string, resourcePath: string, nameOfMap: string) {
		path.resourcepack = bridge.mapcraft.module.path.resolve(resourcePath, nameOfMap);
		path.datapack.base = bridge.mapcraft.module.path.resolve(savePath, nameOfMap, 'datapacks', 'mapcraft-data', 'data', 'mapcraft-data');
		path.datapack.default = bridge.mapcraft.module.path.resolve(savePath, nameOfMap, 'datapacks', 'mapcraft', 'data', 'mapcraft');
	}

	function getMapPath() {
		return deepClone(path);
	}

	return {
		info,
		path,
		minecraftVersion,
		updateData,

		setIcon,
		setName,
		setPath,

		setMinecraftVersion,

		setMapPath,
		getMapPath
	};
});
