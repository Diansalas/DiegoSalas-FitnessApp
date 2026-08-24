-- The seeded strength library was heavily gym-equipment-biased -- only 3
-- exercises (Push-Up, Glute Bridge, Plank) were pure bodyweight/no-equipment.
-- A user who selects only "bodyweight"/"none" at AI-coach onboarding (the
-- onboarding form's default) was left with too small and too narrow an
-- exercise pool for the routine generator to build a sane 4-6 day split
-- from -- this is what produced empty days and absurd set/rep numbers as
-- the model tried to force real muscle-group coverage out of 3 exercises.
insert into public.exercises (name, muscle_group, equipment, instructions) values
  ('Bodyweight Squat', 'quads', array['bodyweight'], 'Stand with feet shoulder-width apart. Bend your knees and hips to squat down until thighs are at least parallel to the floor, keeping your chest up, then drive back up to standing.'),
  ('Reverse Lunge', 'quads', array['bodyweight'], 'Step one foot backward into a lunge, lowering your back knee toward the floor while keeping your front knee over your ankle. Push off your back foot to return to standing, then alternate legs.'),
  ('Superman', 'back', array['bodyweight'], 'Lie face down with arms extended overhead. Simultaneously raise your arms, chest, and legs off the floor, squeezing your lower back and glutes, then lower with control.'),
  ('Diamond Push-Up', 'triceps', array['bodyweight'], 'Start in a plank position with hands close together under your chest, forming a diamond shape with your thumbs and index fingers. Lower your chest toward your hands, then push back up to full extension.'),
  ('Pike Push-Up', 'shoulders', array['bodyweight'], 'Start in a downward-dog position with hips raised high and hands shoulder-width apart. Bend your elbows to lower the top of your head toward the floor, then press back up to the starting position.'),
  ('Bodyweight Calf Raise', 'calves', array['bodyweight'], 'Stand with feet hip-width apart, holding onto something for balance if needed. Rise up onto your toes as high as possible, then lower your heels back down with control.'),
  ('Single-Leg Romanian Deadlift', 'hamstrings', array['bodyweight'], 'Stand on one leg with a slight bend in the knee. Hinge at the hips, extending your other leg straight back for balance while lowering your torso toward the floor, then drive your hips forward to stand back up.');

-- Extend the existing substitution chains (per workout-programming-rules)
-- with a no-equipment terminal fallback where one didn't exist yet.
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Bodyweight Squat') where name = 'Leg Press';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Pike Push-Up') where name = 'Dumbbell Shoulder Press';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Diamond Push-Up') where name = 'Overhead Dumbbell Triceps Extension';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Single-Leg Romanian Deadlift') where name = 'Barbell Hip Thrust';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Bodyweight Calf Raise') where name = 'Seated Calf Raise';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Reverse Lunge') where name = 'Bulgarian Split Squat';
