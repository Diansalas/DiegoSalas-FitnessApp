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

// Widget-specific backdrops (distinct from the tab-level hero banners above).
export const widgetImages = {
  workoutDuo: require('../../assets/images/widgets/workout-duo.jpg'),
};

// Small square thumbnails used as a per-meal-type fallback when a recipe has
// no user-uploaded hero_photo_url of its own (true for every AI-generated
// recipe -- generation produces no image, only text).
export const mealTypeImages: Record<string, ImageSourcePropType> = {
  breakfast: require('../../assets/images/meal-types/breakfast.jpg'),
  lunch: require('../../assets/images/meal-types/lunch.jpg'),
  dinner: require('../../assets/images/meal-types/dinner.jpg'),
  snack: require('../../assets/images/meal-types/snack.jpg'),
};
