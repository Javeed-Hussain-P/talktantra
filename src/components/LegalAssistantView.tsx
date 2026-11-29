import { useState } from 'react';
import {
  Scale,
  Volume2,
  Square,
  ExternalLink,
  FilePlus2,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type {
  LegalAssistResult,
  SuggestedDraftPayload,
  SupportedLanguage,
} from '../types';
import { VoiceMicButton } from './VoiceMicButton';
import { speakText, stopAllSpeech } from '../utils/speech';
import { fetchApiJson } from '../utils/api';
import { getTranslations } from '../utils/i18n';
import { ScalesBooksIllustration } from './Illustrations';

interface LegalAssistantViewProps {
  language: SupportedLanguage;
  onSaveDraft: (
    draft: SuggestedDraftPayload,
    sourceModule: 'Legal Assistant'
  ) => void;
}

const LEGAL_SCENARIOS = [
  {
    label: 'Police Refused Complaint (FIR)',
    category: 'Police & Safety Grievance',
    description:
      'I went to the local police station after my wallet and phone were stolen, but the officer refused to register my FIR and told me to come back next week.',
  },
  {
    label: 'Pension / Welfare Benefit Delayed',
    category: 'Pension & Welfare Delay',
    description:
      'My widow pension was approved six months ago, but no money has arrived in my bank account and the block office keeps asking me to wait.',
  },
  {
    label: 'Certificate Application Rejected',
    category: 'Certificate Rejection',
    description:
      'My income certificate application was rejected online with a vague remark even though I submitted my Aadhaar and ration card.',
  },
  {
    label: 'Excess Electricity / Utility Bill',
    category: 'Consumer & Utility Dispute',
    description:
      'I received an electricity bill ten times higher than normal for my small rural home and the local office refused to inspect the meter.',
  },
];

const CATEGORIES = [
  'Police & Safety Grievance',
  'Certificate Rejection',
  'Pension & Welfare Delay',
  'Consumer & Utility Dispute',
  'Land & Revenue Records',
  'General Civic Grievance',
];

export function LegalAssistantView({
  language,
  onSaveDraft,
}: LegalAssistantViewProps) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [stateOrRegion, setStateOrRegion] = useState('India (All States)');
  const [issueDescription, setIssueDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<LegalAssistResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  async function handleSubmit(textOverride?: string) {
    const query = (textOverride ?? issueDescription).trim();
    if (query.length < 8) {
      setErrorMessage('Please describe your legal or government issue in a sentence or more.');
      return;
    }

    setErrorMessage('');
    setIsLoading(true);
    setDraftSaved(false);
    stopAllSpeech();
    setIsSpeaking(false);

    try {
      const data = await fetchApiJson<LegalAssistResult>('/api/legal/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueDescription: query,
          category,
          stateOrRegion,
          language,
        }),
      });

      setResult(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to process legal guidance right now.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleListen() {
    if (!result) return;
    if (isSpeaking) {
      stopAllSpeech();
      setIsSpeaking(false);
      return;
    }
    const speechText = `${result.issueTitle}. ${result.summaryOfRights} Next steps: ${result.nextSteps.join('. ')}`;
    await speakText(speechText, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E5E7F0] rounded-2xl shadow-xs p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
              <Scale className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-bold font-display text-[#1B1642]">
                {getTranslations(language).modules.legalTitle}
              </h1>
              <p className="text-sm text-[#64748B] mt-0.5">
                {getTranslations(language).modules.legalSubtitle}
              </p>
            </div>
          </div>
          <VoiceMicButton
            language={language}
            size="compact"
            idleLabel="Speak Your Issue"
            disabled={isLoading}
            onTranscript={(spoken) => {
              const combined = issueDescription ? `${issueDescription} ${spoken}` : spoken;
              setIssueDescription(combined);
            }}
            onError={(err) => setErrorMessage(err)}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_200px] gap-6 items-center">
          <div className="space-y-5 min-w-0">
        {/* Common Scenarios */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            Quick civic grievance examples
          </p>
          <div className="flex flex-wrap gap-2">
            {LEGAL_SCENARIOS.map((sc) => (
              <button
                key={sc.label}
                type="button"
                onClick={() => {
                  setCategory(sc.category);
                  setIssueDescription(sc.description);
                  setErrorMessage('');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#1749F5]/[0.06] text-xs sm:text-sm font-medium text-[#101B35] hover:text-[#1749F5] border border-[#E2E8F0] hover:border-[#1749F5]/35 transition-all"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="legal-category" className="block text-sm font-semibold text-[#101B35]">
              Issue Category
            </label>
            <select
              id="legal-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm font-medium text-[#101B35] focus:outline-none focus:border-[#1749F5] focus:bg-white transition-colors"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="legal-region" className="block text-sm font-semibold text-[#101B35]">
              State or Region (Optional)
            </label>
            <input
              id="legal-region"
              type="text"
              value={stateOrRegion}
              onChange={(e) => setStateOrRegion(e.target.value)}
              placeholder="e.g., Maharashtra, Tamil Nadu, Uttar Pradesh"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#101B35] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1749F5] focus:bg-white transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="legal-description" className="block text-sm font-semibold text-[#101B35]">
            Explain what happened in your own words
          </label>
          <textarea
            id="legal-description"
            rows={4}
            value={issueDescription}
            onChange={(e) => setIssueDescription(e.target.value)}
            placeholder="Example: I applied for my caste certificate 45 days ago at the Tehsil office, and they rejected it without giving a written reason..."
            className="w-full p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#101B35] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1749F5] focus:bg-white transition-colors"
          />
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-900">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-sm font-semibold shadow-md shadow-purple-600/20 hover:from-[#5B21B6] hover:to-[#6D28D9] active:scale-[0.99] disabled:opacity-50 transition-all"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Checking Official Procedures...</span>
              </>
            ) : (
              <>
                <Scale className="w-5 h-5" aria-hidden="true" />
                <span>Get Verified Rights & Complaint Draft</span>
              </>
            )}
          </button>
        </div>
          </div>

          {/* Scales of Justice + Law Books illustration (from approved design) */}
          <div className="hidden lg:flex items-center justify-center" aria-hidden="true">
            <ScalesBooksIllustration className="w-full max-w-[200px] h-auto" />
          </div>
        </div>
      </div>

      {/* Results View */}
      {result && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-xs p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1749F5]">
                  Verified Legal Guidance
                </p>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-[#101B35] mt-0.5">
                  {result.issueTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handleListen()}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#101B35] text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {isSpeaking ? (
                  <>
                    <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Stop Audio</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Listen to Guidance</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Summary of Your Rights</h3>
              <p className="text-base text-slate-700 leading-relaxed">
                {result.summaryOfRights}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="space-y-3">
                <h3 className="text-lg font-bold text-slate-900">
                  Applicable Official Procedure
                </h3>
                <ol className="space-y-2.5 list-decimal list-inside text-base text-slate-700">
                  {result.applicableProcedure.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-slate-900">Recommended Next Steps</h3>
                <ul className="space-y-2.5 text-base text-slate-700">
                  {result.nextSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Official Helplines & Grounded Sources */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900">
                  Official Helplines & Portals
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {result.officialHelplines.map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              </div>

              {result.sources.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Verified Reference Links
                  </h3>
                  <ul className="space-y-1.5">
                    {result.sources.map((src) => (
                      <li key={src.url}>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline break-all"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <p className="text-sm text-slate-600 pt-3 border-t border-slate-200">
              {result.disclaimer}
            </p>
          </div>

          {/* Generated Complaint Draft Preview */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg sm:text-xl font-bold font-display text-[#101B35]">
                  Generated Complaint / Grievance Draft
                </h3>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Send this draft to My Actions to edit your personal details and approve it
                  before saving or submitting.
                </p>
              </div>
              <button
                type="button"
                disabled={draftSaved}
                onClick={() => {
                  onSaveDraft(result.draft, 'Legal Assistant');
                  setDraftSaved(true);
                }}
                className={`inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                  draftSaved
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-[#1749F5] text-white shadow-sm shadow-[#1749F5]/20 hover:bg-[#123CD1]'
                }`}
              >
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {draftSaved ? 'Opened in My Actions' : 'Review & Approve in My Actions'}
                </span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm text-slate-800">
              <p>
                <span className="font-semibold">To:</span> {result.draft.recipient}
              </p>
              <p>
                <span className="font-semibold">Subject:</span> {result.draft.subject}
              </p>
              <pre className="whitespace-pre-wrap font-sans text-base text-slate-900 pt-2 border-t border-slate-200 leading-relaxed">
                {result.draft.body}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
