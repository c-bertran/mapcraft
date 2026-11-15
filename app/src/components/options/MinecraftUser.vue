<template>
	<q-input
		v-model="username"
		:label="$t('components.options.minecraftUser.title')"
		debounce="100"
	>
		<template v-slot:append>
			<q-icon name="help">
				<q-tooltip
					class="bg-indigo text-body2 text-center"
					max-width="50%"
				>
					{{ $t('components.options.minecraftUser.tooltip') }}
				</q-tooltip>
			</q-icon>
		</template>
	</q-input>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { userStore } from '@/store/user';
export default defineComponent({
 name: 'OptionsMinecraftUser',
 setup () {
  const store = userStore();
  const username = computed({ get: () => store.minecraftUsername, set: (value: string | null) => { store.minecraftUsername = value; } });
  return { username };
 }
});
</script>
