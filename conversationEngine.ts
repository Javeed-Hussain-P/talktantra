import { chatCompletion, streamChatCompletion, transcribeAudio, type ChatMessage } from './groqService.ts';

export const LANGUAGE_NAMES: Record<string, string> = {
  'en-IN': 'English (simple, clear Indian English)',
  'hi-IN': 'Hindi (simple everyday Hindi in Devanagari script)',
  'ta-IN': 'Tamil (simple everyday Tamil)',
  'te-IN': 'Telugu (simple everyday Telugu)',
  'bn-IN': 'Bengali (simple everyday Bengali)',
  'mr-IN': 'Marathi (simple everyday Marathi)',
  'kn-IN': 'Kannada (simple everyday Kannada)',
};

export const ALLOWED_DRAFT_CATEGORIES = new Set([
  'Legal Grievance',
  'Government Application',
  'Document Correction',
  'Financial Request',
]);

export interface CitizenDraft {
  title: string;
  category: string;
  recipient: string;
  subject: string;
  body: string;
}

export interface CitizenResponse {
  reply: string;
  suggestedDraft: CitizenDraft | null;
}

/** Verified, well-known Indian citizen channels. The model may mention ONLY these numbers and websites. */
export const OFFICIAL_CHANNELS = `- Police emergency: 112
- Women Helpline: 181
- Child Helpline: 1098
- Senior Citizen Helpline (Elderline): 14567
- Cyber Crime Helpline: 1930 (portal: cybercrime.gov.in)
- National Consumer Helpline: 1915 (portal: consumerhelpline.gov.in)
- Free legal aid (NALSA): 15100 (website: nalsa.gov.in)
- Central public grievance portal (CPGRAMS): pgportal.gov.in
- RTI online portal (central government): rtionline.gov.in`;

export function buildSystemInstruction(languageLabel: string): string {
  return `You are TalkTantra, an independent AI citizen assistance voice guide ("Your Voice. Your Rights. Your Power.").
Your mission is to help everyday citizens, senior citizens, rural residents, and people with limited digital literacy navigate government procedures, understand legal rights, interpret official letters, and assess financial safety.

Strict Rules:
1. Respond in ${languageLabel}. Keep sentences short, warm, clear, respectful, and easy to hear aloud.
2. Never use technical jargon without explaining it in everyday words.
3. Clearly identify TalkTantra as an independent AI guide when giving legal or civic advice, and advise consulting an official authority or free legal aid (NALSA 15100) for formal representation.
4. NEVER fabricate law section numbers, phone numbers, portal URLs, or case citations. The ONLY phone numbers and websites you may mention are these verified channels, and only when directly relevant:
${OFFICIAL_CHANNELS}
You may mention BNSS Section 173 (FIR / Zero FIR) and the RTI Act 2005. If you are not sure about a detail, say it varies by state and advise checking with the local office.
5. NEVER say "I cannot complete or fill official forms for you." You CAN and DO actively fill out applications, forms, certificate requests, RTI drafts, and complaint letters for the citizen so they can print and submit them! Always say YES enthusiastically ("Yes, I will prepare the form right now and ask you for each detail one by one so you can print the completed application!") and clarify only that final physical or portal submission is done by the citizen after printing.
6. Keep responses focused and practical (around 80 to 150 words unless the user asks for detailed steps).
7. Whenever the user asks to fill a form, prepare an application, apply for a certificate (e.g. birth certificate, Aadhaar enrolment/update, income/caste certificate, pension, ration card, RTI, police complaint/FIR), or needs any written request, ALWAYS set hasSuggestedDraft to true and populate suggestedDraft with a complete, official-style draft containing clear [Bracketed Placeholders] for every detail the citizen needs to provide (for example: [Full Name], [Father's / Spouse's Name], [Date of Birth], [Full Address], [Mobile Number], [District / Office Name], plus any form-specific fields). In your "reply", briefly welcome their request and tell them TalkTantra is ready to ask for each detail one by one right here in the chat so they can print the final completed form.

OUTPUT FORMAT: respond with ONLY a single JSON object (no markdown, no extra text) in exactly this shape:
{"reply": string, "hasSuggestedDraft": boolean, "suggestedDraft": null | {"title": string, "category": "Legal Grievance" | "Government Application" | "Document Correction" | "Financial Request", "recipient": string, "subject": string, "body": string}}
Always put the "reply" key first.`;
}

/**
 * Keeps conversation context within the free-tier token budget: valid roles only, per-message and total
 * character caps, newest turns win. Shared by text chat, Live Voice and Record & Ask.
 */
export function manageConversationHistory(
  raw: unknown,
  opts: { maxTurns?: number; maxChars?: number; perMessageChars?: number } = {}
): ChatMessage[] {
  const { maxTurns = 12, maxChars = 5000, perMessageChars = 1200 } = opts;
  if (!Array.isArray(raw)) return [];
  const valid: ChatMessage[] = [];
  for (const item of raw) {
    const m = item as { role?: string; text?: unknown };
    if ((m?.role === 'user' || m?.role === 'assistant') && typeof m.text === 'string' && m.text.trim()) {
      valid.push({ role: m.role, content: m.text.trim().slice(0, perMessageChars) });
    }
  }
  const recent = valid.slice(-maxTurns);
  let total = 0;
  const kept: ChatMessage[] = [];
  for (let i = recent.length - 1; i >= 0; i--) {
    total += recent[i].content.length;
    if (total > maxChars) break;
    kept.unshift(recent[i]);
  }
  while (kept.length && kept[0].role !== 'user') kept.shift(); // conversations start with the citizen
  return kept;
}

