import { Image, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { useSignedUrl } from '@/hooks/use-signed-url';
import type { MealPlanEntryWithRelations } from '@/hooks/use-today-meal-plan';
import { mealTypeImages } from '@/lib/images';

// A recipe's own hero_photo_url (user-uploaded, via the recipe editor) takes
// priority; AI-generated recipes never have one, so this falls back to a
// generic photo for that meal slot's type instead of showing no image at all.
export function MealRow({
  entry,
  onPress,
}: {
  entry: MealPlanEntryWithRelations;
  onPress?: () => void;
}) {
  const heroPhoto = useSignedUrl('recipe-photos', entry.recipe?.hero_photo_url);
  const fallback = mealTypeImages[entry.meal_slot.label] ?? mealTypeImages.dinner;
  const imageSource = heroPhoto.data ? { uri: heroPhoto.data } : fallback;

  return (
    <Card variant="solid" onPress={onPress} className="flex-row items-center gap-3">
      <Image
        source={imageSource}
        style={{ height: 56, width: 56, borderRadius: 16 }}
        resizeMode="cover"
      />
      <View className="flex-1">
        <Text className="text-xs uppercase tracking-wide text-text-muted dark:text-text-muted-dark">
          {entry.meal_slot.label}
        </Text>
        <Text className="text-base font-semibold text-text dark:text-text-dark" numberOfLines={1}>
          {entry.recipe?.title ?? 'Not assigned yet'}
        </Text>
      </View>
    </Card>
  );
}
