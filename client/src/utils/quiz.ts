import { Chess } from 'chess.js';

const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function formatMoves(moves: string[]): string {
  const parts: string[] = [];
  moves.forEach((san, index) => {
    if (index % 2 === 0) parts.push(`${index / 2 + 1}.`);
    parts.push(san);
  });
  return parts.join(' ');
}

export function movesToFen(moves: string[]): string {
  try {
    const chess = new Chess();
    for (const san of moves) {
      chess.move(san);
    }
    return chess.fen();
  } catch {
    return STARTING_FEN;
  }
}
