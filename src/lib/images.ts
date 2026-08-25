import type { ImageSourcePropType } from 'react-native';

// Curated hero photography (Unsplash License -- free for commercial and
// noncommercial use) bundled locally so screens don't depend on network
// reachability at runtime. One per major section, reused as a full-bleed
// backdrop behind that section's HeroImage banner.
export const heroImages = {
  auth: require('../../assets/images/heroes/auth-gym.jpg'),
  today: require('../../assets/images/heroes/today-run.jpg'),
  meals: require('../../assets/images/heroes/meals-food.jpg'),
  workouts: require('../../assets/images/heroes/workouts-gym.jpg'),
  coach: require('../../assets/images/heroes/coach-athlete.jpg'),
};

// Default backdrop per individual widget (not just the tab-level hero
// banner) -- every widget that shows a stat gets a photo instead of a flat
// tint, per the "make every widget look like the reference" direction.
export const widgetImages = {
  todayMeals: require('../../assets/images/heroes/meals-food.jpg'),
  todayWorkout: require('../../assets/images/widgets/workout-duo.jpg'),
  mealsDailyTarget: require('../../assets/images/widgets/macros.jpg'),
  mealsMealTimes: require('../../assets/images/widgets/mealtime.jpg'),
  workoutsMyPlan: require('../../assets/images/widgets/workout-duo.jpg'),
  workoutsLibrary: require('../../assets/images/widgets/gym-rack.jpg'),
  workoutsProgress: require('../../assets/images/heroes/coach-athlete.jpg'),
};

// Cycled by step index as a fallback in Cook Mode when a step has no
// user-uploaded photo/video of its own -- keeps the screen from looking bare
// for every AI-generated recipe (generation never attaches step media).
export const cookStepFallbackImages: ImageSourcePropType[] = [
  require('../../assets/images/cook-steps/prep-action.jpg'),
  require('../../assets/images/cook-steps/prep-ingredients.jpg'),
  require('../../assets/images/cook-steps/cooking-pan.jpg'),
];

// Small square thumbnails used as a per-meal-type fallback when a recipe has
// no user-uploaded hero_photo_url of its own (true for every AI-generated
// recipe -- generation produces no image, only text).
export const mealTypeImages: Record<string, ImageSourcePropType> = {
  breakfast: require('../../assets/images/meal-types/breakfast.jpg'),
  lunch: require('../../assets/images/meal-types/lunch.jpg'),
  dinner: require('../../assets/images/meal-types/dinner.jpg'),
  snack: require('../../assets/images/meal-types/snack.jpg'),
};
