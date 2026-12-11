export const CURRENCIES = [
	'USD',
	'EUR',
	'GBP',
	'CAD',
	'AUD',
	'NZD',
	'JPY',
	'CHF',
	'CNY',
	'INR',
	'SEK',
	'NOK',
	'DKK',
	'MXN',
	'BRL',
	'ZAR',
	'SGD',
	'HKD'
] as const;

export type Currency = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = 'USD';

export const isCurrency = (value: string): value is Currency =>
	(CURRENCIES as readonly string[]).includes(value);
