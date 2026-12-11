<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LedgerSummary } from '#lib/types.ts';

	type Props = {
		ledgers: LedgerSummary[];
		user: { name: string; email: string };
		expanded: boolean;
		oncreate: () => void;
		onledgercontextmenu: (event: MouseEvent, ledger: LedgerSummary) => void;
		ontoggle: () => void;
	};

	let { ledgers, user, expanded, oncreate, onledgercontextmenu, ontoggle }: Props = $props();
</script>

<div
	class="flex min-h-full flex-col border-r border-base-300 bg-base-100 is-drawer-close:w-14 is-drawer-open:w-64"
>
	<div class="flex items-center gap-2 p-2 is-drawer-close:justify-center">
		<span class="grow truncate pl-2 font-bold is-drawer-close:hidden">Double Ledger</span>
		<div
			class="is-drawer-close:tooltip is-drawer-close:tooltip-right"
			data-tip={expanded ? 'Collapse' : 'Expand'}
		>
			<button
				type="button"
				class="btn btn-square btn-ghost btn-sm"
				aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
				onclick={ontoggle}
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="size-5"
				>
					<rect x="3" y="4" width="18" height="16" rx="2" />
					<path d="M9 4v16" />
				</svg>
			</button>
		</div>
	</div>

	<ul class="menu w-full grow gap-1">
		{#each ledgers as ledger (ledger.id)}
			<li>
				<a
					href={resolve('/(app)/ledgers/[id]', { id: ledger.id })}
					class={[
						'is-drawer-close:tooltip is-drawer-close:tooltip-right',
						page.params.id === ledger.id && 'menu-active'
					]}
					data-tip={ledger.name}
					aria-current={page.params.id === ledger.id ? 'page' : undefined}
					oncontextmenu={(event) => onledgercontextmenu(event, ledger)}
				>
					<span
						class="flex size-5 shrink-0 items-center justify-center rounded bg-base-300 text-xs font-semibold text-base-content"
					>
						{ledger.name.charAt(0).toUpperCase()}
					</span>
					<span class="truncate is-drawer-close:hidden">{ledger.name}</span>
				</a>
			</li>
		{:else}
			<li class="is-drawer-close:hidden">
				<span class="pointer-events-none text-base-content/60">No ledgers yet</span>
			</li>
		{/each}

		<li>
			<button
				type="button"
				class="is-drawer-close:tooltip is-drawer-close:tooltip-right"
				data-tip="New ledger"
				onclick={oncreate}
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
					<path d="M12 5v14M5 12h14" />
				</svg>
				<span class="is-drawer-close:hidden">New ledger</span>
			</button>
		</li>
	</ul>

	<div class="flex items-center gap-2 border-t border-base-300 p-2 is-drawer-close:justify-center">
		<div class="min-w-0 grow pl-2 is-drawer-close:hidden">
			<p class="truncate text-sm font-semibold">{user.name}</p>
			<p class="truncate text-xs text-base-content/60">{user.email}</p>
		</div>
		<form method="post" action="/?/logout" use:enhance>
			<div class="is-drawer-close:tooltip is-drawer-close:tooltip-right" data-tip="Log out">
				<button class="btn btn-square btn-ghost btn-sm" aria-label="Log out">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						class="size-5"
					>
						<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
						<path d="M10 17l-5-5 5-5M5 12h11" />
					</svg>
				</button>
			</div>
		</form>
	</div>
</div>
