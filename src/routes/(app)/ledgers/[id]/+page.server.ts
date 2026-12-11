import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { ledgerService, NotFoundError } from '#lib/server/services/index.ts';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.user || !UUID_PATTERN.test(params.id)) error(404, 'Ledger not found');

	try {
		const { id, name, description, currency } = await ledgerService.get(locals.user.id, params.id);
		return { ledger: { id, name, description, currency } };
	} catch (err) {
		if (err instanceof NotFoundError) error(404, 'Ledger not found');
		throw err;
	}
};
