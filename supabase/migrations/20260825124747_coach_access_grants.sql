-- Additive coach access -- every existing policy stays exactly as-is for
-- solo use. A coach only ever sees/touches a client's row here if
-- is_coach_of(that client's user_id) is true (accepted link + caller is
-- genuinely role='coach').

-- Read-only: what a coach needs to *build* a plan matched to the client,
-- the same inputs the client's own screens already compute for themselves.
create policy "coaches can read client profiles"
  on public.profiles for select using (public.is_coach_of(id));
create policy "coaches can read client meal slots"
  on public.meal_slots for select using (public.is_coach_of(user_id));
create policy "coaches can read client ai coach profile"
  on public.ai_coach_profile for select using (public.is_coach_of(user_id));
-- Completion-status visibility only -- deliberately no exercise_logs grant,
-- keeping the "assign only, not full visibility" boundary.
create policy "coaches can read client workout sessions"
  on public.workout_sessions for select using (public.is_coach_of(user_id));

-- Read/write: what a coach assigns to a client, attributed to the
-- client's own user_id (so every existing client-side query/hook that
-- scopes by "my own user_id" sees it transparently, no special-casing).
create policy "coaches can read client meal plan days"
  on public.meal_plan_days for select using (public.is_coach_of(user_id));
create policy "coaches can insert client meal plan days"
  on public.meal_plan_days for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client meal plan days"
  on public.meal_plan_days for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));

create policy "coaches can read client meal plan entries"
  on public.meal_plan_entries for select using (public.is_coach_of(user_id));
create policy "coaches can insert client meal plan entries"
  on public.meal_plan_entries for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client meal plan entries"
  on public.meal_plan_entries for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));

create policy "coaches can read client recipes"
  on public.recipes for select using (public.is_coach_of(user_id));
create policy "coaches can insert client recipes"
  on public.recipes for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client recipes"
  on public.recipes for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));

-- Recipe steps are inserted alongside a recipe (useCreateRecipe writes
-- both) -- same grant needed here or that insert would partially fail.
create policy "coaches can read client recipe steps"
  on public.recipe_steps for select using (public.is_coach_of(user_id));
create policy "coaches can insert client recipe steps"
  on public.recipe_steps for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client recipe steps"
  on public.recipe_steps for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));

create policy "coaches can read client workout plans"
  on public.workout_plans for select using (public.is_coach_of(user_id));
create policy "coaches can insert client workout plans"
  on public.workout_plans for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client workout plans"
  on public.workout_plans for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));

create policy "coaches can read client workout plan days"
  on public.workout_plan_days for select using (public.is_coach_of(user_id));
create policy "coaches can insert client workout plan days"
  on public.workout_plan_days for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client workout plan days"
  on public.workout_plan_days for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));

create policy "coaches can read client workout plan exercises"
  on public.workout_plan_exercises for select using (public.is_coach_of(user_id));
create policy "coaches can insert client workout plan exercises"
  on public.workout_plan_exercises for insert with check (public.is_coach_of(user_id));
create policy "coaches can update client workout plan exercises"
  on public.workout_plan_exercises for update using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));
