import { useEffect, useState } from 'react';
import { Award, ShieldCheck, Copy, Check } from 'lucide-react';
import apiClient from '../../api/client';

export default function PassportPage() {
  const [passport, setPassport] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiClient.get('/passport/me').then((res) => setPassport(res.data.passport));
  }, []);

  function copyVerifyLink() {
    if (!passport) return;
    const url = `${window.location.origin}/verify/${passport.credentialHash}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!passport) return <div className="text-sm text-slate-500">Loading Digital Learning Passport...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-gradient-to-br from-indigo-700 via-brand-600 to-violet-700 text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full mb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-300" /> Verified Digital Learning Passport
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{passport.studentName}</h1>
            <p className="text-indigo-100 text-sm">{passport.studentEmail}</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-indigo-200">Total XP</div>
            <div className="text-2xl font-extrabold">{passport.xp}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/20 text-center">
          <div>
            <div className="text-xs text-indigo-200">Quizzes</div>
            <div className="text-xl font-bold">{passport.totalQuizzes}</div>
          </div>
          <div>
            <div className="text-xs text-indigo-200">Avg Accuracy</div>
            <div className="text-xl font-bold">{passport.avgAccuracy}%</div>
          </div>
          <div>
            <div className="text-xs text-indigo-200">Live Wins</div>
            <div className="text-xl font-bold">{passport.liveWins}</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/20 rounded-xl p-3">
          <div className="text-xs font-mono truncate">
            Credential Hash: {passport.credentialHash}
          </div>
          <button
            onClick={copyVerifyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-brand-700 text-xs font-semibold shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Link' : 'Copy Verify Link'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" /> Earned Achievements ({passport.badges?.length || 0})
        </h2>
        {(passport.badges || []).length === 0 ? (
          <p className="text-sm text-slate-500">Complete quizzes, 30-day reviews, and live battles to unlock badges.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {passport.badges.map((b) => (
              <div key={b.badgeId} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-slate-900 text-sm">{b.title}</div>
                <div className="text-xs text-slate-600 mt-1">{b.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
