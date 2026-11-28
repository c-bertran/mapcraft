<template>
	<div class="companion-layout">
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
.companion-layout { height: 100%; background: var(--bg-app); color: var(--text); }
</style>
