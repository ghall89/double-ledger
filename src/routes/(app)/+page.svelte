<script lang="ts">
	import { getLedgerModal } from '#lib/ledger-modal.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const ledgerModal = getLedgerModal();
</script>

<svelte:head>
	<title>Ledgers</title>
</svelte:head>

<div class="flex grow items-center justify-center">
	<div class="max-w-sm text-center">
		{#if data.ledgers.length}
			<h1 class="text-xl font-bold">Select a ledger</h1>
			<p class="mt-2 text-base-content/70">Pick a ledger from the sidebar, or create a new one.</p>
		{:else}
			<h1 class="text-xl font-bold">No ledgers yet</h1>
			<p class="mt-2 text-base-content/70">Create your first ledger to start recording entries.</p>
		{/if}
		<button type="button" class="btn mt-6 btn-primary" onclick={() => ledgerModal.open()}>
			New ledger
		</button>
	</div>
</div>
