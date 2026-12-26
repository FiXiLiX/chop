import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Chess } from 'chess.js';
import { QuizOpening } from '../types.js';
import * as storage from '../services/quizStorage.js';

export const quizRouter = Router();

interface ParsedEntry {
  name: string;
  moves: string[];
}

interface ParseError {
  index: number;
  name?: string;
  error: string;
}

function parseMoveTokens(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((token) => String(token).trim()).filter(Boolean);
  }
  if (typeof input !== 'string') return [];
  const cleaned = input
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\$\d+/g, ' ')
    .replace(/\d+\.(?:\.\.)?/g, ' ')
    .replace(/[?!]+/g, '')
    .replace(/[,\n\r\t]/g, ' ')
    .trim();
  if (!cleaned) return [];
  const results = new Set(['1-0', '0-1', '1/2-1/2', '*']);
  return cleaned.split(/\s+/).filter((token) => token.length > 0 && !results.has(token));
}

function validateEntry(nameValue: unknown, movesValue: unknown): { entry?: ParsedEntry; error?: string } {
  const name = typeof nameValue === 'string' ? nameValue.trim() : '';
  if (!name) return { error: 'Name is required' };
  if (name.length > 200) return { error: 'Name is too long' };

  const tokens = parseMoveTokens(movesValue);
  if (tokens.length === 0) return { error: 'At least one move is required' };

  const chess = new Chess();
  const moves: string[] = [];
  for (const token of tokens) {
    try {
      const move = chess.move(token);
      if (!move) return { error: `Invalid move "${token}" at ply ${moves.length + 1}` };
      moves.push(move.san);
    } catch {
      return { error: `Invalid move "${token}" at ply ${moves.length + 1}` };
    }
  }

  return { entry: { name, moves } };
}

function buildOpening(entry: ParsedEntry, existing?: QuizOpening): QuizOpening {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? uuidv4(),
    name: entry.name,
    moves: entry.moves,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

quizRouter.get('/openings', async (_req: Request, res: Response) => {
  const openings = await storage.listQuizOpenings();
  res.json(openings);
});

quizRouter.post('/openings', async (req: Request, res: Response) => {
  const { entry, error } = validateEntry(req.body.name, req.body.moves);
  if (!entry) {
    res.status(400).json({ error });
    return;
  }
  const opening = buildOpening(entry);
  await storage.createQuizOpening(opening);
  res.status(201).json(opening);
});

quizRouter.post('/openings/bulk', async (req: Request, res: Response) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (items.length === 0) {
    res.status(400).json({ error: 'items are required' });
    return;
  }

  const created: QuizOpening[] = [];
  const errors: ParseError[] = [];

  for (let index = 0; index < items.length; index++) {
    const item = items[index] ?? {};
    const { entry, error } = validateEntry(item.name, item.moves);
    if (!entry) {
      errors.push({ index, name: typeof item.name === 'string' ? item.name : undefined, error: error || 'Invalid entry' });
      continue;
    }
    const opening = buildOpening(entry);
    await storage.createQuizOpening(opening);
    created.push(opening);
  }

  res.status(created.length > 0 ? 201 : 400).json({ created, errors });
});

quizRouter.put('/openings/:id', async (req: Request, res: Response) => {
  const existing = await storage.getQuizOpening(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const { entry, error } = validateEntry(req.body.name, req.body.moves);
  if (!entry) {
    res.status(400).json({ error });
    return;
  }
  const opening = buildOpening(entry, existing);
  await storage.updateQuizOpening(opening);
  res.json(opening);
});

quizRouter.delete('/openings/:id', async (req: Request, res: Response) => {
  const deleted = await storage.deleteQuizOpening(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json({ ok: true });
});
