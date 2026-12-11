<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { ACCOUNT_TYPE_LABELS, accountTypes } from '#lib/accounts.ts';
	import { formatUnits, toPlainAmount, toUnits } from '#lib/money.ts';
	import type {
		AccountSummary,
		EntryFormErrors,
		EntryFormFailure,
		EntryFormValues,
		EntryLineFormValues,
		EntrySummary
	} from '#lib/types.ts';

	type Props = {
		accounts: AccountSummary[];
		currency: string;
		onsaved?: (entryId: string) => void;
	};

	let { accounts, currency, onsaved }: Props = $props();

	const blankLine = (accountId = ''): EntryLineFormValues => ({
		accountId,
		debit: '',
		credit: '',
		memo: ''
	});

	const today = () => {
		const now = new Date();
		const offset = now.getTimezoneOffset() * 60_000;
		return new Date(now.getTime() - offset).toISOString().slice(0, 10);
	};

	let dialog = $state<HTMLDialogElement>();
	let editing = $state<EntrySummary | null>(null);
	let values = $state<EntryFormValues>({
		date: '',
		description: '',
		reference: '',
		lines: []
	});
	let errors = $state<EntryFormErrors>({});
	let message = $state<string>();
	let pending = $state(false);

	const postable = $derived(accounts.filter((account) => !account.archived));

	const totals = $derived(
		values.lines.reduce(
			(sum, line) => ({
				debit: sum.debit + toUnits(line.debit),
				credit: sum.credit + toUnits(line.credit)
			}),
			{ debit: 0n, credit: 0n }
		)
	);
	const difference = $derived(totals.debit - totals.credit);
	const balanced = $derived(totals.debit > 0n && difference === 0n);

	export function open(entry?: EntrySummary, defaults?: { accountId?: string }) {
		editing = entry ?? null;
		values = entry
			? {
					date: entry.date,
					description: entry.description,
					reference: entry.reference ?? '',
					lines: entry.lines.map((line) => {
						const units = toUnits(line.amount);
						return {
							accountId: line.accountId,
							debit: units > 0n ? toPlainAmount(units) : '',
							credit: units < 0n ? toPlainAmount(-units) : '',
							memo: line.memo ?? ''
						};
					})
				}
			: {
					date: today(),
					description: '',
					reference: '',
					lines: [blankLine(defaults?.accountId), blankLine()]
				};
		errors = {};
		message = undefined;
		dialog?.showModal();
	}

	const close = () => dialog?.close();

	const addLine = () => {
		const line = blankLine();
		if (difference > 0n) line.credit = toPlainAmount(difference);
		if (difference < 0n) line.debit = toPlainAmount(-difference);
		values.lines.push(line);
	};

	const removeLine = (index: number) => {
		values.lines.splice(index, 1);
		errors.lines?.splice(index, 1);
	};

	const submit: SubmitFunction = () => {
		pending = true;
		errors = {};
		message = undefined;
		return async ({ result, update }) => {
			pending = false;
			if (result.type === 'failure') {
				const data = result.data as EntryFormFailure | undefined;
				errors = data?.errors ?? {};
				message = data?.message;
				return;
			}
			if (result.type === 'error') {
				message = 'Something went wrong, try again';
				return;
			}
			close();
			await update({ reset: false });
			if (result.type === 'success' && typeof result.data?.entryId === 'string') {
				onsaved?.(result.data.entryId);
			}
		};
	};
</script>

