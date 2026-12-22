const QuizAttempt = require('../models/QuizAttempt');
const KnowledgeConcept = require('../models/KnowledgeConcept');
const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const RetentionSchedule = require('../models/RetentionSchedule');
const MistakeLog = require('../models/MistakeLog');
const { detectKnowledgeGaps } = require('../services/knowledgeGap.service');

async function getStudentAnalytics(req, res, next) {
  try {
    const [attempts, concepts, dueRetentionCount, activeMistakesCount] = await Promise.all([
      QuizAttempt.find({
        studentId: req.user._id,
        status: { $in: ['submitted', 'graded'] },
      })
        .populate('quizId', 'title mode')
        .populate('answers.questionId', 'conceptId difficulty')
        .sort({ submittedAt: 1 }),
      KnowledgeConcept.find({}),
      RetentionSchedule.countDocuments({
        studentId: req.user._id,
        status: { $in: ['pending', 'overdue'] },
        nextReviewAt: { $lte: new Date() },
      }),
      MistakeLog.countDocuments({
        studentId: req.user._id,
        mastered: false,
      }),
    ]);

    const accuracyTrend = attempts.map((a, idx) => ({
      index: idx + 1,
      quizTitle: a.quizId?.title || `Quiz ${idx + 1}`,
      accuracy: a.accuracyPercent,
      ability: a.currentAbility,
      date: a.submittedAt,
    }));

    const confidenceMatrix = {
      mastered: 0,
      lucky_guess: 0,
      misconception: 0,
      knowledge_gap: 0,
    };

    for (const att of attempts) {
      for (const ans of att.answers) {
        if (confidenceMatrix[ans.confidenceQuadrant] !== undefined) {
          confidenceMatrix[ans.confidenceQuadrant] += 1;
        }
      }
    }

    const { gaps, conceptMastery } = detectKnowledgeGaps(attempts, concepts);
    const avgAccuracy =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.accuracyPercent, 0) / attempts.length)
        : 0;

    return res.status(200).json({
      summary: {
        totalAttempts: attempts.length,
        avgAccuracy,
        dueRetentionCount,
        activeMistakesCount,
        xp: req.user.xp,
        streakDays: req.user.streakDays,
      },
      accuracyTrend,
      confidenceMatrix,
      gaps,
      conceptMastery,
    });
  } catch (err) {
    return next(err);
  }
}

async function runWhatIfSimulation(req, res, next) {
  try {
    const { targetConceptIds = [], simulatedAccuracy = 85 } = req.body;
    const attempts = await QuizAttempt.find({
      studentId: req.user._id,
      status: { $in: ['submitted', 'graded'] },
    }).populate('answers.questionId', 'conceptId');

    let totalQuestions = 0;
    let currentCorrect = 0;
    let targetedQuestions = 0;
    let targetedCorrect = 0;
    const targetSet = new Set(targetConceptIds);

    for (const att of attempts) {
      for (const ans of att.answers) {
        totalQuestions += 1;
        if (ans.isCorrect) currentCorrect += 1;
        const cid = ans.questionId?.conceptId?.toString();
        if (cid && targetSet.has(cid)) {
          targetedQuestions += 1;
          if (ans.isCorrect) targetedCorrect += 1;
        }
      }
    }

    const currentOverall =
      totalQuestions > 0 ? Math.round((currentCorrect / totalQuestions) * 100) : 0;

    const simulatedTargetCorrect = Math.round((targetedQuestions * simulatedAccuracy) / 100);
    const projectedTotalCorrect = currentCorrect - targetedCorrect + simulatedTargetCorrect;
    const projectedOverall =
      totalQuestions > 0 ? Math.round((projectedTotalCorrect / totalQuestions) * 100) : simulatedAccuracy;

    return res.status(200).json({
      currentOverall,
      projectedOverall,
      delta: projectedOverall - currentOverall,
      targetedQuestions,
    });
  } catch (err) {
    return next(err);
  }
}

async function getTeacherAnalytics(req, res, next) {
  try {
    const [quizzes, flaggedQuestions, recentAttempts] = await Promise.all([
      Quiz.find({ creatorId: req.user._id }).select('title mode isPublished'),
      Question.find({ 'qualityStats.flagged': true })
        .populate('conceptId', 'name')
        .select('prompt qualityStats conceptId'),
      QuizAttempt.find({ status: { $in: ['submitted', 'graded'] } })
        .populate('quizId', 'title creatorId')
        .populate('studentId', 'name')
        .sort({ submittedAt: -1 })
        .limit(30),
    ]);

    const myAttempts = recentAttempts.filter(
      (a) => a.quizId?.creatorId?.toString() === req.user._id.toString()
    );

    const antiGuessingAlerts = myAttempts
      .filter((a) => a.antiGuessingFlags && a.antiGuessingFlags.length > 0)
      .map((a) => ({
        attemptId: a._id.toString(),
        quizTitle: a.quizId?.title,
        studentName: a.studentId?.name,
        flags: a.antiGuessingFlags,
        submittedAt: a.submittedAt,
      }));

    return res.status(200).json({
      totalQuizzes: quizzes.length,
      totalAttempts: myAttempts.length,
      flaggedQuestions,
      antiGuessingAlerts,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAdminOverview(req, res, next) {
  try {
    const [usersCount, studentsCount, teachersCount, quizzesCount, questionsCount, attempts] =
      await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'teacher' }),
        Quiz.countDocuments({}),
        Question.countDocuments({}),
        QuizAttempt.find({ status: { $in: ['submitted', 'graded'] } }).select('accuracyPercent'),
      ]);

    const avgAccuracy =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.accuracyPercent, 0) / attempts.length)
        : 0;

    return res.status(200).json({
      usersCount,
      studentsCount,
      teachersCount,
      quizzesCount,
      questionsCount,
      attemptsCount: attempts.length,
      avgAccuracy,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStudentAnalytics,
  runWhatIfSimulation,
  getTeacherAnalytics,
  getAdminOverview,
};
