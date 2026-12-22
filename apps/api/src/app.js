const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { apiRateLimiter } = require('./middleware/rateLimit.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const adminRoutes = require('./routes/admin.routes');
const conceptRoutes = require('./routes/concept.routes');
const questionRoutes = require('./routes/question.routes');
const quizRoutes = require('./routes/quiz.routes');
const attemptRoutes = require('./routes/attempt.routes');
const teacherRoutes = require('./routes/teacher.routes');
const learningRoutes = require('./routes/learning.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const passportRoutes = require('./routes/passport.routes');
const liveRoutes = require('./routes/live.routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/api', apiRateLimiter);

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'quizmaster-api' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/concepts', conceptRoutes);
app.use('/api/v1/questions', questionRoutes);
app.use('/api/v1/quizzes', quizRoutes);
app.use('/api/v1/attempts', attemptRoutes);
app.use('/api/v1/teacher', teacherRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/passport', passportRoutes);
app.use('/api/v1/live', liveRoutes);
app.use('/api/v1', learningRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
