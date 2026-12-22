const QuizAttempt = require('../models/QuizAttempt');

async function getGradingQueue(req, res, next) {
  try {
    const attempts = await QuizAttempt.find({
      status: { $in: ['submitted', 'graded'] },
      'answers.needsTeacherReview': true,
    })
      .populate('quizId', 'title mode')
      .populate('studentId', 'name email')
      .populate('answers.questionId', 'prompt correctAnswer rubricKeywords')
      .sort({ submittedAt: -1 })
      .limit(50);

    const submissions = attempts.map((att) => {
      const isBlind = att.quizId?.mode === 'blind';
      return {
        id: att._id.toString(),
        quizTitle: att.quizId?.title || 'Quiz',
        mode: att.quizId?.mode || 'standard',
        isBlind,
        studentDisplay: isBlind
          ? att.anonymousAlias || 'Anonymous Candidate'
          : `${att.studentId?.name} (${att.studentId?.email})`,
        status: att.status,
        score: att.score,
        maxScore: att.maxScore,
        antiGuessingFlags: att.antiGuessingFlags,
        submittedAt: att.submittedAt,
        answers: att.answers
          .filter((a) => a.needsTeacherReview)
          .map((a) => ({
            questionId: a.questionId?._id?.toString(),
            prompt: a.questionId?.prompt,
            selectedAnswer: a.selectedAnswer,
            explanationText: a.explanationText,
            explanationScore: a.explanationScore,
            isCorrect: a.isCorrect,
            teacherScore: a.teacherScore,
            teacherFeedback: a.teacherFeedback,
          })),
      };
    });

    return res.status(200).json({ submissions });
  } catch (err) {
    return next(err);
  }
}

async function gradeAttemptAnswer(req, res, next) {
  try {
    const { questionId, isCorrect, teacherScore, teacherFeedback } = req.body;
    const attempt = await QuizAttempt.findById(req.params.id);
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    const ans = attempt.answers.find((a) => a.questionId.toString() === questionId);
    if (!ans) return res.status(404).json({ message: 'Answer not found in attempt' });

    if (typeof isCorrect === 'boolean') ans.isCorrect = isCorrect;
    if (teacherScore !== undefined) ans.teacherScore = teacherScore;
    if (teacherFeedback !== undefined) ans.teacherFeedback = teacherFeedback;
    ans.needsTeacherReview = false;

    attempt.score = attempt.answers.filter((a) => a.isCorrect).length;
    attempt.accuracyPercent =
      attempt.maxScore > 0 ? Math.round((attempt.score / attempt.maxScore) * 100) : 0;
    if (!attempt.answers.some((a) => a.needsTeacherReview)) {
      attempt.status = 'graded';
    }

    await attempt.save();
    return res.status(200).json({ attempt });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getGradingQueue, gradeAttemptAnswer };
