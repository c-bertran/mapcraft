<template>
	<div class="column gap-3 fl-flags">
		<div class="ed-muted">{{ $t(`${P}.flags.hint`) }}</div>
		<div v-if="flags.length" class="fl-table">
			<div v-for="k in ['name', 'scope', 'initial']" :key="k" class="fl-th">{{ $t(`${P}.flags.${k}`) }}</div>
			<div />
			<template v-for="f in flags" :key="f.name">
				<span class="mono ed-name">{{ f.name }}</span>
				<McSelect :model-value="f.scope" :aria-label="$t(`${P}.flags.scope`)" :options="scopes" @update:model-value="$emit('edit', f.name, { scope: $event as 'map' | 'player' })" />
				<McInput type="number" :step="1" :model-value="f.initial" :debounce="300" :aria-label="$t(`${P}.flags.initial`)" @update:model-value="initial(f.name, $event)" />
				<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.flags.delete`, { name: f.name })" @click="$emit('remove', f.name)" />
			</template>
		</div>
		<div v-else class="ed-muted">{{ $t(`${P}.flags.none`) }}</div>
		<div class="ed-bar fl-add">
			<McInput v-model="draft" mono :placeholder="$t(`${P}.flags.name`)" :aria-label="$t(`${P}.flags.name`)" :error="error" />
			<McButton variant="primary" icon="add" :disabled="!draft || !!error" :label="$t(`${P}.flags.add`)" @click="add" />
		</div>
		<div class="ed-muted">{{ $t(`${P}.flags.holders`) }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSelect } from '@/app/ui';
import { FLAG_NAME } from '@/app/core/flow/registry';
import type { MapData } from '@/app/core/mapFile';
import { PREFIX as P } from '../summary';

type Flag = NonNullable<MapData['flags']>[number];
const props = defineProps<{ flags: Flag[] }>();
const emit = defineEmits<{ add: [name: string]; edit: [name: string, change: Partial<Flag>]; remove: [name: string] }>();
const { t } = useI18n();
const draft = ref('');
const scopes = computed(() => (['map', 'player'] as const).map((s) => ({ label: t(`${P}.flags.${s}`), value: s })));
const error = computed(() => {
	if (!draft.value) return undefined;
	if (!FLAG_NAME.test(draft.value)) return t(`${P}.flags.nameError`);
	return props.flags.some((f) => f.name === draft.value) ? t(`${P}.flags.dup`) : undefined;
});

const add = () => {
	emit('add', draft.value);
	draft.value = '';
};

const initial = (name: string, v: string | number) => {
	if (typeof v === 'number' && Number.isInteger(v)) emit('edit', name, { initial: v });
};
</script>

<style scoped>
.fl-flags { padding: 10px; overflow: auto; flex-wrap: nowrap; }
.fl-table { display: grid; grid-template-columns: minmax(0, 1fr) 84px 56px 24px; gap: 4px 6px; align-items: center; }
.fl-th { font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: var(--text-muted); }
.fl-add { padding: 0; align-items: flex-start; }
.fl-add > :first-child { flex: 1; }
</style>
