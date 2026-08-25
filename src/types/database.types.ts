export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.15';
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      ai_coach_checkins: {
        Row: {
          adjustment_reasoning: string;
          adjustment_type: string;
          checkin_date: string;
          created_at: string;
          id: string;
          reported_fatigue_level: string | null;
          reported_missed_sessions: number;
          resulting_workout_plan_id: string | null;
          updated_at: string;
          updated_goal: string | null;
          updated_training_days_per_week: number | null;
          user_id: string;
        };
        Insert: {
          adjustment_reasoning: string;
          adjustment_type: string;
          checkin_date?: string;
          created_at?: string;
          id?: string;
          reported_fatigue_level?: string | null;
          reported_missed_sessions?: number;
          resulting_workout_plan_id?: string | null;
          updated_at?: string;
          updated_goal?: string | null;
          updated_training_days_per_week?: number | null;
          user_id: string;
        };
        Update: {
          adjustment_reasoning?: string;
          adjustment_type?: string;
          checkin_date?: string;
          created_at?: string;
          id?: string;
          reported_fatigue_level?: string | null;
          reported_missed_sessions?: number;
          resulting_workout_plan_id?: string | null;
          updated_at?: string;
          updated_goal?: string | null;
          updated_training_days_per_week?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_coach_checkins_resulting_workout_plan_id_fkey';
            columns: ['resulting_workout_plan_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plans';
            referencedColumns: ['id'];
          },
        ];
      };
      ai_coach_profile: {
        Row: {
          created_at: string;
          equipment_available: string[];
          experience_level: string;
          id: string;
          injuries_limitations: Json;
          primary_goal: string;
          session_length_minutes: number;
          training_days_per_week: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          equipment_available?: string[];
          experience_level: string;
          id?: string;
          injuries_limitations?: Json;
          primary_goal: string;
          session_length_minutes: number;
          training_days_per_week: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          equipment_available?: string[];
          experience_level?: string;
          id?: string;
          injuries_limitations?: Json;
          primary_goal?: string;
          session_length_minutes?: number;
          training_days_per_week?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          is_active: boolean;
          setting_key: string;
          updated_at: string;
          value: Json;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          setting_key: string;
          updated_at?: string;
          value: Json;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          setting_key?: string;
          updated_at?: string;
          value?: Json;
        };
        Relationships: [];
      };
      coach_client_links: {
        Row: {
          client_email: string;
          client_id: string;
          coach_id: string;
          created_at: string;
          id: string;
          invited_at: string;
          responded_at: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          client_email: string;
          client_id: string;
          coach_id: string;
          created_at?: string;
          id?: string;
          invited_at?: string;
          responded_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          client_email?: string;
          client_id?: string;
          coach_id?: string;
          created_at?: string;
          id?: string;
          invited_at?: string;
          responded_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      exercise_logs: {
        Row: {
          created_at: string;
          distance_km: number | null;
          duration_seconds: number | null;
          exercise_id: string;
          id: string;
          logged_at: string;
          notes: string | null;
          reps: number | null;
          rpe: number | null;
          set_number: number;
          updated_at: string;
          user_id: string;
          weight_kg: number | null;
          workout_plan_exercise_id: string | null;
          workout_session_id: string;
        };
        Insert: {
          created_at?: string;
          distance_km?: number | null;
          duration_seconds?: number | null;
          exercise_id: string;
          id?: string;
          logged_at?: string;
          notes?: string | null;
          reps?: number | null;
          rpe?: number | null;
          set_number: number;
          updated_at?: string;
          user_id: string;
          weight_kg?: number | null;
          workout_plan_exercise_id?: string | null;
          workout_session_id: string;
        };
        Update: {
          created_at?: string;
          distance_km?: number | null;
          duration_seconds?: number | null;
          exercise_id?: string;
          id?: string;
          logged_at?: string;
          notes?: string | null;
          reps?: number | null;
          rpe?: number | null;
          set_number?: number;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number | null;
          workout_plan_exercise_id?: string | null;
          workout_session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exercise_logs_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'exercise_logs_workout_plan_exercise_id_fkey';
            columns: ['workout_plan_exercise_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plan_exercises';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'exercise_logs_workout_session_id_fkey';
            columns: ['workout_session_id'];
            isOneToOne: false;
            referencedRelation: 'workout_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      exercises: {
        Row: {
          created_at: string;
          demo_video_url: string | null;
          equipment: string[];
          id: string;
          instructions: string;
          is_active: boolean;
          is_cardio: boolean;
          muscle_group: string;
          name: string;
          substitute_exercise_id: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          demo_video_url?: string | null;
          equipment?: string[];
          id?: string;
          instructions: string;
          is_active?: boolean;
          is_cardio?: boolean;
          muscle_group: string;
          name: string;
          substitute_exercise_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          demo_video_url?: string | null;
          equipment?: string[];
          id?: string;
          instructions?: string;
          is_active?: boolean;
          is_cardio?: boolean;
          muscle_group?: string;
          name?: string;
          substitute_exercise_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exercises_substitute_exercise_id_fkey';
            columns: ['substitute_exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      fridge_scans: {
        Row: {
          created_at: string;
          extracted_ingredients: Json;
          id: string;
          notes: string | null;
          photo_paths: string[];
          photo_retained: boolean;
          reviewed_at: string | null;
          reviewed_ingredients: Json | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          extracted_ingredients?: Json;
          id?: string;
          notes?: string | null;
          photo_paths?: string[];
          photo_retained?: boolean;
          reviewed_at?: string | null;
          reviewed_ingredients?: Json | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          extracted_ingredients?: Json;
          id?: string;
          notes?: string | null;
          photo_paths?: string[];
          photo_retained?: boolean;
          reviewed_at?: string | null;
          reviewed_ingredients?: Json | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ingredients: {
        Row: {
          common_unit: string | null;
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          common_unit?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          common_unit?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      meal_plan_days: {
        Row: {
          created_at: string;
          id: string;
          plan_date: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          plan_date: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          plan_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      meal_plan_entries: {
        Row: {
          created_at: string;
          id: string;
          ingredients_to_buy: Json | null;
          meal_plan_day_id: string;
          meal_slot_id: string;
          recipe_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          ingredients_to_buy?: Json | null;
          meal_plan_day_id: string;
          meal_slot_id: string;
          recipe_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          ingredients_to_buy?: Json | null;
          meal_plan_day_id?: string;
          meal_slot_id?: string;
          recipe_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meal_plan_entries_meal_plan_day_id_fkey';
            columns: ['meal_plan_day_id'];
            isOneToOne: false;
            referencedRelation: 'meal_plan_days';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meal_plan_entries_meal_slot_id_fkey';
            columns: ['meal_slot_id'];
            isOneToOne: false;
            referencedRelation: 'meal_slots';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meal_plan_entries_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      meal_slots: {
        Row: {
          calorie_percentage: number | null;
          created_at: string;
          id: string;
          is_active: boolean;
          label: string;
          slot_time: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          calorie_percentage?: number | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label: string;
          slot_time: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          calorie_percentage?: number | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label?: string;
          slot_time?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      measurements: {
        Row: {
          body_measurements: Json | null;
          created_at: string;
          id: string;
          measured_at: string;
          notes: string | null;
          updated_at: string;
          user_id: string;
          weight_kg: number | null;
        };
        Insert: {
          body_measurements?: Json | null;
          created_at?: string;
          id?: string;
          measured_at?: string;
          notes?: string | null;
          updated_at?: string;
          user_id: string;
          weight_kg?: number | null;
        };
        Update: {
          body_measurements?: Json | null;
          created_at?: string;
          id?: string;
          measured_at?: string;
          notes?: string | null;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          activity_level: string | null;
          activity_multiplier: number | null;
          age_years: number | null;
          bmr: number | null;
          calorie_target: number | null;
          calorie_target_is_custom: boolean;
          carb_g_target: number | null;
          created_at: string;
          diet_stage: string | null;
          dietary_restrictions: string[];
          display_name: string | null;
          email: string;
          fat_g_target: number | null;
          goal: string | null;
          height_cm: number | null;
          id: string;
          meal_reminders_enabled: boolean;
          nutrition_calculated_at: string | null;
          pantry_staples: Json | null;
          protein_g_target: number | null;
          role: string;
          sex: string | null;
          tdee: number | null;
          units: string;
          updated_at: string;
          workout_reminder_time: string;
          workout_reminders_enabled: boolean;
        };
        Insert: {
          activity_level?: string | null;
          activity_multiplier?: number | null;
          age_years?: number | null;
          bmr?: number | null;
          calorie_target?: number | null;
          calorie_target_is_custom?: boolean;
          carb_g_target?: number | null;
          created_at?: string;
          diet_stage?: string | null;
          dietary_restrictions?: string[];
          display_name?: string | null;
          email: string;
          fat_g_target?: number | null;
          goal?: string | null;
          height_cm?: number | null;
          id: string;
          meal_reminders_enabled?: boolean;
          nutrition_calculated_at?: string | null;
          pantry_staples?: Json | null;
          protein_g_target?: number | null;
          role?: string;
          sex?: string | null;
          tdee?: number | null;
          units?: string;
          updated_at?: string;
          workout_reminder_time?: string;
          workout_reminders_enabled?: boolean;
        };
        Update: {
          activity_level?: string | null;
          activity_multiplier?: number | null;
          age_years?: number | null;
          bmr?: number | null;
          calorie_target?: number | null;
          calorie_target_is_custom?: boolean;
          carb_g_target?: number | null;
          created_at?: string;
          diet_stage?: string | null;
          dietary_restrictions?: string[];
          display_name?: string | null;
          email?: string;
          fat_g_target?: number | null;
          goal?: string | null;
          height_cm?: number | null;
          id?: string;
          meal_reminders_enabled?: boolean;
          nutrition_calculated_at?: string | null;
          pantry_staples?: Json | null;
          protein_g_target?: number | null;
          role?: string;
          sex?: string | null;
          tdee?: number | null;
          units?: string;
          updated_at?: string;
          workout_reminder_time?: string;
          workout_reminders_enabled?: boolean;
        };
        Relationships: [];
      };
      progress_photos: {
        Row: {
          created_at: string;
          id: string;
          notes: string | null;
          photo_path: string;
          taken_at: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          photo_path: string;
          taken_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          photo_path?: string;
          taken_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      recipe_steps: {
        Row: {
          created_at: string;
          duration_seconds: number | null;
          id: string;
          photo_url: string | null;
          recipe_id: string;
          step_order: number;
          step_text: string;
          updated_at: string;
          user_id: string;
          video_url: string | null;
        };
        Insert: {
          created_at?: string;
          duration_seconds?: number | null;
          id?: string;
          photo_url?: string | null;
          recipe_id: string;
          step_order: number;
          step_text: string;
          updated_at?: string;
          user_id: string;
          video_url?: string | null;
        };
        Update: {
          created_at?: string;
          duration_seconds?: number | null;
          id?: string;
          photo_url?: string | null;
          recipe_id?: string;
          step_order?: number;
          step_text?: string;
          updated_at?: string;
          user_id?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_steps_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      recipes: {
        Row: {
          calories: number;
          carb_g: number;
          created_at: string;
          external_video_url: string | null;
          fat_g: number;
          favorited: boolean;
          forked_from_recipe_id: string | null;
          healthy_tags: string[];
          hero_photo_url: string | null;
          id: string;
          ingredients: Json;
          match_quality: string | null;
          prep_time_bucket: number;
          prep_time_minutes: number;
          protein_g: number;
          servings: number;
          source_type: string;
          title: string;
          total_time_minutes: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          calories: number;
          carb_g: number;
          created_at?: string;
          external_video_url?: string | null;
          fat_g: number;
          favorited?: boolean;
          forked_from_recipe_id?: string | null;
          healthy_tags?: string[];
          hero_photo_url?: string | null;
          id?: string;
          ingredients?: Json;
          match_quality?: string | null;
          prep_time_bucket: number;
          prep_time_minutes: number;
          protein_g: number;
          servings?: number;
          source_type: string;
          title: string;
          total_time_minutes: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          calories?: number;
          carb_g?: number;
          created_at?: string;
          external_video_url?: string | null;
          fat_g?: number;
          favorited?: boolean;
          forked_from_recipe_id?: string | null;
          healthy_tags?: string[];
          hero_photo_url?: string | null;
          id?: string;
          ingredients?: Json;
          match_quality?: string | null;
          prep_time_bucket?: number;
          prep_time_minutes?: number;
          protein_g?: number;
          servings?: number;
          source_type?: string;
          title?: string;
          total_time_minutes?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipes_forked_from_recipe_id_fkey';
            columns: ['forked_from_recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_plan_days: {
        Row: {
          created_at: string;
          day_of_week: number;
          id: string;
          label: string;
          updated_at: string;
          user_id: string;
          workout_plan_id: string;
        };
        Insert: {
          created_at?: string;
          day_of_week: number;
          id?: string;
          label: string;
          updated_at?: string;
          user_id: string;
          workout_plan_id: string;
        };
        Update: {
          created_at?: string;
          day_of_week?: number;
          id?: string;
          label?: string;
          updated_at?: string;
          user_id?: string;
          workout_plan_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_plan_days_workout_plan_id_fkey';
            columns: ['workout_plan_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plans';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_plan_exercises: {
        Row: {
          created_at: string;
          exercise_id: string;
          exercise_order: number;
          id: string;
          notes: string | null;
          target_distance_km: number | null;
          target_duration_seconds: number | null;
          target_reps_max: number | null;
          target_reps_min: number | null;
          target_rest_seconds: number | null;
          target_sets: number | null;
          updated_at: string;
          user_id: string;
          workout_plan_day_id: string;
        };
        Insert: {
          created_at?: string;
          exercise_id: string;
          exercise_order: number;
          id?: string;
          notes?: string | null;
          target_distance_km?: number | null;
          target_duration_seconds?: number | null;
          target_reps_max?: number | null;
          target_reps_min?: number | null;
          target_rest_seconds?: number | null;
          target_sets?: number | null;
          updated_at?: string;
          user_id: string;
          workout_plan_day_id: string;
        };
        Update: {
          created_at?: string;
          exercise_id?: string;
          exercise_order?: number;
          id?: string;
          notes?: string | null;
          target_distance_km?: number | null;
          target_duration_seconds?: number | null;
          target_reps_max?: number | null;
          target_reps_min?: number | null;
          target_rest_seconds?: number | null;
          target_sets?: number | null;
          updated_at?: string;
          user_id?: string;
          workout_plan_day_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_plan_exercises_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_plan_exercises_workout_plan_day_id_fkey';
            columns: ['workout_plan_day_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plan_days';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_plans: {
        Row: {
          created_at: string;
          days_per_week: number;
          id: string;
          is_active: boolean;
          name: string;
          source: string;
          split_type: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          days_per_week: number;
          id?: string;
          is_active?: boolean;
          name: string;
          source?: string;
          split_type: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          days_per_week?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          source?: string;
          split_type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      workout_sessions: {
        Row: {
          completed_at: string | null;
          created_at: string;
          id: string;
          notes: string | null;
          started_at: string;
          updated_at: string;
          user_id: string;
          workout_plan_day_id: string | null;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          started_at?: string;
          updated_at?: string;
          user_id: string;
          workout_plan_day_id?: string | null;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          started_at?: string;
          updated_at?: string;
          user_id?: string;
          workout_plan_day_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_sessions_workout_plan_day_id_fkey';
            columns: ['workout_plan_day_id'];
            isOneToOne: false;
            referencedRelation: 'workout_plan_days';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: { Args: never; Returns: boolean };
      is_coach_of: { Args: { target_client_id: string }; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
