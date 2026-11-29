import Groq, { toFile } from 'groq-sdk';

/** Model configuration is read from environment variables (never hardcoded secrets). */
export function getModelConfig() {
  const primary = (process.env.GROQ_CHAT_MODEL || 'openai/gpt-oss-20b').trim();
  const fallbacks = (process.env.GROQ_FALLBACK_MODELS ?? 'openai/gpt-oss-20b')
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m && m !== primary);
  const transcribe = (process.env.GROQ_TRANSCRIBE_MODEL || 'whisper-large-v3-turbo').trim();
  const transcribeFallbacks = (process.env.GROQ_TRANSCRIBE_FALLBACKS ?? 'whisper-large-v3')
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m && m !== transcribe);
  return { chat: { primary, fallbacks }, transcribe: { primary: transcribe, fallbacks: transcribeFallbacks } };
}

export type AiErrorCode =
  | 'API_KEY_MISSING'
  | 'API_KEY_INVALID'
  | 'PERMISSION_DENIED'
  | 'RATE_LIMITED'
  | 'DAILY_QUOTA_EXHAUSTED'
  | 'MODEL_OVERLOAD'
  | 'MODEL_UNAVAILABLE'
  | 'PAYLOAD_TOO_LARGE'
  | 'BAD_REQUEST'
  | 'REQUEST_TIMEOUT'
  | 'UPSTREAM_ERROR';

export interface MappedAiError {
  status: number;
  code: AiErrorCode;
  message: string;
  retryable: boolean;
  retryAfterSeconds?: number;
}

export interface RetryOptions {
  endpoint?: string;
  maxRetriesPerModel?: number;
  baseDelayMs?: number;
  /** Longest Retry-After we are willing to wait before giving up or switching model. */
  maxWaitMs?: number;
  timeoutMs?: number;
  sleepFn?: (ms: number) => Promise<void>;
}

export const AI_NOT_CONFIGURED_MESSAGE =
  'AI service is not configured. Please add an API key to enable this feature.';

let cachedClient: Groq | null = null;
let cachedKey = '';

export function isApiKeyConfigured(): boolean {
  return (process.env.GROQ_API_KEY || '').trim().length > 0;
}

export function getAiProviderStatus(): 'configured' | 'key_not_set' {
  return isApiKeyConfigured() ? 'configured' : 'key_not_set';
}

/** Centralized, cached Groq client. The key is only ever read from the server environment. */
export function getGroqClient(): Groq {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) throw new Error(AI_NOT_CONFIGURED_MESSAGE);
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new Groq({ apiKey, maxRetries: 0 });
    cachedKey = apiKey;
  }
  return cachedClient;
}

// ---------- Error handling ----------

interface ErrInfo {
  status: number;
  code: string;
  type: string;
  name: string;
  message: string;
  retryAfterMs: number | null;
}

function headerValue(headers: unknown, name: string): string | null {
  if (!headers) return null;
  const h = headers as { get?: (n: string) => string | null } & Record<string, string>;
  if (typeof h.get === 'function') return h.get(name);
  return h[name] ?? h[name.toLowerCase()] ?? null;
}

function errInfo(error: unknown): ErrInfo {
  const e = (error ?? {}) as {
    status?: number;
    error?: { error?: Record<string, unknown> } & Record<string, unknown>;
    headers?: unknown;
    name?: string;
    message?: string;
  };
  const body = (e.error?.error ?? e.error ?? {}) as { message?: string; code?: string; type?: string };
  const ra = headerValue(e.headers, 'retry-after');
  const raNum = ra ? Number(ra) : NaN;
  return {
    status: typeof e.status === 'number' ? e.status : 0,
    code: String(body.code ?? '').toLowerCase(),
    type: String(body.type ?? '').toLowerCase(),
    name: String(e.name ?? ''),
    message: String(body.message ?? (error instanceof Error ? error.message : error)),
    retryAfterMs: Number.isFinite(raNum) && raNum >= 0 ? Math.ceil(raNum * 1000) : null,
  };
}

