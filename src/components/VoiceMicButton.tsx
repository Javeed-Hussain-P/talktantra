import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';
import type { SupportedLanguage } from '../types';
import { getBrowserSpeechRecognition, transcribeAudioBlob } from '../utils/speech';

interface VoiceMicButtonProps {
  language: SupportedLanguage;
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  onError?: (message: string) => void;
  size?: 'hero' | 'compact';
  idleLabel?: string;
  disabled?: boolean;
  /** When true, always record audio and transcribe it on the server instead of using browser speech recognition. */
  forceRecording?: boolean;
}

export function VoiceMicButton({
  language,
  onTranscript,
  onInterim,
  onError,
  size = 'hero',
  idleLabel = 'Tap to Speak',
  disabled = false,
  forceRecording = false,
}: VoiceMicButtonProps) {
  const [status, setStatus] = useState<'idle' | 'listening' | 'transcribing'>('idle');
  const recognitionRef = useRef<InstanceType<
    NonNullable<ReturnType<typeof getBrowserSpeechRecognition>>
  > | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const modeRef = useRef<'speech_api' | 'media_recorder'>('speech_api');

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, []);

  function cleanupMedia() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors on unmount
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function startMediaRecorderFallback() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      modeRef.current = 'media_recorder';

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 400) {
          setStatus('idle');
          onError?.('Recording was too short. Please speak clearly and try again.');
          return;
        }

        setStatus('transcribing');
        try {
          const text = await transcribeAudioBlob(blob, language);
          if (text) {
            onTranscript(text);
          } else {
            onError?.('No speech detected. Please try again.');
          }
        } catch (err) {
          onError?.(err instanceof Error ? err.message : 'Unable to transcribe audio.');
        } finally {
          setStatus('idle');
        }
      };

      recorder.start();
      setStatus('listening');
    } catch {
      setStatus('idle');
      onError?.(
        'Microphone access was blocked or unavailable. Please allow microphone permission in your browser, or type your message below.'
      );
    }
  }

  function handleToggle() {
    if (disabled || status === 'transcribing') return;

    if (status === 'listening') {
      if (modeRef.current === 'speech_api' && recognitionRef.current) {
        recognitionRef.current.stop();
      } else if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    onError?.('');
    finalTranscriptRef.current = '';
    onInterim?.('');

    const SpeechRecognitionCtor = forceRecording ? null : getBrowserSpeechRecognition();
    if (SpeechRecognitionCtor) {
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = language;
        recognition.continuous = true;
        recognition.interimResults = true;
        modeRef.current = 'speech_api';
        recognitionRef.current = recognition;

        recognition.onresult = (event) => {
          let interim = '';
          let finals = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finals += res[0].transcript + ' ';
            } else {
              interim += res[0].transcript;
            }
          }
          finalTranscriptRef.current = finals.trim();
          onInterim?.((finals + interim).trim());
        };

        recognition.onerror = (event) => {
          recognitionRef.current = null;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setStatus('idle');
            onError?.(
              'Microphone permission was denied. Please allow microphone access or type your request.'
            );
            return;
          }
          if (event.error === 'network' || event.error === 'audio-capture') {
            startMediaRecorderFallback();
            return;
          }
          if (event.error === 'no-speech') {
            setStatus('idle');
            onError?.('No speech was detected. Please tap the microphone and speak clearly.');
            return;
          }
          setStatus('idle');
        };

        recognition.onend = () => {
          recognitionRef.current = null;
          onInterim?.('');
          const spoken = finalTranscriptRef.current.trim();
          setStatus('idle');
          if (spoken) {
            onTranscript(spoken);
          }
        };

        recognition.start();
        setStatus('listening');
        return;
      } catch {
        // Fallback to MediaRecorder if SpeechRecognition start fails
      }
    }

    void startMediaRecorderFallback();
  }

  if (size === 'compact') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled || status === 'transcribing'}
        aria-label={status === 'listening' ? 'Stop voice recording' : idleLabel}
        className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3AED] ${
          status === 'listening'
            ? 'bg-red-600 text-white hover:bg-red-700'
            : status === 'transcribing'
              ? 'bg-slate-200 text-slate-700 cursor-wait'
              : 'bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white shadow-sm shadow-purple-600/20 hover:from-[#5B21B6] hover:to-[#6D28D9]'
        }`}
      >
        {status === 'listening' ? (
          <>
            <Square className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Stop Listening</span>
          </>
        ) : status === 'transcribing' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Transcribing...</span>
          </>
        ) : (
          <>
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>{idleLabel}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled || status === 'transcribing'}
        aria-label={status === 'listening' ? 'Stop recording' : idleLabel}
        className={`relative flex items-center justify-center w-24 h-24 rounded-full transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 shadow-lg ${
          status === 'listening'
            ? 'bg-red-700 text-white ring-8 ring-red-100 hover:bg-red-800'
            : status === 'transcribing'
              ? 'bg-slate-700 text-white cursor-wait'
              : 'bg-blue-700 text-white ring-8 ring-blue-50 hover:bg-blue-800'
        }`}
      >
        {status === 'listening' ? (
          <Square className="w-9 h-9 fill-current" aria-hidden="true" />
        ) : status === 'transcribing' ? (
          <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" />
        ) : (
          <Mic className="w-10 h-10" aria-hidden="true" />
        )}
      </button>
      <div className="text-center">
        <p className="text-base font-semibold text-slate-900">
          {status === 'listening'
            ? 'Listening now — tap square when finished'
            : status === 'transcribing'
              ? 'Converting your speech to text...'
              : idleLabel}
        </p>
        <p className="text-sm text-slate-600 mt-0.5">
          {status === 'listening'
            ? 'Speak naturally in your preferred language'
            : 'Works in English, Hindi, Tamil, Telugu, Bengali, Marathi, and Kannada'}
        </p>
      </div>
    </div>
  );
}
