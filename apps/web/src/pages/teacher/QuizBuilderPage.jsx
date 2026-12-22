import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../api/client';

export default function QuizBuilderPage() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    mode: 'adaptive',
    durationMinutes: 15,
    allowConfidence: true,
    allowExplainAnswer: true,
    voiceEnabled: true,
  });

  useEffect(() => {
    apiClient.get('/questions').then((res) => setQuestions(res.data.questions || []));
  }, []);

  function toggleQuestion(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (selectedIds.length === 0) return alert('Select at least one question.');
    await apiClient.post('/quizzes', {
      ...form,
      durationMinutes: Number(form.durationMinutes),
      questionIds: selectedIds,
      isPublished: true,
    });
    navigate('/quizzes');
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quiz Builder</h1>
        <p className="text-sm text-slate-500">Configure assessment mode, adaptive rules, and select questions</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Quiz Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Data Structures Adaptive Assessment"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Quiz Mode</label>
            <select
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
            >
              <option value="standard">Standard</option>
              <option value="adaptive">Adaptive Difficulty Engine</option>
              <option value="blind">Blind Quiz Mode (Anonymous Grading)</option>
              <option value="live_battle">Live Quiz Battle</option>
              <option value="scenario">Real-World Scenario</option>
              <option value="coding">Coding Challenge</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (minutes)</label>
            <input
              type="number"
              min="1"
              max="180"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.allowConfidence} onChange={(e) => setForm({ ...form, allowConfidence: e.target.checked })} />
            Confidence-Based Assessment
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.allowExplainAnswer} onChange={(e) => setForm({ ...form, allowExplainAnswer: e.target.checked })} />
            Explain Your Answer Mode
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={form.voiceEnabled} onChange={(e) => setForm({ ...form, voiceEnabled: e.target.checked })} />
            Voice TTS/STT Enabled
          </label>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600">
            Select Questions ({selectedIds.length} selected)
          </label>
          <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
            {questions.map((q) => (
              <label key={q._id} className="flex items-start gap-3 p-3 hover:bg-slate-50 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(q._id)}
                  onChange={() => toggleQuestion(q._id)}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-slate-900">{q.prompt}</div>
                  <div className="text-xs text-slate-500">
                    {q.type.toUpperCase()} • Diff {q.difficulty}/5 • {q.conceptId?.name}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <button className="px-6 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          Publish Quiz
        </button>
      </form>
    </div>
  );
}
