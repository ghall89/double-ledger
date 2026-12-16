import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	accountService,
	journalService,
	ledgerService,
	NotFoundError,
	type PostEntryInput
} from '#lib/server/services/index.ts';
import {
	isUniqueViolation,
	requireUser,
	serviceFailure,
	text,
	texts,
	UUID_PATTERN
} from '#lib/server/forms.ts';
import { accountTypes, descendantIds, type AccountType } from '#lib/accounts.ts';
import type {
	AccountFormErrors,
	AccountFormFailure,
	AccountFormValues,
	AccountSummary,
	EntryFormErrors,
	EntryFormFailure,
	EntryFormValues,
	EntryLineFormValues,
	EntrySummary
} from '#lib/types.ts';

const MAX_NAME = 100;
const MAX_CODE = 20;
const MAX_DESCRIPTION = 500;

const readAccountForm = (data: FormData): AccountFormValues => ({
	name: text(data, 'name').trim(),
	code: text(data, 'code').trim(),
	type: text(data, 'type') as AccountType,
	parentId: text(data, 'parentId'),
	description: text(data, 'description').trim()
});

const validateAccount = (values: AccountFormValues, requireType: boolean): AccountFormErrors => {
	const errors: AccountFormErrors = {};
	if (!values.name) errors.name = 'Name is required';
	else if (values.name.length > MAX_NAME)
		errors.name = `Name must be at most ${MAX_NAME} characters`;
	if (values.code.length > MAX_CODE) errors.code = `Code must be at most ${MAX_CODE} characters`;
	if (requireType && !accountTypes.includes(values.type)) errors.type = 'Choose an account type';
	if (values.parentId && !UUID_PATTERN.test(values.parentId))
		errors.parentId = 'Choose a parent account';
	if (values.description.length > MAX_DESCRIPTION)
		errors.description = `Description must be at most ${MAX_DESCRIPTION} characters`;
	return errors;
};

const accountFailure = (status: number, body: AccountFormFailure) => fail(status, body);

