import type { SupportedLanguage } from '../types';
import { fetchApiJson } from './api';

export interface InterviewField {
  key: string;
  label: string;
  question: string;
  value?: string;
  skipped?: boolean;
}

export interface InterviewSession {
  formType: string;
  title: string;
  category: string;
  recipient: string;
  subject: string;
  body: string;
  fields: InterviewField[];
  documentsToAttach: string[];
}

export interface FilledForm {
  title: string;
  category: string;
  recipient: string;
  subject: string;
  body: string;
  applicantName: string;
  applicantContact: string;
  documentsToAttach: string[];
  pendingFields: string[];
}

export interface InterviewResponse {
  done: boolean;
  session: InterviewSession;
  question?: string;
  progress?: { current: number; total: number };
  filled?: FilledForm;
}

interface InterviewContext {
  language: SupportedLanguage;
  userName?: string;
}

export function startFormInterview(
  ctx: InterviewContext & {
    formRequest: string;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
    activeContext?: string | null;
  }
): Promise<InterviewResponse> {
  return fetchApiJson<InterviewResponse>('/api/forms/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'start',
      language: ctx.language,
      userName: ctx.userName || undefined,
      formRequest: ctx.formRequest,
      history: ctx.history,
      activeContext: ctx.activeContext || undefined,
    }),
  });
}

export function answerFormInterview(
  ctx: InterviewContext & { session: InterviewSession; answer: string; skip?: boolean }
): Promise<InterviewResponse> {
  return fetchApiJson<InterviewResponse>('/api/forms/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'answer',
      language: ctx.language,
      userName: ctx.userName || undefined,
      session: ctx.session,
      answer: ctx.answer,
      skip: ctx.skip || undefined,
    }),
  });
}

/** Index of the field currently being asked (first one without an answer). */
export function currentFieldIndex(session: InterviewSession): number {
  const idx = session.fields.findIndex((f) => f.value === undefined && !f.skipped);
  return idx === -1 ? session.fields.length : idx;
}

// ---------- Plain-text letter used for print / download ----------

export interface ChatDraftFieldQuestion {
  id: string;
  field: string;
  label: string;
  kind: 'name' | 'contact' | 'placeholder';
  expectedType: 'name' | 'phone' | 'date' | 'number' | 'address' | 'text';
  questionText: string;
}

export interface InterviewAnswerEntry {
  id: string;
  field: string;
  label: string;
  kind: 'name' | 'contact' | 'placeholder';
  answer: string;
}

export interface ActiveChatInterview {
  draft: {
    title: string;
    category: 'Legal Grievance' | 'Government Application' | 'Document Correction' | 'Financial Request';
    recipient: string;
    subject: string;
    body: string;
    applicantName: string;
    applicantContact: string;
  };
  questions: ChatDraftFieldQuestion[];
  currentIndex: number;
  answers: InterviewAnswerEntry[];
}

export function inferFieldExpectedType(label: string, kind: 'name' | 'contact' | 'placeholder'): ChatDraftFieldQuestion['expectedType'] {
  const lower = label.toLowerCase();
  if (
    lower.includes('phone') ||
    lower.includes('mobile') ||
    lower.includes('contact number') ||
    lower.includes('whatsapp') ||
    lower.includes('cell')
  ) {
    return 'phone';
  }
  if (
    lower.includes('date') ||
    lower.includes('dob') ||
    lower.includes('birth') && !lower.includes('place') && !lower.includes('certificate') && !lower.includes('hospital')
  ) {
    return 'date';
  }
  if (
    lower.includes('aadhaar') ||
    lower.includes('aadhar') ||
    lower.includes('pin code') ||
    lower.includes('pincode') ||
    lower.includes('account number') ||
    lower.includes('age') ||
    lower.includes('income') ||
    lower.includes('amount')
  ) {
    return 'number';
  }
  if (
    kind === 'name' ||
    lower.includes('name') && !lower.includes('hospital') && !lower.includes('office') && !lower.includes('district') && !lower.includes('bank') && !lower.includes('school') && !lower.includes('village')
  ) {
    return 'name';
  }
  if (
    lower.includes('address') ||
    lower.includes('residence') ||
    lower.includes('street') ||
    lower.includes('locality')
  ) {
    return 'address';
  }
  return 'text';
}

/** Smartly classifies what kind of value the user actually spoke/typed. */
function detectValueShape(val: string): 'phone' | 'aadhaar' | 'pincode' | 'date' | 'person_name' | 'unknown' {
  const clean = val.trim();
  const digitsOnly = clean.replace(/[\s\-+()]/g, '');
  if (/^(?:91)?[6-9]\d{9}$/.test(digitsOnly)) return 'phone';
  if (/^\d{12}$/.test(digitsOnly)) return 'aadhaar';
  if (/^\d{6}$/.test(digitsOnly)) return 'pincode';
  if (
    /^\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}$/.test(clean) ||
    /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{2,4})\b/i.test(clean) ||
    /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})\b/i.test(clean)
  ) {
    return 'date';
  }
  // Purely alphabetic 1-4 words without digits/address tokens looks like a person's name
  if (
    /^[a-zA-Z\u0900-\u0D7F\s.']{2,45}$/.test(clean) &&
    clean.split(/\s+/).length <= 4 &&
    !/\b(road|street|nagar|colony|sector|district|block|hospital|office|yes|no|skip|back)\b/i.test(clean)
  ) {
    return 'person_name';
  }
  return 'unknown';
}

