// Central query-key factory. Keep every feature's keys here so cache
// invalidation stays consistent across screens/hooks -- this is the
// convention later phases (Workouts, AI Coach) should follow too.

export type RecipeFilters = {
  favoritedOnly?: boolean;
};

export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  latestMeasurement: (userId: string) => ['measurements', 'latest', userId] as const,
  mealSlots: (userId: string) => ['meal-slots', userId] as const,
  latestReviewedFridgeScan: (userId: string) =>
    ['fridge-scans', 'latest-reviewed', userId] as const,
  fridgeScan: (scanId: string) => ['fridge-scans', scanId] as const,
  recipes: {
    list: (userId: string, filters: RecipeFilters) => ['recipes', userId, filters] as const,
    detail: (recipeId: string) => ['recipes', recipeId] as const,
    steps: (recipeId: string) => ['recipe-steps', recipeId] as const,
  },
  mealPlanDay: (userId: string, dateISO: string) => ['meal-plan-day', userId, dateISO] as const,
};
