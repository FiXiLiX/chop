import { useMemo, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { QuizOpening } from '../types';
import { formatMoves, movesToFen, normalizeAnswer } from '../utils/quiz';

type Mode = 'easy' | 'hard';

interface Props {
  openings: QuizOpening[];
  onManage: () => void;
}

export default function QuizGame({ openings, onManage }: Props) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [questions, setQuestions] = useState<QuizOpening[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [finished, setFinished] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  const allNames = useMemo(
    () => [...new Set(openings.map((opening) => opening.name))].sort((a, b) => a.localeCompare(b)),
    [openings]
  );

  const filtered = useMemo(() => {
    const query = normalizeAnswer(answer);
    return allNames.filter((name) => normalizeAnswer(name).includes(query)).slice(0, 8);
  }, [allNames, answer]);

  function start(nextMode: Mode) {
    const shuffled = [...openings];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setMode(nextMode);
    setQuestions(shuffled);
    setIndex(0);
    setScore(0);
    setAnswer('');
    setSubmitted(false);
    setCorrect(false);
    setFinished(false);
    setHighlight(-1);
  }

  function submit(value: string) {
    const question = questions[index];
    if (!question || submitted) return;
    const isCorrect = normalizeAnswer(value) === normalizeAnswer(question.name);
    setCorrect(isCorrect);
    if (isCorrect) setScore((current) => current + 1);
    setAnswer(value.trim());
    setSubmitted(true);
    setHighlight(-1);
  }

  function next() {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((current) => current + 1);
    setAnswer('');
    setSubmitted(false);
    setCorrect(false);
    setHighlight(-1);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitted) {
      next();
      return;
    }
    const value = filtered.length > 0 && highlight >= 0 ? filtered[highlight] : answer;
    submit(value);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (submitted) return;
    if (e.key === 'ArrowDown' && filtered.length > 0) {
      e.preventDefault();
      setHighlight((current) => Math.min(current + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp' && filtered.length > 0) {
      e.preventDefault();
      setHighlight((current) => Math.max(current - 1, 0));
    } else if (e.key === 'Escape') {
      setHighlight(-1);
    }
  }

  if (!mode) {
    return (
      <div className="max-w-xl mx-auto text-center py-10">
        <h2 className="text-2xl font-bold mb-2">Guess the Opening</h2>
        <p className="text-gray-400 mb-8">
          {openings.length > 0
            ? `Test yourself on ${openings.length} saved ${openings.length === 1 ? 'opening' : 'openings'}.`
            : 'Add some openings first, then come back to play.'}
        </p>
        {openings.length === 0 ? (
          <button
            onClick={onManage}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium transition-colors"
          >
            Add Openings
          </button>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            <button
              onClick={() => start('easy')}
              className="p-6 rounded-xl bg-gray-800 border border-gray-700 hover:border-indigo-500 transition-colors text-left"
            >
              <div className="text-3xl mb-2">♟</div>
              <h3 className="text-lg font-semibold mb-1">Easy</h3>
              <p className="text-sm text-gray-400">See the position on a board and name the opening.</p>
            </button>
            <button
              onClick={() => start('hard')}
              className="p-6 rounded-xl bg-gray-800 border border-gray-700 hover:border-indigo-500 transition-colors text-left"
            >
              <div className="text-3xl mb-2">♞</div>
              <h3 className="text-lg font-semibold mb-1">Hard</h3>
              <p className="text-sm text-gray-400">See only the moves, with no board to help you.</p>
            </button>
          </div>
        )}
      </div>
    );
  }

  if (finished) {
    const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    return (
      <div className="max-w-xl mx-auto text-center py-12">
        <h2 className="text-3xl font-bold mb-2">Quiz complete</h2>
        <p className="text-5xl font-bold text-indigo-400 my-6">
          {score} / {questions.length}
        </p>
        <p className="text-gray-400 mb-8">{percentage}% correct in {mode} mode</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => start(mode)}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium transition-colors"
          >
            Play Again
          </button>
          <button
            onClick={() => {
              setMode(null);
              setFinished(false);
            }}
            className="px-5 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 font-medium transition-colors"
          >
            Change Mode
          </button>
        </div>
      </div>
    );
  }

  const question = questions[index];
  if (!question) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p>No questions available.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="text-sm text-gray-400">
          Question <span className="text-white font-semibold">{index + 1}</span> / {questions.length}
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-400">
            Score <span className="text-white font-semibold">{score}</span>
          </div>
          <span className="px-2 py-1 text-xs rounded bg-gray-700 text-gray-300 uppercase">{mode}</span>
          <button
            onClick={() => setMode(null)}
            className="px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Change Mode
          </button>
        </div>
      </div>

      <div className="flex justify-center mb-6">
        {mode === 'easy' ? (
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
            <Chessboard
              position={movesToFen(question.moves)}
              boardOrientation="white"
              boardWidth={400}
              arePiecesDraggable={false}
              customBoardStyle={{ borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}
              customDarkSquareStyle={{ backgroundColor: '#4a5568' }}
              customLightSquareStyle={{ backgroundColor: '#e2e8f0' }}
            />
          </div>
        ) : (
          <div className="w-full min-h-[200px] bg-gray-800 rounded-xl border border-gray-700 p-8 flex flex-col items-center justify-center">
            <p className="text-xs uppercase tracking-widest text-gray-500 mb-4">Moves only</p>
            <p className="text-2xl font-mono tracking-wide text-center leading-relaxed break-words">
              {formatMoves(question.moves)}
            </p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
        <div className="relative">
          <input
            type="text"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setHighlight(-1);
            }}
            onKeyDown={handleKeyDown}
            disabled={submitted}
            className="w-full px-4 py-3 bg-gray-800 rounded-lg border border-gray-600 focus:border-indigo-500 outline-none disabled:opacity-70"
            placeholder="Type the opening name..."
            autoFocus
            autoComplete="off"
          />
          {!submitted && filtered.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-10 max-h-56 overflow-y-auto">
              {filtered.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    submit(name);
                  }}
                  className={`block w-full text-left px-4 py-2 text-sm ${
                    i === highlight ? 'bg-indigo-700 text-white' : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>

        {!submitted ? (
          <button
            type="submit"
            className="mt-3 w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition-colors"
          >
            Submit Guess
          </button>
        ) : (
          <div className="mt-4">
            <div
              className={`rounded-xl border px-4 py-4 text-center ${
                correct ? 'border-green-700 bg-green-900/30' : 'border-red-700 bg-red-900/30'
              }`}
            >
              <p className={`font-semibold ${correct ? 'text-green-300' : 'text-red-300'}`}>
                {correct ? 'Correct!' : 'Not quite.'}
              </p>
              <p className="text-sm text-gray-300 mt-1">
                The opening is <span className="font-semibold text-white">{question.name}</span>.
              </p>
              <p className="text-xs text-gray-500 font-mono mt-2">{formatMoves(question.moves)}</p>
            </div>
            <button
              type="submit"
              className="mt-3 w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition-colors"
            >
              {index + 1 >= questions.length ? 'See Results' : 'Next Question'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
