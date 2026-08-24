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

export type RangeSummary = {
  daysTrained: number;
  totalSets: number;
  totalReps: number;
  totalCardioMinutes: number;
  series: { bucketStartISO: string; totalSets: number }[];
};

// Powers the Progress view's date-range filter. Buckets the volume series by
// day for ranges up to ~31 days, or by week for longer custom ranges, so the
// chart never tries to render more than ~31 bars.
export function computeRangeSummary(
  logs: { logged_at: string; reps: number | null; duration_seconds: number | null }[],
  startISO: string,
  endISO: string,
  daysInRange: number,
  getWeekStartISO: (dateISO: string) => string,
): RangeSummary {
  const distinctDays = new Set<string>();
  let totalSets = 0;
  let totalReps = 0;
  let totalCardioSeconds = 0;
  const strengthSetsByDate = new Map<string, number>();

  for (const log of logs) {
    const dateISO = log.logged_at.slice(0, 10);
    distinctDays.add(dateISO);
    if (log.reps != null) {
      totalSets += 1;
      totalReps += log.reps;
      strengthSetsByDate.set(dateISO, (strengthSetsByDate.get(dateISO) ?? 0) + 1);
    }
    if (log.duration_seconds != null) {
      totalCardioSeconds += log.duration_seconds;
    }
  }

  const series: { bucketStartISO: string; totalSets: number }[] = [];
  const end = new Date(`${endISO}T00:00:00`);

  if (daysInRange <= 31) {
    const cursor = new Date(`${startISO}T00:00:00`);
    while (cursor <= end) {
      const dateISO = cursor.toISOString().slice(0, 10);
      series.push({ bucketStartISO: dateISO, totalSets: strengthSetsByDate.get(dateISO) ?? 0 });
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    const weekBuckets = new Map<string, number>();
    for (const [dateISO, sets] of strengthSetsByDate) {
      const weekStart = getWeekStartISO(dateISO);
      weekBuckets.set(weekStart, (weekBuckets.get(weekStart) ?? 0) + sets);
    }
    const cursor = new Date(`${getWeekStartISO(startISO)}T00:00:00`);
    while (cursor <= end) {
      const weekStartISO = cursor.toISOString().slice(0, 10);
      series.push({ bucketStartISO: weekStartISO, totalSets: weekBuckets.get(weekStartISO) ?? 0 });
      cursor.setDate(cursor.getDate() + 7);
    }
  }

  return {
    daysTrained: distinctDays.size,
    totalSets,
    totalReps,
    totalCardioMinutes: Math.round(totalCardioSeconds / 60),
    series,
  };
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
