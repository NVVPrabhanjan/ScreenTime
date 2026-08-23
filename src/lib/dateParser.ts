const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function formatDateToYYYYMMDD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateFromOcr(text: string): string | null {
  if (!text) return null;

  const now = new Date();
  const monthRegexPattern = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember|t)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';

  // 1. Day Month Year (e.g. "23 Aug", "23rd Aug", "Sun, 23 Aug", "23 Aug 2026")
  const dayMonthRegex = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s,./-]+${monthRegexPattern}(?:[\\s,./-]+(20\\d{2}))?\\b`, 'gi');
  let match: RegExpExecArray | null;

  while ((match = dayMonthRegex.exec(text)) !== null) {
    const day = parseInt(match[1], 10);
    const monthStr = match[2].toLowerCase();
    const yearStr = match[3];

    if (MONTH_MAP[monthStr] !== undefined && day >= 1 && day <= 31) {
      const month = MONTH_MAP[monthStr];
      let year = yearStr ? parseInt(yearStr, 10) : now.getFullYear();

      const candidate = new Date(year, month, day);
      if (!yearStr && candidate > now) {
        year -= 1;
      }
      return formatDateToYYYYMMDD(new Date(year, month, day));
    }
  }

  // 2. Month Day Year (e.g. "Aug 23", "Aug 23rd", "August 23, 2026")
  const monthDayRegex = new RegExp(`\\b${monthRegexPattern}[\\s,./-]+(\\d{1,2})(?:st|nd|rd|th)?(?:[\\s,./-]+(20\\d{2}))?\\b`, 'gi');

  while ((match = monthDayRegex.exec(text)) !== null) {
    const monthStr = match[1].toLowerCase();
    const day = parseInt(match[2], 10);
    const yearStr = match[3];

    if (MONTH_MAP[monthStr] !== undefined && day >= 1 && day <= 31) {
      const month = MONTH_MAP[monthStr];
      let year = yearStr ? parseInt(yearStr, 10) : now.getFullYear();

      const candidate = new Date(year, month, day);
      if (!yearStr && candidate > now) {
        year -= 1;
      }
      return formatDateToYYYYMMDD(new Date(year, month, day));
    }
  }

  // 3. ISO format YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // 4. DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = text.match(/\b(0[1-9]|[12]\d|3[01])[-/](0[1-9]|1[0-2])[-/](20\d{2})\b/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }

  // 5. Relative keywords: "Today", "Yesterday"
  if (/\bToday\b/i.test(text)) {
    return formatDateToYYYYMMDD(now);
  }

  if (/\bYesterday\b/i.test(text)) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    return formatDateToYYYYMMDD(yesterday);
  }

  return null;
}