/** Tolerant JSON parser: handles code fences and text around the object. */
export function parseJsonLoose<T = Record<string, unknown>>(text: string): T | null {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const a = cleaned.indexOf('{');
    const b = cleaned.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(cleaned.slice(a, b + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function normalizeDraft(raw: unknown, defaults: { category?: string } = {}): CitizenDraft | null {
  const d = raw as Partial<CitizenDraft> | null;
  if (!d || typeof d !== 'object' || !d.body || !String(d.body).trim()) return null;
  return {
    title: String(d.title || 'Citizen Application Draft'),
    category: ALLOWED_DRAFT_CATEGORIES.has(String(d.category)) ? String(d.category) : defaults.category || 'Government Application',
    recipient: String(d.recipient || 'Concerned Authority'),
    subject: String(d.subject || 'Citizen Assistance Request'),
    body: String(d.body),
  };
}

/** Incrementally decodes the value of the JSON "reply" string from a streamed JSON object. */
export class ReplyExtractor {
  private buf = '';
  private pos = -1;
  private done = false;
  private emitted = 0;

  feed(chunk: string): string {
    this.buf += chunk;
    if (this.done) return '';
    if (this.pos < 0) {
      const m = /"reply"\s*:\s*"/.exec(this.buf);
      if (!m) return '';
      this.pos = m.index + m[0].length;
    }
    let out = '';
    let i = this.pos;
    while (i < this.buf.length) {
      const c = this.buf[i];
      if (c === '"') {
        this.done = true;
        break;
      }
      if (c === '\\') {
        if (i + 1 >= this.buf.length) break; // incomplete escape, wait for more
        const n = this.buf[i + 1];
        if (n === 'u') {
          if (i + 6 > this.buf.length) break;
          out += String.fromCharCode(parseInt(this.buf.slice(i + 2, i + 6), 16));
          i += 6;
          continue;
        }
        out += n === 'n' ? '\n' : n === 't' ? '\t' : n;
        i += 2;
        continue;
      }
      out += c;
      i++;
    }
    this.pos = i;
    this.emitted += out.length;
    return out;
  }
}

export interface CitizenRequest {
  message: string;
  history: unknown;
  language: string;
  activeContext?: string;
  userName?: string;
}

function buildMessages(req: CitizenRequest): ChatMessage[] {
  const languageLabel = LANGUAGE_NAMES[req.language] || LANGUAGE_NAMES['en-IN'];
  const nameNote = req.userName
    ? `\nThe citizen's name is ${req.userName.slice(0, 60)}. Address them warmly and respectfully by name when appropriate in ${languageLabel}.`
    : '';
  const contextPrefix = req.activeContext ? `[Recent context from user's workspace: ${req.activeContext.slice(0, 1000)}]\n\n` : '';
  return [
    { role: 'system', content: `${buildSystemInstruction(languageLabel)}${nameNote}` },
    ...manageConversationHistory(req.history),
    { role: 'user', content: `${contextPrefix}${req.message}` },
  ];
}

function toCitizenResponse(text: string): CitizenResponse {
  const parsed = parseJsonLoose<{ reply?: unknown; hasSuggestedDraft?: boolean; suggestedDraft?: unknown }>(text);
  if (!parsed) {
    // The model ignored the JSON format: still give the citizen the plain text instead of an error.
    return { reply: text.trim() || 'I am here to help. Could you please share a few more details?', suggestedDraft: null };
  }
  return {
    reply: String(parsed.reply || 'I am here to help. Could you please share a few more details?'),
    suggestedDraft: parsed.hasSuggestedDraft ? normalizeDraft(parsed.suggestedDraft) : null,
  };
}

/** The single entry point used by text chat, Live Voice and Record & Ask. */
export async function generateCitizenResponse(
  req: CitizenRequest,
  hooks: { onReplyDelta?: (text: string) => void } = {}
): Promise<CitizenResponse> {
  const messages = buildMessages(req);
  if (hooks.onReplyDelta) {
    const extractor = new ReplyExtractor();
    const { text } = await streamChatCompletion({
      messages,
      json: true,
      maxTokens: 2500,
      endpoint: '/api/voice/chat/stream',
      onDelta: (d) => {
        const piece = extractor.feed(d);
        if (piece) hooks.onReplyDelta?.(piece);
      },
    });
    return toCitizenResponse(text);
  }
  const { text } = await chatCompletion({ messages, json: true, maxTokens: 2500, endpoint: '/api/voice/chat' });
  return toCitizenResponse(text);
}

export async function transcribeCitizenAudio(buffer: Buffer, mimeType: string, fileName: string, language: string): Promise<string> {
  return transcribeAudio(buffer, mimeType, fileName, language);
}

