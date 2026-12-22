import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Swords, Trophy } from 'lucide-react';
import apiClient, { getAccessToken } from '../api/client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export default function LiveBattlePage() {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [activeCode, setActiveCode] = useState('');
  const [status, setStatus] = useState('idle');
  const [participants, setParticipants] = useState([]);
  const [question, setQuestion] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [answered, setAnswered] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (user.role === 'teacher' || user.role === 'admin') {
      apiClient.get('/quizzes').then((res) => {
        const list = res.data.quizzes || [];
        setQuizzes(list);
        if (list[0]) setSelectedQuizId(list[0]._id);
      });
    }
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [user.role]);

  function connectAndJoin(code) {
    const socket = io(SOCKET_URL, {
      auth: { token: getAccessToken() },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('live:join', { joinCode: code });
      setActiveCode(code);
      setStatus('waiting');
    });
    socket.on('live:lobby_update', (data) => {
      setParticipants(data.participants || []);
    });
    socket.on('live:question', (data) => {
      setStatus('active');
      setQuestion(data.question);
      setAnswered(false);
    });
    socket.on('live:leaderboard', (data) => {
      setLeaderboard(data.leaderboard || []);
    });
    socket.on('live:ended', (data) => {
      setStatus('ended');
      setLeaderboard(data.leaderboard || []);
    });
  }

  async function handleHost() {
    const res = await apiClient.post('/live/sessions', { quizId: selectedQuizId });
    connectAndJoin(res.data.session.joinCode);
  }

  function handleJoin(e) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    connectAndJoin(joinCode.trim().toUpperCase());
  }

  function handleNextQuestion() {
    socketRef.current?.emit('live:next_question', { joinCode: activeCode });
  }

  function handleAnswer(opt) {
    if (answered || !question) return;
    setAnswered(true);
    socketRef.current?.emit('live:answer', {
      joinCode: activeCode,
      questionId: question.id,
      selectedAnswer: opt,
    });
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Swords className="w-7 h-7 text-brand-600" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Quiz Battle</h1>
          <p className="text-sm text-slate-500">Real-time multiplayer competition across Web & Android</p>
        </div>
      </div>

      {status === 'idle' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(user.role === 'teacher' || user.role === 'admin') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Host a Live Battle</h2>
              <select
                value={selectedQuizId}
                onChange={(e) => setSelectedQuizId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                {quizzes.map((q) => (
                  <option key={q._id} value={q._id}>{q.title}</option>
                ))}
              </select>
              <button onClick={handleHost} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                Create Live Room
              </button>
            </div>
          )}

          <form onSubmit={handleJoin} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-bold text-slate-900">Join with Room Code</h2>
            <input
              type="text"
              placeholder="e.g. A1B2C3"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase tracking-widest font-bold"
            />
            <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
              Join Battle
            </button>
          </form>
        </div>
      )}

      {status !== 'idle' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500">Room Code:</span>
              <div className="text-2xl font-extrabold tracking-widest text-brand-600">{activeCode}</div>
            </div>
            {(user.role === 'teacher' || user.role === 'admin') && status !== 'ended' && (
              <button
                onClick={handleNextQuestion}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                {status === 'waiting' ? 'Start Battle' : 'Next Question'}
              </button>
            )}
          </div>

          {status === 'waiting' && (
            <div>
              <div className="text-sm font-semibold text-slate-700 mb-2">
                Lobby ({participants.length} players joined)
              </div>
              <div className="flex flex-wrap gap-2">
                {participants.map((p, i) => (
                  <span key={i} className="px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold">
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {status === 'active' && question && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">{question.prompt}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {question.options?.map((opt) => (
                  <button
                    key={opt}
                    disabled={answered}
                    onClick={() => handleAnswer(opt)}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-brand-600 hover:bg-brand-50 text-left text-sm font-semibold disabled:opacity-60"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {leaderboard.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" /> Live Leaderboard
              </h3>
              <div className="space-y-2">
                {leaderboard.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 text-sm">
                    <span className="font-semibold">#{idx + 1} {p.name}</span>
                    <span className="font-bold text-brand-700">{p.score} pts</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
