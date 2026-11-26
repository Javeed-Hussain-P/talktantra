import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Loader2, Send, RotateCcw, AlertCircle, Trash2 } from 'lucide-react';
import type { SupportedLanguage } from '../types';
import { getBrowserSpeechRecognition } from '../utils/speech';
import { transcribeCitizenAudio } from '../utils/conversation';

interface RecordAndAskProps {
  language: SupportedLanguage;
  disabled?: boolean;
  /** Called with the (possibly edited) question when the citizen presses Send. */
  onSubmit: (text: string) => void;
}

type Stage = 'idle' | 'recording' | 'transcribing' | 'review';

const MAX_SECONDS = 120;
const MAX_BYTES = 10 * 1024 * 1024;
const MIN_BYTES = 800;

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c));
}

export function RecordAndAsk({ language, disabled = false, onSubmit }: RecordAndAskProps) {
  const [stage, setStage] = useState<Stage>('idle');
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [canRetryTranscription, setCanRetryTranscription] = useState(false);
  const [browserListening, setBrowserListening] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<number | null>(null);
  const discardRef = useRef(false);
  const recognitionRef = useRef<{ abort?: () => void; stop: () => void } | null>(null);

  const speechRecognitionAvailable = getBrowserSpeechRecognition() !== null;

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function releaseStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  useEffect(() => {
    return () => {
      discardRef.current = true;
      clearTimer();
      try {
        recorderRef.current?.state !== 'inactive' && recorderRef.current?.stop();
      } catch {
        // ignore
      }
      releaseStream();
      try {
        (recognitionRef.current?.abort ?? recognitionRef.current?.stop)?.call(recognitionRef.current);
      } catch {
        // ignore
      }
    };
  }, []);

  async function transcribe(blob: Blob) {
    setStage('transcribing');
    setError('');
    setCanRetryTranscription(false);
    try {
      const text = await transcribeCitizenAudio(blob, language);
      if (!text.trim()) {
        setStage('idle');
        setError('No clear speech was detected. Please record again, speaking closer to the microphone.');
        return;
      }
      setTranscript(text.trim());
      setStage('review');
    } catch (err) {
      setStage('idle');
      setCanRetryTranscription(true);
      setError(err instanceof Error ? err.message : 'Transcription failed. Please try again.');
    }
  }

  async function startRecording() {
    if (disabled || stage !== 'idle') return;
    setError('');
    setCanRetryTranscription(false);
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Audio recording is not supported in this browser. Please type your question instead.');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Microphone permission was denied or no microphone was found. Please allow microphone access in your browser, or type your question.');
      return;
    }
    streamRef.current = stream;
    chunksRef.current = [];
    discardRef.current = false;
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      clearTimer();
      releaseStream();
      if (discardRef.current) return;
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType || 'audio/webm' });
      chunksRef.current = [];
      if (blob.size < MIN_BYTES) {
        setStage('idle');
        setError('The recording was too short. Please press Record, speak for a few seconds, then press Stop.');
        return;
      }
      if (blob.size > MAX_BYTES) {
        setStage('idle');
        setError('The recording is too large (over 10 MB). Please record a shorter question.');
        return;
      }
      blobRef.current = blob;
      void transcribe(blob);
    };

    recorder.start();
    setSeconds(0);
    setStage('recording');
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS) stopRecording();
        return s + 1;
      });
    }, 1000);
  }

  function stopRecording() {
    const r = recorderRef.current;
    if (r && r.state !== 'inactive') r.stop();
  }

  function discard() {
    discardRef.current = true;
    stopRecording();
    clearTimer();
    releaseStream();
    blobRef.current = null;
    setTranscript('');
    setError('');
    setCanRetryTranscription(false);
    setStage('idle');
  }

  function useBrowserRecognition() {
    const Ctor = getBrowserSpeechRecognition();
    if (!Ctor) return;
    setError('');
    const rec = new Ctor();
    rec.lang = language;
    rec.continuous = false;
    rec.interimResults = false;
    recognitionRef.current = rec;
    let heard = '';
    rec.onresult = (e) => {
      for (let i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript + ' ';
    };
    rec.onerror = (e) => {
      setBrowserListening(false);
      setError(
        e.error === 'not-allowed'
          ? 'Microphone permission was denied. Please allow it, or type your question.'
          : 'Browser speech recognition could not hear you. Please try again or type your question.'
      );
    };
    rec.onend = () => {
      setBrowserListening(false);
      recognitionRef.current = null;
      if (heard.trim()) {
        setTranscript(heard.trim());
        setCanRetryTranscription(false);
        setStage('review');
      }
    };
    try {
      rec.start();
      setBrowserListening(true);
    } catch {
      setError('Could not start browser speech recognition. Please type your question.');
    }
  }

  function send() {
    const text = transcript.trim();
    if (!text) return;
    onSubmit(text);
    setTranscript('');
    blobRef.current = null;
    setStage('idle');
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-3">
      {stage !== 'review' && (
        <>
          <button
            type="button"
            onClick={() => (stage === 'recording' ? stopRecording() : void startRecording())}
            disabled={disabled || stage === 'transcribing'}
            aria-label={stage === 'recording' ? 'Stop recording' : 'Start recording'}
            className={`relative flex items-center justify-center w-24 h-24 rounded-full transition-transform active:scale-95 shadow-lg disabled:opacity-60 ${
              stage === 'recording'
                ? 'bg-red-700 text-white ring-8 ring-red-100 hover:bg-red-800'
                : stage === 'transcribing'
                  ? 'bg-slate-700 text-white cursor-wait'
                  : 'bg-blue-700 text-white ring-8 ring-blue-50 hover:bg-blue-800'
            }`}
          >
            {stage === 'recording' ? (
              <Square className="w-8 h-8 fill-current" aria-hidden="true" />
            ) : stage === 'transcribing' ? (
              <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" />
            ) : (
              <Mic className="w-9 h-9" aria-hidden="true" />
            )}
          </button>
          <p className="text-sm font-semibold text-slate-800" aria-live="polite">
            {stage === 'recording'
              ? `Recording ${mm}:${ss} — press Stop when finished`
              : stage === 'transcribing'
                ? 'Turning your voice into text...'
                : 'Press Record, ask your question, then press Stop'}
          </p>
        </>
      )}

      {stage === 'review' && (
        <div className="w-full text-left space-y-2.5">
          <label htmlFor="record-transcript" className="block text-sm font-bold text-slate-900">
            Check your question (you can edit it)
          </label>
          <textarea
            id="record-transcript"
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            disabled={disabled}
            className="w-full p-3 rounded-xl bg-white border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-blue-700"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={send}
              disabled={disabled || !transcript.trim()}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-40 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send Question</span>
            </button>
            <button
              type="button"
              onClick={() => {
                discard();
                void startRecording();
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Record Again</span>
            </button>
            <button
              type="button"
              onClick={discard}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Discard</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="w-full p-3 rounded-xl bg-red-50 border border-red-200 text-left text-sm text-red-900 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {(canRetryTranscription || speechRecognitionAvailable) && stage === 'idle' && (
            <div className="flex flex-wrap gap-2">
              {canRetryTranscription && blobRef.current && (
                <button
                  type="button"
                  onClick={() => blobRef.current && void transcribe(blobRef.current)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Try Transcription Again</span>
                </button>
              )}
              {speechRecognitionAvailable && (
                <button
                  type="button"
                  onClick={useBrowserRecognition}
                  disabled={browserListening}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg border border-red-300 bg-white text-red-900 text-xs font-semibold hover:bg-red-100 disabled:opacity-60 transition-colors"
                >
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{browserListening ? 'Listening... speak now' : 'Use Browser Speech Recognition Instead'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

