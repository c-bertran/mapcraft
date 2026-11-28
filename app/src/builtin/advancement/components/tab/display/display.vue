<template>
	<div class="row" :title="$capitalize($t('builtin.advancement.tab.display.utility[1]'))">
		<McSwitch
			v-model="selectedAdvancement.child.data.utility"
			:label="$capitalize($t('builtin.advancement.tab.display.utility[0]'))"
			left-label
			@update:model-value="isUpdate()"
		>

		</McSwitch>
	</div>
	<Transition>
		<div v-show="!selectedAdvancement.child.data.utility">
			<div class="column items-start">
				<div class="full-width mt-1 mb-1">
					<div v-if="isError.length > 0 && isError.length < 3 && isError.includes('title')">
						<div role="alert" class="validation-error">
							{{ $capitalize($t('builtin.advancement.tab.display.errors[0]')) }}
						</div>
					</div>
					<div>
						<display-title
							v-model="selectedAdvancement.child.data.display.title"
							:title="$capitalize($t('builtin.advancement.tab.display.title'))"
							@update:model-value="isUpdate()"
						/>
					</div>
				</div>
				<div class="full-width mt-1 mb-1">
					<div v-if="isError.length > 0 && isError.length < 3 && isError.includes('description')">
						<div role="alert" class="validation-error">
							{{ $capitalize($t('builtin.advancement.tab.display.errors[1]')) }}
						</div>
					</div>
					<div>
						<display-title
							v-model="selectedAdvancement.child.data.display.description"
							:title="$capitalize($t('builtin.advancement.tab.display.description'))"
						/>
					</div>
				</div>
			</div>
			<block-item
				v-model="selectedAdvancement.child.data.display.icon.item"
				:block="true"
				:item="true"
				:error="isError.length > 0 && isError.length < 3 && isError.includes('icon')"
				:label="$capitalize($t('builtin.advancement.tab.display.iconItem'))"
				@update:model-value="isUpdate()"
			/>
			<McInput
				:model-value="selectedAdvancement.child.data.display.icon.nbt" @update:model-value="selectedAdvancement.child.data.display.icon.nbt = String($event)"
				:label="$capitalize($t('builtin.advancement.tab.display.nbt'))"
			/>
			<select-frame
				v-model="selectedAdvancement.child.data.display.frame"
				:label="$capitalize($t('builtin.advancement.tab.display.frame'))"
			/>
			<div class="row no-wrap justify-around">
				<McSwitch
					v-model="selectedAdvancement.child.data.display.show_toast"
					:label="$capitalize($t('builtin.advancement.tab.display.toast'))"
				/>
				<McSwitch
					v-model="selectedAdvancement.child.data.display.announce_to_chat"
					:label="$capitalize($t('builtin.advancement.tab.display.chat'))"
				/>
				<McSwitch
					v-model="selectedAdvancement.child.data.display.hidden"
					:label="$capitalize($t('builtin.advancement.tab.display.hidden'))"
				/>
			</div>
		</div>
	</Transition>
</template>

<script lang="ts">
import { McInput, McSwitch } from '@/app/ui';
import { computed, defineComponent } from 'vue';
import DisplayTitle from './title.vue';
import { titleModel } from '../../../model';
import { selectedAdvancement } from '../../../lib/handleAdv';
import BlockItem from '../../select/blockItem.vue';
import SelectFrame from '../../select/frame.vue';

export default defineComponent({
	name: 'DisplayMain',
	components: { McInput, McSwitch,
		DisplayTitle,
		BlockItem,
		SelectFrame
	},
	emits: ['update'],
	setup (_props, { emit }) {
		if (!Object.prototype.hasOwnProperty.call(selectedAdvancement.value.child.data, 'utility'))
			selectedAdvancement.value.child.data.utility = false;
		if (!Object.prototype.hasOwnProperty.call(selectedAdvancement.value.child.data.display, 'title'))
			selectedAdvancement.value.child.data.display.title = { text: '', color: 'white' } as titleModel;
		if (!Object.prototype.hasOwnProperty.call(selectedAdvancement.value.child.data.display, 'description'))
			selectedAdvancement.value.child.data.display.description = { text: '', color: 'white' } as titleModel;

		const isError = computed((): string[] => {
			let isSet: string[] = [];
			if (Object.prototype.hasOwnProperty.call(selectedAdvancement.value.child.data, 'display')) {
				if (!Object.keys(selectedAdvancement.value.child.data.display.title).length)
					isSet.push('title');
				if (!Object.keys(selectedAdvancement.value.child.data.display.description).length)
					isSet.push('description');
				if (!Object.prototype.hasOwnProperty.call(selectedAdvancement.value.child.data.display.icon, 'item'))
					isSet.push('icon');
			}
			return isSet;
		});
		const isUpdate = () => emit('update');

		return {
			selectedAdvancement,
			isError,
			isUpdate
		};
	}
});
</script>

<style scoped>
.validation-error { color: var(--text); background: var(--danger-soft); border: 1px solid var(--danger); padding: 4px 8px; }
</style>
