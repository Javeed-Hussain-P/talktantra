import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Send,
  FilePlus2,
  RotateCcw,
  Loader2,
  AlertCircle,
  Square,
  X,
  Radio,
  Pause,
  Play,
  Hand,
  MessageSquare,
  Scale,
  FileSearch,
  Calculator,
  ClipboardCheck,
  ChevronRight,
  Mic,
  Shield,
  Users,
  FileText,
  Zap,
  Printer,
  Download,
  Sparkles,
  CheckCircle2,
  SkipForward,
  ArrowLeft,
  Pencil,
} from 'lucide-react';
import type {
  CompletedApplicationPayload,
  NavSection,
  SuggestedDraftPayload,
  SupportedLanguage,
  VoiceChatMessage,
} from '../types';
import { RecordAndAsk } from './RecordAndAsk';
import { stopAllSpeech } from '../utils/speech';
import { generateCitizenResponse, speakResponse } from '../utils/conversation';
import { LiveVoiceController, type LivePhase } from '../utils/liveVoice';
import { getTranslations } from '../utils/i18n';
import { fetchApiJson } from '../utils/api';
import {
  buildDraftInterviewQuestions,
  downloadLetterText,
  formatLetterText,
  getInterviewStrings,
  printLetter,
  replaceDraftPlaceholdersLocally,
  resolveSmartInterviewTurn,
  type ActiveChatInterview,
} from '../utils/formInterview';

interface VoiceAssistantViewProps {
  language: SupportedLanguage;
  userName?: string;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
  activeContext: string | null;
  onClearContext: () => void;
  onSaveDraft: (
    draft: SuggestedDraftPayload,
    sourceModule: 'Voice Assistant',
    opts?: { stayOnPage?: boolean }
  ) => void;
  onNavigate?: (section: NavSection) => void;
  pendingActionsCount?: number;
}

const QUICK_TOPIC_ICONS = [Shield, Users, FileText, Calculator] as const;