{#snippet error(text: string | undefined)}
	{#if text}
		<p class="text-sm text-error">{text}</p>
	{/if}
{/snippet}

<dialog bind:this={dialog} class="modal" aria-labelledby="entry-modal-title">
	<div class="modal-box max-w-4xl">
		<h3 id="entry-modal-title" class="text-lg font-bold">
			{editing ? 'Edit entry' : 'New entry'}
		</h3>
		{#if editing}
			<p class="mt-1 text-sm text-base-content/60">
				Saving keeps the original as a voided record and posts this as its replacement.
			</p>
		{/if}

		<form
			method="post"
			action={editing ? '?/editEntry' : '?/postEntry'}
			use:enhance={submit}
			class="mt-4 flex flex-col gap-3"
		>
			{#if editing}
				<input type="hidden" name="id" value={editing.id} />
			{/if}

			<div class="grid gap-x-3 sm:grid-cols-[10rem_1fr_10rem]">
				<fieldset class="fieldset">
					<label class="label" for="entry-date">Date</label>
					<input
						id="entry-date"
						name="date"
						type="date"
						required
						bind:value={values.date}
						class={['input w-full', errors.date && 'input-error']}
					/>
					{@render error(errors.date)}
				</fieldset>

				<fieldset class="fieldset">
					<label class="label" for="entry-description">Description</label>
					<input
						id="entry-description"
						name="description"
						required
						maxlength="500"
						autocomplete="off"
						bind:value={values.description}
						class={['input w-full', errors.description && 'input-error']}
					/>
					{@render error(errors.description)}
				</fieldset>

				<fieldset class="fieldset">
					<label class="label" for="entry-reference">
						Reference <span class="text-base-content/60">(optional)</span>
					</label>
					<input
						id="entry-reference"
						name="reference"
						maxlength="50"
						autocomplete="off"
						bind:value={values.reference}
						class={['input w-full', errors.reference && 'input-error']}
					/>
					{@render error(errors.reference)}
				</fieldset>
			</div>

			<div class="overflow-x-auto">
				<table class="table table-sm">
					<thead>
						<tr>
							<th class="min-w-48">Account</th>
							<th class="min-w-32">Memo</th>
							<th class="w-32 text-right">Debit</th>
							<th class="w-32 text-right">Credit</th>
							<th class="w-8"><span class="sr-only">Remove</span></th>
						</tr>
					</thead>
					<tbody>
						{#each values.lines as line, index (line)}
							<tr class="border-0">
								<td>
									<select
										name="accountId"
										aria-label="Account"
										required
										bind:value={line.accountId}
										class={['select w-full select-sm', errors.lines?.[index] && 'select-error']}
									>
										<option value="" disabled>Choose an account</option>
										{#each accountTypes as type (type)}
											{@const group = postable.filter((account) => account.type === type)}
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
									{@render error(errors.lines?.[index])}
								</td>
								<td>
									<input
										name="memo"
										aria-label="Memo"
										maxlength="200"
										autocomplete="off"
										bind:value={line.memo}
										class="input w-full input-sm"
									/>
								</td>
								<td>
									<input
										name="debit"
										aria-label="Debit"
										inputmode="decimal"
										autocomplete="off"
										bind:value={line.debit}
										oninput={() => line.debit && (line.credit = '')}
										class="input w-full text-right tabular-nums input-sm"
									/>
								</td>
								<td>
									<input
										name="credit"
										aria-label="Credit"
										inputmode="decimal"
										autocomplete="off"
										bind:value={line.credit}
										oninput={() => line.credit && (line.debit = '')}
										class="input w-full text-right tabular-nums input-sm"
									/>
								</td>
								<td>
									<button
										type="button"
										class="btn btn-square btn-ghost btn-xs"
										aria-label="Remove line"
										disabled={values.lines.length <= 2}
										onclick={() => removeLine(index)}
									>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											stroke-width="2"
											stroke-linecap="round"
											class="size-4"
										>
											<path d="M6 6l12 12M18 6L6 18" />
										</svg>
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<td>
								<button type="button" class="btn btn-ghost btn-sm" onclick={addLine}>
									Add line
								</button>
							</td>
							<td class="text-right">
								{#if difference !== 0n}
									<span class="badge badge-soft badge-warning">
										Off by {formatUnits(difference < 0n ? -difference : difference, currency)}
									</span>
								{:else if balanced}
									<span class="badge badge-soft badge-success">Balanced</span>
								{/if}
							</td>
							<td class="text-right tabular-nums">{formatUnits(totals.debit, currency)}</td>
							<td class="text-right tabular-nums">{formatUnits(totals.credit, currency)}</td>
							<td></td>
						</tr>
					</tfoot>
				</table>
			</div>

			{#if message}
				<div role="alert" class="alert alert-soft alert-error">{message}</div>
			{/if}

			<div class="modal-action">
				<button type="button" class="btn btn-ghost" onclick={close}>Cancel</button>
				<button class="btn btn-primary" disabled={pending || !balanced}>
					{#if pending}<span class="loading loading-spinner"></span>{/if}
					{editing ? 'Save changes' : 'Post entry'}
				</button>
			</div>
		</form>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>close</button>
	</form>
</dialog>
