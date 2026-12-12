<template>
	<div class="map-layout">
		<router-view />
	</div>
	<mc-toast-host :close-label="$t('layouts.main.closeToast')" />
</template>

<script setup lang="ts">
import { McToastHost } from '@/app/ui';

</script>

<style scoped>
.map-layout {
	height: 100%;
}
</style>
