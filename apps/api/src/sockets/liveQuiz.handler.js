const LiveSession = require('../models/LiveSession');
const Quiz = require('../models/Quiz');
const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');
const { syncUserPassport } = require('../services/passport.service');

function registerLiveQuizHandlers(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.sub);
      if (!user || !user.isActive) return next(new Error('Unauthorized'));
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('live:join', async ({ joinCode }) => {
      try {
        const code = String(joinCode || '').toUpperCase();
        const session = await LiveSession.findOne({ joinCode: code });
        if (!session) return socket.emit('live:error', { message: 'Session not found' });

        socket.join(code);
        const existing = session.participants.find(
          (p) => p.userId.toString() === socket.user._id.toString()
        );
        if (existing) {
          existing.connected = true;
        } else if (socket.user.role === 'student') {
          session.participants.push({
            userId: socket.user._id,
            name: socket.user.name,
            score: 0,
            streak: 0,
            connected: true,
          });
        }
        await session.save();
        io.to(code).emit('live:lobby_update', {
          status: session.status,
          participants: session.participants,
        });
      } catch (err) {
        socket.emit('live:error', { message: err.message });
      }
    });

    socket.on('live:next_question', async ({ joinCode }) => {
      try {
        const code = String(joinCode || '').toUpperCase();
        const session = await LiveSession.findOne({ joinCode: code });
        if (!session) return;
        if (session.hostId.toString() !== socket.user._id.toString()) return;

        const quiz = await Quiz.findById(session.quizId).populate('questionIds');
        const nextIndex = session.currentQuestionIndex + 1;

        if (!quiz || nextIndex >= quiz.questionIds.length) {
          session.status = 'completed';
          await session.save();

          const sorted = [...session.participants].sort((a, b) => b.score - a.score);
          if (sorted[0]) {
            await syncUserPassport(sorted[0].userId, { incrementLiveWins: 1 });
          }

          io.to(code).emit('live:ended', { leaderboard: sorted });
          return;
        }

        session.status = 'active';
        session.currentQuestionIndex = nextIndex;
        session.questionStartedAt = new Date();
        await session.save();

        const q = quiz.questionIds[nextIndex];
        io.to(code).emit('live:question', {
          index: nextIndex,
          total: quiz.questionIds.length,
          question: {
            id: q._id.toString(),
            prompt: q.prompt,
            options: q.options,
            type: q.type,
          },
        });
      } catch (err) {
        socket.emit('live:error', { message: err.message });
      }
    });

    socket.on('live:answer', async ({ joinCode, questionId, selectedAnswer }) => {
      try {
        const code = String(joinCode || '').toUpperCase();
        const session = await LiveSession.findOne({ joinCode: code });
        if (!session || session.status !== 'active') return;

        const quiz = await Quiz.findById(session.quizId).populate('questionIds');
        const currentQ = quiz?.questionIds[session.currentQuestionIndex];
        if (!currentQ || currentQ._id.toString() !== questionId) return;

        const participant = session.participants.find(
          (p) => p.userId.toString() === socket.user._id.toString()
        );
        if (!participant) return;
        if (participant.answeredIndices.includes(session.currentQuestionIndex)) return;

        participant.answeredIndices.push(session.currentQuestionIndex);
        const isCorrect =
          String(selectedAnswer).trim().toLowerCase() ===
          String(currentQ.correctAnswer).trim().toLowerCase();

        if (isCorrect) {
          const elapsedSec = Math.max(
            0,
            (Date.now() - new Date(session.questionStartedAt).getTime()) / 1000
          );
          const speedBonus = Math.max(100, Math.round(1000 - elapsedSec * 30));
          participant.streak += 1;
          participant.score += speedBonus + participant.streak * 50;
        } else {
          participant.streak = 0;
        }

        await session.save();
        const leaderboard = [...session.participants].sort((a, b) => b.score - a.score);
        io.to(code).emit('live:leaderboard', { leaderboard });
      } catch (err) {
        socket.emit('live:error', { message: err.message });
      }
    });
  });
}

module.exports = { registerLiveQuizHandlers };
