// Generates a single illustrative photo for one recipe step, using a
// Gemini image-generation model. Deliberately a separate function from
// callAIProvider() (supabase/functions/_shared/ai-provider.ts) rather than
// extending it: that shared helper's whole contract is "text/JSON in, parsed
// JSON out" (used by every other AI call in this app), and threading an
// image-bytes-out response through the same function would complicate its
// one job. Same auth/env-var conventions as the rest of the app.

import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

const IMAGE_MODEL = Deno.env.get('GEMINI_IMAGE_MODEL') ?? 'gemini-2.5-flash-image';
const TIMEOUT_MS = 45_000;

type GenerateStepImageRequest = {
  recipeTitle: string;
  stepText: string;
};

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    await getAuthedUser(req);
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const body = (await req.json()) as GenerateStepImageRequest;
    if (!body.stepText?.trim()) {
      return new Response(JSON.stringify({ ok: false, error: 'stepText is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const prompt = `A bright, appetizing, photorealistic food-photography image illustrating this single cooking step for the recipe "${body.recipeTitle}": ${body.stepText}. Overhead or close-up shot, natural lighting, no text or watermarks in the image.`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE'] },
          }),
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('[generate-step-image] Gemini error', response.status, errorBody);
      const quotaExhausted = errorBody.includes('RESOURCE_EXHAUSTED');
      return new Response(
        JSON.stringify({
          ok: false,
          error: quotaExhausted
            ? 'AI image generation needs a paid Gemini plan -- the free tier has no quota for image models. Add a photo or video instead.'
            : `Image generation failed (${response.status})`,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await response.json();
    const imagePart = data?.candidates?.[0]?.content?.parts?.find(
      (part: { inlineData?: { data?: string } }) => part.inlineData?.data,
    );
    if (!imagePart?.inlineData?.data) {
      console.error('[generate-step-image] no image in response', JSON.stringify(data));
      return new Response(
        JSON.stringify({ ok: false, error: 'The model did not return an image.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        imageBase64: imagePart.inlineData.data,
        mimeType: imagePart.inlineData.mimeType ?? 'image/png',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    console.error('[generate-step-image] unexpected error', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
