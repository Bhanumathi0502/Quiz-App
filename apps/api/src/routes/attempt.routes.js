const express = require('express');
const { z } = require('zod');
const attemptController = require('../controllers/attempt.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const submitAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedAnswer: z.string().default(''),
  explanationText: z.string().max(2000).optional(),
  confidenceLevel: z.number().min(1).max(5).default(3),
  timeSpentMs: z.number().min(0).default(0),
  isCorrectOverride: z.boolean().optional(),
});

const finalizeSchema = z.object({
  tabSwitchCount: z.number().min(0).default(0),
});

router.use(requireAuth);

router.post('/:id/answer', validate(submitAnswerSchema), attemptController.submitAnswer);
router.post('/:id/submit', validate(finalizeSchema), attemptController.finalizeAttempt);
router.get('/:id/result', attemptController.getAttemptResult);

module.exports = router;
