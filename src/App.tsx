import { useEffect, useState } from 'react';
import {
  Home,
  Mic,
  Scale,
  FileSearch,
  Calculator,
  ClipboardCheck,
  Languages,
  User,
} from 'lucide-react';
import type {
  ActionDraft,
  NavSection,
  SuggestedDraftPayload,
  SupportedLanguage,
} from './types';
import { SUPPORTED_LANGUAGES, stopAllSpeech } from './utils/speech';
import { getTranslations } from './utils/i18n';
import { WelcomeModal } from './components/WelcomeModal';
import { HomeView } from './components/HomeView';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import { LegalAssistantView } from './components/LegalAssistantView';
import { DocumentAnalysisView } from './components/DocumentAnalysisView';
import { FinancialAssistantView } from './components/FinancialAssistantView';
import { ActionAssistantView } from './components/ActionAssistantView';

const STORAGE_KEY = 'talktantra_action_drafts_v1';

const INITIAL_DEMO_DRAFT: ActionDraft = {
  id: 'draft-sample-1',
  title: 'Example: Request for Pending Widow Pension Disbursement',
  category: 'Government Application',
  recipient: 'District Social Welfare Officer, [Your District]',
  subject: 'Request for release of approved monthly pension arrears',
  applicantName: '',
  applicantContact: '',
  body:
    'Respected Sir/Madam,\n\nI am writing to respectfully inform you that my pension application (Reference No. [Application Number]) was approved on [Approval Date], but the monthly pension amount has not yet been credited to my bank account.\n\nI kindly request your office to verify my bank passbook linkage and release the pending pension disbursement at the earliest.\n\nThank you for your assistance.',
  status: 'pending_review',
  createdAt: new Date().toLocaleString('en-IN'),
  updatedAt: new Date().toLocaleString('en-IN'),
  sourceModule: 'Manual Draft',
  history: [
    {
      id: 'h-init-1',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: 'Sample Draft Prepared',
      note: 'Loaded as an editable template awaiting your details and explicit approval.',
    },
  ],
};

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
  { id: 'talk', label: 'Talk to AI', mobileLabel: 'Talk', icon: Mic },
  { id: 'legal', label: 'Legal Assistance', mobileLabel: 'Legal', icon: Scale },
  { id: 'documents', label: 'Document Analysis', mobileLabel: 'Docs', icon: FileSearch },
  { id: 'finance', label: 'Financial Assistant', mobileLabel: 'Finance', icon: Calculator },
  { id: 'actions', label: 'My Actions', mobileLabel: 'Actions', icon: ClipboardCheck },
];

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [language, setLanguage] = useState<SupportedLanguage>('en-IN');
  const [userName, setUserName] = useState<string>('');
  const [showWelcome, setShowWelcome] = useState<boolean>(true);
  const [pendingVoicePrompt, setPendingVoicePrompt] = useState<string | null>(null);
  const [activeVoiceContext, setActiveVoiceContext] = useState<string | null>(null);
  const t = getTranslations(language);

  const [drafts, setDrafts] = useState<ActionDraft[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ActionDraft[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read issues
    }
    return [INITIAL_DEMO_DRAFT];
  });

  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(
    drafts[0]?.id ?? null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      // Ignore storage write issues
    }
  }, [drafts]);

  function handleNavigate(section: NavSection) {
    stopAllSpeech();
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleStartVoicePrompt(promptText: string) {
    setPendingVoicePrompt(promptText);
    handleNavigate('talk');
  }

  function handleAskVoiceWithContext(contextSummary: string) {
    setActiveVoiceContext(contextSummary);
    handleNavigate('talk');
  }

  function handleSaveDraft(
    payload: SuggestedDraftPayload,
    sourceModule: ActionDraft['sourceModule']
  ) {
    const newId = `draft-${Date.now()}`;
    const timestamp = nowTime();
    const newDraft: ActionDraft = {
      id: newId,
      title: payload.title,
      category: payload.category,
      recipient: payload.recipient,
      subject: payload.subject,
      applicantName: '',
      applicantContact: '',
      body: payload.body,
      status: 'pending_review',
      createdAt: new Date().toLocaleString('en-IN'),
      updatedAt: new Date().toLocaleString('en-IN'),
      sourceModule,
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp,
          action: 'Draft Created',
          note: `Generated from ${sourceModule}. Waiting for your review and approval.`,
        },
      ],
    };

    setDrafts((prev) => [newDraft, ...prev]);
    setSelectedDraftId(newId);
    handleNavigate('actions');
  }

  function handleCreateBlankDraft() {
    const newId = `draft-${Date.now()}`;
    const blank: ActionDraft = {
      id: newId,
      title: 'Custom Citizen Application',
      category: 'Government Application',
      recipient: 'Concerned Public Authority',
      subject: 'Application for Citizen Assistance',
      applicantName: '',
      applicantContact: '',
      body: 'Respected Sir/Madam,\n\n[Write or dictate your request clearly here.]\n\nThank you.',
      status: 'pending_review',
      createdAt: new Date().toLocaleString('en-IN'),
      updatedAt: new Date().toLocaleString('en-IN'),
      sourceModule: 'Manual Draft',
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp: nowTime(),
          action: 'Blank Draft Created',
          note: 'Ready for your edits and approval.',
        },
      ],
    };
    setDrafts((prev) => [blank, ...prev]);
    setSelectedDraftId(newId);
  }

  function handleUpdateDraft(
    id: string,
    updates: Partial<
      Pick<ActionDraft, 'recipient' | 'subject' | 'applicantName' | 'applicantContact' | 'body'>
    >
  ) {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const wasApproved = d.status !== 'pending_review';
        return {
          ...d,
          ...updates,
          status: 'pending_review',
          updatedAt: new Date().toLocaleString('en-IN'),
          history: wasApproved
            ? [
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowTime(),
                  action: 'Draft Edited',
                  note: 'Re-opened for review after edits.',
                },
                ...d.history,
              ]
            : d.history,
        };
      })
    );
  }

  function handleApproveDraft(id: string) {
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              status: 'approved',
              updatedAt: new Date().toLocaleString('en-IN'),
              history: [
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowTime(),
                  action: 'Approved by Citizen',
                  note: 'User explicitly reviewed details and approved draft for export/submission.',
                },
                ...d.history,
              ],
            }
          : d
      )
    );
  }

  function handleRecordDownload(id: string) {
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              history: [
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowTime(),
                  action: 'Official Letter Downloaded',
                  note: 'Saved locally as a text document for citizen submission.',
                },
                ...d.history,
              ],
            }
          : d
      )
    );
  }

  function handleMarkSubmitted(id: string) {
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              status: 'marked_submitted',
              updatedAt: new Date().toLocaleString('en-IN'),
              history: [
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowTime(),
                  action: 'Marked Submitted',
                  note: 'Confirmed submitted by citizen outside TalkTantra.',
                },
                ...d.history,
              ],
            }
          : d
      )
    );
  }

  function handleDeleteDraft(id: string) {
    setDrafts((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (selectedDraftId === id) {
        setSelectedDraftId(next[0]?.id ?? null);
      }
      return next;
    });
  }

  const pendingActionsCount = drafts.filter((d) => d.status === 'pending_review').length;
  const localizedNavItems = NAV_ITEMS.map((item) => ({
    ...item,
    label: t.nav[item.id],
    mobileLabel:
      item.id === 'home'
        ? t.nav.homeShort
        : item.id === 'talk'
          ? t.nav.talkShort
          : item.id === 'legal'
            ? t.nav.legalShort
            : item.id === 'documents'
              ? t.nav.documentsShort
              : item.id === 'finance'
                ? t.nav.financeShort
                : t.nav.actions,
  }));
  const activeNavMeta = localizedNavItems.find((n) => n.id === activeSection) || localizedNavItems[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {showWelcome && (
        <WelcomeModal
          initialName={userName}
          language={language}
          onLanguageChange={(nextLang) => setLanguage(nextLang)}
          onComplete={(name, chosenLang) => {
            setUserName(name);
            setLanguage(chosenLang);
            setShowWelcome(false);
          }}
        />
      )}

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-xl font-bold font-display tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            TalkTantra
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Primary Navigation">
          {localizedNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-blue-700' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'actions' && pendingActionsCount > 0 && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {pendingActionsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Profile & Language Selector in Sidebar Workspace */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          {userName && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex items-center gap-2 min-w-0">
                <User className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-blue-900 truncate">
                  {t.nav.greetingPrefix} {userName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowWelcome(true)}
                className="text-[11px] font-semibold text-blue-700 hover:underline shrink-0"
                title={t.nav.changeProfile}
              >
                {t.nav.changeProfile.split(' ')[0]}
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="desktop-language-select"
              className="flex items-center gap-2 text-xs font-semibold text-slate-600"
            >
              <Languages className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.languageLabel}</span>
            </label>
            <select
              id="desktop-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="w-full min-h-[42px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:border-blue-700"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} — {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            {t.nav.sidebarNote}
          </p>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Desktop Top Bar (3-zone contract) */}
        <header className="hidden lg:flex items-center justify-between gap-8 h-16 px-8 bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="text-base font-semibold text-slate-900 whitespace-nowrap shrink-0">
            {activeNavMeta.label}
          </div>

          <p className="text-sm text-slate-600 truncate">
            {t.nav.topTagline}
          </p>

          <button
            type="button"
            onClick={() => handleNavigate('talk')}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.talk}</span>
          </button>
        </header>

        {/* Mobile Compact Top App Bar (<= 52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-white/95 backdrop-blur-md border-b border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-lg font-bold font-display text-slate-900 whitespace-nowrap shrink-0"
          >
            TalkTantra
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="mobile-language-select" className="sr-only">
              Select language
            </label>
            <select
              id="mobile-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="h-9 px-2.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleNavigate('actions')}
              className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Actions ({pendingActionsCount})
            </button>
          </div>
        </header>

        {/* Viewport Workspace */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 pb-24 lg:pb-12">
          {activeSection === 'home' && (
            <HomeView
              language={language}
              userName={userName}
              onNavigate={handleNavigate}
              onStartVoicePrompt={handleStartVoicePrompt}
              pendingActionsCount={pendingActionsCount}
            />
          )}

          {activeSection === 'talk' && (
            <VoiceAssistantView
              language={language}
              userName={userName}
              pendingPrompt={pendingVoicePrompt}
              onClearPendingPrompt={() => setPendingVoicePrompt(null)}
              activeContext={activeVoiceContext}
              onClearContext={() => setActiveVoiceContext(null)}
              onSaveDraft={(draft) => handleSaveDraft(draft, 'Voice Assistant')}
            />
          )}

          {activeSection === 'legal' && (
            <LegalAssistantView
              language={language}
              onSaveDraft={(draft) => handleSaveDraft(draft, 'Legal Assistant')}
            />
          )}

          {activeSection === 'documents' && (
            <DocumentAnalysisView
              language={language}
              onSaveDraft={(draft) => handleSaveDraft(draft, 'Document Analysis')}
              onAskVoiceAboutDocument={handleAskVoiceWithContext}
            />
          )}

          {activeSection === 'finance' && (
            <FinancialAssistantView
              language={language}
              onAskVoiceAboutLoan={handleAskVoiceWithContext}
            />
          )}

          {activeSection === 'actions' && (
            <ActionAssistantView
              drafts={drafts}
              selectedDraftId={selectedDraftId}
              language={language}
              onSelectDraft={setSelectedDraftId}
              onCreateBlankDraft={handleCreateBlankDraft}
              onUpdateDraft={handleUpdateDraft}
              onApproveDraft={handleApproveDraft}
              onMarkSubmitted={handleMarkSubmitted}
              onRecordDownload={handleRecordDownload}
              onDeleteDraft={handleDeleteDraft}
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="hidden lg:block border-t border-slate-200 bg-white px-8 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-slate-500">
            <span>{t.nav.footerLeft}</span>
            <span>{t.nav.footerRight}</span>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 primary destinations, <= 60px) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {localizedNavItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'text-blue-700' : 'text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
