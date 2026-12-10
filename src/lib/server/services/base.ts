import { db as defaultDb, type Executor, type Transaction } from '#lib/server/db/index.ts';
import { NotFoundError } from './errors.ts';

export abstract class BaseService {
	constructor(protected readonly db: Executor = defaultDb) {}

	protected transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
		return this.db.transaction(fn);
	}

	protected assertFound<T>(value: T | undefined, entity: string): T {
		if (value === undefined) throw new NotFoundError(entity);
		return value;
	}
}
