import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from '@/app/ui';
import { loadMapData, saveMapData } from '@/app/mapData';
import { mapStore } from '@/store/map';

// Same pipeline the editors run on each change: reload the map file, regenerate every pack.
export function useGenerate() {
	const { t } = useI18n();
	const map = mapStore();
	const busy = ref(false);
	const generate = async () => {
		busy.value = true;
		try {
			await saveMapData(map.info.path, await loadMapData(map.info.path));
			useToast().info(t('components.status.generated'));
		} catch (e) {
			useToast().error(String(e));
		} finally { busy.value = false; }
	};
	return { busy, generate };
}
