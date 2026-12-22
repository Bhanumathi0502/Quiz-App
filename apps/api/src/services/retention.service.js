const { getNextRetentionInterval } = require('@quizmaster/shared');
const RetentionSchedule = require('../models/RetentionSchedule');
const MistakeLog = require('../models/MistakeLog');

const DAY_MS = 24 * 60 * 60 * 1000;

async function recordAttemptForRetentionAndMistakes({ studentId, attemptId, evaluatedAnswers }) {
  const now = new Date();

  for (const ans of evaluatedAnswers) {
    const needsRetention = !ans.isCorrect || Number(ans.confidenceLevel) <= 2;

    if (needsRetention && ans.conceptId) {
      await RetentionSchedule.findOneAndUpdate(
        { studentId, questionId: ans.questionId },
        {
          $setOnInsert: {
            studentId,
            questionId: ans.questionId,
            conceptId: ans.conceptId,
            intervalDay: 1,
            nextReviewAt: new Date(now.getTime() + DAY_MS),
            status: 'pending',
          },
        },
        { upsert: true, new: true }
      );
    }

    if (!ans.isCorrect && ans.conceptId) {
      await MistakeLog.findOneAndUpdate(
        { studentId, questionId: ans.questionId },
        {
          $inc: { mistakeCount: 1 },
          $set: {
            conceptId: ans.conceptId,
            attemptId,
            consecutiveCorrect: 0,
            mastered: false,
          },
        },
        { upsert: true, new: true }
      );
    } else if (ans.isCorrect) {
      const existingMistake = await MistakeLog.findOne({
        studentId,
        questionId: ans.questionId,
        mastered: false,
      });
      if (existingMistake) {
        existingMistake.consecutiveCorrect += 1;
        if (existingMistake.consecutiveCorrect >= 3) {
          existingMistake.mastered = true;
        }
        await existingMistake.save();
      }
    }
  }
}

async function completeRetentionReview(scheduleId, studentId, isCorrect) {
  const schedule = await RetentionSchedule.findOne({ _id: scheduleId, studentId });
  if (!schedule) return null;

  const nextInterval = getNextRetentionInterval(schedule.intervalDay, isCorrect);
  const now = new Date();
  const completed30 = schedule.completed30Day || (schedule.intervalDay === 30 && isCorrect);

  schedule.history.push({
    reviewedAt: now,
    intervalDay: schedule.intervalDay,
    isCorrect,
  });
  schedule.lastReviewedAt = now;
  schedule.intervalDay = nextInterval;
  schedule.nextReviewAt = new Date(now.getTime() + nextInterval * DAY_MS);
  schedule.completed30Day = completed30;
  schedule.status = schedule.intervalDay === 30 && isCorrect ? 'completed' : 'pending';

  await schedule.save();
  return schedule;
}

module.exports = {
  recordAttemptForRetentionAndMistakes,
  completeRetentionReview,
};
