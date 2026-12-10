import type { Ledger, NewLedger } from '#lib/server/db/schema/index.ts';
import { LedgerRepository } from '#lib/server/repositories/index.ts';
import { BaseService } from './base.ts';
import { NotFoundError } from './errors.ts';

export type CreateLedgerInput = Pick<NewLedger, 'name' | 'description' | 'currency'>;
export type UpdateLedgerInput = Partial<CreateLedgerInput>;

export class LedgerService extends BaseService {
	private readonly ledgers = new LedgerRepository(this.db);

	list(ownerId: string, options?: { includeArchived?: boolean }): Promise<Ledger[]> {
		return this.ledgers.listByOwner(ownerId, options);
	}

	async get(ownerId: string, id: string): Promise<Ledger> {
		return this.assertFound(await this.ledgers.findById(ownerId, id), 'Ledger');
	}

	create(ownerId: string, input: CreateLedgerInput): Promise<Ledger> {
		return this.ledgers.insert({ ...input, ownerId });
	}

	async update(ownerId: string, id: string, input: UpdateLedgerInput): Promise<Ledger> {
		return this.assertFound(await this.ledgers.update(ownerId, id, input), 'Ledger');
	}

	async archive(ownerId: string, id: string): Promise<Ledger> {
		return this.assertFound(
			await this.ledgers.update(ownerId, id, { archivedAt: new Date() }),
			'Ledger'
		);
	}

	async restore(ownerId: string, id: string): Promise<Ledger> {
		return this.assertFound(await this.ledgers.update(ownerId, id, { archivedAt: null }), 'Ledger');
	}

	async delete(ownerId: string, id: string): Promise<void> {
		if (!(await this.ledgers.delete(ownerId, id))) throw new NotFoundError('Ledger');
	}
}

export const ledgerService = new LedgerService();
