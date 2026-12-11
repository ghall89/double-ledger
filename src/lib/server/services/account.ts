import type { LedgerAccount, NewLedgerAccount } from '#lib/server/db/schema/index.ts';
import { LedgerAccountRepository, LedgerRepository } from '#lib/server/repositories/index.ts';
import { BaseService } from './base.ts';
import { ValidationError } from './errors.ts';

export type CreateAccountInput = Pick<
	NewLedgerAccount,
	'name' | 'type' | 'code' | 'description' | 'parentId'
>;
export type UpdateAccountInput = Partial<
	Pick<NewLedgerAccount, 'name' | 'code' | 'description' | 'parentId'>
>;

export type LedgerAccountWithBalance = LedgerAccount & { balance: string };

export class AccountService extends BaseService {
	private readonly ledgers = new LedgerRepository(this.db);
	private readonly accounts = new LedgerAccountRepository(this.db);

	async list(
		ownerId: string,
		ledgerId: string,
		options?: { includeArchived?: boolean }
	): Promise<LedgerAccount[]> {
		this.assertFound(await this.ledgers.findById(ownerId, ledgerId), 'Ledger');
		return this.accounts.listByLedger(ownerId, ledgerId, options);
	}

	async listWithBalances(
		ownerId: string,
		ledgerId: string,
		options?: { includeArchived?: boolean }
	): Promise<LedgerAccountWithBalance[]> {
		const accounts = await this.list(ownerId, ledgerId, options);
		const balances = await this.accounts.balancesByLedger(ownerId, ledgerId);
		return accounts.map((account) => ({ ...account, balance: balances.get(account.id) ?? '0' }));
	}

	async get(ownerId: string, id: string): Promise<LedgerAccount> {
		return this.assertFound(await this.accounts.findById(ownerId, id), 'Account');
	}

	async create(
		ownerId: string,
		ledgerId: string,
		input: CreateAccountInput
	): Promise<LedgerAccount> {
		this.assertFound(await this.ledgers.findById(ownerId, ledgerId), 'Ledger');
		if (input.parentId) await this.assertValidParent(ownerId, ledgerId, input.type, input.parentId);
		return this.accounts.insert({ ...input, ledgerId, ownerId });
	}

	async update(ownerId: string, id: string, input: UpdateAccountInput): Promise<LedgerAccount> {
		const account = await this.get(ownerId, id);
		if (input.parentId) {
			await this.assertValidParent(ownerId, account.ledgerId, account.type, input.parentId, id);
		}
		return this.assertFound(await this.accounts.update(ownerId, id, input), 'Account');
	}

	async archive(ownerId: string, id: string): Promise<LedgerAccount> {
		return this.assertFound(
			await this.accounts.update(ownerId, id, { archivedAt: new Date() }),
			'Account'
		);
	}

	async restore(ownerId: string, id: string): Promise<LedgerAccount> {
		return this.assertFound(
			await this.accounts.update(ownerId, id, { archivedAt: null }),
			'Account'
		);
	}

	private async assertValidParent(
		ownerId: string,
		ledgerId: string,
		type: LedgerAccount['type'],
		parentId: string,
		accountId?: string
	): Promise<void> {
		const parent = this.assertFound(
			await this.accounts.findById(ownerId, parentId),
			'Parent account'
		);
		if (parent.ledgerId !== ledgerId) {
			throw new ValidationError('Parent account belongs to a different ledger');
		}
		if (parent.type !== type) {
			throw new ValidationError('Parent account must have the same type');
		}
		if (!accountId) return;

		let current: LedgerAccount | undefined = parent;
		while (current) {
			if (current.id === accountId) {
				throw new ValidationError('An account cannot be nested under itself');
			}
			current = current.parentId
				? await this.accounts.findById(ownerId, current.parentId)
				: undefined;
		}
	}
}

export const accountService = new AccountService();
