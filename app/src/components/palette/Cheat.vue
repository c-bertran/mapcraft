<template>
	<mc-dialog
		v-model:open="open"
		:title="$t('components.palette.cheat.title')"
		:close-label="$t('layouts.main.closeToast')"
	>
		<dl class="cheat">
			<template v-for="r in rows" :key="r[1]">
				<dt>{{ r[0] }}</dt>
				<dd><kbd v-for="k in r[1].split(' ')" :key="k">{{ k }}</kbd></dd>
			</template>
		</dl>
	</mc-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McDialog } from '@/app/ui';
import { builtinList } from '@/builtin/front';
import { GO_KEYS } from '@/app/palette';

const open = defineModel<boolean>('open', { default: false });
const { t } = useI18n();
const rows = computed<[string, string][]>(() => [
	[t('components.palette.cheat.palette'), 'Ctrl K'],
	...Object.entries(GO_KEYS)
		.filter(([, p]) => builtinList.some((b) => b.path === p))
		.map(([k, p]): [string, string] => [
			t('components.palette.cheat.go') + ' ' + t(`builtin.${p}.menu.name`),
			`G ${k.toUpperCase()}`,
		]),
	[t('components.palette.cheat.settings'), 'G ,'],
	[t('components.palette.cheat.help'), '?'],
]);
</script>

<style scoped>
.cheat {
	display: grid;
	grid-template-columns: 1fr auto;
	gap: 6px 16px;
	margin: 0;
	align-items: center;
}
.cheat dt {
	color: var(--text);
}
.cheat dd {
	margin: 0;
	display: flex;
	gap: 4px;
	justify-content: flex-end;
}
</style>
