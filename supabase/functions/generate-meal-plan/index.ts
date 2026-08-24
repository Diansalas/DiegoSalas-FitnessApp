// TODO(Meals feature phase): implement the real meal-generation algorithm
// and strict JSON output contract defined in .claude/skills/meal-plan-generator.
// This stub only proves the route exists and is auth-gated; callAIProvider()
// from _shared/ai-provider.ts is what it will call once implemented.

import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    await getAuthedUser(req);

    return new Response(
      JSON.stringify({ ok: false, error: 'generate-meal-plan is not implemented yet' }),
      { status: 501, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: false, error: 'Unexpected error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
