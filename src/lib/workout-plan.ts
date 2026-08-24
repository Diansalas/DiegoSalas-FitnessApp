// Deterministic helpers implementing the *suggestion* formulas from
// .claude/skills/workout-programming-rules -- never enforced, always
// editable. No AI call, no I/O, same spirit as src/lib/nutrition.ts.

export type SplitType = 'full_body' | 'upper_lower' | 'push_pull_legs' | 'custom';

// Skill's split-selection-by-frequency table, used only to pre-fill the
// split_type choice when the user picks days/week.
export function suggestSplitType(daysPerWeek: number): SplitType {
  if (daysPerWeek <= 3) return 'full_body';
  if (daysPerWeek <= 5) return 'upper_lower';
  return 'push_pull_legs';
}

// Skill's session-length -> exercise-count heuristic. A local-only hint in
// the day editor -- no session_minutes column exists on any table, this is
// never persisted.
export function suggestExerciseCount(sessionMinutes: number): number {
  const usableMinutes = Math.max(0, sessionMinutes - 10);
  return Math.max(1, Math.round(usableMinutes / 10));
}

export const DEFAULT_AD_HOC_REST_SECONDS = 90;

export type DefaultPlanDay = { day_of_week: number; label: string };

// Generates default day-of-week + label assignments for a new plan. Groups
// days belonging to the same "cycle" (Upper+Lower, Push+Pull+Legs) on
// consecutive days, then spreads rest days evenly between cycles -- e.g.
// upper_lower @ 4 days/week => Mon/Tue/Thu/Fri, Upper A/Lower A/Upper B/Lower B.
export function generateDefaultPlanDays(
  splitType: SplitType,
  daysPerWeek: number,
): DefaultPlanDay[] {
  const { labels, groupSize } = buildLabels(splitType, daysPerWeek);
  const effectiveGroupSize = daysPerWeek % groupSize === 0 ? groupSize : 1;
  const numGroups = Math.ceil(daysPerWeek / effectiveGroupSize);
  const daysOfWeek = spreadGroupsAcrossWeek(numGroups, effectiveGroupSize, daysPerWeek);
  return labels.map((label, i) => ({ day_of_week: daysOfWeek[i], label }));
}

function buildLabels(
  splitType: SplitType,
  daysPerWeek: number,
): { labels: string[]; groupSize: number } {
  if (splitType === 'upper_lower') {
    const cycle = ['Upper', 'Lower'];
    return {
      groupSize: 2,
      labels: Array.from({ length: daysPerWeek }, (_, i) => {
        const letter = String.fromCharCode(65 + Math.floor(i / 2));
        return `${cycle[i % 2]} ${letter}`;
      }),
    };
  }
  if (splitType === 'push_pull_legs') {
    const cycle = ['Push', 'Pull', 'Legs'];
    return {
      groupSize: 3,
      labels: Array.from({ length: daysPerWeek }, (_, i) => {
        const letter = String.fromCharCode(65 + Math.floor(i / 3));
        return `${cycle[i % 3]} ${letter}`;
      }),
    };
  }
  if (splitType === 'full_body') {
    return {
      groupSize: 1,
      labels: Array.from(
        { length: daysPerWeek },
        (_, i) => `Full Body ${String.fromCharCode(65 + i)}`,
      ),
    };
  }
  return { groupSize: 1, labels: Array.from({ length: daysPerWeek }, (_, i) => `Day ${i + 1}`) };
}

function spreadGroupsAcrossWeek(numGroups: number, groupSize: number, totalDays: number): number[] {
  const totalRestDays = Math.max(0, 7 - totalDays);
  const gap = numGroups > 1 ? Math.floor(totalRestDays / numGroups) : 0;
  const result: number[] = [];
  let cursor = 1;
  for (let g = 0; g < numGroups; g++) {
    for (let d = 0; d < groupSize && result.length < totalDays; d++) {
      result.push(Math.min(cursor, 7));
      cursor += 1;
    }
    cursor += gap;
  }
  return result;
}
