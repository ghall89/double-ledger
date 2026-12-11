const formats = {
	short: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }),
	medium: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }),
	long: new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: 'UTC' })
};

export const formatDate = (date: string, style: keyof typeof formats = 'medium'): string =>
	formats[style].format(new Date(`${date}T00:00:00Z`));