export function mapAiError(error: unknown): MappedAiError {
  const i = errInfo(error);
  const retryAfterSeconds = i.retryAfterMs !== null ? Math.max(1, Math.ceil(i.retryAfterMs / 1000)) : undefined;

  if (
    /GROQ_API_KEY is not configured|AI service is not configured/i.test(i.message) ||
    !isApiKeyConfigured()
  ) {
    return {
      status: 503,
      code: 'API_KEY_MISSING',
      message: AI_NOT_CONFIGURED_MESSAGE,
      retryable: false,
    };
  }
  if (i.status === 401 || i.code === 'invalid_api_key') {
    return { status: 401, code: 'API_KEY_INVALID', message: 'The configured GROQ_API_KEY is invalid. Please update it in the server .env file.', retryable: false };
  }
  if (i.status === 429) {
    if (/per day|\bTPD\b|\bRPD\b|daily/i.test(i.message)) {
      return {
        status: 429,
        code: 'DAILY_QUOTA_EXHAUSTED',
        message: 'The free daily AI limit has been reached. Please try again later today or tomorrow. Typed text chat and voice playback in your browser still work for saved answers.',
        retryable: false,
        retryAfterSeconds,
      };
    }
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: `The free AI service is busy (rate limit). Please wait ${retryAfterSeconds ?? 20} seconds and click Try Again.`,
      retryable: true,
      retryAfterSeconds,
    };
  }
  if (i.status === 413) {
    return { status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'This request is too large for the free AI limit. Please send a shorter question or a smaller document.', retryable: false };
  }
  if (i.status === 404 || /model_not_found|decommission|does not exist|model_terms_required/i.test(`${i.code} ${i.message}`) || i.name === 'ModelUnavailable') {
    return { status: 502, code: 'MODEL_UNAVAILABLE', message: 'The selected AI model is not available for this account. Check GROQ_CHAT_MODEL in the server .env file.', retryable: false };
  }
  if (i.status === 403) {
    return { status: 403, code: 'PERMISSION_DENIED', message: 'The Groq API key does not have access to this model or feature.', retryable: false };
  }
  if (i.name === 'APIConnectionTimeoutError' || i.name === 'AbortError' || i.name === 'TimeoutError' || /timed out|timeout|aborted/i.test(i.message)) {
    return { status: 504, code: 'REQUEST_TIMEOUT', message: 'The AI service took too long to respond. Please click Try Again.', retryable: true };
  }
  if (i.status === 400 || i.status === 422) {
    return { status: 502, code: 'BAD_REQUEST', message: 'The AI service could not process this request. Please try again with different input.', retryable: false };
  }
  if (i.status >= 500 || /overloaded|unavailable|over capacity/i.test(i.message)) {
    return { status: 503, code: 'MODEL_OVERLOAD', message: 'The AI model is experiencing temporary high demand. Please wait a few seconds and click Try Again.', retryable: true };
  }
  if (i.name === 'APIConnectionError' || /connection|fetch failed|econnreset|etimedout|enotfound/i.test(i.message)) {
    return { status: 503, code: 'UPSTREAM_ERROR', message: 'Could not reach the AI service. Please check your internet connection and try again.', retryable: true };
  }
  return { status: 500, code: 'UPSTREAM_ERROR', message: 'Unable to process your request right now. Please try again.', retryable: true };
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Runs `call` against each candidate model in order. Honors Retry-After on 429, uses bounded exponential
 * backoff for 5xx/timeouts, fails fast on key errors, and only ever tries models the caller supplies
 * (so it can never silently switch to a different, possibly paid, model).
 */
