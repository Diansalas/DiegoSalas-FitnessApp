// Phase 2 is scoped to "today" only (no multi-day planning yet) -- this is
// the one place that decides what "today" means, in the device's local
// timezone (not UTC, which `toISOString()` alone would give).
export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
