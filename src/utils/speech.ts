import type { LanguageOption, SupportedLanguage } from '../types';
import { fetchApiJson } from './api';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', label: 'English (India)', nativeLabel: 'English' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'bn-IN', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'kn-IN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
];

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getBrowserSpeechRecognition(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

// ---------- Browser speech synthesis (free, no audio leaves the device) ----------

let speechToken = 0;

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopAllSpeech(): void {
  speechToken++;
  if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener('voiceschanged', done);
      resolve(synth.getVoices());
    };
    synth.addEventListener('voiceschanged', done);
    setTimeout(done, 1200);
  });
}

export function pickVoice(voices: SpeechSynthesisVoice[], language: string): SpeechSynthesisVoice | null {
  const lang = language.toLowerCase();
  const exact = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === lang);
  const prefix = voices.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
  const pool = exact.length ? exact : prefix;
  if (pool.length === 0) return null;
  return pool.find((v) => /natural|online|google/i.test(v.name)) || pool.find((v) => v.localService) || pool[0];
}

function stripForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_#>`~|]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Splits text into short chunks; long utterances are silently cut off by some browsers. */
function chunkForSpeech(text: string, maxLen = 200): string[] {
  const sentences = text.split(/(?<=[.!?।॥])\s+/);
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + ' ' + s).trim().length > maxLen && current) {
      chunks.push(current.trim());
      current = s;
    } else {
      current = (current + ' ' + s).trim();
    }
    while (current.length > maxLen * 1.5) {
      const cut = current.lastIndexOf(' ', maxLen);
      const at = cut > 40 ? cut : maxLen;
      chunks.push(current.slice(0, at).trim());
      current = current.slice(at).trim();
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

/**
 * Reads text aloud with the browser's SpeechSynthesis. The returned promise resolves when speech has
 * finished, failed, or was interrupted by stopAllSpeech().
 */
export async function speakText(text: string, language: SupportedLanguage, options?: SpeakOptions): Promise<void> {
  const clean = stripForSpeech(text);
  if (!clean) return;

  stopAllSpeech();
  const token = speechToken;

  if (!isSpeechSynthesisSupported()) {
    options?.onError?.('Voice playback is not supported in this browser. The reply is shown as text.');
    return;
  }

  const voices = await loadVoices();
  if (token !== speechToken) return;
  const voice = pickVoice(voices, language);
  if (!voice && language !== 'en-IN') {
    const label = SUPPORTED_LANGUAGES.find((l) => l.code === language)?.label || language;
    options?.onError?.(
      `No ${label} voice was found on this device, so the spoken reply may sound wrong. You can install a ${label} voice in your system speech settings. The reply is also shown as text.`
    );
  }

  const chunks = chunkForSpeech(clean);
  await new Promise<void>((resolve) => {
    let index = 0;
    let started = false;
    const finish = (ended: boolean) => {
      if (ended && token === speechToken) options?.onEnd?.();
      resolve();
    };
    const next = () => {
      if (token !== speechToken) return resolve();
      if (index >= chunks.length) return finish(true);
      const u = new SpeechSynthesisUtterance(chunks[index++]);
      u.lang = voice?.lang || language;
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.pitch = 1;
      u.onstart = () => {
        if (!started && token === speechToken) {
          started = true;
          options?.onStart?.();
        }
      };
      u.onend = next;
      u.onerror = (e) => {
        if (e.error === 'interrupted' || e.error === 'canceled' || token !== speechToken) return resolve();
        options?.onError?.('Voice playback failed in this browser. The reply is shown as text.');
        finish(true);
      };
      window.speechSynthesis.speak(u);
    };
    next();
  });
}

export async function transcribeAudioBlob(blob: Blob, language: SupportedLanguage): Promise<string> {
  const formData = new FormData();
  const t = blob.type;
  const ext = t.includes('wav') ? 'wav' : t.includes('mp4') ? 'm4a' : t.includes('ogg') ? 'ogg' : 'webm';
  formData.append('audio', blob, `voice-recording.${ext}`);
  formData.append('language', language);

  const data = await fetchApiJson<{ transcript?: string }>('/api/voice/transcribe', {
    method: 'POST',
    body: formData,
  });
  return data.transcript || '';
}