const saveAccount = async (values: AccountFormValues, save: () => Promise<unknown>) => {
	try {
		await save();
	} catch (err) {
		if (isUniqueViolation(err, 'ledger_account_code_uq')) {
			return accountFailure(400, {
				values,
				errors: { code: 'Another account already uses this code' }
			});
		}
		return serviceFailure(err, { values, errors: {} });
	}
	return { saved: true };
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const AMOUNT_PATTERN = /^\d{1,15}(\.\d{1,4})?$/;
const MAX_REFERENCE = 50;
const MAX_MEMO = 200;
const MAX_LINES = 100;

const readEntryForm = (data: FormData): EntryFormValues => {
	const accountIds = texts(data, 'accountId');
	const debits = texts(data, 'debit');
	const credits = texts(data, 'credit');
	const memos = texts(data, 'memo');
	return {
		date: text(data, 'date').trim(),
		description: text(data, 'description').trim(),
		reference: text(data, 'reference').trim(),
		lines: accountIds.map((accountId, i) => ({
			accountId,
			debit: (debits[i] ?? '').trim(),
			credit: (credits[i] ?? '').trim(),
			memo: (memos[i] ?? '').trim()
		}))
	};
};

const validateLine = (line: EntryLineFormValues): string | undefined => {
	if (!UUID_PATTERN.test(line.accountId)) return 'Choose an account';
	if (line.debit && line.credit) return 'Enter a debit or a credit, not both';
	const amount = line.debit || line.credit;
	if (!amount) return 'Enter an amount';
	if (!AMOUNT_PATTERN.test(amount)) return 'Enter a valid amount';
	if (line.memo.length > MAX_MEMO) return `Memo must be at most ${MAX_MEMO} characters`;
	return undefined;
};

const validateEntry = (values: EntryFormValues): EntryFormErrors => {
	const errors: EntryFormErrors = {};
	if (!DATE_PATTERN.test(values.date) || Number.isNaN(Date.parse(values.date)))
		errors.date = 'Enter a valid date';
	if (!values.description) errors.description = 'Description is required';
	else if (values.description.length > MAX_DESCRIPTION)
		errors.description = `Description must be at most ${MAX_DESCRIPTION} characters`;
	if (values.reference.length > MAX_REFERENCE)
		errors.reference = `Reference must be at most ${MAX_REFERENCE} characters`;
	const lineErrors = values.lines.map(validateLine);
	if (lineErrors.some(Boolean)) errors.lines = lineErrors;
	return errors;
};

const toEntryInput = (values: EntryFormValues): PostEntryInput => ({
	date: values.date,
	description: values.description,
	reference: values.reference || null,
	lines: values.lines.map((line) => ({
		accountId: line.accountId,
		amount: line.debit || `-${line.credit}`,
		memo: line.memo || null
	}))
});

const entryFailure = (status: number, body: EntryFormFailure) => fail(status, body);

const tooManyLines = (values: EntryFormValues) =>
	values.lines.length > MAX_LINES
		? entryFailure(400, {
				values,
				errors: {},
				message: `An entry can have at most ${MAX_LINES} lines`
			})
		: undefined;

const saveEntry = async (values: EntryFormValues, save: () => Promise<{ id: string }>) => {
	try {
		const entry = await save();
		return { saved: true, entryId: entry.id };
	} catch (err) {
		return serviceFailure(err, { values, errors: {} });
	}
};

export const load: PageServerLoad = async ({ params, locals, url }) => {
	if (!locals.user || !UUID_PATTERN.test(params.id)) error(404, 'Ledger not found');
	const userId = locals.user.id;

	try {
		const { id, name, description, currency } = await ledgerService.get(userId, params.id);
		const accounts = await accountService.listWithBalances(userId, id, { includeArchived: true });

		const requested = url.searchParams.get('account');
		const selectedAccountId = accounts.some((account) => account.id === requested)
			? requested
			: null;

		const entries = await journalService.listWithLines(userId, id, {
			accountIds: selectedAccountId ? descendantIds(accounts, selectedAccountId) : undefined
		});

		return {
			ledger: { id, name, description, currency },
			accounts: accounts
				.map((account): AccountSummary => ({
					id: account.id,
					parentId: account.parentId,
					code: account.code,
					name: account.name,
					type: account.type,
					description: account.description,
					archived: account.archivedAt !== null,
					balance: account.balance
				}))
				.toSorted(
					(a, b) =>
						(a.code ?? '').localeCompare(b.code ?? '', undefined, { numeric: true }) ||
						a.name.localeCompare(b.name)
				),
			entries: entries.map((entry): EntrySummary => ({
				id: entry.id,
				date: entry.date,
				description: entry.description,
				reference: entry.reference,
				lines: entry.lines.map(({ id, accountId, amount, memo }) => ({
					id,
					accountId,
					amount,
					memo
				}))
			})),
			selectedAccountId,
			showArchived: url.searchParams.get('archived') === '1'
		};
	} catch (err) {
		if (err instanceof NotFoundError) error(404, 'Ledger not found');
		throw err;
	}
};

export const actions: Actions = {
	createAccount: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const values = readAccountForm(await request.formData());
		const errors = validateAccount(values, true);
		if (Object.keys(errors).length) return accountFailure(400, { values, errors });
		if (!UUID_PATTERN.test(params.id)) {
			return accountFailure(404, { values, errors: {}, message: 'Ledger not found' });
		}

		return saveAccount(values, () =>
			accountService.create(user.id, params.id, {
				name: values.name,
				code: values.code || null,
				type: values.type,
				parentId: values.parentId || null,
				description: values.description || null
			})
		);
	},

	updateAccount: async ({ request, locals }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		const id = text(data, 'id');
		const values = readAccountForm(data);
		const errors = validateAccount(values, false);
		if (Object.keys(errors).length) return accountFailure(400, { values, errors });
		if (!UUID_PATTERN.test(id)) {
			return accountFailure(404, { values, errors: {}, message: 'Account not found' });
		}

		return saveAccount(values, () =>
			accountService.update(user.id, id, {
				name: values.name,
				code: values.code || null,
				parentId: values.parentId || null,
				description: values.description || null
			})
		);
	},

	postEntry: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const values = readEntryForm(await request.formData());
		const linesFailure = tooManyLines(values);
		if (linesFailure) return linesFailure;
		const errors = validateEntry(values);
		if (Object.keys(errors).length) return entryFailure(400, { values, errors });
		if (!UUID_PATTERN.test(params.id)) {
			return entryFailure(404, { values, errors: {}, message: 'Ledger not found' });
		}

		return saveEntry(values, () => journalService.post(user.id, params.id, toEntryInput(values)));
	},

	editEntry: async ({ request, locals }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		const id = text(data, 'id');
		const values = readEntryForm(data);
		const linesFailure = tooManyLines(values);
		if (linesFailure) return linesFailure;
		const errors = validateEntry(values);
		if (Object.keys(errors).length) return entryFailure(400, { values, errors });
		if (!UUID_PATTERN.test(id)) {
			return entryFailure(404, { values, errors: {}, message: 'Journal entry not found' });
		}

		return saveEntry(values, () => journalService.amend(user.id, id, toEntryInput(values)));
	}
};
