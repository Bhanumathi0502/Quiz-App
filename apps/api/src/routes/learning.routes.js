const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const learningController = require('../controllers/learning.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const reviewAnswerSchema = z.object({
  selectedAnswer: z.string().min(1),
});

const reverseCreateSchema = z.object({
  givenAnswer: z.string().trim().min(1),
  conceptId: z.string().min(1),
  createdPrompt: z.string().trim().min(8).max(1000),
  options: z.array(z.string()).min(2).max(6),
});

const reverseReviewSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  qualityScore: z.number().min(0).max(10),
  feedback: z.string().max(500).optional(),
  promoteToBank: z.boolean().optional(),
});

const codingExecuteSchema = z.object({
  questionId: z.string().min(1),
  language: z.enum(['javascript', 'python']),
  sourceCode: z.string().min(1).max(20000),
  attemptId: z.string().optional(),
});

router.use(requireAuth);

router.get('/retention/due', learningController.getDueRetention);
router.post('/retention/:id/complete', validate(reviewAnswerSchema), learningController.submitRetentionReview);

router.get('/mistakes/practice', learningController.getMistakePractice);
router.post('/mistakes/:id/practice', validate(reviewAnswerSchema), learningController.submitMistakePractice);

router.get('/reverse-quiz', learningController.listReverseQuestions);
router.post('/reverse-quiz', validate(reverseCreateSchema), learningController.submitReverseQuestion);
router.patch(
  '/reverse-quiz/:id/review',
  authorize(ROLES.TEACHER, ROLES.ADMIN),
  validate(reverseReviewSchema),
  learningController.reviewReverseQuestion
);

router.post('/coding/execute', validate(codingExecuteSchema), learningController.runCodingChallenge);

module.exports = router;
