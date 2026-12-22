import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import apiClient from '../../api/client';

export default function GradingQueuePage() {
  const [submissions, setSubmissions] = useState([]);

  async function load() {
    const res = await apiClient.get('/teacher/grading-queue');
    setSubmissions(res.data.submissions || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleGrade(attemptId, questionId, isCorrect) {
    await apiClient.patch(`/teacher/attempts/${attemptId}/grade`, {
      questionId,
      isCorrect,
      teacherScore: isCorrect ? 10 : 3,
      teacherFeedback: isCorrect ? 'Well explained!' : 'Review core concept.',
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Teacher Grading Queue</h1>
        <p className="text-sm text-slate-500">Review Explain-Your-Answer & Blind Mode submissions</p>
      </div>

      {submissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No pending submissions requiring manual review.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <div key={sub.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900">{sub.quizTitle}</h2>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    {sub.isBlind && <Shield className="w-3.5 h-3.5 text-emerald-600" />}
                    <span>{sub.studentDisplay}</span>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100">
                  Score: {sub.score}/{sub.maxScore}
                </span>
              </div>

              {sub.answers.map((ans) => (
                <div key={ans.questionId} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-sm font-semibold text-slate-900">{ans.prompt}</div>
                  <div className="text-xs text-slate-600">
                    <strong>Answer:</strong> {ans.selectedAnswer || '(none)'}
                  </div>
                  {ans.explanationText && (
                    <div className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                      <strong>Explanation:</strong> {ans.explanationText} (Auto-rubric: {Math.round(ans.explanationScore * 100)}%)
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleGrade(sub.id, ans.questionId, true)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Mark Correct
                    </button>
                    <button
                      onClick={() => handleGrade(sub.id, ans.questionId, false)}
                      className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 text-xs font-semibold"
                    >
                      Mark Incorrect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
