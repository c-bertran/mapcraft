<template>
	<aside class="rc-panel">
		<div class="rc-head">
			<span class="title"><img class="rc-ico" :src="$toPublic('imgs/minecraft/' + info.image)" alt="" />{{ $capitalize($t(`builtin.recipe.tabs.${info.label}`)) }}</span>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="o('buttons.delete')" :title="o('buttons.delete')" @click="$emit('delete')" />
		</div>
		<div class="rc-scroll">
			<McSection v-model:open="openGeneral" :title="o('general')" :summary="draft.name">
				<div class="insp">
					<label>{{ o('name') }}</label>
					<McInput v-model="d.name" mono />
					<template v-if="layout !== 'smithing'">
						<label>{{ o('group') }}</label>
						<McInput v-model="d.group" mono />
					</template>
				</div>
			</McSection>
			<McSection v-if="layout !== 'smithing'" v-model:open="openOptions" :title="o('station')" :summary="summary">
				<div class="insp">
					<template v-if="layout === 'grid2' || layout === 'grid3'">
						<label>{{ o('table.exact') }}</label>
						<McSegmented
							:model-value="draft.exact ? 'exact' : 'shapeless'" :aria-label="o('table.exact')"
							:options="['shapeless', 'exact'].map((value) => ({ value, label: o(`table.${value}`) }))"
							@update:model-value="d.exact = $event === 'exact'"
						/>
					</template>
					<template v-if="layout === 'furnace'">
						<label>{{ o('furnace.experience') }}</label>
						<McInput :model-value="draft.experience" type="number" :step="0.1" :min="0" @update:model-value="d.experience = Number($event)" />
						<label>{{ o('furnace.time') }}</label>
						<McInput :model-value="draft.time" type="number" :step="0.1" :min="0" suffix="s" @update:model-value="d.time = Number($event)" />
					</template>
					<template v-else>
						<label>{{ o('count') }}</label>
						<McInput :model-value="draft.count" type="number" :step="1" :min="1" :max="64" @update:model-value="d.count = Number($event)" />
					</template>
				</div>
			</McSection>
		</div>
		<div class="rc-foot">
			<McButton variant="primary" icon="save" :label="o(saved ? 'buttons.save' : 'buttons.create')" :loading="saving" @click="$emit('save')" />
		</div>
	</aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSection, McSegmented } from '@/app/ui';
import { capitalize } from '@/app/plugins/app';
import { stationOf, type Draft } from '../interface';

const props = defineProps<{ draft: Draft, saved: boolean, saving?: boolean }>();
defineEmits<{ save: [], delete: [] }>();
const { t } = useI18n();

const o = (key: string) => capitalize(t(`builtin.recipe.options.${key}`));
// The draft is the store's reactive object: the fields are edited in place.
const d = computed(() => props.draft);
const openGeneral = ref(true);
const openOptions = ref(true);
const info = computed(() => stationOf(props.draft.station));
const layout = computed(() => info.value.layout);
const summary = computed(() => {
	const { experience, time, count, exact } = props.draft;
	if (layout.value === 'furnace') return `${experience} XP · ${time} s`;
	if (layout.value === 'stonecutter') return `×${count}`;
	return `${t(`builtin.recipe.options.table.${exact ? 'exact' : 'shapeless'}`)} · ×${count}`;
});
</script>

<style scoped>
.title { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.rc-scroll { flex: 1; overflow: auto; padding: 4px 12px; }
.rc-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--border); flex: none; }
</style>
