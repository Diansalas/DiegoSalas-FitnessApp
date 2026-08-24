insert into public.exercises (name, muscle_group, equipment, instructions, is_cardio) values
  ('Running', 'full_body', array['none'], 'Run outdoors or on a track at a steady, sustainable pace. Keep your posture upright and breathing controlled; adjust pace to hit your target duration or distance.', true),
  ('Treadmill', 'full_body', array['treadmill'], 'Set the treadmill to a comfortable incline and speed. Maintain a steady pace for your target duration or distance, adjusting speed as needed.', true),
  ('Cycling', 'full_body', array['bicycle'], 'Ride outdoors at a steady, sustainable effort. Keep a consistent cadence and adjust route/pace to hit your target duration or distance.', true),
  ('Stationary Bike', 'full_body', array['stationary bike'], 'Set the bike to a moderate resistance. Pedal at a steady cadence for your target duration or distance, adjusting resistance as needed.', true),
  ('Rowing Machine', 'full_body', array['rowing machine'], 'Use a full-body drive: push with your legs, lean back slightly, then pull the handle to your chest. Maintain a steady stroke rate for your target duration or distance.', true),
  ('Elliptical', 'full_body', array['elliptical machine'], 'Maintain a steady, controlled stride at a moderate resistance for your target duration or distance.', true),
  ('Jump Rope', 'full_body', array['jump rope'], 'Jump rope at a steady rhythm, keeping jumps low and landing softly on the balls of your feet, for your target duration.', true),
  ('Stair Climber', 'full_body', array['stair climber'], 'Step at a steady pace on the stair climber machine, keeping your posture upright, for your target duration.', true),
  ('Swimming', 'full_body', array['pool'], 'Swim continuous laps at a sustainable pace using any stroke, for your target duration or distance.', true);

-- Burpees are commonly used as a cardio/conditioning exercise -- flip the
-- one already seeded in Phase 3 rather than creating a duplicate.
update public.exercises set is_cardio = true where name = 'Burpee';
