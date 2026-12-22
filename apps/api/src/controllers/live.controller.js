const crypto = require('crypto');
const LiveSession = require('../models/LiveSession');
const Quiz = require('../models/Quiz');

function generateJoinCode() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

async function createLiveSession(req, res, next) {
  try {
    const { quizId } = req.body;
    const quiz = await Quiz.findById(quizId);
    if (!quiz || quiz.questionIds.length === 0) {
      return res.status(404).json({ message: 'Quiz not found or has no questions' });
    }

    const session = await LiveSession.create({
      quizId: quiz._id,
      hostId: req.user._id,
      joinCode: generateJoinCode(),
      status: 'waiting',
    });

    return res.status(201).json({
      session: {
        id: session._id.toString(),
        joinCode: session.joinCode,
        quizTitle: quiz.title,
        status: session.status,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getLiveSessionByCode(req, res, next) {
  try {
    const session = await LiveSession.findOne({
      joinCode: req.params.code.toUpperCase(),
    }).populate('quizId', 'title durationMinutes questionIds');

    if (!session) return res.status(404).json({ message: 'Live session not found' });

    return res.status(200).json({
      session: {
        id: session._id.toString(),
        joinCode: session.joinCode,
        status: session.status,
        quizTitle: session.quizId?.title,
        totalQuestions: session.quizId?.questionIds?.length || 0,
        participants: session.participants,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createLiveSession, getLiveSessionByCode };
