<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import {
		ACCOUNT_TYPE_LABELS,
		accountTypes,
		descendantIds,
		type AccountType
	} from '#lib/accounts.ts';
	import type {
		AccountFormErrors,
		AccountFormFailure,
		AccountFormValues,
		AccountSummary
	} from '#lib/types.ts';

	type Props = {
		accounts: AccountSummary[];
	};

	let { accounts }: Props = $props();

	let dialog = $state<HTMLDialogElement>();
	let nameInput = $state<HTMLInputElement>();
	let editing = $state<AccountSummary | null>(null);
	let values = $state<AccountFormValues>({
		name: '',
		code: '',
		type: 'asset',
		parentId: '',
		description: ''
	});
	let errors = $state<AccountFormErrors>({});
	let message = $state<string>();
	let pending = $state(false);

	const excluded = $derived(new Set(editing ? descendantIds(accounts, editing.id) : []));
	const parentOptions = $derived(
		accounts.filter((a) => a.type === values.type && !a.archived && !excluded.has(a.id))
	);

	export function open(
		account?: AccountSummary,
		defaults?: { type?: AccountType; parentId?: string }
	) {
		editing = account ?? null;
		values = {
			name: account?.name ?? '',
			code: account?.code ?? '',
			type: account?.type ?? defaults?.type ?? 'asset',
			parentId: account?.parentId ?? defaults?.parentId ?? '',
			description: account?.description ?? ''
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
				const data = result.data as AccountFormFailure | undefined;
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

{#snippet error(field: keyof AccountFormErrors)}
	{#if errors[field]}
		<p class="text-sm text-error">{errors[field]}</p>
	{/if}
{/snippet}

<dialog bind:this={dialog} class="modal" aria-labelledby="account-modal-title">
	<div class="modal-box">
		<h3 id="account-modal-title" class="text-lg font-bold">
			{editing ? 'Edit account' : 'New account'}
		</h3>

		<form
			method="post"
			action={editing ? '?/updateAccount' : '?/createAccount'}
			use:enhance={submit}
			class="mt-4 flex flex-col gap-1"
		>
			{#if editing}
				<input type="hidden" name="id" value={editing.id} />
			{/if}

			<div class="grid gap-x-3 sm:grid-cols-[1fr_8rem]">
				<fieldset class="fieldset">
					<label class="label" for="account-name">Name</label>
					<input
						id="account-name"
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
					<label class="label" for="account-code">
						Code <span class="text-base-content/60">(optional)</span>
					</label>
					<input
						id="account-code"
						name="code"
						maxlength="20"
						autocomplete="off"
						bind:value={values.code}
						class={['input w-full', errors.code && 'input-error']}
					/>
					{@render error('code')}
				</fieldset>
			</div>

			<div class="grid gap-x-3 sm:grid-cols-2">
				<fieldset class="fieldset">
					<label class="label" for="account-type">Type</label>
					<select
						id="account-type"
						name="type"
						disabled={!!editing}
						bind:value={values.type}
						onchange={() => (values.parentId = '')}
						class={['select w-full', errors.type && 'select-error']}
					>
						{#each accountTypes as type (type)}
							<option value={type}>{ACCOUNT_TYPE_LABELS[type]}</option>
						{/each}
					</select>
					{@render error('type')}
				</fieldset>

				<fieldset class="fieldset">
					<label class="label" for="account-parent">Parent</label>
					<select
						id="account-parent"
						name="parentId"
						bind:value={values.parentId}
						class={['select w-full', errors.parentId && 'select-error']}
					>
						<option value="">None</option>
						{#each parentOptions as account (account.id)}
							<option value={account.id}>
								{account.code ? `${account.code} ` : ''}{account.name}
							</option>
						{/each}
					</select>
					{@render error('parentId')}
				</fieldset>
			</div>

			<fieldset class="fieldset">
				<label class="label" for="account-description">
					Description <span class="text-base-content/60">(optional)</span>
				</label>
				<textarea
					id="account-description"
					name="description"
					rows="2"
					maxlength="500"
					bind:value={values.description}
					class={['textarea w-full', errors.description && 'textarea-error']}></textarea>
				{@render error('description')}
			</fieldset>

			{#if message}
				<div role="alert" class="alert alert-soft alert-error">{message}</div>
			{/if}

			<div class="modal-action">
				<button type="button" class="btn btn-ghost" onclick={close}>Cancel</button>
				<button class="btn btn-primary" disabled={pending}>
					{#if pending}<span class="loading loading-spinner"></span>{/if}
					{editing ? 'Save' : 'Create account'}
				</button>
			</div>
		</form>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>close</button>
	</form>
</dialog>
