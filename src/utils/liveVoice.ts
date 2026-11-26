import type { SupportedLanguage } from '../types';
import { getBrowserSpeechRecognition, stopAllSpeech, type SpeechRecognitionLike } from './speech';
import { speakResponse } from './conversation';

export type LivePhase = 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking' | 'paused';

export interface LiveVoiceOptions {
  language: SupportedLanguage;
  /** Sends the question through the shared conversation; resolves to the reply text, or null if it failed. */
  ask: (text: string) => Promise<string | null>;
  onPhase: (phase: LivePhase) => void;
  onInterim: (text: string) => void;
  onError: (message: string) => void;
  onSpeechNotice?: (message: string) => void;
}

const MAX_SILENT_RESTARTS = 4;
const DUPLICATE_WINDOW_MS = 4000;
const ECHO_GUARD_MS = 500;

/**
 * Turn-based voice conversation: SpeechRecognition (one utterance at a time) -> AI -> SpeechSynthesis.
 * Recognition is stopped while the assistant speaks so it can never hear itself.
 */
export class LiveVoiceController {
  private opts: LiveVoiceOptions;
  private active = false;
  private paused = false;
  private epoch = 0;
  private rec: SpeechRecognitionLike | null = null;
  private silentRestarts = 0;
  private lastText = '';
  private lastAt = 0;
  private phase: LivePhase = 'idle';

  constructor(opts: LiveVoiceOptions) {
    this.opts = opts;
  }

  static isSupported(): boolean {
    return getBrowserSpeechRecognition() !== null;
  }

  private setPhase(p: LivePhase) {
    this.phase = p;
    this.opts.onPhase(p);
  }

  async start(): Promise<void> {
    if (this.active) return;
    if (!LiveVoiceController.isSupported()) {
      this.opts.onError(
        'Live Voice needs your browser\u2019s speech recognition, which this browser does not provide. Please use Chrome or Edge, or switch to Record & Ask or Text Chat.'
      );
      return;
    }
    this.setPhase('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      this.setPhase('idle');
      this.opts.onError('Microphone permission was denied or no microphone was found. Please allow microphone access in your browser, or use Text Chat.');
      return;
    }
    this.active = true;
    this.paused = false;
    this.silentRestarts = 0;
    this.epoch++;
    this.listen();
  }

  stop() {
    this.active = false;
    this.paused = false;
    this.epoch++;
    this.abortRecognition();
    stopAllSpeech();
    this.opts.onInterim('');
    this.setPhase('idle');
  }

  pause() {
    if (!this.active || this.paused) return;
    this.paused = true;
    this.epoch++;
    this.abortRecognition();
    stopAllSpeech();
    this.opts.onInterim('');
    this.setPhase('paused');
  }

  resume() {
    if (!this.active || !this.paused) return;
    this.paused = false;
    this.silentRestarts = 0;
    this.epoch++;
    this.listen();
  }

  /** Stops the assistant mid-sentence and goes straight back to listening. */
  interrupt() {
    if (!this.active || this.paused) return;
    this.epoch++;
    stopAllSpeech();
    this.abortRecognition();
    this.listen();
  }

  private abortRecognition() {
    const r = this.rec;
    this.rec = null;
    if (!r) return;
    r.onresult = null;
    r.onerror = null;
    r.onend = null;
    try {
      (r.abort ?? r.stop).call(r);
    } catch {
      // already stopped
    }
  }

  private listen(attempt = 0) {
    if (!this.active || this.paused) return;
    const Ctor = getBrowserSpeechRecognition();
    if (!Ctor) return;

    const myEpoch = this.epoch;
    const rec = new Ctor();
    rec.lang = this.opts.language;
    rec.continuous = false; // the browser ends the turn when the speaker pauses
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    this.rec = rec;

    let finalText = '';
    let lastError = '';

    rec.onresult = (event) => {
      if (myEpoch !== this.epoch) return;
      let interim = '';
      let finals = '';
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finals += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      finalText = finals.trim();
      this.opts.onInterim((finals + interim).trim());
    };

    rec.onerror = (event) => {
      if (myEpoch !== this.epoch) return;
      lastError = event.error;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.fail('Microphone or speech recognition permission was denied. Please allow it in your browser settings, or use Record & Ask / Text Chat.');
      } else if (event.error === 'network') {
        this.fail('Speech recognition could not reach your browser\u2019s recognition service (it needs an internet connection). Please switch to Record & Ask or Text Chat.');
      } else if (event.error === 'audio-capture') {
        this.fail('No working microphone was found. Please connect a microphone, or use Text Chat.');
      } else if (event.error === 'language-not-supported') {
        this.fail('Your browser does not support speech recognition for the selected language. Please choose another language, or use Record & Ask.');
      }
    };

    rec.onend = () => {
      if (myEpoch !== this.epoch || this.rec !== rec) return;
      this.rec = null;
      if (!this.active || this.paused) return;
      const text = finalText.trim();
      this.opts.onInterim('');
      if (text) {
        this.silentRestarts = 0;
        void this.handleUtterance(text);
        return;
      }
      // Silence or a browser-side disconnect: listen again, but not forever.
      this.silentRestarts++;
      if (this.silentRestarts >= MAX_SILENT_RESTARTS && lastError !== 'aborted') {
        this.pauseQuietly('Live Voice paused because nothing was heard. Tap Resume when you are ready to speak.');
        return;
      }
      window.setTimeout(() => {
        if (myEpoch === this.epoch) this.listen();
      }, 250);
    };

    try {
      rec.start();
      this.setPhase('listening');
    } catch {
      this.rec = null;
      if (attempt < 2) {
        window.setTimeout(() => {
          if (myEpoch === this.epoch) this.listen(attempt + 1);
        }, 400);
      } else {
        this.fail('Could not start the microphone. Please try again, or use Record & Ask.');
      }
    }
  }

  private pauseQuietly(message: string) {
    this.opts.onError(message);
    this.pause();
  }

  private fail(message: string) {
    this.opts.onError(message);
    this.stop();
  }

  private async handleUtterance(text: string) {
    const myEpoch = this.epoch;
    const now = Date.now();
    const normalized = text.toLowerCase().replace(/\s+/g, ' ').trim();
    if (normalized === this.lastText && now - this.lastAt < DUPLICATE_WINDOW_MS) {
      this.listen(); // same sentence reported twice by the browser: ignore it
      return;
    }
    this.lastText = normalized;
    this.lastAt = now;

    this.setPhase('thinking');
    const reply = await this.opts.ask(text);
    if (myEpoch !== this.epoch || !this.active) return; // stopped, paused or interrupted meanwhile

    if (reply === null) {
      // The error is already shown by the caller. Pause so the citizen can read it and choose to resume.
      this.pause();
      return;
    }

    this.setPhase('speaking');
    await speakResponse(reply, this.opts.language, {
      onError: (m) => this.opts.onSpeechNotice?.(m),
    });
    if (myEpoch !== this.epoch || !this.active || this.paused) return;
    window.setTimeout(() => {
      if (myEpoch === this.epoch && this.active && !this.paused) this.listen();
    }, ECHO_GUARD_MS);
  }

  getPhase(): LivePhase {
    return this.phase;
  }
}

