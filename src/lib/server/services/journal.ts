import type { Transaction } from '#lib/server/db/index.ts';
import type { JournalEntry, NewJournalEntry } from '#lib/server/db/schema/index.ts';
import {
	JournalEntryRepository,
	JournalLineRepository,
	LedgerAccountRepository,
	LedgerRepository,
	type JournalEntryWithLines
} from '#lib/server/repositories/index.ts';
import { BaseService } from './base.ts';
import { ValidationError } from './errors.ts';

export type JournalLineInput = {
	accountId: string;
	amount: string;
	memo?: string | null;
};

export type PostEntryInput = Pick<NewJournalEntry, 'date' | 'description' | 'reference'> & {
	lines: JournalLineInput[];
};

const AMOUNT_SCALE = 4;
const AMOUNT_PATTERN = /^-?\d{1,15}(\.\d{1,4})?$/;

export function toMinorUnits(amount: string): bigint {
	if (!AMOUNT_PATTERN.test(amount)) throw new ValidationError(`Invalid amount: ${amount}`);
	const negative = amount.startsWith('-');
	const [whole, fraction = ''] = amount.replace('-', '').split('.');
	const units = BigInt(whole + fraction.padEnd(AMOUNT_SCALE, '0'));
	return negative ? -units : units;
}

export class JournalService extends BaseService {
	private readonly ledgers = new LedgerRepository(this.db);
	private readonly entries = new JournalEntryRepository(this.db);

	async list(ownerId: string, ledgerId: string): Promise<JournalEntry[]> {
		this.assertFound(await this.ledgers.findById(ownerId, ledgerId), 'Ledger');
		return this.entries.listByLedger(ownerId, ledgerId);
	}

	async listWithLines(
		ownerId: string,
		ledgerId: string,
		options?: { accountIds?: string[]; includeVoided?: boolean }
	): Promise<JournalEntryWithLines[]> {
		this.assertFound(await this.ledgers.findById(ownerId, ledgerId), 'Ledger');
		return this.entries.listWithLines(ownerId, ledgerId, options);
	}

	async get(ownerId: string, id: string): Promise<JournalEntryWithLines> {
		return this.assertFound(await this.entries.findWithLines(ownerId, id), 'Journal entry');
	}

	async post(
		ownerId: string,
		ledgerId: string,
		input: PostEntryInput
	): Promise<JournalEntryWithLines> {
		this.assertBalanced(input.lines);
		return this.transaction(async (tx) => {
			await this.assertPostable(tx, ownerId, ledgerId, input.lines);
			return this.insertEntry(tx, ownerId, ledgerId, input);
		});
	}

	async amend(ownerId: string, id: string, input: PostEntryInput): Promise<JournalEntryWithLines> {
		this.assertBalanced(input.lines);
		return this.transaction(async (tx) => {
			const entries = new JournalEntryRepository(tx);
			const original = this.assertFound(await entries.findById(ownerId, id), 'Journal entry');
			if (original.voidedAt) throw new ValidationError('Journal entry is already voided');

			await this.assertPostable(tx, ownerId, original.ledgerId, input.lines);
			await entries.markVoided(ownerId, id);
			return this.insertEntry(tx, ownerId, original.ledgerId, input, id);
		});
	}

	async void(ownerId: string, id: string): Promise<JournalEntry> {
		const entry = this.assertFound(await this.entries.findById(ownerId, id), 'Journal entry');
		if (entry.voidedAt) throw new ValidationError('Journal entry is already voided');
		return this.assertFound(await this.entries.markVoided(ownerId, id), 'Journal entry');
	}

	private async assertPostable(
		tx: Transaction,
		ownerId: string,
		ledgerId: string,
		lines: JournalLineInput[]
	): Promise<void> {
		const ledgerRow = this.assertFound(
			await new LedgerRepository(tx).findById(ownerId, ledgerId),
			'Ledger'
		);
		if (ledgerRow.archivedAt) throw new ValidationError('Ledger is archived');

		const accountIds = [...new Set(lines.map((line) => line.accountId))];
		const accounts = await new LedgerAccountRepository(tx).findManyInLedger(
			ownerId,
			ledgerId,
			accountIds
		);
		if (accounts.length !== accountIds.length) {
			throw new ValidationError('Every line must use an account in this ledger');
		}
		if (accounts.some((account) => account.archivedAt)) {
			throw new ValidationError('Cannot post to an archived account');
		}
	}

	private async insertEntry(
		tx: Transaction,
		ownerId: string,
		ledgerId: string,
		input: PostEntryInput,
		replacesId?: string
	): Promise<JournalEntryWithLines> {
		const { lines, ...entry } = input;
		const created = await new JournalEntryRepository(tx).insert({
			...entry,
			ledgerId,
			ownerId,
			createdById: ownerId,
			replacesId: replacesId ?? null
		});
		const createdLines = await new JournalLineRepository(tx).insertMany(
			lines.map((line, position) => ({
				entryId: created.id,
				accountId: line.accountId,
				amount: line.amount,
				memo: line.memo ?? null,
				ownerId,
				position
			}))
		);
		return { ...created, lines: createdLines };
	}

	private assertBalanced(lines: JournalLineInput[]): void {
		if (lines.length < 2) throw new ValidationError('A journal entry needs at least two lines');
		let total = 0n;
		for (const line of lines) {
			const units = toMinorUnits(line.amount);
			if (units === 0n) throw new ValidationError('Line amounts cannot be zero');
			total += units;
		}
		if (total !== 0n) throw new ValidationError('Journal entry does not balance');
	}
}

export const journalService = new JournalService();
