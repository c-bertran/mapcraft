<template>
	<div class="companion-layout">
		<router-view />
	</div>
	<mc-toast-host :close-label="$t('layouts.main.closeToast')" />
</template>

<script setup lang="ts">
import { McToastHost } from '@/app/ui';

</script>

<style scoped>
.companion-layout {
	height: 100%;
	background: var(--bg-app);
	color: var(--text);
}
</style>
