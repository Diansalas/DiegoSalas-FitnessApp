import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { getTodayISO } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';

export type MealPlanEntryWithRelations = Tables<'meal_plan_entries'> & {
  recipe: Tables<'recipes'> | null;
  meal_slot: Tables<'meal_slots'>;
};

export function useTodayMealPlan() {
  const { session } = useSession();
  const userId = session?.user.id;
  const todayISO = getTodayISO();

  return useQuery({
    queryKey: queryKeys.mealPlanDay(userId ?? '', todayISO),
    enabled: !!userId,
    queryFn: async () => {
      const { data: day, error: dayError } = await supabase
        .from('meal_plan_days')
        .select('*')
        .eq('user_id', userId!)
        .eq('plan_date', todayISO)
        .maybeSingle();
      if (dayError) throw dayError;
      if (!day) {
        return { day: null, entries: [] as MealPlanEntryWithRelations[] };
      }

      const { data: entries, error: entriesError } = await supabase
        .from('meal_plan_entries')
        .select('*, recipe:recipes(*), meal_slot:meal_slots(*)')
        .eq('meal_plan_day_id', day.id);
      if (entriesError) throw entriesError;

      return { day, entries: (entries ?? []) as unknown as MealPlanEntryWithRelations[] };
    },
  });
}

// Get-or-create today's meal_plan_days row. Called right before writing
// entries into it (generation results, manual "assign to today"). Optional
// targetUserId defaults to the caller's own id -- lets a coach assign a
// meal plan to a client (see src/app/(tabs)/settings/clients/*).
export function useEnsureTodayMealPlanDay(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;

  return useMutation({
    mutationFn: async () => {
      const todayISO = getTodayISO();
      const { data, error } = await supabase
        .from('meal_plan_days')
        .upsert({ user_id: userId!, plan_date: todayISO }, { onConflict: 'user_id,plan_date' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpsertMealPlanEntry(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      mealPlanDayId: string;
      mealSlotId: string;
      recipeId: string;
      ingredientsToBuy?: { name: string; quantity: string }[];
    }) => {
      const { data, error } = await supabase
        .from('meal_plan_entries')
        .upsert(
          {
            user_id: userId!,
            meal_plan_day_id: input.mealPlanDayId,
            meal_slot_id: input.mealSlotId,
            recipe_id: input.recipeId,
            ingredients_to_buy: input.ingredientsToBuy ?? null,
          },
          { onConflict: 'meal_plan_day_id,meal_slot_id' },
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.mealPlanDay(userId, getTodayISO()) });
      }
    },
  });
}
