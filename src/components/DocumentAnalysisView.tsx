import { useRef, useState } from 'react';
import {
  FileUp,
  FileText,
  Volume2,
  Square,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FilePlus2,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import type {
  DocumentAnalysisResult,
  SuggestedDraftPayload,
  SupportedLanguage,
} from '../types';
import { speakText, stopAllSpeech } from '../utils/speech';
import { fetchApiJson } from '../utils/api';
import { getTranslations } from '../utils/i18n';
import { DocumentMagnifierIllustration } from './Illustrations';

interface DocumentAnalysisViewProps {
  language: SupportedLanguage;
  onSaveDraft: (
    draft: SuggestedDraftPayload,
    sourceModule: 'Document Analysis'
  ) => void;
  onAskVoiceAboutDocument: (contextSummary: string) => void;
}

const SAMPLE_NOTICE_TEXT = `GOVERNMENT OF STATE — SOCIAL WELFARE DEPARTMENT
NOTICE OF PROVISIONAL REJECTION (FORM SW-14)
Date: [DATE MISSING]     Reference No.: SW/PEN/2026/88412

Applicant Name: Smt. Kamala Devi
Applicant ID: AADHAAR-XXXX-4910
Scheme: Indira Gandhi National Widow Pension Scheme

Dear Applicant,
Pursuant to sub-clause 4(b) of the Eligibility Notification, your application for monthly social security disbursement is hereby kept in ABEYANCE / PROVISIONAL REJECTION due to the following discrepancies noticed during preliminary scrutiny:

1. Income Certificate submitted states annual household income of Rs. 48,000, whereas the Field Officer's Verification Sheet mentions Rs. 62,000 (inconsistent income record).
2. Death Certificate of late spouse is missing the Issuing Registrar's official seal and signature on the bottom right corner.
3. Bank Passbook IFSC code field is left blank in Section C of the application form.

You are directed to show cause and cure the above defects within 15 days from receipt of this notice, failing which your application shall stand permanently closed without further adjudication.

Authorized Signatory: [SIGNATURE MISSING]
District Social Welfare Office`;

export function DocumentAnalysisView({
  language,
  onSaveDraft,
  onAskVoiceAboutDocument,
}: DocumentAnalysisViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [analysis, setAnalysis] = useState<DocumentAnalysisResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [uploadConsent, setUploadConsent] = useState(false);

  async function analyzeFile(file: File) {
    if (!uploadConsent) {
      setErrorMessage(
        'Please tick the privacy consent box below before uploading your document for AI analysis.'
      );
      return;
    }
    setErrorMessage('');
    setIsAnalyzing(true);
    setDraftSaved(false);
    stopAllSpeech();
    setIsSpeaking(false);

    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('language', language);
      formData.append('consent', 'true');

      const data = await fetchApiJson<DocumentAnalysisResult>('/api/documents/analyze', {
        method: 'POST',
        body: formData,
      });

      setAnalysis(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Document analysis failed. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function analyzeSampleNotice() {
    setSelectedFile(null);
    setErrorMessage('');
    setIsAnalyzing(true);
    setDraftSaved(false);
    stopAllSpeech();
    setIsSpeaking(false);

    try {
      const data = await fetchApiJson<DocumentAnalysisResult>('/api/documents/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleText: SAMPLE_NOTICE_TEXT,
          sampleFileName: 'Sample_Widow_Pension_Notice.txt',
          language,
        }),
      });
      setAnalysis(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Sample analysis failed. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleFilePicked(file: File | undefined) {
    if (!file) return;
    setSelectedFile(file);
    void analyzeFile(file);
  }

  async function handleListenSummary() {
    if (!analysis) return;
    if (isSpeaking) {
      stopAllSpeech();
      setIsSpeaking(false);
      return;
    }
    await speakText(analysis.voiceSummaryScript || analysis.plainSummary, language, {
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
              <FileText className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-bold font-display text-[#1B1642]">
                {getTranslations(language).modules.docsTitle}
              </h1>
              <p className="text-sm text-[#64748B] mt-0.5">
                {getTranslations(language).modules.docsSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void analyzeSampleNotice()}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full border border-[#DDD6FE] bg-[#F8F6FF] text-[#6D28D9] text-xs sm:text-sm font-semibold hover:bg-[#F3EEFF] transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>{getTranslations(language).modules.docsSampleBtn}</span>
          </button>
        </div>

        {/* Upload Dropzone + Document/Magnifier illustration (from approved design) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_190px] gap-6 items-center">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilePicked(e.dataTransfer.files?.[0]);
          }}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
            isDragging
              ? 'border-[#7C3AED] bg-[#F3EEFF]'
              : 'border-[#D8CCFF] bg-[#FAF8FF] hover:border-[#8B5CF6]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,application/pdf,image/png,image/jpeg,image/webp,text/plain"
            onChange={(e) => handleFilePicked(e.target.files?.[0])}
            className="sr-only"
            id="document-upload-input"
          />

          <div className="max-w-md mx-auto space-y-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#EDE7FE] text-[#6D28D9] flex items-center justify-center mx-auto">
              {isAnalyzing ? (
                <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
              ) : (
                <FileUp className="w-7 h-7" aria-hidden="true" />
              )}
            </div>

            <div>
              <p className="text-base sm:text-lg font-bold font-display text-[#1B1642]">
                {isAnalyzing
                  ? 'Reading and checking your document...'
                  : selectedFile
                    ? `Selected: ${selectedFile.name}`
                    : 'Upload a PDF or Document Photo'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                {['PDF', 'PNG', 'JPG', 'WEBP', 'TXT', 'Max 10 MB'].map((fmt) => (
                  <span
                    key={fmt}
                    className="px-2 py-0.5 rounded-md bg-white border border-[#E5E7F0] font-mono text-[11px] font-medium text-[#64748B]"
                  >
                    {fmt}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-sm font-semibold shadow-md shadow-purple-600/20 hover:from-[#5B21B6] hover:to-[#6D28D9] active:scale-[0.99] disabled:opacity-50 transition-all"
            >
              <FileUp className="w-5 h-5" aria-hidden="true" />
              <span>{getTranslations(language).modules.docsChooseFile}</span>
            </button>
          </div>
        </div>

        <div className="hidden lg:flex items-center justify-center" aria-hidden="true">
          <DocumentMagnifierIllustration className="w-full max-w-[190px] h-auto" />
        </div>
        </div>

        <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FAF8FF] border border-[#E5E7F0] text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={uploadConsent}
            onChange={(e) => {
              setUploadConsent(e.target.checked);
              if (e.target.checked) setErrorMessage('');
            }}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700 shrink-0"
          />
          <span>
            <strong className="text-slate-900">Privacy &amp; consent:</strong> PDF text and photo OCR
            run locally on this server in memory (files are never stored). I consent to sending the
            extracted text to Groq AI for plain-language interpretation.
          </span>
        </label>

        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>
            Privacy safeguard: Documents are analyzed in memory only and never saved on our
            servers.
          </span>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-900">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Analysis Output */}
      {analysis && (
        <div className="space-y-6">
          {/* Plain Summary */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  {analysis.documentType} · {analysis.fileName} ·{' '}
                  <span className="tabular-nums">
                    {analysis.pageCountEstimate}{' '}
                    {analysis.pageCountEstimate === 1 ? 'page' : 'pages'}
                  </span>
                </p>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-[#101B35] mt-0.5">
                  Plain-Language Summary
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleListenSummary()}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#101B35] text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  {isSpeaking ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      <span>Listen to Summary</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAskVoiceAboutDocument(
                      `Document "${analysis.fileName}" (${analysis.documentType}): ${analysis.plainSummary}`
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white text-[#101B35] text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <MessageSquare className="w-4 h-4 text-[#1749F5]" aria-hidden="true" />
                  <span>Ask Voice AI</span>
                </button>
              </div>
            </div>

            <p className="text-base sm:text-lg text-slate-800 leading-relaxed">
              {analysis.plainSummary}
            </p>

            {analysis.nextSteps.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <h3 className="text-base font-bold text-slate-900">What You Should Do Next</h3>
                <ul className="space-y-2 text-base text-slate-700">
                  {analysis.nextSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Issues, Missing Fields & Mistakes */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-xl font-bold text-slate-900">
              Missing Fields, Mistakes & Warnings ({analysis.issuesAndMissingFields.length})
            </h3>

            {analysis.issuesAndMissingFields.length === 0 ? (
              <p className="text-base text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                No major missing fields or inconsistencies were detected in this document.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {analysis.issuesAndMissingFields.map((item, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          item.severity === 'high'
                            ? 'text-red-700'
                            : item.severity === 'medium'
                              ? 'text-amber-700'
                              : 'text-slate-700'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {item.severity === 'high'
                            ? 'High Priority'
                            : item.severity === 'medium'
                              ? 'Attention Needed'
                              : 'Minor Note'}
                        </span>
                      </span>
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {item.pageRef}
                      </span>
                    </div>
                    <p className="text-base font-bold text-slate-900">{item.issue}</p>
                    <p className="text-sm sm:text-base text-slate-700">
                      <span className="font-semibold">Why it matters:</span> {item.whyItMatters}
                    </p>
                    <p className="text-sm sm:text-base text-slate-800">
                      <span className="font-semibold">Suggested fix:</span> {item.suggestedFix}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {analysis.suggestedDraft && (
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-700">
                  Need to respond or request a correction? Send the prepared letter to My Actions.
                </p>
                <button
                  type="button"
                  disabled={draftSaved}
                  onClick={() => {
                    if (analysis.suggestedDraft) {
                      onSaveDraft(analysis.suggestedDraft, 'Document Analysis');
                      setDraftSaved(true);
                    }
                  }}
                  className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    draftSaved
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {draftSaved ? 'Saved to My Actions' : 'Create Correction Draft'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Complicated Terms Explained & Extracted Text */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Difficult Terms Explained
              </h3>
              {analysis.jargonExplained.length === 0 ? (
                <p className="text-base text-slate-600">
                  No complex legal or bureaucratic terms needed translation.
                </p>
              ) : (
                <dl className="divide-y divide-slate-200">
                  {analysis.jargonExplained.map((item, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <dt className="flex items-center justify-between gap-2 text-base font-bold text-slate-900">
                        <span>{item.term}</span>
                        <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                          {item.pageRef}
                        </span>
                      </dt>
                      <dd className="text-sm sm:text-base text-slate-700 leading-relaxed">
                        {item.simpleMeaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Extracted Document Text
              </h3>
              <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                {analysis.extractedTextByPage.map((page) => (
                  <div
                    key={page.pageNumber}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <p className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      Page {page.pageNumber}
                    </p>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {page.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
