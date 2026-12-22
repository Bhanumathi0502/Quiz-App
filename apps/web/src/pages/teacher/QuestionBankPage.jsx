import { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, Sparkles } from 'lucide-react';
import apiClient from '../../api/client';

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState([]);
  const [concepts, setConcepts] = useState([]);
  const [dnaMatches, setDnaMatches] = useState([]);
  const [form, setForm] = useState({
    type: 'mcq',
    prompt: '',
    optionsText: '',
    correctAnswer: '',
    difficulty: 3,
    conceptId: '',
    rubricKeywordsText: '',
    codeLanguage: 'javascript',
    codeTemplate: 'function solve(input) {\n  return input;\n}',
  });

  async function load() {
    const [qRes, cRes] = await Promise.all([
      apiClient.get('/questions'),
      apiClient.get('/concepts'),
    ]);
    setQuestions(qRes.data.questions || []);
    const cList = cRes.data.concepts || [];
    setConcepts(cList);
    if (cList[0] && !form.conceptId) {
      setForm((f) => ({ ...f, conceptId: cList[0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function checkDna(promptText) {
    if (promptText.trim().length < 10) {
      setDnaMatches([]);
      return;
    }
    const res = await apiClient.post('/questions/check-dna', {
      prompt: promptText,
      conceptId: form.conceptId || undefined,
    });
    setDnaMatches(res.data.matches || []);
  }

  async function handleCreate(e) {
    e.preventDefault();
    const options =
      form.type === 'mcq' || form.type === 'scenario'
        ? form.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
        : form.type === 'true_false'
        ? ['True', 'False']
        : [];

    const rubricKeywords = form.rubricKeywordsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await apiClient.post('/questions', {
      type: form.type,
      prompt: form.prompt,
      options,
      correctAnswer: form.correctAnswer,
      difficulty: Number(form.difficulty),
      conceptId: form.conceptId,
      rubricKeywords,
      codeLanguage: form.type === 'coding' ? form.codeLanguage : '',
      codeTemplate: form.type === 'coding' ? form.codeTemplate : '',
      testCases:
        form.type === 'coding'
          ? [{ input: '5', expectedOutput: '5', isHidden: false }]
          : [],
    });

    setForm((f) => ({ ...f, prompt: '', optionsText: '', correctAnswer: '', rubricKeywordsText: '' }));
    setDnaMatches([]);
    load();
  }

  async function handleDelete(id) {
    await apiClient.delete(`/questions/${id}`);
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Advanced Question Bank</h1>
        <p className="text-sm text-slate-500">Create questions with real-time Question DNA duplicate detection</p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="true_false">True / False</option>
              <option value="short_text">Short Text</option>
              <option value="scenario">Real-World Scenario</option>
              <option value="coding">Coding Challenge</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Concept</label>
            <select
              required
              value={form.conceptId}
              onChange={(e) => setForm({ ...form, conceptId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {concepts.length === 0 && <option value="">Create a concept first in Knowledge Map</option>}
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Difficulty (1–5)</label>
            <input
              type="number"
              min="1"
              max="5"
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Question Prompt</label>
          <textarea
            rows={2}
            required
            value={form.prompt}
            onChange={(e) => {
              setForm({ ...form, prompt: e.target.value });
              checkDna(e.target.value);
            }}
            placeholder="Enter question prompt..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          {dnaMatches.length > 0 && (
            <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Question DNA Alert: Similar question(s) detected
              </div>
              {dnaMatches.map((m) => (
                <div key={m.questionId}>
                  • {Math.round(m.similarity * 100)}% match: "{m.prompt}"
                </div>
              ))}
            </div>
          )}
        </div>

        {(form.type === 'mcq' || form.type === 'scenario') && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Options (comma-separated)</label>
            <input
              type="text"
              required
              placeholder="Option A, Option B, Option C, Option D"
              value={form.optionsText}
              onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Correct Answer</label>
            <input
              type="text"
              required
              value={form.correctAnswer}
              onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Rubric Keywords (for Explain Mode)</label>
            <input
              type="text"
              placeholder="e.g. complexity, logarithmic, divide"
              value={form.rubricKeywordsText}
              onChange={(e) => setForm({ ...form, rubricKeywordsText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <button
          disabled={!form.conceptId}
          className="px-5 py-2.5 rounded-xl bg-brand-600 disabled:opacity-50 text-white text-sm font-semibold"
        >
          Save Question
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="font-bold text-slate-900">Questions ({questions.length})</h2>
        {questions.map((q) => (
          <div key={q._id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-semibold uppercase">{q.type}</span>
                <span className="text-slate-500">Difficulty {q.difficulty}/5</span>
                <span className="text-slate-500">• {q.conceptId?.name}</span>
                {q.qualityStats?.flagged && (
                  <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" /> {q.qualityStats.flagReason}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-900">{q.prompt}</p>
            </div>
            <button onClick={() => handleDelete(q._id)} className="p-2 text-slate-400 hover:text-rose-600">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
