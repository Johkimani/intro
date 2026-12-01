import { createRequire } from 'node:module';
import * as cheerio from 'cheerio';
import JSZip from 'jszip';

const require = createRequire(import.meta.url);
// Import internal parser module directly to avoid pdf-parse's debug test-file side effect
const pdfParse: (buffer: Buffer) => Promise<{ text: string }> = require('pdf-parse/lib/pdf-parse.js');

export interface ParsedChunk {
  chunkIndex: number;
  chapterTitle: string;
  content: string;
  wordCount: number;
}

export interface ParsedMaterial {
  title: string;
  sourceType: 'pdf' | 'epub' | 'txt' | 'paste';
  wordCount: number;
  chunks: ParsedChunk[];
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Splits a long chapter or article into readable study chunks (~650 words)
 * aligned to paragraph boundaries.
 */
function splitSectionIntoChunks(
  chapterTitle: string,
  sectionText: string,
  targetWords = 650
): Array<{ chapterTitle: string; content: string; wordCount: number }> {
  const paragraphs = sectionText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: Array<{ chapterTitle: string; content: string; wordCount: number }> = [];
  let buffer: string[] = [];
  let bufferWords = 0;

  for (const para of paragraphs) {
    const paraWords = countWords(para);
    if (bufferWords > 0 && bufferWords + paraWords > targetWords) {
      const partLabel = chunks.length === 0 ? chapterTitle : `${chapterTitle} (Part ${chunks.length + 1})`;
      const content = buffer.join('\n\n');
      chunks.push({
        chapterTitle: partLabel,
        content,
        wordCount: countWords(content),
      });
      buffer = [para];
      bufferWords = paraWords;
    } else {
      buffer.push(para);
      bufferWords += paraWords;
    }
  }

  if (buffer.length > 0) {
    const partLabel = chunks.length === 0 ? chapterTitle : `${chapterTitle} (Part ${chunks.length + 1})`;
    const content = buffer.join('\n\n');
    chunks.push({
      chapterTitle: partLabel,
      content,
      wordCount: countWords(content),
    });
  }

  return chunks;
}

function chunkPlainTextByHeadings(text: string): ParsedChunk[] {
  const lines = text.split('\n');
  const sections: Array<{ title: string; body: string }> = [];
  const headingPattern =
    /^(chapter\s+\d+|chapitre\s+\d+|part\s+\d+|section\s+\d+|제?\s*\d+\s*장|#{1,3}\s+.+)$/i;

  let currentTitle = 'Section 1';
  let currentLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const accumulatedLength = currentLines.join('\n').trim().length;
    if (headingPattern.test(trimmed) && accumulatedLength === 0) {
      currentTitle = trimmed.replace(/^#{1,3}\s+/, '');
    } else if (headingPattern.test(trimmed) && accumulatedLength > 80) {
      sections.push({ title: currentTitle, body: currentLines.join('\n') });
      currentTitle = trimmed.replace(/^#{1,3}\s+/, '');
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.join('\n').trim()) {
    sections.push({ title: currentTitle, body: currentLines.join('\n') });
  }

  const allChunks: ParsedChunk[] = [];
  for (const section of sections) {
    const subChunks = splitSectionIntoChunks(section.title, section.body);
    for (const chunk of subChunks) {
      allChunks.push({
        chunkIndex: allChunks.length,
        ...chunk,
      });
    }
  }

  return allChunks.slice(0, 40);
}

async function parseEpubBuffer(buffer: Buffer): Promise<{ title: string | null; chunks: ParsedChunk[] }> {
  const zip = await JSZip.loadAsync(buffer);
  const containerXml = await zip.file('META-INF/container.xml')?.async('string');
  let opfPath: string | null = null;

  if (containerXml) {
    const $container = cheerio.load(containerXml, { xmlMode: true });
    opfPath = $container('rootfile').attr('full-path') ?? null;
  }

  if (!opfPath) {
    const opfEntry = Object.keys(zip.files).find((name) => name.endsWith('.opf'));
    opfPath = opfEntry ?? null;
  }

  const spinePaths: string[] = [];
  let bookTitle: string | null = null;

  if (opfPath && zip.file(opfPath)) {
    const opfContent = await zip.file(opfPath)!.async('string');
    const $opf = cheerio.load(opfContent, { xmlMode: true });
    bookTitle = $opf('dc\\:title, title').first().text().trim() || null;

    const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
    const manifestMap = new Map<string, string>();
    $opf('manifest item').each((_, el) => {
      const id = $opf(el).attr('id');
      const href = $opf(el).attr('href');
      if (id && href) manifestMap.set(id, decodeURIComponent(opfDir + href));
    });

    $opf('spine itemref').each((_, el) => {
      const idref = $opf(el).attr('idref');
      if (idref && manifestMap.has(idref)) {
        spinePaths.push(manifestMap.get(idref)!);
      }
    });
  }

  const fallbackHtmlFiles =
    spinePaths.length > 0
      ? spinePaths
      : Object.keys(zip.files)
          .filter((name) => /\.(xhtml|html|htm)$/i.test(name))
          .sort();

  const chunks: ParsedChunk[] = [];
  let chapterCounter = 1;

  for (const filePath of fallbackHtmlFiles) {
    const entry = zip.file(filePath);
    if (!entry) continue;
    const html = await entry.async('string');
    const $ = cheerio.load(html);
    $('script, style, nav').remove();

    const heading = $('h1, h2, h3, title').first().text().trim();
    const rawText = normalizeText($('body').text() || $.text());
    const words = countWords(rawText);
    if (words < 40) continue;

    const chapterTitle = heading && heading.length <= 90 ? heading : `Chapter ${chapterCounter}`;
    chapterCounter += 1;

    for (const sub of splitSectionIntoChunks(chapterTitle, rawText)) {
      chunks.push({
        chunkIndex: chunks.length,
        ...sub,
      });
    }

    if (chunks.length >= 40) break;
  }

  return { title: bookTitle, chunks };
}

export async function parseMaterialInput(params: {
  title?: string;
  pastedText?: string;
  file?: Express.Multer.File;
}): Promise<ParsedMaterial> {
  if (params.file) {
    const ext = params.file.originalname.split('.').pop()?.toLowerCase() ?? '';
    const baseName = params.file.originalname.replace(/\.[^.]+$/, '');

    if (ext === 'pdf') {
      const parsed = await pdfParse(params.file.buffer);
      const text = normalizeText(parsed.text);
      const chunks = chunkPlainTextByHeadings(text);
      return {
        title: params.title?.trim() || baseName || 'Uploaded PDF',
        sourceType: 'pdf',
        wordCount: countWords(text),
        chunks,
      };
    }

    if (ext === 'epub') {
      const epub = await parseEpubBuffer(params.file.buffer);
      const totalWords = epub.chunks.reduce((sum, c) => sum + c.wordCount, 0);
      return {
        title: params.title?.trim() || epub.title || baseName || 'Uploaded EPUB',
        sourceType: 'epub',
        wordCount: totalWords,
        chunks: epub.chunks,
      };
    }

    const text = normalizeText(params.file.buffer.toString('utf8'));
    const chunks = chunkPlainTextByHeadings(text);
    return {
      title: params.title?.trim() || baseName || 'Uploaded Text',
      sourceType: 'txt',
      wordCount: countWords(text),
      chunks,
    };
  }

  const pasted = normalizeText(params.pastedText ?? '');
  if (!pasted) {
    throw new Error('No document file or pasted text provided.');
  }

  const chunks = chunkPlainTextByHeadings(pasted);
  return {
    title: params.title?.trim() || 'Pasted Reading Excerpt',
    sourceType: 'paste',
    wordCount: countWords(pasted),
    chunks,
  };
}
