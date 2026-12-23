import type { LanguageCode } from '@fluency/shared';
import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { formatPgVector, pool } from '../db/pool.js';
import { getUserProfileById, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { parseMaterialInput } from '../services/documentParser.js';
import {
  embedText,
  generatePrepCard,
  translateMaterialForLearner,
} from '../services/geminiService.js';

export const materialsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

materialsRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT m.id, m.title, m.source_type, m.language, m.source_language, m.word_count, m.created_at,
              COUNT(c.id)::int AS chunk_count
       FROM materials m
       LEFT JOIN material_chunks c ON c.material_id = m.id
       WHERE m.user_id = $1
       GROUP BY m.id
       ORDER BY m.created_at DESC`,
      [req.userId]
    );
    res.json({ materials: result.rows });
  } catch (err) {
    console.error('[materials/list]', err);
    res.status(500).json({ error: 'Failed to list materials' });
  }
});

materialsRouter.get('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const matRes = await pool.query(
      `SELECT id, title, source_type, language, source_language, word_count, created_at
       FROM materials
       WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.userId]
    );

    if (matRes.rows.length === 0) {
      res.status(404).json({ error: 'Material not found' });
      return;
    }

    const chunksRes = await pool.query(
      `SELECT id, chunk_index, chapter_title, content, source_content, word_count, prep_card
       FROM material_chunks
       WHERE material_id = $1
       ORDER BY chunk_index ASC`,
      [req.params.id]
    );

    res.json({
      material: matRes.rows[0],
      chunks: chunksRes.rows,
    });
  } catch (err) {
    console.error('[materials/get]', err);
    res.status(500).json({ error: 'Failed to load material' });
  }
});

