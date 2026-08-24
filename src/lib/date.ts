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

export type DateRangePreset = 'today' | 'yesterday' | 'week' | 'month' | 'year';

export type DateRange = { startISO: string; endISO: string };

// Preset ranges for the Progress view's date filter. "week"/"month" are the
// trailing 7/30 days ending today, not calendar week/month boundaries --
// simpler and matches what someone asking "how did I do this past week"
// actually wants.
export function getDateRangeForPreset(preset: DateRangePreset): DateRange {
  const todayISO = getTodayISO();
  if (preset === 'today') {
    return { startISO: todayISO, endISO: todayISO };
  }
  if (preset === 'yesterday') {
    const yesterday = new Date(`${todayISO}T00:00:00`);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayISO = toISO(yesterday);
    return { startISO: yesterdayISO, endISO: yesterdayISO };
  }
  if (preset === 'week') {
    const start = new Date(`${todayISO}T00:00:00`);
    start.setDate(start.getDate() - 6);
    return { startISO: toISO(start), endISO: todayISO };
  }
  if (preset === 'month') {
    const start = new Date(`${todayISO}T00:00:00`);
    start.setDate(start.getDate() - 29);
    return { startISO: toISO(start), endISO: todayISO };
  }
  const start = new Date(`${todayISO}T00:00:00`);
  start.setDate(start.getDate() - 364);
  return { startISO: toISO(start), endISO: todayISO };
}

export function daysBetween(startISO: string, endISO: string): number {
  const start = new Date(`${startISO}T00:00:00`);
  const end = new Date(`${endISO}T00:00:00`);
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}
