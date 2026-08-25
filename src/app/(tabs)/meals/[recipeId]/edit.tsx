import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useSession } from '@/context/session-context';
import { useRecipe, useRecipeSteps } from '@/hooks/use-recipes';
import { useMediaPicker } from '@/hooks/use-media-picker';
import { bucketizePrepTimeMinutes } from '@/lib/recipes';
import { supabase } from '@/lib/supabase';
import { uploadToBucket } from '@/lib/storage';

type IngredientRow = { key: string; name: string; quantity: string };
type StepRow = { key: string; text: string; photoUrl: string | null; videoUrl: string | null };

const HEALTHY_TAG_OPTIONS = [
  'high-protein',
  'low-carb',
  'vegetarian',
  'vegan',
  'gluten-free',
  'quick',
];

export default function EditRecipe() {
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const router = useRouter();
  const { session } = useSession();
  const recipe = useRecipe(recipeId);
  const steps = useRecipeSteps(recipeId);
  const { pickFromLibrary } = useMediaPicker();

  const [title, setTitle] = useState('');
  const [servings, setServings] = useState('1');
  const [calories, setCalories] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbG, setCarbG] = useState('');
  const [fatG, setFatG] = useState('');
  const [prepTimeMinutes, setPrepTimeMinutes] = useState('');
  const [totalTimeMinutes, setTotalTimeMinutes] = useState('');
  const [healthyTags, setHealthyTags] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);
  const [ingredientName, setIngredientName] = useState('');
  const [ingredientQuantity, setIngredientQuantity] = useState('');
  const [stepRows, setStepRows] = useState<StepRow[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingStepKey, setUploadingStepKey] = useState<string | null>(null);

  useEffect(() => {
    if (!recipe.data) return;
    setTitle(recipe.data.title);
    setServings(String(recipe.data.servings));
    setCalories(String(recipe.data.calories));
    setProteinG(String(recipe.data.protein_g));
    setCarbG(String(recipe.data.carb_g));
    setFatG(String(recipe.data.fat_g));
    setPrepTimeMinutes(String(recipe.data.prep_time_minutes));
    setTotalTimeMinutes(String(recipe.data.total_time_minutes));
    setHealthyTags(recipe.data.healthy_tags ?? []);
    setIngredients(
      ((recipe.data.ingredients as { name: string; quantity: string }[]) ?? []).map((i, index) => ({
        key: `${index}`,
        name: i.name,
        quantity: i.quantity,
      })),
    );
  }, [recipe.data]);

  useEffect(() => {
    if (!steps.data) return;
    setStepRows(
      steps.data.map((step) => ({
        key: step.id,
        text: step.step_text,
        photoUrl: step.photo_url,
        videoUrl: step.video_url,
      })),
    );
  }, [steps.data]);

  function toggleTag(tag: string) {
    setHealthyTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    );
  }

  async function handleAddStepPhoto(stepKey: string) {
    const picked = await pickFromLibrary({ mediaType: 'images' });
    if (!picked || !session) return;
    setUploadingStepKey(stepKey);
    try {
      const path = `${session.user.id}/step-photo-${Date.now()}.jpg`;
      await uploadToBucket('recipe-photos', path, picked.uri, picked.mimeType);
      setStepRows((current) =>
        current.map((s) => (s.key === stepKey ? { ...s, photoUrl: path, videoUrl: null } : s)),
      );
    } catch {
      setFormError("Couldn't upload that photo. Please try again.");
    } finally {
      setUploadingStepKey(null);
    }
  }

  async function handleAddStepVideo(stepKey: string) {
    const picked = await pickFromLibrary({ mediaType: 'videos' });
    if (!picked || !session) return;
    setUploadingStepKey(stepKey);
    try {
      const path = `${session.user.id}/step-video-${Date.now()}.mp4`;
      await uploadToBucket('recipe-videos', path, picked.uri, picked.mimeType);
      setStepRows((current) =>
        current.map((s) => (s.key === stepKey ? { ...s, videoUrl: path, photoUrl: null } : s)),
      );
    } catch {
      setFormError("Couldn't upload that video. Please try again.");
    } finally {
      setUploadingStepKey(null);
    }
  }

  function addIngredient() {
    if (!ingredientName.trim()) return;
    setIngredients((current) => [
      ...current,
      { key: `${Date.now()}`, name: ingredientName.trim(), quantity: ingredientQuantity.trim() },
    ]);
    setIngredientName('');
    setIngredientQuantity('');
  }

  async function handleSave() {
    if (!recipe.data) return;
    if (!title.trim() || !calories || !proteinG || !carbG || !fatG) {
      setFormError('Title, calories, and macros are required.');
      return;
    }
    setFormError(null);
    setSaving(true);

    const isGenerated = recipe.data.source_type === 'generated';
    const userId = session!.user.id;
    const prepMinutes = Number(prepTimeMinutes);
    const sharedFields = {
      title: title.trim(),
      calories: Number(calories),
      protein_g: Number(proteinG),
      carb_g: Number(carbG),
      fat_g: Number(fatG),
      prep_time_minutes: prepMinutes,
      total_time_minutes: Number(totalTimeMinutes),
      prep_time_bucket: bucketizePrepTimeMinutes(prepMinutes),
      servings: Number(servings) || 1,
      healthy_tags: healthyTags,
      ingredients: ingredients.map(({ name, quantity }) => ({ name, quantity })),
    };

    try {
      if (isGenerated) {
        // Fork into a new user_created copy rather than mutating the
        // original, per recipe-content-schema.
        const { data: forked, error: forkError } = await supabase
          .from('recipes')
          .insert({
            user_id: userId,
            source_type: 'user_created',
            forked_from_recipe_id: recipe.data.id,
            hero_photo_url: recipe.data.hero_photo_url,
            favorited: recipe.data.favorited,
            ...sharedFields,
          })
          .select()
          .single();
        if (forkError) throw forkError;

        if (stepRows.length > 0) {
          const { error: stepsError } = await supabase.from('recipe_steps').insert(
            stepRows.map((step, index) => ({
              recipe_id: forked.id,
              user_id: userId,
              step_order: index + 1,
              step_text: step.text,
              photo_url: step.photoUrl,
              video_url: step.videoUrl,
            })),
          );
          if (stepsError) throw stepsError;
        }

        router.replace(`/(tabs)/meals/${forked.id}`);
      } else {
        const { error: updateError } = await supabase
          .from('recipes')
          .update(sharedFields)
          .eq('id', recipe.data.id);
        if (updateError) throw updateError;

        await supabase.from('recipe_steps').delete().eq('recipe_id', recipe.data.id);
        if (stepRows.length > 0) {
          const { error: stepsError } = await supabase.from('recipe_steps').insert(
            stepRows.map((step, index) => ({
              recipe_id: recipe.data!.id,
              user_id: userId,
              step_order: index + 1,
              step_text: step.text,
              photo_url: step.photoUrl,
              video_url: step.videoUrl,
            })),
          );
          if (stepsError) throw stepsError;
        }

        router.replace(`/(tabs)/meals/${recipe.data.id}`);
      }
    } catch {
      setFormError('Something went wrong saving your changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (recipe.isLoading || steps.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (recipe.error || !recipe.data) {
    return (
      <Screen>
        <ErrorState message="Couldn't load this recipe." onRetry={() => recipe.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        {recipe.data.source_type === 'generated' ? (
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            Editing a generated recipe saves your changes as a new personal copy.
          </Text>
        ) : null}

        <TextField label="Title" value={title} onChangeText={setTitle} />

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

        <View className="gap-3">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Steps</Text>
          {stepRows.map((step, index) => (
            <View
              key={step.key}
              className="gap-2 rounded-2xl border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark"
            >
              <TextField
                label={`Step ${index + 1}`}
                value={step.text}
                onChangeText={(value) =>
                  setStepRows((current) =>
                    current.map((s) => (s.key === step.key ? { ...s, text: value } : s)),
                  )
                }
                multiline
              />

              <Text className="text-xs text-text-muted dark:text-text-muted-dark">
                {step.photoUrl
                  ? 'Photo attached'
                  : step.videoUrl
                    ? 'Video attached'
                    : 'No photo or video -- a standard photo will show in Cook Mode instead.'}
              </Text>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Button
                    label="Add photo"
                    variant="secondary"
                    onPress={() => handleAddStepPhoto(step.key)}
                    loading={uploadingStepKey === step.key}
                  />
                </View>
                <View className="flex-1">
                  <Button
                    label="Add video"
                    variant="secondary"
                    onPress={() => handleAddStepVideo(step.key)}
                    loading={uploadingStepKey === step.key}
                  />
                </View>
                {step.photoUrl || step.videoUrl ? (
                  <View className="flex-1">
                    <Button
                      label="Remove"
                      variant="secondary"
                      onPress={() =>
                        setStepRows((current) =>
                          current.map((s) =>
                            s.key === step.key ? { ...s, photoUrl: null, videoUrl: null } : s,
                          ),
                        )
                      }
                    />
                  </View>
                ) : null}
              </View>

              {stepRows.length > 1 ? (
                <Button
                  label="Remove step"
                  variant="destructive"
                  onPress={() =>
                    setStepRows((current) => current.filter((s) => s.key !== step.key))
                  }
                />
              ) : null}
            </View>
          ))}
          <Button
            label="Add another step"
            variant="secondary"
            onPress={() =>
              setStepRows((current) => [
                ...current,
                { key: `${Date.now()}`, text: '', photoUrl: null, videoUrl: null },
              ])
            }
          />
        </View>

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}

        <Button label="Save changes" onPress={handleSave} loading={saving} />
      </ScrollView>
    </Screen>
  );
}
