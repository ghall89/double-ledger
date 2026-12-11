<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { CURRENCIES, DEFAULT_CURRENCY } from '#lib/currencies.ts';
	import type {
		LedgerFormErrors,
		LedgerFormFailure,
		LedgerFormValues,
		LedgerSummary
	} from '#lib/types.ts';

	let dialog = $state<HTMLDialogElement>();
	let nameInput = $state<HTMLInputElement>();
	let editing = $state<LedgerSummary | null>(null);
	let values = $state<LedgerFormValues>({ name: '', description: '', currency: DEFAULT_CURRENCY });
	let errors = $state<LedgerFormErrors>({});
	let message = $state<string>();
	let pending = $state(false);

	export function open(ledger?: LedgerSummary) {
		editing = ledger ?? null;
		values = {
			name: ledger?.name ?? '',
			description: ledger?.description ?? '',
			currency: ledger?.currency ?? DEFAULT_CURRENCY
		};
		errors = {};
		message = undefined;
		dialog?.showModal();
		nameInput?.focus();
	}

	const close = () => dialog?.close();

	const submit: SubmitFunction = () => {
		pending = true;
		errors = {};
		message = undefined;
		return async ({ result, update }) => {
			pending = false;
			if (result.type === 'failure') {
				const data = result.data as LedgerFormFailure | undefined;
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
		};
	};
</script>

{#snippet error(field: keyof LedgerFormErrors)}
	{#if errors[field]}
		<p class="text-sm text-error">{errors[field]}</p>
	{/if}
{/snippet}

<dialog bind:this={dialog} class="modal" aria-labelledby="ledger-modal-title">
	<div class="modal-box">
		<h3 id="ledger-modal-title" class="text-lg font-bold">
			{editing ? 'Edit ledger' : 'New ledger'}
		</h3>

		<form
			method="post"
			action={editing ? '/ledgers?/update' : '/ledgers?/create'}
			use:enhance={submit}
			class="mt-4 flex flex-col gap-1"
		>
			{#if editing}
				<input type="hidden" name="id" value={editing.id} />
			{/if}

			<fieldset class="fieldset">
				<label class="label" for="ledger-name">Name</label>
				<input
					id="ledger-name"
					name="name"
					required
					maxlength="100"
					autocomplete="off"
					bind:this={nameInput}
					bind:value={values.name}
					class={['input w-full', errors.name && 'input-error']}
				/>
				{@render error('name')}
			</fieldset>

			<fieldset class="fieldset">
				<label class="label" for="ledger-description">
					Description <span class="text-base-content/60">(optional)</span>
				</label>
				<textarea
					id="ledger-description"
					name="description"
					rows="3"
					maxlength="500"
					bind:value={values.description}
					class={['textarea w-full', errors.description && 'textarea-error']}></textarea>
				{@render error('description')}
			</fieldset>

			<fieldset class="fieldset">
				<label class="label" for="ledger-currency">Currency</label>
				<select
					id="ledger-currency"
					name="currency"
					bind:value={values.currency}
					class={['select w-full', errors.currency && 'select-error']}
				>
					{#each CURRENCIES as code (code)}
						<option value={code}>{code}</option>
					{/each}
				</select>
				{@render error('currency')}
			</fieldset>

			{#if message}
				<div role="alert" class="alert alert-soft alert-error">{message}</div>
			{/if}

			<div class="modal-action">
				<button type="button" class="btn btn-ghost" onclick={close}>Cancel</button>
				<button class="btn btn-primary" disabled={pending}>
					{#if pending}<span class="loading loading-spinner"></span>{/if}
					{editing ? 'Save' : 'Create ledger'}
				</button>
			</div>
		</form>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>close</button>
	</form>
</dialog>
