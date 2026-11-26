import fs from 'node:fs';
import path from 'node:path';

export interface ExtractedDocument {
  pages: Array<{ pageNumber: number; text: string }>;
  totalPages: number;
  method: 'pdf-text' | 'ocr' | 'plain-text';
  ocrConfidence: number | null;
  notices: string[];
}

export class DocumentReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentReadError';
  }
}

const MAX_PDF_PAGES = 30;
const MIN_USEFUL_CHARS = 25;

/** Text extraction with PDF.js (selectable-text PDFs). Runs fully in memory. */
export async function extractPdfText(buffer: Buffer): Promise<ExtractedDocument> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  let doc;
  let task;
  try {
    task = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      isEvalSupported: false,
      disableFontFace: true,
      verbosity: 0,
    } as never);
    doc = await task.promise;
  } catch {
    throw new DocumentReadError('This PDF could not be opened. It may be damaged or password protected.');
  }

  const notices: string[] = [];
  const total = doc.numPages;
  const limit = Math.min(total, MAX_PDF_PAGES);
  if (total > limit) notices.push(`Only the first ${limit} of ${total} pages were read.`);

  const pages: ExtractedDocument['pages'] = [];
  for (let n = 1; n <= limit; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const text = (content.items as Array<{ str?: string }>).map((it) => it.str ?? '').join(' ').replace(/\s+/g, ' ').trim();
    pages.push({ pageNumber: n, text });
  }
  await task.destroy();

  const chars = pages.reduce((s, p) => s + p.text.length, 0);
  if (chars < MIN_USEFUL_CHARS * Math.max(1, limit) * 0.5) {
    throw new DocumentReadError(
      'This PDF looks like a scan (it has no selectable text). Please upload a clear photo or screenshot of each page as a PNG or JPG so it can be read with OCR.'
    );
  }
  const blank = pages.filter((p) => p.text.length < MIN_USEFUL_CHARS).map((p) => p.pageNumber);
  if (blank.length) notices.push(`No readable text was found on page(s): ${blank.join(', ')}. They may be scanned images.`);
  return { pages, totalPages: total, method: 'pdf-text', ocrConfidence: null, notices };
}

const TESS_LANG: Record<string, string> = {
  'en-IN': 'eng',
  'hi-IN': 'hin',
  'ta-IN': 'tam',
  'te-IN': 'tel',
  'bn-IN': 'ben',
  'mr-IN': 'mar',
  'kn-IN': 'kan',
};

/**
 * Local OCR with Tesseract.js. The image never leaves this server; only language data is downloaded
 * once (and cached on disk) from the Tesseract language-data CDN.
 */
export async function ocrImage(buffer: Buffer, language: string): Promise<ExtractedDocument> {
  const { createWorker } = await import('tesseract.js');
  const extra = TESS_LANG[language];
  const langs = extra && extra !== 'eng' ? `eng+${extra}` : 'eng';
  const cachePath = path.resolve(process.cwd(), '.tesseract-cache');
  fs.mkdirSync(cachePath, { recursive: true });

  const worker = await createWorker(langs, 1, { cachePath, logger: () => {} });
  try {
    const { data } = await worker.recognize(buffer);
    const text = String(data.text || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    const confidence = Math.round(Number(data.confidence) || 0);
    if (text.length < MIN_USEFUL_CHARS || confidence < 25) {
      throw new DocumentReadError('The text in this image could not be read. Please upload a sharper, well-lit, straight photo of the document.');
    }
    const notices: string[] = [];
    if (confidence < 60) {
      notices.push(`The photo was only partly readable (OCR confidence ${confidence}%). Some words or numbers may be wrong; please check them against the original.`);
    }
    return { pages: [{ pageNumber: 1, text }], totalPages: 1, method: 'ocr', ocrConfidence: confidence, notices };
  } finally {
    await worker.terminate();
  }
}

export function extractPlainText(text: string): ExtractedDocument {
  return {
    pages: [{ pageNumber: 1, text: text.trim() }],
    totalPages: 1,
    method: 'plain-text',
    ocrConfidence: null,
    notices: [],
  };
}

