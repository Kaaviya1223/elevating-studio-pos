// SQLite stores sale times in UTC as text, like "2026-12-05 03:21:00".
// This turns that into the user's local date and time, e.g. "05/12/2026, 2:21:00 pm".
export function formatDateTime(sqliteText) {
  // Make it ISO format ("2026-12-05T03:21:00Z") so the browser knows it is UTC.
  const date = new Date(sqliteText.replace(' ', 'T') + 'Z');
  return date.toLocaleString();
}
