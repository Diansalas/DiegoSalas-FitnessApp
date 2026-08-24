// Proves the whole pipeline end-to-end: client -> Edge Function -> Gemini
// -> response. Not a feature -- just the Phase 1 verification artifact for
// the callAIProvider() scaffold in _shared/ai-provider.ts.

import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { callAIProvider, AIProviderError } from '../_shared/ai-provider.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    await getAuthedUser(req);

    const reply = await callAIProvider({
      prompt: 'Reply with exactly the word OK and nothing else.',
    });

    return new Response(JSON.stringify({ ok: true, reply }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (error instanceof AIProviderError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: false, error: 'Unexpected error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
