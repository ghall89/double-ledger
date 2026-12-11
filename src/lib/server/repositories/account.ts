import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { Executor } from '#lib/server/db/index.ts';
import {
	journalEntry,
	journalLine,
	ledgerAccount,
	type LedgerAccount
} from '#lib/server/db/schema/index.ts';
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

	async balancesByLedger(ownerId: string, ledgerId: string): Promise<Map<string, string>> {
		const rows = await this.db
			.select({
				accountId: journalLine.accountId,
				balance: sql<string>`sum(${journalLine.amount})`
			})
			.from(journalLine)
			.innerJoin(ledgerAccount, eq(journalLine.accountId, ledgerAccount.id))
			.innerJoin(journalEntry, eq(journalLine.entryId, journalEntry.id))
			.where(
				this.ownedBy(ownerId, eq(ledgerAccount.ledgerId, ledgerId), isNull(journalEntry.voidedAt))
			)
			.groupBy(journalLine.accountId);
		return new Map(rows.map((row) => [row.accountId, row.balance]));
	}
}
