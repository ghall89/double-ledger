import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import type { Actions, PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.ts';

type Tab = 'login' | 'signup';
type Field = 'name' | 'email' | 'password' | 'confirm';
type Errors = Partial<Record<Field, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

const text = (data: FormData, key: string): string => {
	const value = data.get(key);
	return typeof value === 'string' ? value : '';
};

const validateCredentials = (email: string, password: string): Errors => {
	const errors: Errors = {};
	if (!email) errors.email = 'Email is required';
	else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address';
	if (!password) errors.password = 'Password is required';
	else if (password.length < MIN_PASSWORD)
		errors.password = `Password must be at least ${MIN_PASSWORD} characters`;
	else if (password.length > MAX_PASSWORD)
		errors.password = `Password must be at most ${MAX_PASSWORD} characters`;
	return errors;
};

const failure = (
	tab: Tab,
	values: { email: string; name?: string },
	errors: Errors = {},
	message?: string,
	status = 400
) => fail(status, { tab, values, errors, message });

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) {
		redirect(303, '/');
	}
};

export const actions: Actions = {
	login: async ({ request }) => {
		const data = await request.formData();
		const email = text(data, 'email').trim();
		const password = text(data, 'password');
		const values = { email };

		const errors = validateCredentials(email, password);
		if (Object.keys(errors).length) return failure('login', values, errors);

		try {
			await auth.api.signInEmail({ body: { email, password } });
		} catch (error) {
			if (error instanceof APIError) {
				return failure('login', values, {}, 'Incorrect email or password');
			}
			console.error(error);
			return failure('login', values, {}, 'Something went wrong, try again', 500);
		}

		redirect(303, '/');
	},

	signup: async ({ request }) => {
		const data = await request.formData();
		const name = text(data, 'name').trim();
		const email = text(data, 'email').trim();
		const password = text(data, 'password');
		const confirm = text(data, 'confirm');
		const values = { email, name };

		const errors = validateCredentials(email, password);
		if (!name) errors.name = 'Name is required';
		if (!errors.password && password !== confirm) errors.confirm = "Passwords don't match";
		if (Object.keys(errors).length) return failure('signup', values, errors);

		try {
			await auth.api.signUpEmail({ body: { name, email, password } });
		} catch (error) {
			if (error instanceof APIError) {
				if (String(error.body?.code ?? '').startsWith('USER_ALREADY_EXISTS')) {
					return failure('signup', values, {
						email: 'An account with this email already exists'
					});
				}
				return failure('signup', values, {}, error.message || 'Sign up failed');
			}
			console.error(error);
			return failure('signup', values, {}, 'Something went wrong, try again', 500);
		}

		redirect(303, '/');
	}
};
