const PREP_TIME_BUCKETS = [10, 15, 30, 45, 60] as const;

// Rounds up to the smallest bucket that fits the given active-prep time,
// per meal-plan-generator's time-budget buckets. 60 doubles as "60+".
export function bucketizePrepTimeMinutes(prepTimeMinutes: number): 10 | 15 | 30 | 45 | 60 {
  for (const bucket of PREP_TIME_BUCKETS) {
    if (prepTimeMinutes <= bucket) return bucket;
  }
  return 60;
}
