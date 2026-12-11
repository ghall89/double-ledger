<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let tab = $derived(form?.tab ?? 'login');
	let errors = $derived<Record<string, string | undefined>>(form?.errors ?? {});
	let pending = $state(false);

	let signupPassword = $state('');
	let signupConfirm = $state('');
	let confirmInput = $state<HTMLInputElement>();

	$effect(() => {
		confirmInput?.setCustomValidity(
			signupConfirm && signupConfirm !== signupPassword ? "Passwords don't match" : ''
		);
	});

	const submit: SubmitFunction = () => {
		pending = true;
		return async ({ update }) => {
			await update({ reset: false });
			pending = false;
		};
	};
</script>

<svelte:head>
	<title>{tab === 'login' ? 'Log in' : 'Sign up'}</title>
</svelte:head>

{#snippet error(field: string)}
	{#if errors[field]}
		<p class="text-sm text-error">{errors[field]}</p>
	{/if}
{/snippet}

{#snippet formMessage(forTab: string)}
	{#if form?.message && form.tab === forTab}
		<div role="alert" class="alert alert-soft alert-error">{form.message}</div>
	{/if}
{/snippet}

{#snippet submitButton(label: string)}
	<button class="btn mt-2 w-full btn-primary" disabled={pending}>
		{#if pending}<span class="loading loading-spinner"></span>{/if}
		{label}
	</button>
{/snippet}

<div class="card w-full max-w-sm bg-base-100 shadow">
	<div class="card-body">
		<div role="tablist" class="tabs-border tabs">
			<input
				type="radio"
				name="auth_tabs"
				class="tab flex-1"
				aria-label="Log in"
				checked={tab === 'login'}
			/>
			<div class="tab-content pt-4">
				<form method="post" action="?/login" use:enhance={submit} class="flex flex-col gap-1">
					<fieldset class="fieldset">
						<label class="label" for="login-email">Email</label>
						<input
							id="login-email"
							name="email"
							type="email"
							autocomplete="email"
							required
							value={form?.tab === 'login' ? form.values.email : ''}
							class={[
								'validator input w-full',
								form?.tab === 'login' && errors.email && 'input-error'
							]}
						/>
						<p class="validator-hint hidden">Enter a valid email address</p>
						{#if form?.tab === 'login'}{@render error('email')}{/if}
					</fieldset>

					<fieldset class="fieldset">
						<label class="label" for="login-password">Password</label>
						<input
							id="login-password"
							name="password"
							type="password"
							autocomplete="current-password"
							required
							class={[
								'validator input w-full',
								form?.tab === 'login' && errors.password && 'input-error'
							]}
						/>
						<p class="validator-hint hidden">Password is required</p>
						{#if form?.tab === 'login'}{@render error('password')}{/if}
					</fieldset>

					{@render formMessage('login')}
					{@render submitButton('Log in')}
				</form>
			</div>

			<input
				type="radio"
				name="auth_tabs"
				class="tab flex-1"
				aria-label="Sign up"
				checked={tab === 'signup'}
			/>
			<div class="tab-content pt-4">
				<form method="post" action="?/signup" use:enhance={submit} class="flex flex-col gap-1">
					<fieldset class="fieldset">
						<label class="label" for="signup-name">Name</label>
						<input
							id="signup-name"
							name="name"
							autocomplete="name"
							required
							value={form?.tab === 'signup' ? (form.values.name ?? '') : ''}
							class={[
								'validator input w-full',
								form?.tab === 'signup' && errors.name && 'input-error'
							]}
						/>
						<p class="validator-hint hidden">Name is required</p>
						{#if form?.tab === 'signup'}{@render error('name')}{/if}
					</fieldset>

					<fieldset class="fieldset">
						<label class="label" for="signup-email">Email</label>
						<input
							id="signup-email"
							name="email"
							type="email"
							autocomplete="email"
							required
							value={form?.tab === 'signup' ? form.values.email : ''}
							class={[
								'validator input w-full',
								form?.tab === 'signup' && errors.email && 'input-error'
							]}
						/>
						<p class="validator-hint hidden">Enter a valid email address</p>
						{#if form?.tab === 'signup'}{@render error('email')}{/if}
					</fieldset>

					<fieldset class="fieldset">
						<label class="label" for="signup-password">Password</label>
						<input
							id="signup-password"
							name="password"
							type="password"
							autocomplete="new-password"
							required
							minlength="8"
							maxlength="128"
							bind:value={signupPassword}
							class={[
								'validator input w-full',
								form?.tab === 'signup' && errors.password && 'input-error'
							]}
						/>
						<p class="validator-hint hidden">Password must be at least 8 characters</p>
						{#if form?.tab === 'signup'}{@render error('password')}{/if}
					</fieldset>

					<fieldset class="fieldset">
						<label class="label" for="signup-confirm">Confirm password</label>
						<input
							id="signup-confirm"
							name="confirm"
							type="password"
							autocomplete="new-password"
							required
							bind:this={confirmInput}
							bind:value={signupConfirm}
							class={[
								'validator input w-full',
								form?.tab === 'signup' && errors.confirm && 'input-error'
							]}
						/>
						<p class="validator-hint hidden">Passwords don't match</p>
						{#if form?.tab === 'signup'}{@render error('confirm')}{/if}
					</fieldset>

					{@render formMessage('signup')}
					{@render submitButton('Create account')}
				</form>
			</div>
		</div>
	</div>
</div>