export function VoiceAssistantView({
  language,
  userName,
  pendingPrompt,
  onClearPendingPrompt,
  activeContext,
  onClearContext,
  onSaveDraft,
  onNavigate,
  pendingActionsCount = 0,
}: VoiceAssistantViewProps) {
  const t = getTranslations(language);
  const [messages, setMessages] = useState<VoiceChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [speechNotice, setSpeechNotice] = useState('');
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [savedDraftIds, setSavedDraftIds] = useState<Record<string, boolean>>({});
  const [voiceMode, setVoiceMode] = useState<'live' | 'record' | 'text'>('live');
  const [livePhase, setLivePhase] = useState<LivePhase>('idle');
  const [imageFailed, setImageFailed] = useState(false);
  const [activeInterview, setActiveInterview] = useState<ActiveChatInterview | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);
  const isSendingRef = useRef(false);
  const liveRef = useRef<LiveVoiceController | null>(null);
  const messagesRef = useRef<VoiceChatMessage[]>([]);
  const activeInterviewRef = useRef<ActiveChatInterview | null>(null);
  const interviewStrings = getInterviewStrings(language);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    activeInterviewRef.current = activeInterview;
  }, [activeInterview]);

  function beginDraftInterview(
    draft: SuggestedDraftPayload,
    opts?: { appendIntroMessage?: boolean; speakIntro?: boolean }
  ): string | null {
    const questions = buildDraftInterviewQuestions(draft, language, userName);
    if (questions.length === 0) return null;

    const session: ActiveChatInterview = {
      draft: {
        title: draft.title,
        category: draft.category,
        recipient: draft.recipient,
        subject: draft.subject,
        body: draft.body,
        applicantName: draft.applicantName || '',
        applicantContact: draft.applicantContact || '',
      },
      questions,
      currentIndex: 0,
      answers: [],
    };

    setActiveInterview(session);
    activeInterviewRef.current = session;

    const firstQ = questions[0];
    const introPrompt = `${interviewStrings.introStart(draft.title, questions.length)}\n\n(${interviewStrings.progress(1, questions.length)}) ${firstQ.questionText}`;

    if (opts?.appendIntroMessage) {
      const msg: VoiceChatMessage = {
        id: `a-int-${Date.now()}`,
        role: 'assistant',
        text: introPrompt,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language,
      };
      setMessages((prev) => [...prev, msg]);
      if (opts?.speakIntro && autoSpeak && livePhase === 'idle') {
        void handleSpeak(msg.id, msg.text);
      }
    }

    return introPrompt;
  }

  async function handleInterviewTurn(
    trimmed: string,
    session: ActiveChatInterview,
    opts?: { suppressAutoSpeak?: boolean; forceSkip?: boolean; forceBack?: boolean; jumpToIndex?: number }
  ): Promise<string> {
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: VoiceChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: stamp,
      language,
    };

    const resolution = resolveSmartInterviewTurn(trimmed, session, language, {
      forceSkip: opts?.forceSkip,
      forceBack: opts?.forceBack,
      jumpToIndex: opts?.jumpToIndex,
    });

    if (resolution.kind === 'cancel') {
      setActiveInterview(null);
      activeInterviewRef.current = null;
      const cancelMsg: VoiceChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: resolution.ackMessage,
        timestamp: stamp,
        language,
      };
      setMessages((prev) => [...prev, userMsg, cancelMsg]);
      if (autoSpeak && !opts?.suppressAutoSpeak && livePhase === 'idle') {
        void handleSpeak(cancelMsg.id, cancelMsg.text);
      }
      return cancelMsg.text;
    }

    if (!resolution.done) {
      setActiveInterview(resolution.session);
      activeInterviewRef.current = resolution.session;

      const nextMsg: VoiceChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: resolution.ackMessage,
        timestamp: stamp,
        language,
      };
      setMessages((prev) => [...prev, userMsg, nextMsg]);
      if (autoSpeak && !opts?.suppressAutoSpeak && livePhase === 'idle') {
        void handleSpeak(nextMsg.id, nextMsg.text);
      }
      return resolution.ackMessage;
    }

    const updatedAnswers = resolution.session.answers;

    // All questions answered! Fill the draft via local replacement + backend /api/actions/autofill polish
    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);
    setActiveInterview(null);
    activeInterviewRef.current = null;

    const localFilled = replaceDraftPlaceholdersLocally(session.draft, updatedAnswers);
    let finalApp: CompletedApplicationPayload = {
      title: localFilled.title,
      category: localFilled.category,
      recipient: localFilled.recipient,
      subject: localFilled.subject,
      body: localFilled.body,
      applicantName: localFilled.applicantName,
      applicantContact: localFilled.applicantContact,
      filledAnswers: updatedAnswers.map((a) => ({ label: a.label, answer: a.answer })),
    };
    let confirmationText = interviewStrings.ready;

    try {
      const apiRes = await fetchApiJson<{
        applicantName: string;
        applicantContact: string;
        recipient: string;
        subject: string;
        body: string;
        voiceConfirmation: string;
      }>('/api/actions/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          draft: localFilled,
          answers: updatedAnswers.map((a) => ({
            field: a.field,
            label: a.label,
            answer: a.answer,
          })),
        }),
      });
      finalApp = {
        ...finalApp,
        applicantName: apiRes.applicantName || finalApp.applicantName,
        applicantContact: apiRes.applicantContact || finalApp.applicantContact,
        recipient: apiRes.recipient || finalApp.recipient,
        subject: apiRes.subject || finalApp.subject,
        body: apiRes.body || finalApp.body,
      };
      if (apiRes.voiceConfirmation) {
        confirmationText = `${apiRes.voiceConfirmation}\n\n${interviewStrings.ready}`;
      }
    } catch {
      // Fallback to localFilled so the citizen immediately gets their printable form even if offline/rate-limited
    }

    // Save completed application to My Actions automatically without leaving the chat page
    onSaveDraft(
      {
        title: finalApp.title,
        category: finalApp.category,
        recipient: finalApp.recipient,
        subject: finalApp.subject,
        body: finalApp.body,
        applicantName: finalApp.applicantName,
        applicantContact: finalApp.applicantContact,
      },
      'Voice Assistant',
      { stayOnPage: true }
    );

    const doneMsg: VoiceChatMessage = {
      id: `a-done-${Date.now()}`,
      role: 'assistant',
      text: confirmationText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language,
      completedApplication: finalApp,
    };

    setMessages((prev) => [...prev, doneMsg]);
    if (autoSpeak && !opts?.suppressAutoSpeak && livePhase === 'idle') {
      void handleSpeak(doneMsg.id, doneMsg.text);
    }
    return confirmationText;
  }

  function stopLive() {
    liveRef.current?.stop();
    liveRef.current = null;
    setLivePhase('idle');
    setInterimText('');
  }

  async function startLive() {
    if (livePhase !== 'idle' || isSendingRef.current) return;
    stopAllSpeech();
    setSpeakingMessageId(null);
    setErrorMessage('');
    setSpeechNotice('');
    setFailedPrompt(null);

    const controller = new LiveVoiceController({
      language,
      ask: (spoken) => sendMessage(spoken, { suppressAutoSpeak: true }),
      onPhase: setLivePhase,
      onInterim: setInterimText,
      onError: (msg) => setErrorMessage(msg),
      onSpeechNotice: (msg) => setSpeechNotice(msg),
    });
    liveRef.current = controller;
    await controller.start();
  }

  useEffect(() => {
    return () => {
      liveRef.current?.stop();
      stopAllSpeech();
    };
  }, []);

  useEffect(() => {
    if (liveRef.current) stopLive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    if (pendingPrompt) {
      const prompt = pendingPrompt;
      onClearPendingPrompt();
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, interimText]);

  async function handleSpeak(msgId: string, text: string) {
    if (speakingMessageId === msgId) {
      stopAllSpeech();
      setSpeakingMessageId(null);
      return;
    }
    setSpeechNotice('');
    await speakResponse(text, language, {
      onStart: () => setSpeakingMessageId(msgId),
      onEnd: () => setSpeakingMessageId(null),
      onError: (err) => {
        setSpeakingMessageId(null);
        setSpeechNotice(err);
      },
    });
  }

  async function sendMessage(
    rawText: string,
    opts?: { suppressAutoSpeak?: boolean }
  ): Promise<string | null> {
    const trimmed = rawText.trim();
    if (!trimmed || isSendingRef.current) return null;

    isSendingRef.current = true;
    setErrorMessage('');
    setSpeechNotice('');
    setFailedPrompt(null);
    setInputText('');
    setInterimText('');

    if (activeInterviewRef.current) {
      try {
        return await handleInterviewTurn(trimmed, activeInterviewRef.current, opts);
      } finally {
        isSendingRef.current = false;
        setIsSending(false);
      }
    }

    const priorHistory = messagesRef.current;
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: VoiceChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: stamp,
      language,
    };
    const streamId = `a-${Date.now() + 1}`;

    setMessages([...priorHistory, userMsg]);
    setIsSending(true);

    let streamedText = '';
    let hasStreamBubble = false;

    try {
      const data = await generateCitizenResponse(
        {
          message: trimmed,
          language,
          history: priorHistory,
          activeContext,
          userName,
        },
        {
          onDelta: (delta) => {
            streamedText += delta;
            if (!hasStreamBubble) {
              hasStreamBubble = true;
              const streamingMsg: VoiceChatMessage = {
                id: streamId,
                role: 'assistant',
                text: streamedText,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                language,
              };
              setMessages((prev) => [...prev, streamingMsg]);
            } else {
              setMessages((prev) =>
                prev.map((m) => (m.id === streamId ? { ...m, text: streamedText } : m))
              );
            }
          },
        }
      );

      let finalReply = data.reply || streamedText || 'I am listening. Please tell me a little more.';
      if (data.suggestedDraft) {
        const stepIntro = beginDraftInterview(data.suggestedDraft, {
          appendIntroMessage: false,
          speakIntro: false,
        });
        if (stepIntro) {
          finalReply = `${finalReply}\n\n${stepIntro}`;
        }
      }

      const assistantMsg: VoiceChatMessage = {
        id: streamId,
        role: 'assistant',
        text: finalReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language,
        suggestedDraft: data.suggestedDraft || null,
      };

      setMessages((prev) =>
        hasStreamBubble
          ? prev.map((m) => (m.id === streamId ? assistantMsg : m))
          : [...prev, assistantMsg]
      );

      if (autoSpeak && !opts?.suppressAutoSpeak && livePhase === 'idle') {
        void handleSpeak(assistantMsg.id, assistantMsg.text);
      }

      return finalReply;
    } catch (err) {
      setMessages(priorHistory);
      setInputText(trimmed);
      setFailedPrompt(trimmed);
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
      return null;
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  }

  function handleResetConversation() {
    stopLive();
    stopAllSpeech();
    setSpeakingMessageId(null);
    setMessages([]);
    setActiveInterview(null);
    activeInterviewRef.current = null;
    setErrorMessage('');
    setSpeechNotice('');
    setFailedPrompt(null);
    setInterimText('');
  }

  const liveActive = livePhase !== 'idle';

  return (
    <div className="space-y-5">
      {/* Main 12-Column Reference Layout: Left 8-col (Hero + Voice Studio) + Right 4-col (Text Chat + Quick Topics) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLUMNS */}
        <div className="lg:col-span-8 space-y-5">
          {/* Light Lavender-White Hero Banner matching reference */}
          <section className="relative bg-gradient-to-r from-[#F7F4FF] via-[#FAF8FF] to-[#EFE8FF] border border-[#E6DFFF] rounded-2xl shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-center space-y-2 relative z-10">
              {userName && (
                <p className="text-xs font-semibold text-[#6D28D9]">
                  {t.nav.greetingPrefix} {userName}
                </p>
              )}
              <h1 className="text-2xl sm:text-[30px] font-extrabold font-display tracking-tight text-[#1B1642] leading-[1.15]">
                Your Voice. Your Rights.
                <span className="block text-[#6D28D9]">Your Power.</span>
              </h1>
              <p className="text-sm text-[#475569] leading-relaxed max-w-md pt-0.5">
                {t.home.heroSubtitle}
              </p>
            </div>

            <div className="md:col-span-5 relative min-h-[160px] max-h-[210px] overflow-hidden">
              {!imageFailed ? (
                <>
                  <img
                    src="/src/assets/images/hero_citizen_voice_1795620185961.jpg"
                    alt="Indian citizens speaking comfortably with a voice assistant"
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                  {/* Curved lavender-purple accent wave separating text & photo */}
                  <div
                    className="hidden md:block absolute inset-y-0 -left-6 w-14 bg-gradient-to-r from-[#F7F4FF] via-[#7C3AED]/30 to-transparent skew-x-[-14deg] pointer-events-none"
                    aria-hidden="true"
                  />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EFE8FF]">
                  <Mic className="w-9 h-9 text-[#6D28D9] mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#1B1642]">Citizen AI Voice</p>
                </div>
              )}
            </div>
          </section>

          {/* Central Talk to TalkTantra Voice Studio Card */}
          <section className="bg-white border border-[#E5E7F0] rounded-2xl shadow-xs flex flex-col overflow-hidden">
            {/* Card Header with Purple Waveform Icon + Green Voice Reply Pill */}
            <div className="px-6 py-4 border-b border-[#F1F2F8] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-[3px] h-7" aria-hidden="true">
                  <span className="w-[3px] h-3 rounded-full bg-[#A78BFA]" />
                  <span className="w-[3px] h-6 rounded-full bg-[#7C3AED]" />
                  <span className="w-[3px] h-7 rounded-full bg-[#6D28D9]" />
                  <span className="w-[3px] h-5 rounded-full bg-[#7C3AED]" />
                  <span className="w-[3px] h-2.5 rounded-full bg-[#A78BFA]" />
                </span>
                <div>
                  <h2 className="text-lg font-bold font-display text-[#1B1642] leading-tight">
                    {t.voice.title}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">{t.voice.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (autoSpeak) {
                      stopAllSpeech();
                      setSpeakingMessageId(null);
                    }
                    setAutoSpeak((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
                    autoSpeak
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-50 border-[#E5E7F0] text-[#64748B] hover:bg-slate-100'
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{autoSpeak ? t.voice.voiceReplyOn : t.voice.voiceReplyOff}</span>
                </button>

                {speakingMessageId && (
                  <button
                    type="button"
                    onClick={() => {
                      stopAllSpeech();
                      setSpeakingMessageId(null);
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#1B1642] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>{t.voice.stopAudio}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Voice Stage with Soft Lavender Bottom Glow */}
            <div className="relative px-6 py-6 bg-gradient-to-b from-white via-[#FAF8FF] to-[#F2ECFF]/70 border-b border-[#E5E7F0] flex flex-col items-center text-center gap-5">
              {/* 3 Pill Mode Tabs matching reference */}
              <div
                role="tablist"
                aria-label="Conversation mode"
                className="flex flex-wrap items-center justify-center gap-2"
              >
                {(
                  [
                    { id: 'live', label: t.voice.tabLive, icon: Mic },
                    { id: 'record', label: t.voice.tabRecord, icon: Radio },
                    { id: 'text', label: t.voice.tabText, icon: MessageSquare },
                  ] as const
                ).map((tab) => {
                  const TabIcon = tab.icon;
                  const active = voiceMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        if (voiceMode === tab.id) return;
                        if (tab.id !== 'live') stopLive();
                        stopAllSpeech();
                        setSpeakingMessageId(null);
                        setVoiceMode(tab.id);
                        if (tab.id === 'text') {
                          window.setTimeout(() => textInputRef.current?.focus(), 50);
                        }
                      }}
                      className={`inline-flex items-center gap-2 h-9 px-4 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white shadow-md shadow-purple-500/25'
                          : 'bg-[#F3EEFF] text-[#1B1642] hover:bg-[#E9DFFF]'
                      }`}
                    >
                      <TabIcon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#6D28D9]'}`} aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {voiceMode === 'live' && (
                <div className="flex flex-col items-center gap-3.5 w-full max-w-xl">
                  <div className="flex items-center justify-center gap-5">
                    {/* Subtle Left Purple Waveform */}
                    <div className="flex items-center gap-1.5 h-12" aria-hidden="true">
                      {[10, 20, 34, 24, 14, 28, 16].map((h, i) => (
                        <span
                          key={`wl-${i}`}
                          style={{ height: `${h}px`, animationDelay: `${i * 0.12}s` }}
                          className={`w-[3px] rounded-full transition-colors ${
                            livePhase === 'listening'
                              ? 'bg-red-500 tt-wave-bar'
                              : livePhase === 'speaking'
                                ? 'bg-emerald-500 tt-wave-bar'
                                : 'bg-[#8B5CF6]/45'
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => (liveActive ? stopLive() : void startLive())}
                      disabled={isSending && !liveActive}
                      aria-label={liveActive ? 'Stop live voice' : 'Start live voice'}
                      className={`relative flex items-center justify-center w-22 h-22 rounded-full transition-all duration-200 active:scale-95 shadow-xl disabled:opacity-60 ${
                        livePhase === 'listening'
                          ? 'bg-red-600 text-white ring-8 ring-red-100 hover:bg-red-700 shadow-red-600/30'
                          : livePhase === 'speaking'
                            ? 'bg-emerald-600 text-white ring-8 ring-emerald-100 hover:bg-emerald-700 shadow-emerald-600/30'
                            : livePhase === 'thinking' || livePhase === 'starting'
                              ? 'bg-[#1B1642] text-white cursor-wait'
                              : livePhase === 'paused'
                                ? 'bg-amber-600 text-white ring-8 ring-amber-100 hover:bg-amber-700'
                                : 'bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] text-white ring-8 ring-[#8B5CF6]/20 hover:from-[#5B21B6] hover:to-[#7C3AED] hover:scale-[1.03] shadow-purple-600/35'
                      }`}
                    >
                      {livePhase === 'thinking' || livePhase === 'starting' ? (
                        <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
                      ) : liveActive ? (
                        <Square className="w-7 h-7 fill-current" aria-hidden="true" />
                      ) : (
                        <Mic className="w-8 h-8" aria-hidden="true" />
                      )}
                    </button>

                    {/* Subtle Right Purple Waveform */}
                    <div className="flex items-center gap-1.5 h-12" aria-hidden="true">
                      {[16, 28, 14, 24, 34, 20, 10].map((h, i) => (
                        <span
                          key={`wr-${i}`}
                          style={{ height: `${h}px`, animationDelay: `${(6 - i) * 0.12}s` }}
                          className={`w-[3px] rounded-full transition-colors ${
                            livePhase === 'listening'
                              ? 'bg-red-500 tt-wave-bar'
                              : livePhase === 'speaking'
                                ? 'bg-emerald-500 tt-wave-bar'
                                : 'bg-[#8B5CF6]/45'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-sm font-bold text-[#1B1642]" aria-live="polite">
                    {livePhase === 'starting'
                      ? t.voice.liveStarting
                      : livePhase === 'listening'
                        ? t.voice.liveListening
                        : livePhase === 'thinking'
                          ? t.voice.liveThinking
                          : livePhase === 'speaking'
                            ? t.voice.liveSpeaking
                            : livePhase === 'paused'
                              ? t.voice.livePaused
                              : t.voice.liveIdle}
                  </p>

                  {liveActive && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {livePhase === 'speaking' && (
                        <button
                          type="button"
                          onClick={() => liveRef.current?.interrupt()}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-xs font-semibold hover:from-[#5B21B6] hover:to-[#6D28D9] transition-colors"
                        >
                          <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.voice.btnInterrupt}</span>
                        </button>
                      )}
                      {livePhase === 'paused' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMessage('');
                            liveRef.current?.resume();
                          }}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-xs font-semibold hover:from-[#5B21B6] hover:to-[#6D28D9] transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.voice.btnResume}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => liveRef.current?.pause()}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#E5E7F0] bg-white text-[#1B1642] text-xs font-semibold hover:bg-slate-50 transition-colors"
                        >
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.voice.btnPause}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={stopLive}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#1B1642] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                      >
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>{t.voice.btnStop}</span>
                      </button>
                    </div>
                  )}

                  <p className="text-[11px] text-[#64748B] max-w-md leading-relaxed">
                    Uses your browser&apos;s built-in speech recognition. For reviewable recordings or
                    private typing, use Record &amp; Ask or Text Chat.
                  </p>
                </div>
              )}

              {voiceMode === 'record' && (
                <RecordAndAsk
                  language={language}
                  disabled={isSending}
                  onSubmit={(spoken) => {
                    void sendMessage(spoken);
                  }}
                />
              )}

              {voiceMode === 'text' && (
                <div className="max-w-md space-y-2 py-2">
                  <div className="w-12 h-12 rounded-2xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center mx-auto">
                    <MessageSquare className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-[#1B1642]">{t.voice.textModeTitle}</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">{t.voice.textModeSubtitle}</p>
                </div>
              )}

              {interimText && (
                <div className="w-full max-w-xl p-3.5 rounded-xl bg-white border border-[#7C3AED]/30 text-left shadow-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6D28D9] mb-0.5">
                    Hearing you say
                  </p>
                  <p className="text-sm font-medium text-[#1B1642]">{interimText}</p>
                </div>
              )}
            </div>

            {/* Active Step-by-Step Form-Filling Progress Banner */}
            {activeInterview && (
              <div className="mx-6 mt-4 p-4 bg-gradient-to-r from-[#F3EEFF] via-[#FAF8FF] to-[#EDE7FE] border border-[#C4B5FD] rounded-xl space-y-3 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#6D28D9]">
                          {interviewStrings.bannerTitle} ·{' '}
                          {interviewStrings.progress(
                            activeInterview.currentIndex + 1,
                            activeInterview.questions.length
                          )}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#DDD6FE] text-[11px] font-semibold text-[#1B1642]">
                          {activeInterview.draft.title}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#1B1642]">
                        {activeInterview.questions[activeInterview.currentIndex]?.questionText}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Made a mistake? Click <strong>Back</strong>, click any detail chip below to edit it, or say{' '}
                        <em>&quot;Detail 1 is Javeed&quot;</em> / <em>&quot;Change mobile number to ...&quot;</em>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeInterview.currentIndex > 0 && (
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() => {
                          if (activeInterviewRef.current) {
                            void handleInterviewTurn('Go back to previous detail', activeInterviewRef.current, {
                              forceBack: true,
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-[#C4B5FD] text-xs font-semibold text-[#6D28D9] hover:bg-[#F3EEFF] transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Back</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => {
                        if (activeInterviewRef.current) {
                          void handleInterviewTurn('skip', activeInterviewRef.current, {
                            forceSkip: true,
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-[#DDD6FE] text-xs font-semibold text-[#1B1642] hover:bg-[#F3EEFF] transition-colors"
                    >
                      <SkipForward className="w-3.5 h-3.5 text-[#6D28D9]" aria-hidden="true" />
                      <span>{interviewStrings.skipBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveInterview(null);
                        activeInterviewRef.current = null;
                      }}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{interviewStrings.cancelBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Clickable All-Details Progress & Correction Bar */}
                <div className="pt-2 border-t border-[#DDD6FE]/80 flex flex-wrap items-center gap-1.5">
                  {activeInterview.questions.map((q, idx) => {
                    const saved = activeInterview.answers.find((a) => a.id === q.id)?.answer;
                    const isCurrent = idx === activeInterview.currentIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={isSending}
                        title={`Click to jump to Detail ${idx + 1}: ${q.label}`}
                        onClick={() => {
                          if (activeInterviewRef.current) {
                            void handleInterviewTurn(
                              `Change Detail ${idx + 1} (${q.label})`,
                              activeInterviewRef.current,
                              { jumpToIndex: idx }
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                          isCurrent
                            ? 'bg-[#6D28D9] text-white shadow-xs ring-2 ring-[#8B5CF6]/40'
                            : saved
                              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                              : 'bg-white/80 border border-[#DDD6FE] text-[#64748B] hover:text-[#1B1642] hover:bg-white'
                        }`}
                      >
                        <span>
                          {idx + 1}. {q.label}
                          {saved ? `: ${saved.slice(0, 18)}${saved.length > 18 ? '…' : ''}` : ''}
                        </span>
                        {saved && !isCurrent && <Pencil className="w-2.5 h-2.5 opacity-70" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Active Context Banner */}
            {activeContext && (
              <div className="mx-6 mt-4 p-3.5 bg-[#F4F1FF] border border-[#DDD6FE] rounded-xl flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#6D28D9]">
                    Active Context Loaded for Follow-Up
                  </p>
                  <p className="text-sm text-[#1B1642] line-clamp-2">{activeContext}</p>
                </div>
                <button
                  type="button"
                  onClick={onClearContext}
                  aria-label="Clear active context"
                  className="h-8 w-8 flex items-center justify-center rounded-lg text-[#6D28D9] hover:bg-[#E9DFFF] shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Conversation Stream */}
            {(messages.length > 0 || isSending) && (
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[420px]"
                aria-live="polite"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] sm:max-w-[85%] rounded-2xl p-4 ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white shadow-xs'
                          : 'bg-[#F8F9FC] border border-[#E5E7F0] text-[#1B1642]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1.5 text-xs">
                        <span
                          className={`font-semibold ${
                            msg.role === 'user' ? 'text-purple-100' : 'text-[#64748B]'
                          }`}
                        >
                          {msg.role === 'user' ? userName || t.voice.you : t.voice.aiGuide} ·{' '}
                          {msg.timestamp}
                        </span>

                        {msg.role === 'assistant' && (
                          <button
                            type="button"
                            onClick={() => void handleSpeak(msg.id, msg.text)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E5E7F0] text-[#1B1642] hover:bg-[#F3EEFF] text-xs font-semibold transition-colors"
                          >
                            {speakingMessageId === msg.id ? (
                              <>
                                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                <span>{t.voice.stop}</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-[#6D28D9]" aria-hidden="true" />
                                <span>{t.voice.listen}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>

                      {msg.suggestedDraft && (
                        <div className="mt-3.5 pt-3 border-t border-[#E5E7F0] space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#1B1642]">
                                Draft Template Prepared: {msg.suggestedDraft.title}
                              </p>
                              <p className="text-xs text-[#64748B]">
                                Recipient: {msg.suggestedDraft.recipient}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (msg.suggestedDraft) {
                                  beginDraftInterview(msg.suggestedDraft, {
                                    appendIntroMessage: true,
                                    speakIntro: true,
                                  });
                                }
                              }}
                              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-xs font-semibold hover:from-[#5B21B6] hover:to-[#6D28D9] shadow-xs transition-all"
                            >
                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{interviewStrings.fillStepBtn}</span>
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(savedDraftIds[msg.id])}
                              onClick={() => {
                                if (msg.suggestedDraft) {
                                  onSaveDraft(msg.suggestedDraft, 'Voice Assistant');
                                  setSavedDraftIds((prev) => ({ ...prev, [msg.id]: true }));
                                }
                              }}
                              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-semibold transition-colors ${
                                savedDraftIds[msg.id]
                                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                                  : 'bg-white border border-[#DDD6FE] text-[#6D28D9] hover:bg-[#F3EEFF]'
                              }`}
                            >
                              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {savedDraftIds[msg.id]
                                  ? 'Saved to My Actions'
                                  : 'Open in My Actions'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}

                      {msg.completedApplication && (
                        <div className="mt-4 pt-3.5 border-t border-emerald-200 bg-emerald-50/70 -mx-2 px-3.5 py-3.5 rounded-xl space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                              <div>
                                <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                                  {interviewStrings.cardTitle}
                                </p>
                                <p className="text-sm font-bold text-[#1B1642]">
                                  {msg.completedApplication.title}
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-[11px] font-semibold text-emerald-900">
                              {interviewStrings.saved}
                            </span>
                          </div>

                          <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-[#1B1642] bg-white border border-emerald-200 rounded-xl p-4 max-h-72 overflow-y-auto shadow-2xs">
                            {formatLetterText(msg.completedApplication)}
                          </pre>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (!msg.completedApplication) return;
                                const ok = printLetter(
                                  msg.completedApplication.title,
                                  formatLetterText(msg.completedApplication)
                                );
                                if (!ok) {
                                  setErrorMessage(interviewStrings.printBlocked);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-xs font-semibold hover:from-[#5B21B6] hover:to-[#6D28D9] shadow-sm transition-all"
                            >
                              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{interviewStrings.print}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (!msg.completedApplication) return;
                                downloadLetterText(
                                  msg.completedApplication.title,
                                  formatLetterText(msg.completedApplication)
                                );
                              }}
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white border border-emerald-300 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{interviewStrings.download}</span>
                            </button>

                            {onNavigate && (
                              <button
                                type="button"
                                onClick={() => onNavigate('actions')}
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white border border-[#DDD6FE] text-[#6D28D9] text-xs font-semibold hover:bg-[#F3EEFF] transition-colors"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{interviewStrings.save}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isSending && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#F8F9FC] border border-[#E5E7F0] max-w-xs">
                    <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin" aria-hidden="true" />
                    <span className="text-xs font-semibold text-[#64748B]">{t.voice.thinking}</span>
                  </div>
                )}
              </div>
            )}

            {speechNotice && !errorMessage && (
              <div className="mx-6 my-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-2">
                <span>{speechNotice}</span>
                <button
                  type="button"
                  onClick={() => setSpeechNotice('')}
                  aria-label="Dismiss notice"
                  className="text-amber-800 hover:text-amber-950"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {errorMessage && (
              <div className="mx-6 my-4 p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
                <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
                {failedPrompt && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(failedPrompt)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.voice.tryAgain}</span>
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT 4 COLUMNS: SEPARATE TEXT CHAT CARD + QUICK TOPICS CARD (matching reference) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Card 1: Type Instead (Text Chat) */}
          <div className="bg-white border border-[#E5E7F0] rounded-2xl shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="voice-text-input"
                className="flex items-center gap-2 text-sm font-bold font-display text-[#1B1642]"
              >
                <MessageSquare className="w-4 h-4 text-[#6D28D9]" aria-hidden="true" />
                <span>{t.voice.textLabel}</span>
              </label>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetConversation}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] hover:text-[#6D28D9] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.voice.startNewTopic}</span>
                </button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(inputText);
              }}
              className="space-y-3"
            >
              <textarea
                ref={textInputRef}
                id="voice-text-input"
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={t.voice.textPlaceholder}
                disabled={isSending}
                className="w-full p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7F0] text-sm text-[#1B1642] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#7C3AED] focus:bg-white transition-colors"
              />
              <button
                type="submit"
                disabled={isSending || !inputText.trim()}
                className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-sm font-semibold shadow-md shadow-purple-600/20 hover:from-[#5B21B6] hover:to-[#6D28D9] active:scale-[0.99] disabled:opacity-40 transition-all"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{t.voice.sendTextBtn}</span>
              </button>
            </form>
          </div>

          {/* Card 2: Quick Topics with Purple Icon Badges */}
          <div className="bg-white border border-[#E5E7F0] rounded-2xl shadow-xs p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center">
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <p className="text-sm font-bold font-display text-[#1B1642]">
                {t.voice.quickTopicsTitle}
              </p>
            </div>
            <div className="space-y-2.5">
              {t.voice.quickTopics.map((sample, idx) => {
                const TopicIcon = QUICK_TOPIC_ICONS[idx % QUICK_TOPIC_ICONS.length];
                return (
                  <button
                    key={sample}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(sample)}
                    className="w-full text-left p-3 rounded-xl bg-[#FAF9FF] hover:bg-[#F3EEFF] border border-[#ECE8FA] hover:border-[#C4B5FD] text-xs sm:text-[13px] font-medium text-[#1B1642] leading-snug transition-all flex items-center justify-between gap-3 group disabled:opacity-50"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-[#EDE7FE] group-hover:bg-[#6D28D9] text-[#6D28D9] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <TopicIcon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span>{sample}</span>
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-[#94A3B8] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Quick Citizen Tools Bar */}
      {onNavigate && (
        <section aria-label={t.home.otherToolsTitle} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(
            [
              { id: 'legal' as const, icon: Scale, title: t.nav.legal, desc: t.home.legalDesc },
              { id: 'documents' as const, icon: FileSearch, title: t.nav.documents, desc: t.home.docsDesc },
              { id: 'finance' as const, icon: Calculator, title: t.nav.finance, desc: t.home.financeDesc },
              {
                id: 'actions' as const,
                icon: ClipboardCheck,
                title: `${t.nav.actions} (${pendingActionsCount})`,
                desc: t.home.actionsDesc,
              },
            ] as const
          ).map((tool) => {
            const ToolIcon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="text-left p-4 rounded-2xl bg-white hover:bg-[#FAF8FF] border border-[#E5E7F0] hover:border-[#C4B5FD] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 flex items-start justify-between gap-3 group"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#F3EEFF] group-hover:bg-gradient-to-br group-hover:from-[#6D28D9] group-hover:to-[#7C3AED] text-[#6D28D9] group-hover:text-white flex items-center justify-center shrink-0 transition-all">
                    <ToolIcon className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#1B1642]">{tool.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">{tool.desc}</p>
                  </div>
                </div>
                <ChevronRight
                  className="w-4 h-4 text-[#94A3B8] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
