import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useSession } from '@/context/session-context';
import { useMediaPicker, type PickedMedia } from '@/hooks/use-media-picker';
import { bucketizePrepTimeMinutes } from '@/lib/recipes';
import { uploadToBucket } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

type SourceType = 'user_created' | 'linked_video';

type IngredientRow = { key: string; name: string; quantity: string };
type StepRow = { key: string; text: string; photo: PickedMedia | null; video: PickedMedia | null };

const HEALTHY_TAG_OPTIONS = [
  'high-protein',
  'low-carb',
  'vegetarian',
  'vegan',
  'gluten-free',
  'quick',
];

function newStep(): StepRow {
  return { key: `${Date.now()}-${Math.random()}`, text: '', photo: null, video: null };
}

export default function AddRecipe() {
  const router = useRouter();
  const { session } = useSession();
  const { pickFromLibrary } = useMediaPicker();

  const [sourceType, setSourceType] = useState<SourceType>('user_created');
  const [title, setTitle] = useState('');
  const [servings, setServings] = useState('1');
  const [calories, setCalories] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbG, setCarbG] = useState('');
  const [fatG, setFatG] = useState('');
  const [prepTimeMinutes, setPrepTimeMinutes] = useState('');
  const [totalTimeMinutes, setTotalTimeMinutes] = useState('');
  const [externalVideoUrl, setExternalVideoUrl] = useState('');
  const [healthyTags, setHealthyTags] = useState<string[]>([]);
  const [heroPhoto, setHeroPhoto] = useState<PickedMedia | null>(null);

  const [ingredientName, setIngredientName] = useState('');
  const [ingredientQuantity, setIngredientQuantity] = useState('');
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);

  const [steps, setSteps] = useState<StepRow[]>([newStep()]);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function addIngredient() {
    if (!ingredientName.trim()) return;
    setIngredients((current) => [
      ...current,
      { key: `${Date.now()}`, name: ingredientName.trim(), quantity: ingredientQuantity.trim() },
    ]);
    setIngredientName('');
    setIngredientQuantity('');
  }

  function updateStep(key: string, updates: Partial<StepRow>) {
    setSteps((current) =>
      current.map((step) => (step.key === key ? { ...step, ...updates } : step)),
    );
  }

  function toggleTag(tag: string) {
    setHealthyTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    );
  }

  function validate(): string | null {
    if (!title.trim()) return 'Enter a recipe title.';
    if (!calories || !proteinG || !carbG || !fatG) {
      return 'Calories and macros are required for every recipe.';
    }
    if (!prepTimeMinutes || !totalTimeMinutes) return 'Enter prep and total time.';
    if (sourceType === 'linked_video' && !externalVideoUrl.trim()) {
      return 'Paste a link to the recipe video.';
    }
    if (sourceType === 'user_created' && steps.every((step) => !step.text.trim())) {
      return 'Add at least one step.';
    }
    return null;
  }

  async function handleSave() {
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setFormError(null);
    setSaving(true);

    try {
      const userId = session!.user.id;
      const prepMinutes = Number(prepTimeMinutes);

      const { data: recipe, error: recipeError } = await supabase
        .from('recipes')
        .insert({
          user_id: userId,
          title: title.trim(),
          source_type: sourceType,
          calories: Number(calories),
          protein_g: Number(proteinG),
          carb_g: Number(carbG),
          fat_g: Number(fatG),
          prep_time_minutes: prepMinutes,
          total_time_minutes: Number(totalTimeMinutes),
          prep_time_bucket: bucketizePrepTimeMinutes(prepMinutes),
          servings: Number(servings) || 1,
          ingredients: ingredients.map(({ name, quantity }) => ({ name, quantity })),
          healthy_tags: healthyTags,
          external_video_url: sourceType === 'linked_video' ? externalVideoUrl.trim() : null,
          favorited: false,
        })
        .select()
        .single();
      if (recipeError) throw recipeError;

      if (heroPhoto) {
        const path = await uploadToBucket(
          'recipe-photos',
          `${userId}/${recipe.id}/hero.jpg`,
          heroPhoto.uri,
          heroPhoto.mimeType,
        );
        await supabase.from('recipes').update({ hero_photo_url: path }).eq('id', recipe.id);
      }

      const effectiveSteps =
        sourceType === 'linked_video'
          ? [{ key: 'video', text: 'Follow the linked video.', photo: null, video: null }]
          : steps.filter((step) => step.text.trim());

      for (let i = 0; i < effectiveSteps.length; i++) {
        const step = effectiveSteps[i];
        let photoPath: string | null = null;
        let videoPath: string | null = null;

        if (step.photo) {
          photoPath = await uploadToBucket(
            'recipe-photos',
            `${userId}/${recipe.id}/step-${i + 1}.jpg`,
            step.photo.uri,
            step.photo.mimeType,
          );
        }
        if (step.video) {
          videoPath = await uploadToBucket(
            'recipe-videos',
            `${userId}/${recipe.id}/step-${i + 1}.mp4`,
            step.video.uri,
            step.video.mimeType,
          );
        }

        const { error: stepError } = await supabase.from('recipe_steps').insert({
          recipe_id: recipe.id,
          user_id: userId,
          step_order: i + 1,
          step_text: step.text.trim(),
          photo_url: photoPath,
          video_url: videoPath,
        });
        if (stepError) throw stepError;
      }

      router.replace(`/(tabs)/meals/${recipe.id}`);
    } catch {
      setFormError('Something went wrong saving your recipe. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <View className="flex-row gap-2">
          <Chip
            label="My own recipe"
            variant={sourceType === 'user_created' ? 'selected' : 'default'}
            onPress={() => setSourceType('user_created')}
          />
          <Chip
            label="Linked video"
            variant={sourceType === 'linked_video' ? 'selected' : 'default'}
            onPress={() => setSourceType('linked_video')}
          />
        </View>

        <TextField label="Title" value={title} onChangeText={setTitle} />

        {sourceType === 'linked_video' ? (
          <TextField
            label="Video URL"
            value={externalVideoUrl}
            onChangeText={setExternalVideoUrl}
            placeholder="https://..."
            keyboardType="url"
          />
        ) : null}

        <View className="flex-row gap-3">
          <View className="flex-1">
            <TextField
              label="Servings"
              value={servings}
              onChangeText={setServings}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Calories"
              value={calories}
              onChangeText={setCalories}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <TextField
              label="Protein (g)"
              value={proteinG}
              onChangeText={setProteinG}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Carbs (g)"
              value={carbG}
              onChangeText={setCarbG}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Fat (g)"
              value={fatG}
              onChangeText={setFatG}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <TextField
              label="Active time (min)"
              value={prepTimeMinutes}
              onChangeText={setPrepTimeMinutes}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Total time (min)"
              value={totalTimeMinutes}
              onChangeText={setTotalTimeMinutes}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Tags</Text>
          <View className="flex-row flex-wrap gap-2">
            {HEALTHY_TAG_OPTIONS.map((tag) => (
              <Chip
                key={tag}
                label={tag}
                variant={healthyTags.includes(tag) ? 'selected' : 'default'}
                onPress={() => toggleTag(tag)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Photo</Text>
          <Button
            label={heroPhoto ? 'Change photo' : 'Add a photo'}
            variant="secondary"
            onPress={async () => {
              const photo = await pickFromLibrary({ mediaType: 'images' });
              if (photo) setHeroPhoto(photo);
            }}
          />
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Ingredients</Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField
                label=""
                value={ingredientName}
                onChangeText={setIngredientName}
                placeholder="Ingredient"
              />
            </View>
            <View className="flex-1">
              <TextField
                label=""
                value={ingredientQuantity}
                onChangeText={setIngredientQuantity}
                placeholder="Qty"
              />
            </View>
            <Button label="Add" variant="secondary" onPress={addIngredient} />
          </View>
          {ingredients.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {ingredients.map((row) => (
                <Chip
                  key={row.key}
                  label={`${row.name}${row.quantity ? ` (${row.quantity})` : ''} ✕`}
                  onPress={() =>
                    setIngredients((current) => current.filter((r) => r.key !== row.key))
                  }
                />
              ))}
            </View>
          ) : null}
        </View>

        {sourceType === 'user_created' ? (
          <View className="gap-3">
            <Text className="text-sm font-medium text-text dark:text-text-dark">Steps</Text>
            {steps.map((step, index) => (
              <View
                key={step.key}
                className="gap-2 rounded-2xl border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark"
              >
                <TextField
                  label={`Step ${index + 1}`}
                  value={step.text}
                  onChangeText={(value) => updateStep(step.key, { text: value })}
                  multiline
                />
                <View className="flex-row gap-2">
                  <Button
                    label={step.photo ? 'Photo added' : 'Add photo'}
                    variant="secondary"
                    onPress={async () => {
                      const photo = await pickFromLibrary({ mediaType: 'images' });
                      if (photo) updateStep(step.key, { photo });
                    }}
                  />
                  <Button
                    label={step.video ? 'Video added' : 'Add video'}
                    variant="secondary"
                    onPress={async () => {
                      const video = await pickFromLibrary({ mediaType: 'videos' });
                      if (video) updateStep(step.key, { video });
                    }}
                  />
                  {steps.length > 1 ? (
                    <Button
                      label="Remove"
                      variant="destructive"
                      onPress={() =>
                        setSteps((current) => current.filter((s) => s.key !== step.key))
                      }
                    />
                  ) : null}
                </View>
              </View>
            ))}
            <Button
              label="Add another step"
              variant="secondary"
              onPress={() => setSteps((current) => [...current, newStep()])}
            />
          </View>
        ) : null}

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}

        <Button label="Save recipe" onPress={handleSave} loading={saving} />
      </ScrollView>
    </Screen>
  );
}
