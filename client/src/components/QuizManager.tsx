import { useState } from 'react';
import { QuizOpening } from '../types';
import { createQuizOpening, createQuizOpeningsBulk, deleteQuizOpening, updateQuizOpening } from '../apiQuiz';
import { formatMoves } from '../utils/quiz';

interface Props {
  openings: QuizOpening[];
  onChanged: () => Promise<void> | void;
}

interface Message {
  type: 'success' | 'error' | 'warning';
  text: string;
}

export default function QuizManager({ openings, onChanged }: Props) {
  const [name, setName] = useState('');
  const [moves, setMoves] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  function resetForm() {
    setName('');
    setMoves('');
    setEditingId(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !moves.trim()) {
      setMessage({ type: 'error', text: 'Name and moves are required.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (editingId) {
        await updateQuizOpening(editingId, name.trim(), moves.trim());
      } else {
        await createQuizOpening(name.trim(), moves.trim());
      }
      resetForm();
      await onChanged();
      setMessage({ type: 'success', text: editingId ? 'Opening updated.' : 'Opening added.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleBulkAdd() {
    const lines = bulkText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setMessage({ type: 'error', text: 'Add at least one line to import.' });
      return;
    }

    const items: { name: string; moves: string }[] = [];
    const problems: string[] = [];
    lines.forEach((line, index) => {
      const separator = line.indexOf('|');
      if (separator === -1) {
        problems.push(`Line ${index + 1}: use "Name | moves"`);
        return;
      }
      const entryName = line.slice(0, separator).trim();
      const entryMoves = line.slice(separator + 1).trim();
      if (!entryName || !entryMoves) {
        problems.push(`Line ${index + 1}: name and moves are required`);
        return;
      }
      items.push({ name: entryName, moves: entryMoves });
    });

    if (items.length === 0) {
      setMessage({ type: 'error', text: problems.join(' • ') });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const { created, errors } = await createQuizOpeningsBulk(items);
      const serverProblems = errors.map(
        (error) => `Entry ${error.index + 1}${error.name ? ` (${error.name})` : ''}: ${error.error}`
      );
      const allProblems = [...problems, ...serverProblems];
      if (created.length > 0) {
        setBulkText('');
        await onChanged();
      }
      if (allProblems.length > 0) {
        setMessage({
          type: created.length > 0 ? 'warning' : 'error',
          text: `${created.length} added. ${allProblems.join(' • ')}`,
        });
      } else {
        setMessage({ type: 'success', text: `Added ${created.length} openings.` });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setBusy(true);
    try {
      await deleteQuizOpening(deleteId);
      if (editingId === deleteId) resetForm();
      setDeleteId(null);
      await onChanged();
      setMessage({ type: 'success', text: 'Opening deleted.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to delete opening.' });
    } finally {
      setBusy(false);
    }
  }

  function startEdit(opening: QuizOpening) {
    setEditingId(opening.id);
    setName(opening.name);
    setMoves(opening.moves.join(' '));
    setMessage(null);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {message && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'border-green-700 bg-green-900/30 text-green-300'
              : message.type === 'warning'
                ? 'border-amber-700 bg-amber-900/30 text-amber-300'
                : 'border-red-700 bg-red-900/30 text-red-300'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-xl border border-gray-700 p-5 space-y-4">
          <h2 className="text-lg font-semibold">{editingId ? 'Edit Opening' : 'Add Opening'}</h2>
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 outline-none"
              placeholder="e.g. Italian Game"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Moves</label>
            <textarea
              value={moves}
              onChange={(e) => setMoves(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 outline-none resize-none font-mono text-sm"
              rows={3}
              placeholder="e4 e5 Nf3 Nc6 Bc4"
            />
            <p className="text-xs text-gray-500 mt-1">
              Paste SAN moves from the starting position. Move numbers and commas are ignored.
            </p>
          </div>
          <div className="flex gap-3 justify-end">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-colors font-medium"
            >
              {editingId ? 'Save' : 'Add'}
            </button>
          </div>
        </form>

        <div className="bg-gray-800 rounded-xl border border-gray-700 p-5 space-y-3">
          <h2 className="text-lg font-semibold">Bulk Add</h2>
          <p className="text-sm text-gray-400">One opening per line, using <span className="font-mono">Name | moves</span>.</p>
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-indigo-500 outline-none resize-none font-mono text-sm"
            rows={7}
            placeholder={'Italian Game | e4 e5 Nf3 Nc6 Bc4\nSicilian Defence | e4 c5 Nf3 d6 d4'}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleBulkAdd}
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-colors font-medium"
            >
              Add All
            </button>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">Saved Openings</h2>
        {openings.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-gray-800 rounded-xl border border-gray-700">
            <p className="text-lg mb-1">No quiz openings yet</p>
            <p className="text-sm">Add one above or import several at once.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {openings.map((opening) => (
              <div
                key={opening.id}
                className="bg-gray-800 rounded-xl border border-gray-700 p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <h3 className="font-semibold">{opening.name}</h3>
                  <p className="text-sm text-gray-400 font-mono break-words mt-1">{formatMoves(opening.moves)}</p>
                  <p className="text-xs text-gray-600 mt-2">
                    {opening.moves.length} {opening.moves.length === 1 ? 'ply' : 'plies'}
                  </p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => startEdit(opening)}
                    className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleteId(opening.id)}
                    className="px-2 py-1 text-xs bg-gray-700 hover:bg-red-600 rounded transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <p className="mb-4">Delete this opening? This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
