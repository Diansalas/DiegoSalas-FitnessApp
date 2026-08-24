-- Admin-curated exercise library seed. demo_video_url is null for all rows
-- (no back-office upload UI exists yet) -- exercise detail/library screens
-- must render a "no demo video yet" empty state instead of a broken player.
-- Substitution links follow workout-programming-rules' example chains plus
-- reasonable extras, wired in a second pass since substitute_exercise_id is
-- self-referencing (matched by name, unique within this migration).

insert into public.exercises (name, muscle_group, equipment, instructions) values
  ('Barbell Bench Press', 'chest', array['barbell','bench'], 'Lie on a flat bench with feet planted, grip the bar slightly wider than shoulder-width. Lower the bar to mid-chest with control, then press it back up to full arm extension without flaring elbows past 75 degrees.'),
  ('Dumbbell Bench Press', 'chest', array['dumbbell','bench'], 'Lie on a flat bench holding a dumbbell in each hand at chest level. Press both dumbbells up until arms are extended, then lower with control until upper arms are just below parallel to the floor.'),
  ('Push-Up', 'chest', array['bodyweight'], 'Start in a plank position with hands slightly wider than shoulders. Lower your chest toward the floor keeping your body in a straight line, then push back up to full extension.'),
  ('Incline Dumbbell Press', 'chest', array['dumbbell','bench'], 'Set a bench to a 30-45 degree incline and press a dumbbell in each hand from shoulder height to full extension above your upper chest, then lower with control.'),

  ('Barbell Bent-Over Row', 'back', array['barbell'], 'Hinge at the hips with a flat back, holding a barbell with an overhand grip. Pull the bar to your lower ribcage, squeezing your shoulder blades together, then lower with control.'),
  ('Seated Cable Row', 'back', array['cable machine'], 'Sit at a cable row station with knees slightly bent, grip the handle, and pull it to your torso while keeping your back straight, then extend your arms back out with control.'),
  ('Pull-Up', 'back', array['pull-up bar','bodyweight'], 'Hang from a pull-up bar with an overhand grip slightly wider than shoulders. Pull your chin above the bar by driving your elbows down and back, then lower with control to a full hang.'),
  ('Lat Pulldown', 'back', array['cable machine'], 'Sit at a lat pulldown station and grip the bar wider than shoulder-width. Pull the bar down to your upper chest while keeping your torso upright, then let it rise back with control.'),
  ('Assisted Pull-Up', 'back', array['assisted pull-up machine'], 'Use an assisted pull-up machine set to counterbalance part of your bodyweight. Perform the same motion as a pull-up, reducing the assistance as you get stronger.'),
  ('Single-Arm Dumbbell Row', 'back', array['dumbbell','bench'], 'Place one knee and hand on a bench for support, holding a dumbbell in the opposite hand. Row the dumbbell to your hip, squeezing your shoulder blade, then lower with control.'),

  ('Barbell Overhead Press', 'shoulders', array['barbell'], 'Stand with the bar at shoulder height and feet hip-width apart. Press the bar straight overhead until arms are fully extended, then lower back to shoulder height with control.'),
  ('Dumbbell Shoulder Press', 'shoulders', array['dumbbell'], 'Sit or stand holding a dumbbell in each hand at shoulder height. Press both dumbbells overhead to full extension, then lower with control back to shoulder height.'),
  ('Lateral Raise', 'shoulders', array['dumbbell'], 'Stand holding a light dumbbell in each hand at your sides. Raise both arms out to the sides until roughly shoulder height, then lower with control.'),

  ('Barbell Curl', 'biceps', array['barbell'], 'Stand holding a barbell with an underhand grip, elbows close to your torso. Curl the bar up toward your shoulders, then lower with control without swinging your torso.'),
  ('Dumbbell Hammer Curl', 'biceps', array['dumbbell'], 'Stand holding a dumbbell in each hand with a neutral (palms-in) grip. Curl both dumbbells up toward your shoulders, then lower with control.'),

  ('Cable Triceps Pushdown', 'triceps', array['cable machine'], 'Stand at a cable station with a bar or rope attachment set high, elbows tucked at your sides. Push the attachment down until arms are fully extended, then let it rise back with control.'),
  ('Overhead Dumbbell Triceps Extension', 'triceps', array['dumbbell'], 'Hold one dumbbell with both hands overhead, elbows pointing forward. Lower the dumbbell behind your head by bending the elbows, then extend back to full overhead extension.'),

  ('Barbell Back Squat', 'quads', array['barbell','squat rack'], 'Set the bar across your upper back, feet shoulder-width apart. Bend your knees and hips to squat down until thighs are at least parallel to the floor, then drive back up to standing.'),
  ('Goblet Squat', 'quads', array['dumbbell'], 'Hold a dumbbell or kettlebell vertically against your chest. Squat down keeping your chest up and knees tracking over your toes, then drive back up to standing.'),
  ('Leg Press', 'quads', array['machine'], 'Sit in the leg press machine with feet shoulder-width on the platform. Lower the platform by bending your knees to about 90 degrees, then press back up without locking your knees out hard.'),
  ('Walking Lunge', 'quads', array['dumbbell','bodyweight'], 'Step forward into a lunge, lowering your back knee toward the floor while keeping your front knee over your ankle. Push off your front foot to step into the next lunge.'),

  ('Conventional Deadlift', 'hamstrings', array['barbell'], 'Stand with feet hip-width apart, bar over mid-foot. Hinge down to grip the bar, keep your back flat, and drive through your heels to stand up straight, then lower with control.'),
  ('Romanian Deadlift', 'hamstrings', array['barbell','dumbbell'], 'Hold a barbell or dumbbells in front of your thighs. Hinge at the hips, pushing them back while lowering the weight along your legs with a slight knee bend, then drive your hips forward to stand back up.'),
  ('Lying Leg Curl', 'hamstrings', array['machine'], 'Lie face down on a leg curl machine with the pad against your lower calves. Curl your heels toward your glutes, then lower back down with control.'),

  ('Barbell Hip Thrust', 'glutes', array['barbell','bench'], 'Sit with your upper back against a bench and a barbell across your hips. Drive your hips up until your body forms a straight line from shoulders to knees, then lower with control.'),
  ('Glute Bridge', 'glutes', array['bodyweight'], 'Lie on your back with knees bent and feet flat on the floor. Drive your hips up by squeezing your glutes until your body forms a straight line, then lower with control.'),
  ('Bulgarian Split Squat', 'glutes', array['dumbbell','bench'], 'Rest one foot behind you on a bench with the other foot forward. Lower your back knee toward the floor by bending your front leg, then push back up through your front heel.'),

  ('Standing Calf Raise', 'calves', array['machine'], 'Stand with the balls of your feet on a raised platform. Rise up onto your toes as high as possible, then lower your heels below the platform level with control.'),
  ('Seated Calf Raise', 'calves', array['machine'], 'Sit at a seated calf raise machine with the pads on your lower thighs. Rise up onto your toes as high as possible, then lower with control.'),

  ('Plank', 'core', array['bodyweight'], 'Hold a forearm plank position with your body in a straight line from head to heels, bracing your core. Hold for time without letting your hips sag or pike.'),
  ('Cable Woodchop', 'core', array['cable machine'], 'Set a cable at high or low position and rotate your torso to pull the handle diagonally across your body, keeping your arms relatively straight. Control the return to the starting position.'),
  ('Hanging Leg Raise', 'core', array['pull-up bar'], 'Hang from a pull-up bar with your legs extended. Raise your legs until roughly parallel to the floor by curling your pelvis, then lower with control.'),

  ('Kettlebell Swing', 'full_body', array['kettlebell'], 'Stand with feet shoulder-width apart holding a kettlebell with both hands. Hinge at the hips to swing the kettlebell back between your legs, then drive your hips forward to swing it up to chest height.'),
  ('Burpee', 'full_body', array['bodyweight'], 'From standing, drop into a squat and place your hands on the floor, kick your feet back into a plank, then return your feet forward and jump up explosively.');

