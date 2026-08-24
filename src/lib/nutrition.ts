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

export type NutritionFormulaDefaults = {
  activity_multipliers: Record<ActivityLevel, number>;
  calorie_target_factor: Record<Goal, number>;
  protein_g_per_kg: Record<Goal, number>;
  fat_percent: Record<Goal, number>;
  safety_floor_kcal: Record<'male' | 'female', number>;
};

// Back-office-editable via settings/admin/nutrition-formula.tsx. Midpoints
// of each skill-specified range are used as the default intensity (e.g.
// fat_loss: TDEE - 17.5%, within the skill's 15-20% range). This is also
// the fallback used if the app_settings row is missing/inactive.
export const DEFAULT_NUTRITION_FORMULA: NutritionFormulaDefaults = {
  activity_multipliers: {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  },
  calorie_target_factor: {
    fat_loss: 0.825,
    maintenance: 1,
    muscle_gain: 1.125,
  },
  protein_g_per_kg: {
    fat_loss: 2.0,
    maintenance: 1.8,
    muscle_gain: 1.9,
  },
  fat_percent: {
    fat_loss: 0.275,
    maintenance: 0.3,
    muscle_gain: 0.25,
  },
  safety_floor_kcal: {
    male: 1500,
    female: 1200,
  },
};

export function calculateNutritionTargets(
  inputs: NutritionInputs,
  formulaDefaults: NutritionFormulaDefaults = DEFAULT_NUTRITION_FORMULA,
): NutritionResult {
  const { weightKg, heightCm, ageYears, sex, activityLevel, goal } = inputs;

  const sexConstant = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + sexConstant;

  const activityMultiplier = formulaDefaults.activity_multipliers[activityLevel];
  const tdee = bmr * activityMultiplier;

  const calorieTarget = Math.round(tdee * formulaDefaults.calorie_target_factor[goal]);

  const proteinG = Math.round(formulaDefaults.protein_g_per_kg[goal] * weightKg);
  let fatPercent = formulaDefaults.fat_percent[goal];
  let fatG = Math.round((calorieTarget * fatPercent) / 9);
  let carbG = Math.round((calorieTarget - proteinG * 4 - fatG * 9) / 4);

  // If carbs would go negative (only at very low calorie targets with high
  // protein/fat inputs), reduce fat% toward its low end first.
  if (carbG < 0) {
    fatPercent = Math.max(fatPercent - 0.1, 0.15);
    fatG = Math.round((calorieTarget * fatPercent) / 9);
    carbG = Math.max(0, Math.round((calorieTarget - proteinG * 4 - fatG * 9) / 4));
  }

  const floor =
    sex === 'male'
      ? formulaDefaults.safety_floor_kcal.male
      : formulaDefaults.safety_floor_kcal.female;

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
