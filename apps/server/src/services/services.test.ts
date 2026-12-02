import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import { parseMaterialInput } from './documentParser.js';
import { computeSpeechMetrics } from './geminiService.js';

test('parseMaterialInput splits pasted chapters by headings', async () => {
  const text = [
    'Chapter 1',
    ' '.repeat(2) + 'First chapter opening paragraph with enough characters to clear heading thresholds cleanly across lines.',
    'More narrative context in the first chapter so the parser treats this as a distinct section.',
    'Chapter 2',
    'Second chapter opening paragraph introducing a new turn in the story.',
  ].join('\n\n');

  const parsed = await parseMaterialInput({
    title: 'Sample Novel',
    pastedText: text,
  });

  assert.equal(parsed.title, 'Sample Novel');
  assert.equal(parsed.sourceType, 'paste');
  assert.equal(parsed.chunks.length, 2);
  assert.equal(parsed.chunks[0].chapterTitle, 'Chapter 1');
  assert.equal(parsed.chunks[1].chapterTitle, 'Chapter 2');
});

test('parseMaterialInput extracts chapters from an EPUB archive', async () => {
  const zip = new JSZip();
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
  );
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Harbor Tales</dc:title></metadata><manifest><item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="ch1"/></spine></package>`
  );
  zip.file(
    'OEBPS/ch1.xhtml',
    `<html><body><h1>The First Pier</h1><p>${Array(50).fill('harbor').join(' ')}</p></body></html>`
  );

  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const parsed = await parseMaterialInput({
    file: {
      fieldname: 'file',
      originalname: 'harbor-tales.epub',
      encoding: '7bit',
      mimetype: 'application/epub+zip',
      size: buffer.length,
      buffer,
    } as Express.Multer.File,
  });

  assert.equal(parsed.title, 'Harbor Tales');
  assert.equal(parsed.sourceType, 'epub');
  assert.equal(parsed.chunks.length, 1);
  assert.equal(parsed.chunks[0].chapterTitle, 'The First Pier');
  assert.ok(parsed.chunks[0].wordCount >= 50);
});

test('computeSpeechMetrics calculates WPM and multi-word fillers', () => {
  const metrics = computeSpeechMetrics({
    language: 'en-US',
    durationSeconds: 60,
    userTurns: [
      {
        transcript: 'Um I think you know the story is basically about resilience and like courage.',
        wordCount: 14,
      },
      {
        transcript: 'I really enjoyed reading it yesterday.',
        wordCount: 6,
      },
    ],
  });

  assert.equal(metrics.totalUserWords, 20);
  assert.equal(metrics.wpm, 20);
  assert.equal(metrics.fillerCount, 4);
  assert.deepEqual(metrics.fillerBreakdown, {
    um: 1,
    like: 1,
    'you know': 1,
    basically: 1,
  });
});

test('computeSpeechMetrics detects French accented and Korean Hangul fillers', () => {
  const frMetrics = computeSpeechMetrics({
    language: 'fr-FR',
    durationSeconds: 60,
    userTurns: [
      {
        transcript: 'Euh bonjour, du coup je voudrais un croissant, voilà.',
        wordCount: 9,
      },
    ],
  });
  assert.deepEqual(frMetrics.fillerBreakdown, {
    euh: 1,
    'du coup': 1,
    voilà: 1,
  });

  const koMetrics = computeSpeechMetrics({
    language: 'ko-KR',
    durationSeconds: 60,
    userTurns: [
      {
        transcript: '음 안녕하세요 어 저는 커피를 마시고 싶어요.',
        wordCount: 7,
      },
    ],
  });
  assert.deepEqual(koMetrics.fillerBreakdown, {
    음: 1,
    어: 1,
  });

  const jaMetrics = computeSpeechMetrics({
    language: 'ja-JP',
    durationSeconds: 60,
    userTurns: [
      {
        transcript: 'えっと、アニメが大好きです。あの、すごくおもしろいです！',
        wordCount: 2,
      },
    ],
  });
  assert.ok(jaMetrics.totalUserWords >= 8, `Expected Japanese segmented word count >= 8, got ${jaMetrics.totalUserWords}`);
  assert.deepEqual(jaMetrics.fillerBreakdown, {
    えっと: 1,
    あの: 1,
  });
});
