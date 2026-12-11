export const accountTypes = ['asset', 'liability', 'equity', 'income', 'expense'] as const;
export type AccountType = (typeof accountTypes)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
	asset: 'Assets',
	liability: 'Liabilities',
	equity: 'Equity',
	income: 'Income',
	expense: 'Expenses'
};

export const isDebitNormal = (type: AccountType): boolean => type === 'asset' || type === 'expense';

export const toNormalUnits = (units: bigint, type: AccountType): bigint =>
	isDebitNormal(type) ? units : -units;

export const registerQuery = (
	accountId: string | null,
	showArchived: boolean
): `?${string}` | '' => {
	const params = [
		accountId && `account=${encodeURIComponent(accountId)}`,
		showArchived && 'archived=1'
	].filter(Boolean);
	return params.length ? `?${params.join('&')}` : '';
};

export const descendantIds = <T extends { id: string; parentId: string | null }>(
	accounts: T[],
	id: string
): string[] => {
	const ids = [id];
	for (let i = 0; i < ids.length; i++) {
		for (const account of accounts) {
			if (account.parentId === ids[i]) ids.push(account.id);
		}
	}
	return ids;
};
