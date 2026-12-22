import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, XCircle } from 'lucide-react';
import apiClient from '../api/client';

export default function VerifyPassportPage() {
  const { hash } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get(`/passport/verify/${hash}`)
      .then((res) => setData(res.data))
      .catch(() => setError('Invalid or unverified credential hash.'));
  }, [hash]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4">
        {error ? (
          <>
            <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900">Verification Failed</h1>
            <p className="text-sm text-slate-500">{error}</p>
          </>
        ) : data ? (
          <>
            <ShieldCheck className="w-12 h-12 text-emerald-600 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900">Verified Learning Passport</h1>
            <p className="text-sm text-slate-600">
              Issued to <strong>{data.studentName}</strong>
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
              <div>Quizzes: <strong>{data.totalQuizzes}</strong></div>
              <div>Avg Accuracy: <strong>{data.avgAccuracy}%</strong></div>
            </div>
            <div className="text-xs text-slate-500">
              Badges Earned: {data.badges?.map((b) => b.title).join(', ') || 'None yet'}
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-500">Verifying credential...</div>
        )}
      </div>
    </div>
  );
}
