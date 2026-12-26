import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QuizOpening } from '../types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data/quiz');

async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // already exists
  }
}

function filePath(id: string): string {
  return path.join(DATA_DIR, `${id}.json`);
}

export async function listQuizOpenings(): Promise<QuizOpening[]> {
  await ensureDataDir();
  const files = await fs.readdir(DATA_DIR);
  const openings: QuizOpening[] = [];
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    try {
      const data = await fs.readFile(path.join(DATA_DIR, file), 'utf-8');
      openings.push(JSON.parse(data));
    } catch {
      // skip corrupt files
    }
  }
  return openings.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getQuizOpening(id: string): Promise<QuizOpening | null> {
  await ensureDataDir();
  try {
    const data = await fs.readFile(filePath(id), 'utf-8');
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export async function createQuizOpening(opening: QuizOpening): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(filePath(opening.id), JSON.stringify(opening, null, 2), 'utf-8');
}

export async function updateQuizOpening(opening: QuizOpening): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(filePath(opening.id), JSON.stringify(opening, null, 2), 'utf-8');
}

export async function deleteQuizOpening(id: string): Promise<boolean> {
  await ensureDataDir();
  try {
    await fs.unlink(filePath(id));
    return true;
  } catch {
    return false;
  }
}
