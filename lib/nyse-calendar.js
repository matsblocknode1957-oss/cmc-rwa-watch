// lib/nyse-calendar.js — NYSE market calendar, DST-aware via America/New_York (Intl API).

// NYSE full-close holidays in America/New_York local date (YYYY-MM-DD).
// Covers 2025, 2026, and 2027.
export const NYSE_FULL_CLOSE = new Set([
  // 2025
  '2025-01-01', // New Year's Day
  '2025-01-20', // MLK Day
  '2025-02-17', // Presidents' Day
  '2025-04-18', // Good Friday
  '2025-05-26', // Memorial Day
  '2025-07-04', // Independence Day
  '2025-09-01', // Labor Day
  '2025-11-27', // Thanksgiving
  '2025-12-25', // Christmas Day
  // 2026
  '2026-01-01', // New Year's Day
  '2026-01-19', // MLK Day
  '2026-02-16', // Presidents' Day
  '2026-04-03', // Good Friday (Easter April 5)
  '2026-05-25', // Memorial Day
  '2026-07-03', // Independence Day observed (July 4 is Saturday)
  '2026-09-07', // Labor Day
  '2026-11-26', // Thanksgiving
  '2026-12-25', // Christmas Day
  // 2027
  '2027-01-01', // New Year's Day
  '2027-01-18', // MLK Day
  '2027-02-15', // Presidents' Day
  '2027-04-09', // Good Friday (Easter April 11)
  '2027-05-31', // Memorial Day
  '2027-07-05', // Independence Day observed (July 4 is Sunday)
  '2027-09-06', // Labor Day
  '2027-11-25', // Thanksgiving
  '2027-12-24', // Christmas observed (Dec 25 is Saturday)
]);

// Early-close days: NYSE closes at 1:00 PM ET.
export const NYSE_EARLY_CLOSE = new Set([
  '2025-07-03', // Day before Independence Day
  '2025-11-28', // Day after Thanksgiving
  '2025-12-24', // Christmas Eve
  '2026-07-02', // Day before Independence Day holiday (July 3)
  '2026-11-27', // Day after Thanksgiving
  '2026-12-24', // Christmas Eve (Dec 25 is a Friday)
  '2027-07-02', // Last trading day before Independence Day weekend
  '2027-11-26', // Day after Thanksgiving
]);

const OPEN_MINS  = 9 * 60 + 30;  // 9:30 AM ET
const CLOSE_MINS = 16 * 60;       // 4:00 PM ET
const EARLY_MINS = 13 * 60;       // 1:00 PM ET (early-close days)

/**
 * Returns the ET date string (YYYY-MM-DD), ET day-of-week (0=Sun), and
 * ET minutes-since-midnight for the given UTC instant.
 * Uses the Intl API so it handles EST/EDT transitions automatically.
 */
export function nyComponents(now) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone:  'America/New_York',
    year:      'numeric',
    month:     '2-digit',
    day:       '2-digit',
    hour:      '2-digit',
    minute:    '2-digit',
    hour12:    false,
  }).formatToParts(now);
  const get  = type => (parts.find(p => p.type === type) ?? {}).value ?? '00';
  const year = get('year');
  const month = get('month');
  const day   = get('day');
  const hour  = parseInt(get('hour'), 10);
  const min   = parseInt(get('minute'), 10);
  const dateStr  = `${year}-${month}-${day}`;
  // Build day-of-week from the ET calendar date to avoid any UTC/ET boundary mismatch.
  // Using UTC noon guarantees the constructed date lands on the right day.
  const dow = new Date(Date.UTC(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10), 12)).getUTCDay();
  // Some Intl implementations emit "24" for midnight; normalise to 0.
  const totalMins = (hour === 24 ? 0 : hour) * 60 + min;
  return { dateStr, dow, totalMins };
}

/**
 * Returns true when NYSE is open at the given instant (default: now).
 * Uses America/New_York timezone — correctly handles EST↔EDT transitions.
 *
 * @param {Date} [now]
 * @returns {boolean}
 */
export function isNYSEOpen(now = new Date()) {
  const { dateStr, dow, totalMins } = nyComponents(now);
  if (dow === 0 || dow === 6) return false;               // weekend
  if (NYSE_FULL_CLOSE.has(dateStr)) return false;         // full holiday
  const closeMins = NYSE_EARLY_CLOSE.has(dateStr) ? EARLY_MINS : CLOSE_MINS;
  return totalMins >= OPEN_MINS && totalMins < closeMins;
}
