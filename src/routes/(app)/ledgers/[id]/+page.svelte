<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.ledger.name}</title>
</svelte:head>

<header class="flex flex-wrap items-center gap-3">
	<h1 class="text-2xl font-bold">{data.ledger.name}</h1>
	<span class="badge badge-outline">{data.ledger.currency}</span>
</header>
{#if data.ledger.description}
	<p class="mt-1 text-base-content/70">{data.ledger.description}</p>
{/if}

<div class="card mt-6 grow border border-dashed border-base-300 bg-base-100">
	<div class="card-body items-center justify-center text-center">
		<p class="font-semibold">Ledger view coming soon</p>
		<p class="text-sm text-base-content/60">Accounts and journal entries will show up here.</p>
	</div>
</div>
