// Real implementation, per .claude/skills/fridge-photo-extraction. One
// callAIProvider() call for all photos in a scan (never one call per
// photo) -- the client is expected to batch them into a single request.

import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { callAIProvider, AIProviderError } from '../_shared/ai-provider.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

const RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'notes'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'confidence', 'estimated_quantity'],
        properties: {
          name: { type: 'string', minLength: 1 },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          // Gemini's structured-output schema doesn't support JSON-Schema
          // type unions (e.g. ["string", "null"]) -- use "" for unknown
          // instead of null, enforced via the system instruction below.
          estimated_quantity: { type: 'string' },
        },
      },
    },
    notes: { type: 'string' },
  },
};

const SYSTEM_INSTRUCTION = `You identify food ingredients from photos of a fridge, pantry, or freezer.

Rules:
- Only report ingredients you can identify with reasonable confidence. Tag each one "high", "medium", or "low" confidence.
- Refuse to guess on brand-specific products you can't read clearly, fully or mostly obscured items, or anything where identification would be a guess rather than a read -- simply don't include those items.
- Ignore non-food items entirely.
- If multiple photos are provided, merge and deduplicate the results into one list (case-insensitive, treat singular/plural as the same ingredient) before responding.
- If a photo is blurry, too dark, or otherwise unusable, say so honestly in "notes" rather than guessing at its contents.
- If the fridge/pantry appears empty or near-empty, return an honest empty or near-empty list -- do not pad it with guesses.
- A shorter, honest list is better than a longer, partly-invented one.
- Use an empty string for "estimated_quantity" when you can't estimate a quantity -- never omit the field.

Respond only with JSON matching the required schema.`;

type ExtractRequest = {
  images: { base64: string; mimeType: string }[];
};

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    await getAuthedUser(req);

    const body = (await req.json()) as ExtractRequest;
    if (!Array.isArray(body.images) || body.images.length === 0) {
      return new Response(JSON.stringify({ ok: false, error: 'At least one image is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const result = (await callAIProvider({
      prompt:
        'Identify the food ingredients visible across the following photo(s) of a fridge/pantry/freezer.',
      systemInstruction: SYSTEM_INSTRUCTION,
      images: body.images,
      responseSchema: RESPONSE_SCHEMA,
    })) as { items: unknown[]; notes: string };

    return new Response(JSON.stringify({ ok: true, items: result.items, notes: result.notes }), {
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
    console.error('[extract-ingredients] unexpected error', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