export async function withRetry<T>(
  models: string[],
  call: (model: string, signal: AbortSignal) => Promise<T>,
  options: RetryOptions = {}
): Promise<{ result: T; model: string }> {
  const { endpoint = 'unknown', maxRetriesPerModel = 2, baseDelayMs = 800, maxWaitMs = 6000, timeoutMs = 25000, sleepFn = defaultSleep } = options;
  let lastError: unknown;

  for (let m = 0; m < models.length; m++) {
    const model = models[m];
    for (let attempt = 0; attempt <= maxRetriesPerModel; attempt++) {
      const started = Date.now();
      try {
        const result = await call(model, AbortSignal.timeout(timeoutMs));
        console.info(`[TalkTantra AI] endpoint=${endpoint} model=${model} attempt=${attempt + 1} status=ok duration=${Date.now() - started}ms`);
        return { result, model };
      } catch (err) {
        lastError = err;
        const mapped = mapAiError(err);
        console.warn(`[TalkTantra AI] endpoint=${endpoint} model=${model} attempt=${attempt + 1} status=error code=${mapped.code} http=${mapped.status} duration=${Date.now() - started}ms`);

        if ((err as { noRetry?: boolean })?.noRetry) throw err;
        if (mapped.code === 'API_KEY_MISSING' || mapped.code === 'API_KEY_INVALID' || mapped.code === 'PERMISSION_DENIED' || mapped.code === 'PAYLOAD_TOO_LARGE') {
          throw err;
        }
        // Retry json_validate_failed (HTTP 400 from Groq when the model misses a JSON brace or hits token cap)
        const rawErrInfo = errInfo(err);
        if (mapped.code === 'BAD_REQUEST' && !/json_validate_failed|failed_generation|max_tokens/i.test(`${rawErrInfo.code} ${rawErrInfo.message}`)) {
          throw err;
        }
        // These are per-model conditions: try the next configured model immediately.
        if (mapped.code === 'MODEL_UNAVAILABLE' || mapped.code === 'DAILY_QUOTA_EXHAUSTED') break;

        if (attempt >= maxRetriesPerModel) break;

        const info = errInfo(err);
        let waitMs = baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
        if (mapped.code === 'RATE_LIMITED' && info.retryAfterMs !== null) {
          waitMs = info.retryAfterMs + 100;
          if (waitMs > maxWaitMs) break; // do not burn the free tier or hold the request open
        }
        await sleepFn(Math.min(waitMs, maxWaitMs));
      }
    }
  }
  throw lastError;
}

// ---------- Model availability (Groq Models API) ----------

let catalogCache: { at: number; ids: Set<string> | null } | null = null;
const CATALOG_TTL_MS = 5 * 60 * 1000;

