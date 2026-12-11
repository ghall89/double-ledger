<script lang="ts">
	import { formatDate } from '#lib/dates.ts';
	import { formatUnits, toUnits } from '#lib/money.ts';
	import type { AccountSummary, EntrySummary } from '#lib/types.ts';

	type Props = {
		entry: EntrySummary;
		accounts: AccountSummary[];
		currency: string;
		onedit: (entry: EntrySummary) => void;
	};

	let { entry, accounts, currency, onedit }: Props = $props();

	const byId = $derived(new Map(accounts.map((a) => [a.id, a])));

	const lines = $derived(
		entry.lines.map((line) => ({
			...line,
			units: toUnits(line.amount),
			account: byId.get(line.accountId)
		}))
	);

	const total = $derived(
		lines.reduce((sum, line) => (line.units > 0n ? sum + line.units : sum), 0n)
	);
</script>

<div class="flex items-start gap-3 border-b border-base-300 px-4 py-3">
	<div class="min-w-0 grow">
		<h2 class="text-lg font-semibold">{entry.description}</h2>
		<p class="text-sm text-base-content/60">
			{formatDate(entry.date, 'long')}
			{#if entry.reference}
				<span class="ml-1 badge badge-ghost badge-sm">{entry.reference}</span>
			{/if}
		</p>
	</div>
	<button type="button" class="btn btn-sm" onclick={() => onedit(entry)}>Edit</button>
</div>

<div class="overflow-x-auto">
	<table class="table table-sm">
		<thead>
			<tr>
				<th>Account</th>
				<th class="text-right">Debit</th>
				<th class="text-right">Credit</th>
			</tr>
		</thead>
		<tbody>
			{#each lines as line (line.id)}
				<tr>
					<td class={[line.units < 0n && 'pl-8']}>
						<div class="flex items-baseline gap-2">
							{#if line.account?.code}
								<span class="text-xs text-base-content/60">{line.account.code}</span>
							{/if}
							<span class="font-medium">{line.account?.name ?? 'Unknown account'}</span>
						</div>
						{#if line.memo}
							<div class="text-xs text-base-content/60">{line.memo}</div>
						{/if}
					</td>
					<td class="text-right align-top tabular-nums">
						{line.units > 0n ? formatUnits(line.units, currency) : ''}
					</td>
					<td class="text-right align-top tabular-nums">
						{line.units < 0n ? formatUnits(-line.units, currency) : ''}
					</td>
				</tr>
			{/each}
		</tbody>
		<tfoot>
			<tr>
				<td>Total</td>
				<td class="text-right tabular-nums">{formatUnits(total, currency)}</td>
				<td class="text-right tabular-nums">{formatUnits(total, currency)}</td>
			</tr>
		</tfoot>
	</table>
</div>
