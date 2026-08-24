// Pure implementation of .claude/skills/nutrition-formulas -- no AI call,
// no I/O. Mifflin-St Jeor BMR, activity-scaled TDEE, goal-based calorie
// target, and g/kg-driven macro split.

export type Sex = 'male' | 'female' | null;
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Goal = 'fat_loss' | 'maintenance' | 'muscle_gain';

export type NutritionInputs = {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goal: Goal;
};

export type NutritionResult = {
  bmr: number;
  tdee: number;
  activityMultiplier: number;
  calorieTarget: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  goal: Goal;
  /** True if calorieTarget is below the general safe minimum for the given sex -- the caller must get an explicit confirmation before saving this. */
  belowSafetyFloor: boolean;
  calculatedAt: string;
};

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

// Midpoints of each skill-specified range, used as the default intensity.
const CALORIE_TARGET_FACTOR: Record<Goal, number> = {
  fat_loss: 0.825, // TDEE - 17.5% (within the 15-20% range)
  maintenance: 1,
  muscle_gain: 1.125, // TDEE + 12.5% (within the 10-15% range)
};

const PROTEIN_G_PER_KG: Record<Goal, number> = {
  fat_loss: 2.0,
  maintenance: 1.8,
  muscle_gain: 1.9,
};

const FAT_PERCENT: Record<Goal, number> = {
  fat_loss: 0.275,
  maintenance: 0.3,
  muscle_gain: 0.25,
};

const SAFETY_FLOOR_KCAL: Record<'male' | 'female', number> = {
  male: 1500,
  female: 1200,
};

export function calculateNutritionTargets(inputs: NutritionInputs): NutritionResult {
  const { weightKg, heightCm, ageYears, sex, activityLevel, goal } = inputs;

  const sexConstant = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + sexConstant;

  const activityMultiplier = ACTIVITY_MULTIPLIERS[activityLevel];
  const tdee = bmr * activityMultiplier;

  const calorieTarget = Math.round(tdee * CALORIE_TARGET_FACTOR[goal]);

  const proteinG = Math.round(PROTEIN_G_PER_KG[goal] * weightKg);
  let fatPercent = FAT_PERCENT[goal];
  let fatG = Math.round((calorieTarget * fatPercent) / 9);
  let carbG = Math.round((calorieTarget - proteinG * 4 - fatG * 9) / 4);

  // If carbs would go negative (only at very low calorie targets with high
  // protein/fat inputs), reduce fat% toward its low end first.
  if (carbG < 0) {
    fatPercent = Math.max(fatPercent - 0.1, 0.15);
    fatG = Math.round((calorieTarget * fatPercent) / 9);
    carbG = Math.max(0, Math.round((calorieTarget - proteinG * 4 - fatG * 9) / 4));
  }

  const floor = sex === 'male' ? SAFETY_FLOOR_KCAL.male : SAFETY_FLOOR_KCAL.female;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    activityMultiplier,
    calorieTarget,
    proteinG,
    carbG,
    fatG,
    goal,
    belowSafetyFloor: calorieTarget < floor,
    calculatedAt: new Date().toISOString(),
  };
}
