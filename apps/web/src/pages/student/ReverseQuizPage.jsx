import { useEffect, useState } from 'react';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ReverseQuizPage() {
  const { user } = useAuth();
  const [concepts, setConcepts] = useState([]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    givenAnswer: 'Binary Search',
    conceptId: '',
    createdPrompt: '',
    optionsText: 'Binary Search, Linear Search, Bubble Sort, Quick Sort',
  });
  const [message, setMessage] = useState('');

  async function load() {
    const [cRes, rRes] = await Promise.all([
      apiClient.get('/concepts'),
      apiClient.get('/reverse-quiz'),
    ]);
    const list = cRes.data.concepts || [];
    setConcepts(list);
    if (list[0] && !form.conceptId) {
      setForm((f) => ({ ...f, conceptId: list[0].id }));
    }
    setItems(rRes.data.reverseQuestions || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    const options = form.optionsText.split(',').map((s) => s.trim()).filter(Boolean);
    await apiClient.post('/reverse-quiz', {
      givenAnswer: form.givenAnswer,
      conceptId: form.conceptId,
      createdPrompt: form.createdPrompt,
      options,
    });
    setForm((f) => ({ ...f, createdPrompt: '' }));
    setMessage('Reverse quiz question submitted for teacher review!');
    load();
  }

  async function handleReview(id, status) {
    await apiClient.patch(`/reverse-quiz/${id}/review`, {
      status,
      qualityScore: status === 'approved' ? 9 : 4,
      promoteToBank: status === 'approved',
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reverse Quiz Challenge</h1>
        <p className="text-sm text-slate-500">Given an answer, craft a high-quality question that tests deep understanding</p>
      </div>

      {user.role === 'student' && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          {message && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm">{message}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Given Target Answer</label>
              <input
                type="text"
                required
                value={form.givenAnswer}
                onChange={(e) => setForm({ ...form, givenAnswer: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Concept</label>
              <select
                value={form.conceptId}
                onChange={(e) => setForm({ ...form, conceptId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
              >
                {concepts.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Your Question Prompt</label>
            <textarea
              rows={3}
              required
              placeholder="Write a scenario or question whose correct answer is the target above..."
              value={form.createdPrompt}
              onChange={(e) => setForm({ ...form, createdPrompt: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Options (comma-separated, include the given answer)</label>
            <input
              type="text"
              required
              value={form.optionsText}
              onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <button className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
            Submit Reverse Question
          </button>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="font-bold text-slate-900">Submissions ({items.length})</h2>
        {items.map((item) => (
          <div key={item._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs mb-1">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold capitalize">{item.status.replace('_', ' ')}</span>
                <span className="text-slate-500">Answer: <strong>{item.givenAnswer}</strong></span>
                <span className="text-slate-400">• {item.studentId?.name}</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">{item.createdPrompt}</p>
            </div>
            {(user.role === 'teacher' || user.role === 'admin') && item.status === 'pending_review' && (
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleReview(item._id, 'approved')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Approve & Add to Bank
                </button>
                <button
                  onClick={() => handleReview(item._id, 'rejected')}
                  className="px-3.5 py-2 rounded-xl bg-rose-100 text-rose-700 text-xs font-semibold"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
