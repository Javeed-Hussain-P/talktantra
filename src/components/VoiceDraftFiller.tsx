import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  Check,
  SkipForward,
  Sparkles,
  Loader2,
  X,
  Volume2,
  AlertCircle,
  Send,
  Pause,
  Play,
  ArrowLeft,
} from 'lucide-react';
import type { ActionDraft, SupportedLanguage } from '../types';
import { fetchApiJson } from '../utils/api';
import { speakResponse } from '../utils/conversation';
import {
  getBrowserSpeechRecognition,
  stopAllSpeech,
  type SpeechRecognitionLike,
} from '../utils/speech';

interface QuestionItem {
  id: string;
  field: string;
  label: string;
  kind: 'name' | 'contact' | 'placeholder';
  prompt: string;
  prefill?: string;
}

export interface FilledDraftResult {
  applicantName: string;
  applicantContact: string;
  recipient: string;
  subject: string;
  body: string;
  voiceConfirmation: string;
}

interface VoiceDraftFillerProps {
  draft: ActionDraft;
  language: SupportedLanguage;
  userName?: string;
  onLiveFieldUpdate: (
    updates: Partial<Pick<ActionDraft, 'applicantName' | 'applicantContact' | 'recipient' | 'subject' | 'body'>>
  ) => void;
  onApplied: (filled: FilledDraftResult) => void;
  onClose: () => void;
}

interface FillerStrings {
  intro: string;
  askName: string;
  askContact: string;
  askPlaceholder: (label: string) => string;
  ackPrefix: (val: string) => string;
  finishing: string;
  listening: string;
  speaking: string;
  paused: string;
  doneWords: RegExp;
  skipWords: RegExp;
}

