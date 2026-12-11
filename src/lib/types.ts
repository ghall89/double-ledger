export type LedgerSummary = {
	id: string;
	name: string;
	description: string | null;
	currency: string;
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
