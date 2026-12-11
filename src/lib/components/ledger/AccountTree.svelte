<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		ACCOUNT_TYPE_LABELS,
		accountTypes,
		registerQuery,
		toNormalUnits
	} from '#lib/accounts.ts';
	import { formatUnits, toUnits } from '#lib/money.ts';
	import type { AccountSummary } from '#lib/types.ts';

	type Props = {
		ledgerId: string;
		accounts: AccountSummary[];
		currency: string;
		selectedId: string | null;
		showArchived: boolean;
		onaccountcontextmenu: (event: MouseEvent, account: AccountSummary) => void;
	};

	let { ledgerId, accounts, currency, selectedId, showArchived, onaccountcontextmenu }: Props =
		$props();

	const visible = $derived(showArchived ? accounts : accounts.filter((a) => !a.archived));
	const visibleIds = $derived(new Set(visible.map((a) => a.id)));

	const children = $derived(
		Map.groupBy(
			visible.filter((a) => a.parentId && visibleIds.has(a.parentId)),
			(a) => a.parentId ?? ''
		)
	);

	const rolledUp = $derived.by(() => {
		const byParent = Map.groupBy(accounts, (a) => a.parentId);
		const total = (account: AccountSummary): bigint =>
			(byParent.get(account.id) ?? []).reduce(
				(sum, child) => sum + total(child),
				toUnits(account.balance)
			);
		return new Map(accounts.map((account) => [account.id, total(account)]));
	});

	const groups = $derived(
		accountTypes.map((type) => ({
			type,
			roots: visible.filter((a) => a.type === type && (!a.parentId || !visibleIds.has(a.parentId))),
			subtotal: toNormalUnits(
				accounts.filter((a) => a.type === type).reduce((sum, a) => sum + toUnits(a.balance), 0n),
				type
			)
		}))
	);
</script>

{#snippet node(account: AccountSummary)}
	<li>
		<a
			href={resolve(`/(app)/ledgers/[id]${registerQuery(account.id, showArchived)}`, {
				id: ledgerId
			})}
			class={[selectedId === account.id && 'menu-active', account.archived && 'opacity-50']}
			aria-current={selectedId === account.id ? 'page' : undefined}
			oncontextmenu={(event) => onaccountcontextmenu(event, account)}
		>
			<span class="min-w-0 grow truncate">
				{#if account.code}<span class="text-base-content/60">{account.code}</span>{/if}
				{account.name}
			</span>
			<span class="tabular-nums">
				{formatUnits(toNormalUnits(rolledUp.get(account.id) ?? 0n, account.type), currency)}
			</span>
		</a>
		{#if children.get(account.id)?.length}
			<ul>
				{#each children.get(account.id) ?? [] as child (child.id)}
					{@render node(child)}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<ul class="menu w-full menu-sm">
	<li>
		<a
			href={resolve(`/(app)/ledgers/[id]${registerQuery(null, showArchived)}`, { id: ledgerId })}
			class={[!selectedId && 'menu-active']}
			aria-current={!selectedId ? 'page' : undefined}
		>
			All entries
		</a>
	</li>
	{#each groups as group (group.type)}
		{#if group.roots.length}
			<li class="mt-2 flex-row justify-between menu-title">
				<span>{ACCOUNT_TYPE_LABELS[group.type]}</span>
				<span class="tabular-nums">{formatUnits(group.subtotal, currency)}</span>
			</li>
			{#each group.roots as account (account.id)}
				{@render node(account)}
			{/each}
		{/if}
	{/each}
</ul>
