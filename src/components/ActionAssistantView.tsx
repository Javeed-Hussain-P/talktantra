import { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Plus,
  CheckCircle2,
  Download,
  Copy,
  Check,
  Trash2,
  Volume2,
  Square,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import type { ActionDraft, SupportedLanguage } from '../types';
import { speakText, stopAllSpeech } from '../utils/speech';
import { getTranslations } from '../utils/i18n';

interface ActionAssistantViewProps {
  drafts: ActionDraft[];
  selectedDraftId: string | null;
  language: SupportedLanguage;
  onSelectDraft: (id: string) => void;
  onCreateBlankDraft: () => void;
  onUpdateDraft: (
    id: string,
    updates: Partial<Pick<ActionDraft, 'recipient' | 'subject' | 'applicantName' | 'applicantContact' | 'body'>>,
    historyNote?: string
  ) => void;
  onApproveDraft: (id: string) => void;
  onMarkSubmitted: (id: string) => void;
  onRecordDownload: (id: string) => void;
  onDeleteDraft: (id: string) => void;
}

const STATUS_LABELS: Record<ActionDraft['status'], { label: string; className: string }> = {
  pending_review: {
    label: 'Pending Your Review',
    className: 'text-amber-800',
  },
  approved: {
    label: 'Approved — Ready to Submit',
    className: 'text-emerald-800',
  },
  marked_submitted: {
    label: 'Marked Submitted by You',
    className: 'text-blue-800',
  },
};

export function ActionAssistantView({
  drafts,
  selectedDraftId,
  language,
  onSelectDraft,
  onCreateBlankDraft,
  onUpdateDraft,
  onApproveDraft,
  onMarkSubmitted,
  onRecordDownload,
  onDeleteDraft,
}: ActionAssistantViewProps) {
  const activeDraft =
    drafts.find((d) => d.id === selectedDraftId) || drafts[0] || null;

  const [approvalChecked, setApprovalChecked] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setApprovalChecked(false);
    stopAllSpeech();
    setIsSpeaking(false);
  }, [activeDraft?.id]);

  function formatFullLetter(draft: ActionDraft): string {
    const nameLine = draft.applicantName.trim() || '[Your Full Name]';
    const contactLine = draft.applicantContact.trim() || '[Your Phone / Address]';
    return `To,\n${draft.recipient}\n\nSubject: ${draft.subject}\n\n${draft.body}\n\nApplicant: ${nameLine}\nContact: ${contactLine}\nDate: ${new Date().toLocaleDateString('en-IN')}\n`;
  }

  function handleDownload(draft: ActionDraft) {
    const content = formatFullLetter(draft);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onRecordDownload(draft.id);
  }

  async function handleCopy(draft: ActionDraft) {
    try {
      await navigator.clipboard.writeText(formatFullLetter(draft));
      setCopiedId(draft.id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  }

  async function handleListenDraft(draft: ActionDraft) {
    if (isSpeaking) {
      stopAllSpeech();
      setIsSpeaking(false);
      return;
    }
    await speakText(
      `Draft for ${draft.recipient}. Subject: ${draft.subject}. ${draft.body}`,
      language,
      {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {getTranslations(language).modules.actionsTitle}
          </h1>
          <p className="text-base text-slate-600 mt-1">
            {getTranslations(language).modules.actionsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateBlankDraft}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{getTranslations(language).modules.newDraftBtn}</span>
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-4">
          <ClipboardCheck className="w-12 h-12 text-blue-700 mx-auto" aria-hidden="true" />
          <h2 className="text-xl font-bold text-slate-900">No drafts saved yet</h2>
          <p className="text-base text-slate-600">
            Ask TalkTantra by voice, analyze a document, or describe a legal grievance to generate
            a formal letter draft here for your review.
          </p>
          <button
            type="button"
            onClick={onCreateBlankDraft}
            className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Write a Custom Letter Draft</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Drafts List */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">
                Your Drafts ({drafts.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
              {drafts.map((draft) => {
                const isSelected = activeDraft?.id === draft.id;
                const statusMeta = STATUS_LABELS[draft.status];
                return (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => onSelectDraft(draft.id)}
                    className={`w-full text-left p-4 transition-colors space-y-1 ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900 line-clamp-1">
                      {draft.title}
                    </p>
                    <p className="text-xs text-slate-600">
                      {draft.category} · {draft.sourceModule}
                    </p>
                    <p className={`text-xs font-semibold ${statusMeta.className}`}>
                      {statusMeta.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Review & Approval Workspace */}
          {activeDraft && (
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      {activeDraft.category} · Created from {activeDraft.sourceModule}
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
                      {activeDraft.title}
                    </h2>
                    <p
                      className={`text-sm font-semibold mt-1 ${
                        STATUS_LABELS[activeDraft.status].className
                      }`}
                    >
                      Status: {STATUS_LABELS[activeDraft.status].label}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleListenDraft(activeDraft)}
                      className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteDraft(activeDraft.id)}
                      aria-label="Delete draft"
                      className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-300 text-slate-600 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Editable Applicant & Letter Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="draft-applicant-name"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Your Full Name
                    </label>
                    <input
                      id="draft-applicant-name"
                      type="text"
                      value={activeDraft.applicantName}
                      onChange={(e) =>
                        onUpdateDraft(activeDraft.id, { applicantName: e.target.value })
                      }
                      placeholder="Enter your full name"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-blue-700"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="draft-applicant-contact"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Phone Number or Address
                    </label>
                    <input
                      id="draft-applicant-contact"
                      type="text"
                      value={activeDraft.applicantContact}
                      onChange={(e) =>
                        onUpdateDraft(activeDraft.id, { applicantContact: e.target.value })
                      }
                      placeholder="Enter phone or village/city address"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-blue-700"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="draft-recipient"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Recipient Authority / Office
                  </label>
                  <input
                    id="draft-recipient"
                    type="text"
                    value={activeDraft.recipient}
                    onChange={(e) =>
                      onUpdateDraft(activeDraft.id, { recipient: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="draft-subject"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Subject Line
                  </label>
                  <input
                    id="draft-subject"
                    type="text"
                    value={activeDraft.subject}
                    onChange={(e) =>
                      onUpdateDraft(activeDraft.id, { subject: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="draft-body"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Letter Body (Review and edit placeholders before approving)
                  </label>
                  <textarea
                    id="draft-body"
                    rows={9}
                    value={activeDraft.body}
                    onChange={(e) =>
                      onUpdateDraft(activeDraft.id, { body: e.target.value })
                    }
                    className="w-full p-4 rounded-xl bg-white border border-slate-300 text-base text-slate-900 leading-relaxed focus:outline-none focus:border-blue-700"
                  />
                </div>

                {/* Mandatory Human Approval Gate */}
                {activeDraft.status === 'pending_review' ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert
                        className="w-5 h-5 text-amber-800 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold text-amber-950">
                        Explicit Citizen Approval Required Before Export or Submission
                      </p>
                    </div>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={approvalChecked}
                        onChange={(e) => setApprovalChecked(e.target.checked)}
                        className="mt-1 w-5 h-5 rounded border-slate-400 text-blue-700 focus:ring-blue-700"
                      />
                      <span className="text-sm text-slate-800 leading-relaxed">
                        I have reviewed this draft, verified that my name and facts are accurate,
                        and understand that TalkTantra is an independent AI service that does not
                        automatically file documents with government portals without an authorized
                        integration.
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={!approvalChecked}
                      onClick={() => onApproveDraft(activeDraft.id)}
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-base font-semibold hover:bg-emerald-800 disabled:opacity-40 transition-colors"
                    >
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      <span>Approve Draft</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                    <p className="text-sm font-semibold text-emerald-900">
                      {activeDraft.status === 'approved'
                        ? 'Draft approved by you. Download or copy this letter to submit at the official office or portal.'
                        : 'You marked this letter as submitted.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDownload(activeDraft)}
                        className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>Download Official Letter (.txt)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopy(activeDraft)}
                        className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors"
                      >
                        {copiedId === activeDraft.id ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" aria-hidden="true" />
                            <span>Copy Text</span>
                          </>
                        )}
                      </button>

                      {activeDraft.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => onMarkSubmitted(activeDraft.id)}
                          className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2 rounded-xl border border-emerald-700 bg-white text-emerald-800 text-sm font-semibold hover:bg-emerald-50 transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Mark as Submitted by Me</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Activity History */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Activity History</h3>
                <ol className="divide-y divide-slate-200">
                  {activeDraft.history.map((entry) => (
                    <li
                      key={entry.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-2.5">
                        <Clock
                          className="w-4 h-4 text-slate-500 shrink-0 mt-1"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {entry.action}
                          </p>
                          <p className="text-sm text-slate-600">{entry.note}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                        {entry.timestamp}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
