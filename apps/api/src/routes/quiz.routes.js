const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const quizController = require('../controllers/quiz.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const createQuizSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().max(1000).optional(),
  mode: z.enum(['standard', 'adaptive', 'blind', 'live_battle', 'scenario', 'coding']).default('standard'),
  questionIds: z.array(z.string()).min(1),
  conceptIds: z.array(z.string()).optional(),
  durationMinutes: z.number().min(1).max(180).default(15),
  isPublished: z.boolean().default(true),
  allowConfidence: z.boolean().default(true),
  allowExplainAnswer: z.boolean().default(true),
  voiceEnabled: z.boolean().default(true),
});

router.get('/', requireAuth, quizController.listQuizzes);
router.post(
  '/',
  requireAuth,
  authorize(ROLES.TEACHER, ROLES.ADMIN),
  validate(createQuizSchema),
  quizController.createQuiz
);
router.get('/:id/start', requireAuth, quizController.startQuizAttempt);

module.exports = router;
