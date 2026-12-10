import { and, eq, type InferInsertModel, type InferSelectModel, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable, PgUpdateSetSource } from 'drizzle-orm/pg-core';
import { db as defaultDb, type Executor } from '#lib/server/db/index.ts';

export type OwnedTable = PgTable & { id: PgColumn; ownerId: PgColumn };

export abstract class BaseRepository<TTable extends OwnedTable> {
	constructor(
		protected readonly table: TTable,
		protected readonly db: Executor = defaultDb
	) {}

	private get source(): PgTable {
		return this.table;
	}

	protected ownedBy(ownerId: string, ...conditions: (SQL | undefined)[]) {
		return and(eq(this.table.ownerId, ownerId), ...conditions);
	}

	async findById(ownerId: string, id: string): Promise<InferSelectModel<TTable> | undefined> {
		const rows = await this.db
			.select()
			.from(this.source)
			.where(this.ownedBy(ownerId, eq(this.table.id, id)))
			.limit(1);
		return rows[0] as InferSelectModel<TTable> | undefined;
	}

	async findMany(ownerId: string, where?: SQL): Promise<InferSelectModel<TTable>[]> {
		const rows = await this.db.select().from(this.source).where(this.ownedBy(ownerId, where));
		return rows as InferSelectModel<TTable>[];
	}

	async insert(values: InferInsertModel<TTable>): Promise<InferSelectModel<TTable>> {
		const [row] = await this.db.insert(this.table).values(values).returning();
		return row as InferSelectModel<TTable>;
	}

	async insertMany(values: InferInsertModel<TTable>[]): Promise<InferSelectModel<TTable>[]> {
		if (values.length === 0) return [];
		const rows = await this.db.insert(this.table).values(values).returning();
		return rows;
	}

	async update(
		ownerId: string,
		id: string,
		values: PgUpdateSetSource<TTable>
	): Promise<InferSelectModel<TTable> | undefined> {
		const [row] = await this.db
			.update(this.table)
			.set(values)
			.where(this.ownedBy(ownerId, eq(this.table.id, id)))
			.returning();
		return row;
	}

	async delete(ownerId: string, id: string): Promise<boolean> {
		const rows = await this.db
			.delete(this.table)
			.where(this.ownedBy(ownerId, eq(this.table.id, id)))
			.returning({ id: this.table.id });
		return rows.length > 0;
	}
}
