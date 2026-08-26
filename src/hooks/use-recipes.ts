import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys, type RecipeFilters } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { TablesInsert, TablesUpdate } from '@/types/database.types';

export function useRecipes(filters: RecipeFilters = {}) {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.recipes.list(userId ?? '', filters),
    enabled: !!userId,
    queryFn: async () => {
      let query = supabase
        .from('recipes')
        .select('*')
        .eq('user_id', userId!)
        .order('favorited', { ascending: false })
        .order('created_at', { ascending: false });
      if (filters.favoritedOnly) {
        query = query.eq('favorited', true);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useRecipe(recipeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.recipes.detail(recipeId ?? ''),
    enabled: !!recipeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recipes')
        .select('*')
        .eq('id', recipeId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useRecipeSteps(recipeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.recipes.steps(recipeId ?? ''),
    enabled: !!recipeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recipe_steps')
        .select('*')
        .eq('recipe_id', recipeId!)
        .order('step_order', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateRecipeStepMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      stepId: string;
      recipeId: string;
      photoUrl: string | null;
      videoUrl: string | null;
    }) => {
      const { error } = await supabase
        .from('recipe_steps')
        .update({ photo_url: input.photoUrl, video_url: input.videoUrl })
        .eq('id', input.stepId);
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes.steps(variables.recipeId) });
    },
  });
}

type NewStep = Omit<TablesInsert<'recipe_steps'>, 'recipe_id' | 'user_id'>;

// Optional targetUserId defaults to the caller's own id -- lets a coach's
// client-assignment screens attribute a generated recipe to the client
// instead of "self" (see src/app/(tabs)/settings/clients/*).
export function useCreateRecipe(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      recipe: Omit<TablesInsert<'recipes'>, 'user_id'>;
      steps: NewStep[];
    }) => {
      const { data: recipe, error: recipeError } = await supabase
        .from('recipes')
        .insert({ ...input.recipe, user_id: userId! })
        .select()
        .single();
      if (recipeError) throw recipeError;

      if (input.steps.length > 0) {
        const { error: stepsError } = await supabase
          .from('recipe_steps')
          .insert(input.steps.map((step) => ({ ...step, recipe_id: recipe.id, user_id: userId! })));
        if (stepsError) throw stepsError;
      }

      return recipe;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: ['recipes', userId] });
      }
    },
  });
}

export function useUpdateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: TablesUpdate<'recipes'> }) => {
      const { data, error } = await supabase
        .from('recipes')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: ['recipes', data.user_id] });
    },
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, favorited }: { id: string; favorited: boolean }) => {
      const { data, error } = await supabase
        .from('recipes')
        .update({ favorited })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: ['recipes', data.user_id] });
    },
  });
}
