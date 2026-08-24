import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

// supabase-js does NOT put the response body into `data` on a non-2xx
// response -- `data` is null and `error` is a FunctionsHttpError whose
// actual JSON body lives on `error.context` (the raw Response). Every
// caller was reading `data?.error`, which is always undefined on failure,
// silently falling back to the SDK's generic "non-2xx status code" message.
// This is the one place that unwraps it correctly.
export async function invokeEdgeFunction<T extends { ok: boolean; error?: string }>(
  name: string,
  body: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });

  if (error) {
    let message = error.message;
    if (error instanceof FunctionsHttpError) {
      try {
        const parsedBody = await error.context.json();
        if (parsedBody?.error) message = parsedBody.error;
      } catch {
        // Response body wasn't JSON -- fall back to the generic SDK message.
      }
    }
    throw new Error(message);
  }

  if (!data?.ok) {
    throw new Error(data?.error ?? 'Request failed');
  }

  return data as T;
}
