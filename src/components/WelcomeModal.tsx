import { useState, type FormEvent } from 'react';
import { Languages, User, ArrowRight, Mic } from 'lucide-react';
import type { SupportedLanguage } from '../types';
import { SUPPORTED_LANGUAGES } from '../utils/speech';
import { getTranslations } from '../utils/i18n';

interface WelcomeModalProps {
  initialName?: string;
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  onComplete: (name: string, language: SupportedLanguage) => void;
}

export function WelcomeModal({
  initialName = '',
  language,
  onLanguageChange,
  onComplete,
}: WelcomeModalProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const t = getTranslations(language);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError(t.welcome.nameRequired);
      return;
    }
    setError('');
    onComplete(cleaned, language);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6 sm:p-7 bg-gradient-to-br from-[#161233] via-[#221A52] to-[#4C1D95] text-white space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold text-purple-100">
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.welcome.badge}</span>
          </div>
          <h1 id="welcome-modal-title" className="text-2xl font-bold font-display tracking-tight">
            {t.welcome.title}
          </h1>
          <p className="text-sm text-purple-100/85 leading-relaxed">{t.welcome.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="welcome-name-input"
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              <User className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>{t.welcome.nameLabel}</span>
            </label>
            <input
              id="welcome-name-input"
              type="text"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder={t.welcome.namePlaceholder}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
            {error && <p className="text-xs font-medium text-red-700">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="welcome-language-select"
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              <Languages className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>{t.welcome.languageLabel}</span>
            </label>
            <select
              id="welcome-language-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-slate-50 border border-slate-300 text-base font-medium text-slate-900 focus:outline-none focus:border-blue-700 focus:bg-white"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} — {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-base font-semibold shadow-md shadow-purple-600/25 hover:from-[#5B21B6] hover:to-[#6D28D9] active:scale-[0.99] transition-all"
          >
            <span>{t.welcome.continueBtn}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

