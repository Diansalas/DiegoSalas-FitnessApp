// Deterministic, derived progress logic -- no AI call. Pure functions over
// already-fetched exercise_logs, testable independent of the Supabase query
// shape.

export type ExerciseLogPoint = { workout_session_id: string; reps: number; logged_at: string };

// workout-programming-rules' progressive-overload rule: every set in each of
// the last 2 sessions hit the top of the target rep range.
export function computeReadyToProgress(logs: ExerciseLogPoint[], targetRepsMax: number): boolean {
  const bySession = new Map<string, number[]>();
  const sessionOrder: string[] = [];
  for (const log of [...logs].sort((a, b) => b.logged_at.localeCompare(a.logged_at))) {
    if (!bySession.has(log.workout_session_id)) {
      bySession.set(log.workout_session_id, []);
      sessionOrder.push(log.workout_session_id);
    }
    bySession.get(log.workout_session_id)!.push(log.reps);
  }
  const lastTwo = sessionOrder.slice(0, 2);
  if (lastTwo.length < 2) return false;
  return lastTwo.every((sessionId) =>
    bySession.get(sessionId)!.every((reps) => reps >= targetRepsMax),
  );
}

export type WeeklyVolumeBucket = { weekStartISO: string; totalSets: number };
export type CardioMinutesBucket = { weekStartISO: string; totalMinutes: number };

function bucketByWeek(
  dateAndValue: { dateISO: string; value: number }[],
  weeks: number,
  getWeekStartISO: (dateISO: string) => string,
  today: string,
): { weekStartISO: string; total: number }[] {
  const buckets = new Map<string, number>();
  for (const { dateISO, value } of dateAndValue) {
    const weekStart = getWeekStartISO(dateISO);
    buckets.set(weekStart, (buckets.get(weekStart) ?? 0) + value);
  }
  const ordered: { weekStartISO: string; total: number }[] = [];
  const cursor = new Date(`${getWeekStartISO(today)}T00:00:00`);
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(cursor);
    d.setDate(d.getDate() - i * 7);
    const weekStartISO = d.toISOString().slice(0, 10);
    ordered.push({ weekStartISO, total: buckets.get(weekStartISO) ?? 0 });
  }
  return ordered;
}

// Primary volume metric = total logged sets per week (not tonnage) --
// matches the unit workout-programming-rules' own volume-landmark table
// uses (sets/week), and avoids cross-exercise weight-magnitude skew tonnage
// would introduce when summed across unrelated lifts. Callers filter out
// cardio logs before calling this (cardio has no "set").
export function computeWeeklyVolume(
  logs: { logged_at: string }[],
  weeks: number,
  getWeekStartISO: (dateISO: string) => string,
  today: string,
): WeeklyVolumeBucket[] {
  const buckets = bucketByWeek(
    logs.map((log) => ({ dateISO: log.logged_at.slice(0, 10), value: 1 })),
    weeks,
    getWeekStartISO,
    today,
  );
  return buckets.map((b) => ({ weekStartISO: b.weekStartISO, totalSets: b.total }));
}

// Companion chart for cardio: total logged minutes per week. Callers filter
// to logs with a non-null duration_seconds before calling this.
export function computeCardioMinutes(
  logs: { logged_at: string; duration_seconds: number }[],
  weeks: number,
  getWeekStartISO: (dateISO: string) => string,
  today: string,
): CardioMinutesBucket[] {
  const buckets = bucketByWeek(
    logs.map((log) => ({
      dateISO: log.logged_at.slice(0, 10),
      value: log.duration_seconds / 60,
    })),
    weeks,
    getWeekStartISO,
    today,
  );
  return buckets.map((b) => ({ weekStartISO: b.weekStartISO, totalMinutes: Math.round(b.total) }));
}

export type PersonalRecord = {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  loggedAt: string;
};

// PR definition: heaviest weight_kg ever logged per exercise (ties broken by
// higher reps, then most recent) -- the simplest correct definition, no
// estimated-1RM formula this app has no other precedent for.
export function computePersonalRecords(
  logs: {
    exercise_id: string;
    exercise_name: string;
    weight_kg: number;
    reps: number;
    logged_at: string;
  }[],
): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>();
  for (const log of logs) {
    const current = best.get(log.exercise_id);
    const candidate: PersonalRecord = {
      exerciseId: log.exercise_id,
      exerciseName: log.exercise_name,
      weightKg: log.weight_kg,
      reps: log.reps,
      loggedAt: log.logged_at,
    };
    if (
      !current ||
      candidate.weightKg > current.weightKg ||
      (candidate.weightKg === current.weightKg && candidate.reps > current.reps)
    ) {
      best.set(log.exercise_id, candidate);
    }
  }
  return [...best.values()].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
}
