export interface ParsedTime {
  hours: number;
  minutes: number;
  totalMinutes: number;
}

/**
 * Clean common OCR misreads before parsing.
 */
function cleanOcrText(raw: string): string {
  return raw
    // Normalize whitespace
    .replace(/\r\n/g, '\n')
    // Common OCR misreads for 'h' and 'm'
    .replace(/(\d)\s*[hH](?:rs?|ours?|RS?|OURS?)?\s*/g, '$1h ')
    .replace(/(\d)\s*[mM](?:ins?|inutes?|IN(?:UTES?)?)?\s*/g, '$1m ')
    // Fix 'l' or 'I' misread as '1' near time units
    .replace(/([lI])(\s*[hm]\b)/gi, '1$2')
    // Fix 'O' misread as '0' near time units
    .replace(/O(\s*[hm]\b)/g, '0$1');
}

/**
 * Extract all time-like patterns from text.
 * Returns them sorted by totalMinutes descending (largest first).
 */
function extractAllTimes(text: string): ParsedTime[] {
  const cleaned = cleanOcrText(text);
  const found: ParsedTime[] = [];
  const seen = new Set<string>();

  // Pattern: "Xh Ym" / "X h Y m" / "3h, 38m" / "Xhr Ymin" etc.
  const hmPattern = /(\d{1,2})\s*h[,;\s]*(\d{1,2})\s*m/gi;
  let match: RegExpExecArray | null;
  while ((match = hmPattern.exec(cleaned)) !== null) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const key = `${h}:${m}`;
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59 && !seen.has(key)) {
      seen.add(key);
      found.push({ hours: h, minutes: m, totalMinutes: h * 60 + m });
    }
  }

  // Pattern: "X hours Y minutes" / "X hour Y minute"
  const longPattern = /(\d{1,2})\s*hours?\s*(\d{1,2})\s*minutes?/gi;
  while ((match = longPattern.exec(cleaned)) !== null) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const key = `${h}:${m}`;
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59 && !seen.has(key)) {
      seen.add(key);
      found.push({ hours: h, minutes: m, totalMinutes: h * 60 + m });
    }
  }

  // Pattern: "X hr Y min"
  const hrMinPattern = /(\d{1,2})\s*hr\s*(\d{1,2})\s*min/gi;
  while ((match = hrMinPattern.exec(cleaned)) !== null) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const key = `${h}:${m}`;
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59 && !seen.has(key)) {
      seen.add(key);
      found.push({ hours: h, minutes: m, totalMinutes: h * 60 + m });
    }
  }

  // Pattern: "H:MM" (colon-separated) — only if not part of a date/clock
  const colonPattern = /(?<!\d[:\-/])(\d{1,2}):(\d{2})(?!\s*[ap]m|\s*[:\-/]\d)/gi;
  while ((match = colonPattern.exec(text)) !== null) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const key = `${h}:${m}`;
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59 && !seen.has(key)) {
      seen.add(key);
      found.push({ hours: h, minutes: m, totalMinutes: h * 60 + m });
    }
  }

  // Sort: largest time first (daily total is usually the biggest)
  found.sort((a, b) => b.totalMinutes - a.totalMinutes);
  return found;
}

/**
 * Parse screen time from OCR text.
 *
 * Strategy:
 * 1. Look for time near keywords like "screen time", "total", "daily average"
 * 2. Find all time patterns and pick the largest (most likely the daily total)
 * 3. Fall back to hours-only or minutes-only matches
 */
export function parseScreenTime(text: string): ParsedTime | null {
  const cleaned = cleanOcrText(text);

  // Strategy 1: Time near keywords (highest confidence)
  const keywords =
    /(?:screen\s*time|total|daily\s*average|today|usage\s*time|digital\s*wellbeing)/i;
  const lines = text.split('\n');

  for (let i = 0; i < lines.length; i++) {
    if (keywords.test(lines[i])) {
      // Search this line and the next 2 lines for a time
      const context = lines.slice(i, i + 3).join(' ');
      const contextCleaned = cleanOcrText(context);
      const hmMatch = contextCleaned.match(/(\d{1,2})\s*h\s*(\d{1,2})\s*m/i);
      if (hmMatch) {
        const h = parseInt(hmMatch[1], 10);
        const m = parseInt(hmMatch[2], 10);
        if (h >= 0 && h <= 24 && m >= 0 && m <= 59) {
          return { hours: h, minutes: m, totalMinutes: h * 60 + m };
        }
      }
    }
  }

  // Strategy 2: Find all times, pick the largest
  const allTimes = extractAllTimes(text);
  if (allTimes.length > 0) {
    return allTimes[0]; // Already sorted largest-first
  }

  // Strategy 3: Hours only (e.g., "5h" or "5 hours")
  const hoursOnly = cleaned.match(/(\d{1,2})\s*h(?:ours?|rs?)?/i);
  if (hoursOnly) {
    const h = parseInt(hoursOnly[1], 10);
    if (h > 0 && h <= 24) {
      return { hours: h, minutes: 0, totalMinutes: h * 60 };
    }
  }

  // Strategy 4: Minutes only (e.g., "45m" or "45 min")
  const minutesOnly = cleaned.match(/(\d{1,3})\s*m(?:in(?:utes?)?)?/i);
  if (minutesOnly) {
    const m = parseInt(minutesOnly[1], 10);
    if (m > 0 && m <= 1440) {
      return {
        hours: Math.floor(m / 60),
        minutes: m % 60,
        totalMinutes: m,
      };
    }
  }

  return null;
}
