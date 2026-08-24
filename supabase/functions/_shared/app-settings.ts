import { createClient } from 'npm:@supabase/supabase-js@2';

// Reads a back-office-editable default with a hardcoded fallback if the row
// is missing/inactive -- lets meal-plan-generator's thresholds live in
// app_settings (ready for a future admin screen) without requiring one to
// exist yet. Reuses the same anon-key-plus-forwarded-JWT pattern as auth.ts;
// RLS already allows any authenticated user to read app_settings.
export async function getAppSetting<T>(authHeader: string, key: string, fallback: T): Promise<T> {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data } = await supabase
    .from('app_settings')
    .select('value')
    .eq('setting_key', key)
    .eq('is_active', true)
    .maybeSingle();

  return (data?.value as T) ?? fallback;
}
