import { useCallback, useEffect, useState } from 'react';
import { QuizOpening } from '../types';
import { fetchQuizOpenings } from '../apiQuiz';
import QuizManager from './QuizManager';
import QuizGame from './QuizGame';

type Tab = 'manage' | 'play';

export default function QuizPage() {
  const [openings, setOpenings] = useState<QuizOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('manage');

  const load = useCallback(async () => {
    try {
      setOpenings(await fetchQuizOpenings());
    } catch {
      setOpenings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-3 bg-gray-800 border-b border-gray-700">
        <div>
          <h1 className="text-xl font-bold">Opening Quiz</h1>
          <p className="text-sm text-gray-400">
            {openings.length} {openings.length === 1 ? 'opening' : 'openings'} saved
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('manage')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'manage' ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
            }`}
          >
            Manage Openings
          </button>
          <button
            onClick={() => setTab('play')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'play' ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
            }`}
          >
            Play
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <p className="text-gray-400">Loading...</p>
        ) : tab === 'manage' ? (
          <QuizManager openings={openings} onChanged={load} />
        ) : (
          <QuizGame openings={openings} onManage={() => setTab('manage')} />
        )}
      </div>
    </div>
  );
}