export interface SmartTurnResolution {
  kind: 'cancel' | 'skip' | 'go_back' | 'updated' | 'mismatch_warning';
  session: ActiveChatInterview;
  ackMessage: string;
  done: boolean;
}

/**
 * Intelligently interprets a user's spoken/typed message during an active form interview:
 * 1. Handles "back", "previous", "wait, go back", "change previous"
 * 2. Handles explicit corrections by detail number or field name:
 *    - "Detail 1 is Javeed" / "Change detail 1 to Javeed" / "Question 1 name is Javeed"
 *    - "My name is Javeed" / "Mobile number is 9876543210" (even if currently on a different question!)
 *    - Multi-part input: "My name is Javeed and mobile number is 9876543210"
 * 3. Validates the value against the currently asked field:
 *    - If the AI asked for Full Name (Detail 1) and the citizen accidentally gives a 10-digit Mobile Number:
 *      It automatically saves the Mobile Number into the Mobile/Phone field if the form has one, AND keeps Detail 1 (Full Name) active so it never puts their phone number in the Name box or gets out of sync!
 *    - If the AI asked for Mobile Number (Detail 2) and the citizen gives a person's Name ("Javeed"):
 *      It detects that "Javeed" is a Name, updates the Name field if needed, and keeps asking for the Mobile Number!
 */
