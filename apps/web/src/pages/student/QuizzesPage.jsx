import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Clock, Shield, Sparkles, Code2, Volume2 } from 'lucide-react';
import apiClient from '../../api/client';

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [modeFilter, setModeFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await apiClient.get('/quizzes');
        setQuizzes(res.data.quizzes || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered =
    modeFilter === 'all' ? quizzes : quizzes.filter((q) => q.mode === modeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available Quizzes</h1>
          <p className="text-sm text-slate-500">Standard, Adaptive, Blind, Scenario & Coding assessments</p>
        </div>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium"
        >
          <option value="all">All Modes</option>
          <option value="standard">Standard</option>
          <option value="adaptive">Adaptive</option>
          <option value="blind">Blind Mode</option>
          <option value="scenario">Scenario</option>
          <option value="coding">Coding Challenge</option>
        </select>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading quizzes...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No quizzes available yet. Teachers can create quizzes in the Quiz Builder.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((q) => (
            <div key={q._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 capitalize">
                    {q.mode.replace('_', ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5" /> {q.durationMinutes} min
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{q.title}</h2>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{q.description || 'No description'}</p>
                <div className="flex flex-wrap gap-2 mt-3 text-[11px] text-slate-600">
                  <span>{q.questionIds?.length || 0} Questions</span>
                  {q.mode === 'adaptive' && <span className="inline-flex items-center gap-1 text-amber-700"><Sparkles className="w-3 h-3" /> Adaptive</span>}
                  {q.mode === 'blind' && <span className="inline-flex items-center gap-1 text-emerald-700"><Shield className="w-3 h-3" /> Blind</span>}
                  {q.mode === 'coding' && <span className="inline-flex items-center gap-1 text-indigo-700"><Code2 className="w-3 h-3" /> Code</span>}
                  {q.voiceEnabled && <span className="inline-flex items-center gap-1 text-sky-700"><Volume2 className="w-3 h-3" /> Voice</span>}
                </div>
              </div>

              <Link
                to={`/quizzes/${q._id}/take`}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
              >
                <Play className="w-4 h-4" /> Start Quiz
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
