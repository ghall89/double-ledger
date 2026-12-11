import { relations, sql } from 'drizzle-orm';
import {
	type AnyPgColumn,
	check,
	date,
	foreignKey,
	index,
	integer,
	numeric,
	pgEnum,
	pgTable,
	text,
	timestamp,
	unique,
	uuid
} from 'drizzle-orm/pg-core';
import { accountTypes, type AccountType } from '../../../accounts';
import { user } from './auth';

const timestamps = {
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull()
};

export { accountTypes, type AccountType };

export const accountType = pgEnum('account_type', accountTypes);

export const ledger = pgTable(
	'ledger',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		ownerId: text('owner_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		currency: text('currency').notNull().default('USD'),
		archivedAt: timestamp('archived_at', { withTimezone: true }),
		...timestamps
	},
	(t) => [
		unique('ledger_id_owner_uq').on(t.id, t.ownerId),
		index('ledger_owner_id_idx').on(t.ownerId)
	]
);

export const ledgerAccount = pgTable(
	'ledger_account',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		ledgerId: uuid('ledger_id').notNull(),
		ownerId: text('owner_id').notNull(),
		parentId: uuid('parent_id'),
		code: text('code'),
		name: text('name').notNull(),
		type: accountType('type').notNull(),
		description: text('description'),
		archivedAt: timestamp('archived_at', { withTimezone: true }),
		...timestamps
	},
	(t) => [
		unique('ledger_account_id_ledger_uq').on(t.id, t.ledgerId),
		unique('ledger_account_id_owner_uq').on(t.id, t.ownerId),
		unique('ledger_account_code_uq').on(t.ledgerId, t.code),
		foreignKey({
			name: 'ledger_account_ledger_fk',
			columns: [t.ledgerId, t.ownerId],
			foreignColumns: [ledger.id, ledger.ownerId]
		}).onDelete('cascade'),
		foreignKey({
			name: 'ledger_account_parent_fk',
			columns: [t.parentId, t.ledgerId],
			foreignColumns: [t.id, t.ledgerId]
		}).onDelete('no action'),
		index('ledger_account_ledger_id_idx').on(t.ledgerId),
		index('ledger_account_parent_id_idx').on(t.parentId)
	]
);

export const journalEntry = pgTable(
	'journal_entry',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		ledgerId: uuid('ledger_id').notNull(),
		ownerId: text('owner_id').notNull(),
		date: date('date', { mode: 'string' }).notNull(),
		description: text('description').notNull(),
		reference: text('reference'),
		createdById: text('created_by_id').references(() => user.id, { onDelete: 'set null' }),
		replacesId: uuid('replaces_id').references((): AnyPgColumn => journalEntry.id, {
			onDelete: 'set null'
		}),
		voidedAt: timestamp('voided_at', { withTimezone: true }),
		...timestamps
	},
	(t) => [
		unique('journal_entry_id_owner_uq').on(t.id, t.ownerId),
		index('journal_entry_replaces_id_idx').on(t.replacesId),
		foreignKey({
			name: 'journal_entry_ledger_fk',
			columns: [t.ledgerId, t.ownerId],
			foreignColumns: [ledger.id, ledger.ownerId]
		}).onDelete('cascade'),
		index('journal_entry_ledger_date_idx').on(t.ledgerId, t.date)
	]
);

export const journalLine = pgTable(
	'journal_line',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		entryId: uuid('entry_id').notNull(),
		accountId: uuid('account_id').notNull(),
		ownerId: text('owner_id').notNull(),
		amount: numeric('amount', { precision: 19, scale: 4 }).notNull(),
		memo: text('memo'),
		position: integer('position').notNull().default(0)
	},
	(t) => [
		foreignKey({
			name: 'journal_line_entry_fk',
			columns: [t.entryId, t.ownerId],
			foreignColumns: [journalEntry.id, journalEntry.ownerId]
		}).onDelete('cascade'),
		foreignKey({
			name: 'journal_line_account_fk',
			columns: [t.accountId, t.ownerId],
			foreignColumns: [ledgerAccount.id, ledgerAccount.ownerId]
		}).onDelete('no action'),
		check('journal_line_amount_nonzero_chk', sql`${t.amount} <> 0`),
		index('journal_line_entry_id_idx').on(t.entryId),
		index('journal_line_account_id_idx').on(t.accountId)
	]
);

export const ledgerRelations = relations(ledger, ({ one, many }) => ({
	owner: one(user, { fields: [ledger.ownerId], references: [user.id] }),
	accounts: many(ledgerAccount),
	entries: many(journalEntry)
}));

export const ledgerAccountRelations = relations(ledgerAccount, ({ one, many }) => ({
	ledger: one(ledger, { fields: [ledgerAccount.ledgerId], references: [ledger.id] }),
	parent: one(ledgerAccount, {
		fields: [ledgerAccount.parentId],
		references: [ledgerAccount.id],
		relationName: 'account_parent'
	}),
	children: many(ledgerAccount, { relationName: 'account_parent' }),
	lines: many(journalLine)
}));

export const journalEntryRelations = relations(journalEntry, ({ one, many }) => ({
	ledger: one(ledger, { fields: [journalEntry.ledgerId], references: [ledger.id] }),
	createdBy: one(user, { fields: [journalEntry.createdById], references: [user.id] }),
	lines: many(journalLine)
}));

export const journalLineRelations = relations(journalLine, ({ one }) => ({
	entry: one(journalEntry, { fields: [journalLine.entryId], references: [journalEntry.id] }),
	account: one(ledgerAccount, { fields: [journalLine.accountId], references: [ledgerAccount.id] })
}));

export type Ledger = typeof ledger.$inferSelect;
export type NewLedger = typeof ledger.$inferInsert;
export type LedgerAccount = typeof ledgerAccount.$inferSelect;
export type NewLedgerAccount = typeof ledgerAccount.$inferInsert;
export type JournalEntry = typeof journalEntry.$inferSelect;
export type NewJournalEntry = typeof journalEntry.$inferInsert;
export type JournalLine = typeof journalLine.$inferSelect;
export type NewJournalLine = typeof journalLine.$inferInsert;