export function resolveSmartInterviewTurn(
  rawText: string,
  session: ActiveChatInterview,
  language: SupportedLanguage,
  opts?: { forceSkip?: boolean; forceBack?: boolean; jumpToIndex?: number }
): SmartTurnResolution {
  const s = getInterviewStrings(language);
  const trimmed = rawText.trim();
  const questions = session.questions;
  const total = questions.length;

  const setAnswerForQuestion = (
    list: InterviewAnswerEntry[],
    q: ChatDraftFieldQuestion,
    value: string
  ): InterviewAnswerEntry[] => {
    const filtered = list.filter((a) => a.id !== q.id);
    return [
      ...filtered,
      {
        id: q.id,
        field: q.field,
        label: q.label,
        kind: q.kind,
        answer: value.trim(),
      },
    ];
  };

  const firstUnansweredIndex = (
    list: InterviewAnswerEntry[],
    skippedIds: Set<string>,
    startFrom = 0
  ): number => {
    const answeredIds = new Set(list.map((a) => a.id));
    for (let i = startFrom; i < total; i++) {
      if (!answeredIds.has(questions[i].id) && !skippedIds.has(questions[i].id)) return i;
    }
    for (let i = 0; i < total; i++) {
      if (!answeredIds.has(questions[i].id) && !skippedIds.has(questions[i].id)) return i;
    }
    return total;
  };

  // 0. Jump directly to a specific question index (e.g. clicking a field chip or Back button)
  if (typeof opts?.jumpToIndex === 'number' && opts.jumpToIndex >= 0 && opts.jumpToIndex < total) {
    const targetIdx = opts.jumpToIndex;
    const targetQ = questions[targetIdx];
    const existing = session.answers.find((a) => a.id === targetQ.id)?.answer;
    const nextSession: ActiveChatInterview = {
      ...session,
      currentIndex: targetIdx,
    };
    const currentNote = existing ? ` (currently saved as "${existing}")` : '';
    return {
      kind: 'go_back',
      session: nextSession,
      done: false,
      ackMessage: `Moved to ${s.progress(targetIdx + 1, total)} — ${targetQ.label}${currentNote}.\n\n(${s.progress(targetIdx + 1, total)}) ${targetQ.questionText}`,
    };
  }

  // 1. Back / previous command ("back", "go back", "previous", "wrong", "mistake")
  const backRegex = /^(back|go back|step back|previous|last question|undo|wait go back|change previous|mistake|wrong|피छला|पीछे|वापस)$/i;
  if (opts?.forceBack || backRegex.test(trimmed)) {
    const prevIdx = Math.max(0, session.currentIndex - 1);
    const prevQ = questions[prevIdx];
    const existing = session.answers.find((a) => a.id === prevQ.id)?.answer;
    const nextSession: ActiveChatInterview = {
      ...session,
      currentIndex: prevIdx,
    };
    const currentNote = existing ? ` (currently "${existing}")` : '';
    return {
      kind: 'go_back',
      session: nextSession,
      done: false,
      ackMessage: `Stepped back to ${s.progress(prevIdx + 1, total)}: ${prevQ.label}${currentNote}. Tell me the new value to update it.\n\n(${s.progress(prevIdx + 1, total)}) ${prevQ.questionText}`,
    };
  }

  // 2. Cancel command
  if (!opts?.forceSkip && s.cancelWords.test(trimmed)) {
    return {
      kind: 'cancel',
      session,
      done: false,
      ackMessage: s.cancelled,
    };
  }

  // 3. Skip command
  const currentQ = questions[session.currentIndex];
  if (opts?.forceSkip || s.skipWords.test(trimmed)) {
    const nextIdx = session.currentIndex + 1;
    if (nextIdx >= total) {
      return {
        kind: 'skip',
        session: { ...session, currentIndex: total },
        done: true,
        ackMessage: `Skipped ${currentQ.label}.`,
      };
    }
    const nextQ = questions[nextIdx];
    return {
      kind: 'skip',
      session: { ...session, currentIndex: nextIdx },
      done: false,
      ackMessage: `Skipped ${currentQ.label}.\n\n(${s.progress(nextIdx + 1, total)}) ${nextQ.questionText}`,
    };
  }

  // 4. Explicit detail number correction: e.g. "Detail 1 is Javeed", "change detail 1 name to Javeed", "1 is Javeed", "question 2 is 9876543210"
  const detailNumMatch = trimmed.match(
    /^(?:change\s+|update\s+|set\s+|correct\s+|no\s+|sorry\s+)?(?:detail|question|field|number|step|#)\s*(\d{1,2})\s*(?:is|to|=|:|-|\s)\s*(.+)$/i
  );
  if (detailNumMatch) {
    const num = parseInt(detailNumMatch[1], 10);
    let rawVal = detailNumMatch[2].trim();
    if (num >= 1 && num <= total && rawVal) {
      const targetQ = questions[num - 1];
      // Strip leading field label if user said "Detail 1 name Javeed" or "Detail 1 full name is Javeed"
      const labelWords = targetQ.label.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
      for (const w of labelWords) {
        rawVal = rawVal.replace(new RegExp(`^(?:my\\s+|the\\s+)?${w}\\s*(?:is|:|-|=)?\\s*`, 'i'), '').trim();
      }
      rawVal = rawVal.replace(/^(?:name|full name|is|to)\s+(?:is\s+)?/i, '').trim() || detailNumMatch[2].trim();

      const updatedAnswers = setAnswerForQuestion(session.answers, targetQ, rawVal);
      const nextIdx = firstUnansweredIndex(updatedAnswers, new Set(), session.currentIndex);
      if (nextIdx >= total) {
        return {
          kind: 'updated',
          session: { ...session, answers: updatedAnswers, currentIndex: total },
          done: true,
          ackMessage: `Updated Detail ${num} (${targetQ.label}) to "${rawVal}".`,
        };
      }
      const nextQ = questions[nextIdx];
      return {
        kind: 'updated',
        session: { ...session, answers: updatedAnswers, currentIndex: nextIdx },
        done: false,
        ackMessage: `Updated Detail ${num} (${targetQ.label}) to "${rawVal}".\n\n(${s.progress(nextIdx + 1, total)}) ${nextQ.questionText}`,
      };
    }
  }

  // 5. Explicit field-name targeting or correction: e.g. "My name is Javeed", "Change mobile number to 9876543210", "Father's name is Abdul"
  const findQuestionByPhrase = (phrase: string): { index: number; q: ChatDraftFieldQuestion } | null => {
    const norm = phrase.toLowerCase().trim();
    if (!norm) return null;

    // Direct match against question labels
    let bestIndex = -1;
    let bestQ: ChatDraftFieldQuestion | null = null;
    let bestScore = 0;

    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      const qLower = q.label.toLowerCase();
      let score = 0;
      if (qLower === norm) score = 100;
      else if (qLower.includes(norm) || norm.includes(qLower)) score = 80;
      else {
        const tokens = norm.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
        const matched = tokens.filter((t) => qLower.includes(t));
        if (matched.length > 0) score = matched.length * 25;
      }
      // Common aliases
      if ((/\b(mobile|phone|cell|contact number)\b/.test(norm)) && q.expectedType === 'phone') score = Math.max(score, 90);
      if ((/\b(my name|full name|applicant name)\b/.test(norm) || norm === 'name') && (q.kind === 'name' || /applicant.*name|full name|^name$/i.test(qLower))) {
        score = Math.max(score, 95);
      }
      if (/\b(father|mother|parent|spouse|child)\b/.test(norm)) {
        const keyWord = norm.match(/\b(father|mother|parent|spouse|child)\b/)?.[1];
        if (keyWord && qLower.includes(keyWord)) score = Math.max(score, 95);
        else if (keyWord && !qLower.includes(keyWord)) score = 0;
      }
      if (score >= 50 && score > bestScore) {
        bestIndex = idx;
        bestQ = q;
        bestScore = score;
      }
    }
    return bestQ ? { index: bestIndex, q: bestQ } : null;
  };

  const namedCorrectionMatch = trimmed.match(
    /^(?:no\s*,?\s*|sorry\s*,?\s*|wait\s*,?\s*|actually\s*,?\s*|change\s+|update\s+|set\s+|my\s+)?([a-zA-Z'\s]{3,32}?)\s+(?:is|to|should be|=|:)\s+(.+)$/i
  );
  if (namedCorrectionMatch) {
    const fieldPhrase = namedCorrectionMatch[1].trim();
    const extractedVal = namedCorrectionMatch[2].trim();
    const matchedTarget = findQuestionByPhrase(fieldPhrase);
    if (matchedTarget && extractedVal) {
      const updatedAnswers = setAnswerForQuestion(session.answers, matchedTarget.q, extractedVal);
      const nextIdx = firstUnansweredIndex(updatedAnswers, new Set(), session.currentIndex);
      if (nextIdx >= total) {
        return {
          kind: 'updated',
          session: { ...session, answers: updatedAnswers, currentIndex: total },
          done: true,
          ackMessage: `Saved ${matchedTarget.q.label}: "${extractedVal}".`,
        };
      }
      const nextQ = questions[nextIdx];
      return {
        kind: 'updated',
        session: { ...session, answers: updatedAnswers, currentIndex: nextIdx },
        done: false,
        ackMessage: `Saved ${matchedTarget.q.label} as "${extractedVal}".\n\n(${s.progress(nextIdx + 1, total)}) ${nextQ.questionText}`,
      };
    }
  }

  // 6. Smart Type Validation & Auto-Routing when user gives the wrong type of detail for the current question!
  // Example from user: Detail 1 asks for Name, user gives Mobile Number ("9876543210").
  // Or Detail 2 asks for Mobile Number, user gives Name ("Javeed" or "name Javeed").
  const valueShape = detectValueShape(trimmed);

  // Strip prefix like "name Javeed" -> field "name", value "Javeed"
  const prefixLabelMatch = trimmed.match(/^(?:detail\s*\d+\s*)?(name|full name|mobile|phone|number|dob|date of birth|address)\s+(.+)$/i);
  if (prefixLabelMatch) {
    const matchedTarget = findQuestionByPhrase(prefixLabelMatch[1]);
    const cleanVal = prefixLabelMatch[2].replace(/^(?:is|:|-)\s*/i, '').trim();
    if (matchedTarget && cleanVal) {
      const updatedAnswers = setAnswerForQuestion(session.answers, matchedTarget.q, cleanVal);
      const nextIdx = firstUnansweredIndex(updatedAnswers, new Set(), 0);
      if (nextIdx >= total) {
        return {
          kind: 'updated',
          session: { ...session, answers: updatedAnswers, currentIndex: total },
          done: true,
          ackMessage: `Saved ${matchedTarget.q.label}: "${cleanVal}".`,
        };
      }
      const nextQ = questions[nextIdx];
      return {
        kind: 'updated',
        session: { ...session, answers: updatedAnswers, currentIndex: nextIdx },
        done: false,
        ackMessage: `Saved ${matchedTarget.q.label} as "${cleanVal}".\n\n(${s.progress(nextIdx + 1, total)}) ${nextQ.questionText}`,
      };
    }
  }

  // Case A: Current question expects a Name, but the user gave a 10-digit Phone Number, Date, or Aadhaar/Pincode!
  if (currentQ.expectedType === 'name' && (valueShape === 'phone' || valueShape === 'date' || valueShape === 'aadhaar')) {
    if (valueShape === 'phone') {
      const phoneQIndex = questions.findIndex((q) => q.expectedType === 'phone' || /phone|mobile|contact/i.test(q.label));
      if (phoneQIndex !== -1) {
        const phoneQ = questions[phoneQIndex];
        const updatedAnswers = setAnswerForQuestion(session.answers, phoneQ, trimmed);
        return {
          kind: 'mismatch_warning',
          session: { ...session, answers: updatedAnswers, currentIndex: session.currentIndex },
          done: false,
          ackMessage: `That looks like a mobile number ("${trimmed}"), so I automatically saved it under Detail ${phoneQIndex + 1} (${phoneQ.label})! Let's still fill Detail ${session.currentIndex + 1} (${currentQ.label}).\n\n(${s.progress(session.currentIndex + 1, total)}) ${currentQ.questionText}`,
        };
      }
    }
    return {
      kind: 'mismatch_warning',
      session,
      done: false,
      ackMessage: `"${trimmed}" looks like a ${valueShape === 'phone' ? 'phone number' : valueShape}, not ${currentQ.label}. Please tell me your ${currentQ.label} (or click Skip if you want to leave it blank).\n\n(${s.progress(session.currentIndex + 1, total)}) ${currentQ.questionText}`,
    };
  }

  // Case B: Current question expects a Phone Number, but the user gave a Person's Name (e.g., "Javeed")!
  if (currentQ.expectedType === 'phone' && valueShape !== 'phone') {
    const digitsCount = trimmed.replace(/\D/g, '').length;
    if (valueShape === 'person_name' || digitsCount < 6) {
      // Check if they were actually trying to give or fix the Name field!
      const nameQIndex = questions.findIndex((q) => q.expectedType === 'name');
      if (nameQIndex !== -1 && valueShape === 'person_name') {
        const nameQ = questions[nameQIndex];
        const updatedAnswers = setAnswerForQuestion(session.answers, nameQ, trimmed);
        return {
          kind: 'mismatch_warning',
          session: { ...session, answers: updatedAnswers, currentIndex: session.currentIndex },
          done: false,
          ackMessage: `"${trimmed}" is a name, so I saved "${trimmed}" under Detail ${nameQIndex + 1} (${nameQ.label}) instead of ${currentQ.label}! Now please share your 10-digit ${currentQ.label}.\n\n(${s.progress(session.currentIndex + 1, total)}) ${currentQ.questionText}`,
        };
      }
      return {
        kind: 'mismatch_warning',
        session,
        done: false,
        ackMessage: `"${trimmed}" does not look like a valid phone number for ${currentQ.label}. Please enter a 10-digit mobile/phone number (or say "Change Detail 1 to ${trimmed}" if you want to update another field).\n\n(${s.progress(session.currentIndex + 1, total)}) ${currentQ.questionText}`,
      };
    }
  }

  // Case C: Current question expects a Date (e.g. Date of Birth), but user gave a 10-digit Phone Number
  if (currentQ.expectedType === 'date' && valueShape === 'phone') {
    const phoneQIndex = questions.findIndex((q) => q.expectedType === 'phone' || /phone|mobile|contact/i.test(q.label));
    if (phoneQIndex !== -1) {
      const phoneQ = questions[phoneQIndex];
      const updatedAnswers = setAnswerForQuestion(session.answers, phoneQ, trimmed);
      return {
        kind: 'mismatch_warning',
        session: { ...session, answers: updatedAnswers, currentIndex: session.currentIndex },
        done: false,
        ackMessage: `That looks like a mobile number ("${trimmed}"), so I saved it under Detail ${phoneQIndex + 1} (${phoneQ.label}). Please tell me the date for ${currentQ.label} (for example, 14 August 2024).\n\n(${s.progress(session.currentIndex + 1, total)}) ${currentQ.questionText}`,
      };
    }
  }

  // 7. Normal valid answer for current question
  const updatedAnswers = setAnswerForQuestion(session.answers, currentQ, trimmed);
  const nextIdx = firstUnansweredIndex(updatedAnswers, new Set(), session.currentIndex + 1);

  if (nextIdx >= total) {
    return {
      kind: 'updated',
      session: { ...session, answers: updatedAnswers, currentIndex: total },
      done: true,
      ackMessage: `${s.ack} (${currentQ.label}: "${trimmed}").`,
    };
  }

  const nextQ = questions[nextIdx];
  return {
    kind: 'updated',
    session: { ...session, answers: updatedAnswers, currentIndex: nextIdx },
    done: false,
    ackMessage: `${s.ack} — saved ${currentQ.label}: "${trimmed}".\n\n(${s.progress(nextIdx + 1, total)}) ${nextQ.questionText}`,
  };
}

export function buildDraftInterviewQuestions(
  draft: { recipient: string; subject: string; body: string; applicantName?: string; applicantContact?: string },
  language: SupportedLanguage,
  userName?: string
): ChatDraftFieldQuestion[] {
  const s = getInterviewStrings(language);
  const questions: ChatDraftFieldQuestion[] = [];
  const seen = new Set<string>();

  const add = (q: ChatDraftFieldQuestion, key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    questions.push(q);
  };

  const combined = `${draft.recipient}\n${draft.subject}\n${draft.body}`;
  const matches = Array.from(combined.matchAll(/\[([^\[\]\n]{2,60})\]/g));

  let hasExplicitNamePlaceholder = false;
  let hasExplicitContactPlaceholder = false;

  for (const m of matches) {
    const raw = m[1].trim();
    const lower = raw.toLowerCase();
    if (lower === 'date' || lower === 'today' || lower.includes('current date')) continue;
    if (lower.includes('full name') || lower === 'your name' || lower === 'name' || lower === 'applicant name') {
      hasExplicitNamePlaceholder = true;
    }
    if (
      lower.includes('phone') ||
      lower.includes('mobile') ||
      lower.includes('contact') ||
      lower.includes('address')
    ) {
      hasExplicitContactPlaceholder = true;
    }
  }

  if (!draft.applicantName?.trim() && !hasExplicitNamePlaceholder) {
    add(
      {
        id: 'applicantName',
        field: 'Your Full Name',
        label: 'Full Name',
        kind: 'name',
        expectedType: 'name',
        questionText: s.askField('Full Name') + (userName ? ` (or say "${userName}")` : ''),
      },
      'full_name'
    );
  }

  for (const m of matches) {
    const raw = m[1].trim();
    const lower = raw.toLowerCase();
    if (lower === 'date' || lower === 'today' || lower.includes('current date')) continue;

    const isName =
      lower.includes('full name') || lower === 'your name' || lower === 'name' || lower === 'applicant name';
    const isContact =
      lower.includes('phone') ||
      lower.includes('mobile') ||
      lower.includes('contact') ||
      lower.includes('address');

    const kind: 'name' | 'contact' | 'placeholder' = isName ? 'name' : isContact ? 'contact' : 'placeholder';
    const normKey = isName ? 'full_name' : isContact ? `contact_${lower.replace(/[^a-z0-9]+/g, '_')}` : lower.replace(/[^a-z0-9]+/g, '_');
    add(
      {
        id: `ph_${normKey}`,
        field: raw,
        label: raw,
        kind,
        expectedType: inferFieldExpectedType(raw, kind),
        questionText: s.askField(raw),
      },
      normKey
    );
  }

  if (!draft.applicantContact?.trim() && !hasExplicitContactPlaceholder) {
    add(
      {
        id: 'applicantContact',
        field: 'Phone Number & Address',
        label: 'Phone Number & Address',
        kind: 'contact',
        expectedType: 'address',
        questionText: s.askField('Phone Number & Full Address'),
      },
      'contact_main'
    );
  }

  return questions;
}

export function replaceDraftPlaceholdersLocally(
  draft: {
    title: string;
    category: 'Legal Grievance' | 'Government Application' | 'Document Correction' | 'Financial Request';
    recipient: string;
    subject: string;
    body: string;
    applicantName?: string;
    applicantContact?: string;
  },
  answers: Array<{ field: string; label: string; kind: 'name' | 'contact' | 'placeholder'; answer: string }>
) {
  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  let recipient = draft.recipient;
  let subject = draft.subject;
  let body = draft.body;
  let applicantName = draft.applicantName || '';
  const contactParts: string[] = draft.applicantContact ? [draft.applicantContact] : [];

  const replaceToken = (token: string, val: string) => {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(`\\[${escaped}\\]`, 'gi');
    recipient = recipient.replace(rx, val);
    subject = subject.replace(rx, val);
    body = body.replace(rx, val);
  };

  replaceToken('Date', todayStr);
  replaceToken('Today', todayStr);
  replaceToken('Current Date', todayStr);

  for (const a of answers) {
    if (!a.answer.trim()) continue;
    replaceToken(a.field, a.answer);
    replaceToken(a.label, a.answer);
    if (a.kind === 'name') {
      if (!applicantName) applicantName = a.answer;
      replaceToken('Your Full Name', a.answer);
      replaceToken('Full Name', a.answer);
      replaceToken('Your Name', a.answer);
      replaceToken('Applicant Name', a.answer);
    }
    if (a.kind === 'contact') {
      contactParts.push(a.answer);
    }
  }

  return {
    title: draft.title,
    category: draft.category,
    recipient,
    subject,
    body,
    applicantName: applicantName || 'Citizen Applicant',
    applicantContact: contactParts.join(', '),
  };
}

export function formatLetterText(form: {
  recipient: string;
  subject: string;
  body: string;
  applicantName?: string;
  applicantContact?: string;
}): string {
  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const footerLines: string[] = [];
  if (form.applicantName?.trim()) footerLines.push(`Applicant: ${form.applicantName.trim()}`);
  if (form.applicantContact?.trim()) footerLines.push(`Contact / Address: ${form.applicantContact.trim()}`);
  footerLines.push(`Date: ${todayStr}`);
  return `To,\n${form.recipient}\n\nSubject: ${form.subject}\n\n${form.body}\n\n${footerLines.join('\n')}\n`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Opens a clean, print-ready A4 page for the letter and starts the browser print dialog. */
export function printLetter(title: string, text: string, attachments: string[] = []): boolean {
  const w = window.open('', '_blank', 'width=820,height=960');
  if (!w) return false;
  const attachHtml = attachments.length
    ? `<div class="attach"><strong>Documents to attach:</strong><ol>${attachments
      .map((a) => `<li>${escapeHtml(a)}</li>`)
      .join('')}</ol></div>`
    : '';
  w.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 22mm 20mm; }
  body { font-family: "Times New Roman", Georgia, serif; font-size: 13.5pt; line-height: 1.55; color: #000; margin: 0; }
  pre { white-space: pre-wrap; word-wrap: break-word; font: inherit; margin: 0; }
  .attach { margin-top: 28px; font-size: 11.5pt; border-top: 1px solid #999; padding-top: 10px; }
  .attach ol { margin: 6px 0 0 18px; padding: 0; }
  .note { font-family: Arial, sans-serif; font-size: 10pt; color: #666; margin-top: 24px; }
  @media print { .note { display: none; } }
</style></head><body>
<pre>${escapeHtml(text)}</pre>
${attachHtml}
<p class="note">Prepared with TalkTantra. Please check every detail before signing and submitting.</p>
<script>window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 250); };<\/script>
</body></html>`);
  w.document.close();
  return true;
}

export function downloadLetterText(title: string, text: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]+/gi, '_').toLowerCase() || 'application'}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- Localized strings for the interview ----------

export interface InterviewStrings {
  ack: string;
  ready: string;
  cancelled: string;
  progress: (n: number, m: number) => string;
  askField: (label: string) => string;
  introStart: (title: string, total: number) => string;
  bannerTitle: string;
  skipBtn: string;
  cancelBtn: string;
  cardTitle: string;
  print: string;
  download: string;
  save: string;
  saved: string;
  fillStepBtn: string;
  attach: string;
  pending: string;
  printBlocked: string;
  skipWords: RegExp;
  cancelWords: RegExp;
}

const EN: InterviewStrings = {
  ack: 'Got it',
  ready: 'All done! Your application is now filled with all your details and ready to print or download below.',
  cancelled: 'Okay, I have paused filling the form. You can click "Fill Form Step-by-Step" anytime to continue.',
  progress: (n, m) => `Detail ${n} of ${m}`,
  askField: (label) => `Please tell me your ${label}:`,
  introStart: (title, total) =>
    `Let's fill "${title}" right now so you can print it! I will ask you ${total} quick details one by one.`,
  bannerTitle: 'Step-by-Step Form Filling Active',
  skipBtn: 'Skip this field',
  cancelBtn: 'Stop Filling',
  cardTitle: 'Completed Application — Ready to Print & Submit',
  print: 'Print Application',
  download: 'Download (.txt)',
  save: 'Open in My Actions',
  saved: 'Saved to My Actions',
  fillStepBtn: 'Fill This Form Step-by-Step (Voice or Text)',
  attach: 'Documents to attach',
  pending: 'Still to fill by hand',
  printBlocked: 'Your browser blocked the print window. Please allow pop-ups for this site and try again.',
  skipWords: /^(skip|pass|next|i don'?t know|not sure)$/i,
  cancelWords: /^(cancel|stop|quit|exit|never ?mind|stop it)$/i,
};

const STRINGS: Record<SupportedLanguage, InterviewStrings> = {
  'en-IN': EN,
  'hi-IN': {
    ...EN,
    ack: 'ठीक है।',
    ready: 'आपकी सभी जानकारी के साथ आवेदन तैयार है। कृपया नीचे जाँचें, फिर प्रिंट करें या सेव करें।',
    cancelled: 'ठीक है, मैंने फॉर्म भरना रोक दिया। जब चाहें दोबारा शुरू करने को कहें।',
    progress: (n, m) => `प्रश्न ${n} / ${m}`,
    bannerTitle: 'आपका फॉर्म भरा जा रहा है',
    cancelBtn: 'रोकें',
    cardTitle: 'आपका भरा हुआ आवेदन',
    print: 'प्रिंट',
    download: 'डाउनलोड',
    save: 'मेरे ड्राफ्ट में सेव करें',
    saved: 'सेव हो गया',
    attach: 'साथ लगाने वाले दस्तावेज़',
    pending: 'हाथ से भरना बाकी',
    printBlocked: 'ब्राउज़र ने प्रिंट विंडो रोक दी। कृपया पॉप-अप की अनुमति दें और फिर कोशिश करें।',
    skipWords: /^(छोड़ें|छोड़ दो|आगे|पता नहीं|skip|next)$/i,
    cancelWords: /^(रद्द|बंद करो|रुको|रोकें|cancel|stop)$/i,
  },
  'ta-IN': {
    ...EN,
    ack: 'சரி.',
    ready: 'உங்கள் விவரங்களுடன் விண்ணப்பம் தயார். கீழே சரிபார்த்து, அச்சிடவும் அல்லது சேமிக்கவும்.',
    cancelled: 'சரி, படிவம் நிரப்புவதை நிறுத்திவிட்டேன். மீண்டும் தொடங்க எப்போது வேண்டுமானாலும் சொல்லுங்கள்.',
    progress: (n, m) => `கேள்வி ${n} / ${m}`,
    bannerTitle: 'உங்கள் படிவம் நிரப்பப்படுகிறது',
    cancelBtn: 'நிறுத்து',
    cardTitle: 'நிரப்பப்பட்ட விண்ணப்பம்',
    print: 'அச்சிடு',
    download: 'பதிவிறக்கு',
    save: 'என் வரைவுகளில் சேமி',
    saved: 'சேமிக்கப்பட்டது',
    attach: 'இணைக்க வேண்டிய ஆவணங்கள்',
    pending: 'கையால் நிரப்ப வேண்டியவை',
    skipWords: /^(தவிர்|அடுத்து|தெரியாது|skip|next)$/i,
    cancelWords: /^(ரத்து|நிறுத்து|cancel|stop)$/i,
  },
  'te-IN': {
    ...EN,
    ack: 'సరే.',
    ready: 'మీ వివరాలతో దరఖాస్తు సిద్ధంగా ఉంది. కింద తనిఖీ చేసి, ప్రింట్ చేయండి లేదా సేవ్ చేయండి.',
    cancelled: 'సరే, ఫారం నింపడం ఆపేశాను. మళ్ళీ ప్రారంభించడానికి ఎప్పుడైనా చెప్పండి.',
    progress: (n, m) => `ప్రశ్న ${n} / ${m}`,
    bannerTitle: 'మీ ఫారం నింపబడుతోంది',
    cancelBtn: 'ఆపు',
    cardTitle: 'నింపిన దరఖాస్తు',
    print: 'ప్రింట్',
    download: 'డౌన్‌లోడ్',
    save: 'నా డ్రాఫ్ట్‌లలో సేవ్ చేయండి',
    saved: 'సేవ్ అయింది',
    attach: 'జతచేయాల్సిన పత్రాలు',
    pending: 'చేతితో నింపాల్సినవి',
    skipWords: /^(దాటవేయి|తదుపరి|తెలియదు|skip|next)$/i,
    cancelWords: /^(రద్దు|ఆపు|cancel|stop)$/i,
  },
  'bn-IN': {
    ...EN,
    ack: 'ঠিক আছে।',
    ready: 'আপনার সব তথ্য দিয়ে আবেদন তৈরি। নিচে দেখে নিন, তারপর প্রিন্ট বা সেভ করুন।',
    cancelled: 'ঠিক আছে, ফর্ম পূরণ বন্ধ করেছি। আবার শুরু করতে যখন খুশি বলুন।',
    progress: (n, m) => `প্রশ্ন ${n} / ${m}`,
    bannerTitle: 'আপনার ফর্ম পূরণ হচ্ছে',
    cancelBtn: 'থামান',
    cardTitle: 'পূরণ করা আবেদন',
    print: 'প্রিন্ট',
    download: 'ডাউনলোড',
    save: 'আমার খসড়ায় সেভ করুন',
    saved: 'সেভ হয়েছে',
    attach: 'সংযুক্ত করার নথি',
    pending: 'হাতে পূরণ করতে বাকি',
    skipWords: /^(বাদ|পরেরটি|জানি না|skip|next)$/i,
    cancelWords: /^(বাতিল|থামান|cancel|stop)$/i,
  },
  'mr-IN': {
    ...EN,
    ack: 'ठीक आहे.',
    ready: 'तुमच्या सर्व माहितीसह अर्ज तयार आहे. खाली तपासा, मग प्रिंट करा किंवा सेव्ह करा.',
    cancelled: 'ठीक आहे, फॉर्म भरणे थांबवले. पुन्हा सुरू करायला कधीही सांगा.',
    progress: (n, m) => `प्रश्न ${n} / ${m}`,
    bannerTitle: 'तुमचा फॉर्म भरला जात आहे',
    cancelBtn: 'थांबवा',
    cardTitle: 'भरलेला अर्ज',
    print: 'प्रिंट',
    download: 'डाउनलोड',
    save: 'माझ्या मसुद्यांत सेव्ह करा',
    saved: 'सेव्ह झाले',
    attach: 'जोडायची कागदपत्रे',
    pending: 'हाताने भरायचे बाकी',
    skipWords: /^(वगळा|पुढचे|माहित नाही|skip|next)$/i,
    cancelWords: /^(रद्द|थांबवा|cancel|stop)$/i,
  },
  'kn-IN': {
    ...EN,
    ack: 'ಸರಿ.',
    ready: 'ನಿಮ್ಮ ವಿವರಗಳೊಂದಿಗೆ ಅರ್ಜಿ ಸಿದ್ಧವಾಗಿದೆ. ಕೆಳಗೆ ಪರಿಶೀಲಿಸಿ, ನಂತರ ಪ್ರಿಂಟ್ ಅಥವಾ ಸೇವ್ ಮಾಡಿ.',
    cancelled: 'ಸರಿ, ಫಾರ್ಮ್ ಭರ್ತಿ ನಿಲ್ಲಿಸಿದ್ದೇನೆ. ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಲು ಯಾವಾಗ ಬೇಕಾದರೂ ಹೇಳಿ.',
    progress: (n, m) => `ಪ್ರಶ್ನೆ ${n} / ${m}`,
    bannerTitle: 'ನಿಮ್ಮ ಫಾರ್ಮ್ ಭರ್ತಿಯಾಗುತ್ತಿದೆ',
    cancelBtn: 'ನಿಲ್ಲಿಸಿ',
    cardTitle: 'ಭರ್ತಿ ಮಾಡಿದ ಅರ್ಜಿ',
    print: 'ಪ್ರಿಂಟ್',
    download: 'ಡೌನ್‌ಲೋಡ್',
    save: 'ನನ್ನ ಕರಡುಗಳಲ್ಲಿ ಸೇವ್ ಮಾಡಿ',
    saved: 'ಸೇವ್ ಆಯಿತು',
    attach: 'ಲಗತ್ತಿಸಬೇಕಾದ ದಾಖಲೆಗಳು',
    pending: 'ಕೈಯಾರೆ ತುಂಬಬೇಕಾದವು',
    skipWords: /^(ಬಿಟ್ಟುಬಿಡಿ|ಮುಂದೆ|ಗೊತ್ತಿಲ್ಲ|skip|next)$/i,
    cancelWords: /^(ರದ್ದು|ನಿಲ್ಲಿಸಿ|cancel|stop)$/i,
  },
};

export function getInterviewStrings(language: SupportedLanguage): InterviewStrings {
  return STRINGS[language] || EN;
}
