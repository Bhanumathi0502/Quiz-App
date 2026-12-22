import { useEffect, useState } from 'react';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function KnowledgeMapPage() {
  const { user } = useAuth();
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [form, setForm] = useState({ name: '', subject: '', description: '' });

  async function load() {
    const res = await apiClient.get('/concepts');
    setNodes(res.data.nodes || []);
    setEdges(res.data.edges || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    await apiClient.post('/concepts', form);
    setForm({ name: '', subject: '', description: '' });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Concept Connection & Knowledge Map</h1>
        <p className="text-sm text-slate-500">Explore learning topics and prerequisite relationships</p>
      </div>

      {(user.role === 'teacher' || user.role === 'admin') && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Concept Name (e.g. Recursion)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Subject (e.g. Algorithms)"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Short description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button className="rounded-xl bg-brand-600 text-white text-sm font-semibold py-2">
            + Add Concept
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {nodes.map((node) => (
          <div key={node.id} className="bg-white rounded-2xl border border-slate-200 p-5">
            <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-full">
              {node.subject}
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-2">{node.name}</h2>
            <p className="text-xs text-slate-500 mt-1">{node.description || 'Core learning concept'}</p>
            {node.prerequisites?.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                Prerequisites: {node.prerequisites.map((p) => p.name).join(', ')}
              </div>
            )}
          </div>
        ))}
      </div>

      {edges.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-600">
          <strong>Prerequisite Connections:</strong> {edges.length} directed concept link(s) active.
        </div>
      )}
    </div>
  );
}
