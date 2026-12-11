import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { Executor } from '#lib/server/db/index.ts';
import {
	journalEntry,
	journalLine,
	type JournalEntry,
	type JournalLine
} from '#lib/server/db/schema/index.ts';
import { BaseRepository } from './base.ts';

export type JournalEntryWithLines = JournalEntry & { lines: JournalLine[] };

export class JournalEntryRepository extends BaseRepository<typeof journalEntry> {
	constructor(db?: Executor) {
		super(journalEntry, db);
	}

	listByLedger(ownerId: string, ledgerId: string): Promise<JournalEntry[]> {
		return this.db
			.select()
			.from(journalEntry)
			.where(
				this.ownedBy(ownerId, eq(journalEntry.ledgerId, ledgerId), isNull(journalEntry.voidedAt))
			)
			.orderBy(desc(journalEntry.date), desc(journalEntry.createdAt));
	}

	listWithLines(
		ownerId: string,
		ledgerId: string,
		{ accountIds, includeVoided = false }: { accountIds?: string[]; includeVoided?: boolean } = {}
	): Promise<JournalEntryWithLines[]> {
		const withAccount = accountIds?.length
			? inArray(
					journalEntry.id,
					this.db
						.select({ entryId: journalLine.entryId })
						.from(journalLine)
						.where(
							and(eq(journalLine.ownerId, ownerId), inArray(journalLine.accountId, accountIds))
						)
				)
			: undefined;

		return this.db.query.journalEntry.findMany({
			where: this.ownedBy(
				ownerId,
				eq(journalEntry.ledgerId, ledgerId),
				includeVoided ? undefined : isNull(journalEntry.voidedAt),
				withAccount
			),
			orderBy: [desc(journalEntry.date), desc(journalEntry.createdAt)],
			with: { lines: { orderBy: [asc(journalLine.position)] } }
		});
	}

	findWithLines(ownerId: string, id: string): Promise<JournalEntryWithLines | undefined> {
		return this.db.query.journalEntry.findFirst({
			where: and(eq(journalEntry.id, id), eq(journalEntry.ownerId, ownerId)),
			with: { lines: { orderBy: [asc(journalLine.position)] } }
		});
	}

	async markVoided(ownerId: string, id: string): Promise<JournalEntry | undefined> {
		const [row] = await this.db
			.update(journalEntry)
			.set({ voidedAt: new Date() })
			.where(this.ownedBy(ownerId, eq(journalEntry.id, id), isNull(journalEntry.voidedAt)))
			.returning();
		return row;
	}
}

export class JournalLineRepository extends BaseRepository<typeof journalLine> {
	constructor(db?: Executor) {
		super(journalLine, db);
	}
}
