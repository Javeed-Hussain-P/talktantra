import { useEffect, useState } from 'react';
import {
  Home,
  Mic,
  Scale,
  FileSearch,
  Calculator,
  ClipboardCheck,
  Languages,
  Menu,
  X,
  Bell,
  ShieldCheck,
  Globe,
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
  { id: 'home', label: 'Home · Talk to AI', mobileLabel: 'Home', icon: Home },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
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
    setActiveSection(section === 'talk' ? 'home' : section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAskVoiceWithContext(contextSummary: string) {
    setActiveVoiceContext(contextSummary);
    handleNavigate('home');
  }

  function handleSaveDraft(
    payload: SuggestedDraftPayload,
    sourceModule: ActionDraft['sourceModule'],
    opts?: { stayOnPage?: boolean }
  ) {
    const newId = `draft-${Date.now()}`;
    const timestamp = nowTime();
    const newDraft: ActionDraft = {
      id: newId,
      title: payload.title,
      category: payload.category,
      recipient: payload.recipient,
      subject: payload.subject,
      applicantName: payload.applicantName || '',
      applicantContact: payload.applicantContact || '',
      body: payload.body,
      status: 'pending_review',
      createdAt: new Date().toLocaleString('en-IN'),
      updatedAt: new Date().toLocaleString('en-IN'),
      sourceModule,
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp,
          action: payload.applicantName ? 'Filled Application Prepared' : 'Draft Created',
          note: `Generated from ${sourceModule}. Waiting for your review and approval.`,
        },
      ],
    };

    setDrafts((prev) => [newDraft, ...prev]);
    setSelectedDraftId(newId);
    if (!opts?.stayOnPage) {
      handleNavigate('actions');
    }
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
    label: item.id === 'home' ? `${t.nav.home} · ${t.nav.talk}` : t.nav[item.id],
    mobileLabel:
      item.id === 'home'
        ? t.nav.homeShort
        : item.id === 'legal'
          ? t.nav.legalShort
          : item.id === 'documents'
            ? t.nav.documentsShort
            : item.id === 'finance'
              ? t.nav.financeShort
              : t.nav.actions,
  }));
  const activeNavMeta = localizedNavItems.find((n) => n.id === activeSection) || localizedNavItems[0];

  const userInitial = (userName || 'C').trim().charAt(0).toUpperCase();

  const renderSidebarBody = () => (
    <>
      {/* TalkTantra Waveform Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavigate('home')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 group"
        >
          <span className="flex items-center gap-[3px] h-7" aria-hidden="true">
            <span className="w-[3px] h-3 rounded-full bg-purple-400/80" />
            <span className="w-[3px] h-6 rounded-full bg-violet-400" />
            <span className="w-[3px] h-7 rounded-full bg-white" />
            <span className="w-[3px] h-5 rounded-full bg-violet-400" />
            <span className="w-[3px] h-2.5 rounded-full bg-purple-400/80" />
          </span>
          <span className="flex flex-col">
            <span className="text-lg font-bold font-display tracking-tight text-white leading-none">
              TalkTantra
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-purple-300/80 mt-1">
              CITIZEN AI
            </span>
          </span>
        </button>

        {mobileMenuOpen && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Primary Nav Items */}
      <nav className="flex-1 px-3.5 py-4 space-y-1.5" aria-label="Primary Navigation">
        {localizedNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6] text-white shadow-lg shadow-purple-950/50'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                {item.id === 'home' ? (
                  <span className="relative inline-flex items-center justify-center w-5 h-5" aria-hidden="true">
                    <Home className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-300'}`} />
                    <Mic
                      className={`w-2.5 h-2.5 absolute -bottom-0.5 -right-1 rounded-full ${
                        isActive ? 'bg-[#7C3AED] text-white' : 'bg-[#161233] text-purple-300'
                      }`}
                    />
                  </span>
                ) : (
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-300'}`}
                    aria-hidden="true"
                  />
                )}
                <span className={isActive ? 'font-semibold' : ''}>{item.label}</span>
              </span>
              {item.id === 'actions' && pendingActionsCount > 0 && (
                <span
                  className={`min-w-[22px] h-[22px] px-1.5 inline-flex items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums ${
                    isActive ? 'bg-white/25 text-white' : 'bg-[#7C3AED] text-white'
                  }`}
                >
                  {pendingActionsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile + Language + Civic Dome Artwork */}
      <div className="px-3.5 pt-3 space-y-2.5 border-t border-white/10">
        {userName && (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setShowWelcome(true);
            }}
            title={t.nav.changeProfile}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 transition-colors text-left"
          >
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {userInitial}
            </span>
            <span className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-white truncate">{userName}</span>
              <span className="text-[11px] text-purple-200/70">Citizen</span>
            </span>
          </button>
        )}

        <div className="relative flex items-center">
          <Globe className="w-4 h-4 text-purple-300 absolute left-3 pointer-events-none" aria-hidden="true" />
          <label htmlFor="desktop-language-select" className="sr-only">
            {t.nav.languageLabel}
          </label>
          <select
            id="desktop-language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-slate-100 focus:outline-none focus:border-[#8B5CF6]"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code} className="bg-[#161233] text-white">
                {lang.label} ({lang.nativeLabel})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subtle Civic Parliament Dome + Tricolor Ribbon Accent */}
      <div className="mt-3 relative overflow-hidden pt-2" aria-hidden="true">
        <svg viewBox="0 0 260 72" className="w-full h-16 block" preserveAspectRatio="none">
          <g fill="none" stroke="rgba(196,181,253,0.45)" strokeWidth="1.2">
            <path d="M130 14 L130 22" />
            <rect x="130" y="14" width="12" height="3" fill="#FF9933" stroke="none" />
            <rect x="130" y="17" width="12" height="3" fill="#FFFFFF" stroke="none" />
            <rect x="130" y="20" width="12" height="3" fill="#138808" stroke="none" />
            <path d="M108 38 C108 24 152 24 152 38" fill="rgba(139,92,246,0.22)" />
            <rect x="92" y="38" width="76" height="6" rx="1" fill="rgba(139,92,246,0.18)" />
            <rect x="82" y="44" width="96" height="22" fill="rgba(139,92,246,0.15)" />
            <line x1="96" y1="44" x2="96" y2="66" />
            <line x1="110" y1="44" x2="110" y2="66" />
            <line x1="124" y1="44" x2="124" y2="66" />
            <line x1="136" y1="44" x2="136" y2="66" />
            <line x1="150" y1="44" x2="150" y2="66" />
            <line x1="164" y1="44" x2="164" y2="66" />
          </g>
          <path d="M0 56 Q65 44 130 58 T260 54 L260 60 Q195 66 130 62 T0 62 Z" fill="#FF9933" opacity="0.85" />
          <path d="M0 62 Q65 50 130 64 T260 60 L260 66 Q195 72 130 68 T0 68 Z" fill="#FFFFFF" opacity="0.9" />
          <path d="M0 68 Q65 56 130 70 T260 66 L260 72 L0 72 Z" fill="#138808" opacity="0.9" />
        </svg>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F4F5FA] text-[#1B1642] flex flex-col lg:flex-row">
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

      {/* Desktop Fixed Deep Indigo Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-gradient-to-b from-[#161233] via-[#1B1640] to-[#221A52] text-slate-200 z-30 shadow-xl">
        {renderSidebarBody()}
      </aside>

      {/* Tablet / Mobile Collapsible Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#161233]/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] flex flex-col bg-gradient-to-b from-[#161233] via-[#1B1640] to-[#221A52] text-slate-200 h-full shadow-2xl z-10">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Desktop Clean White Top Bar */}
        <header className="hidden lg:flex items-center justify-between gap-6 h-16 px-7 bg-white border-b border-[#E5E7F0] sticky top-0 z-20">
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
            <span className="text-base font-bold font-display text-[#1B1642]">
              {activeNavMeta.label}
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F8F9FC] border border-[#E5E7F0] text-xs font-medium text-[#475569] truncate">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.nav.topTagline}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('actions')}
              aria-label="Pending actions"
              className="relative w-9 h-9 rounded-full bg-[#F8F9FC] border border-[#E5E7F0] flex items-center justify-center text-[#1B1642] hover:bg-[#F3EEFF] transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {pendingActionsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-red-500 absolute top-2 right-2" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-sm font-semibold shadow-sm shadow-purple-600/25 hover:from-[#5B21B6] hover:to-[#6D28D9] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.talk}</span>
            </button>
          </div>
        </header>

        {/* Mobile / Tablet Compact Top App Bar with Collapsible Sidebar Toggle */}
        <header className="lg:hidden sticky top-0 z-30 h-[56px] px-4 bg-white border-b border-[#E5E7F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#E5E7F0] text-[#1B1642] hover:bg-[#F4F1FF]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="text-lg font-bold font-display text-[#1B1642] whitespace-nowrap shrink-0"
            >
              TalkTantra
            </button>
          </div>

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
          {(activeSection === 'home' || activeSection === 'talk') && (
            <VoiceAssistantView
              language={language}
              userName={userName}
              pendingPrompt={pendingVoicePrompt}
              onClearPendingPrompt={() => setPendingVoicePrompt(null)}
              activeContext={activeVoiceContext}
              onClearContext={() => setActiveVoiceContext(null)}
              onSaveDraft={(draft, _src, opts) => handleSaveDraft(draft, 'Voice Assistant', opts)}
              onNavigate={handleNavigate}
              pendingActionsCount={pendingActionsCount}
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
              userName={userName}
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
                {item.id === 'home' ? (
                  <span className="relative inline-flex items-center justify-center w-5 h-5" aria-hidden="true">
                    <Home className="w-5 h-5" />
                    <Mic className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 rounded-full bg-white" />
                  </span>
                ) : (
                  <Icon className="w-5 h-5" aria-hidden="true" />
                )}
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
