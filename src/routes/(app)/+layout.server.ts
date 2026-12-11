import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { ledgerService } from '#lib/server/services/index.ts';
import type { LedgerSummary } from '#lib/types.ts';

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	const ledgers = await ledgerService.list(locals.user.id);

	return {
		user: { name: locals.user.name, email: locals.user.email },
		ledgers: ledgers
			.toSorted((a, b) => a.name.localeCompare(b.name))
			.map(({ id, name, description, currency }): LedgerSummary => ({
				id,
				name,
				description,
				currency
			})),
		sidebarCollapsed: cookies.get('sidebar') === 'collapsed'
	};
};
