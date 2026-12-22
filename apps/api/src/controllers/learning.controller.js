const RetentionSchedule = require('../models/RetentionSchedule');
const MistakeLog = require('../models/MistakeLog');
const ReverseQuestion = require('../models/ReverseQuestion');
const Question = require('../models/Question');
const CodingSubmission = require('../models/CodingSubmission');
const { completeRetentionReview } = require('../services/retention.service');
const { executeSandboxedCode } = require('../services/codeRunner.service');
const { computeTfVector } = require('../services/questionDna.service');
const { syncUserPassport } = require('../services/passport.service');

async function getDueRetention(req, res, next) {
  try {
    const now = new Date();
    const items = await RetentionSchedule.find({
      studentId: req.user._id,
      status: { $in: ['pending', 'overdue'] },
    })
      .populate('questionId', 'prompt options type difficulty')
      .populate('conceptId', 'name subject')
      .sort({ nextReviewAt: 1 });

    const formatted = items.map((item) => ({
      id: item._id.toString(),
      intervalDay: item.intervalDay,
      nextReviewAt: item.nextReviewAt,
      isDueNow: item.nextReviewAt <= now,
      concept: item.conceptId,
      question: item.questionId
        ? {
            id: item.questionId._id.toString(),
            prompt: item.questionId.prompt,
            options: item.questionId.options,
            type: item.questionId.type,
            difficulty: item.questionId.difficulty,
          }
        : null,
    }));

    return res.status(200).json({ dueItems: formatted });
  } catch (err) {
    return next(err);
  }
}

async function submitRetentionReview(req, res, next) {
  try {
    const { selectedAnswer } = req.body;
    const schedule = await RetentionSchedule.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).populate('questionId');

    if (!schedule || !schedule.questionId) {
      return res.status(404).json({ message: 'Retention item not found' });
    }

    const isCorrect =
      String(selectedAnswer).trim().toLowerCase() ===
      String(schedule.questionId.correctAnswer).trim().toLowerCase();

    const updated = await completeRetentionReview(schedule._id, req.user._id, isCorrect);
    await syncUserPassport(req.user._id);

    return res.status(200).json({
      isCorrect,
      correctAnswer: schedule.questionId.correctAnswer,
      nextReviewAt: updated.nextReviewAt,
      intervalDay: updated.intervalDay,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMistakePractice(req, res, next) {
  try {
    const mistakes = await MistakeLog.find({
      studentId: req.user._id,
      mastered: false,
    })
      .populate('conceptId', 'name subject')
      .populate('questionId', 'prompt options type difficulty')
      .sort({ mistakeCount: -1 })
      .limit(20);

    return res.status(200).json({
      mistakes: mistakes.map((m) => ({
        id: m._id.toString(),
        mistakeCount: m.mistakeCount,
        consecutiveCorrect: m.consecutiveCorrect,
        concept: m.conceptId,
        question: m.questionId
          ? {
              id: m.questionId._id.toString(),
              prompt: m.questionId.prompt,
              options: m.questionId.options,
              type: m.questionId.type,
              difficulty: m.questionId.difficulty,
            }
          : null,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function submitMistakePractice(req, res, next) {
  try {
    const { selectedAnswer } = req.body;
    const mistake = await MistakeLog.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).populate('questionId');

    if (!mistake || !mistake.questionId) {
      return res.status(404).json({ message: 'Mistake record not found' });
    }

    const isCorrect =
      String(selectedAnswer).trim().toLowerCase() ===
      String(mistake.questionId.correctAnswer).trim().toLowerCase();

    if (isCorrect) {
      mistake.consecutiveCorrect += 1;
      if (mistake.consecutiveCorrect >= 3) {
        mistake.mastered = true;
      }
    } else {
      mistake.mistakeCount += 1;
      mistake.consecutiveCorrect = 0;
    }
    await mistake.save();

    return res.status(200).json({
      isCorrect,
      correctAnswer: mistake.questionId.correctAnswer,
      consecutiveCorrect: mistake.consecutiveCorrect,
      mastered: mistake.mastered,
    });
  } catch (err) {
    return next(err);
  }
}

async function submitReverseQuestion(req, res, next) {
  try {
    const item = await ReverseQuestion.create({
      ...req.body,
      studentId: req.user._id,
    });
    return res.status(201).json({ reverseQuestion: item });
  } catch (err) {
    return next(err);
  }
}

async function listReverseQuestions(req, res, next) {
  try {
    const filter = req.user.role === 'student' ? { studentId: req.user._id } : {};
    const items = await ReverseQuestion.find(filter)
      .populate('studentId', 'name')
      .populate('conceptId', 'name subject')
      .sort({ createdAt: -1 });
    return res.status(200).json({ reverseQuestions: items });
  } catch (err) {
    return next(err);
  }
}

async function reviewReverseQuestion(req, res, next) {
  try {
    const { status, qualityScore, feedback, promoteToBank } = req.body;
    const item = await ReverseQuestion.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          qualityScore,
          feedback: feedback || '',
          reviewerId: req.user._id,
        },
      },
      { new: true }
    );
    if (!item) return res.status(404).json({ message: 'Reverse question not found' });

    if (status === 'approved' && promoteToBank) {
      await Question.create({
        authorId: req.user._id,
        type: 'mcq',
        prompt: item.createdPrompt,
        options: item.options,
        correctAnswer: item.givenAnswer,
        conceptId: item.conceptId,
        difficulty: 3,
        dnaVector: computeTfVector(item.createdPrompt),
      });
    }

    if (status === 'approved') {
      await syncUserPassport(item.studentId);
    }

    return res.status(200).json({ reverseQuestion: item });
  } catch (err) {
    return next(err);
  }
}

async function runCodingChallenge(req, res, next) {
  try {
    const { questionId, language, sourceCode, attemptId } = req.body;
    const question = await Question.findById(questionId);
    if (!question || question.type !== 'coding') {
      return res.status(404).json({ message: 'Coding question not found' });
    }

    const execResult = await executeSandboxedCode({
      language,
      sourceCode,
      testCases: question.testCases || [],
    });

    await CodingSubmission.create({
      studentId: req.user._id,
      questionId: question._id,
      attemptId: attemptId || null,
      language,
      sourceCode,
      passedTests: execResult.passedTests,
      totalTests: execResult.totalTests,
      executionTimeMs: execResult.executionTimeMs,
      stderr: execResult.stderr,
    });

    return res.status(200).json(execResult);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDueRetention,
  submitRetentionReview,
  getMistakePractice,
  submitMistakePractice,
  submitReverseQuestion,
  listReverseQuestions,
  reviewReverseQuestion,
  runCodingChallenge,
};
