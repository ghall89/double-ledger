<script lang="ts">
	import { toNormalUnits } from '#lib/accounts.ts';
	import { formatDate } from '#lib/dates.ts';
	import { formatUnits, toUnits } from '#lib/money.ts';
	import type { AccountSummary, EntrySummary } from '#lib/types.ts';

	type Props = {
		entries: EntrySummary[];
		accounts: AccountSummary[];
		currency: string;
		register: { account: AccountSummary; ids: string[] } | null;
		selectedId: string | null;
		onselect: (entry: EntrySummary) => void;
	};

	let { entries, accounts, currency, register, selectedId, onselect }: Props = $props();

	const names = $derived(new Map(accounts.map((a) => [a.id, a.name])));

	const counterpart = (entry: EntrySummary, exclude: Set<string>) => {
		const others = [
			...new Set(entry.lines.filter((l) => !exclude.has(l.accountId)).map((l) => l.accountId))
		];
		if (others.length === 0) return null;
		if (others.length > 1) return 'Split';
		return names.get(others[0]) ?? 'Unknown account';
	};

	const rows = $derived.by(() => {
		if (!register) {
			return entries.map((entry) => ({
				entry,
				amount: entry.lines.reduce((sum, line) => {
					const units = toUnits(line.amount);
					return units > 0n ? sum + units : sum;
				}, 0n),
				detail: counterpart(entry, new Set()),
				balance: null
			}));
		}
		const ids = new Set(register.ids);
		let running = 0n;
		return entries
			.toReversed()
			.map((entry) => {
				const units = entry.lines
					.filter((line) => ids.has(line.accountId))
					.reduce((sum, line) => sum + toUnits(line.amount), 0n);
				const amount = toNormalUnits(units, register.account.type);
				running += amount;
				return { entry, amount, detail: counterpart(entry, ids), balance: running };
			})
			.toReversed();
	});
</script>

{#if entries.length === 0}
	<div class="flex grow flex-col items-center justify-center p-10 text-center">
		<p class="font-semibold">No entries yet</p>
		<p class="text-sm text-base-content/60">
			{register
				? `Nothing has been posted to ${register.account.name}.`
				: 'Journal entries for this ledger will show up here.'}
		</p>
	</div>
{:else}
	<ul class="menu w-full gap-0.5">
		{#each rows as row (row.entry.id)}
			<li>
				<button
					type="button"
					class={[
						'grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5',
						selectedId === row.entry.id && 'menu-active'
					]}
					aria-current={selectedId === row.entry.id ? 'true' : undefined}
					onclick={() => onselect(row.entry)}
				>
					<span class="truncate font-medium">{row.entry.description}</span>
					<span class={['text-right tabular-nums', register && row.amount < 0n && 'text-error']}>
						{formatUnits(row.amount, currency)}
					</span>
					<span class="truncate text-xs opacity-60">
						{formatDate(row.entry.date, 'short')}
						{#if row.detail}· {row.detail}{/if}
						{#if row.entry.reference}· {row.entry.reference}{/if}
					</span>
					{#if row.balance !== null}
						<span class="text-right text-xs tabular-nums opacity-60">
							{formatUnits(row.balance, currency)}
						</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>
{/if}
