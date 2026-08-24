// Phase 2 is scoped to "today" only (no multi-day planning yet) -- this is
// the one place that decides what "today" means, in the device's local
// timezone (not UTC, which `toISOString()` alone would give).
export function getTodayISO(): string {
  return toISO(new Date());
}

function toISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// ISO day-of-week (1=Monday..7=Sunday) in local time, matching
// workout_plan_days.day_of_week's convention. Defaults to today.
export function getISODayOfWeek(dateISO?: string): number {
  const date = dateISO ? new Date(`${dateISO}T00:00:00`) : new Date();
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 7 : jsDay;
}

// Monday-start ISO week bucket for a given date, used to group exercise_logs
// into weekly volume bars.
export function getWeekStartISO(dateISO: string): string {
  const date = new Date(`${dateISO}T00:00:00`);
  const isoDay = getISODayOfWeek(dateISO);
  date.setDate(date.getDate() - (isoDay - 1));
  return toISO(date);
}

export function getNWeeksAgoISO(weeks: number): string {
  const date = new Date();
  date.setDate(date.getDate() - weeks * 7);
  return toISO(date);
}

export function formatShortDate(dateISO: string): string {
  const date = new Date(`${dateISO}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