const FILLER_COPY: Record<SupportedLanguage, FillerStrings> = {
  'en-IN': {
    intro: 'I will help you fill this application step by step.',
    askName: 'Please tell me your full name.',
    askContact: 'Now, please tell me your phone number and full address.',
    askPlaceholder: (label) => `Next, please tell me your ${label}.`,
    ackPrefix: (val) => `Got it, ${val}.`,
    finishing: 'Thank you! I am putting all your details into the application now.',
    listening: 'Listening for your answer... just speak naturally',
    speaking: 'TalkTantra is asking you...',
    paused: 'Paused — tap Resume when ready',
    doneWords: /^(done|finish|finished|that'?s all|complete)$/i,
    skipWords: /^(skip|next|pass|leave it)$/i,
  },
  'hi-IN': {
    intro: 'मैं कदम-दर-कदम यह आवेदन भरने में आपकी मदद करूँगा।',
    askName: 'कृपया अपना पूरा नाम बताइए।',
    askContact: 'अब कृपया अपना फोन नंबर और पूरा पता बताइए।',
    askPlaceholder: (label) => `अब कृपया ${label} बताइए।`,
    ackPrefix: (val) => `ठीक है, ${val} दर्ज कर लिया।`,
    finishing: 'धन्यवाद! अब मैं आपकी सभी जानकारी आवेदन में भर रहा हूँ।',
    listening: 'सुन रहा हूँ — कृपया अपना उत्तर बोलिए',
    speaking: 'TalkTantra आपसे पूछ रहा है...',
    paused: 'रुका हुआ है — जारी रखने के लिए दबाएं',
    doneWords: /^(हो गया|पूरा|बस|done|finish)$/i,
    skipWords: /^(छोड़ें|आगे|skip|next)$/i,
  },
  'ta-IN': {
    intro: 'இந்த விண்ணப்பத்தை படிப்படியாக நிரப்ப நான் உதவுகிறேன்.',
    askName: 'தயவுசெய்து உங்கள் முழுப் பெயரைச் சொல்லுங்கள்.',
    askContact: 'இப்போது உங்கள் தொலைபேசி எண் மற்றும் முழு முகவரியைச் சொல்லுங்கள்.',
    askPlaceholder: (label) => `அடுத்ததாக, ${label} பற்றி சொல்லுங்கள்.`,
    ackPrefix: (val) => `சரி, ${val} பதிவு செய்துவிட்டேன்.`,
    finishing: 'நன்றி! இப்போது உங்கள் விவரங்களை விண்ணப்பத்தில் நிரப்புகிறேன்.',
    listening: 'கேட்கிறேன் — இயல்பாகப் பேசுங்கள்',
    speaking: 'TalkTantra கேட்கிறது...',
    paused: 'இடைநிறுத்தப்பட்டது — தொடர தட்டவும்',
    doneWords: /^(முடிந்தது|போதும்|done|finish)$/i,
    skipWords: /^(தவிர்|அடுத்து|skip|next)$/i,
  },
  'te-IN': {
    intro: 'ఈ దరఖాస్తును దశలవారీగా పూరించడంలో నేను మీకు సహాయం చేస్తాను.',
    askName: 'దయచేసి మీ పూర్తి పేరు చెప్పండి.',
    askContact: 'ఇప్పుడు మీ ఫోన్ నంబర్ మరియు పూర్తి చిరునామా చెప్పండి.',
    askPlaceholder: (label) => `తదుపరి, దయచేసి ${label} చెప్పండి.`,
    ackPrefix: (val) => `సరే, ${val} నమోదు చేశాను.`,
    finishing: 'ధన్యవాదాలు! ఇప్పుడు మీ వివరాలతో దరఖాస్తును పూరిస్తున్నాను.',
    listening: 'వింటున్నాను — సహజంగా మాట్లాడండి',
    speaking: 'TalkTantra అడుగుతోంది...',
    paused: 'విరామంలో ఉంది — కొనసాగించడానికి నొక్కండి',
    doneWords: /^(అయిపోయింది|సరిపోతుంది|done|finish)$/i,
    skipWords: /^(దాటవేయి|తదుపరి|skip|next)$/i,
  },
  'bn-IN': {
    intro: 'আমি ধাপে ধাপে এই আবেদনটি পূরণ করতে সাহায্য করব।',
    askName: 'অনুগ্রহ করে আপনার পুরো নাম বলুন।',
    askContact: 'এবার আপনার ফোন নম্বর এবং সম্পূর্ণ ঠিকানা বলুন।',
    askPlaceholder: (label) => `এরপর অনুগ্রহ করে ${label} বলুন।`,
    ackPrefix: (val) => `ঠিক আছে, ${val} লিখে নিয়েছি।`,
    finishing: 'ধন্যবাদ! এখন আমি আপনার সব তথ্য দিয়ে আবেদনটি পূরণ করছি।',
    listening: 'শুনছি — স্বাভাবিকভাবে উত্তর বলুন',
    speaking: 'TalkTantra জিজ্ঞাসা করছে...',
    paused: 'বিরতিতে আছে — চালু করতে ট্যাপ করুন',
    doneWords: /^(হয়ে গেছে|শেষ|done|finish)$/i,
    skipWords: /^(বাদ দিন|পরেরটি|skip|next)$/i,
  },
  'mr-IN': {
    intro: 'मी टप्प्याटप्प्याने हा अर्ज भरण्यासाठी तुमची मदत करेन.',
    askName: 'कृपया तुमचे पूर्ण नाव सांगा.',
    askContact: 'आता कृपया तुमचा फोन नंबर आणि पूर्ण पत्ता सांगा.',
    askPlaceholder: (label) => `पुढे कृपया ${label} सांगा.`,
    ackPrefix: (val) => `ठीक आहे, ${val} नोंदवले आहे.`,
    finishing: 'धन्यवाद! आता मी तुमची सर्व माहिती अर्जात भरत आहे.',
    listening: 'ऐकत आहे — कृपया तुमचे उत्तर बोला',
    speaking: 'TalkTantra विचारत आहे...',
    paused: 'थांबले आहे — पुढे सुरू करण्यासाठी दाबा',
    doneWords: /^(झाले|पूर्ण|done|finish)$/i,
    skipWords: /^(वगळा|पुढचे|skip|next)$/i,
  },
  'kn-IN': {
    intro: 'ಈ ಅರ್ಜಿಯನ್ನು ಹಂತ ಹಂತವಾಗಿ ಭರ್ತಿ ಮಾಡಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.',
    askName: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ಹೇಳಿ.',
    askContact: 'ಈಗ ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ಪೂರ್ಣ ವಿಳಾಸವನ್ನು ಹೇಳಿ.',
    askPlaceholder: (label) => `ಮುಂದೆ ದಯವಿಟ್ಟು ${label} ಹೇಳಿ.`,
    ackPrefix: (val) => `ಸರಿ, ${val} ದಾಖಲಿಸಿದ್ದೇನೆ.`,
    finishing: 'ಧನ್ಯವಾದಗಳು! ಈಗ ನಿಮ್ಮ ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಅರ್ಜಿಯಲ್ಲಿ ಭರ್ತಿ ಮಾಡುತ್ತಿದ್ದೇನೆ.',
    listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ — ಸಹಜವಾಗಿ ಮಾತನಾಡಿ',
    speaking: 'TalkTantra ಕೇಳುತ್ತಿದೆ...',
    paused: 'ವಿರಾಮದಲ್ಲಿದೆ — ಮುಂದುವರಿಸಲು ಒತ್ತಿರಿ',
    doneWords: /^(ಆಯಿತು|ಮುಗಿಯಿತು|done|finish)$/i,
    skipWords: /^(ಬಿಟ್ಟುಬಿಡಿ|ಮುಂದೆ|skip|next)$/i,
  },
};

function buildQuestions(draft: ActionDraft, copy: FillerStrings, userName?: string): QuestionItem[] {
  const items: QuestionItem[] = [];
  const seenKeys = new Set<string>();

  const add = (item: QuestionItem, key: string) => {
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    items.push(item);
  };

  if (!draft.applicantName.trim()) {
    add(
      {
        id: 'applicantName',
        field: 'applicantName',
        label: 'Full Name',
        kind: 'name',
        prompt: copy.askName,
        prefill: userName?.trim() || '',
      },
      'name'
    );
  }

  if (!draft.applicantContact.trim()) {
    add(
      {
        id: 'applicantContact',
        field: 'applicantContact',
        label: 'Phone & Address',
        kind: 'contact',
        prompt: copy.askContact,
      },
      'contact'
    );
  }

  const combined = `${draft.recipient}\n${draft.subject}\n${draft.body}`;
  const matches = combined.matchAll(/\[([^\[\]\n]{2,60})\]/g);
  for (const m of matches) {
    const raw = m[1].trim();
    const lower = raw.toLowerCase();
    if (lower === 'date' || lower === 'today' || lower.includes('current date')) continue;
    if (lower.includes('full name') || lower === 'your name' || lower === 'name') {
      if (seenKeys.has('name') || draft.applicantName.trim()) continue;
    }
    if (
      lower.includes('phone') ||
      lower.includes('mobile') ||
      lower.includes('contact') ||
      lower.includes('address') ||
      lower.includes('village') ||
      lower.includes('pin')
    ) {
      if (seenKeys.has('contact') || draft.applicantContact.trim()) continue;
    }

    const normKey = lower.replace(/[^a-z0-9]+/g, '_');
    add(
      {
        id: `ph_${normKey}`,
        field: raw,
        label: raw,
        kind: 'placeholder',
        prompt: copy.askPlaceholder(raw),
      },
      normKey
    );
  }

  if (items.length === 0) {
    items.push({
      id: 'extraDetails',
      field: 'Additional Details',
      label: 'Updates',
      kind: 'placeholder',
      prompt: copy.askPlaceholder('any detail you want to update'),
    });
  }

  return items;
}

type InterviewPhase = 'speaking' | 'listening' | 'paused' | 'filling';

export function VoiceDraftFiller({
  draft,
  language,
  userName,
  onLiveFieldUpdate,
  onApplied,
  onClose,
}: VoiceDraftFillerProps) {
  const copy = FILLER_COPY[language] || FILLER_COPY['en-IN'];
  const questions = useMemo(() => buildQuestions(draft, copy, userName), [draft.id, language]);

  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<InterviewPhase>('speaking');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [interimHeard, setInterimHeard] = useState('');
  const [typedInput, setTypedInput] = useState(questions[0]?.prefill || '');
  const [error, setError] = useState('');

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const epochRef = useRef(0);
  const draftRef = useRef(draft);
  const answersRef = useRef(answers);
  const lastAckRef = useRef<string>('');

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const currentQuestion = questions[stepIndex];
  const isLastStep = stepIndex >= questions.length - 1;
  const speechSupported = getBrowserSpeechRecognition() !== null;

  function abortListening() {
    const r = recRef.current;
    recRef.current = null;
    if (!r) return;
    r.onresult = null;
    r.onerror = null;
    r.onend = null;
    try {
      (r.abort ?? r.stop).call(r);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    return () => {
      epochRef.current++;
      abortListening();
      stopAllSpeech();
    };
  }, []);

  /** Immediately reflects the spoken answer right into the visible form fields & draft body. */
  function applyInstantField(q: QuestionItem, value: string) {
    const d = draftRef.current;
    const escaped = q.field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const bracketRe = new RegExp(`\\[${escaped}\\]`, 'gi');

    if (q.kind === 'name') {
      onLiveFieldUpdate({
        applicantName: value,
        body: d.body.replace(/\[Your Full Name\]|\[Your Name\]|\[Applicant Name\]/gi, value),
      });
    } else if (q.kind === 'contact') {
      onLiveFieldUpdate({
        applicantContact: value,
        body: d.body.replace(
          /\[Your Full Address\]|\[Your Phone Number\]|\[Phone Number\]|\[Address\]/gi,
          value
        ),
      });
    } else {
      onLiveFieldUpdate({
        recipient: d.recipient.replace(bracketRe, value),
        subject: d.subject.replace(bracketRe, value),
        body: d.body.replace(bracketRe, value),
      });
    }
  }

  function startListeningForCurrentStep(myEpoch: number) {
    const Ctor = getBrowserSpeechRecognition();
    if (!Ctor) {
      setPhase('paused');
      return;
    }

    abortListening();
    const rec = new Ctor();
    rec.lang = language;
    rec.continuous = false;
    rec.interimResults = true;
    recRef.current = rec;
    let finalText = '';

    rec.onresult = (event) => {
      if (myEpoch !== epochRef.current) return;
      let interim = '';
      let finals = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finals += res[0].transcript + ' ';
        else interim += res[0].transcript;
      }
      finalText = finals.trim();
      setInterimHeard((finals + interim).trim());
    };

    rec.onerror = (event) => {
      if (myEpoch !== epochRef.current) return;
      recRef.current = null;
      setInterimHeard('');
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone permission was denied. Please allow mic access or type your answer below.');
        setPhase('paused');
        return;
      }
      if (event.error === 'no-speech') {
        // Gently pause so user can tap Resume or type
        setPhase('paused');
        return;
      }
      setPhase('paused');
    };

    rec.onend = () => {
      if (myEpoch !== epochRef.current) return;
      recRef.current = null;
      const spoken = finalText.trim();
      setInterimHeard('');
      if (spoken) {
        handleAnswerReceived(spoken);
      } else {
        setPhase('paused');
      }
    };

    try {
      rec.start();
      setPhase('listening');
    } catch {
      setPhase('paused');
    }
  }

  async function askStepAloud(index: number, prefix = '') {
    const q = questions[index];
    if (!q) return;

    const myEpoch = ++epochRef.current;
    abortListening();
    stopAllSpeech();
    setError('');
    setInterimHeard('');
    setTypedInput(answersRef.current[q.id] ?? q.prefill ?? '');
    setPhase('speaking');

    const spokenText = prefix ? `${prefix} ${q.prompt}` : q.prompt;
    await speakResponse(spokenText, language);

    if (myEpoch !== epochRef.current) return;
    // Brief echo guard before opening the mic automatically
    window.setTimeout(() => {
      if (myEpoch === epochRef.current) {
        startListeningForCurrentStep(myEpoch);
      }
    }, 450);
  }

  // Kick off the human-like interview automatically on mount and on each step change
  useEffect(() => {
    if (!currentQuestion || phase === 'filling') return;
    const prefix = stepIndex === 0 ? copy.intro : lastAckRef.current;
    lastAckRef.current = '';
    void askStepAloud(stepIndex, prefix);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex]);

  async function submitAllAnswers(finalAnswers: Record<string, string>) {
    epochRef.current++;
    abortListening();
    stopAllSpeech();
    setPhase('filling');
    setError('');

    void speakResponse(copy.finishing, language);

    try {
      const payloadAnswers = questions
        .map((q) => ({
          field: q.field,
          label: q.label,
          answer: (finalAnswers[q.id] || '').trim(),
        }))
        .filter((a) => a.answer.length > 0);

      const d = draftRef.current;
      const filled = await fetchApiJson<FilledDraftResult>('/api/actions/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: {
            title: d.title,
            recipient: d.recipient,
            subject: d.subject,
            applicantName: d.applicantName,
            applicantContact: d.applicantContact,
            body: d.body,
          },
          answers: payloadAnswers,
          language,
        }),
      });

      onApplied(filled);
      if (filled.voiceConfirmation) {
        void speakResponse(filled.voiceConfirmation, language);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not auto-fill the application. Please try again.'
      );
      setPhase('paused');
    }
  }

  function handleAnswerReceived(rawText: string) {
    if (!currentQuestion) return;
    const cleaned = rawText.trim();

    // Allow user to say "back" / "previous" to step back and fix the previous answer
    if (/^(back|go back|previous|undo|mistake|wrong)$/i.test(cleaned)) {
      setStepIndex((i) => Math.max(0, i - 1));
      return;
    }

    // Allow user to say "done" or "skip" naturally
    if (cleaned && copy.doneWords.test(cleaned)) {
      void submitAllAnswers(answersRef.current);
      return;
    }

    const isSkip = !cleaned || copy.skipWords.test(cleaned);
    let nextAnswers = { ...answersRef.current };

    if (!isSkip) {
      nextAnswers = { ...nextAnswers, [currentQuestion.id]: cleaned };
      setAnswers(nextAnswers);
      answersRef.current = nextAnswers;
      applyInstantField(currentQuestion, cleaned);
      lastAckRef.current = copy.ackPrefix(cleaned);
    } else {
      lastAckRef.current = '';
    }

    if (isLastStep) {
      void submitAllAnswers(nextAnswers);
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function handlePauseOrResume() {
    if (phase === 'paused') {
      const myEpoch = ++epochRef.current;
      startListeningForCurrentStep(myEpoch);
    } else {
      epochRef.current++;
      abortListening();
      stopAllSpeech();
      setInterimHeard('');
      setPhase('paused');
    }
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="p-5 rounded-2xl bg-blue-50/90 border border-blue-200 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-800 uppercase tracking-wide">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Interactive Voice Fill · Question {Math.min(stepIndex + 1, questions.length)} of{' '}
              {questions.length}
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {phase === 'filling' ? copy.finishing : currentQuestion?.prompt}
          </h3>
          <p className="text-xs font-semibold text-blue-800 flex items-center gap-2" aria-live="polite">
            {phase === 'listening' && (
              <>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                <span>{copy.listening}</span>
              </>
            )}
            {phase === 'speaking' && (
              <>
                <Volume2 className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                <span>{copy.speaking}</span>
              </>
            )}
            {phase === 'paused' && <span>{copy.paused}</span>}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            epochRef.current++;
            abortListening();
            stopAllSpeech();
            onClose();
          }}
          aria-label="Close voice auto-fill"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-600 hover:bg-blue-100"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {interimHeard && (
        <div className="p-3 rounded-xl bg-white border border-blue-200 text-sm text-slate-900">
          <span className="text-xs font-semibold text-blue-700 block mb-0.5">Hearing you:</span>
          {interimHeard}
        </div>
      )}

      {phase === 'filling' ? (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-white border border-blue-200">
          <Loader2 className="w-5 h-5 text-blue-700 animate-spin shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800">
            Polishing your complete official application...
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {speechSupported && (
              <button
                type="button"
                onClick={handlePauseOrResume}
                className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  phase === 'listening'
                    ? 'bg-red-700 text-white hover:bg-red-800'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {phase === 'paused' ? (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Resume Listening</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            )}

            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
              >
                <ArrowLeft className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void askStepAloud(stepIndex)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
            >
              <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Repeat</span>
            </button>

            <button
              type="button"
              onClick={() => handleAnswerReceived('')}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
              <span>Skip</span>
            </button>

            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => void submitAllAnswers(answersRef.current)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Finish &amp; Show Application</span>
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAnswerReceived(typedInput);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={`Speak naturally or type ${currentQuestion?.label || 'answer'}...`}
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              disabled={!typedInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isLastStep ? 'Save & Finish' : 'Next'}</span>
            </button>
          </form>
        </div>
      )}

      {answeredCount > 0 && phase !== 'filling' && (
        <div className="flex flex-wrap gap-2 pt-1">
          {questions.map((q, idx) =>
            answers[q.id] ? (
              <button
                key={q.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                title={`Click to edit ${q.label}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-blue-200 text-xs text-slate-800 transition-colors"
              >
                <Mic className="w-3 h-3 text-blue-700 shrink-0" aria-hidden="true" />
                <strong>{idx + 1}. {q.label}:</strong> {answers[q.id]}
              </button>
            ) : null
          )}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-900">
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
