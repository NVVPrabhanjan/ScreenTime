const DATE_PARTS_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatDateToYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDateInTimeZone(date: Date, timeZone?: string): string {
  if (!timeZone) return formatDateToYYYYMMDD(date);

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((part) => part.type === 'year')?.value;
    const month = parts.find((part) => part.type === 'month')?.value;
    const day = parts.find((part) => part.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fall back to the runtime's local calendar if the browser sent an invalid timezone.
  }

  return formatDateToYYYYMMDD(date);
}

export function isAtOrAfterHourInTimeZone(
  date: Date,
  hour: number,
  timeZone?: string
): boolean {
  if (!timeZone) return date.getHours() >= hour;

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hourPart = parts.find((part) => part.type === 'hour')?.value;

    if (hourPart) {
      return Number(hourPart) >= hour;
    }
  } catch {
    // Fall back to the runtime's local hour if the browser sent an invalid timezone.
  }

  return date.getHours() >= hour;
}

export function normalizeDateInput(date: unknown): string | null {
  if (typeof date !== 'string') return null;

  const trimmed = date.trim();
  const match = trimmed.match(DATE_PARTS_REGEX);
  if (!match) return null;

  const [, year, month, day] = match;
  const parsed = new Date(`${year}-${month}-${day}T00:00:00.000Z`);

  if (
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() + 1 !== Number(month) ||
    parsed.getUTCDate() !== Number(day)
  ) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

export function createUTCDateFromYYYYMMDD(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}
