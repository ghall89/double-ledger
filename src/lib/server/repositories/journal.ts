import { and, asc, desc, eq } from 'drizzle-orm';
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
			.where(this.ownedBy(ownerId, eq(journalEntry.ledgerId, ledgerId)))
			.orderBy(desc(journalEntry.date), desc(journalEntry.createdAt));
	}

	findWithLines(ownerId: string, id: string): Promise<JournalEntryWithLines | undefined> {
		return this.db.query.journalEntry.findFirst({
			where: and(eq(journalEntry.id, id), eq(journalEntry.ownerId, ownerId)),
			with: { lines: { orderBy: [asc(journalLine.position)] } }
		});
	}
}

export class JournalLineRepository extends BaseRepository<typeof journalLine> {
	constructor(db?: Executor) {
		super(journalLine, db);
	}
}
