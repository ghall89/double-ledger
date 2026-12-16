import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import type { Actions, PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.ts';
import { consumeAll, reset, type Limit } from '#lib/server/rate-limit.ts';

type Tab = 'login' | 'signup';
type Field = 'name' | 'email' | 'password' | 'confirm';
type Errors = Partial<Record<Field, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const LOGIN_PER_IP: Limit = { max: 20, windowMs: FIFTEEN_MINUTES };
const LOGIN_PER_EMAIL: Limit = { max: 5, windowMs: FIFTEEN_MINUTES };
const SIGNUP_PER_IP: Limit = { max: 5, windowMs: 60 * 60 * 1000 };

const tooManyAttempts = (retryAfter: number) =>
	`Too many attempts, try again in ${Math.ceil(retryAfter / 60)} minute${retryAfter > 60 ? 's' : ''}`;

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
	login: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const email = text(data, 'email').trim();
		const password = text(data, 'password');
		const values = { email };

		const errors = validateCredentials(email, password);
		if (Object.keys(errors).length) return failure('login', values, errors);

		const emailKey = `login:email:${email.toLowerCase()}`;
		const retryAfter = consumeAll([
			[`login:ip:${getClientAddress()}`, LOGIN_PER_IP],
			[emailKey, LOGIN_PER_EMAIL]
		]);
		if (retryAfter) return failure('login', values, {}, tooManyAttempts(retryAfter), 429);

		try {
			await auth.api.signInEmail({ body: { email, password }, headers: request.headers });
		} catch (error) {
			if (error instanceof APIError) {
				return failure('login', values, {}, 'Incorrect email or password');
			}
			console.error(error);
			return failure('login', values, {}, 'Something went wrong, try again', 500);
		}

		reset(emailKey);
		redirect(303, '/');
	},

	signup: async ({ request, getClientAddress }) => {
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

		const retryAfter = consumeAll([[`signup:ip:${getClientAddress()}`, SIGNUP_PER_IP]]);
		if (retryAfter) return failure('signup', values, {}, tooManyAttempts(retryAfter), 429);

		try {
			await auth.api.signUpEmail({ body: { name, email, password }, headers: request.headers });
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
