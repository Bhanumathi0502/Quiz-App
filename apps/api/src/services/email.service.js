const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
  return transporter;
}

async function sendPasswordResetOtp({ toEmail, name, otp }) {
  const mailer = getTransporter();
  if (!mailer) {
    // In local/test environments without SMTP configured, log safely without crashing
    if (env.nodeEnv !== 'test') {
      console.info(`[Email Fallback] Password reset OTP for ${toEmail}: ${otp}`);
    }
    return { delivered: false, fallback: true };
  }

  await mailer.sendMail({
    from: env.smtp.from,
    to: toEmail,
    subject: 'QuizMaster Intelligence - Password Reset Code',
    text: `Hello ${name},\n\nYour password reset code is: ${otp}\nThis code expires in 10 minutes.\n`,
  });

  return { delivered: true, fallback: false };
}

module.exports = { sendPasswordResetOtp };
