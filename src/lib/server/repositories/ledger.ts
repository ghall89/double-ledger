import { isNull } from 'drizzle-orm';
import type { Executor } from '#lib/server/db/index.ts';
import { ledger, type Ledger } from '#lib/server/db/schema/index.ts';
import { BaseRepository } from './base.ts';

export class LedgerRepository extends BaseRepository<typeof ledger> {
	constructor(db?: Executor) {
		super(ledger, db);
	}

	listByOwner(ownerId: string, { includeArchived = false } = {}): Promise<Ledger[]> {
		return this.findMany(ownerId, includeArchived ? undefined : isNull(ledger.archivedAt));
	}
}
