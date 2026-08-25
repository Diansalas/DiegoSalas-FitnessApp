// Central query-key factory. Keep every feature's keys here so cache
// invalidation stays consistent across screens/hooks -- this is the
// convention later phases (Workouts, AI Coach) should follow too.

export type RecipeFilters = {
  favoritedOnly?: boolean;
};

export type ExerciseFilters = {
  muscleGroup?: string;
  isCardio?: boolean;
};

export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  latestMeasurement: (userId: string) => ['measurements', 'latest', userId] as const,
  measurements: (userId: string) => ['measurements', 'list', userId] as const,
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
  exercises: {
    list: (filters: ExerciseFilters) => ['exercises', filters] as const,
    detail: (exerciseId: string) => ['exercises', exerciseId] as const,
  },
  activeWorkoutPlan: (userId: string) => ['workout-plans', 'active', userId] as const,
  workoutSession: (sessionId: string) => ['workout-sessions', sessionId] as const,
  todaysWorkoutSession: (userId: string, dateISO: string) =>
    ['workout-sessions', 'today', userId, dateISO] as const,
  personalRecords: (userId: string) => ['workout-history', 'personal-records', userId] as const,
  readyToProgress: (workoutPlanExerciseId: string, excludeSessionId?: string) =>
    [
      'workout-history',
      'ready-to-progress',
      workoutPlanExerciseId,
      excludeSessionId ?? null,
    ] as const,
  workoutLogsRange: (userId: string, startISO: string, endISO: string) =>
    ['workout-history', 'range', userId, startISO, endISO] as const,
  progressPhotos: (userId: string) => ['progress-photos', userId] as const,
  aiCoachProfile: (userId: string) => ['ai-coach-profile', userId] as const,
  aiCoachCheckins: (userId: string) => ['ai-coach-checkins', userId] as const,
  checkinContext: (planId: string) => ['ai-coach-checkin-context', planId] as const,
  appSetting: (key: string) => ['app-settings', key] as const,
  appSettingHistory: (key: string) => ['app-settings', key, 'history'] as const,
  myClients: (coachId: string) => ['coach-clients', 'mine', coachId] as const,
  invitesSent: (coachId: string) => ['coach-clients', 'sent', coachId] as const,
  invitesReceived: (clientId: string) => ['coach-clients', 'received', clientId] as const,
  allProfiles: () => ['admin', 'all-profiles'] as const,
};