/** Returns the set of model IDs this key can see, or null when the catalog cannot be reached. */
export async function getAvailableModelIds(force = false): Promise<Set<string> | null> {
  if (!force && catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.ids;
  try {
    const list = await getGroqClient().models.list({ timeout: 10000 });
    const ids = new Set((list.data ?? []).map((m: { id: string }) => m.id));
    catalogCache = { at: Date.now(), ids };
    return ids;
  } catch {
    catalogCache = { at: Date.now(), ids: null };
    return null;
  }
}

async function usableModels(candidates: string[], kind: string): Promise<string[]> {
  const ids = await getAvailableModelIds();
  if (!ids) return candidates; // catalog unreachable: trust configuration
  const usable = candidates.filter((c) => ids.has(c));
  if (usable.length === 0) {
    const e = new Error(`None of the configured ${kind} models are available to this API key.`);
    e.name = 'ModelUnavailable';
    throw e;
  }
  return usable;
}

export async function checkModelAvailability(force = false) {
  const cfg = getModelConfig();
  const wanted = [cfg.chat.primary, ...cfg.chat.fallbacks, cfg.transcribe.primary, ...cfg.transcribe.fallbacks];
  if (!isApiKeyConfigured()) return { catalogReachable: false, error: 'API_KEY_MISSING', models: Object.fromEntries(wanted.map((m) => [m, false])) };
  const ids = await getAvailableModelIds(force);
  return { catalogReachable: Boolean(ids), models: Object.fromEntries(wanted.map((m) => [m, ids ? ids.has(m) : false])), ...(ids ? {} : { error: 'CATALOG_UNREACHABLE' }) };
}

// ---------- Chat completions ----------

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatOptions extends RetryOptions {
  messages: ChatMessage[];
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
}

function chatBody(model: string, o: ChatOptions): Record<string, unknown> {
  return {
    model,
    messages: o.messages,
    temperature: o.temperature ?? 0.4,
    // gpt-oss models count hidden reasoning tokens against this limit, so leave headroom.
    max_completion_tokens: o.maxTokens ?? 1500,
    ...(o.json ? { response_format: { type: 'json_object' } } : {}),
    ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
  };
}

export async function chatCompletion(o: ChatOptions): Promise<{ text: string; model: string }> {
  const groq = getGroqClient();
  const cfg = getModelConfig();
  const models = await usableModels([cfg.chat.primary, ...cfg.chat.fallbacks], 'chat');
  const { result, model } = await withRetry(
    models,
    async (model, signal) =>
      groq.chat.completions.create(chatBody(model, o) as never, { signal, timeout: o.timeoutMs ?? 25000 }),
    o
  );
  const text = (result as unknown as { choices?: Array<{ message?: { content?: string | null } }> }).choices?.[0]?.message?.content ?? '';
  return { text: String(text).trim(), model };
}

export async function streamChatCompletion(o: ChatOptions & { onDelta: (delta: string) => void }): Promise<{ text: string; model: string }> {
  const groq = getGroqClient();
  const cfg = getModelConfig();
  const models = await usableModels([cfg.chat.primary, ...cfg.chat.fallbacks], 'chat');
  const { result, model } = await withRetry(
    models,
    async (model, signal) => {
      let started = false;
      try {
        const stream = (await groq.chat.completions.create({ ...chatBody(model, o), stream: true } as never, {
          signal,
          timeout: o.timeoutMs ?? 25000,
        })) as unknown as AsyncIterable<{ choices?: Array<{ delta?: { content?: string | null } }> }>;
        let text = '';
        for await (const chunk of stream) {
          const d = chunk.choices?.[0]?.delta?.content;
          if (d) {
            started = true;
            text += d;
            o.onDelta(d);
          }
        }
        return text;
      } catch (err) {
        // Never retry once the user has already seen partial output.
        if (started && err && typeof err === 'object') (err as { noRetry?: boolean }).noRetry = true;
        throw err;
      }
    },
    o
  );
  return { text: String(result).trim(), model };
}

/** Minimal real request used by /api/health?checkChat=true (spends a few free-tier tokens). */
export async function checkChat(): Promise<{ ok: boolean; model?: string; code?: AiErrorCode }> {
  try {
    const r = await chatCompletion({ messages: [{ role: 'user', content: 'Reply with OK.' }], maxTokens: 200, maxRetriesPerModel: 0, timeoutMs: 15000, endpoint: '/api/health(chat)' });
    return { ok: true, model: r.model };
  } catch (err) {
    return { ok: false, code: mapAiError(err).code };
  }
}

// ---------- Whisper transcription ----------

const LANGUAGE_ISO: Record<string, string> = {
  'en-IN': 'en',
  'hi-IN': 'hi',
  'ta-IN': 'ta',
  'te-IN': 'te',
  'bn-IN': 'bn',
  'mr-IN': 'mr',
  'kn-IN': 'kn',
};

export async function transcribeAudio(buffer: Buffer, mimeType: string, fileName: string, language: string, o: RetryOptions = {}): Promise<string> {
  const groq = getGroqClient();
  const cfg = getModelConfig();
  const models = await usableModels([cfg.transcribe.primary, ...cfg.transcribe.fallbacks], 'transcription');
  const { result } = await withRetry(
    models,
    async (model, signal) => {
      const file = await toFile(buffer, fileName, { type: mimeType });
      const iso = LANGUAGE_ISO[language];
      return groq.audio.transcriptions.create(
        { file, model, response_format: 'verbose_json', temperature: 0, ...(iso ? { language: iso } : {}) } as never,
        { signal, timeout: o.timeoutMs ?? 30000 }
      );
    },
    { endpoint: '/api/voice/transcribe', timeoutMs: 30000, ...o }
  );
  const r = result as unknown as { text?: string; segments?: Array<{ no_speech_prob?: number }> };
  const text = String(r.text ?? '').trim();
  // Whisper tends to hallucinate short phrases on silence; drop results where every segment is likely silence.
  if (r.segments?.length && r.segments.every((s) => (s.no_speech_prob ?? 0) > 0.85)) return '';
  return text;
}

