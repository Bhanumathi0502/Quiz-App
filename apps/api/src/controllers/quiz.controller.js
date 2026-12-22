const crypto = require('crypto');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { ADAPTIVE_CONFIG } = require('@quizmaster/shared');
const { selectNextAdaptiveQuestion } = require('../services/adaptive.service');

function sanitizeQuestionForStudent(q, lang = 'en') {
  const translated = q.translations?.get ? q.translations.get(lang) : q.translations?.[lang];
  return {
    id: q._id.toString(),
    type: q.type,
    prompt: translated?.prompt || q.prompt,
    options: translated?.options?.length ? translated.options : q.options,
    difficulty: q.difficulty,
    conceptId: q.conceptId,
    codeLanguage: q.codeLanguage,
    codeTemplate: q.codeTemplate,
    testCases: (q.testCases || []).filter((tc) => !tc.isHidden),
  };
}

async function createQuiz(req, res, next) {
  try {
    const quiz = await Quiz.create({
      ...req.body,
      creatorId: req.user._id,
    });
    return res.status(201).json({ quiz });
  } catch (err) {
    return next(err);
  }
}

async function listQuizzes(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'student') {
      filter.isPublished = true;
    }
    if (req.query.mode) filter.mode = req.query.mode;

    const quizzes = await Quiz.find(filter)
      .populate('creatorId', 'name')
      .populate('conceptIds', 'name subject')
      .sort({ createdAt: -1 });

    return res.status(200).json({ quizzes });
  } catch (err) {
    return next(err);
  }
}

async function startQuizAttempt(req, res, next) {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('questionIds');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    if (!quiz.isPublished && req.user.role === 'student') {
      return res.status(403).json({ message: 'Quiz is not published yet' });
    }
    if (!quiz.questionIds || quiz.questionIds.length === 0) {
      return res.status(400).json({ message: 'Quiz has no questions' });
    }

    const aliasNum = crypto.randomInt(1000, 9999);
    const attempt = await QuizAttempt.create({
      quizId: quiz._id,
      studentId: req.user._id,
      anonymousAlias: quiz.mode === 'blind' ? `Candidate-${aliasNum}` : '',
      currentAbility: ADAPTIVE_CONFIG.INITIAL_ABILITY,
      maxScore: quiz.questionIds.length,
    });

    const lang = req.query.lang || req.user.preferredLang || 'en';
    let questionsToSend;
    if (quiz.mode === 'adaptive') {
      const firstQ = selectNextAdaptiveQuestion(
        ADAPTIVE_CONFIG.INITIAL_ABILITY,
        quiz.questionIds,
        new Set()
      );
      questionsToSend = firstQ ? [sanitizeQuestionForStudent(firstQ, lang)] : [];
    } else {
      questionsToSend = quiz.questionIds.map((q) => sanitizeQuestionForStudent(q, lang));
    }

    return res.status(200).json({
      attemptId: attempt._id.toString(),
      quiz: {
        id: quiz._id.toString(),
        title: quiz.title,
        description: quiz.description,
        mode: quiz.mode,
        durationMinutes: quiz.durationMinutes,
        totalQuestions: quiz.questionIds.length,
        allowConfidence: quiz.allowConfidence,
        allowExplainAnswer: quiz.allowExplainAnswer,
        voiceEnabled: quiz.voiceEnabled,
      },
      questions: questionsToSend,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  sanitizeQuestionForStudent,
  createQuiz,
  listQuizzes,
  startQuizAttempt,
};
