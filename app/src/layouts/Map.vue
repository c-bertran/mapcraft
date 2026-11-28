<template>
	<div class="map-layout">
		<router-view />
	</div>
	<mc-toast-host :close-label="$t('layouts.main.closeToast')" />
</template>

<script setup lang="ts">
import { Dark } from 'quasar';
import { McToastHost } from '@/app/ui';

Dark.set('auto');
</script>

<style scoped>
.map-layout { height: 100%; }
</style>
