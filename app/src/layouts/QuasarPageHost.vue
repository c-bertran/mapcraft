<template>
	<!-- Shim: pages/Main.vue, Error.vue and Options.vue still use <q-page>, which needs a QLayout ancestor. Delete once they are migrated. -->
	<q-layout view="hHh lpr lFr" :container="true" class="qph">
		<q-page-container class="qph-container">
			<q-page class="page-container">
				<slot />
			</q-page>
		</q-page-container>
	</q-layout>
</template>

<style scoped>
.qph-container { height: 100%; }
.page-container > div { display: inherit; height: inherit; }
</style>
