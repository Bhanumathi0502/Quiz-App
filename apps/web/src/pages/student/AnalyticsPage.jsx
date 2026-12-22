import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import apiClient from '../../api/client';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [selectedConcepts, setSelectedConcepts] = useState([]);
  const [simAccuracy, setSimAccuracy] = useState(90);
  const [simResult, setSimResult] = useState(null);

  useEffect(() => {
    apiClient.get('/analytics/student/me').then((res) => {
      setData(res.data);
      const gapIds = (res.data.gaps || []).map((g) => g.conceptId);
      setSelectedConcepts(gapIds);
    });
  }, []);

  async function runSimulation() {
    const res = await apiClient.post('/analytics/what-if', {
      targetConceptIds: selectedConcepts,
      simulatedAccuracy: Number(simAccuracy),
    });
    setSimResult(res.data);
  }

  if (!data) return <div className="text-sm text-slate-500">Loading analytics...</div>;

  const matrixData = [
    { name: 'Mastered', count: data.confidenceMatrix?.mastered || 0 },
    { name: 'Lucky Guess', count: data.confidenceMatrix?.lucky_guess || 0 },
    { name: 'Misconception', count: data.confidenceMatrix?.misconception || 0 },
    { name: 'Knowledge Gap', count: data.confidenceMatrix?.knowledge_gap || 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Performance Analytics & What-If Simulator</h1>
        <p className="text-sm text-slate-500">Live trends, confidence diagnostics, and mastery projections</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Accuracy Trend (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.accuracyTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="quizTitle" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy" stroke="#4f46e5" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Confidence-Accuracy Matrix</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={matrixData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* What-If Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">What-If Score Simulator</h2>
        <p className="text-xs text-slate-500">
          Select concepts to improve and simulate how your overall score changes based on real attempt history.
        </p>

        <div className="flex flex-wrap gap-2">
          {(data.conceptMastery || []).map((c) => {
            const active = selectedConcepts.includes(c.conceptId);
            return (
              <button
                key={c.conceptId}
                type="button"
                onClick={() =>
                  setSelectedConcepts((prev) =>
                    active ? prev.filter((id) => id !== c.conceptId) : [...prev, c.conceptId]
                  )
                }
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {c.name} ({c.accuracy}%)
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Accuracy on Selected Concepts: {simAccuracy}%
            </label>
            <input
              type="range"
              min="50"
              max="100"
              value={simAccuracy}
              onChange={(e) => setSimAccuracy(e.target.value)}
              className="w-full"
            />
          </div>
          <button
            onClick={runSimulation}
            className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
          >
            Simulate Impact
          </button>
        </div>

        {simResult && (
          <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 flex flex-wrap gap-6 text-sm">
            <div>Current Overall: <strong>{simResult.currentOverall}%</strong></div>
            <div>Projected Overall: <strong className="text-brand-700">{simResult.projectedOverall}%</strong></div>
            <div>Net Gain: <strong className="text-emerald-700">+{simResult.delta}%</strong></div>
          </div>
        )}
      </div>
    </div>
  );
}
