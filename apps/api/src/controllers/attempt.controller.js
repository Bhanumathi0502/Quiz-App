const { classifyConfidenceQuadrant } = require('@quizmaster/shared');
const QuizAttempt = require('../models/QuizAttempt');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const User = require('../models/User');
const { sanitizeQuestionForStudent } = require('./quiz.controller');
const { updateAbility, selectNextAdaptiveQuestion } = require('../services/adaptive.service');
const { scoreExplanationRubric } = require('../services/knowledgeGap.service');
const { recordAttemptForRetentionAndMistakes } = require('../services/retention.service');
const { analyzeAntiGuessing } = require('../services/antiGuessing.service');
const { recomputeQuestionQuality } = require('../services/quality.service');
const { syncUserPassport } = require('../services/passport.service');

function checkObjectiveAnswer(question, selectedAnswer = '') {
  if (question.type === 'coding') return false;
  return (
    String(selectedAnswer).trim().toLowerCase() ===
    String(question.correctAnswer).trim().toLowerCase()
  );
}

async function submitAnswer(req, res, next) {
  try {
    const attempt = await QuizAttempt.findById(req.params.id);
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });
    if (attempt.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ message: 'Quiz attempt already submitted' });
    }

    const { questionId, selectedAnswer, explanationText, confidenceLevel, timeSpentMs, isCorrectOverride } =
      req.body;

    const [quiz, question] = await Promise.all([
      Quiz.findById(attempt.quizId).populate('questionIds'),
      Question.findById(questionId),
    ]);
    if (!quiz || !question) {
      return res.status(404).json({ message: 'Quiz or question not found' });
    }

    const isCorrect =
      question.type === 'coding' && typeof isCorrectOverride === 'boolean'
        ? isCorrectOverride
        : checkObjectiveAnswer(question, selectedAnswer);

    const confidenceQuadrant = classifyConfidenceQuadrant(isCorrect, confidenceLevel || 3);
    const explanationScore = explanationText
      ? scoreExplanationRubric(explanationText, question.rubricKeywords)
      : 0;
    const needsTeacherReview =
      Boolean(explanationText && explanationText.trim().length > 0) ||
      question.type === 'short_text' ||
      question.type === 'scenario' ||
      quiz.mode === 'blind';

    const existingIdx = attempt.answers.findIndex(
      (a) => a.questionId.toString() === questionId
    );
    const entry = {
      questionId: question._id,
      selectedAnswer: selectedAnswer || '',
      explanationText: explanationText || '',
      explanationScore,
      confidenceLevel: confidenceLevel || 3,
      confidenceQuadrant,
      timeSpentMs: timeSpentMs || 0,
      difficultyAtTime: question.difficulty,
      isCorrect,
      needsTeacherReview,
    };

    if (existingIdx >= 0) {
      attempt.answers[existingIdx] = entry;
    } else {
      attempt.answers.push(entry);
    }

    let nextQuestion = null;
    if (quiz.mode === 'adaptive') {
      attempt.currentAbility = updateAbility(attempt.currentAbility, {
        isCorrect,
        confidenceLevel: confidenceLevel || 3,
        timeSpentMs: timeSpentMs || 0,
      });
      const answeredSet = new Set(attempt.answers.map((a) => a.questionId.toString()));
      const nextQ = selectNextAdaptiveQuestion(
        attempt.currentAbility,
        quiz.questionIds,
        answeredSet
      );
      if (nextQ) {
        nextQuestion = sanitizeQuestionForStudent(nextQ, req.user.preferredLang || 'en');
      }
    }

    await attempt.save();

    return res.status(200).json({
      saved: true,
      currentAbility: attempt.currentAbility,
      nextQuestion,
    });
  } catch (err) {
    return next(err);
  }
}

async function finalizeAttempt(req, res, next) {
  try {
    const attempt = await QuizAttempt.findById(req.params.id);
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });
    if (attempt.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(400).json({ message: 'Attempt already finalized' });
    }

    const quiz = await Quiz.findById(attempt.quizId).populate('questionIds');
    const questionMap = new Map();
    for (const q of quiz.questionIds) {
      questionMap.set(q._id.toString(), q);
    }

    const tabSwitchCount = Number(req.body.tabSwitchCount || 0);
    const score = attempt.answers.filter((a) => a.isCorrect).length;
    const maxScore = quiz.questionIds.length;
    const accuracyPercent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    const antiGuessingFlags = analyzeAntiGuessing({
      answers: attempt.answers,
      questionMap,
      tabSwitchCount,
    });

    attempt.score = score;
    attempt.maxScore = maxScore;
    attempt.accuracyPercent = accuracyPercent;
    attempt.tabSwitchCount = tabSwitchCount;
    attempt.antiGuessingFlags = antiGuessingFlags;
    attempt.submittedAt = new Date();
    attempt.status = attempt.answers.some((a) => a.needsTeacherReview) ? 'submitted' : 'graded';
    await attempt.save();

    // Award XP
    const earnedXp = score * 20 + 10;
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { xp: earnedXp },
    });

    const evaluatedForRetention = attempt.answers.map((a) => ({
      questionId: a.questionId,
      conceptId: questionMap.get(a.questionId.toString())?.conceptId,
      isCorrect: a.isCorrect,
      confidenceLevel: a.confidenceLevel,
    }));

    await recordAttemptForRetentionAndMistakes({
      studentId: req.user._id,
      attemptId: attempt._id,
      evaluatedAnswers: evaluatedForRetention,
    });

    await recomputeQuestionQuality(quiz.questionIds.map((q) => q._id));
    const { newlyEarned } = await syncUserPassport(req.user._id);

    return res.status(200).json({
      attemptId: attempt._id.toString(),
      score,
      maxScore,
      accuracyPercent,
      earnedXp,
      antiGuessingFlags,
      badgesEarned: newlyEarned,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAttemptResult(req, res, next) {
  try {
    const attempt = await QuizAttempt.findById(req.params.id)
      .populate('quizId', 'title mode')
      .populate('answers.questionId', 'prompt correctAnswer explanation difficulty conceptId');

    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    const isOwner = attempt.studentId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role === 'student') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    return res.status(200).json({ attempt });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitAnswer,
  finalizeAttempt,
  getAttemptResult,
};
