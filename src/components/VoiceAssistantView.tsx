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
} from 'lucide-react';
import type {
  SuggestedDraftPayload,
  SupportedLanguage,
  VoiceChatMessage,
} from '../types';
import { RecordAndAsk } from './RecordAndAsk';
import { stopAllSpeech } from '../utils/speech';
import { generateCitizenResponse, speakResponse } from '../utils/conversation';
import { LiveVoiceController, type LivePhase } from '../utils/liveVoice';
import { getTranslations } from '../utils/i18n';

interface VoiceAssistantViewProps {
  language: SupportedLanguage;
  userName?: string;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
  activeContext: string | null;
  onClearContext: () => void;
  onSaveDraft: (
    draft: SuggestedDraftPayload,
    sourceModule: 'Voice Assistant'
  ) => void;
}

export function VoiceAssistantView({
  language,
  userName,
  pendingPrompt,
  onClearPendingPrompt,
  activeContext,
  onClearContext,
  onSaveDraft,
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

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);
  const isSendingRef = useRef(false);
  const liveRef = useRef<LiveVoiceController | null>(null);
  const messagesRef = useRef<VoiceChatMessage[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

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

      const finalReply = data.reply || streamedText || 'I am listening. Please tell me a little more.';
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
      // Restore clean history without leaving an unanswered or partial bubble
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
    setErrorMessage('');
    setSpeechNotice('');
    setFailedPrompt(null);
    setInterimText('');
  }

  const liveActive = livePhase !== 'idle';

  return (
    <div className="space-y-5">
      {/* 70% Voice Stage / 30% Text Chat, Quick Prompts & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-[7fr_3fr] gap-6 items-start">
        {/* 70% PRIMARY VOICE STUDIO & SHARED CONVERSATION STREAM */}
        <section className="bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
          {/* Voice Stage Header */}
          <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/70 flex flex-col items-center text-center gap-4">
            <div className="w-full flex flex-wrap items-center justify-between gap-3 text-left">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {t.voice.title}
                </h1>
                <p className="text-sm text-slate-600">
                  {t.voice.subtitle}
                </p>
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
                  className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    autoSpeak
                      ? 'bg-blue-50 border-blue-200 text-blue-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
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
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>{t.voice.stopAudio}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3-Mode Selector: Live Voice, Record & Ask, Text Chat */}
            <div
              role="tablist"
              aria-label="Conversation mode"
              className="inline-flex p-1 rounded-xl bg-slate-200/70 text-xs font-semibold"
            >
              {(
                [
                  { id: 'live', label: t.voice.tabLive },
                  { id: 'record', label: t.voice.tabRecord },
                  { id: 'text', label: t.voice.tabText },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={voiceMode === tab.id}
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
                  className={`min-h-[36px] px-4 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                    voiceMode === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="py-2 w-full flex flex-col items-center">
              {voiceMode === 'live' && (
                <div className="flex flex-col items-center gap-3 w-full max-w-xl">
                  <button
                    type="button"
                    onClick={() => (liveActive ? stopLive() : void startLive())}
                    disabled={isSending && !liveActive}
                    aria-label={liveActive ? 'Stop live voice' : 'Start live voice'}
                    className={`relative flex items-center justify-center w-24 h-24 rounded-full transition-transform active:scale-95 shadow-lg disabled:opacity-60 ${
                      livePhase === 'listening'
                        ? 'bg-red-700 text-white ring-8 ring-red-100 hover:bg-red-800'
                        : livePhase === 'speaking'
                          ? 'bg-emerald-700 text-white ring-8 ring-emerald-100 animate-pulse hover:bg-emerald-800'
                          : livePhase === 'thinking' || livePhase === 'starting'
                            ? 'bg-slate-700 text-white cursor-wait'
                            : livePhase === 'paused'
                              ? 'bg-amber-600 text-white ring-8 ring-amber-100 hover:bg-amber-700'
                              : 'bg-blue-700 text-white ring-8 ring-blue-50 hover:bg-blue-800'
                    }`}
                  >
                    {livePhase === 'thinking' || livePhase === 'starting' ? (
                      <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" />
                    ) : liveActive ? (
                      <Square className="w-8 h-8 fill-current" aria-hidden="true" />
                    ) : (
                      <Radio className="w-9 h-9" aria-hidden="true" />
                    )}
                  </button>

                  <p className="text-sm font-semibold text-slate-800" aria-live="polite">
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
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors"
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
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.voice.btnResume}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => liveRef.current?.pause()}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
                        >
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.voice.btnPause}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={stopLive}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                      >
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>{t.voice.btnStop}</span>
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                    Uses your browser&apos;s built-in speech recognition (which may send audio to your
                    browser&apos;s recognition service). For reviewable recordings or private typing,
                    use Record &amp; Ask or Text Chat.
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
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto">
                    <MessageSquare className="w-7 h-7 text-blue-700" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {t.voice.textModeTitle}
                  </p>
                  <p className="text-xs text-slate-600">
                    {t.voice.textModeSubtitle}
                  </p>
                </div>
              )}
            </div>

            {interimText && (
              <div className="w-full max-w-xl p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-left">
                <p className="text-xs font-semibold text-blue-800 mb-0.5">Hearing you say:</p>
                <p className="text-base text-slate-900">{interimText}</p>
              </div>
            )}
          </div>

          {/* Active Context Banner if loaded */}
          {activeContext && (
            <div className="mx-5 mt-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-blue-900">
                  Active Context Loaded for Voice Follow-Up
                </p>
                <p className="text-sm text-blue-800 line-clamp-2">{activeContext}</p>
              </div>
              <button
                type="button"
                onClick={onClearContext}
                aria-label="Clear active context"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-blue-800 hover:bg-blue-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Voice Conversation Stream */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 min-h-[260px] max-h-[440px]"
            aria-live="polite"
          >
            {messages.length === 0 ? (
              <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
                <p className="text-lg font-bold text-slate-900">
                  {t.voice.readyTitle}
                </p>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {t.voice.readySubtitle}
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[85%] rounded-2xl p-4 sm:p-5 ${
                      msg.role === 'user'
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1.5 text-xs">
                      <span
                        className={`font-semibold ${
                          msg.role === 'user' ? 'text-blue-100' : 'text-slate-600'
                        }`}
                      >
                        {msg.role === 'user' ? (userName || t.voice.you) : t.voice.aiGuide} · {msg.timestamp}
                      </span>

                      {msg.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => void handleSpeak(msg.id, msg.text)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 text-xs font-semibold transition-colors"
                        >
                          {speakingMessageId === msg.id ? (
                            <>
                              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>{t.voice.stop}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.voice.listen}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <p className="text-base leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                    {msg.suggestedDraft && (
                      <div className="mt-4 pt-3.5 border-t border-slate-200 space-y-2">
                        <p className="text-sm font-semibold text-slate-900">
                          Suggested Draft Ready: {msg.suggestedDraft.title}
                        </p>
                        <p className="text-sm text-slate-600">
                          Recipient: {msg.suggestedDraft.recipient}
                        </p>
                        <button
                          type="button"
                          disabled={Boolean(savedDraftIds[msg.id])}
                          onClick={() => {
                            if (msg.suggestedDraft) {
                              onSaveDraft(msg.suggestedDraft, 'Voice Assistant');
                              setSavedDraftIds((prev) => ({ ...prev, [msg.id]: true }));
                            }
                          }}
                          className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                            savedDraftIds[msg.id]
                              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                              : 'bg-blue-700 text-white hover:bg-blue-800'
                          }`}
                        >
                          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {savedDraftIds[msg.id]
                              ? 'Saved to My Actions'
                              : 'Review & Save Draft to My Actions'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {isSending && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 max-w-xs">
                <Loader2 className="w-5 h-5 text-blue-700 animate-spin" aria-hidden="true" />
                <span className="text-sm font-medium text-slate-700">
                  {t.voice.thinking}
                </span>
              </div>
            )}
          </div>

          {speechNotice && !errorMessage && (
            <div className="mx-5 mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-2">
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
            <div className="mx-5 mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
              <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              {failedPrompt && (
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(failedPrompt)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.voice.tryAgain}</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* 30% TEXT CHAT COMPOSER, QUICK TOPICS & RESET */}
        <aside className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          {/* Text Input Alternative */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(inputText);
            }}
            className="space-y-2.5"
          >
            <label
              htmlFor="voice-text-input"
              className="block text-sm font-bold text-slate-900"
            >
              {t.voice.textLabel}
            </label>
            <textarea
              ref={textInputRef}
              id="voice-text-input"
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.voice.textPlaceholder}
              disabled={isSending}
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{t.voice.sendTextBtn}</span>
            </button>
          </form>

          {/* Quick Topic Starters */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <p className="text-sm font-bold text-slate-900">{t.voice.quickTopicsTitle}</p>
            <div className="space-y-2">
              {t.voice.quickTopics.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(sample)}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs sm:text-sm text-slate-800 transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {messages.length > 0 && (
            <div className="pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleResetConversation}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.voice.startNewTopic}</span>
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
