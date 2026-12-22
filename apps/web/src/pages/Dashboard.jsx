import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  TrendingUp,
  Users,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (user.role === 'student') {
          const res = await apiClient.get('/analytics/student/me');
          setData(res.data);
        } else if (user.role === 'teacher') {
          const res = await apiClient.get('/analytics/teacher/overview');
          setData(res.data);
        } else if (user.role === 'admin') {
          const res = await apiClient.get('/analytics/admin/overview');
          setData(res.data);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  if (loading) {
    return <div className="text-sm text-slate-500">Loading real-time dashboard...</div>;
  }

  if (user.role === 'student') {
    const s = data?.summary || {};
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user.name}</h1>
            <p className="text-sm text-slate-500">Your live adaptive learning & retention overview</p>
          </div>
          <Link
            to="/quizzes"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            Take a Quiz
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={TrendingUp} label="Average Accuracy" value={`${s.avgAccuracy || 0}%`} color="text-brand-600 bg-brand-50" />
          <StatCard icon={CheckCircle2} label="Quizzes Completed" value={s.totalAttempts || 0} color="text-emerald-600 bg-emerald-50" />
          <StatCard icon={Clock} label="Due Revisions" value={s.dueRetentionCount || 0} color="text-amber-600 bg-amber-50" />
          <StatCard icon={Flame} label="Total XP" value={s.xp || 0} color="text-violet-600 bg-violet-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900">Detected Knowledge Gaps</h2>
              <Link to="/analytics" className="text-xs font-semibold text-brand-600 hover:underline">
                View Analytics
              </Link>
            </div>
            {(data?.gaps || []).length === 0 ? (
              <p className="text-sm text-slate-500">No weak topics detected yet. Complete quizzes to analyze your mastery.</p>
            ) : (
              <div className="space-y-3">
                {data.gaps.slice(0, 5).map((g) => (
                  <div key={g.conceptId} className="flex items-center justify-between p-3 rounded-xl bg-rose-50/70 border border-rose-100">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{g.name}</div>
                      <div className="text-xs text-slate-500">{g.subject} • {g.misconceptions} misconceptions</div>
                    </div>
                    <span className="text-sm font-bold text-rose-700">{g.accuracy}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900">Quick Actions</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ActionTile to="/retention" title="Retention Revisions" desc={`${s.dueRetentionCount || 0} due • ${s.activeMistakesCount || 0} mistakes`} />
              <ActionTile to="/live" title="Live Quiz Battle" desc="Join a real-time room" />
              <ActionTile to="/reverse-quiz" title="Reverse Quiz" desc="Create question from answer" />
              <ActionTile to="/passport" title="Learning Passport" desc="View verified badges" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (user.role === 'teacher') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Teacher Command Center</h1>
            <p className="text-sm text-slate-500">Manage questions, quizzes, quality metrics & grading</p>
          </div>
          <div className="flex gap-2">
            <Link to="/teacher/questions" className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold">
              Question Bank
            </Link>
            <Link to="/teacher/quiz-builder" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              + New Quiz
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={BookOpen} label="My Quizzes" value={data?.totalQuizzes || 0} color="text-brand-600 bg-brand-50" />
          <StatCard icon={Users} label="Student Attempts" value={data?.totalAttempts || 0} color="text-emerald-600 bg-emerald-50" />
          <StatCard icon={AlertTriangle} label="Flagged Questions" value={data?.flaggedQuestions?.length || 0} color="text-amber-600 bg-amber-50" />
          <StatCard icon={Award} label="Anti-Guessing Alerts" value={data?.antiGuessingAlerts?.length || 0} color="text-rose-600 bg-rose-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3">Anti-Guessing Intelligence Alerts</h2>
            {(data?.antiGuessingAlerts || []).length === 0 ? (
              <p className="text-sm text-slate-500">No suspicious answering patterns detected.</p>
            ) : (
              <div className="space-y-3">
                {data.antiGuessingAlerts.map((a) => (
                  <div key={a.attemptId} className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-sm font-semibold text-slate-900">
                      {a.studentName} — {a.quizTitle}
                    </div>
                    <ul className="mt-1 list-disc list-inside text-xs text-amber-800">
                      {a.flags.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3">Question Quality Intelligence</h2>
            {(data?.flaggedQuestions || []).length === 0 ? (
              <p className="text-sm text-slate-500">No low-quality or ambiguous questions flagged yet (requires 10+ attempts per question).</p>
            ) : (
              <div className="space-y-3">
                {data.flaggedQuestions.map((q) => (
                  <div key={q._id} className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <div className="text-sm font-semibold text-slate-900 line-clamp-1">{q.prompt}</div>
                    <div className="text-xs text-rose-700 mt-1">{q.qualityStats?.flagReason}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Admin Dashboard
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin System Overview</h1>
        <p className="text-sm text-slate-500">Live platform metrics from MongoDB</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Users" value={data?.usersCount || 0} color="text-brand-600 bg-brand-50" />
        <StatCard icon={BookOpen} label="Total Quizzes" value={data?.quizzesCount || 0} color="text-emerald-600 bg-emerald-50" />
        <StatCard icon={CheckCircle2} label="Question Bank" value={data?.questionsCount || 0} color="text-amber-600 bg-amber-50" />
        <StatCard icon={TrendingUp} label="Global Accuracy" value={`${data?.avgAccuracy || 0}%`} color="text-violet-600 bg-violet-50" />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-5 flex items-center gap-4">
      <div className={`p-3.5 rounded-2xl ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</div>
        <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{value}</div>
      </div>
    </div>
  );
}

function ActionTile({ to, title, desc }) {
  return (
    <Link to={to} className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:border-brand-300 hover:bg-indigo-50/50 hover:shadow-sm transition-all">
      <div className="text-sm font-bold text-slate-900">{title}</div>
      <div className="text-xs text-slate-500 mt-1">{desc}</div>
    </Link>
  );
}
