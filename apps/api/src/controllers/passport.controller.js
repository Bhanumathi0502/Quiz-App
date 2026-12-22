const UserPassport = require('../models/UserPassport');
const { syncUserPassport } = require('../services/passport.service');

async function getMyPassport(req, res, next) {
  try {
    const { passport } = await syncUserPassport(req.user._id);
    return res.status(200).json({
      passport: {
        studentName: req.user.name,
        studentEmail: req.user.email,
        xp: req.user.xp,
        credentialHash: passport.credentialHash,
        badges: passport.badges,
        totalQuizzes: passport.totalQuizzes,
        avgAccuracy: passport.avgAccuracy,
        liveWins: passport.liveWins,
        issuedAt: passport.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function verifyPassportHash(req, res, next) {
  try {
    const passport = await UserPassport.findOne({ credentialHash: req.params.hash }).populate(
      'studentId',
      'name xp'
    );
    if (!passport) {
      return res.status(404).json({ valid: false, message: 'Credential not found' });
    }
    return res.status(200).json({
      valid: true,
      studentName: passport.studentId?.name,
      xp: passport.studentId?.xp || 0,
      badges: passport.badges,
      totalQuizzes: passport.totalQuizzes,
      avgAccuracy: passport.avgAccuracy,
      issuedAt: passport.createdAt,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getMyPassport, verifyPassportHash };
