type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const SWEEP_INTERVAL = 60_000;
let lastSweep = 0;

const sweep = (now: number) => {
	if (now - lastSweep < SWEEP_INTERVAL) return;
	lastSweep = now;
	for (const [key, bucket] of buckets) {
		if (bucket.resetAt <= now) buckets.delete(key);
	}
};

export type Limit = { max: number; windowMs: number };

export const consume = (key: string, { max, windowMs }: Limit): number => {
	const now = Date.now();
	sweep(now);
	const bucket = buckets.get(key);
	if (!bucket || bucket.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return 0;
	}
	if (bucket.count >= max) return Math.ceil((bucket.resetAt - now) / 1000);
	bucket.count += 1;
	return 0;
};

export const consumeAll = (checks: [string, Limit][]): number =>
	Math.max(0, ...checks.map(([key, limit]) => consume(key, limit)));

export const reset = (key: string) => {
	buckets.delete(key);
};
