import { useEffect, useState } from 'react';
import { RotateCcw, CheckCircle2 } from 'lucide-react';
import apiClient from '../../api/client';

export default function RetentionMistakesPage() {
  const [dueItems, setDueItems] = useState([]);
  const [mistakes, setMistakes] = useState([]);
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState({});

  async function loadAll() {
    const [retRes, misRes] = await Promise.all([
      apiClient.get('/retention/due'),
      apiClient.get('/mistakes/practice'),
    ]);
    setDueItems(retRes.data.dueItems || []);
    setMistakes(misRes.data.mistakes || []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleRetentionSubmit(id) {
    const selectedAnswer = answers[`ret_${id}`];
    if (!selectedAnswer) return;
    const res = await apiClient.post(`/retention/${id}/complete`, { selectedAnswer });
    setFeedback((f) => ({
      ...f,
      [`ret_${id}`]: res.data.isCorrect
        ? `Correct! Next revision in ${res.data.intervalDay} day(s).`
        : `Incorrect (Answer: ${res.data.correctAnswer}). Reset to Day 1.`,
    }));
    loadAll();
  }

  async function handleMistakeSubmit(id) {
    const selectedAnswer = answers[`mis_${id}`];
    if (!selectedAnswer) return;
    const res = await apiClient.post(`/mistakes/${id}/practice`, { selectedAnswer });
    setFeedback((f) => ({
      ...f,
      [`mis_${id}`]: res.data.mastered
        ? 'Mastered! (3 consecutive correct)'
        : res.data.isCorrect
        ? `Correct! Streak: ${res.data.consecutiveCorrect}/3`
        : `Incorrect (Answer: ${res.data.correctAnswer}). Keep practicing!`,
    }));
    loadAll();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Memory Retention & Mistake-to-Mastery</h1>
        <p className="text-sm text-slate-500">Spaced repetition (1, 3, 7, 30 days) and targeted mistake practice</p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <RotateCcw className="w-5 h-5 text-brand-600" /> Retention Schedule ({dueItems.length})
        </h2>
        {dueItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
            No pending retention reviews yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dueItems.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-brand-600">Day {item.intervalDay} Review</span>
                  <span className="text-slate-500">{item.concept?.name}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{item.question?.prompt}</p>
                {item.question?.options?.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setAnswers((a) => ({ ...a, [`ret_${item.id}`]: opt }))}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs ${
                      answers[`ret_${item.id}`] === opt
                        ? 'border-brand-600 bg-brand-50 text-brand-700 font-semibold'
                        : 'border-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                <button
                  onClick={() => handleRetentionSubmit(item.id)}
                  className="w-full py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                >
                  Check Review Answer
                </button>
                {feedback[`ret_${item.id}`] && (
                  <div className="text-xs font-medium text-emerald-700">{feedback[`ret_${item.id}`]}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Mistake-to-Mastery ({mistakes.length})
        </h2>
        {mistakes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
            No active mistakes to master. Great work!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mistakes.map((m) => (
              <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-rose-600">Mistakes: {m.mistakeCount}</span>
                  <span className="text-emerald-700 font-semibold">Mastery: {m.consecutiveCorrect}/3</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{m.question?.prompt}</p>
                {m.question?.options?.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setAnswers((a) => ({ ...a, [`mis_${m.id}`]: opt }))}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs ${
                      answers[`mis_${m.id}`] === opt
                        ? 'border-brand-600 bg-brand-50 text-brand-700 font-semibold'
                        : 'border-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                <button
                  onClick={() => handleMistakeSubmit(m.id)}
                  className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Practice Again
                </button>
                {feedback[`mis_${m.id}`] && (
                  <div className="text-xs font-medium text-brand-700">{feedback[`mis_${m.id}`]}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
