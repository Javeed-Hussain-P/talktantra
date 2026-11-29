import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  AI_NOT_CONFIGURED_MESSAGE,
  checkChat,
  checkModelAvailability,
  getAiProviderStatus,
  getModelConfig,
  isApiKeyConfigured,
  mapAiError,
  chatCompletion,
} from './groqService.ts';
import {
  OFFICIAL_CHANNELS,
  generateCitizenResponse,
  normalizeDraft,
  parseJsonLoose,
  transcribeCitizenAudio,
  type CitizenRequest,
} from './conversationEngine.ts';
import {
  DocumentReadError,
  extractPdfText,
  extractPlainText,
  ocrImage,
  type ExtractedDocument,
} from './documentProcessing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function sendMappedError(res: Response, error: unknown): void {
  const mapped = mapAiError(error);
  res.status(mapped.status).json({
    error: mapped.message,
    code: mapped.code,
    retryable: mapped.retryable,
  });
}

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/flac',
  'audio/x-flac',
]);

const AUDIO_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
};

const OFFICIAL_SOURCES: Array<{ keywords: RegExp; title: string; url: string }> = [
  { keywords: /./, title: 'CPGRAMS - Central Public Grievance Portal', url: 'https://pgportal.gov.in' },
  { keywords: /./, title: 'NALSA - National Legal Services Authority', url: 'https://nalsa.gov.in' },
  { keywords: /rti|information|pension|certificate/i, title: 'RTI Online (central government)', url: 'https://rtionline.gov.in' },
  { keywords: /cyber|online|fraud|upi|scam/i, title: 'National Cyber Crime Reporting Portal', url: 'https://cybercrime.gov.in' },
  { keywords: /consumer|refund|product|seller|warranty/i, title: 'National Consumer Helpline', url: 'https://consumerhelpline.gov.in' },
];

function pickOfficialSources(context: string): Array<{ title: string; url: string }> {
  return OFFICIAL_SOURCES.filter((s) => s.keywords.test(context)).map(({ title, url }) => ({ title, url }));
}

function verifyDocumentMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length === 0) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'text/plain') {
    return !buffer.subarray(0, 512).includes(0x00);
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const LANGUAGE_NAMES: Record<string, string> = {
  'en-IN': 'English (simple, clear Indian English)',
  'hi-IN': 'Hindi (simple everyday Hindi in Devanagari script)',
  'ta-IN': 'Tamil (simple everyday Tamil)',
  'te-IN': 'Telugu (simple everyday Telugu)',
  'bn-IN': 'Bengali (simple everyday Bengali)',
  'mr-IN': 'Marathi (simple everyday Marathi)',
  'kn-IN': 'Kannada (simple everyday Kannada)',
};

function calculateLoanMetrics(input: {
  monthlyIncome: number;
  monthlyExpenses: number;
  existingEmis: number;
  loanAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
}) {
  const { monthlyIncome, monthlyExpenses, existingEmis, loanAmount, annualInterestRate, tenureMonths } = input;
  const monthlyRate = annualInterestRate / 12 / 100;

  let monthlyEmi = 0;
  if (monthlyRate === 0) {
    monthlyEmi = loanAmount / tenureMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    monthlyEmi = (loanAmount * monthlyRate * factor) / (factor - 1);
  }

  const totalRepayment = monthlyEmi * tenureMonths;
  const totalInterest = totalRepayment - loanAmount;
  const totalMonthlyDebt = existingEmis + monthlyEmi;
  const debtToIncomeRatio = (totalMonthlyDebt / monthlyIncome) * 100;
  const disposableAfterEmi = monthlyIncome - monthlyExpenses - totalMonthlyDebt;

  const riskFlags: string[] = [];
  if (debtToIncomeRatio > 50) {
    riskFlags.push('Total loan payments exceed 50% of your monthly income, which creates severe repayment stress.');
  } else if (debtToIncomeRatio > 38) {
    riskFlags.push('Total loan payments are between 38% and 50% of income; an unexpected expense could strain your budget.');
  }

  if (disposableAfterEmi < 0) {
    riskFlags.push('Your monthly expenses plus loan EMIs exceed your monthly income (negative monthly balance).');
  } else if (disposableAfterEmi < monthlyIncome * 0.1) {
    riskFlags.push('Less than 10% of your income remains for emergencies, medical needs, or crop/family contingencies.');
  }

  if (annualInterestRate > 24) {
    riskFlags.push('The annual interest rate is above 24%, which is very expensive compared to standard bank or priority-sector loans.');
  } else if (annualInterestRate > 16) {
    riskFlags.push('Interest rate is moderately high; check if a bank, cooperative, or government-backed scheme offers a lower rate.');
  }

  if (totalInterest > loanAmount * 0.6) {
    riskFlags.push('Total interest payable is more than 60% of the principal loan amount due to rate and tenure.');
  }

  let affordabilityLevel: 'comfortable' | 'caution' | 'high_risk' = 'comfortable';
  let affordabilityLabel = 'Affordable — Within Safe Limits';

  if (disposableAfterEmi < 0 || debtToIncomeRatio > 50) {
    affordabilityLevel = 'high_risk';
    affordabilityLabel = 'High Risk — Likely Unaffordable';
  } else if (debtToIncomeRatio > 38 || disposableAfterEmi < monthlyIncome * 0.12 || annualInterestRate > 24) {
    affordabilityLevel = 'caution';
    affordabilityLabel = 'Caution — Tight Monthly Budget';
  }

  return {
    monthlyEmi: Math.round(monthlyEmi),
    totalInterest: Math.round(totalInterest),
    totalRepayment: Math.round(totalRepayment),
    totalMonthlyDebt: Math.round(totalMonthlyDebt),
    debtToIncomeRatio: Number(debtToIncomeRatio.toFixed(1)),
    disposableAfterEmi: Math.round(disposableAfterEmi),
    affordabilityLevel,
    affordabilityLabel,
    riskFlags,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Request logging for /api routes: method, path, status and timing only (no bodies, no personal data)
  app.use('/api', (req: Request, res: Response, next: express.NextFunction) => {
    const startMs = Date.now();
    res.on('finish', () => {
      console.info(`[TalkTantra API] ${req.method} ${req.path} ${res.statusCode} ${Date.now() - startMs}ms`);
    });
    next();
  });

  app.get('/api/health', async (req: Request, res: Response) => {
    const apiKeyConfigured = isApiKeyConfigured();
    const aiProviderStatus = getAiProviderStatus();
    const modelDiagnostics =
      req.query.checkModels === 'true' && apiKeyConfigured
        ? await checkModelAvailability(true)
        : undefined;
    // This performs one tiny real request against the free tier, so it only runs on demand when a key is present.
    const chat =
      req.query.checkChat === 'true' && apiKeyConfigured ? await checkChat() : undefined;
    res.status(200).json({
      status: 'ok',
      backend: 'healthy',
      service: 'TalkTantra API',
      provider: 'groq',
      aiStatus: aiProviderStatus,
      aiProvider: {
        name: 'groq',
        status: aiProviderStatus,
      },
      apiKeyConfigured,
      timestamp: new Date().toISOString(),
      models: getModelConfig(),
      ...(modelDiagnostics ? { modelDiagnostics } : {}),
      ...(chat ? { chat } : {}),
    });
  });

  // 1. Record & Ask: Groq Whisper transcription of an uploaded recording (kept in memory only)
  app.post('/api/voice/transcribe', upload.single('audio'), async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please record or upload an audio clip.' });
        return;
      }
      const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
      if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
        res.status(400).json({ error: 'Unsupported audio format. Please record again or use WAV, MP3, M4A, OGG, FLAC or WEBM.' });
        return;
      }
      if (file.buffer.length < 800) {
        res.status(400).json({ error: 'The recording was too short. Please speak a little longer and try again.' });
        return;
      }

      const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';
      const ext = AUDIO_EXTENSIONS[baseMime] || 'webm';
      const transcript = await transcribeCitizenAudio(file.buffer, baseMime, `recording.${ext}`, language);
      if (!transcript) {
        res.status(422).json({ error: 'Could not detect clear speech in the recording. Please speak closer to the microphone and try again.' });
        return;
      }
      res.json({ transcript });
    } catch (error) {
      sendMappedError(res, error);
    }
  });

  // 2. Shared conversation engine: used by Text Chat, Live Voice and Record & Ask
  function readChatBody(body: unknown): { ok: true; value: CitizenRequest } | { ok: false; error: string } {
    const b = (body ?? {}) as Record<string, unknown>;
    const message = typeof b.message === 'string' ? b.message.trim() : '';
    if (!message) return { ok: false, error: 'Please speak or type your question first.' };
    if (message.length > 4000) return { ok: false, error: 'Message is too long. Please keep it under 4,000 characters.' };
    return {
      ok: true,
      value: {
        message,
        language: typeof b.language === 'string' ? b.language : 'en-IN',
        history: b.history,
        activeContext: typeof b.activeContext === 'string' ? b.activeContext.trim() : '',
        userName: typeof b.userName === 'string' ? b.userName.trim().slice(0, 60) : '',
      },
    };
  }

  app.post('/api/voice/chat', async (req: Request, res: Response) => {
    const parsed = readChatBody(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      res.json(await generateCitizenResponse(parsed.value));
    } catch (error) {
      sendMappedError(res, error);
    }
  });

  // Same engine, streamed as Server-Sent Events: "delta" (reply text), then "done" or "error"
  app.post('/api/voice/chat/stream', async (req: Request, res: Response) => {
    const parsed = readChatBody(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    const send = (event: string, data: unknown) => {
      if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    try {
      const out = await generateCitizenResponse(parsed.value, { onReplyDelta: (text) => send('delta', { text }) });
      send('done', out);
    } catch (error) {
      const m = mapAiError(error);
      send('error', { error: m.message, code: m.code, retryable: m.retryable, retryAfterSeconds: m.retryAfterSeconds });
    } finally {
      res.end();
    }
  });

  // Spoken replies now use the browser's built-in SpeechSynthesis (free, offline, no audio leaves the device)
  app.post('/api/voice/tts', (_req: Request, res: Response) => {
    res.status(410).json({
      error: 'Server-side speech is no longer used. Replies are read aloud by your browser.',
      code: 'GONE',
      retryable: false,
    });
  });

  // 3. Legal & Grievance Assistant (Groq reasoning over a fixed list of verified official channels)
  app.post('/api/legal/assist', async (req: Request, res: Response) => {
    try {
      const issueDescription = typeof req.body?.issueDescription === 'string' ? req.body.issueDescription.trim() : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'General Civic Grievance';
      const stateOrRegion = typeof req.body?.stateOrRegion === 'string' ? req.body.stateOrRegion.trim() : 'India';
      const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';

      if (!issueDescription || issueDescription.length < 8) {
        res.status(400).json({ error: 'Please describe your legal or civic problem in a sentence or more.' });
        return;
      }

      const languageLabel = LANGUAGE_NAMES[language] || LANGUAGE_NAMES['en-IN'];
      const prompt = `A citizen needs help with a legal or government grievance.
Category: ${category}
Jurisdiction / Region: ${stateOrRegion}
Language requested for explanation: ${languageLabel}
Citizen's problem: "${issueDescription.slice(0, 2500)}"

You cannot browse the internet. Explain only well-established Indian procedures (for example BNSS 2023 Section 173 FIR / Zero FIR and escalation to the Superintendent of Police or a Magistrate, the RTI Act 2005, Public Service Guarantee Acts, CPGRAMS, the Consumer Protection Act 2019). If something differs by state or you are not sure, say so plainly.
NEVER fabricate laws, section numbers, phone numbers, or URLs. The ONLY phone numbers and websites you may mention are:
${OFFICIAL_CHANNELS}
Never say or imply that a complaint has been filed; the citizen must submit it themselves.

Respond ONLY in the following exact structured delimiter format (no extra commentary outside these tags):

[ISSUE_TITLE]
Short clear title summarizing the grievance
[/ISSUE_TITLE]

[SUMMARY_OF_RIGHTS]
Plain-language explanation (3-5 sentences) of the citizen's rights and why the refusal/delay can be challenged.
[/SUMMARY_OF_RIGHTS]

[APPLICABLE_PROCEDURE]
- Step/rule 1 explaining the legal procedure
- Step/rule 2 explaining escalation options
- Step/rule 3 explaining timelines or documents needed
[/APPLICABLE_PROCEDURE]

[NEXT_STEPS]
- Concrete action 1 the citizen can take today
- Concrete action 2 if the first office does not respond
- Concrete action 3 (free legal aid or escalation portal)
[/NEXT_STEPS]

[OFFICIAL_HELPLINES]
- Only items from the verified list above that are relevant
[/OFFICIAL_HELPLINES]

[DRAFT_RECIPIENT]
Exact title/office of the recipient authority (e.g., The Superintendent of Police, [District Name] / Public Information Officer, [Department Name])
[/DRAFT_RECIPIENT]

[DRAFT_SUBJECT]
Formal subject line for the grievance or application
[/DRAFT_SUBJECT]

[DRAFT_BODY]
Complete formal letter/complaint draft ready for the citizen to review, fill in [Bracketed Placeholders], and approve before submitting.
[/DRAFT_BODY]`;

      const response = await chatCompletion({
        messages: [
          { role: 'system', content: 'You are TalkTantra, a careful, honest Indian citizen-rights guide. You never invent legal details.' },
          { role: 'user', content: prompt },
        ],
        maxTokens: 3000,
        timeoutMs: 50000,
        endpoint: '/api/legal/assist',
      });

      const rawText = response.text ?? '';
      const extractTag = (tag: string): string => {
        const match = rawText.match(new RegExp(`\\[${tag}\\]([\\s\\S]*?)\\[\\/${tag}\\]`, 'i'));
        return match ? match[1].trim() : '';
      };
      const extractList = (tag: string): string[] => {
        const block = extractTag(tag);
        if (!block) return [];
        return block
          .split('\n')
          .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
          .filter(Boolean);
      };

      const sources = pickOfficialSources(`${category} ${issueDescription}`);
      const issueTitle = extractTag('ISSUE_TITLE') || `${category} Guidance`;
      const summaryOfRights =
        extractTag('SUMMARY_OF_RIGHTS') ||
        rawText.slice(0, 600) ||
        'Guidance could not be structured cleanly; please review the steps below.';
      const applicableProcedure = extractList('APPLICABLE_PROCEDURE');
      const nextSteps = extractList('NEXT_STEPS');
      const officialHelplines = extractList('OFFICIAL_HELPLINES');
      const recipient = extractTag('DRAFT_RECIPIENT') || 'Concerned Grievance Redressal Officer';
      const subject = extractTag('DRAFT_SUBJECT') || `Formal Grievance: ${issueTitle}`;
      const body =
        extractTag('DRAFT_BODY') ||
        `To,\n${recipient}\n\nSubject: ${subject}\n\nRespected Sir/Madam,\n\nI am writing to formally bring to your notice the following issue: ${issueDescription}\n\nKindly take necessary action as per applicable citizen charter and law.\n\nYours faithfully,\n[Your Full Name]\n[Your Phone Number]\n[Date]`;

      res.json({
        issueTitle,
        summaryOfRights,
        applicableProcedure:
          applicableProcedure.length > 0
            ? applicableProcedure
            : ['Keep a written copy of your complaint and ask for a dated receipt or diary number.'],
        nextSteps:
          nextSteps.length > 0
            ? nextSteps
            : ['Review the draft letter below, fill in your personal details, and submit it to the designated officer.'],
        officialHelplines:
          officialHelplines.length > 0
            ? officialHelplines
            : ['NALSA Free Legal Aid Helpline: 15100', 'CPGRAMS Central Grievance Portal: pgportal.gov.in'],
        draft: { title: issueTitle, category: 'Legal Grievance', recipient, subject, body },
        sources,
        disclaimer:
          'TalkTantra is an independent AI citizen assistance service. This guidance comes from an AI model without live internet access, so please verify details with the official links below or your local office. It is not formal legal representation, and nothing has been filed on your behalf.',
      });
    } catch (error) {
      sendMappedError(res, error);
    }
  });

  // 4. Document Intelligence: PDF.js text extraction + local Tesseract OCR, then Groq reads the text only
  app.post('/api/documents/analyze', upload.single('document'), async (req: Request, res: Response) => {
    try {
      const file = req.file;
      const sampleText = typeof req.body?.sampleText === 'string' ? req.body.sampleText.trim() : '';
      const sampleFileName = typeof req.body?.sampleFileName === 'string' ? req.body.sampleFileName.trim() : '';
      const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';
      const languageLabel = LANGUAGE_NAMES[language] || LANGUAGE_NAMES['en-IN'];

      if (!file && !sampleText) {
        res.status(400).json({ error: 'Please upload a PDF, image, or text document to analyze.' });
        return;
      }

      let extracted: ExtractedDocument;
      let fileName = 'Uploaded Document';

      if (file) {
        if (String(req.body?.consent) !== 'true') {
          res.status(400).json({
            error: 'Please confirm that the text of your document may be sent to the AI service before analysis.',
            code: 'CONSENT_REQUIRED',
            retryable: false,
          });
          return;
        }
        const mimeType = file.mimetype.toLowerCase();
        if (!ALLOWED_DOC_MIMES.has(mimeType)) {
          res.status(400).json({ error: 'Unsupported file type. Please upload a PDF, PNG, JPG, WEBP, or TXT document.' });
          return;
        }
        if (!verifyDocumentMagicBytes(file.buffer, mimeType)) {
          res.status(400).json({ error: 'The uploaded file content does not match its file type. Please upload a valid PDF or image.' });
          return;
        }
        fileName = (file.originalname || 'Uploaded Document').slice(0, 120);

        if (mimeType === 'application/pdf') extracted = await extractPdfText(file.buffer);
        else if (mimeType === 'text/plain') extracted = extractPlainText(file.buffer.toString('utf-8').slice(0, 45000));
        else extracted = await ocrImage(file.buffer, language);
      } else {
        fileName = sampleFileName || 'Sample Citizen Notice.txt';
        extracted = extractPlainText(sampleText.slice(0, 45000));
      }

      // The free tier has small per-minute token limits, so only the first part of long documents is analyzed.
      const MAX_ANALYZE_CHARS = 9000;
      const fullText = extracted.pages.map((p) => `[Page ${p.pageNumber}]\n${p.text}`).join('\n\n');
      const analyzedText = fullText.slice(0, MAX_ANALYZE_CHARS);
      const notices = [...extracted.notices];
      if (fullText.length > MAX_ANALYZE_CHARS) {
        notices.push('This document is long, so only the first part of the text was analyzed.');
      }

      const prompt = `Analyze this citizen document in ${languageLabel}.
The text below was extracted automatically (${extracted.method === 'ocr' ? 'photo OCR, so some characters may be wrong' : 'text extraction'}). Work ONLY from this text. Never invent names, dates, amounts, reference numbers or clauses. If something is missing, blank or unclear, say so explicitly.

--- DOCUMENT TEXT START ---
${analyzedText}
--- DOCUMENT TEXT END ---

Tasks:
1. Identify the document type.
2. Write a plain, compassionate summary (2-4 sentences) so a person with limited literacy understands what this document means and whether any deadline or action is required.
3. Explain complicated legal, official, or financial terms found in the text, with page references such as "Page 1".
4. Audit for missing fields (blank signatures, missing dates, missing ID numbers, incomplete stamps), inconsistent information (mismatched names, amounts, dates), unreadable parts, or unfair clauses, citing page references.
5. Give clear next steps and a short spoken-style voiceSummaryScript suitable for reading aloud.
6. If a correction request, reply, or clarification letter is warranted, set hasSuggestedDraft=true and fill suggestedDraft; otherwise false and null.

Respond with ONLY one JSON object (no markdown) in exactly this shape:
{"documentType": string, "plainSummary": string, "jargonExplained": [{"term": string, "simpleMeaning": string, "pageRef": string}], "issuesAndMissingFields": [{"severity": "high"|"medium"|"low", "issue": string, "whyItMatters": string, "pageRef": string, "suggestedFix": string}], "nextSteps": [string], "voiceSummaryScript": string, "hasSuggestedDraft": boolean, "suggestedDraft": null | {"title": string, "category": string, "recipient": string, "subject": string, "body": string}}`;

      const response = await chatCompletion({
        messages: [
          { role: 'system', content: 'You are TalkTantra, a careful document assistant for Indian citizens. You output only valid JSON and never invent document details.' },
          { role: 'user', content: prompt },
        ],
        json: true,
        maxTokens: 3500,
        timeoutMs: 60000,
        endpoint: '/api/documents/analyze',
      });

      const parsed = parseJsonLoose<Record<string, unknown>>(response.text) ?? {};
      const asArray = (v: unknown): Array<Record<string, unknown>> => (Array.isArray(v) ? (v as Array<Record<string, unknown>>) : []);

      const issues = asArray(parsed.issuesAndMissingFields).map((item) => ({
        severity: item.severity === 'high' || item.severity === 'medium' || item.severity === 'low' ? item.severity : 'medium',
        issue: String(item.issue || ''),
        whyItMatters: String(item.whyItMatters || ''),
        pageRef: String(item.pageRef || 'Page 1'),
        suggestedFix: String(item.suggestedFix || ''),
      }));
      for (const notice of notices) {
        issues.push({
          severity: 'medium',
          issue: notice,
          whyItMatters: 'Parts of the document may not have been read, so this analysis could be incomplete.',
          pageRef: 'All pages',
          suggestedFix: 'Check the original document, or upload a clearer copy.',
        });
      }

      const draft = parsed.hasSuggestedDraft ? normalizeDraft(parsed.suggestedDraft, { category: 'Document Correction' }) : null;
      const suggestedDraft = draft ? { ...draft, category: 'Document Correction' as const } : null;

      res.json({
        fileName,
        documentType: String(parsed.documentType || 'Official Document'),
        pageCountEstimate: extracted.totalPages,
        plainSummary: String(parsed.plainSummary || 'The document text was read, but a clear summary could not be produced. Please try again.'),
        extractedTextByPage: extracted.pages.map((p) => ({ pageNumber: p.pageNumber, text: p.text.slice(0, 6000) })),
        jargonExplained: asArray(parsed.jargonExplained).map((j) => ({
          term: String(j.term || ''),
          simpleMeaning: String(j.simpleMeaning || ''),
          pageRef: String(j.pageRef || 'Page 1'),
        })),
        issuesAndMissingFields: issues,
        nextSteps: Array.isArray(parsed.nextSteps) ? (parsed.nextSteps as unknown[]).map(String) : [],
        voiceSummaryScript: String(parsed.voiceSummaryScript || parsed.plainSummary || ''),
        suggestedDraft,
      });
    } catch (error) {
      if (error instanceof DocumentReadError) {
        res.status(422).json({ error: error.message, code: 'DOCUMENT_UNREADABLE', retryable: false });
        return;
      }
      sendMappedError(res, error);
    }
  });

  // 5. Financial Assistant: deterministic EMI maths in code; Groq only explains the verified numbers
  app.post('/api/financial/assess', async (req: Request, res: Response) => {
    try {
      const monthlyIncome = Number(req.body?.monthlyIncome);
      const monthlyExpenses = Number(req.body?.monthlyExpenses);
      const existingEmis = Number(req.body?.existingEmis ?? 0);
      const loanAmount = Number(req.body?.loanAmount);
      const annualInterestRate = Number(req.body?.annualInterestRate);
      const tenureMonths = Number(req.body?.tenureMonths);
      const loanPurpose = typeof req.body?.loanPurpose === 'string' ? req.body.loanPurpose.trim().slice(0, 200) : 'Personal or Household Need';
      const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';

      if (
        !Number.isFinite(monthlyIncome) || monthlyIncome <= 0 ||
        !Number.isFinite(monthlyExpenses) || monthlyExpenses < 0 ||
        !Number.isFinite(existingEmis) || existingEmis < 0 ||
        !Number.isFinite(loanAmount) || loanAmount <= 0 ||
        !Number.isFinite(annualInterestRate) || annualInterestRate < 0 || annualInterestRate > 120 ||
        !Number.isFinite(tenureMonths) || tenureMonths < 1 || tenureMonths > 480
      ) {
        res.status(400).json({
          error: 'Please enter valid positive numbers for income, loan amount, interest rate (0–120%), and tenure (1–480 months).',
        });
        return;
      }

      const calculation = calculateLoanMetrics({ monthlyIncome, monthlyExpenses, existingEmis, loanAmount, annualInterestRate, tenureMonths });
      const languageLabel = LANGUAGE_NAMES[language] || LANGUAGE_NAMES['en-IN'];

      const prompt = `Provide honest, protective, plain-language financial guidance in ${languageLabel} for a citizen evaluating a loan.
Verified Numbers (calculated by the app; DO NOT alter, recompute or contradict these exact figures):
- Purpose: ${loanPurpose}
- Monthly Income: ₹${monthlyIncome.toLocaleString('en-IN')}
- Monthly Essential Expenses: ₹${monthlyExpenses.toLocaleString('en-IN')}
- Existing Monthly EMIs: ₹${existingEmis.toLocaleString('en-IN')}
- Loan Amount: ₹${loanAmount.toLocaleString('en-IN')}
- Annual Interest Rate: ${annualInterestRate}%
- Tenure: ${tenureMonths} months
- Calculated Monthly EMI: ₹${calculation.monthlyEmi.toLocaleString('en-IN')}
- Total Interest Payable: ₹${calculation.totalInterest.toLocaleString('en-IN')}
- Total Repayment: ₹${calculation.totalRepayment.toLocaleString('en-IN')}
- Debt-to-Income Ratio: ${calculation.debtToIncomeRatio}%
- Remaining Monthly Buffer after EMI & Expenses: ₹${calculation.disposableAfterEmi.toLocaleString('en-IN')}
- Affordability Assessment: ${calculation.affordabilityLabel}
- Risk Flags: ${calculation.riskFlags.join(' | ') || 'None'}

Give practical advice that protects the citizen from debt traps, hidden charges, or predatory lenders.

Respond with ONLY one JSON object (no markdown) in exactly this shape:
{"plainLanguageAdvice": string (3-4 clear sentences on whether this loan is safe for their household), "questionsToAskLender": [string] (3-4 specific questions, e.g. processing fee, prepayment penalty, flat vs reducing rate), "saferAlternativeTip": string (one concrete suggestion), "voiceSummaryScript": string (short spoken summary of EMI, risk level and key caution)}`;

      const response = await chatCompletion({
        messages: [
          { role: 'system', content: 'You are TalkTantra, a protective financial guide for Indian citizens. You output only valid JSON and never change the verified numbers you are given.' },
          { role: 'user', content: prompt },
        ],
        json: true,
        maxTokens: 2000,
        timeoutMs: 30000,
        endpoint: '/api/financial/assess',
      });

      const parsed = parseJsonLoose<Record<string, unknown>>(response.text) ?? {};
      res.json({
        calculation,
        plainLanguageAdvice: String(parsed.plainLanguageAdvice || ''),
        questionsToAskLender: Array.isArray(parsed.questionsToAskLender) ? (parsed.questionsToAskLender as unknown[]).map(String) : [],
        saferAlternativeTip: String(parsed.saferAlternativeTip || ''),
        voiceSummaryScript: String(parsed.voiceSummaryScript || parsed.plainLanguageAdvice || ''),
      });
    } catch (error) {
      sendMappedError(res, error);
    }
  });

  // 6. Voice-Guided Application Auto-Fill (fills placeholders from spoken answers without fabricating facts)
  app.post('/api/actions/autofill', async (req: Request, res: Response) => {
    try {
      const draft = (req.body?.draft ?? {}) as Record<string, unknown>;
      const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
      const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';
      const languageLabel = LANGUAGE_NAMES[language] || LANGUAGE_NAMES['en-IN'];

      const bodyText = typeof draft.body === 'string' ? draft.body.trim() : '';
      if (!bodyText) {
        res.status(400).json({ error: 'Draft letter body is required for auto-fill.' });
        return;
      }

      const answers: Array<{ field: string; label: string; answer: string }> = rawAnswers
        .filter((a: unknown) => a && typeof a === 'object' && typeof (a as { answer?: unknown }).answer === 'string' && (a as { answer: string }).answer.trim())
        .map((a: { field?: string; label?: string; answer: string }) => ({
          field: String(a.field || ''),
          label: String(a.label || a.field || 'Detail'),
          answer: a.answer.trim().slice(0, 400),
        }));

      const todayStr = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });

      const prompt = `Fill in this official citizen application draft accurately using ONLY the citizen's provided details below.
Language for the completed application and confirmation: ${languageLabel}
Today's Date: ${todayStr}

Current Draft:
- Title: ${String(draft.title || 'Citizen Application')}
- Recipient: ${String(draft.recipient || '')}
- Subject: ${String(draft.subject || '')}
- Applicant Name: ${String(draft.applicantName || '')}
- Applicant Contact/Address: ${String(draft.applicantContact || '')}
- Letter Body:
${bodyText.slice(0, 4000)}

Citizen's Spoken/Provided Details:
${answers.map((a, idx) => `${idx + 1}. ${a.label}: ${a.answer}`).join('\n') || 'None provided'}

Strict Rules:
1. Replace every matching [Bracketed Placeholder] in recipient, subject, and body with the citizen's exact provided details.
2. Replace [Date] or date placeholders with Today's Date (${todayStr}) unless the citizen gave a different date.
3. Populate applicantName with the citizen's full name and applicantContact with their phone/address if provided.
4. NEVER fabricate or guess any detail that was not provided; keep any unanswered placeholder clearly marked in brackets.
5. Keep the letter polite, clean, formal, and ready to review and download.

Respond with ONLY one JSON object (no markdown) in exactly this shape:
{"applicantName": string, "applicantContact": string, "recipient": string, "subject": string, "body": string, "voiceConfirmation": string (1-2 warm sentences in ${languageLabel} confirming the application is filled and ready to review)}`;

      const response = await chatCompletion({
        messages: [
          {
            role: 'system',
            content: 'You are TalkTantra, a careful citizen application assistant. Output only valid JSON and never invent personal details.',
          },
          { role: 'user', content: prompt },
        ],
        json: true,
        maxTokens: 2500,
        timeoutMs: 30000,
        endpoint: '/api/actions/autofill',
      });

      const parsed = parseJsonLoose<Record<string, unknown>>(response.text) ?? {};
      res.json({
        applicantName: String(parsed.applicantName ?? draft.applicantName ?? ''),
        applicantContact: String(parsed.applicantContact ?? draft.applicantContact ?? ''),
        recipient: String(parsed.recipient ?? draft.recipient ?? ''),
        subject: String(parsed.subject ?? draft.subject ?? ''),
        body: String(parsed.body ?? bodyText),
        voiceConfirmation: String(
          parsed.voiceConfirmation ||
            'Your application has been filled with your details. Please review it below before approving.'
        ),
      });
    } catch (error) {
      sendMappedError(res, error);
    }
  });

  // Catch-all JSON 404 for unknown API routes so they never fall through to Vite HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Multer & Express error handler (always JSON for /api/*, never expose stack traces or credentials)
  app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'File is too large. Maximum allowed size is 10 MB.' });
        return;
      }
      res.status(400).json({ error: 'Unable to upload file. Please check the file and try again.' });
      return;
    }
    if (req.path.startsWith('/api')) {
      if (!isApiKeyConfigured()) {
        res.status(503).json({
          error: AI_NOT_CONFIGURED_MESSAGE,
          code: 'API_KEY_MISSING',
          retryable: false,
        });
        return;
      }
      res.status(500).json({ error: 'Unexpected server error. Please try again.' });
      return;
    }
    next(err);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    const aiState = getAiProviderStatus();
    console.log(`\n  TalkTantra Citizen AI is ready!`);
    console.log(`  ➜  Local:   http://localhost:${PORT}/`);
    console.log(`  ➜  Health:  http://localhost:${PORT}/api/health`);
    console.log(`  ➜  AI Key:  ${aiState}\n`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n  Port ${PORT} is already in use.`);
      console.error(`  ➜  If TalkTantra is already running, open: http://localhost:${PORT}/\n`);
      process.exit(1);
    }
    console.error('Server failed to start:', err.message);
    process.exit(1);
  });
}

startServer();
