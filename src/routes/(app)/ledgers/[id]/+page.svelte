<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import ContextMenu from '#lib/components/ContextMenu.svelte';
	import AccountFormModal from '#lib/components/ledger/AccountFormModal.svelte';
	import AccountTree from '#lib/components/ledger/AccountTree.svelte';
	import EntryDetail from '#lib/components/ledger/EntryDetail.svelte';
	import EntryList from '#lib/components/ledger/EntryList.svelte';
	import JournalEntryModal from '#lib/components/ledger/JournalEntryModal.svelte';
	import {
		ACCOUNT_TYPE_LABELS,
		accountTypes,
		descendantIds,
		registerQuery
	} from '#lib/accounts.ts';
	import type {
		AccountModalHandle,
		AccountSummary,
		EntryModalHandle,
		EntrySummary
	} from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const threeColumns = new MediaQuery('min-width: 1280px');

	let accountModal = $state<AccountModalHandle>();
	let entryModal = $state<EntryModalHandle>();
	let detailPanel = $state<HTMLElement>();
	let menu = $state<{ x: number; y: number; account: AccountSummary } | null>(null);
	let selectedEntryId = $state<string | null>(null);

	const selectedEntry = $derived(
		data.entries.find((entry) => entry.id === selectedEntryId) ?? data.entries[0] ?? null
	);

	const selectEntry = async (entry: EntrySummary) => {
		selectedEntryId = entry.id;
		if (threeColumns.current) return;
		await tick();
		detailPanel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
	};

	const openMenu = (event: MouseEvent, account: AccountSummary) => {
		event.preventDefault();
		menu = { x: event.clientX, y: event.clientY, account };
	};

	const fromMenu = (action: (account: AccountSummary) => void) => {
		const account = menu?.account;
		menu = null;
		if (account) action(account);
	};

	const selectedAccount = $derived(
		data.accounts.find((account) => account.id === data.selectedAccountId) ?? null
	);

	const register = $derived(
		selectedAccount
			? { account: selectedAccount, ids: descendantIds(data.accounts, selectedAccount.id) }
			: null
	);

	const visibleAccounts = $derived(
		data.showArchived ? data.accounts : data.accounts.filter((account) => !account.archived)
	);

	const navigate = (accountId: string | null, showArchived = data.showArchived) =>
		goto(
			resolve(`/(app)/ledgers/[id]${registerQuery(accountId, showArchived)}`, {
				id: data.ledger.id
			}),
			{ replaceState: true }
		);
</script>

<svelte:head>
	<title>{data.ledger.name}</title>
</svelte:head>

<header class="flex flex-wrap items-center gap-3">
	<h1 class="text-2xl font-bold">{data.ledger.name}</h1>
	<span class="badge badge-outline">{data.ledger.currency}</span>
	<div class="ml-auto flex gap-2">
		<button type="button" class="btn btn-sm" onclick={() => accountModal?.open()}>
			New account
		</button>
		<button
			type="button"
			class="btn btn-primary btn-sm"
			disabled={!data.accounts.some((account) => !account.archived)}
			onclick={() =>
				entryModal?.open(undefined, { accountId: data.selectedAccountId ?? undefined })}
		>
			New entry
		</button>
	</div>
</header>
{#if data.ledger.description}
	<p class="mt-1 text-base-content/70">{data.ledger.description}</p>
{/if}

<div
	class="mt-6 grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)_minmax(0,1.2fr)]"
>
	<aside
		class="card hidden max-h-[calc(100dvh-2rem)] overflow-y-auto border border-base-300 bg-base-100 lg:sticky lg:top-4 lg:row-span-2 lg:flex xl:row-span-1"
	>
		<div class="flex items-center justify-between border-b border-base-300 px-4 py-3">
			<h2 class="font-semibold">Accounts</h2>
			{#if data.accounts.some((account) => account.archived)}
				<label class="label text-xs">
					<input
						type="checkbox"
						class="toggle toggle-xs"
						checked={data.showArchived}
						onchange={(event) => navigate(data.selectedAccountId, event.currentTarget.checked)}
					/>
					Archived
				</label>
			{/if}
		</div>
		{#if data.accounts.length}
			<AccountTree
				accounts={data.accounts}
				currency={data.ledger.currency}
				selectedId={data.selectedAccountId}
				ledgerId={data.ledger.id}
				showArchived={data.showArchived}
				onaccountcontextmenu={openMenu}
			/>
		{:else}
			<div class="p-4 text-sm text-base-content/60">
				<p>No accounts yet.</p>
				<button type="button" class="btn mt-3 btn-sm" onclick={() => accountModal?.open()}>
					Add your first account
				</button>
			</div>
		{/if}
	</aside>

	<select
		class="select w-full lg:hidden"
		aria-label="Account"
		value={data.selectedAccountId ?? ''}
		onchange={(event) => navigate(event.currentTarget.value || null)}
	>
		<option value="">All entries</option>
		{#each accountTypes as type (type)}
			{@const group = visibleAccounts.filter((account) => account.type === type)}
			{#if group.length}
				<optgroup label={ACCOUNT_TYPE_LABELS[type]}>
					{#each group as account (account.id)}
						<option value={account.id}>
							{account.code ? `${account.code} ` : ''}{account.name}
						</option>
					{/each}
				</optgroup>
			{/if}
		{/each}
	</select>

	<section class="card min-w-0 border border-base-300 bg-base-100 lg:col-start-2">
		<div class="flex items-center gap-2 border-b border-base-300 px-4 py-3">
			<h2 class="min-w-0 grow truncate font-semibold">
				{selectedAccount ? selectedAccount.name : 'All entries'}
			</h2>
			{#if selectedAccount}
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => accountModal?.open(selectedAccount)}
				>
					Edit account
				</button>
			{/if}
		</div>
		<EntryList
			entries={data.entries}
			accounts={data.accounts}
			currency={data.ledger.currency}
			{register}
			selectedId={selectedEntry?.id ?? null}
			onselect={selectEntry}
		/>
	</section>

	{#if selectedEntry}
		<section
			bind:this={detailPanel}
			class="card max-h-[calc(100dvh-2rem)] min-w-0 scroll-mt-4 overflow-y-auto border border-base-300 bg-base-100 lg:col-start-2 xl:sticky xl:top-4 xl:col-start-3 xl:row-start-1"
		>
			<EntryDetail
				entry={selectedEntry}
				accounts={data.accounts}
				currency={data.ledger.currency}
				onedit={(entry: EntrySummary) => entryModal?.open(entry)}
			/>
		</section>
	{/if}
</div>

<AccountFormModal bind:this={accountModal} accounts={data.accounts} />
<JournalEntryModal
	bind:this={entryModal}
	accounts={data.accounts}
	currency={data.ledger.currency}
	onsaved={(entryId: string) => (selectedEntryId = entryId)}
/>

{#if menu}
	<ContextMenu x={menu.x} y={menu.y} onclose={() => (menu = null)}>
		<li>
			<button type="button" role="menuitem" onclick={() => fromMenu((a) => accountModal?.open(a))}>
				Edit
			</button>
		</li>
		<li>
			<button
				type="button"
				role="menuitem"
				onclick={() =>
					fromMenu((a) => accountModal?.open(undefined, { type: a.type, parentId: a.id }))}
			>
				Add sub-account
			</button>
		</li>
	</ContextMenu>
{/if}
