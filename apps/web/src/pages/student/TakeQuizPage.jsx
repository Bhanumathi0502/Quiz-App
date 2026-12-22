import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Volume2, Mic, Play, CheckCircle2, Award, AlertTriangle } from 'lucide-react';
import apiClient from '../../api/client';
import { useI18n } from '../../context/I18nContext';

export default function TakeQuizPage() {
  const { id } = useParams();
  const { lang } = useI18n();
  const [quiz, setQuiz] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [explanationText, setExplanationText] = useState('');
  const [confidenceLevel, setConfidenceLevel] = useState(3);
  const [codeSource, setCodeSource] = useState('');
  const [codeResult, setCodeResult] = useState(null);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [finalResult, setFinalResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const questionStartRef = useRef(Date.now());

  useEffect(() => {
    const onVisChange = () => {
      if (document.hidden && !finalResult) {
        setTabSwitches((c) => c + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [finalResult]);

  useEffect(() => {
    async function start() {
      try {
        const res = await apiClient.get(`/quizzes/${id}/start?lang=${lang}`);
        setAttemptId(res.data.attemptId);
        setQuiz(res.data.quiz);
        setQuestions(res.data.questions || []);
        if (res.data.questions?.[0]?.codeTemplate) {
          setCodeSource(res.data.questions[0].codeTemplate);
        }
        questionStartRef.current = Date.now();
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to start quiz');
      } finally {
        setLoading(false);
      }
    }
    start();
  }, [id, lang]);

  const currentQ = questions[currentIndex];

  function speakQuestion() {
    if (!currentQ || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(currentQ.prompt);
    window.speechSynthesis.speak(utter);
  }

  function listenVoiceAnswer() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return alert('Speech recognition is supported in Chrome/Edge browsers.');
    const rec = new SpeechRec();
    rec.lang = lang === 'kn' ? 'kn-IN' : lang === 'hi' ? 'hi-IN' : 'en-US';
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      if (currentQ.type === 'short_text') {
        setSelectedAnswer(transcript);
      } else {
        setExplanationText((prev) => `${prev} ${transcript}`.trim());
      }
    };
    rec.start();
  }

  async function handleRunCode() {
    if (!currentQ) return;
    const res = await apiClient.post('/coding/execute', {
      questionId: currentQ.id,
      language: currentQ.codeLanguage || 'javascript',
      sourceCode: codeSource,
      attemptId,
    });
    setCodeResult(res.data);
  }

  async function handleNextOrSubmit() {
    if (!currentQ) return;
    const timeSpentMs = Date.now() - questionStartRef.current;

    const answerRes = await apiClient.post(`/attempts/${attemptId}/answer`, {
      questionId: currentQ.id,
      selectedAnswer: currentQ.type === 'coding' ? codeSource : selectedAnswer,
      explanationText,
      confidenceLevel,
      timeSpentMs,
      isCorrectOverride:
        currentQ.type === 'coding' && codeResult
          ? codeResult.passedTests === codeResult.totalTests && codeResult.totalTests > 0
          : undefined,
    });

    setSelectedAnswer('');
    setExplanationText('');
    setConfidenceLevel(3);
    setCodeResult(null);
    questionStartRef.current = Date.now();

    if (quiz.mode === 'adaptive') {
      if (answerRes.data.nextQuestion) {
        const nextQ = answerRes.data.nextQuestion;
        setQuestions((prev) => [...prev, nextQ]);
        setCurrentIndex((i) => i + 1);
        if (nextQ.codeTemplate) setCodeSource(nextQ.codeTemplate);
        return;
      }
    } else if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      if (questions[nextIdx]?.codeTemplate) setCodeSource(questions[nextIdx].codeTemplate);
      return;
    }

    const finRes = await apiClient.post(`/attempts/${attemptId}/submit`, {
      tabSwitchCount: tabSwitches,
    });
    setFinalResult(finRes.data);
  }

  if (loading) return <div className="text-sm text-slate-500">Preparing assessment...</div>;
  if (error) return <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>;

  if (finalResult) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Assessment Completed!</h1>
            <p className="text-sm text-slate-500">{quiz.title}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-4 rounded-xl bg-slate-50">
            <div className="text-xs text-slate-500">Score</div>
            <div className="text-2xl font-bold text-slate-900">{finalResult.score}/{finalResult.maxScore}</div>
          </div>
          <div className="p-4 rounded-xl bg-brand-50">
            <div className="text-xs text-brand-700">Accuracy</div>
            <div className="text-2xl font-bold text-brand-700">{finalResult.accuracyPercent}%</div>
          </div>
          <div className="p-4 rounded-xl bg-amber-50">
            <div className="text-xs text-amber-700">XP Earned</div>
            <div className="text-2xl font-bold text-amber-700">+{finalResult.earnedXp}</div>
          </div>
        </div>

        {finalResult.badgesEarned?.length > 0 && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-2 font-semibold text-emerald-800 text-sm mb-1">
              <Award className="w-4 h-4" /> New Badge(s) Earned!
            </div>
            {finalResult.badgesEarned.map((b) => (
              <div key={b.badgeId} className="text-xs text-emerald-700">{b.title} — {b.description}</div>
            ))}
          </div>
        )}

        {finalResult.antiGuessingFlags?.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <div className="flex items-center gap-1.5 font-semibold mb-1">
              <AlertTriangle className="w-4 h-4" /> Anti-Guessing Review Flags
            </div>
            {finalResult.antiGuessingFlags.map((f, i) => <div key={i}>• {f}</div>)}
          </div>
        )}

        <div className="flex gap-3">
          <Link to="/quizzes" className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
            Back to Quizzes
          </Link>
          <Link to="/analytics" className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold">
            View Analytics
          </Link>
        </div>
      </div>
    );
  }

  if (!currentQ) return <div className="text-sm text-slate-500">No questions found.</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-slate-900">{quiz.title}</h1>
          <div className="text-xs text-slate-500 capitalize">
            Mode: {quiz.mode} • Question {currentIndex + 1} of {quiz.totalQuestions} • Difficulty {currentQ.difficulty}/5
          </div>
        </div>
        {quiz.voiceEnabled && (
          <div className="flex gap-2">
            <button onClick={speakQuestion} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200" title="Read Question Aloud">
              <Volume2 className="w-4 h-4 text-slate-700" />
            </button>
            <button onClick={listenVoiceAnswer} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200" title="Voice Input">
              <Mic className="w-4 h-4 text-slate-700" />
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <p className="text-base sm:text-lg font-semibold text-slate-900">{currentQ.prompt}</p>

        {currentQ.type === 'coding' ? (
          <div className="space-y-3">
            <textarea
              rows={8}
              value={codeSource}
              onChange={(e) => setCodeSource(e.target.value)}
              placeholder="Write function solve(input) { ... }"
              className="w-full font-mono text-xs sm:text-sm rounded-xl border border-slate-300 bg-slate-900 text-emerald-300 p-4"
            />
            <button
              type="button"
              onClick={handleRunCode}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" /> Run Test Cases
            </button>
            {codeResult && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="font-semibold">
                  Passed {codeResult.passedTests}/{codeResult.totalTests} tests ({codeResult.executionTimeMs}ms)
                </div>
                {codeResult.stderr && <div className="text-rose-600">{codeResult.stderr}</div>}
              </div>
            )}
          </div>
        ) : currentQ.options?.length > 0 ? (
          <div className="space-y-2.5">
            {currentQ.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setSelectedAnswer(opt)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition ${
                  selectedAnswer === opt
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <input
            type="text"
            value={selectedAnswer}
            onChange={(e) => setSelectedAnswer(e.target.value)}
            placeholder="Type your answer..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
        )}

        {quiz.allowConfidence && (
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Confidence Level: {confidenceLevel}/5
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setConfidenceLevel(lvl)}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold border ${
                    confidenceLevel === lvl
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        )}

        {quiz.allowExplainAnswer && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Explain Your Answer (Optional)
            </label>
            <textarea
              rows={2}
              value={explanationText}
              onChange={(e) => setExplanationText(e.target.value)}
              placeholder="Briefly justify why you chose this answer..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleNextOrSubmit}
            className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            {quiz.mode !== 'adaptive' && currentIndex + 1 === questions.length
              ? 'Submit Quiz'
              : 'Save & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
