const crypto = require('crypto');
const { BADGE_DEFINITIONS } = require('@quizmaster/shared');
const UserPassport = require('../models/UserPassport');
const QuizAttempt = require('../models/QuizAttempt');
const RetentionSchedule = require('../models/RetentionSchedule');
const ReverseQuestion = require('../models/ReverseQuestion');

function generateCredentialHash(studentId) {
  return crypto
    .createHash('sha256')
    .update(`QM-PASSPORT:${studentId}:${Date.now()}:${crypto.randomBytes(8).toString('hex')}`)
    .digest('hex')
    .slice(0, 32);
}

async function syncUserPassport(studentId, { incrementLiveWins = 0 } = {}) {
  let passport = await UserPassport.findOne({ studentId });
  if (!passport) {
    passport = await UserPassport.create({
      studentId,
      credentialHash: generateCredentialHash(studentId.toString()),
    });
  }

  if (incrementLiveWins > 0) {
    passport.liveWins += incrementLiveWins;
  }

  const attempts = await QuizAttempt.find({
    studentId,
    status: { $in: ['submitted', 'graded'] },
  }).select('accuracyPercent');

  const totalQuizzes = attempts.length;
  const avgAccuracy =
    totalQuizzes > 0
      ? Math.round(attempts.reduce((sum, a) => sum + (a.accuracyPercent || 0), 0) / totalQuizzes)
      : 0;

  const [approvedReverse, completed30Day] = await Promise.all([
    ReverseQuestion.countDocuments({ studentId, status: 'approved' }),
    RetentionSchedule.countDocuments({ studentId, completed30Day: true }),
  ]);

  passport.totalQuizzes = totalQuizzes;
  passport.avgAccuracy = avgAccuracy;

  const existingIds = new Set(passport.badges.map((b) => b.badgeId));
  const newlyEarned = [];

  const checks = {
    first_quiz: totalQuizzes >= 1,
    mastery_streak: totalQuizzes >= 5 && avgAccuracy >= 85,
    concept_builder: approvedReverse >= 1,
    memory_keeper: completed30Day >= 1,
    live_champion: passport.liveWins >= 1,
  };

  for (const def of BADGE_DEFINITIONS) {
    if (checks[def.id] && !existingIds.has(def.id)) {
      const badge = {
        badgeId: def.id,
        title: def.title,
        description: def.description,
        earnedAt: new Date(),
      };
      passport.badges.push(badge);
      newlyEarned.push(badge);
    }
  }

  await passport.save();
  return { passport, newlyEarned };
}

module.exports = { syncUserPassport };
