import { error, fail } from '@sveltejs/kit';
import { ServiceError } from '#lib/server/services/index.ts';

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const text = (data: FormData, key: string): string => {
	const value = data.get(key);
	return typeof value === 'string' ? value : '';
};

export const texts = (data: FormData, key: string): string[] =>
	data.getAll(key).map((value) => (typeof value === 'string' ? value : ''));

export const requireUser = (locals: App.Locals) => {
	if (!locals.user) error(401, 'Not signed in');
	return locals.user;
};

export const isUniqueViolation = (err: unknown, constraint: string): boolean => {
	for (let current = err; current instanceof Error; current = current.cause) {
		const pgError = current as Error & { code?: string; constraint_name?: string };
		if (pgError.code === '23505' && pgError.constraint_name === constraint) return true;
	}
	return false;
};

export const serviceFailure = <T extends object>(err: unknown, body: T) => {
	if (err instanceof ServiceError) return fail(err.status, { ...body, message: err.message });
	throw err;
};
