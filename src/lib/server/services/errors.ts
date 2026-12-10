export class ServiceError extends Error {
	constructor(
		message: string,
		readonly status: number = 400
	) {
		super(message);
		this.name = new.target.name;
	}
}

export class NotFoundError extends ServiceError {
	constructor(entity: string) {
		super(`${entity} not found`, 404);
	}
}

export class ValidationError extends ServiceError {
	constructor(message: string) {
		super(message, 400);
	}
}
