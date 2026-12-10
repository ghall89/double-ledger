import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { Executor } from '#lib/server/db/index.ts';
import { ledgerAccount, type LedgerAccount } from '#lib/server/db/schema/index.ts';
import { BaseRepository } from './base.ts';

export class LedgerAccountRepository extends BaseRepository<typeof ledgerAccount> {
	constructor(db?: Executor) {
		super(ledgerAccount, db);
	}

	listByLedger(
		ownerId: string,
		ledgerId: string,
		{ includeArchived = false } = {}
	): Promise<LedgerAccount[]> {
		return this.findMany(
			ownerId,
			and(
				eq(ledgerAccount.ledgerId, ledgerId),
				includeArchived ? undefined : isNull(ledgerAccount.archivedAt)
			)
		);
	}

	findManyInLedger(ownerId: string, ledgerId: string, ids: string[]): Promise<LedgerAccount[]> {
		if (ids.length === 0) return Promise.resolve([]);
		return this.findMany(
			ownerId,
			and(eq(ledgerAccount.ledgerId, ledgerId), inArray(ledgerAccount.id, ids))
		);
	}
}
