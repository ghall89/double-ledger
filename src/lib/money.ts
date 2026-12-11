const SCALE = 4;
const AMOUNT_PATTERN = /^(-)?(\d+)(?:\.(\d+))?$/;

export const toUnits = (amount: string): bigint => {
	const match = AMOUNT_PATTERN.exec(amount.trim());
	if (!match) return 0n;
	const [, sign, whole, fraction = ''] = match;
	const units = BigInt(whole + fraction.slice(0, SCALE).padEnd(SCALE, '0'));
	return sign ? -units : units;
};

export const fromUnits = (units: bigint): string => {
	const negative = units < 0n;
	const digits = (negative ? -units : units).toString().padStart(SCALE + 1, '0');
	return `${negative ? '-' : ''}${digits.slice(0, -SCALE)}.${digits.slice(-SCALE)}`;
};

export const toPlainAmount = (units: bigint): string =>
	fromUnits(units).replace(/0+$/, '').replace(/\.$/, '');

const formatters = new Map<string, Intl.NumberFormat>();

const formatter = (currency: string) => {
	let format = formatters.get(currency);
	if (!format) {
		format = new Intl.NumberFormat(undefined, { style: 'currency', currency });
		formatters.set(currency, format);
	}
	return format;
};

export const formatUnits = (units: bigint, currency: string): string =>
	formatter(currency).format(fromUnits(units) as Intl.StringNumericLiteral);

export const formatAmount = (amount: string, currency: string): string =>
	formatUnits(toUnits(amount), currency);
