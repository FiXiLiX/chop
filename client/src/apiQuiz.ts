import { QuizBulkError, QuizOpening } from './types';

const BASE = '/api/quiz/openings';

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return data?.error || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchQuizOpenings(): Promise<QuizOpening[]> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error(await readError(res, 'Failed to load quiz openings'));
  return res.json();
}

export async function createQuizOpening(name: string, moves: string): Promise<QuizOpening> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, moves }),
  });
  if (!res.ok) throw new Error(await readError(res, 'Failed to create opening'));
  return res.json();
}

export async function createQuizOpeningsBulk(
  items: { name: string; moves: string }[]
): Promise<{ created: QuizOpening[]; errors: QuizBulkError[] }> {
  const res = await fetch(`${BASE}/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok && !data?.created) {
    throw new Error(data?.error || 'Failed to create openings');
  }
  return {
    created: data?.created ?? [],
    errors: data?.errors ?? [],
  };
}

export async function updateQuizOpening(id: string, name: string, moves: string): Promise<QuizOpening> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, moves }),
  });
  if (!res.ok) throw new Error(await readError(res, 'Failed to update opening'));
  return res.json();
}

export async function deleteQuizOpening(id: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await readError(res, 'Failed to delete opening'));
}
