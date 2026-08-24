// The single integration point for every AI call in this app. No screen,
// component, or client-side code calls an AI provider SDK directly --
// everything routes through this function, running only in this Edge
// Function layer. Provider/model/key live in one place (Supabase secrets),
// so switching providers later is a change here, not in feature code.
// See .claude/skills/ai-provider-integration.

import Ajv from 'npm:ajv@8';

const ajv = new Ajv({ allErrors: true, strict: false });

const DEFAULT_MODEL = 'gemini-3.6-flash';
const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 2;
const RETRY_DELAYS_MS = [1_000, 3_000];

export type CallAIProviderRequest = {
  prompt: string;
  systemInstruction?: string;
  /** Base64-encoded image bytes, for a single-image vision call. */
  imageBase64?: string;
  imageMimeType?: string;
  /** Multiple images in one call (e.g. multi-photo fridge-scan extraction) -- must be batched into a single request, never one call per photo. */
  images?: { base64: string; mimeType: string }[];
  /** JSON Schema the response must satisfy. When present, the response is parsed as JSON and validated. */
  responseSchema?: Record<string, unknown>;
  model?: string;
};

export class AIProviderError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'AIProviderError';
  }
}

export async function callAIProvider(request: CallAIProviderRequest): Promise<unknown> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    throw new AIProviderError('GEMINI_API_KEY is not configured');
  }
  const model = request.model ?? Deno.env.get('GEMINI_MODEL') ?? DEFAULT_MODEL;
  const debugLogging = Deno.env.get('AI_DEBUG_LOGGING') === 'true';

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const rawText = await requestOnce(request, model, apiKey);

      if (!request.responseSchema) {
        if (debugLogging) {
          console.log('[ai-provider] request', { model, prompt: request.prompt });
          console.log('[ai-provider] response', { text: rawText });
        }
        return rawText;
      }

      const parsed = parseAndValidate(rawText, request.responseSchema);
      if (parsed.ok) {
        if (debugLogging) {
          console.log('[ai-provider] request', { model, prompt: request.prompt });
          console.log('[ai-provider] response', { parsed: parsed.value });
        }
        return parsed.value;
      }

      // Re-prompt once with the validation error before giving up.
      const retryText = await requestOnce(
        request,
        model,
        apiKey,
        `Your previous response did not match the required schema. Validation error: ${parsed.error}. Respond again with valid JSON matching the schema.`,
      );
      const retryParsed = parseAndValidate(retryText, request.responseSchema);
      if (retryParsed.ok) {
        if (debugLogging) {
          console.log('[ai-provider] request', { model, prompt: request.prompt });
          console.log('[ai-provider] response (after schema retry)', { parsed: retryParsed.value });
        }
        return retryParsed.value;
      }

      throw new AIProviderError(`AI response failed schema validation: ${retryParsed.error}`);
    } catch (error) {
      lastError = error;
      const isLastAttempt = attempt === MAX_RETRIES;
      if (isLastAttempt || !isTransient(error)) {
        break;
      }
      await sleep(RETRY_DELAYS_MS[attempt] ?? 3_000);
    }
  }

  if (lastError instanceof AIProviderError) {
    throw lastError;
  }
  const causeMessage = lastError instanceof Error ? lastError.message : String(lastError);
  console.error('[ai-provider] final failure', causeMessage);
  throw new AIProviderError(`AI provider call failed: ${causeMessage}`, lastError);
}

async function requestOnce(
  request: CallAIProviderRequest,
  model: string,
  apiKey: string,
  extraInstruction?: string,
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const parts: Record<string, unknown>[] = [
      { text: extraInstruction ? `${request.prompt}\n\n${extraInstruction}` : request.prompt },
    ];
    if (request.imageBase64) {
      parts.push({
        inlineData: {
          mimeType: request.imageMimeType ?? 'image/jpeg',
          data: request.imageBase64,
        },
      });
    }
    for (const image of request.images ?? []) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.base64,
        },
      });
    }

    const body: Record<string, unknown> = {
      contents: [{ role: 'user', parts }],
    };
    if (request.systemInstruction) {
      body.systemInstruction = { parts: [{ text: request.systemInstruction }] };
    }
    if (request.responseSchema) {
      body.generationConfig = {
        responseMimeType: 'application/json',
        responseSchema: request.responseSchema,
      };
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      const errorBody = await response.text();
      throw new TransientOrPermanentError(response.status, errorBody);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string') {
      throw new AIProviderError('AI provider returned no text content');
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

function parseAndValidate(
  rawText: string,
  schema: Record<string, unknown>,
): { ok: true; value: unknown } | { ok: false; error: string } {
  let value: unknown;
  try {
    value = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'response was not valid JSON' };
  }

  const validate = ajv.compile(schema);
  if (validate(value)) {
    return { ok: true, value };
  }
  return { ok: false, error: ajv.errorsText(validate.errors) };
}

class TransientOrPermanentError extends Error {
  constructor(
    readonly status: number,
    body: string,
  ) {
    super(`Gemini API error ${status}: ${body}`);
  }
}

function isTransient(error: unknown): boolean {
  if (error instanceof TransientOrPermanentError) {
    return error.status === 429 || error.status >= 500;
  }
  return error instanceof DOMException && error.name === 'AbortError';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
