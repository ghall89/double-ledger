<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import ContextMenu from '#lib/components/ContextMenu.svelte';
	import LedgerFormModal from '#lib/components/LedgerFormModal.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import { setLedgerModal, type LedgerModal } from '#lib/ledger-modal.ts';
	import type { LedgerSummary } from '#lib/types.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const desktop = new MediaQuery('min-width: 1024px');

	let expanded = $state(untrack(() => !data.sidebarCollapsed));
	let modal = $state<LedgerModal>();
	let menu = $state<{ x: number; y: number; ledger: LedgerSummary } | null>(null);

	setLedgerModal({ open: (ledger) => modal?.open(ledger) });

	afterNavigate(() => {
		if (!desktop.current) expanded = false;
	});

	const persist = () => {
		if (!desktop.current) return;
		document.cookie = `sidebar=${expanded ? 'expanded' : 'collapsed'}; path=/; max-age=31536000; samesite=lax`;
	};

	const toggle = () => {
		expanded = !expanded;
		persist();
	};

	const openMenu = (event: MouseEvent, ledger: LedgerSummary) => {
		event.preventDefault();
		menu = { x: event.clientX, y: event.clientY, ledger };
	};

	const editFromMenu = () => {
		const ledger = menu?.ledger;
		menu = null;
		if (ledger) modal?.open(ledger);
	};
</script>

<div class="drawer min-h-screen lg:drawer-open">
	<input
		id="app-drawer"
		type="checkbox"
		class="drawer-toggle"
		bind:checked={expanded}
		onchange={persist}
	/>

	<div class="drawer-content flex min-h-screen flex-col bg-base-200">
		<div class="navbar border-b border-base-300 bg-base-100 lg:hidden">
			<label
				for="app-drawer"
				class="drawer-button btn btn-square btn-ghost"
				aria-label="Open sidebar"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					class="size-5"
				>
					<path d="M4 6h16M4 12h16M4 18h16" />
				</svg>
			</label>
			<span class="ml-2 font-bold">Double Ledger</span>
		</div>

		<main class="flex grow flex-col p-4 lg:p-8">
			{@render children()}
		</main>
	</div>

	<div class="drawer-side z-40 is-drawer-close:overflow-visible">
		<label for="app-drawer" aria-label="Close sidebar" class="drawer-overlay"></label>
		<Sidebar
			ledgers={data.ledgers}
			user={data.user}
			{expanded}
			oncreate={() => modal?.open()}
			onledgercontextmenu={openMenu}
			ontoggle={toggle}
		/>
	</div>
</div>

<LedgerFormModal bind:this={modal} />

{#if menu}
	<ContextMenu x={menu.x} y={menu.y} onclose={() => (menu = null)}>
		<li>
			<button type="button" role="menuitem" onclick={editFromMenu}>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="size-4"
				>
					<path d="M12 20h9" />
					<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
				</svg>
				Edit
			</button>
		</li>
	</ContextMenu>
{/if}
