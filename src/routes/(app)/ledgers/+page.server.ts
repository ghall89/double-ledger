import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { ledgerService, NotFoundError } from '#lib/server/services/index.ts';
import { DEFAULT_CURRENCY, isCurrency } from '#lib/currencies.ts';
import type { LedgerFormErrors, LedgerFormFailure, LedgerFormValues } from '#lib/types.ts';
import { UUID_PATTERN } from '#lib/server/forms.ts';

const MAX_NAME = 100;
const MAX_DESCRIPTION = 500;

const text = (data: FormData, key: string): string => {
	const value = data.get(key);
	return typeof value === 'string' ? value : '';
};

const readForm = (data: FormData): LedgerFormValues => ({
	name: text(data, 'name').trim(),
	description: text(data, 'description').trim(),
	currency: text(data, 'currency').trim().toUpperCase() || DEFAULT_CURRENCY
});

const validate = ({ name, description, currency }: LedgerFormValues): LedgerFormErrors => {
	const errors: LedgerFormErrors = {};
	if (!name) errors.name = 'Name is required';
	else if (name.length > MAX_NAME) errors.name = `Name must be at most ${MAX_NAME} characters`;
	if (description.length > MAX_DESCRIPTION)
		errors.description = `Description must be at most ${MAX_DESCRIPTION} characters`;
	if (!isCurrency(currency)) errors.currency = 'Choose a supported currency';
	return errors;
};

const failure = (status: number, body: LedgerFormFailure) => fail(status, body);

const toInput = (values: LedgerFormValues) => ({
	name: values.name,
	description: values.description || null,
	currency: values.currency
});

const requireUser = (locals: App.Locals) => {
	if (!locals.user) error(401, 'Not signed in');
	return locals.user;
};

export const load: PageServerLoad = () => {
	redirect(303, '/');
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const user = requireUser(locals);
		const values = readForm(await request.formData());

		const errors = validate(values);
		if (Object.keys(errors).length) return failure(400, { values, errors });

		const created = await ledgerService.create(user.id, toInput(values));
		redirect(303, `/ledgers/${created.id}`);
	},

	update: async ({ request, locals }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		const id = text(data, 'id');
		const values = readForm(data);

		const errors = validate(values);
		if (Object.keys(errors).length) return failure(400, { values, errors });
		if (!UUID_PATTERN.test(id)) {
			return failure(404, { values, errors: {}, message: 'Ledger not found' });
		}

		try {
			await ledgerService.update(user.id, id, toInput(values));
		} catch (err) {
			if (err instanceof NotFoundError) {
				return failure(404, { values, errors: {}, message: 'Ledger not found' });
			}
			throw err;
		}

		return { updated: true };
	}
};
