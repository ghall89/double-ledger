import type { AccountType } from './accounts.ts';

export type LedgerSummary = {
	id: string;
	name: string;
	description: string | null;
	currency: string;
};

export type AccountSummary = {
	id: string;
	parentId: string | null;
	code: string | null;
	name: string;
	type: AccountType;
	description: string | null;
	archived: boolean;
	balance: string;
};

export type EntryLineSummary = {
	id: string;
	accountId: string;
	amount: string;
	memo: string | null;
};

export type EntrySummary = {
	id: string;
	date: string;
	description: string;
	reference: string | null;
	lines: EntryLineSummary[];
};

export type AccountFormValues = {
	name: string;
	code: string;
	type: AccountType;
	parentId: string;
	description: string;
};

export type AccountModalHandle = {
	open: (account?: AccountSummary, defaults?: { type?: AccountType; parentId?: string }) => void;
};

export type AccountFormErrors = Partial<Record<keyof AccountFormValues, string>>;

export type AccountFormFailure = {
	values: AccountFormValues;
	errors: AccountFormErrors;
	message?: string;
};

export type EntryLineFormValues = {
	accountId: string;
	debit: string;
	credit: string;
	memo: string;
};

export type EntryFormValues = {
	date: string;
	description: string;
	reference: string;
	lines: EntryLineFormValues[];
};

export type EntryFormErrors = {
	date?: string;
	description?: string;
	reference?: string;
	lines?: (string | undefined)[];
};

export type EntryFormFailure = {
	values: EntryFormValues;
	errors: EntryFormErrors;
	message?: string;
};

export type EntryModalHandle = {
	open: (entry?: EntrySummary, defaults?: { accountId?: string }) => void;
};

export type LedgerFormValues = {
	name: string;
	description: string;
	currency: string;
};

export type LedgerFormErrors = Partial<Record<keyof LedgerFormValues, string>>;

export type LedgerFormFailure = {
	values: LedgerFormValues;
	errors: LedgerFormErrors;
	message?: string;
};