materialsRouter.post('/', requireAuth, upload.single('file'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = await getUserProfileById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM materials WHERE user_id = $1`,
      [req.userId]
    );
    if ((countRes.rows[0]?.total ?? 0) >= env.maxMaterialsPerUser) {
      res.status(429).json({
        error: `Library limit reached (${env.maxMaterialsPerUser} materials max). Delete an older item to upload a new one.`,
      });
      return;
    }

    const parsed = await parseMaterialInput({
      title: req.body?.title,
      pastedText: req.body?.pastedText,
      file: req.file,
    });

    if (parsed.chunks.length === 0) {
      res.status(400).json({ error: 'Could not extract readable text from this file.' });
      return;
    }

    const language = ((req.body?.language as LanguageCode | undefined) ?? user.targetLanguage) || 'en-US';

    const materialTranslation = await translateMaterialForLearner({
      text: parsed.chunks.map((chunk) => chunk.content).join('\n\n'),
      targetLanguage: language,
      cefrLevel: user.cefrLevel,
    });

    const matRes = await pool.query(
      `INSERT INTO materials (user_id, title, source_type, language, source_language, word_count)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, source_type, language, source_language, word_count, created_at`,
      [
        req.userId,
        parsed.title,
        parsed.sourceType,
        language,
        materialTranslation.sourceLanguage === 'auto' ? null : materialTranslation.sourceLanguage,
        parsed.wordCount,
      ]
    );

    const material = matRes.rows[0];
    const insertedChunks = [];

    for (let i = 0; i < parsed.chunks.length; i += 1) {
      const chunk = parsed.chunks[i];
      const chunkTranslation =
        parsed.chunks.length === 1
          ? materialTranslation.translatedText
          : (await translateMaterialForLearner({
              text: chunk.content,
              targetLanguage: language,
              cefrLevel: user.cefrLevel,
              sourceLanguage:
                materialTranslation.sourceLanguage === 'auto'
                  ? undefined
                  : materialTranslation.sourceLanguage,
            })).translatedText;
      const practiceContent = chunkTranslation.trim() || chunk.content;
      const embedding = await embedText(`${chunk.chapterTitle}\n\n${practiceContent}`);
      const prepCard =
        i === 0
          ? await generatePrepCard({
              language,
              cefrLevel: user.cefrLevel,
              title: parsed.title,
              chapterTitle: chunk.chapterTitle,
              chapterText: practiceContent,
            })
          : null;

      const chunkRes = await pool.query(
        `INSERT INTO material_chunks (material_id, chunk_index, chapter_title, content, source_content, word_count, prep_card, embedding)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector)
         RETURNING id, chunk_index, chapter_title, content, source_content, word_count, prep_card`,
        [
          material.id,
          chunk.chunkIndex,
          chunk.chapterTitle,
          practiceContent,
          chunk.content,
          chunk.wordCount,
          prepCard ? JSON.stringify(prepCard) : null,
          formatPgVector(embedding),
        ]
      );

      insertedChunks.push(chunkRes.rows[0]);
    }

    res.status(201).json({
      material: { ...material, chunk_count: insertedChunks.length },
      chunks: insertedChunks,
    });
  } catch (err) {
    console.error('[materials/create]', err);
    const message = err instanceof Error ? err.message : 'Failed to process material';
    res.status(400).json({ error: message });
  }
});

materialsRouter.post('/:id/chunks/:chunkId/prep', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await getUserProfileById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM materials WHERE user_id = $1`,
      [req.userId]
    );
    if ((countRes.rows[0]?.total ?? 0) >= env.maxMaterialsPerUser) {
      res.status(429).json({
        error: `Library limit reached (${env.maxMaterialsPerUser} materials max). Delete an older item to upload a new one.`,
      });
      return;
    }

    const chunkRes = await pool.query(
      `SELECT c.id, c.chapter_title, c.content, c.prep_card, m.title, m.language
       FROM material_chunks c
       JOIN materials m ON m.id = c.material_id
       WHERE c.id = $1 AND m.id = $2 AND m.user_id = $3`,
      [req.params.chunkId, req.params.id, req.userId]
    );

    const row = chunkRes.rows[0];
    if (!row) {
      res.status(404).json({ error: 'Chapter chunk not found' });
      return;
    }

    if (row.prep_card && !req.body?.force) {
      res.json({ prepCard: row.prep_card });
      return;
    }

    const prepCard = await generatePrepCard({
      language: row.language ?? user.targetLanguage,
      cefrLevel: user.cefrLevel,
      title: row.title,
      chapterTitle: row.chapter_title,
      chapterText: row.content,
    });

    await pool.query(`UPDATE material_chunks SET prep_card = $1 WHERE id = $2`, [
      JSON.stringify(prepCard),
      row.id,
    ]);

    res.json({ prepCard });
  } catch (err) {
    console.error('[materials/prep]', err);
    res.status(500).json({ error: 'Failed to generate prep card' });
  }
});

materialsRouter.post('/:id/search', requireAuth, async (req: AuthenticatedRequest, res) => {
  const query = String(req.body?.query ?? '').trim();
  if (!query) {
    res.status(400).json({ error: 'Query is required' });
    return;
  }

  try {
    const queryEmbedding = await embedText(query);
    if (!queryEmbedding) {
      const fallback = await pool.query(
        `SELECT c.id, c.chunk_index, c.chapter_title, c.content, 0.5 AS similarity
         FROM material_chunks c
         JOIN materials m ON m.id = c.material_id
         WHERE m.id = $1 AND m.user_id = $2 AND c.content ILIKE $3
         LIMIT 3`,
        [req.params.id, req.userId, `%${query}%`]
      );
      res.json({ matches: fallback.rows });
      return;
    }

    const matches = await pool.query(
      `SELECT c.id, c.chunk_index, c.chapter_title, c.content,
              1 - (c.embedding <=> $1::vector) AS similarity
       FROM material_chunks c
       JOIN materials m ON m.id = c.material_id
       WHERE m.id = $2 AND m.user_id = $3 AND c.embedding IS NOT NULL
       ORDER BY c.embedding <=> $1::vector
       LIMIT 3`,
      [formatPgVector(queryEmbedding), req.params.id, req.userId]
    );

    res.json({ matches: matches.rows });
  } catch (err) {
    console.error('[materials/search]', err);
    res.status(500).json({ error: 'Semantic search failed' });
  }
});

materialsRouter.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM materials WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.userId]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Material not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error('[materials/delete]', err);
    res.status(500).json({ error: 'Failed to delete material' });
  }
});