-- Second pass: substitution chains (same movement pattern + muscle group,
-- per workout-programming-rules). Chains are directional (A's substitute is
-- B) matching the skill's example chains exactly, plus reasonable extras
-- covering the remaining muscle groups.
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Dumbbell Bench Press') where name = 'Barbell Bench Press';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Push-Up') where name = 'Dumbbell Bench Press';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Goblet Squat') where name = 'Barbell Back Squat';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Leg Press') where name = 'Goblet Squat';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Romanian Deadlift') where name = 'Conventional Deadlift';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Barbell Hip Thrust') where name = 'Romanian Deadlift';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Lat Pulldown') where name = 'Pull-Up';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Assisted Pull-Up') where name = 'Lat Pulldown';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Seated Cable Row') where name = 'Barbell Bent-Over Row';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Dumbbell Shoulder Press') where name = 'Barbell Overhead Press';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Dumbbell Hammer Curl') where name = 'Barbell Curl';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Overhead Dumbbell Triceps Extension') where name = 'Cable Triceps Pushdown';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Bulgarian Split Squat') where name = 'Walking Lunge';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Seated Calf Raise') where name = 'Standing Calf Raise';
update public.exercises set substitute_exercise_id = (select id from public.exercises where name = 'Burpee') where name = 'Kettlebell Swing';
