import type { SuggestedDraftPayload, SupportedLanguage, VoiceChatMessage } from '../types';
import { ApiError, fetchApiJson } from './api';
import { speakText, transcribeAudioBlob, type SpeakOptions } from './speech';

export interface CitizenAnswer {
  reply: string;
  suggestedDraft: SuggestedDraftPayload | null;
}

export interface CitizenRequestInput {
  message: string;
  language: SupportedLanguage;
  history: VoiceChatMessage[];
  activeContext?: string | null;
  userName?: string;
}

/**
 * Keeps the shared conversation small enough for the free AI tier: last turns only, capped length.
 * Text Chat, Live Voice and Record & Ask all send history through this one function.
 */
export function manageConversationHistory(
  messages: VoiceChatMessage[],
  maxTurns = 12,
  maxChars = 5000
): Array<{ role: 'user' | 'assistant'; text: string }> {
  const clean = messages
    .filter((m) => m.text && m.text.trim())
    .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 1200) }))
    .slice(-maxTurns);
  let total = 0;
  const kept: Array<{ role: 'user' | 'assistant'; text: string }> = [];
  for (let i = clean.length - 1; i >= 0; i--) {
    total += clean[i].text.length;
    if (total > maxChars) break;
    kept.unshift(clean[i]);
  }
  return kept;
}

function statusForCode(code?: string): number {
  if (code === 'RATE_LIMITED' || code === 'DAILY_QUOTA_EXHAUSTED') return 429;
  if (code === 'API_KEY_INVALID') return 401;
  if (code === 'API_KEY_MISSING' || code === 'MODEL_OVERLOAD' || code === 'UPSTREAM_ERROR') return 503;
  if (code === 'REQUEST_TIMEOUT') return 504;
  return 500;
}

/**
 * Single entry point for every question (typed, live-spoken or recorded). Streams the reply text when
 * `onDelta` is given and falls back to the plain JSON endpoint if streaming is unavailable.
 */
export async function generateCitizenResponse(
  input: CitizenRequestInput,
  hooks: { onDelta?: (text: string) => void } = {}
): Promise<CitizenAnswer> {
  const payload = JSON.stringify({
    message: input.message,
    language: input.language,
    history: manageConversationHistory(input.history),
    activeContext: input.activeContext || undefined,
    userName: input.userName?.trim() || undefined,
  });
  const init: RequestInit = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload };

  if (!hooks.onDelta) {
    const data = await fetchApiJson<{ reply?: string; suggestedDraft?: SuggestedDraftPayload | null }>('/api/voice/chat', init);
    return { reply: data.reply || '', suggestedDraft: data.suggestedDraft || null };
  }

  let res: Response;
  try {
    res = await fetch('/api/voice/chat/stream', { ...init, signal: AbortSignal.timeout(70000) });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new ApiError('The request timed out while waiting for the AI response. Please click Try Again.', 504, 'REQUEST_TIMEOUT', true);
    }
    throw new ApiError('Network error: unable to reach the TalkTantra server. Please check your connection and try again.', 0, 'NETWORK_ERROR', true);
  }

  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.includes('text/event-stream') || !res.body) {
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string; retryable?: boolean };
      throw new ApiError(body.error || `Request failed (${res.status}). Please try again.`, res.status, body.code, body.retryable ?? res.status >= 500);
    }
    // Streaming not available (for example behind a buffering proxy): use the JSON endpoint instead.
    return generateCitizenResponse(input);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let final: CitizenAnswer | null = null;

  const handle = (raw: string) => {
    let event = 'message';
    let data = '';
    for (const line of raw.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (!data) return;
    const parsed = JSON.parse(data) as Record<string, unknown>;
    if (event === 'delta') hooks.onDelta?.(String(parsed.text ?? ''));
    else if (event === 'done') {
      final = { reply: String(parsed.reply ?? ''), suggestedDraft: (parsed.suggestedDraft as SuggestedDraftPayload | null) ?? null };
    } else if (event === 'error') {
      const code = typeof parsed.code === 'string' ? parsed.code : undefined;
      throw new ApiError(String(parsed.error || 'Something went wrong. Please try again.'), statusForCode(code), code, parsed.retryable !== false);
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      handle(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 2);
    }
  }
  if (buffer.trim()) handle(buffer);
  if (!final) throw new ApiError('The reply was interrupted. Please click Try Again.', 502, 'STREAM_INTERRUPTED', true);
  return final;
}

/** Sends a recording to Groq Whisper (through the backend) and returns the transcript. */
export async function transcribeCitizenAudio(blob: Blob, language: SupportedLanguage): Promise<string> {
  return transcribeAudioBlob(blob, language);
}

/** Reads a reply aloud with the browser's SpeechSynthesis; resolves when finished or interrupted. */
export function speakResponse(text: string, language: SupportedLanguage, options?: SpeakOptions): Promise<void> {
  return speakText(text, language, options);
}

