const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/jwt');
const { sendPasswordResetOtp } = require('../services/email.service');
const env = require('../config/env');

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function issueTokenPair(user, deviceInfo = 'unknown') {
  const tokenId = crypto.randomUUID();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, tokenId);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    deviceInfo,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  return { accessToken, refreshToken };
}

function setRefreshCookie(res, refreshToken) {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: REFRESH_TTL_MS,
    path: '/api/v1/auth',
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password, role, preferredLang } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      preferredLang: preferredLang || 'en',
    });

    const { accessToken, refreshToken } = await issueTokenPair(
      user,
      req.headers['user-agent'] || 'unknown'
    );
    setRefreshCookie(res, refreshToken);

    return res.status(201).json({
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const { accessToken, refreshToken } = await issueTokenPair(
      user,
      req.headers['user-agent'] || 'unknown'
    );
    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const incomingToken = req.body.refreshToken || req.cookies?.refreshToken;
    if (!incomingToken) {
      return res.status(401).json({ message: 'Refresh token is required' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingToken);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid or expired refresh token' });
    }

    const tokenHash = hashToken(incomingToken);
    const storedToken = await RefreshToken.findOne({
      tokenHash,
      userId: decoded.sub,
      revokedAt: null,
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      return res.status(401).json({ message: 'Refresh token has been revoked or expired' });
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User account unavailable' });
    }

    // Rotate refresh token
    storedToken.revokedAt = new Date();
    await storedToken.save();

    const { accessToken, refreshToken } = await issueTokenPair(
      user,
      req.headers['user-agent'] || 'unknown'
    );
    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const incomingToken = req.body?.refreshToken || req.cookies?.refreshToken;
    if (incomingToken) {
      await RefreshToken.updateOne(
        { tokenHash: hashToken(incomingToken), revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
    res.clearCookie('refreshToken', { path: '/api/v1/auth' });
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return 200 to prevent account enumeration
    if (!user) {
      return res.status(200).json({
        message: 'If an account with that email exists, a reset code has been sent.',
      });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    user.resetOtpHash = hashToken(otp);
    user.resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.resetOtpAttempts = 0;
    await user.save();

    await sendPasswordResetOtp({
      toEmail: user.email,
      name: user.name,
      otp,
    });

    return res.status(200).json({
      message: 'If an account with that email exists, a reset code has been sent.',
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts'
    );

    if (!user || !user.resetOtpHash || !user.resetOtpExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    if (user.resetOtpExpiresAt < new Date() || user.resetOtpAttempts >= 5) {
      return res.status(400).json({ message: 'Reset code expired or maximum attempts exceeded' });
    }

    if (hashToken(otp) !== user.resetOtpHash) {
      user.resetOtpAttempts += 1;
      await user.save();
      return res.status(400).json({ message: 'Invalid reset code' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.resetOtpHash = undefined;
    user.resetOtpExpiresAt = undefined;
    user.resetOtpAttempts = 0;
    await user.save();

    // Revoke all active refresh tokens on password change
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    return res.status(200).json({ message: 'Password reset successful. Please log in again.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
};
