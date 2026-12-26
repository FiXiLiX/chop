export interface Arrow {
  from: string;
  to: string;
  color?: string;
}

export interface AnalysisCache {
  depth: number;
  score: number;
  bestMove: string;
  pv: string[];
  timestamp: string;
}

export interface MoveNode {
  san: string;
  uci: string;
  fen: string;
  name?: string;
  comment: string;
  arrows: Arrow[];
  tags: string[];
  analysis?: AnalysisCache;
  moves: MoveNode[];
}

export interface Repertoire {
  id: string;
  name: string;
  color: 'white' | 'black';
  eco: string;
  createdAt: string;
  updatedAt: string;
  faceFen?: string;
  trees: MoveNode[];
}

export interface RepertoireSummary {
  id: string;
  name: string;
  color: 'white' | 'black';
  eco: string;
  createdAt: string;
  updatedAt: string;
  moveCount: number;
  faceFen?: string;
}

export interface QuizOpening {
  id: string;
  name: string;
  moves: string[];
  createdAt: string;
  updatedAt: string;
}
