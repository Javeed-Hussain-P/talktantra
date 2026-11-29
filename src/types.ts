export type NavSection =
  | 'home'
  | 'talk'
  | 'legal'
  | 'documents'
  | 'finance'
  | 'actions';

export type SupportedLanguage =
  | 'en-IN'
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'kn-IN';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

export interface SuggestedDraftPayload {
  title: string;
  category: 'Legal Grievance' | 'Government Application' | 'Document Correction' | 'Financial Request';
  recipient: string;
  subject: string;
  body: string;
  applicantName?: string;
  applicantContact?: string;
}

export interface CompletedApplicationPayload {
  title: string;
  category: SuggestedDraftPayload['category'];
  recipient: string;
  subject: string;
  body: string;
  applicantName: string;
  applicantContact: string;
  filledAnswers: Array<{ label: string; answer: string }>;
}

export interface VoiceChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  language?: SupportedLanguage;
  suggestedDraft?: SuggestedDraftPayload | null;
  completedApplication?: CompletedApplicationPayload | null;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface LegalAssistResult {
  issueTitle: string;
  summaryOfRights: string;
  applicableProcedure: string[];
  nextSteps: string[];
  officialHelplines: string[];
  draft: SuggestedDraftPayload;
  sources: GroundingSource[];
  disclaimer: string;
}

export interface DocumentPageText {
  pageNumber: number;
  text: string;
}

export interface DocumentJargonItem {
  term: string;
  simpleMeaning: string;
  pageRef: string;
}

export interface DocumentIssueItem {
  severity: 'high' | 'medium' | 'low';
  issue: string;
  whyItMatters: string;
  pageRef: string;
  suggestedFix: string;
}

export interface DocumentAnalysisResult {
  fileName: string;
  documentType: string;
  pageCountEstimate: number;
  plainSummary: string;
  extractedTextByPage: DocumentPageText[];
  jargonExplained: DocumentJargonItem[];
  issuesAndMissingFields: DocumentIssueItem[];
  nextSteps: string[];
  voiceSummaryScript: string;
  suggestedDraft?: SuggestedDraftPayload | null;
}

export interface LoanInput {
  monthlyIncome: number;
  monthlyExpenses: number;
  existingEmis: number;
  loanAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  loanPurpose: string;
}

export interface LoanCalculation {
  monthlyEmi: number;
  totalInterest: number;
  totalRepayment: number;
  totalMonthlyDebt: number;
  debtToIncomeRatio: number;
  disposableAfterEmi: number;
  affordabilityLevel: 'comfortable' | 'caution' | 'high_risk';
  affordabilityLabel: string;
  riskFlags: string[];
}

export interface FinancialAdviceResult {
  calculation: LoanCalculation;
  plainLanguageAdvice: string;
  questionsToAskLender: string[];
  saferAlternativeTip: string;
  voiceSummaryScript: string;
}

export type ActionDraftStatus =
  | 'pending_review'
  | 'approved'
  | 'marked_submitted';

export interface ActionHistoryEntry {
  id: string;
  timestamp: string;
  action: string;
  note: string;
}

export interface ActionDraft {
  id: string;
  title: string;
  category: SuggestedDraftPayload['category'];
  recipient: string;
  subject: string;
  applicantName: string;
  applicantContact: string;
  body: string;
  status: ActionDraftStatus;
  createdAt: string;
  updatedAt: string;
  sourceModule: 'Voice Assistant' | 'Legal Assistant' | 'Document Analysis' | 'Financial Assistant' | 'Manual Draft';
  history: ActionHistoryEntry[];
}
