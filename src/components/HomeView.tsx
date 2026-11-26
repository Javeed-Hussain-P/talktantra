import { useState } from 'react';
import {
  Mic,
  Scale,
  FileSearch,
  Calculator,
  ClipboardCheck,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import type { NavSection, SupportedLanguage } from '../types';
import { VoiceMicButton } from './VoiceMicButton';
import { getTranslations } from '../utils/i18n';

interface HomeViewProps {
  language: SupportedLanguage;
  userName?: string;
  onNavigate: (section: NavSection) => void;
  onStartVoicePrompt: (promptText: string) => void;
  pendingActionsCount: number;
}

export function HomeView({
  language,
  userName,
  onNavigate,
  onStartVoicePrompt,
  pendingActionsCount,
}: HomeViewProps) {
  const t = getTranslations(language);
  const [imageFailed, setImageFailed] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micError, setMicError] = useState('');

  return (
    <div className="space-y-6">
      {/* 70% Voice Primary Stage / 30% Other Assistance Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-[7fr_3fr] gap-6 items-stretch">
        {/* 70% VOICE-FIRST PRIMARY STAGE */}
        <section
          aria-labelledby="voice-hero-heading"
          className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
        >
          {/* Editorial Top Visual + Headline */}
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch border-b border-slate-200">
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
              <p className="text-sm font-semibold text-blue-700">
                {userName ? `${t.nav.greetingPrefix} ${userName} · ` : ''}
                {t.home.tagline}
              </p>
              <h1
                id="voice-hero-heading"
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight text-balance"
              >
                {t.home.heroTitle}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                {t.home.heroSubtitle}
              </p>
            </div>

            <div className="md:col-span-5 bg-slate-100 min-h-[190px] relative">
              {!imageFailed ? (
                <img
                  src="/src/assets/images/hero_citizen_voice_1795620185961.jpg"
                  alt="An elderly Indian man and a rural woman speaking comfortably with a voice assistant at a sunlit community center"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-blue-50">
                  <Mic className="w-10 h-10 text-blue-700 mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-slate-900">
                    Voice-First Citizen Assistance
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Voice Centerpiece */}
          <div className="p-6 sm:p-8 flex-1 flex flex-col items-center justify-center text-center space-y-5 bg-slate-50/60">
            <VoiceMicButton
              language={language}
              size="hero"
              idleLabel={t.home.micIdleLabel}
              onInterim={(txt) => setInterimText(txt)}
              onTranscript={(spoken) => {
                setMicError('');
                onStartVoicePrompt(spoken);
              }}
              onError={(err) => setMicError(err)}
            />

            {interimText && (
              <div className="w-full max-w-lg p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-left">
                <p className="text-xs font-semibold text-blue-800 mb-0.5">Hearing you say:</p>
                <p className="text-base text-slate-900">{interimText}</p>
              </div>
            )}

            {micError && (
              <div className="w-full max-w-lg p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-left text-sm text-red-900">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{micError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('talk')}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <Mic className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>{t.home.openVoiceBtn}</span>
            </button>
          </div>

          {/* Quick Spoken Starters */}
          <div className="p-5 sm:px-8 border-t border-slate-200 bg-white space-y-2.5">
            <p className="text-sm font-semibold text-slate-800">
              {t.home.startersTitle}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              {t.home.starters.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onStartVoicePrompt(prompt)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-900 text-sm font-medium text-slate-800 transition-colors border border-transparent hover:border-blue-200"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 30% OTHER CITIZEN TOOLS */}
        <aside aria-labelledby="other-tools-heading" className="flex flex-col gap-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="pb-2 border-b border-slate-200">
                <h2 id="other-tools-heading" className="text-base font-bold text-slate-900">
                  {t.home.otherToolsTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t.home.otherToolsSub}
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('legal')}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3">
                    <Scale className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t.nav.legal}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {t.home.legalDesc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3">
                    <FileSearch className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t.nav.documents}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {t.home.docsDesc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('finance')}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3">
                    <Calculator className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t.nav.finance}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {t.home.financeDesc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('actions')}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3">
                    <ClipboardCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {t.nav.actions} ({pendingActionsCount})
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {t.home.actionsDesc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-slate-700 leading-relaxed">
                {t.home.privacyNote}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
